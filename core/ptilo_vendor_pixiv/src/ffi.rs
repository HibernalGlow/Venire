use std::ffi::{CStr, CString};
use std::os::raw::c_char;
use std::sync::OnceLock;

use serde_json::{Value, json};
use tokio::runtime::Runtime;

use crate::VendorPixivService;

static RUNTIME: OnceLock<Runtime> = OnceLock::new();
static SERVICE: OnceLock<VendorPixivService> = OnceLock::new();

fn runtime() -> &'static Runtime {
    RUNTIME.get_or_init(|| {
        tokio::runtime::Builder::new_multi_thread()
            .worker_threads(2)
            .enable_all()
            .build()
            .expect("failed to build ptilo-vendor-pixiv tokio runtime")
    })
}

fn service() -> &'static VendorPixivService {
    SERVICE.get_or_init(VendorPixivService::new)
}

/// C-ABI JSON bridge entrypoint consumed directly by Dart `dart:ffi`
/// (`bridges/ptilo_jvm/lib/src/vendor_reused/ptilo_vendor_pixiv_ffi.dart`).
///
/// Caller MUST release the returned pointer using `ptilo_vendor_pixiv_free_string`.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn ptilo_vendor_pixiv_dispatch_json(
    method_ptr: *const c_char,
    params_json_ptr: *const c_char,
) -> *mut c_char {
    let method = if method_ptr.is_null() {
        ""
    } else {
        unsafe { CStr::from_ptr(method_ptr) }.to_str().unwrap_or("")
    };
    let params_raw = if params_json_ptr.is_null() {
        "{}"
    } else {
        unsafe { CStr::from_ptr(params_json_ptr) }
            .to_str()
            .unwrap_or("{}")
    };

    let params: Value = match serde_json::from_str(params_raw) {
        Ok(v) => v,
        Err(e) => {
            return into_c_string(json!({
                "ok": false,
                "error": {
                    "code": "INVALID_JSON",
                    "message": e.to_string(),
                    "retryable": false,
                }
            }));
        }
    };

    let result = runtime().block_on(service().dispatch_json(method, &params));
    let payload = match result {
        Ok(val) => val,
        Err(err) => json!({
            "ok": false,
            "error": {
                "code": "VENDOR_PIXIV_ERROR",
                "message": err.to_string(),
                "retryable": false,
            }
        }),
    };

    into_c_string(payload)
}

/// Releases a UTF-8 C string allocated by `ptilo_vendor_pixiv_dispatch_json`.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn ptilo_vendor_pixiv_free_string(ptr: *mut c_char) {
    if !ptr.is_null() {
        drop(unsafe { CString::from_raw(ptr) });
    }
}

fn into_c_string(val: Value) -> *mut c_char {
    let s = serde_json::to_string(&val).unwrap_or_else(|_| r#"{"ok":false}"#.to_string());
    CString::new(s)
        .unwrap_or_else(|_| CString::new(r#"{"ok":false}"#).expect("fallback json"))
        .into_raw()
}
