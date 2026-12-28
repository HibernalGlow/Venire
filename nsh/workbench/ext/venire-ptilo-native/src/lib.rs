//! NSH native module bridging directly to Venire's original Rust backend
//! (`libptilo_uniffi.dylib` / `ptilo-engine`) via C-ABI `dlopen`/`dlsym`.
//!
//! All blocking FFI / SQLite / Pixiv / Booru / media-cache calls execute off
//! the NSH engine thread via `nsh_core::blocking`.

use std::ffi::{CStr, CString, c_char, c_void};
use std::path::PathBuf;
use std::sync::OnceLock;

use nsh_core::prelude::*;

type DispatchJsonFn = unsafe extern "C" fn(*const c_char, *const c_char) -> *mut c_char;
type FreeStringFn = unsafe extern "C" fn(*mut c_char);

struct LoadedPtiloBackend {
    lib_path: String,
    dispatch_json: DispatchJsonFn,
    free_string: FreeStringFn,
}

static BACKEND: OnceLock<Result<LoadedPtiloBackend, String>> = OnceLock::new();
#[cfg(target_os = "android")]
static ANDROID_ENV: OnceLock<Result<AndroidFreyaEnvPlan, String>> = OnceLock::new();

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
        freya_home: clean_files.clone(),
        home: clean_files,
        xdg_config_home,
        xdg_data_home,
        fallback_db_path,
        freya_init_spec,
        has_storage_permission: effective_permission,
    })
}

fn format_android_env_plan_json(plan: &AndroidFreyaEnvPlan, platform: &str, applied: bool) -> String {
    format!(
        "{{\"ok\":true,\"applied\":{applied},\"platform\":{},\"filesDir\":{},\"freyaHome\":{},\"xdgConfigHome\":{},\"xdgDataHome\":{},\"fallbackDbPath\":{},\"hasStoragePermission\":{},\"freyaInitSpec\":{}}}",
        json_escape(platform),
        json_escape(&plan.files_dir),
        json_escape(&plan.freya_home),
        json_escape(&plan.xdg_config_home),
        json_escape(&plan.xdg_data_home),
        json_escape(&plan.fallback_db_path),
        plan.has_storage_permission,
        json_escape(&plan.freya_init_spec)
    )
}

#[cfg(target_os = "android")]
fn apply_android_freya_env_if_unset(
    files_dir: &str,
    shared_root: &str,
    has_storage_permission: bool,
) -> Result<&'static AndroidFreyaEnvPlan, &'static str> {
    let res = ANDROID_ENV.get_or_init(|| {
        let plan = build_android_freya_env_plan(files_dir, shared_root, has_storage_permission)?;
        for (key, value) in [
            ("HOME", plan.home.as_str()),
            ("FREYA_HOME", plan.freya_home.as_str()),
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
        Ok(plan)
    });
    match res {
        Ok(plan) => Ok(plan),
        Err(err) => Err(err.as_str()),
    }
}

#[native_module("venire-ptilo-native")]
fn native(registry: &mut Registry) {
    registry.module::<PtiloBackend>();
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

    /// Initializes Android app-private `HOME`/`FREYA_HOME` fallback paths without touching shared
    /// storage unless `has_storage_permission` is true and `shared_root` is a valid absolute path.
    /// Non-Android hosts validate and return the plan without mutating process env.
    pub fn init_android_paths(
        files_dir: String,
        shared_root: String,
        has_storage_permission: bool,
    ) -> String {
        #[cfg(target_os = "android")]
        {
            match apply_android_freya_env_if_unset(&files_dir, &shared_root, has_storage_permission)
            {
                Ok(plan) => format_android_env_plan_json(plan, "android", true),
                Err(err) => format!("{{\"ok\":false,\"applied\":false,\"error\":{}}}", json_escape(err)),
            }
        }
        #[cfg(not(target_os = "android"))]
        {
            match build_android_freya_env_plan(&files_dir, &shared_root, has_storage_permission) {
                Ok(plan) => format_android_env_plan_json(&plan, "host", false),
                Err(err) => format!("{{\"ok\":false,\"applied\":false,\"error\":{}}}", json_escape(&err)),
            }
        }
    }

    /// Asynchronously dispatches a JSON-RPC method to `ptilo-engine` on a blocking worker thread.
    pub async fn dispatch_json(method: String, params_json: String) -> String {
        #[cfg(not(target_arch = "wasm32"))]
        {
            match blocking(move || dispatch_blocking(&method, &params_json)).await {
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

    /// Synchronously dispatches a JSON-RPC method to `ptilo-engine` (prefer `dispatch_json` for I/O).
    pub fn dispatch_json_sync(method: String, params_json: String) -> String {
        dispatch_blocking(&method, &params_json)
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

fn dispatch_blocking(method: &str, params_json: &str) -> String {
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
}
