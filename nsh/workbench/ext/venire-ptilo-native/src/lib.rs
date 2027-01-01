//! NSH native module bridging directly to Venire's original Rust backend
//! (`libptilo_uniffi.dylib` / `ptilo-engine`) via C-ABI `dlopen`/`dlsym`.
//!
//! All blocking FFI / SQLite / Pixiv / Booru / media-cache calls execute off
//! the NSH engine thread via `nsh_core::blocking`.

use std::ffi::{CStr, CString, c_char, c_void};
use std::path::PathBuf;
use std::sync::{OnceLock, RwLock};

use nsh_core::prelude::*;

#[cfg(target_os = "macos")]
mod artwork_drag;
mod facades;
mod download_center;
mod prisma_facade;
mod rpc_cache;
mod timeline_facade;
mod translation;

type DispatchJsonFn = unsafe extern "C" fn(*const c_char, *const c_char) -> *mut c_char;
type FreeStringFn = unsafe extern "C" fn(*mut c_char);

struct LoadedPtiloBackend {
    lib_path: String,
    dispatch_json: DispatchJsonFn,
    free_string: FreeStringFn,
}

static BACKEND: OnceLock<Result<LoadedPtiloBackend, String>> = OnceLock::new();
#[cfg(target_os = "android")]
static ANDROID_PROCESS_ENV_APPLIED: OnceLock<()> = OnceLock::new();
static ACTIVE_ANDROID_PLAN: RwLock<Option<AndroidFreyaEnvPlan>> = RwLock::new(None);
#[cfg(target_os = "android")]
const DEFAULT_ANDROID_SHARED_FREYA_ROOT: &str = "/storage/emulated/0/.freya";
#[cfg(target_os = "android")]
const DEFAULT_ANDROID_PRIVATE_FILES_DIR: &str = "/data/user/0/io.github.hibernalglow.venire/files";

#[derive(Debug, Clone, PartialEq, Eq)]
struct AndroidFreyaEnvPlan {
    files_dir: String,
    freya_home: String,
    home: String,
    xdg_config_home: String,
    xdg_data_home: String,
    fallback_db_path: String,
    freya_init_spec: String,
    has_storage_permission: bool,
    storage_mode: &'static str,
}

fn validate_android_abs_dir(raw: &str) -> Result<String, String> {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return Err("Android directory path must not be empty".to_owned());
    }
    if trimmed.contains('\0') {
        return Err("Android directory path must not contain NUL byte".to_owned());
    }
    if !trimmed.starts_with('/') {
        return Err("Android directory path must be absolute".to_owned());
    }
    let cleaned = if trimmed.len() > 1 {
        trimmed.trim_end_matches('/')
    } else {
        trimmed
    };
    if cleaned.is_empty() {
        Ok("/".to_owned())
    } else {
        Ok(cleaned.to_owned())
    }
}

#[cfg(any(target_os = "android", test))]
fn resolve_android_shared_ptilo_db_path(shared_root: &str) -> PathBuf {
    PathBuf::from(shared_root)
        .join("projects")
        .join("ptilo")
        .join("database")
        .join("ptilo_rust.db")
}

/// Probes whether the Android shared Freya directory (default `/storage/emulated/0/.freya`)
/// is readable/writable (i.e. `MANAGE_EXTERNAL_STORAGE` / all-files access has been granted).
#[cfg(any(target_os = "android", test))]
fn probe_android_shared_freya_root(shared_root: &str) -> bool {
    let root = std::path::Path::new(shared_root);
    let shared_db = resolve_android_shared_ptilo_db_path(shared_root);
    if std::fs::File::open(&shared_db).is_ok() {
        return true;
    }
    if root.join("manifest.json").is_file() && std::fs::read_dir(root).is_ok() {
        return true;
    }
    if root.is_dir() && std::fs::read_dir(root).is_ok() {
        let probe = root.join(".venire_nsh_probe");
        if std::fs::OpenOptions::new()
            .create(true)
            .write(true)
            .truncate(true)
            .open(&probe)
            .is_ok()
        {
            let _ = std::fs::remove_file(&probe);
            return true;
        }
    }
    if let Some(parent) = root.parent()
        && parent.is_dir()
    {
        let probe = parent.join(".venire_nsh_freya_probe");
        if std::fs::OpenOptions::new()
            .create(true)
            .write(true)
            .truncate(true)
            .open(&probe)
            .is_ok()
        {
            let _ = std::fs::remove_file(&probe);
            return true;
        }
    }
    false
}

fn build_android_freya_env_plan(
    files_dir: &str,
    shared_root: &str,
    has_storage_permission: bool,
) -> Result<AndroidFreyaEnvPlan, String> {
    let clean_files = validate_android_abs_dir(files_dir)?;
    let fallback_db_path = format!("{clean_files}/ptilo_rust.db");
    let xdg_config_home = format!("{clean_files}/.config");
    let xdg_data_home = format!("{clean_files}/.local/share");

    let effective_shared = if has_storage_permission && !shared_root.trim().is_empty() {
        Some(validate_android_abs_dir(shared_root)?)
    } else {
        None
    };
    let effective_permission = effective_shared.is_some();
    let storage_mode = if effective_permission {
        "shared_authorized"
    } else {
        "private_sandbox"
    };
    let freya_home = effective_shared
        .as_ref()
        .cloned()
        .unwrap_or_else(|| clean_files.clone());

    let freya_init_spec = match &effective_shared {
        Some(override_root) => format!(
            "{{\"platformOverrideRoot\":{},\"appPrivateRoot\":{},\"fallbackDbPath\":{},\"hasStoragePermission\":true,\"registerVenire\":true}}",
            json_escape(override_root),
            json_escape(&clean_files),
            json_escape(&fallback_db_path)
        ),
        None => format!(
            "{{\"appPrivateRoot\":{},\"fallbackDbPath\":{},\"hasStoragePermission\":false,\"registerVenire\":true}}",
            json_escape(&clean_files),
            json_escape(&fallback_db_path)
        ),
    };

    Ok(AndroidFreyaEnvPlan {
        files_dir: clean_files.clone(),
        freya_home,
        home: clean_files,
        xdg_config_home,
        xdg_data_home,
        fallback_db_path,
        freya_init_spec,
        has_storage_permission: effective_permission,
        storage_mode,
    })
}

fn format_android_env_plan_json(plan: &AndroidFreyaEnvPlan, platform: &str, applied: bool) -> String {
    format!(
        "{{\"ok\":true,\"initialized\":true,\"applied\":{applied},\"platform\":{},\"storageMode\":{},\"filesDir\":{},\"freyaHome\":{},\"xdgConfigHome\":{},\"xdgDataHome\":{},\"fallbackDbPath\":{},\"hasStoragePermission\":{},\"freyaInitSpec\":{}}}",
        json_escape(platform),
        json_escape(plan.storage_mode),
        json_escape(&plan.files_dir),
        json_escape(&plan.freya_home),
        json_escape(&plan.xdg_config_home),
        json_escape(&plan.xdg_data_home),
        json_escape(&plan.fallback_db_path),
        plan.has_storage_permission,
        json_escape(&plan.freya_init_spec)
    )
}

fn store_active_android_plan(plan: AndroidFreyaEnvPlan) -> AndroidFreyaEnvPlan {
    if let Ok(mut guard) = ACTIVE_ANDROID_PLAN.write() {
        *guard = Some(plan.clone());
    }
    plan
}

fn read_active_android_plan() -> Option<AndroidFreyaEnvPlan> {
    ACTIVE_ANDROID_PLAN
        .read()
        .ok()
        .and_then(|guard| guard.clone())
}

pub(crate) fn active_freya_home() -> Option<String> {
    read_active_android_plan().map(|plan| plan.freya_home)
}

#[cfg(target_os = "android")]
fn apply_android_freya_env_if_unset(
    files_dir: &str,
    shared_root: &str,
    has_storage_permission: bool,
) -> Result<AndroidFreyaEnvPlan, String> {
    let plan = build_android_freya_env_plan(files_dir, shared_root, has_storage_permission)?;
    let target_db_path = if plan.has_storage_permission {
        let shared_db = resolve_android_shared_ptilo_db_path(&plan.freya_home);
        if let Some(parent) = shared_db.parent() {
            let _ = std::fs::create_dir_all(parent);
        }
        shared_db.to_string_lossy().into_owned()
    } else {
        plan.fallback_db_path.clone()
    };
    ANDROID_PROCESS_ENV_APPLIED.get_or_init(|| {
        for (key, value) in [
            ("HOME", plan.home.as_str()),
            ("FREYA_HOME", plan.freya_home.as_str()),
            ("PTILO_RUST_DB_PATH", target_db_path.as_str()),
            ("XDG_CONFIG_HOME", plan.xdg_config_home.as_str()),
            ("XDG_DATA_HOME", plan.xdg_data_home.as_str()),
        ] {
            let needs_set = std::env::var_os(key).is_none_or(|v| v.is_empty());
            if needs_set {
                // SAFETY: Initialized once during early Android startup via `OnceLock`
                // before `ptilo-engine` spawns worker threads reading env paths.
                unsafe {
                    std::env::set_var(key, value);
                }
            }
        }
    });
    Ok(store_active_android_plan(plan))
}

#[cfg(target_os = "android")]
fn auto_init_android_freya_if_needed() {
    if read_active_android_plan().is_some() {
        return;
    }
    let files_dir = std::env::var("HOME")
        .ok()
        .filter(|v| v.trim().starts_with('/'))
        .or_else(|| {
            std::env::var("XDG_DATA_HOME")
                .ok()
                .filter(|v| v.trim().starts_with('/'))
        })
        .unwrap_or_else(|| DEFAULT_ANDROID_PRIVATE_FILES_DIR.to_owned());
    let shared_root = std::env::var("FREYA_SHARED_ROOT")
        .ok()
        .filter(|v| v.trim().starts_with('/'))
        .unwrap_or_else(|| DEFAULT_ANDROID_SHARED_FREYA_ROOT.to_owned());
    let granted = probe_android_shared_freya_root(&shared_root);
    let _ = apply_android_freya_env_if_unset(&files_dir, &shared_root, granted);
}

#[native_module("venire-ptilo-native")]
fn native(registry: &mut Registry) {
    registry.module::<PtiloBackend>();
    registry.module::<facades::PtiloSearchFacade>();
    registry.module::<facades::PtiloArtworkFacade>();
    registry.module::<facades::PtiloDownloadFacade>();
    registry.module::<facades::PtiloSyncFacade>();
    registry.module::<facades::PtiloSystemFacade>();
    registry.module::<prisma_facade::PtiloPrismaFacade>();
    registry.module::<timeline_facade::PtiloTimelineFacade>();
}

/// Bridge to Venire's original `ptilo-engine` Rust backend (`libptilo_uniffi.dylib`).
#[module]
pub struct PtiloBackend;

#[module]
impl PtiloBackend {
    /// Returns JSON describing whether the original Rust backend dylib is loaded and its path.
    pub fn backend_status() -> String {
        match load_backend() {
            Ok(lib) => format!(
                "{{\"ok\":true,\"available\":true,\"libPath\":{}}}",
                json_escape(&lib.lib_path)
            ),
            Err(err) => format!(
                "{{\"ok\":false,\"available\":false,\"error\":{}}}",
                json_escape(err)
            ),
        }
    }

    /// Initializes or updates Android app-private `HOME`/`FREYA_HOME` fallback paths without
    /// touching shared storage unless `has_storage_permission` is true and `shared_root` is a
    /// valid absolute path. Process env vars are applied once on Android; the active Freya init
    /// plan can safely upgrade from `private_sandbox` to `shared_authorized` after user consent.
    pub fn init_android_paths(
        files_dir: String,
        shared_root: String,
        has_storage_permission: bool,
    ) -> String {
        #[cfg(target_os = "android")]
        {
            match apply_android_freya_env_if_unset(&files_dir, &shared_root, has_storage_permission)
            {
                Ok(plan) => format_android_env_plan_json(&plan, "android", true),
                Err(err) => format!("{{\"ok\":false,\"initialized\":false,\"applied\":false,\"storageMode\":\"uninitialized\",\"error\":{}}}", json_escape(&err)),
            }
        }
        #[cfg(not(target_os = "android"))]
        {
            match build_android_freya_env_plan(&files_dir, &shared_root, has_storage_permission) {
                Ok(plan) => {
                    let stored = store_active_android_plan(plan);
                    format_android_env_plan_json(&stored, "host", false)
                }
                Err(err) => format!("{{\"ok\":false,\"initialized\":false,\"applied\":false,\"storageMode\":\"uninitialized\",\"error\":{}}}", json_escape(&err)),
            }
        }
    }

    /// Returns the currently active Android Freya path plan (auto-probing `/storage/emulated/0/.freya` once on Android).
    pub fn android_path_status() -> String {
        #[cfg(target_os = "android")]
        auto_init_android_freya_if_needed();

        let platform = if cfg!(target_os = "android") {
            "android"
        } else {
            "host"
        };
        match read_active_android_plan() {
            Some(plan) => format_android_env_plan_json(&plan, platform, cfg!(target_os = "android")),
            None => format!(
                "{{\"ok\":true,\"initialized\":false,\"applied\":false,\"platform\":{},\"storageMode\":\"uninitialized\",\"hasStoragePermission\":false}}",
                json_escape(platform)
            ),
        }
    }

    /// Asynchronously dispatches a JSON-RPC method to `ptilo-engine` on a blocking worker thread.
    /// Automatically serves persistent L1/L2 cached responses for read-only endpoints.
    /// Native translation methods and stored credentials bypass both cache layers.
    pub async fn dispatch_json(method: String, params_json: String) -> String {
        dispatch_async(method, params_json).await
    }

    /// Synchronously dispatches a JSON-RPC method to `ptilo-engine` (prefer `dispatch_json` for I/O).
    pub fn dispatch_json_sync(method: String, params_json: String) -> String {
        #[cfg(target_os = "macos")]
        if method == "detail.drag" {
            return serde_json::json!({"ok":true,"data":artwork_drag::begin(&params_json)}).to_string();
        }
        dispatch_blocking(&method, &params_json)
    }

    /// Reads a persistent L1/L2 cache entry stored under `<freya>/projects/ptilo/cache/nsh_rpc_cache/`.
    pub fn cache_get(scope: String, key: String, max_age_ms: f64) -> String {
        rpc_cache::cache_get_json(&scope, &key, max_age_ms)
    }

    /// Writes a persistent L1/L2 cache entry stored under `<freya>/projects/ptilo/cache/nsh_rpc_cache/`.
    pub fn cache_put(
        scope: String,
        key: String,
        payload_json: String,
        ttl_ms: f64,
        stale_ttl_ms: f64,
    ) -> String {
        rpc_cache::cache_put_json(&scope, &key, payload_json, ttl_ms, stale_ttl_ms)
    }

    /// Invalidates all persistent cache entries whose scope starts with `scope_prefix`.
    pub fn cache_invalidate(scope_prefix: String) -> String {
        rpc_cache::cache_invalidate_json(&scope_prefix)
    }

    /// Clears all persistent L1/L2 RPC cache entries.
    pub fn cache_clear() -> String {
        rpc_cache::cache_invalidate_json("")
    }

    /// Returns JSON metrics for the persistent L1/L2 RPC cache.
    pub fn cache_stats() -> String {
        rpc_cache::cache_stats_json()
    }
}

fn candidate_lib_paths() -> Vec<PathBuf> {
    let mut paths = Vec::new();
    if let Ok(explicit) = std::env::var("PTILO_NATIVE_LIB") {
        let trimmed = explicit.trim();
        if !trimmed.is_empty() {
            paths.push(PathBuf::from(trimmed));
        }
    }
    #[cfg(target_os = "android")]
    {
        // Prefer bare soname so Android's linker namespace resolves `lib/<abi>/libptilo_uniffi.so`.
        paths.push(PathBuf::from(dylib_filename()));
    }
    #[cfg(not(target_os = "android"))]
    {
        if let Ok(target_dir) = std::env::var("CARGO_TARGET_DIR") {
            let base = PathBuf::from(target_dir);
            paths.push(base.join("release").join(dylib_filename()));
            paths.push(base.join("debug").join(dylib_filename()));
        }
        let manifest_dir = PathBuf::from(env!("CARGO_MANIFEST_DIR"));
        if let Some(workbench_dir) = manifest_dir.parent().and_then(|p| p.parent()) {
            let workbench_target = workbench_dir.join("target");
            paths.push(workbench_target.join("release").join(dylib_filename()));
            paths.push(workbench_target.join("debug").join(dylib_filename()));
        }
        paths.push(PathBuf::from(format!("/Volumes/BOX/rossi-target/release/{}", dylib_filename())));
        paths.push(PathBuf::from(format!("/Volumes/BOX/rossi-target/debug/{}", dylib_filename())));
        paths.push(PathBuf::from(format!(
            "/Applications/Venire.app/Contents/Frameworks/{}",
            dylib_filename()
        )));
        if let Ok(home) = std::env::var("HOME") {
            paths.push(PathBuf::from(format!(
                "{home}/Applications/Venire Dev.app/Contents/Frameworks/{}",
                dylib_filename()
            )));
        }
    }
    paths
}

fn dylib_filename() -> &'static str {
    #[cfg(target_os = "macos")]
    {
        "libptilo_uniffi.dylib"
    }
    #[cfg(any(target_os = "linux", target_os = "android"))]
    {
        "libptilo_uniffi.so"
    }
    #[cfg(not(any(target_os = "macos", target_os = "linux", target_os = "android")))]
    {
        "ptilo_uniffi.dll"
    }
}

fn load_backend() -> Result<&'static LoadedPtiloBackend, &'static str> {
    match BACKEND.get_or_init(init_backend) {
        Ok(lib) => Ok(lib),
        Err(msg) => Err(msg.as_str()),
    }
}

#[cfg(unix)]
fn init_backend() -> Result<LoadedPtiloBackend, String> {
    #[cfg(target_os = "android")]
    auto_init_android_freya_if_needed();

    let mut tried = Vec::new();
    for path in candidate_lib_paths() {
        let is_bare_soname = cfg!(target_os = "android") && path.components().count() == 1;
        if !is_bare_soname && !path.is_file() {
            continue;
        }
        let path_str = path.to_string_lossy().into_owned();
        let Ok(c_path) = CString::new(path_str.as_str()) else {
            continue;
        };
        // SAFETY: `c_path` is a valid NUL-terminated path to a local shared library.
        let handle = unsafe { libc::dlopen(c_path.as_ptr(), libc::RTLD_NOW | libc::RTLD_LOCAL) };
        if handle.is_null() {
            let err = last_dlerror();
            tried.push(format!("{path_str}: {err}"));
            continue;
        }
        if let Some((dispatch_json, free_string)) = resolve_symbols(handle) {
            return Ok(LoadedPtiloBackend {
                lib_path: path_str,
                dispatch_json,
                free_string,
            });
        }
        tried.push(format!("{path_str}: missing dispatch/free symbols"));
    }

    if tried.is_empty() {
        Err(format!(
            "Original Rust backend ({}) not found. Set PTILO_NATIVE_LIB or build libptilo_uniffi.",
            dylib_filename()
        ))
    } else {
        Err(format!("Failed to load original Rust backend: {}", tried.join("; ")))
    }
}

#[cfg(not(unix))]
fn init_backend() -> Result<LoadedPtiloBackend, String> {
    Err("Dynamic loading of libptilo_uniffi is currently supported on Unix/macOS hosts.".to_owned())
}

#[cfg(unix)]
fn resolve_symbols(handle: *mut c_void) -> Option<(DispatchJsonFn, FreeStringFn)> {
    const PAIRS: &[(&[u8], &[u8])] = &[
        (
            b"ptilo_vendor_pixiv_dispatch_json\0",
            b"ptilo_vendor_pixiv_free_string\0",
        ),
        (
            b"ptilo_uniffi_c_dispatch_json\0",
            b"ptilo_uniffi_c_free_string\0",
        ),
    ];
    for (dispatch_name, free_name) in PAIRS {
        // SAFETY: `handle` is a valid `dlopen` handle and symbol names are NUL-terminated.
        let dispatch_sym = unsafe { libc::dlsym(handle, dispatch_name.as_ptr().cast()) };
        let free_sym = unsafe { libc::dlsym(handle, free_name.as_ptr().cast()) };
        if !dispatch_sym.is_null() && !free_sym.is_null() {
            // SAFETY: Symbols match the exported `extern "C"` signatures in `ptilo-engine`.
            let dispatch_fn: DispatchJsonFn = unsafe { std::mem::transmute(dispatch_sym) };
            let free_fn: FreeStringFn = unsafe { std::mem::transmute(free_sym) };
            return Some((dispatch_fn, free_fn));
        }
    }
    None
}

#[cfg(unix)]
fn last_dlerror() -> String {
    // SAFETY: `dlerror` returns a thread-local NUL-terminated error string or null.
    let ptr = unsafe { libc::dlerror() };
    if ptr.is_null() {
        "unknown dlopen error".to_owned()
    } else {
        // SAFETY: Non-null pointer returned by `dlerror` is valid C string until next dl* call.
        unsafe { CStr::from_ptr(ptr) }.to_string_lossy().into_owned()
    }
}

pub(crate) async fn dispatch_async(method: String, params_json: String) -> String {
    #[cfg(not(target_arch = "wasm32"))]
    {
        match blocking(move || dispatch_blocking_with_cache(&method, &params_json, true)).await {
            Ok(out) => out,
            Err(err) => format!(
                "{{\"ok\":false,\"error\":{{\"code\":\"BLOCKING_JOIN_ERROR\",\"message\":{}}}}}",
                json_escape(&err.to_string())
            ),
        }
    }
    #[cfg(target_arch = "wasm32")]
    {
        dispatch_blocking(&method, &params_json)
    }
}

pub(crate) fn dispatch_blocking(method: &str, params_json: &str) -> String {
    dispatch_blocking_with_cache(method, params_json, false)
}

fn dispatch_blocking_with_cache(method: &str, params_json: &str, on_worker: bool) -> String {
    if let Some(reply) = translation::dispatch(method, params_json, on_worker) {
        return reply;
    }
    if let Some(policy) = rpc_cache::policy_for_method(method) {
        let prepared = rpc_cache::prepare_rpc_params(method, params_json);
        let dir = rpc_cache::resolve_cache_dir();
        let now = rpc_cache::now_ms();

        if !prepared.force_refresh {
            match rpc_cache::lookup_in_dir(&dir, policy.scope, &prepared.cache_key, now, None) {
                rpc_cache::CacheLookup::Fresh(rec) => return rec.payload,
                rpc_cache::CacheLookup::Stale(rec) => {
                    if on_worker {
                        let swr_key = format!("{}::{}", policy.scope, prepared.cache_key);
                        if rpc_cache::try_begin_swr(&swr_key) {
                            let method_owned = method.to_owned();
                            let forward_owned = prepared.forward_params_json.clone();
                            let cache_key_owned = prepared.cache_key.clone();
                            let dir_owned = dir.clone();
                            let _ = std::thread::Builder::new()
                                .name("nsh-rpc-swr".to_owned())
                                .spawn(move || {
                                    let fresh = dispatch_blocking_raw(&method_owned, &forward_owned);
                                    if rpc_cache::is_cacheable_response(&fresh) {
                                        let _ = rpc_cache::store_in_dir(
                                            &dir_owned,
                                            policy.scope,
                                            &cache_key_owned,
                                            fresh,
                                            policy.ttl_ms,
                                            policy.stale_ttl_ms,
                                            rpc_cache::now_ms(),
                                        );
                                    }
                                    rpc_cache::end_swr(&swr_key);
                                });
                        }
                    }
                    return rec.payload;
                }
                rpc_cache::CacheLookup::Miss => {}
            }
        }

        let raw = dispatch_blocking_raw(method, &prepared.forward_params_json);
        if rpc_cache::is_cacheable_response(&raw) {
            let _ = rpc_cache::store_in_dir(
                &dir,
                policy.scope,
                &prepared.cache_key,
                raw.clone(),
                policy.ttl_ms,
                policy.stale_ttl_ms,
                rpc_cache::now_ms(),
            );
            return raw;
        }
        if let rpc_cache::CacheLookup::Fresh(rec) | rpc_cache::CacheLookup::Stale(rec) =
            rpc_cache::lookup_in_dir(&dir, policy.scope, &prepared.cache_key, rpc_cache::now_ms(), None)
        {
            return rec.payload;
        }
        return raw;
    }

    let raw = dispatch_blocking_raw(method, params_json);
    if rpc_cache::is_cacheable_response(&raw) {
        rpc_cache::invalidate_for_mutation(method);
    }
    raw
}

fn dispatch_blocking_raw(method: &str, params_json: &str) -> String {
    let lib = match load_backend() {
        Ok(lib) => lib,
        Err(err) => {
            return format!(
                "{{\"ok\":false,\"error\":{{\"code\":\"BACKEND_UNAVAILABLE\",\"message\":{}}}}}",
                json_escape(err)
            );
        }
    };

    let Ok(c_method) = CString::new(method) else {
        return "{\"ok\":false,\"error\":{\"code\":\"INVALID_ARGUMENT\",\"message\":\"method contains NUL byte\"}}".to_owned();
    };
    let normalized_params = if params_json.trim().is_empty() {
        "{}"
    } else {
        params_json
    };
    let Ok(c_params) = CString::new(normalized_params) else {
        return "{\"ok\":false,\"error\":{\"code\":\"INVALID_ARGUMENT\",\"message\":\"params_json contains NUL byte\"}}".to_owned();
    };

    // SAFETY: `c_method` and `c_params` are valid NUL-terminated strings; returned pointer is freed with `free_string`.
    let raw = unsafe { (lib.dispatch_json)(c_method.as_ptr(), c_params.as_ptr()) };
    if raw.is_null() {
        return "{\"ok\":false,\"error\":{\"code\":\"NULL_RESPONSE\",\"message\":\"ptilo-engine returned null\"}}".to_owned();
    }

    // SAFETY: `raw` is a valid heap-allocated C string returned by `ptilo-engine`.
    let output = unsafe { CStr::from_ptr(raw) }.to_string_lossy().into_owned();
    // SAFETY: Free the string using the exact matching allocator function from the same dylib.
    unsafe { (lib.free_string)(raw) };
    output
}

pub(crate) fn json_escape(input: &str) -> String {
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
    fn loads_original_rust_backend_and_pings() {
        let status = PtiloBackend::backend_status();
        assert!(
            status.contains("\"available\":true"),
            "expected original libptilo_uniffi.dylib to be available, got: {status}"
        );
        let pong = dispatch_blocking("system.ping", "{}");
        assert!(
            pong.contains("venire-single-rust"),
            "expected system.ping to return venire-single-rust, got: {pong}"
        );
    }

    #[test]
    fn android_env_plan_falls_back_to_private_files_dir_without_permission() {
        let plan = build_android_freya_env_plan(
            "/data/user/0/io.github.hibernalglow.venire/files/",
            "/storage/emulated/0/.freya",
            false,
        )
        .expect("private fallback plan should succeed");
        assert_eq!(plan.files_dir, "/data/user/0/io.github.hibernalglow.venire/files");
        assert_eq!(plan.home, plan.files_dir);
        assert_eq!(plan.freya_home, plan.files_dir);
        assert_eq!(
            plan.fallback_db_path,
            "/data/user/0/io.github.hibernalglow.venire/files/ptilo_rust.db"
        );
        assert!(!plan.has_storage_permission);
        assert!(plan.freya_init_spec.contains("\"hasStoragePermission\":false"));
        assert!(!plan.freya_init_spec.contains("platformOverrideRoot"));
    }

    #[test]
    fn android_env_plan_uses_shared_root_only_when_permission_granted() {
        let plan = build_android_freya_env_plan(
            "/data/user/0/io.github.hibernalglow.venire/files",
            "/storage/emulated/0/.freya/",
            true,
        )
        .expect("granted shared root plan should succeed");
        assert!(plan.has_storage_permission);
        assert_eq!(plan.freya_home, "/storage/emulated/0/.freya");
        assert!(plan
            .freya_init_spec
            .contains("\"platformOverrideRoot\":\"/storage/emulated/0/.freya\""));
        assert!(plan.freya_init_spec.contains("\"hasStoragePermission\":true"));

        let missing_shared = build_android_freya_env_plan(
            "/data/user/0/io.github.hibernalglow.venire/files",
            "   ",
            true,
        )
        .expect("blank shared root should fall back to private-only");
        assert!(!missing_shared.has_storage_permission);
        assert!(!missing_shared.freya_init_spec.contains("platformOverrideRoot"));
    }

    #[test]
    fn android_env_plan_rejects_empty_relative_or_nul_paths() {
        assert!(build_android_freya_env_plan("", "", false).is_err());
        assert!(build_android_freya_env_plan("relative/files", "", false).is_err());
        assert!(build_android_freya_env_plan("/data/user/0/a\0b", "", false).is_err());
        assert!(
            build_android_freya_env_plan(
                "/data/user/0/io.github.hibernalglow.venire/files",
                "relative/.freya",
                true
            )
            .is_err()
        );
    }

    #[test]
    fn android_path_plan_upgrades_from_private_to_shared_and_reverts_cleanly() {
        let priv_json = PtiloBackend::init_android_paths(
            "/data/user/0/io.github.hibernalglow.venire/files".to_owned(),
            "/storage/emulated/0/.freya".to_owned(),
            false,
        );
        assert!(priv_json.contains("\"ok\":true"));
        assert!(priv_json.contains("\"storageMode\":\"private_sandbox\""));
        assert!(priv_json.contains("\"hasStoragePermission\":false"));

        let status_after_priv = PtiloBackend::android_path_status();
        assert!(status_after_priv.contains("\"initialized\":true"));
        assert!(status_after_priv.contains("\"storageMode\":\"private_sandbox\""));

        let shared_json = PtiloBackend::init_android_paths(
            "/data/user/0/io.github.hibernalglow.venire/files".to_owned(),
            "/storage/emulated/0/.freya".to_owned(),
            true,
        );
        assert!(shared_json.contains("\"storageMode\":\"shared_authorized\""));
        assert!(shared_json.contains("\"hasStoragePermission\":true"));
        assert!(shared_json.contains("platformOverrideRoot"));

        let status_after_shared = PtiloBackend::android_path_status();
        assert!(status_after_shared.contains("\"storageMode\":\"shared_authorized\""));

        let revoked_json = PtiloBackend::init_android_paths(
            "/data/user/0/io.github.hibernalglow.venire/files".to_owned(),
            "/storage/emulated/0/.freya".to_owned(),
            false,
        );
        assert!(revoked_json.contains("\"storageMode\":\"private_sandbox\""));
        assert!(!revoked_json.contains("platformOverrideRoot"));
    }

    #[test]
    fn probe_android_shared_freya_root_detects_readable_freya_dir() {
        let tmp = std::env::temp_dir().join(format!("venire_freya_probe_{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&tmp);
        let db_dir = tmp.join("projects").join("ptilo").join("database");
        std::fs::create_dir_all(&db_dir).expect("create temp freya db dir");
        let db_path = resolve_android_shared_ptilo_db_path(&tmp.to_string_lossy());
        std::fs::write(&db_path, b"sqlite").expect("write temp db marker");
        assert!(probe_android_shared_freya_root(&tmp.to_string_lossy()));
        let _ = std::fs::remove_dir_all(&tmp);
    }
}
