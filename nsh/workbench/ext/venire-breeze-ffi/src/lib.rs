//! Thin NSH Native Module (`nshm`) facade over trimmed `breeze-core`.
//!
//! Exposes `BreezeFacade` to TSX and `resolve_breeze_picture_sync` directly to
//! `venire-reader` so image bytes never traverse JS/JSON.

pub mod bookshelf;
pub mod image_cache;
pub mod search;
pub mod storage;
pub mod sync_ops;

use std::path::PathBuf;

use breeze_core::db::{plugin_config, repos::plugins};
use breeze_core::qjs;
use nsh_core::prelude::*;
use serde::Deserialize;
use serde_json::{Value, json};

pub use image_cache::{is_breeze_picture_url, resolve_breeze_picture_sync};

#[native_module("venire-breeze-nshm")]
fn native(registry: &mut Registry) {
    registry.module::<BreezeFacade>();
}

fn ok_json(data: Value) -> String {
    json!({ "ok": true, "data": data }).to_string()
}

fn err_json(msg: impl ToString) -> String {
    json!({ "ok": false, "error": msg.to_string() }).to_string()
}

#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
struct NetworkConfigPayload {
    http_proxy: Option<String>,
    socks5_proxy: Option<String>,
    doh_enabled: Option<bool>,
    doh_providers: Option<Vec<String>>,
    tls_verify: Option<bool>,
    allow_private_network: Option<bool>,
    requests_blocked: Option<bool>,
    error_stack_enabled: Option<bool>,
}

/// Thin NSH facade for the Rossi aggregator comic hub (`breeze-core`).
#[module]
pub struct BreezeFacade;

#[module]
impl BreezeFacade {
    /// Initializes SQLite v5 storage under `~/.freya/projects/rossi/` (or caller-provided paths).
    pub fn init_storage(config_json: String) -> String {
        let parsed: Value = serde_json::from_str(&config_json).unwrap_or_else(|_| json!({}));
        let base_dir = parsed
            .get("baseDir")
            .and_then(Value::as_str)
            .filter(|s| !s.trim().is_empty())
            .map(PathBuf::from)
            .or_else(|| storage::default_root_dir().ok());
        let Some(base_dir) = base_dir else {
            return err_json("unable to resolve Rossi storage root");
        };
        let (def_db, def_cache, def_dl) = storage::default_paths(&base_dir);
        let db_path = parsed
            .get("dbPath")
            .and_then(Value::as_str)
            .filter(|s| !s.trim().is_empty())
            .map(PathBuf::from)
            .unwrap_or(def_db);
        let cache_dir = parsed
            .get("cacheDir")
            .and_then(Value::as_str)
            .filter(|s| !s.trim().is_empty())
            .map(PathBuf::from)
            .unwrap_or(def_cache);
        let downloads_dir = parsed
            .get("downloadsDir")
            .and_then(Value::as_str)
            .filter(|s| !s.trim().is_empty())
            .map(PathBuf::from)
            .unwrap_or(def_dl);
        let app_version = parsed.get("appVersion").and_then(Value::as_str);

        match storage::init_storage(db_path, cache_dir, downloads_dir, app_version) {
            Ok(st) => ok_json(json!({
                "dbHandle": st.db_handle,
                "dbPath": st.db_path,
                "cacheDir": st.cache_dir,
                "downloadsDir": st.downloads_dir,
            })),
            Err(e) => err_json(e),
        }
    }

    /// Synchronizes global proxy / SOCKS5 / DoH / TLS settings into `breeze-core::qjs`.
    pub fn configure_network(config_json: String) -> String {
        let cfg: NetworkConfigPayload = match serde_json::from_str(&config_json) {
            Ok(c) => c,
            Err(e) => return err_json(format!("invalid network config JSON: {e}")),
        };
        if let Some(proxy) = cfg.http_proxy
            && let Err(e) = qjs::set_http_proxy(proxy)
        {
            return err_json(e);
        }
        if let Some(socks) = cfg.socks5_proxy
            && let Err(e) = qjs::set_socks5_proxy(socks)
        {
            return err_json(e);
        }
        if let Some(enabled) = cfg.doh_enabled
            && let Err(e) = qjs::set_doh_config(enabled, cfg.doh_providers.unwrap_or_default())
        {
            return err_json(e);
        }
        if let Some(tls) = cfg.tls_verify
            && let Err(e) = qjs::set_tls_verify_enabled(tls)
        {
            return err_json(e);
        }
        if let Some(allow_private) = cfg.allow_private_network
            && let Err(e) = qjs::set_allow_private_network(allow_private)
        {
            return err_json(e);
        }
        if let Some(blocked) = cfg.requests_blocked
            && let Err(e) = qjs::set_http_requests_blocked(blocked)
        {
            return err_json(e);
        }
        if let Some(stack) = cfg.error_stack_enabled
            && let Err(e) = qjs::set_qjs_error_stack_enabled(stack)
        {
            return err_json(e);
        }
        ok_json(json!({ "applied": true }))
    }

    /// Lists all installed plugin metadata rows (without heavy JS bundle bodies).
    pub fn list_plugins() -> String {
        let res = storage::handle().and_then(plugins::list_infos);
        match res {
            Ok(items) => ok_json(json!({ "items": items })),
            Err(e) => err_json(e),
        }
    }

    /// Installs or updates a plugin info row and optional JS bundle source.
    pub async fn install_plugin(payload_json: String) -> String {
        let payload: Value = match serde_json::from_str(&payload_json) {
            Ok(v) => v,
            Err(e) => return err_json(format!("invalid plugin payload: {e}")),
        };
        let handle = match storage::handle() {
            Ok(h) => h,
            Err(e) => return err_json(e),
        };
        let id = match plugins::put_info_with_script(handle, &payload) {
            Ok(id) => id,
            Err(e) => return err_json(e),
        };
        if let (Some(uuid), Some(script)) = (
            payload.get("uuid").and_then(Value::as_str),
            payload.get("originScript").and_then(Value::as_str),
        ) && !uuid.trim().is_empty()
            && !script.trim().is_empty()
            && let Err(e) = qjs::qjs_replace_bundle(uuid.to_string(), script.to_string(), None).await
        {
            return ok_json(json!({ "id": id, "loaded": false, "loadError": e.to_string() }));
        }
        ok_json(json!({ "id": id, "loaded": true }))
    }

    /// Toggles plugin enabled state.
    pub fn set_plugin_enabled(uuid: String, enabled: bool) -> String {
        let res = storage::handle().and_then(|handle| {
            let mut info = plugins::get_info_by_uuid(handle, &uuid)?
                .ok_or_else(|| anyhow::anyhow!("plugin not found: {uuid}"))?;
            if let Some(obj) = info.as_object_mut() {
                obj.insert("isEnabled".to_string(), Value::Bool(enabled));
            }
            plugins::put_info(handle, &info)
        });
        match res {
            Ok(id) => ok_json(json!({ "id": id, "enabled": enabled })),
            Err(e) => err_json(e),
        }
    }

    /// Persists plugin sort order given an ordered JSON array of UUID strings.
    pub fn reorder_plugins(uuids_json: String) -> String {
        let uuids: Vec<String> = match serde_json::from_str(&uuids_json) {
            Ok(list) => list,
            Err(e) => return err_json(format!("invalid uuid list: {e}")),
        };
        let res = storage::handle().and_then(|handle| {
            for (idx, uuid) in uuids.iter().enumerate() {
                if let Some(mut info) = plugins::get_info_by_uuid(handle, uuid)?
                    && let Some(obj) = info.as_object_mut()
                {
                    obj.insert("sortOrder".to_string(), json!(idx as i64));
                    plugins::put_info(handle, &info)?;
                }
            }
            Ok::<(), anyhow::Error>(())
        });
        match res {
            Ok(()) => ok_json(json!({ "count": uuids.len() })),
            Err(e) => err_json(e),
        }
    }

    /// Soft-deletes a plugin and drops its QuickJS runtime.
    pub async fn delete_plugin(uuid: String) -> String {
        let handle = match storage::handle() {
            Ok(h) => h,
            Err(e) => return err_json(e),
        };
        let _ = qjs::qjs_drop_runtime(uuid.clone()).await;
        match plugins::get_info_by_uuid(handle, &uuid) {
            Ok(Some(mut info)) => {
                if let Some(obj) = info.as_object_mut() {
                    obj.insert("isDeleted".to_string(), Value::Bool(true));
                    obj.insert("isEnabled".to_string(), Value::Bool(false));
                }
                match plugins::put_info(handle, &info) {
                    Ok(id) => ok_json(json!({ "id": id })),
                    Err(e) => err_json(e),
                }
            }
            Ok(None) => err_json(format!("plugin not found: {uuid}")),
            Err(e) => err_json(e),
        }
    }

    /// Invokes a function exported by an installed Breeze QJS plugin.
    pub async fn call_plugin(
        plugin_id: String,
        fn_path: String,
        args_json: String,
        task_group_key: String,
    ) -> String {
        if let Err(e) = ensure_runtime_loaded(&plugin_id).await {
            return err_json(e);
        }
        match qjs::qjs_task_call(plugin_id, fn_path, args_json, task_group_key).await {
            Ok(bytes) => match serde_json::from_slice::<Value>(&bytes) {
                Ok(val) => ok_json(val),
                Err(_) => ok_json(Value::String(String::from_utf8_lossy(&bytes).into_owned())),
            },
            Err(e) => err_json(e),
        }
    }

    /// Cancels all in-flight plugin tasks belonging to a task group.
    pub async fn cancel_task_group(plugin_id: String, task_group_key: String) -> String {
        match qjs::qjs_cancel_tasks_by_group(plugin_id, task_group_key).await {
            Ok(res) => ok_json(json!({ "cancelledCount": res.cancelled_count })),
            Err(e) => err_json(e),
        }
    }

    /// Reads a plugin configuration key (empty key returns the full JSON object).
    pub fn get_plugin_config(plugin_id: String, key: String, fallback_json: String) -> String {
        match storage::handle()
            .and_then(|h| plugin_config::load_value(h, &plugin_id, &key, &fallback_json))
        {
            Ok(val) => ok_json(val),
            Err(e) => err_json(e),
        }
    }

    /// Merges a key/value pair into a plugin's persistent config JSON object.
    pub fn set_plugin_config(plugin_id: String, key: String, value_json: String) -> String {
        match storage::handle()
            .and_then(|h| plugin_config::save_value(h, &plugin_id, &key, &value_json))
        {
            Ok(()) => ok_json(json!({ "saved": true })),
            Err(e) => err_json(e),
        }
    }

    /// Runs concurrent aggregate search across multiple Breeze plugins with OpenCC masking.
    pub async fn aggregate_search(request_json: String) -> String {
        let req: search::AggregateSearchRequest = match serde_json::from_str(&request_json) {
            Ok(r) => r,
            Err(e) => return err_json(format!("invalid aggregate search request: {e}")),
        };
        for id in &req.plugin_ids {
            let _ = ensure_runtime_loaded(id).await;
        }
        match search::run_aggregate_search(req).await {
            Ok(resp) => ok_json(serde_json::to_value(resp).unwrap_or_else(|_| json!({}))),
            Err(e) => err_json(e),
        }
    }

    /// Queries Breeze bookshelf SQLite tables.
    pub fn bookshelf_query(op: String, params_json: String) -> String {
        let params: Value = serde_json::from_str(&params_json).unwrap_or_else(|_| json!({}));
        match storage::handle().and_then(|h| bookshelf::query(h, &op, &params)) {
            Ok(data) => ok_json(data),
            Err(e) => err_json(e),
        }
    }

    /// Mutates Breeze bookshelf SQLite tables.
    pub fn bookshelf_mutate(op: String, payload_json: String) -> String {
        let payload: Value = serde_json::from_str(&payload_json).unwrap_or_else(|_| json!({}));
        match storage::handle().and_then(|h| bookshelf::mutate(h, &op, &payload)) {
            Ok(data) => ok_json(data),
            Err(e) => err_json(e),
        }
    }

    /// Resolves a `venire-breeze://pic?d=...` URL to a local cached/downloaded file path.
    pub async fn resolve_picture_file(breeze_url: String) -> String {
        match image_cache::resolve_breeze_picture_async(&breeze_url).await {
            Ok(path) => ok_json(json!({ "path": path })),
            Err(e) => err_json(e),
        }
    }

    /// Validates WebDAV/S3 cloud sync config without network I/O.
    pub fn validate_cloud_sync(setting_json: String) -> String {
        let val: Value = match serde_json::from_str(&setting_json) {
            Ok(v) => v,
            Err(e) => return err_json(format!("invalid sync config: {e}")),
        };
        ok_json(sync_ops::validate_sync_config(&val))
    }

    /// Tests WebDAV/S3 connectivity using upstream-compatible `breeze-core::sync`.
    pub async fn test_cloud_sync(setting_json: String) -> String {
        let val: Value = match serde_json::from_str(&setting_json) {
            Ok(v) => v,
            Err(e) => return err_json(format!("invalid sync config: {e}")),
        };
        match sync_ops::test_connection(&val).await {
            Ok(()) => ok_json(json!({ "connected": true })),
            Err(e) => err_json(e),
        }
    }

    /// Runs a WebDAV/S3 sync (`auto` | `upload` | `forceUpload` | `download`).
    pub async fn run_cloud_sync(mode: String, setting_json: String) -> String {
        let handle = match storage::handle() {
            Ok(h) => h,
            Err(e) => return err_json(e),
        };
        let override_setting = if setting_json.trim().is_empty() {
            None
        } else {
            serde_json::from_str(&setting_json).ok()
        };
        match sync_ops::run(handle, &mode, override_setting, None, None).await {
            Ok(outcome) => ok_json(outcome),
            Err(e) => err_json(e),
        }
    }
}

async fn ensure_runtime_loaded(plugin_id: &str) -> anyhow::Result<()> {
    if qjs::is_qjs_runtime_initialized(plugin_id.to_string()).await? {
        return Ok(());
    }
    let handle = storage::handle()?;
    let script = plugins::get_script_by_uuid(handle, plugin_id)?;
    if script.trim().is_empty() {
        anyhow::bail!("plugin script missing for {plugin_id}");
    }
    qjs::qjs_replace_bundle(plugin_id.to_string(), script, None).await?;
    Ok(())
}

#[cfg(test)]
mod tests;
