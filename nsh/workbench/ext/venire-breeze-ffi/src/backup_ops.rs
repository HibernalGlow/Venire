//! Data-only Rossi v2 backups. Archive I/O stays outside the trimmed Breeze dylib.
use crate::{storage, sync_ops};
use anyhow::{Context, Result, ensure};
use breeze_core::{db::repos::sync_backup, sync::settings};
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
    portable_settings(&mut data, Some(sync_ops::global_settings(state.db_handle)?))?;
    sync_backup::restore_backup_data(state.db_handle, Some(&data.to_string()), false, &device)?;
    Ok(json!({"restored":true}))
}
