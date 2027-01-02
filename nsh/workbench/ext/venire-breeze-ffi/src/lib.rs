//! Thin NSH Native Module (`nshm`) facade over trimmed `breeze-core`.
//!
//! Exposes `BreezeFacade` to TSX and `resolve_breeze_picture_sync` directly to
//! `venire-reader` so image bytes never traverse JS/JSON.

mod backup_ops;
pub mod bookshelf;
mod catalog;
// Only the upstream file lease and metadata are used. Desktop Skwir sync is host-owned.
#[allow(dead_code)]
#[path = "../../../../../vendor/rossi/rust/src/freya_sync.rs"]
mod freya_sync;
pub mod image_cache;
mod offline;
mod offline_center;
mod rossi;
mod rossi_download;
mod rossi_shelf;
pub mod search;
pub mod storage;
pub mod sync_ops;
mod updates;

use std::ffi::{CStr, CString, c_char};
use std::path::PathBuf;
use std::sync::OnceLock;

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
            Ok(st) => {
                // An invalid proxy must not make local books inaccessible or leak requests.
                let network_ready = rossi::apply_network(st.db_handle).is_ok();
                if network_ready {
                    sync_ops::schedule(st.db_handle);
                } else {
                    let _ = qjs::set_http_requests_blocked(true);
                }
                ok_json(json!({
                    "networkReady": network_ready,
                    "dbHandle": st.db_handle,
                    "dbPath": st.db_path,
                    "cacheDir": st.cache_dir,
                    "downloadsDir": st.downloads_dir,
                }))
            }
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
            Ok(mut items) => {
                for item in &mut items {
                    if let Some(info) = item["getInfoJson"].as_str() {
                        let links = venire_state_core::domain::rossi_plugins::discover::shortcuts(info);
                        item["shortcuts"] = Value::Array(links);
                    }
                }
                ok_json(json!({ "items": items }))
            }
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
        let mut payload = payload;
        let Some(uuid) = payload["uuid"].as_str().filter(|v| !v.trim().is_empty()) else {
            return err_json("missing plugin id");
        };
        if payload["originScript"]
            .as_str()
            .is_none_or(|s| s.trim().is_empty())
        {
            return err_json("empty plugin");
        }
        let now = breeze_core::db::row::now_millis();
        let previous = match plugins::get_info_by_uuid(handle, uuid) {
            Ok(value) => value,
            Err(err) => return err_json(err),
        };
        payload["updatedAt"] = json!(now);
        payload["scriptUpdatedAt"] = json!(now);
        payload["insertedAt"] = json!(now);
        if let Some(previous) = previous {
            for field in ["id", "insertedAt", "sortOrder"] {
                payload[field] = previous[field].clone();
            }
        } else if let Some(obj) = payload.as_object_mut() {
            obj.remove("id");
        }
        let id = match plugins::put_info_with_script(handle, &payload) {
            Ok(id) => id,
            Err(e) => return err_json(e),
        };
        if let (Some(uuid), Some(script)) = (
            payload.get("uuid").and_then(Value::as_str),
            payload.get("originScript").and_then(Value::as_str),
        ) && !uuid.trim().is_empty()
            && !script.trim().is_empty()
            && let Err(e) = qjs::qjs_replace_bundle(
                uuid.to_string(),
                uuid.to_string(),
                script.to_string(),
                None,
            )
            .await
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
        match qjs::qjs_task_call(
            plugin_id,
            task_group_key,
            false,
            None,
            None,
            fn_path,
            args_json,
        )
        .await
        {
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
            Ok(res) => ok_json(json!({
                "cancelled": res.cancelled,
                "notFound": res.not_found,
                "failedRuntimeGroups": res.failed_runtime_groups,
            })),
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
    qjs::qjs_replace_bundle(plugin_id.to_string(), plugin_id.to_string(), script, None).await?;
    Ok(())
}

#[cfg(test)]
mod tests;

static RUNTIME: OnceLock<std::result::Result<tokio::runtime::Runtime, String>> = OnceLock::new();

/// Dispatches a JSON request to the Breeze facade and returns a heap-allocated C string.
/// The caller must release it with `venire_breeze_free_string`.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn venire_breeze_dispatch_json(
    method: *const c_char,
    params_json: *const c_char,
) -> *mut c_char {
    let method = if method.is_null() {
        ""
    } else {
        // SAFETY: callers provide a NUL-terminated string for the duration of this call.
        unsafe { CStr::from_ptr(method) }.to_str().unwrap_or("")
    };
    let params = if params_json.is_null() {
        "{}"
    } else {
        // SAFETY: callers provide a NUL-terminated string for the duration of this call.
        unsafe { CStr::from_ptr(params_json) }
            .to_str()
            .unwrap_or("{}")
    };
    let response = dispatch_internal(method, params);
    CString::new(response)
        .unwrap_or_else(|_| CString::new("{\"ok\":false,\"error\":\"NUL in response\"}").unwrap())
        .into_raw()
}

/// Frees a string returned by `venire_breeze_dispatch_json`.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn venire_breeze_free_string(ptr: *mut c_char) {
    if !ptr.is_null() {
        // SAFETY: pointer was allocated by `CString::into_raw` in this library.
        unsafe { drop(CString::from_raw(ptr)) };
    }
}

fn dispatch_internal(method: &str, params_json: &str) -> String {
    let params: Value = match serde_json::from_str(params_json) {
        Ok(value) => value,
        Err(error) => return err_json(format!("invalid params JSON: {error}")),
    };
    let string = |key: &str| params.get(key).and_then(Value::as_str).unwrap_or_default();
    let boolean = |key: &str| params.get(key).and_then(Value::as_bool).unwrap_or(false);
    let runtime = match RUNTIME.get_or_init(|| {
        tokio::runtime::Builder::new_multi_thread()
            .enable_all()
            .build()
            .map_err(|error| error.to_string())
    }) {
        Ok(runtime) => runtime,
        Err(error) => return err_json(format!("unable to initialize Breeze runtime: {error}")),
    };
    match method {
        "status" => ok_json(json!({ "available": true })),
        "init_storage" => BreezeFacade::init_storage(params_json.to_owned()),
        "configure_network" => BreezeFacade::configure_network(params_json.to_owned()),
        "list_plugins" => BreezeFacade::list_plugins(),
        "install_plugin" => runtime.block_on(BreezeFacade::install_plugin(params_json.to_owned())),
        "set_plugin_enabled" => {
            BreezeFacade::set_plugin_enabled(string("uuid").to_owned(), boolean("enabled"))
        }
        "reorder_plugins" => BreezeFacade::reorder_plugins(params_json.to_owned()),
        "delete_plugin" => runtime.block_on(BreezeFacade::delete_plugin(string("uuid").to_owned())),
        "call_plugin" => runtime.block_on(BreezeFacade::call_plugin(
            string("pluginId").to_owned(),
            string("fnPath").to_owned(),
            string("argsJson").to_owned(),
            string("taskGroupKey").to_owned(),
        )),
        "cancel_task_group" => runtime.block_on(BreezeFacade::cancel_task_group(
            string("pluginId").to_owned(),
            string("taskGroupKey").to_owned(),
        )),
        "get_plugin_config" => BreezeFacade::get_plugin_config(
            string("pluginId").to_owned(),
            string("key").to_owned(),
            string("fallbackJson").to_owned(),
        ),
        "set_plugin_config" => BreezeFacade::set_plugin_config(
            string("pluginId").to_owned(),
            string("key").to_owned(),
            string("valueJson").to_owned(),
        ),
        "plugin_catalog" => match runtime.block_on(catalog::run(string("uuid"))) {
            Ok(data) => ok_json(data),
            Err(e) => err_json(e),
        },
        "refresh_updates" => match runtime.block_on(updates::refresh()) {
            Ok(data) => ok_json(data),
            Err(e) => err_json(e),
        },
        "aggregate_search" => {
            runtime.block_on(BreezeFacade::aggregate_search(params_json.to_owned()))
        }
        "bookshelf_query" => BreezeFacade::bookshelf_query(
            string("op").to_owned(),
            params
                .get("params")
                .cloned()
                .unwrap_or_else(|| json!({}))
                .to_string(),
        ),
        "bookshelf_mutate" => BreezeFacade::bookshelf_mutate(
            string("op").to_owned(),
            params
                .get("payload")
                .cloned()
                .unwrap_or_else(|| json!({}))
                .to_string(),
        ),
        "resolve_picture_file" => {
            runtime.block_on(BreezeFacade::resolve_picture_file(string("url").to_owned()))
        }
        "validate_cloud_sync" => BreezeFacade::validate_cloud_sync(params_json.to_owned()),
        "test_cloud_sync" => {
            runtime.block_on(BreezeFacade::test_cloud_sync(params_json.to_owned()))
        }
        "rossi_backup_export" => backup_ops::export().map(ok_json).unwrap_or_else(err_json),
        "rossi_backup_restore" => backup_ops::restore(params).map(ok_json).unwrap_or_else(err_json),
        "run_cloud_sync" => {
            let setting_json = params
                .get("setting")
                .filter(|setting| !setting.is_null())
                .map(Value::to_string)
                .unwrap_or_default();
            runtime.block_on(BreezeFacade::run_cloud_sync(
                string("mode").to_owned(),
                setting_json,
            ))
        }
        other => err_json(format!("unsupported Breeze command: {other}")),
    }
}
