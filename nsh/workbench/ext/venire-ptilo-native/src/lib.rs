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
    paths
}

fn dylib_filename() -> &'static str {
    #[cfg(target_os = "macos")]
    {
        "libptilo_uniffi.dylib"
    }
    #[cfg(target_os = "linux")]
    {
        "libptilo_uniffi.so"
    }
    #[cfg(not(any(target_os = "macos", target_os = "linux")))]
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
        if !path.is_file() {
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
}
