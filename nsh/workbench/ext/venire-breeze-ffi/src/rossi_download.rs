//! Publish completed downloads in Rossi's hashed asset store and shelf. The
//! transport queue is transient: no second set of completed page files.
use crate::{bookshelf, rossi_shelf, storage};
use anyhow::{Context, Result, ensure};
use breeze_core::{
    db::{repos::downloads, row::now_millis},
    paths,
};
use serde_json::{Value, json};
use std::path::PathBuf;

fn field(row: &Value, key: &str, default: Value) -> Result<Value> {
    match &row[key] {
        Value::String(text) if !text.trim().is_empty() => Ok(serde_json::from_str(text)?),
        Value::String(_) | Value::Null => Ok(default),
        value => Ok(value.clone()),
    }
}

// The repository decodes date columns as ISO 8601. Embedded chapter dates
// and the queue use epoch milliseconds. Keep the conversion at this boundary.
pub(super) fn completion_ms(chapter: &Value, book: &Value) -> i64 {
    use breeze_core::db::row::{date_millis, iso_to_millis};
    [
        &chapter["downloadedAt"],
        &book["downloadedAt"],
        &book["updatedAt"],
        &book["createdAt"],
    ]
    .into_iter()
    .find_map(|date| {
        date_millis(date)
            .or_else(|| date.as_str().and_then(iso_to_millis))
            .filter(|ms| *ms > 0)
    })
    .unwrap_or_default()
}

pub fn publish(task: &Value, pages: &[PathBuf]) -> Result<()> {
    let state = storage::current()?;
    let root = &state.downloads_dir;
    let source = task["source"].as_str().context("source")?;
    let comic = task["comicId"].as_str().context("comicId")?;
    let chapter = task["chapterId"].as_str().context("chapterId")?;
    let disk = task["storageChapterId"]
        .as_str()
        .filter(|s| !s.is_empty())
        .unwrap_or(chapter);
    let key = format!("{source}:{comic}");
    ensure!(!pages.is_empty(), "empty download");
    let mut bytes = 0u64;
    let mut images = vec![];
    let mut published = vec![];
    let result = (|| -> Result<Value> {
        let canonical = root.canonicalize()?;
        let mut dir = root.clone();
        for part in [source, comic, disk] {
            dir.push(paths::encode_path(part));
            if !dir.exists() {
                std::fs::create_dir(&dir)?;
            }
            ensure!(
                dir.symlink_metadata()?.is_dir() && dir.canonicalize()?.starts_with(&canonical),
                "invalid Rossi download directory"
            );
        }
        // New asset names avoid overwriting any existing files during retries.
        let batch = breeze_core::sync::new_device_id();
        for (i, cache) in pages.iter().enumerate() {
            let ext = cache.extension().and_then(|v| v.to_str()).unwrap_or("jpg");
            let name = format!("{batch}-{i:06}.{ext}");
            let dest = paths::download_asset_path(root, source, comic, disk, &name)?;
            let mut temp = tempfile::NamedTempFile::new_in(&dir)?;
            let mut input = std::fs::File::open(cache)?;
            let size = std::io::copy(&mut input, &mut temp)?;
            ensure!(size > 0, "empty image");
            bytes += size;
            temp.persist_noclobber(&dest)?;
            published.push(dest);
            images.push(json!({"id":i.to_string(),"path":name,"name":name,"url":"","extern":{}}));
        }
        bookshelf::transaction(state.db_handle, |tx| {
            let now = now_millis();
            let mut row = downloads::get_by_key(tx,&key)?.unwrap_or_else(|| json!({
                "uniqueKey":key,"source":source,"comicId":comic,"title":task["title"].as_str().unwrap_or(comic),
                "description":task["description"].as_str().unwrap_or_default(),"createdAt":now,"schemaVersion":1,
                "creator":{},"cover":{},"metadata":[],"titleMeta":[]
            }));
            for name in ["creator", "cover", "metadata", "titleMeta"] {
                if row.get("id").is_none() && !task[name].is_null() {
                    row[name] = task[name].clone();
                }
            }
            let mut detail = field(&row, "detailJson", json!({}))?;
            ensure!(detail.is_object(), "invalid stored comic detail");
            let mut chapters = field(&row, "chapters", json!([]))?;
            if chapters.as_array().is_some_and(Vec::is_empty)
                && detail["extern"]["downloadChapters"].is_array()
            {
                chapters = detail["extern"]["downloadChapters"].clone();
            }
            let list = chapters.as_array_mut().context("invalid stored chapters")?;
            // Freeze legacy dates before the book timestamp advances.
            for ch in list.iter_mut().filter(|ch| ch.is_object()) {
                let stamp = completion_ms(ch, &row);
                if stamp > 0 {
                    ch["downloadedAt"] = json!(stamp);
                }
            }
            let mut entry = json!({"id":chapter,"name":task["chapterTitle"].as_str().unwrap_or(chapter),
                "order":task["order"].as_i64().unwrap_or_default(),"logicalKey":chapter,
                "storageChapterId":disk,"taskChapterId":task["requestId"].as_str().unwrap_or(chapter),
                "groupTitle":"","images":images,"bytes":bytes,"downloadedAt":now});
            if let Some(previous) = list.iter_mut().find(|ch| ch["id"] == chapter) {
                // Repair missing pages without discarding per-chapter metadata.
                previous["bytes"] = json!(bytes);
                previous["downloadedAt"] = json!(now);
                previous["images"] = entry["images"].take();
                previous["storageChapterId"] = json!(disk);
            } else {
                list.push(entry);
            }
            list.sort_by_key(|ch| ch["order"].as_i64().unwrap_or_default());
            let eps = list
                .iter()
                .map(|ch| {
                    json!({
                        "id":ch["id"], "name":ch["name"], "order":ch["order"],
                        "storageChapterId":ch["storageChapterId"], "requestId":ch["taskChapterId"],
                        "logicalKey":ch["logicalKey"], "groupTitle":ch["groupTitle"],"extern":{}
                    })
                })
                .collect::<Vec<_>>();
            if detail["comicInfo"].is_null() {
                detail["comicInfo"] = json!({"id":comic,"title":row["title"],"description":row["description"],
                    "creator":field(&row,"creator",json!({}))?,"cover":field(&row,"cover",json!({}))?,
                    "titleMeta":field(&row,"titleMeta",json!([]))?,"metadata":field(&row,"metadata",json!([]))?,
                    "extern":{}});
                detail["preview"] = json!([]);
                detail["recommend"] = json!([]);
            }
            detail["eps"] = json!(eps);
            ensure!(
                detail["extern"].is_null() || detail["extern"].is_object(),
                "invalid download metadata"
            );
            detail["extern"]["downloadChapters"] = chapters.clone();
            row["chapters"] = chapters;
            row["detailJson"] = detail;
            row["deleted"] = json!(false);
            row["storageRoot"] = json!(paths::comic_dir(root, source, comic));
            row["downloadedAt"] = json!(now);
            row["updatedAt"] = json!(now);
            downloads::put(tx, &row)?;
            rossi_shelf::ensure_link(tx, &key, "download")?;
            Ok(Value::Null)
        })
    })();
    if result.is_err() {
        for path in published {
            let _ = std::fs::remove_file(path);
        }
    }
    result.map(|_| ())
}
