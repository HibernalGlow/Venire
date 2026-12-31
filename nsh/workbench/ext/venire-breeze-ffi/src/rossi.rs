//! Read Rossi's existing SQLite records in place. Do not expose proxy credentials,
//! sync secrets or the rest of the global settings document to the UI.
use crate::{bookshelf::transaction, storage, sync_ops::global_settings};
use anyhow::{Context, Result, ensure};
use breeze_core::{
    db::{
        repos::{downloads, reader, user_settings},
        row::now_millis,
    },
    paths, qjs,
};
use serde_json::{Value, json};
use std::path::Path;
use venire_state_core::domain::{reader_preferences, reader_wheel::WheelPaging};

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
        let url = if http.is_empty() || http.starts_with("http://") || http.starts_with("https://")
        {
            http.to_owned()
        } else {
            format!("http://{http}")
        };
        qjs::set_http_proxy(url)?;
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

pub fn preferences(handle: i64, key: &str) -> Result<Value> {
    let raw = global_settings(handle)?;
    let op = &raw["operationBindingSetting"];
    let wheel = serde_json::from_value::<WheelPaging>(op["wheelPaging"].clone())
        .ok()
        .filter(WheelPaging::valid)
        .unwrap_or_default();
    let read = &raw["readSetting"];
    let book = book_preference(handle, key)?
        .and_then(|row| serde_json::from_str::<Value>(row["overridesJson"].as_str()?).ok())
        .unwrap_or_default();
    let mut prefs = reader_preferences::project(read, &book);
    let shelf = &raw["bookshelfSetting"];
    let mut extra = json!({
        "wheelPaging": wheel,
        "bindingsJson":op["bindingsJson"], "radialJson":op["radialJson"],
        "bindingsRuntime":op["bindingsRuntime"], "invertWheelDirection":op["invertWheelDirection"],
        "thumbnailStripOriginalAspectRatio":raw["readSetting"]["thumbnailStripOriginalAspectRatio"].as_bool().unwrap_or(false),
        "noAnimation":read["noAnimation"].as_bool().unwrap_or(false),
        "homePageIndex":shelf["homePageIndex"], "hideFavoriteFolders":shelf["hideFavoriteFolders"],
        "hideDownloadFolders":shelf["hideDownloadFolders"], "maskedKeywords":raw["maskedKeywords"],
        "tabSide":raw["discoverSetting"]["tabSide"], "tabRailWidth":raw["discoverSetting"]["tabRailWidth"],
        "tabIconEnabled":raw["discoverSetting"]["tabIconEnabled"],
        "showPluginCloudFavorite":raw["showPluginCloudFavorite"],
        "showSearchBookmark":raw["showSearchBookmark"], "showSearchSubscription":raw["showSearchSubscription"],
        "autoFollowOnCollect":raw["autoFollowOnCollect"]
    });
    prefs.as_object_mut().unwrap().append(extra.as_object_mut().unwrap());
    Ok(prefs)
}

fn book_preference(handle: i64, key: &str) -> Result<Option<Value>> {
    if key.is_empty() {
        return Ok(None);
    }
    Ok(reader::preference_get_by_key(handle, key)?.filter(|v| v["deleted"] != true))
}

pub fn save_thumbnail_strip(handle: i64, payload: &Value) -> Result<Value> {
    save_reader_settings(
        handle,
        &json!({"uniqueKey":"","patch":{
            "showThumbnailStrip":payload["showThumbnailStrip"]
        }}),
    )
}

pub fn save_reader_settings(handle: i64, payload: &Value) -> Result<Value> {
    let book_key = payload["uniqueKey"]
        .as_str()
        .context("missing reader key")?;
    let mut fields = reader_preferences::patch(&payload["patch"]).map_err(anyhow::Error::msg)?;
    transaction(handle, |tx| {
        let now = now_millis();
        if fields.keys().any(|key| reader_preferences::is_layout(key))
            && let Some(mut row) = book_preference(tx, book_key)?
        {
            let text = row["overridesJson"].as_str().unwrap_or("{}");
            let mut book: Value = serde_json::from_str(text)?;
            ensure!(book.is_object(), "invalid Rossi book preferences");
            fields.retain(|key, value| {
                if reader_preferences::is_layout(key) {
                    book[key] = value.take();
                    return false;
                }
                true
            });
            let previous = row["updatedAt"]
                .as_str()
                .and_then(breeze_core::db::row::iso_to_millis)
                .unwrap_or(0);
            row["updatedAt"] = json!(now.max(previous.saturating_add(1)));
            row["overridesJson"] = book;
            reader::preference_put(tx, &row)?;
        }
        if !fields.is_empty() {
            let mut settings = global_settings(tx)?;
            for key in ["readSetting", "settingUpdatedAt"] {
                ensure!(
                    settings[key].is_null() || settings[key].is_object(),
                    "invalid Rossi {key}"
                );
            }
            for (key, value) in fields {
                let stamp = format!("readSetting.{key}");
                let previous = settings["settingUpdatedAt"][&stamp].as_i64().unwrap_or(0);
                settings["readSetting"][key] = value;
                settings["settingUpdatedAt"][stamp] = json!(now.max(previous.saturating_add(1)));
            }
            user_settings::put_global_setting_data(tx, &settings.to_string())?;
        }
        Ok(json!(true))
    })
}

pub fn save_bindings(handle: i64, payload: &Value) -> Result<Value> {
    let entries = payload["bindings"].as_array().context("missing bindings")?;
    let wheel = payload
        .get("wheelPaging")
        .map(|value| serde_json::from_value::<WheelPaging>(value.clone()))
        .transpose()?;
    ensure!(wheel.is_none_or(|w| w.valid()), "invalid wheel paging settings");
    transaction(handle, |tx| {
        let mut settings = global_settings(tx)?;
        ensure!(
            settings["operationBindingSetting"].is_null()
                || settings["operationBindingSetting"].is_object(),
            "invalid Rossi operation settings"
        );
        ensure!(
            settings["settingUpdatedAt"].is_null() || settings["settingUpdatedAt"].is_object(),
            "invalid Rossi setting timestamps"
        );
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
        let now = now_millis();
        if let Some(wheel) = wheel {
            op["wheelPaging"] = json!(wheel);
            settings["settingUpdatedAt"]["operationBindingSetting.wheelPaging"] = json!(now);
        }
        settings["settingUpdatedAt"]["operationBindingSetting.bindingsJson"] = json!(now);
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
    let selected = params["chapterId"].as_str();
    let Ok(canonical_root) = root.canonicalize() else {
        return Ok(json!([]));
    };
    for ch in chapters.as_array().into_iter().flatten() {
        let Some(id) = ch["id"].as_str() else {
            continue;
        };
        if selected.is_some_and(|chapter| chapter != id) {
            continue;
        }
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
                if let Some(page) = shared_page(&root, source, comic, disk, file) {
                    return Some(page);
                }
                for chapter in [disk, id] {
                    let path =
                        paths::download_asset_path(&root, source, comic, chapter, file).ok()?;
                    if valid_file(&canonical_root, &path) {
                        return Some(path);
                    }
                    if chapter == id {
                        break;
                    }
                }
                None
            })
            .collect::<Option<Vec<_>>>();
        if let Some(files) = files {
            result.push(
                json!({"source":source,"comicId":comic,"chapterId":id,"chapterTitle":ch["name"],
                "storageChapterId":disk,"order":ch["order"],"status":"completed",
                "files":selected.map(|_| files)}),
            );
        }
    }
    Ok(Value::Array(result))
}

pub(crate) fn valid_file(root: &Path, file: &Path) -> bool {
    file.metadata().is_ok_and(|m| m.is_file() && m.len() > 0)
        && file.canonicalize().is_ok_and(|path| path.starts_with(root))
}

// DownloadAssetStore.findExistingDownload treats shared Pixiv pages as the
// same work, even when Rossi's original extension differs after conversion.
pub(crate) fn shared_page(
    root: &Path,
    source: &str,
    comic: &str,
    disk: &str,
    name: &str,
) -> Option<std::path::PathBuf> {
    if source != "pixiv"
        || disk != comic
        || comic.is_empty()
        || !comic.bytes().all(|b| b.is_ascii_digit())
    {
        return None;
    }
    let project = root.parent()?;
    let projects = project.parent()?;
    if project.file_name()? != "rossi" || projects.file_name()? != "projects" {
        return None;
    }
    let shared = projects.parent()?.join("shared/downloads");
    let canonical = shared.canonicalize().ok()?;
    let dir = shared.join("pixiv").join(comic);
    let (stem, extension) = name.rsplit_once('.')?;
    let index = stem.strip_prefix(comic)?.strip_prefix("_p")?;
    if index.is_empty() || !index.bytes().all(|b| b.is_ascii_digit()) {
        return None;
    }
    let mut formats = vec![extension, "jpg", "png", "webp", "gif"];
    formats.retain(|ext| matches!(*ext, "jpg" | "png" | "webp" | "gif"));
    formats
        .into_iter()
        .map(|ext| dir.join(format!("{stem}.{ext}")))
        .find(|path| valid_file(&canonical, path))
}

#[cfg(test)]
#[test]
fn shared_pages_accept_reencoded_files_only_for_the_corresponding_work() -> Result<()> {
    let temp = tempfile::tempdir()?;
    let root = temp.path().join("projects/rossi/downloads");
    let folder = temp.path().join("shared/downloads/pixiv/123");
    std::fs::create_dir_all(&folder)?;
    let file = folder.join("123_p1.png");
    std::fs::write(&file, b"reencoded")?;
    assert_eq!(
        shared_page(&root, "pixiv", "123", "123", "123_p1.jpg"),
        Some(file)
    );
    assert!(shared_page(&root, "pixiv", "123", "123", "../123_p1.png").is_none());
    assert!(shared_page(&root, "other", "123", "123", "123_p1.png").is_none());
    Ok(())
}
