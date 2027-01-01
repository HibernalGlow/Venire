//! Completed chapters are owned by the shelf, not the temporary transfer
//! directory. Project lightweight rows without shipping page lists to the UI.
use crate::{offline, storage};
use anyhow::{Context, Result};
use breeze_core::{db::repos::downloads, paths};
use serde_json::{Value, json};
use std::collections::HashSet;

fn text<'a>(v: &'a Value, k: &str) -> &'a str {
    v[k].as_str().unwrap_or_default()
}

pub fn snapshot(handle: i64) -> Result<Value> {
    let mut rows = vec![];
    let mut seen = HashSet::new();
    for t in offline::list()?.as_array().into_iter().flatten() {
        if t["published"] == true {
            continue;
        }
        let key = text(t, "key");
        seen.insert(key.to_owned());
        let total = t["total"].as_u64().unwrap_or_default();
        let done = t["done"].as_u64().unwrap_or_default();
        rows.push(json!({"taskId":format!("rossi:{key}"),"sourceId":"rossi","isFromRossi":true,
            "sourceDisplayName":"Rossi","plugin":t["source"],"nativeId":t["comicId"],"workId":0,
            "chapterId":t["chapterId"],"title":format!("{} · {}",text(t,"title"),text(t,"chapterTitle")),
            "mediaUrl":"","outputPath":"","status":t["status"],"progress":done as f64/total.max(1) as f64,
            "downloadedBytes":t["bytes"].as_u64().unwrap_or(0),"totalBytes":0,"updatedAt":t["updatedAt"],"errorMessage":t["error"]}));
    }
    let root = storage::current()?.downloads_dir;
    let canonical_root = root.canonicalize()?;
    for book in downloads::list_active(handle)? {
        let source = text(&book, "source");
        let comic = text(&book, "comicId");
        let chapters = match &book["chapters"] {
            Value::String(raw) => serde_json::from_str(raw).unwrap_or(Value::Null),
            v => v.clone(),
        };
        for ch in chapters.as_array().into_iter().flatten() {
            let id = text(ch, "id");
            if source.is_empty() || comic.is_empty() || id.is_empty() {
                continue;
            }
            let key = offline::key(source, comic, id)?;
            if !seen.insert(key.clone()) {
                continue;
            }
            let Some(images) = ch["images"].as_array().filter(|v| !v.is_empty()) else {
                continue;
            };
            let disk = ch["storageChapterId"]
                .as_str()
                .filter(|s| !s.is_empty())
                .unwrap_or(id);
            let file = images[0]
                .as_str()
                .unwrap_or_else(|| text(&images[0], "path"));
            let path = crate::rossi::shared_page(&root, source, comic, disk, file).or_else(|| {
                [disk, id].into_iter().find_map(|chapter| {
                    paths::download_asset_path(&root, source, comic, chapter, file)
                        .ok()
                        .filter(|path| crate::rossi::valid_file(&canonical_root, path))
                })
            });
            let size = ch["bytes"].as_u64().unwrap_or_default();
            rows.push(json!({"taskId":format!("rossi:{key}"),"sourceId":"rossi","isFromRossi":true,
                "sourceDisplayName":"Rossi","plugin":source,"nativeId":comic,"workId":0,"chapterId":id,
                "title":format!("{} · {}",text(&book,"title"),text(ch,"name")),
                "mediaUrl":"","outputPath":path.unwrap_or_default(),"status":"completed","progress":1,
                "downloadedBytes":size,"totalBytes":size,"updatedAt":crate::rossi_download::completion_ms(ch, &book)}));
        }
    }
    Ok(Value::Array(rows))
}

pub fn control(input: &Value) -> Result<Value> {
    let action = text(input, "action");
    let id = text(input, "id")
        .strip_prefix("rossi:")
        .context("invalid task")?;
    let mut row = offline::list()?
        .as_array()
        .and_then(|v| v.iter().find(|r| r["key"] == id))
        .cloned()
        .context("missing task")?;
    anyhow::ensure!(
        row["published"] != true && matches!(action, "pause" | "cancel" | "retry" | "resume"),
        "invalid action"
    );
    row["action"] = json!(action);
    offline::change(&row)
}

pub fn enqueue(input: &Value) -> Result<Value> {
    let selected = input["selected"]
        .as_array()
        .map(|ids| ids.iter().filter_map(Value::as_str).collect::<HashSet<_>>());
    let book = &input["book"];
    anyhow::ensure!(book.is_object(), "missing book");
    let checked_at = breeze_core::db::row::now_millis();
    let local = crate::rossi::offline_chapters(storage::handle()?, book)?;
    let complete: HashSet<_> = local
        .as_array()
        .into_iter()
        .flatten()
        .map(|row| text(row, "chapterId"))
        .collect();
    let mut count = 0;
    let mut errors = vec![];
    let mut seen = HashSet::new();
    for chapter in input["chapters"].as_array().context("missing chapters")? {
        let id = text(chapter, "chapterId");
        if id.is_empty()
            || !seen.insert(id)
            || complete.contains(id)
            || selected.as_ref().is_some_and(|ids| !ids.contains(id))
        {
            continue;
        }
        let mut payload = book.clone();
        payload["action"] = json!("enqueue");
        payload["checkedAt"] = json!(checked_at);
        for k in [
            "chapterId",
            "requestId",
            "storageChapterId",
            "order",
            "extern",
        ] {
            payload[k] = chapter[k].clone()
        }
        payload["chapterTitle"] = chapter["title"].clone();
        match offline::enqueue_missing(&payload) {
            Ok(true) => count += 1,
            Ok(false) => {}
            Err(e) => errors.push(e.to_string()),
        }
    }
    Ok(json!({"count":count,"errors":errors}))
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn published_chapters_survive_queue_cleanup() -> Result<()> {
        let _guard = crate::tests::TEST_LOCK
            .lock()
            .unwrap_or_else(|e| e.into_inner());
        storage::reset_for_test();
        let dir = tempfile::tempdir()?;
        let (db, cache, dl) = storage::default_paths(dir.path());
        let h = storage::init_storage(db, cache, dl, None)?.db_handle;
        let file = dir.path().join("a.jpg");
        std::fs::write(&file, b"image")?;
        let task = json!({"source":"site","comicId":"comic","chapterId":"1","title":"hello","chapterTitle":"first"});
        crate::rossi_download::publish(&task, &[file])?;
        let row = &snapshot(h)?[0];
        assert_eq!(row["status"], "completed");
        assert!(std::path::Path::new(text(row, "outputPath")).is_file());
        assert_eq!(row["downloadedBytes"], 5);
        assert!(row["updatedAt"].as_i64().unwrap() > 0);
        // Recreate a legacy archive with an ISO book date and no chapter date.
        let mut book = downloads::get_by_key(h, "site:comic")?.unwrap();
        let mut chapters: Value = serde_json::from_str(book["chapters"].as_str().unwrap())?;
        chapters[0].as_object_mut().unwrap().remove("downloadedAt");
        book["chapters"] = chapters;
        book["downloadedAt"] = json!("2026-12-31T18:25:26.843Z");
        downloads::put(h, &book)?;
        assert_eq!(snapshot(h)?[0]["updatedAt"], 1798741526843_i64);
        let skipped = enqueue(&json!({"book":{"source":"site","comicId":"comic"},
            "selected":["1"],"chapters":[{"chapterId":"1"},{"chapterId":"2"}]}))?;
        assert_eq!(skipped, json!({"count":0,"errors":[]}));
        let pages = crate::rossi::offline_chapters(h, &task)?;
        assert_eq!(pages[0]["files"][0], row["outputPath"]);
        let mut next = task.clone();
        next["chapterId"] = json!("2");
        crate::rossi_download::publish(&next, &[dir.path().join("a.jpg")])?;
        let both = snapshot(h)?;
        assert_eq!(both[0]["updatedAt"], 1798741526843_i64);
        assert!(both[1]["updatedAt"].as_i64().unwrap() > 0);
        storage::reset_for_test();
        Ok(())
    }
}
