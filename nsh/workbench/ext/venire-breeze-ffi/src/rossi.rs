//! Read Rossi's existing SQLite records in place. Do not expose proxy credentials,
//! sync secrets or the rest of the global settings document to the UI.
use crate::{bookshelf::transaction, storage, sync_ops::global_settings};
use anyhow::{Context, Result, ensure};
use breeze_core::{
    db::{
        repos::{downloads, user_settings},
        row::now_millis,
    },
    paths, qjs,
};
use serde_json::{Value, json};
use std::path::Path;

pub fn apply_network(handle: i64) -> Result<()> {
    let settings = global_settings(handle)?;
    if let Some(blocked) = settings["blockRustHttpRequests"].as_bool() {
        qjs::set_http_requests_blocked(blocked)?;
    }
    if let Some(blocked) = settings["blockPrivateNetwork"].as_bool() {
        qjs::set_allow_private_network(!blocked)?;
    }
    let proxy = &settings["proxySetting"];
    if proxy.is_object() || settings["socks5ProxyEnabled"].is_boolean() {
        let enabled = proxy["enabled"] == true;
        let address = proxy["address"].as_str().unwrap_or_default().trim();
        let socks = proxy["type"]
            .as_str()
            .unwrap_or_default()
            .starts_with("socks");
        let http = if enabled && !socks { address } else { "" };
        let socks = if enabled && socks {
            address
        } else if !proxy.is_object() && settings["socks5ProxyEnabled"] == true {
            settings["socks5Proxy"].as_str().unwrap_or_default()
        } else {
            ""
        };
        qjs::set_http_proxy(http.into())?;
        qjs::set_socks5_proxy(socks.into())?;
    }
    let doh = &settings["dohSetting"];
    if let Some(enabled) = doh["enabled"].as_bool() {
        let providers = doh["providers"]
            .as_array()
            .into_iter()
            .flatten()
            .filter_map(Value::as_str)
            .map(str::to_owned)
            .collect();
        qjs::set_doh_config(enabled, providers)?;
    }
    Ok(())
}

pub fn preferences(handle: i64) -> Result<Value> {
    let raw = global_settings(handle)?;
    let op = &raw["operationBindingSetting"];
    let read = &raw["readSetting"];
    let shelf = &raw["bookshelfSetting"];
    Ok(json!({
        "bindingsJson":op["bindingsJson"], "radialJson":op["radialJson"],
        "bindingsRuntime":op["bindingsRuntime"], "invertWheelDirection":op["invertWheelDirection"],
        "readMode":read["readMode"], "doublePageMode":read["doublePageMode"],
        "homePageIndex":shelf["homePageIndex"], "hideFavoriteFolders":shelf["hideFavoriteFolders"],
        "showPluginCloudFavorite":raw["showPluginCloudFavorite"],
        "showSearchBookmark":raw["showSearchBookmark"], "showSearchSubscription":raw["showSearchSubscription"],
        "autoFollowOnCollect":raw["autoFollowOnCollect"]
    }))
}

pub fn save_bindings(handle: i64, payload: &Value) -> Result<Value> {
    let entries = payload["bindings"].as_array().context("missing bindings")?;
    transaction(handle, |tx| {
        let mut settings = global_settings(tx)?;
        let op = &mut settings["operationBindingSetting"];
        let previous = op["bindingsJson"].as_str().unwrap_or_default().trim();
        let mut document = if previous.is_empty() {
            json!({"format":"operation-bindings","format_version":2})
        } else {
            serde_json::from_str::<Value>(previous)?
        };
        ensure!(
            document.is_object(),
            "invalid Rossi operation binding document"
        );
        document["bindings"] = json!(entries);
        op["bindingsJson"] = json!(document.to_string());
        settings["settingUpdatedAt"]["operationBindingSetting.bindingsJson"] = json!(now_millis());
        user_settings::put_global_setting_data(tx, &settings.to_string())?;
        Ok(json!(true))
    })
}

// Breeze stores the manifest as a JSON string. Old storageRoot values may still
// point at the pre-Freya application directory, so use the official hashed path.
pub fn offline_chapters(handle: i64, params: &Value) -> Result<Value> {
    let source = params["source"].as_str().context("source")?;
    let comic = params["comicId"].as_str().context("comicId")?;
    let Some(row) = downloads::get_by_key(handle, &format!("{source}:{comic}"))?
        .filter(|row| row["deleted"] != true)
    else {
        return Ok(json!([]));
    };
    let chapters = match &row["chapters"] {
        Value::String(raw) => serde_json::from_str(raw)?,
        value => value.clone(),
    };
    let root = storage::current()?.downloads_dir;
    let mut result = vec![];
    for ch in chapters.as_array().into_iter().flatten() {
        let Some(id) = ch["id"].as_str() else {
            continue;
        };
        let disk = ch["storageChapterId"]
            .as_str()
            .filter(|s| !s.is_empty())
            .unwrap_or(id);
        let Some(images) = ch["images"].as_array().filter(|v| !v.is_empty()) else {
            continue;
        };
        let files = images
            .iter()
            .map(|image| {
                let file = image["path"].as_str().or_else(|| image.as_str())?;
                let path = paths::download_asset_path(&root, source, comic, disk, file).ok()?;
                valid_file(&root, &path).then_some(path)
            })
            .collect::<Option<Vec<_>>>();
        if let Some(files) = files {
            result.push(
                json!({"source":source,"comicId":comic,"chapterId":id,"chapterTitle":ch["name"],
                "storageChapterId":disk,"order":ch["order"],"status":"completed","files":files}),
            );
        }
    }
    Ok(Value::Array(result))
}

fn valid_file(root: &Path, file: &Path) -> bool {
    file.metadata().is_ok_and(|m| m.is_file() && m.len() > 0)
        && file
            .canonicalize()
            .is_ok_and(|path| root.canonicalize().is_ok_and(|dir| path.starts_with(dir)))
}
