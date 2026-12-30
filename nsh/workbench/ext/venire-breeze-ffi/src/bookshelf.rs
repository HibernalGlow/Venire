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
            str_arg("typeData"),
            opt_i64("folderId").map(|_| str_arg("folderSyncId")),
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
        "favorites.put" => Ok(json!({ "id": favorites::put(handle, record)? })),
        "favorites.delete_keys" => {
            let keys = string_array(payload, "uniqueKeys")?;
            Ok(json!({ "affected": favorites::mark_deleted_by_keys(handle, &keys)? }))
        }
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
