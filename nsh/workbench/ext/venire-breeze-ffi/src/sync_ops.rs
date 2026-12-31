//! WebDAV / S3 cloud sync adapter over `breeze_core::sync` (wire-compatible with upstream Breeze).
//!
//! Deliberately excludes any `breeze-server` remote server proxy mode.

use std::collections::BTreeMap;
use std::sync::OnceLock;

use anyhow::{Context, Result};
use breeze_core::db::repos::user_settings;
use breeze_core::db::sql;
use breeze_core::sync::{self, BlockMeta, SyncConfig, SyncEnv, SyncGate, SyncMode, SyncOverrides};
use serde_json::{Value, json};

const BLOCK_META_KEY: &str = "nsh.sync_settings_block_meta_v3";
const DEVICE_ID_KEY: &str = "nsh.sync_device_id";

static GATE: OnceLock<SyncGate> = OnceLock::new();

fn gate() -> &'static SyncGate {
    GATE.get_or_init(SyncGate::new)
}

pub struct NshSyncEnv {
    handle: i64,
    override_setting: Option<Value>,
    device_id: String,
}

impl NshSyncEnv {
    pub fn new(handle: i64, override_setting: Option<Value>) -> Result<Self> {
        let device_id = load_or_create_device_id(handle)?;
        Ok(Self {
            handle,
            override_setting,
            device_id,
        })
    }
}

impl SyncEnv for NshSyncEnv {
    fn handle(&self) -> i64 {
        self.handle
    }

    fn load_global_setting(&self) -> Result<Value> {
        if let Some(ref val) = self.override_setting {
            return merge_sync(global_settings(self.handle)?, val);
        }
        let raw = user_settings::get_global_setting_data(self.handle)?.unwrap_or_default();
        if raw.trim().is_empty() {
            return Ok(json!({}));
        }
        serde_json::from_str(&raw).context("parse globalSettingData JSON")
    }

    fn save_global_setting(&self, value: &Value) -> Result<()> {
        user_settings::put_global_setting_data(self.handle, &value.to_string())
    }

    fn load_block_meta(&self) -> Result<BTreeMap<String, BlockMeta>> {
        let raw = read_meta(self.handle, BLOCK_META_KEY)?;
        if raw.is_empty() {
            return Ok(BTreeMap::new());
        }
        let raw: BTreeMap<String, Value> =
            serde_json::from_str(&raw).context("parse sync block metadata")?;
        Ok(raw
            .into_iter()
            .map(|(key, value)| (key, BlockMeta::from_json(&value)))
            .collect())
    }

    fn save_block_meta(&self, meta: &BTreeMap<String, BlockMeta>) -> Result<()> {
        let raw: BTreeMap<String, Value> = meta
            .iter()
            .map(|(key, value)| (key.clone(), value.to_json()))
            .collect();
        write_meta(self.handle, BLOCK_META_KEY, &serde_json::to_string(&raw)?)
    }

    fn device_id(&self) -> &str {
        &self.device_id
    }
}

fn read_meta(handle: i64, key: &str) -> Result<String> {
    sql::with_conn_read(handle, |conn| {
        let mut stmt = conn.prepare_cached("SELECT value FROM app_meta WHERE key = ? LIMIT 1")?;
        let val = stmt
            .query_row([key], |row| row.get::<_, String>(0))
            .ok()
            .unwrap_or_default();
        Ok(val)
    })
}

fn write_meta(handle: i64, key: &str, value: &str) -> Result<()> {
    sql::with_conn_write(handle, |conn| {
        conn.execute(
            "INSERT INTO app_meta (key, value) VALUES (?, ?) \
             ON CONFLICT(key) DO UPDATE SET value = excluded.value",
            [key, value],
        )?;
        Ok(())
    })
}

fn load_or_create_device_id(handle: i64) -> Result<String> {
    let existing = read_meta(handle, DEVICE_ID_KEY)?;
    if !existing.trim().is_empty() {
        return Ok(existing);
    }
    let id = sync::new_device_id();
    write_meta(handle, DEVICE_ID_KEY, &id)?;
    Ok(id)
}

/// Validates a sync config JSON payload (`{ syncSetting: { ... } }`) without hitting the network.
pub fn validate_sync_config(setting_json: &Value) -> Value {
    let cfg = SyncConfig::from_setting_json(setting_json);
    json!({
        "configured": cfg.is_configured(),
        "service": cfg.service.name(),
        "syncSettings": cfg.sync_settings,
        "syncPlugins": cfg.sync_plugins,
        "autoSync": cfg.auto_sync,
        "intervalSeconds": cfg.interval_seconds,
    })
}

pub async fn test_connection(setting_json: &Value) -> Result<()> {
    let cfg = SyncConfig::from_setting_json(setting_json);
    sync::test_connection(&cfg).await
}

pub async fn run(
    handle: i64,
    mode_str: &str,
    setting_json: Option<Value>,
    sync_settings: Option<bool>,
    sync_plugins: Option<bool>,
) -> Result<Value> {
    let mode = SyncMode::parse(mode_str).unwrap_or(SyncMode::Auto);
    let env = NshSyncEnv::new(handle, setting_json)?;
    let outcome = sync::run_sync(
        &env,
        gate(),
        mode,
        SyncOverrides {
            sync_settings,
            sync_plugins,
        },
    )
    .await?;
    Ok(outcome.to_json())
}

pub(crate) fn global_settings(handle: i64) -> Result<Value> {
    let text = user_settings::get_global_setting_data(handle)?.unwrap_or_default();
    if text.trim().is_empty() {
        return Ok(json!({}));
    }
    let data: Value = serde_json::from_str(&text)?;
    anyhow::ensure!(data.is_object(), "invalid Breeze settings");
    Ok(data)
}

pub fn current_sync(handle: i64) -> Result<Value> {
    let settings = global_settings(handle)?;
    Ok(json!({"syncSetting":settings["syncSetting"]}))
}

// Preserve unrelated Rossi preferences and remote options that are not exposed in NSH.
fn merge_sync(mut settings: Value, payload: &Value) -> Result<Value> {
    let patch = payload["syncSetting"]
        .as_object()
        .context("missing syncSetting")?;
    if !settings["syncSetting"].is_object() {
        settings["syncSetting"] = json!({});
    }
    for (key, val) in patch {
        let field = &mut settings["syncSetting"][key];
        if let (Some(old), Some(new)) = (field.as_object_mut(), val.as_object()) {
            old.extend(new.clone());
        } else {
            *field = val.clone();
        }
    }
    Ok(settings)
}

pub fn save_sync(handle: i64, payload: &Value) -> Result<Value> {
    let merged = merge_sync(global_settings(handle)?, payload)?;
    user_settings::put_global_setting_data(handle, &merged.to_string())?;
    schedule(handle);
    Ok(json!(true))
}

// Do not implicitly start network writes for old databases whose autoSync
// was never explicitly selected. A changed setting invalidates the timer.
pub(crate) fn schedule(handle: i64) {
    use std::sync::atomic::{AtomicU64, Ordering};
    static GENERATION: AtomicU64 = AtomicU64::new(0);
    let ticket = GENERATION.fetch_add(1, Ordering::AcqRel) + 1;
    let Some(Ok(runtime)) = crate::RUNTIME.get() else {
        return;
    };
    runtime.spawn(async move {
        while ticket == GENERATION.load(Ordering::Acquire) {
            let Ok(settings) = current_sync(handle) else {
                return;
            };
            let cfg = SyncConfig::from_setting_json(&settings);
            if settings["syncSetting"]["autoSync"] != true || !cfg.wants_auto_sync() {
                return;
            }
            tokio::time::sleep(std::time::Duration::from_secs(cfg.interval_seconds)).await;
            if ticket != GENERATION.load(Ordering::Acquire)
                || crate::storage::handle().ok() != Some(handle)
            {
                return;
            }
            if breeze_core::qjs::is_http_requests_blocked()
                || current_sync(handle).ok().as_ref() != Some(&settings)
            {
                continue;
            }
            if run(handle, "auto", None, None, None).await.is_err() {
                eprintln!("Rossi background sync failed, will retry on next interval");
            }
        }
    });
}
