//! Data-only Rossi v2 backups. Archive I/O stays outside the trimmed Breeze dylib.
use crate::{storage, sync_ops};
use anyhow::{Context, Result, ensure};
use breeze_core::{
    db::repos::{download_tasks, sync_backup},
    sync::settings,
};
use serde_json::{Value, json};

fn portable_settings(data: &mut Value, current: Option<Value>) -> Result<()> {
    let rows = data["userSetting"]
        .as_array_mut()
        .context("missing user settings")?;
    ensure!(rows.len() <= 1, "multiple user settings");
    if let Some(row) = rows.first_mut() {
        let raw = row["globalSettingData"].as_str().unwrap_or_default();
        let source = if raw.is_empty() {
            row.get("globalSetting")
                .cloned()
                .unwrap_or_else(|| json!({}))
        } else {
            serde_json::from_str(raw)?
        };
        ensure!(source.is_object(), "invalid settings");
        let portable = settings::extract_syncable_settings_data(&source);
        let mut merged = current.unwrap_or_else(|| json!({}));
        for (path, value) in settings::flatten_setting_json(&portable) {
            // Flattening can introduce dotted aliases. Reject empty segments
            // and never replace a parent containing a device-local field.
            if path.split('.').any(str::is_empty)
                || settings::is_local_only_setting_path(&path)
                || settings::LOCAL_ONLY_SETTING_PATHS
                    .iter()
                    .any(|key| key.starts_with(&format!("{path}.")))
            {
                continue;
            }
            settings::set_setting_json_value(&mut merged, &path, value);
        }
        // Never transfer local account/session fields or the sync endpoint.
        *row = json!({"globalSettingData": merged.to_string()});
    }
    Ok(())
}

pub fn export() -> Result<Value> {
    let raw = sync_backup::collect_all_data_json(storage::handle()?, true, false, None)?;
    let mut data = serde_json::from_str(&raw)?;
    portable_settings(&mut data, None)?;
    // Upstream still collects these tables when download folders are disabled.
    for key in [
        "bikaComicDownload",
        "jmDownload",
        "unifiedComicDownload",
        "downloadTask",
    ] {
        data[key] = json!([]);
    }
    Ok(data)
}

pub fn restore(mut data: Value) -> Result<Value> {
    // The upstream transaction clears missing tables. Reject partial/corrupt
    // exports first, including rows it would otherwise silently discard.
    for key in [
        "bikaComicHistory",
        "jmFavorite",
        "jmHistory",
        "unifiedComicFavorite",
        "unifiedComicHistory",
        "comicFollow",
        "userSetting",
        "pluginConfig",
        "pluginInfo",
        "comicFolder",
        "comicLink",
        "comicReadPreference",
        "comicReadChapter",
        "comicChapterReadMark",
        "searchBookmark",
        "searchSubscription",
    ] {
        let rows = data[key].as_array().context("incomplete backup")?;
        ensure!(
            rows.iter()
                .all(|row| row.as_object().is_some_and(|m| !m.is_empty())),
            "invalid backup row"
        );
    }
    let state = storage::current()?;
    let config = state
        .downloads_dir
        .parent()
        .context("Rossi root")?
        .join("config");
    let _lease = crate::freya_sync::SyncState::try_acquire(&config)?.context("Rossi busy")?;
    let device = sync_ops::device_id(&config)?;
    crate::bookshelf::transaction(state.db_handle, |tx| {
        portable_settings(&mut data, Some(sync_ops::global_settings(tx)?))?;
        // Upstream always clears the queue, even for data-only imports.
        // Preserve the local rows in the same SQLite transaction.
        let queue = download_tasks::get_all(tx)?;
        sync_backup::restore_backup_data(tx, Some(&data.to_string()), false, &device)?;
        download_tasks::put_many(tx, &queue)?;
        Ok(json!({"restored":true}))
    })
}

#[test]
fn portable_settings_preserve_device_fields_and_filter_aliases() {
    let mut data = json!({"userSetting":[{"jmJwt":"local", "globalSetting":{
        "syncSetting":{"password":"source"},
        "syncSetting.password":"alias",".syncSetting.password":"alias",
        "eInkSetting":{},"bookshelfSetting":{"homePageIndex":8,"rows":6},
        "theme":"dark"
    }}]});
    let current = json!({"syncSetting":{"password":"destination"},"eInkSetting":{"enabled":true},
        "bookshelfSetting":{"homePageIndex":1}});
    portable_settings(&mut data, Some(current)).unwrap();
    let row = &data["userSetting"][0];
    assert!(row.get("jmJwt").is_none());
    let merged: Value = serde_json::from_str(row["globalSettingData"].as_str().unwrap()).unwrap();
    assert_eq!(
        merged,
        json!({"syncSetting":{"password":"destination"},"eInkSetting":{"enabled":true},
        "bookshelfSetting":{"homePageIndex":1,"rows":6},"theme":"dark"})
    );
    portable_settings(&mut data, None).unwrap();
    assert!(!data.to_string().contains("password"));
}
