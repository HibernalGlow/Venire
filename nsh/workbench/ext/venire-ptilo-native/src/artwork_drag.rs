//! AppKit is invoked only from a user drag on the detail export control.
//! The promised image is resolved on the file promise worker after a drop.
use crate::{dispatch_blocking, facades};
use serde_json::Value;
use std::ffi::{CStr, CString, c_char};
use venire_state_core::domain::detail_panel::drag::{artwork_export, original_filename};

unsafe extern "C" {
    fn venire_ptilo_begin_drag(
        link: *const c_char,
        original: *const c_char,
        preview: *const c_char,
    );
}

pub fn begin(raw: &str) -> bool {
    let Ok(art) = serde_json::from_str::<Value>(raw) else {
        return false;
    };
    let Some(plan) = artwork_export(
        art["source"].as_str().unwrap_or_default(),
        art["id"].as_u64().unwrap_or_default(),
        art["novel"] == true,
        art["original"].as_str().unwrap_or_default(),
    ) else {
        return false;
    };
    let Ok(link) = CString::new(plan.link) else {
        return false;
    };
    let original = plan.original.and_then(|s| CString::new(s).ok());
    let preview = art["preview"]
        .as_str()
        .filter(|s| s.starts_with("file:///"))
        .and_then(|s| CString::new(s).ok());
    // Swift copies the strings before returning.
    unsafe {
        venire_ptilo_begin_drag(
            link.as_ptr(),
            original.as_ref().map_or(std::ptr::null(), |s| s.as_ptr()),
            preview.as_ref().map_or(std::ptr::null(), |s| s.as_ptr()),
        )
    };
    true
}

fn cached_original(url: &str) -> Option<CString> {
    original_filename(url)?;
    let args = facades::encode_media_fetch_image_params(url).ok()?;
    let raw = facades::normalize_rpc_envelope(dispatch_blocking("media.fetch_image", &args));
    let reply: Value = serde_json::from_str(&raw).ok()?;
    let path = reply["data"]["path"].as_str()?;
    if reply["ok"] != true || !std::path::Path::new(path).is_file() {
        return None;
    }
    CString::new(path).ok()
}

#[unsafe(no_mangle)]
unsafe extern "C" fn venire_ptilo_drag_original(raw: *const c_char) -> *mut c_char {
    if raw.is_null() {
        return std::ptr::null_mut();
    }
    // C string is borrowed for the synchronous duration of this call.
    let url = unsafe { CStr::from_ptr(raw) };
    std::panic::catch_unwind(|| url.to_str().ok().and_then(cached_original))
        .ok()
        .flatten()
        .map_or(std::ptr::null_mut(), CString::into_raw)
}

#[unsafe(no_mangle)]
unsafe extern "C" fn venire_ptilo_drag_free(raw: *mut c_char) {
    if !raw.is_null() {
        // Only pointers returned by venire_ptilo_drag_original are accepted.
        drop(unsafe { CString::from_raw(raw) });
    }
}
