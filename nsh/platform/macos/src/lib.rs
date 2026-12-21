//! View-only ABI for the AppKit runner. No business crate, no second event loop.
use nsh_platform_macos::{
    App, AppOptions, AppView, Bundle,
    objc2::{MainThreadMarker, rc::Retained},
    set_ui_sets,
};
use std::{
    ffi::{CStr, CString, c_char, c_void},
    path::Path,
    rc::Rc,
    sync::Once,
};

type Event = extern "C" fn(i64, *const c_char);
static REGISTRY: Once = Once::new();

/// # Safety
/// Runner supplies NUL-terminated strings, a process-lifetime callback and a
/// writable out pointer. Called on the main thread. View is borrowed until drop.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn venire_panel_create(
    id: i64,
    path: *const c_char,
    params: *const c_char,
    event: Event,
    view: *mut *mut c_void,
) -> *const AppView {
    std::panic::catch_unwind(|| {
        let mtm = MainThreadMarker::new()?;
        let file = unsafe { CStr::from_ptr(path) }.to_str().ok()?;
        // Only the runner's packaged bundle.js. Never accept external bytecode.
        let bundle = Bundle::read(Path::new(file)).ok()?;
        let initial = serde_json::from_slice(unsafe { CStr::from_ptr(params) }.to_bytes()).ok()?;
        REGISTRY.call_once(|| set_ui_sets(vec![nsh_base::registry()]));
        let app = AppView::new(mtm, AppOptions::default());
        app.host().set_params(initial);
        app.host().handle("panel.event", move |call| {
            if call.is_post()
                && let Ok(data) = CString::new(call.data().to_string())
            {
                event(id, data.as_ptr());
            }
        });
        app.load(App::Js(bundle));
        unsafe { *view = Retained::as_ptr(&app.view()).cast_mut().cast() };
        Some(Rc::into_raw(app))
    })
    .ok()
    .flatten()
    .unwrap_or(std::ptr::null())
}

/// # Safety
/// Live handle returned by create. Main thread only, valid UTF-8 JSON.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn venire_panel_theme(handle: *const AppView, json: *const c_char) -> bool {
    let Ok(value) = serde_json::from_slice(unsafe { CStr::from_ptr(json) }.to_bytes()) else {
        return false;
    };
    unsafe { &*handle }.host().send("theme", value).is_ok()
}

/// # Safety
/// Called once on the main thread, after detaching the view.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn venire_panel_drop(handle: *const AppView) {
    let app = unsafe { Rc::from_raw(handle) };
    app.host().remove_handler("panel.event");
    app.stop();
}
