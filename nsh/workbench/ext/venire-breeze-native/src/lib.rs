//! Featherweight NSH native module (`libc` + `nsh-core` only) that dynamically
//! loads the precompiled `libvenire_breeze_ffi.{dylib,so,dll}` (`breeze-core` +
//! `rquickjs_playground` / `quickjs-ng`) via `dlopen(..., RTLD_LOCAL | RTLD_NOW)`.
//!
//! `RTLD_LOCAL` strictly isolates Breeze's `quickjs-ng` C symbols from NSH's
//! built-in `quickjs-jit-sys` runtime and keeps `nsh dev` / `nsh test` builds fast.

use std::ffi::{CStr, CString, c_char, c_void};
use std::path::PathBuf;
use std::sync::OnceLock;

use nsh_core::prelude::*;

type DispatchJsonFn = unsafe extern "C" fn(*const c_char, *const c_char) -> *mut c_char;
type FreeStringFn = unsafe extern "C" fn(*mut c_char);

struct LoadedBreezeFfi {
    lib_path: String,
    dispatch_json: DispatchJsonFn,
    free_string: FreeStringFn,
}

static FFI: OnceLock<Result<LoadedBreezeFfi, String>> = OnceLock::new();

#[native_module("venire-breeze-native")]
fn native(registry: &mut Registry) {
    registry.module::<BreezeFacade>();
}

/// Thin NSH facade for the Rossi aggregator comic hub (`breeze-core` via RTLD_LOCAL cdylib).
#[module]
pub struct BreezeFacade;

#[module]
impl BreezeFacade {
    /// Returns JSON describing `libvenire_breeze_ffi` availability and resolved path.
    pub fn backend_status() -> String {
        dispatch_json_sync("status", "{}")
    }

    /// Initializes SQLite v5 storage under `~/.freya/projects/rossi/` (or caller-provided paths).
    pub fn init_storage(config_json: String) -> String {
        dispatch_json_sync("init_storage", &config_json)
    }

    /// Synchronizes global proxy / SOCKS5 / DoH / TLS settings into `breeze-core::qjs`.
    pub fn configure_network(config_json: String) -> String {
        dispatch_json_sync("configure_network", &config_json)
    }

    /// Lists all installed plugin metadata rows (without heavy JS bundle bodies).
    pub fn list_plugins() -> String {
        dispatch_json_sync("list_plugins", "{}")
    }

    /// Installs or updates a plugin info row and optional JS bundle source.
    pub async fn install_plugin(payload_json: String) -> String {
        run_blocking(move || dispatch_json_sync("install_plugin", &payload_json)).await
    }

    /// Toggles plugin enabled state.
    pub fn set_plugin_enabled(uuid: String, enabled: bool) -> String {
        let payload = format!(
            "{{\"uuid\":{},\"enabled\":{}}}",
            json_escape(&uuid),
            enabled
        );
        dispatch_json_sync("set_plugin_enabled", &payload)
    }

    /// Persists plugin sort order given an ordered JSON array of UUID strings.
    pub fn reorder_plugins(uuids_json: String) -> String {
        dispatch_json_sync("reorder_plugins", &uuids_json)
    }

    /// Soft-deletes a plugin and drops its QuickJS runtime.
    pub async fn delete_plugin(uuid: String) -> String {
        let payload = format!("{{\"uuid\":{}}}", json_escape(&uuid));
        run_blocking(move || dispatch_json_sync("delete_plugin", &payload)).await
    }

    /// Invokes a function exported by an installed Breeze QJS plugin.
    pub async fn call_plugin(
        plugin_id: String,
        fn_path: String,
        args_json: String,
        task_group_key: String,
    ) -> String {
        let payload = format!(
            "{{\"pluginId\":{},\"fnPath\":{},\"argsJson\":{},\"taskGroupKey\":{}}}",
            json_escape(&plugin_id),
            json_escape(&fn_path),
            json_escape(&args_json),
            json_escape(&task_group_key),
        );
        run_blocking(move || dispatch_json_sync("call_plugin", &payload)).await
    }

    /// Cancels all in-flight plugin tasks belonging to a task group.
    pub async fn cancel_task_group(plugin_id: String, task_group_key: String) -> String {
        let payload = format!(
            "{{\"pluginId\":{},\"taskGroupKey\":{}}}",
            json_escape(&plugin_id),
            json_escape(&task_group_key),
        );
        run_blocking(move || dispatch_json_sync("cancel_task_group", &payload)).await
    }

    /// Reads a plugin configuration key (empty key returns the full JSON object).
    pub fn get_plugin_config(plugin_id: String, key: String, fallback_json: String) -> String {
        let payload = format!(
            "{{\"pluginId\":{},\"key\":{},\"fallbackJson\":{}}}",
            json_escape(&plugin_id),
            json_escape(&key),
            json_escape(&fallback_json),
        );
        dispatch_json_sync("get_plugin_config", &payload)
    }

    /// Merges a key/value pair into a plugin's persistent config JSON object.
    pub fn set_plugin_config(plugin_id: String, key: String, value_json: String) -> String {
        let payload = format!(
            "{{\"pluginId\":{},\"key\":{},\"valueJson\":{}}}",
            json_escape(&plugin_id),
            json_escape(&key),
            json_escape(&value_json),
        );
        dispatch_json_sync("set_plugin_config", &payload)
    }

    /// Runs concurrent aggregate search across multiple Breeze plugins with OpenCC masking.
    pub async fn aggregate_search(request_json: String) -> String {
        run_blocking(move || dispatch_json_sync("aggregate_search", &request_json)).await
    }

    /// Empty uuid lists the catalog. Installation requires a listed uuid.
    pub async fn plugin_catalog(uuid: String) -> String {
        let payload = format!("{{\"uuid\":{}}}", json_escape(&uuid));
        run_blocking(move || dispatch_json_sync("plugin_catalog", &payload)).await
    }

    /// Check enabled sources without blocking the UI thread.
    pub async fn refresh_updates() -> String {
        run_blocking(|| dispatch_json_sync("refresh_updates", "{}")).await
    }

    /// Queries Breeze bookshelf SQLite tables.
    pub fn bookshelf_query(op: String, params_json: String) -> String {
        let payload = format!(
            "{{\"op\":{},\"params\":{}}}",
            json_escape(&op),
            normalize_json_arg(&params_json),
        );
        dispatch_json_sync("bookshelf_query", &payload)
    }

    /// Match card metadata off the UI thread, including the first dictionary load.
    pub async fn card_highlights(params_json: String) -> String {
        run_blocking(move || BreezeFacade::bookshelf_query("rossi.highlights".into(), params_json))
            .await
    }

    /// Mutates Breeze bookshelf SQLite tables.
    pub fn bookshelf_mutate(op: String, payload_json: String) -> String {
        let payload = format!(
            "{{\"op\":{},\"payload\":{}}}",
            json_escape(&op),
            normalize_json_arg(&payload_json),
        );
        dispatch_json_sync("bookshelf_mutate", &payload)
    }

    /// Resolves a `venire-breeze://pic?d=...` URL to a local cached/downloaded file path.
    pub async fn resolve_picture_file(breeze_url: String) -> String {
        let payload = format!("{{\"url\":{}}}", json_escape(&breeze_url));
        run_blocking(move || dispatch_json_sync("resolve_picture_file", &payload)).await
    }

    /// Validates WebDAV/S3 cloud sync config without network I/O.
    pub fn validate_cloud_sync(setting_json: String) -> String {
        dispatch_json_sync("validate_cloud_sync", &setting_json)
    }

    /// Tests WebDAV/S3 connectivity using upstream-compatible `breeze-core::sync`.
    pub async fn test_cloud_sync(setting_json: String) -> String {
        run_blocking(move || dispatch_json_sync("test_cloud_sync", &setting_json)).await
    }

    /// Runs a WebDAV/S3 sync (`auto` | `upload` | `forceUpload` | `download`).
    pub async fn run_cloud_sync(mode: String, setting_json: String) -> String {
        let payload = format!(
            "{{\"mode\":{},\"setting\":{}}}",
            json_escape(&mode),
            if setting_json.trim().is_empty() {
                "null".to_owned()
            } else {
                setting_json
            },
        );
        run_blocking(move || dispatch_json_sync("run_cloud_sync", &payload)).await
    }
}

/// Pure Rust synchronous dispatch helper (shared with `venire-reader`).
pub fn dispatch_json_sync(method: &str, params_json: &str) -> String {
    let lib = match load_ffi() {
        Ok(lib) => lib,
        Err(err) => {
            return format!(
                "{{\"ok\":false,\"available\":false,\"code\":\"FFI_UNAVAILABLE\",\"error\":{}}}",
                json_escape(err)
            );
        }
    };
    if method == "status" {
        return format!(
            "{{\"ok\":true,\"available\":true,\"data\":{{\"available\":true,\"libPath\":{}}}}}",
            json_escape(&lib.lib_path)
        );
    }
    let Ok(c_method) = CString::new(method) else {
        return "{\"ok\":false,\"error\":\"method contains NUL byte\"}".to_owned();
    };
    let normalized = if params_json.trim().is_empty() {
        "{}"
    } else {
        params_json
    };
    let Ok(c_params) = CString::new(normalized) else {
        return "{\"ok\":false,\"error\":\"params_json contains NUL byte\"}".to_owned();
    };

    // SAFETY: `c_method` and `c_params` are valid NUL-terminated UTF-8 strings;
    // the returned heap pointer is freed by the matching allocator in the dylib.
    let raw = unsafe { (lib.dispatch_json)(c_method.as_ptr(), c_params.as_ptr()) };
    if raw.is_null() {
        return "{\"ok\":false,\"error\":\"venire-breeze-ffi returned null\"}".to_owned();
    }
    let output = unsafe { CStr::from_ptr(raw) }
        .to_string_lossy()
        .into_owned();
    unsafe { (lib.free_string)(raw) };
    output
}

/// Pure Rust helper called from `venire-reader`'s I/O worker thread so Breeze
/// images and JM descrambling resolve directly to local paths with zero pixels in JS.
pub fn resolve_picture_sync(breeze_url: &str) -> Result<PathBuf, String> {
    let payload = format!("{{\"url\":{}}}", json_escape(breeze_url));
    let raw = dispatch_json_sync("resolve_picture_file", &payload);
    if !raw.contains("\"ok\":true") {
        return Err(raw);
    }
    extract_json_string_field(&raw, "path")
        .map(PathBuf::from)
        .ok_or_else(|| format!("missing path in breeze resolve response: {raw}"))
}

fn extract_json_string_field(json: &str, field: &str) -> Option<String> {
    let needle = format!("\"{field}\":\"");
    let start = json.find(&needle)? + needle.len();
    let bytes = json.as_bytes();
    let mut out = String::new();
    let mut i = start;
    while i < bytes.len() {
        match bytes[i] {
            b'"' => return Some(out),
            b'\\' if i + 1 < bytes.len() => {
                i += 1;
                match bytes[i] {
                    b'"' => out.push('"'),
                    b'\\' => out.push('\\'),
                    b'/' => out.push('/'),
                    b'n' => out.push('\n'),
                    b'r' => out.push('\r'),
                    b't' => out.push('\t'),
                    other => out.push(other as char),
                }
            }
            c => out.push(c as char),
        }
        i += 1;
    }
    None
}

async fn run_blocking(f: impl FnOnce() -> String + Send + 'static) -> String {
    match blocking(f).await {
        Ok(res) => res,
        Err(err) => format!(
            "{{\"ok\":false,\"error\":{}}}",
            json_escape(&err.to_string())
        ),
    }
}

fn lib_filename() -> &'static str {
    if cfg!(target_os = "macos") {
        "libvenire_breeze_ffi.dylib"
    } else if cfg!(target_os = "windows") {
        "venire_breeze_ffi.dll"
    } else {
        "libvenire_breeze_ffi.so"
    }
}

fn candidate_paths() -> Vec<PathBuf> {
    let name = lib_filename();
    let mut out = Vec::new();
    if let Ok(explicit) = std::env::var("VENIRE_BREEZE_FFI_LIB") {
        let trimmed = explicit.trim();
        if !trimmed.is_empty() {
            out.push(PathBuf::from(trimmed));
        }
    }
    let target = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../target");
    let profiles = if cfg!(debug_assertions) {
        ["debug", "release"]
    } else {
        ["release", "debug"]
    };
    for profile in profiles {
        out.push(target.join(profile).join(name));
    }
    out
}

fn load_ffi() -> Result<&'static LoadedBreezeFfi, &'static str> {
    FFI.get_or_init(load_ffi_inner)
        .as_ref()
        .map_err(|s| s.as_str())
}

#[cfg(unix)]
fn load_ffi_inner() -> Result<LoadedBreezeFfi, String> {
    let mut attempted = Vec::new();
    for path in candidate_paths() {
        if !path.is_file() {
            continue;
        }
        let path_str = path.to_string_lossy().into_owned();
        let Ok(c_path) = CString::new(path_str.as_str()) else {
            continue;
        };
        // SAFETY: `RTLD_LOCAL` strictly isolates Breeze's quickjs-ng C symbols
        // from NSH's quickjs-jit-sys symbols.
        let handle = unsafe { libc::dlopen(c_path.as_ptr(), libc::RTLD_NOW | libc::RTLD_LOCAL) };
        if handle.is_null() {
            attempted.push(format!("{path_str}: {}", last_dlerror()));
            continue;
        }
        if let Some(mut loaded) = resolve_symbols(handle) {
            loaded.lib_path = path_str;
            return Ok(loaded);
        }
        attempted.push(format!("{path_str}: missing exported symbols"));
    }
    Err(if attempted.is_empty() {
        format!(
            "{} not found (build ext/venire-breeze-ffi first)",
            lib_filename()
        )
    } else {
        attempted.join("; ")
    })
}

#[cfg(not(unix))]
fn load_ffi_inner() -> Result<LoadedBreezeFfi, String> {
    Err("dynamic loader for venire-breeze-ffi not implemented on this target".to_owned())
}

#[cfg(unix)]
fn resolve_symbols(handle: *mut c_void) -> Option<LoadedBreezeFfi> {
    let dispatch_sym =
        unsafe { libc::dlsym(handle, b"venire_breeze_dispatch_json\0".as_ptr().cast()) };
    let free_sym = unsafe { libc::dlsym(handle, b"venire_breeze_free_string\0".as_ptr().cast()) };
    if dispatch_sym.is_null() || free_sym.is_null() {
        return None;
    }
    let dispatch_json: DispatchJsonFn = unsafe { std::mem::transmute(dispatch_sym) };
    let free_string: FreeStringFn = unsafe { std::mem::transmute(free_sym) };
    Some(LoadedBreezeFfi {
        lib_path: String::new(),
        dispatch_json,
        free_string,
    })
}

#[cfg(unix)]
fn last_dlerror() -> String {
    let ptr = unsafe { libc::dlerror() };
    if ptr.is_null() {
        "unknown dlopen error".to_owned()
    } else {
        unsafe { CStr::from_ptr(ptr) }
            .to_string_lossy()
            .into_owned()
    }
}

fn normalize_json_arg(raw: &str) -> &str {
    let trimmed = raw.trim();
    if trimmed.is_empty() { "{}" } else { trimmed }
}

fn json_escape(input: &str) -> String {
    let mut out = String::with_capacity(input.len() + 2);
    out.push('"');
    for ch in input.chars() {
        match ch {
            '"' => out.push_str("\\\""),
            '\\' => out.push_str("\\\\"),
            '\n' => out.push_str("\\n"),
            '\r' => out.push_str("\\r"),
            '\t' => out.push_str("\\t"),
            c if (c as u32) < 0x20 => out.push_str(&format!("\\u{:04x}", c as u32)),
            c => out.push(c),
        }
    }
    out.push('"');
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn json_escape_and_path_extraction_work() {
        assert_eq!(json_escape("a\"b\\c\n"), "\"a\\\"b\\\\c\\n\"");
        let sample = "{\"ok\":true,\"data\":{\"path\":\"/tmp/img_1.webp\"}}";
        assert_eq!(
            extract_json_string_field(sample, "path").as_deref(),
            Some("/tmp/img_1.webp")
        );
    }

    #[test]
    fn backend_status_returns_valid_json_envelope() {
        let raw = BreezeFacade::backend_status();
        assert!(
            raw.contains("\"ok\":true") || raw.contains("\"ok\":false"),
            "unexpected status envelope: {raw}"
        );
        if std::env::var_os("VENIRE_BREEZE_FFI_LIB").is_some() {
            assert!(
                raw.contains("\"available\":true"),
                "explicit Breeze FFI library did not load: {raw}"
            );
        }
    }
}
