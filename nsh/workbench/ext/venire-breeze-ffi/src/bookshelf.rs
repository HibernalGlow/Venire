//! JSON command dispatcher over `breeze_core::db::repos` (SQLite v5).
//!
//! Covers favorites, histories, downloads, download_tasks, folders, links,
//! follows, search bookmarks, search subscriptions, read preferences, and read chapters.

use anyhow::{Context, Result, anyhow, bail};
use breeze_core::db::repos::{
    bookmarks, download_tasks, downloads, favorites, folders, follows, histories, links, reader,
    search_subscriptions,
};
use serde_json::{Value, json};

pub fn query(handle: i64, op: &str, params: &Value) -> Result<Value> {
    let str_arg = |k: &str| params.get(k).and_then(Value::as_str).unwrap_or_default();
    let bool_arg = |k: &str, d: bool| params.get(k).and_then(Value::as_bool).unwrap_or(d);
    let opt_i64 = |k: &str| params.get(k).and_then(Value::as_i64);

    match op {
        "rossi.preferences" => crate::rossi::preferences(handle, str_arg("uniqueKey")),
        "rossi.highlights" => {
            use std::sync::Mutex;
            use venire_state_core::domain::rossi_highlights::Highlights;
            // Retain only matching preferences. A sync or an edit in Rossi invalidates
            // the index on the next query, even if the SQLite handle is unchanged.
            static INDEX: Mutex<Option<(Value, Highlights)>> = Mutex::new(None);
            let mut settings = crate::sync_ops::global_settings(handle)?;
            if let Some(map) = settings.as_object_mut() {
                map.retain(|k, _| {
                    matches!(
                        k.as_str(),
                        "favoriteTagSetting" | "favoriteArtistSetting" | "comicCardSetting"
                    )
                });
            }
            let mut cache = INDEX.lock().unwrap_or_else(|err| err.into_inner());
            if cache
                .as_ref()
                .is_some_and(|(previous, _)| previous != &settings)
            {
                *cache = None;
            }
            let (_, index) = cache.get_or_insert_with(|| {
                let index = Highlights::new(&settings);
                (settings, index)
            });
            Ok(Value::Array(
                params["items"]
                    .as_array()
                    .into_iter()
                    .flatten()
                    .map(|item| index.project(item))
                    .collect(),
            ))
        }
        "rossi.shelf" => crate::rossi_shelf::page(handle, params),
        "downloads.chapters" => crate::rossi::offline_chapters(handle, params),
        "sync.get" => crate::sync_ops::current_sync(handle),
        "offline.center" => crate::offline_center::snapshot(handle),
        "offline.list" => crate::offline::list(),
        "favorites.active_keys" => {
            let records = favorites::get_by_keys(handle, &string_array(params, "uniqueKeys")?)?;
            Ok(json!(
                records
                    .iter()
                    .filter(|row| row["deleted"] != true && row["deleted"] != 1)
                    .filter_map(|row| row["uniqueKey"].as_str())
                    .collect::<Vec<_>>()
            ))
        }
        "favorites.list" => Ok(json!(favorites::list_active(handle)?)),
        "favorites.get" => Ok(json!(favorites::get_by_key(handle, str_arg("uniqueKey"))?)),
        "favorites.count" => Ok(json!(favorites::count(handle)?)),
        "histories.list" => Ok(json!(histories::list_active(
            handle,
            bool_arg("ascending", false),
            opt_i64("limit"),
            opt_i64("offset"),
        )?)),
        "histories.get" => Ok(json!(histories::get_by_key(handle, str_arg("uniqueKey"))?)),
        "downloads.list" => Ok(json!(downloads::list_active(handle)?)),
        "downloads.get" => Ok(json!(downloads::get_by_key(handle, str_arg("uniqueKey"))?)),
        "download_tasks.list" => Ok(json!(download_tasks::get_all(handle)?)),
        "download_tasks.incomplete" => Ok(json!(download_tasks::list_incomplete(handle)?)),
        "folders.list" => Ok(json!(folders::list_active_by_type(
            handle,
            str_arg("typeData"),
            bool_arg("ascending", true),
        )?)),
        "folders.all" => Ok(json!(folders::get_all(handle)?)),
        "links.by_folder" => Ok(json!(links::list_active_by_folder(
            handle,
            params.get("folderSyncId").and_then(Value::as_str),
            str_arg("typeData"),
            bool_arg("ascending", false),
        )?)),
        "links.by_comic" => Ok(json!(links::list_active_by_comic(
            handle,
            str_arg("comicUniqueKey"),
            str_arg("typeData"),
        )?)),
        "follows.list" => Ok(json!(follows::list_active(handle)?)),
        "follows.get" => Ok(json!(follows::get_by_key(handle, str_arg("uniqueKey"))?)),
        "bookmarks.list" => Ok(json!(bookmarks::get_all(handle)?)),
        "subscriptions.list" => Ok(json!(search_subscriptions::list_active(handle)?)),
        "reader.read_chapters" => Ok(json!(reader::chapter_list_by_comic(
            handle,
            str_arg("source"),
            str_arg("comicId"),
        )?)),
        "reader.preference" => Ok(json!(reader::preference_get_by_key(
            handle,
            str_arg("uniqueKey"),
        )?)),
        other => bail!("unknown bookshelf query op: {other}"),
    }
}

pub fn mutate(handle: i64, op: &str, payload: &Value) -> Result<Value> {
    let record = payload.get("record").unwrap_or(payload);
    match op {
        "rossi.readerSettings" => crate::rossi::save_reader_settings(handle, record),
        "rossi.thumbnailStrip" => crate::rossi::save_thumbnail_strip(handle, record),
        "rossi.bindings" => crate::rossi::save_bindings(handle, record),
        "sync.save" => crate::sync_ops::save_sync(handle, record),
        "offline.enqueue" => crate::offline_center::enqueue(record),
        "offline.control" => crate::offline_center::control(record),
        "offline.change" => crate::offline::change(record),
        "reader.progress" | "reader.mark" => transaction(handle, |tx| {
            save_reading(tx, record, op == "reader.progress")
        }),
        "subscriptions.save" | "bookmarks.save" => transaction(handle, |tx| {
            crate::updates::save(tx, record, op == "subscriptions.save")
        }),
        "subscriptions.read" | "follows.read" => transaction(handle, |tx| {
            crate::updates::mark_read(
                tx,
                required(record, "uniqueKey")?,
                op == "subscriptions.read",
            )
        }),
        "favorites.save" => transaction(handle, |tx| {
            let key = required(record, "uniqueKey")?;
            let result = save_comic(tx, record, false)?;
            crate::rossi_shelf::ensure_link(tx, key, "favorite")?;
            if crate::sync_ops::global_settings(tx)?["autoFollowOnCollect"] == true
                && !follows::get_by_key(tx, key)?.is_some_and(|r| r["deleted"] != true)
            {
                save_comic(tx, record, true)?;
            }
            Ok(result)
        }),
        "follows.save" => save_comic(handle, record, true),
        "favorites.put" => Ok(json!({ "id": favorites::put(handle, record)? })),
        "favorites.delete_keys" => transaction(handle, |tx| {
            let keys = string_array(payload, "uniqueKeys")?;
            for key in &keys {
                crate::rossi_shelf::remove_favorite_links(tx, key)?;
            }
            Ok(json!({ "affected": favorites::mark_deleted_by_keys(tx, &keys)? }))
        }),
        "histories.put" => Ok(json!({ "id": histories::put(handle, record)? })),
        "histories.delete_keys" => {
            let keys = string_array(payload, "uniqueKeys")?;
            Ok(json!({ "affected": histories::mark_deleted_by_keys(handle, &keys)? }))
        }
        "downloads.put" => Ok(json!({ "id": downloads::put(handle, record)? })),
        "download_tasks.put" => Ok(json!({ "id": download_tasks::put(handle, record)? })),
        "download_tasks.remove" => {
            let id = payload
                .get("id")
                .and_then(Value::as_i64)
                .ok_or_else(|| anyhow!("missing id"))?;
            Ok(json!({ "affected": download_tasks::remove_by_id(handle, id)? }))
        }
        "folders.put" => Ok(json!({ "id": folders::put(handle, record)? })),
        "folders.remove" => {
            let id = payload
                .get("id")
                .and_then(Value::as_i64)
                .ok_or_else(|| anyhow!("missing id"))?;
            Ok(json!({ "affected": folders::remove_by_id(handle, id)? }))
        }
        "links.put" => Ok(json!({ "id": links::put(handle, record)? })),
        "links.remove" => {
            let id = payload
                .get("id")
                .and_then(Value::as_i64)
                .ok_or_else(|| anyhow!("missing id"))?;
            Ok(json!({ "affected": links::remove_by_id(handle, id)? }))
        }
        "follows.put" => Ok(json!({ "id": follows::put(handle, record)? })),
        "bookmarks.put" => Ok(json!({ "id": bookmarks::put(handle, record)? })),
        "bookmarks.remove" => {
            let id = payload
                .get("id")
                .and_then(Value::as_i64)
                .ok_or_else(|| anyhow!("missing id"))?;
            Ok(json!({ "affected": bookmarks::remove_by_id(handle, id)? }))
        }
        "subscriptions.put" => Ok(json!({ "id": search_subscriptions::put(handle, record)? })),
        "reader.chapter_put" => Ok(json!({ "id": reader::chapter_put(handle, record)? })),
        "reader.preference_put" => Ok(json!({ "id": reader::preference_put(handle, record)? })),
        other => bail!("unknown bookshelf mutate op: {other}"),
    }
}

fn string_array(payload: &Value, key: &str) -> Result<Vec<String>> {
    let arr = payload
        .get(key)
        .and_then(Value::as_array)
        .with_context(|| format!("missing string array '{key}'"))?;
    Ok(arr
        .iter()
        .filter_map(Value::as_str)
        .map(ToOwned::to_owned)
        .collect())
}

fn required<'a>(record: &'a Value, key: &str) -> Result<&'a str> {
    record
        .get(key)
        .and_then(Value::as_str)
        .filter(|s| !s.trim().is_empty())
        .with_context(|| format!("missing {key}"))
}

fn empty_comic(now: i64) -> Value {
    json!({"schemaVersion":1, "createdAt":now, "description":"", "creator":{},
        "cover":{}, "titleMeta":[], "metadata":[], "deleted":false})
}

// Breeze upserts by the numeric row id. Keep existing metadata and revive
// soft-deleted history entries when a comic is opened again.
fn save_reading(handle: i64, record: &Value, progress: bool) -> Result<Value> {
    let source = required(record, "source")?;
    let comic = required(record, "comicId")?;
    let chapter = required(record, "chapterId")?;
    let key = format!("{source}:{comic}");
    let chapter_key = format!("{key}:{chapter}");
    let now = breeze_core::db::row::now_millis();
    let mut read = reader::chapter_get_by_key(handle, &chapter_key)?.unwrap_or_else(|| json!({}));
    read["uniqueKey"] = json!(chapter_key);
    read["readAt"] = json!(now);
    read["updatedAt"] = json!(now);
    for field in [
        "source",
        "comicId",
        "chapterId",
        "chapterOrder",
        "chapterTitle",
    ] {
        read[field] = record[field].clone();
    }
    if progress {
        let mut history = histories::get_by_key(handle, &key)?
            .or(favorites::get_by_key(handle, &key)?.map(|mut v| {
                v.as_object_mut().unwrap().remove("id");
                v["createdAt"] = json!(now);
                v
            }))
            .unwrap_or_else(|| empty_comic(now));
        history["uniqueKey"] = json!(key);
        history["lastReadAt"] = json!(now);
        history["deleted"] = json!(false);
        for field in [
            "source",
            "comicId",
            "chapterId",
            "chapterTitle",
            "chapterOrder",
            "updatedAt",
        ] {
            history[field] = read[field].clone();
        }
        history["title"] = json!(required(record, "title")?);
        history["pageIndex"] = json!(record["pageIndex"].as_u64().unwrap_or(0));
        histories::put(handle, &history)?;
    }
    Ok(json!({"id":reader::chapter_put(handle, &read)?}))
}

pub(crate) fn transaction(handle: i64, f: impl FnOnce(i64) -> Result<Value>) -> Result<Value> {
    use breeze_core::db::sql;
    let tx = sql::begin(handle, true)?;
    match f(tx) {
        Ok(value) => {
            sql::commit(tx)?;
            Ok(value)
        }
        Err(error) => {
            let _ = sql::rollback(tx);
            Err(error)
        }
    }
}

fn save_comic(handle: i64, record: &Value, follow: bool) -> Result<Value> {
    let key = required(record, "uniqueKey")?;
    let now = breeze_core::db::row::now_millis();

    let mut row = if follow {
        follows::get_by_key(handle, key)?
    } else {
        favorites::get_by_key(handle, key)?
    }
    .unwrap_or_else(|| empty_comic(now));
    for field in [
        "source",
        "comicId",
        "title",
        "description",
        "cover",
        "creator",
        "titleMeta",
        "metadata",
        "uniqueKey",
    ] {
        if let Some(value) = record.get(field).filter(|v| !v.is_null()) {
            row[field] = value.clone();
        }
    }
    row["deleted"] = json!(false);
    row["updatedAt"] = json!(now);
    if follow {
        row["deleted"] = json!(record["deleted"].as_bool().unwrap_or(false));
        row["hasUpdate"] = json!(false);
        row["updateTime"] = json!(now);
        row["lastChapterCount"] = json!(record["chapterCount"].as_i64().unwrap_or_default());
        row["detectedChapterCount"] = json!(record["chapterCount"].as_i64().unwrap_or_default());
        row["detectedChapterTitle"] = json!(record["chapterTitle"].as_str().unwrap_or_default());
        return Ok(json!({"id": follows::put(handle,&row)?}));
    }
    Ok(json!({"id": favorites::put(handle, &row)?}))
}
