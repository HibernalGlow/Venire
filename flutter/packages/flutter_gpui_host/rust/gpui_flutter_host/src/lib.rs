//! Generic macOS C ABI bridge for mounting any [`GpuiHostView`] inside an
//! existing AppKit host application (such as Flutter's macOS Runner) via
//! `gpui_platform::embedded_macos()`.
//!
//! Consumer `cdylib` crates implement [`GpuiHostView`] and invoke
//! [`export_gpui_host_view!`] to export the `gpui_host_*` C ABI symbols.

use std::cell::{Cell, RefCell};
use std::ffi::{CStr, CString, c_char, c_void};
use std::rc::Rc;

use gpui::{
    App, AppContext as _, ApplicationHandle, AssetSource, Bounds, Context, Render, Window,
    WindowBounds, WindowHandle, WindowOptions, px, size,
};
use raw_window_handle::{HasWindowHandle as _, RawWindowHandle};
use serde_json::{Value as JsonValue, json};

pub type EventCallback = extern "C" fn(i64, *const c_char);

/// Sends JSON events from a Rust GPUI view back to the Flutter host.
#[derive(Clone, Copy)]
pub struct EventEmitter {
    view_id: i64,
    callback: EventCallback,
}

impl EventEmitter {
    pub fn new(view_id: i64, callback: EventCallback) -> Self {
        Self { view_id, callback }
    }

    pub fn emit(&self, payload: &JsonValue) {
        if let Ok(text) = serde_json::to_string(payload)
            && let Ok(cstr) = CString::new(text)
        {
            (self.callback)(self.view_id, cstr.as_ptr());
        }
    }
}

/// Trait implemented by any GPUI root view embedded inside Flutter.
pub trait GpuiHostView: Render + Sized + 'static {
    fn new(
        params: JsonValue,
        emitter: EventEmitter,
        window: &mut Window,
        cx: &mut Context<Self>,
    ) -> Self;

    fn on_command(
        &mut self,
        _command: &JsonValue,
        _window: &mut Window,
        _cx: &mut Context<Self>,
    ) -> bool {
        false
    }

    fn on_broadcast(
        &mut self,
        _payload: &JsonValue,
        _window: &mut Window,
        _cx: &mut Context<Self>,
    ) {
    }

    fn on_destroy(&mut self, _window: &mut Window, _cx: &mut Context<Self>) {}
}

thread_local! {
    static GPUI_RUNTIME: RefCell<Option<Rc<ApplicationHandle>>> = const { RefCell::new(None) };
}

#[cfg(target_os = "macos")]
pub fn ensure_runtime<A: AssetSource + 'static>(
    assets: impl FnOnce() -> A,
) -> Rc<ApplicationHandle> {
    GPUI_RUNTIME.with(|slot| {
        let mut borrow = slot.borrow_mut();
        if let Some(rt) = borrow.as_ref() {
            return Rc::clone(rt);
        }
        let app = Rc::new(
            gpui_platform::embedded_macos()
                .with_assets(assets())
                .run_embedded(|_cx| {}),
        );
        *borrow = Some(Rc::clone(&app));
        app
    })
}

pub struct ViewHandle<V: GpuiHostView> {
    pub window: WindowHandle<V>,
}

/// Helper invoked by [`export_gpui_host_view!`] to create a mounted view.
///
/// # Safety
/// Must be called on the macOS main thread with valid pointers.
#[cfg(target_os = "macos")]
pub unsafe fn create_view<V: GpuiHostView, A: AssetSource + 'static>(
    id: i64,
    params_json: *const c_char,
    event_cb: EventCallback,
    out_view: *mut *mut c_void,
    assets: impl FnOnce() -> A,
    live_windows: &RefCell<Vec<WindowHandle<V>>>,
) -> *mut c_void {
    if out_view.is_null() {
        return std::ptr::null_mut();
    }
    unsafe {
        *out_view = std::ptr::null_mut();
    }

    let params: JsonValue = if params_json.is_null() {
        json!({})
    } else {
        match unsafe { CStr::from_ptr(params_json) }.to_str() {
            Ok(s) => serde_json::from_str(s).unwrap_or_else(|_| json!({})),
            Err(_) => json!({}),
        }
    };

    let gpui = ensure_runtime(assets);
    let width = params.get("width").and_then(JsonValue::as_f64).unwrap_or(800.0) as f32;
    let height = params.get("height").and_then(JsonValue::as_f64).unwrap_or(600.0) as f32;

    let ns_view_cell = Rc::new(Cell::new(std::ptr::null_mut::<c_void>()));
    let ns_view_capture = Rc::clone(&ns_view_cell);
    let emitter = EventEmitter::new(id, event_cb);

    let result = gpui.update(move |cx: &mut App| {
        let bounds = Bounds::new(
            gpui::point(px(0.0), px(0.0)),
            size(px(width.max(1.0)), px(height.max(1.0))),
        );
        let options = WindowOptions {
            window_bounds: Some(WindowBounds::Windowed(bounds)),
            focus: false,
            show: false,
            ..WindowOptions::default()
        };
        cx.open_window(options, move |window, cx| {
            if let Ok(wh) = window.window_handle()
                && let RawWindowHandle::AppKit(appkit) = wh.as_raw()
            {
                ns_view_capture.set(appkit.ns_view.as_ptr());
            }
            cx.new(|cx| V::new(params, emitter, window, cx))
        })
    });

    match result {
        Ok(window) => {
            let ns_view = ns_view_cell.get();
            if ns_view.is_null() {
                let _ = gpui.update(|cx| {
                    let _ = window.update(cx, |view, window, cx| {
                        view.on_destroy(window, cx);
                        window.remove_window();
                    });
                });
                return std::ptr::null_mut();
            }
            live_windows.borrow_mut().push(window);
            unsafe {
                *out_view = ns_view;
            }
            Box::into_raw(Box::new(ViewHandle { window })) as *mut c_void
        }
        Err(err) => {
            tracing::error!("gpui_host_create failed: {err:#}");
            std::ptr::null_mut()
        }
    }
}

/// Helper invoked by [`export_gpui_host_view!`] to dispatch a JSON command.
///
/// # Safety
/// Must be called on the macOS main thread with a live handle.
#[cfg(target_os = "macos")]
pub unsafe fn send_command<V: GpuiHostView>(
    handle: *mut c_void,
    cmd_json: *const c_char,
) -> bool {
    if handle.is_null() || cmd_json.is_null() {
        return false;
    }
    let Ok(raw) = unsafe { CStr::from_ptr(cmd_json) }.to_str() else {
        return false;
    };
    let Ok(cmd) = serde_json::from_str::<JsonValue>(raw) else {
        return false;
    };
    let view = unsafe { &*(handle as *const ViewHandle<V>) };
    let window = view.window;
    GPUI_RUNTIME.with(|slot| {
        let borrow = slot.borrow();
        let Some(rt) = borrow.as_ref() else {
            return false;
        };
        rt.update(|cx| {
            window
                .update(cx, |root, window, cx| root.on_command(&cmd, window, cx))
                .unwrap_or(false)
        })
    })
}

/// Helper invoked by [`export_gpui_host_view!`] to broadcast a JSON payload
/// (such as host theme updates) to all live views.
///
/// # Safety
/// Must be called on the macOS main thread.
#[cfg(target_os = "macos")]
pub unsafe fn broadcast_payload<V: GpuiHostView>(
    payload_json: *const c_char,
    live_windows: &RefCell<Vec<WindowHandle<V>>>,
) {
    if payload_json.is_null() {
        return;
    }
    let Ok(raw) = unsafe { CStr::from_ptr(payload_json) }.to_str() else {
        return;
    };
    let Ok(payload) = serde_json::from_str::<JsonValue>(raw) else {
        return;
    };
    let windows = live_windows.borrow().clone();
    if windows.is_empty() {
        return;
    }
    GPUI_RUNTIME.with(|slot| {
        let borrow = slot.borrow();
        if let Some(rt) = borrow.as_ref() {
            rt.update(|cx| {
                for window in &windows {
                    let _ = window.update(cx, |root, window, cx| {
                        root.on_broadcast(&payload, window, cx);
                    });
                }
            });
        }
    });
}

/// Helper invoked by [`export_gpui_host_view!`] to tear down a mounted view.
///
/// # Safety
/// Must be called on the macOS main thread at most once per handle.
#[cfg(target_os = "macos")]
pub unsafe fn drop_view<V: GpuiHostView>(
    handle: *mut c_void,
    live_windows: &RefCell<Vec<WindowHandle<V>>>,
) {
    if handle.is_null() {
        return;
    }
    let boxed = unsafe { Box::from_raw(handle as *mut ViewHandle<V>) };
    live_windows.borrow_mut().retain(|w| *w != boxed.window);
    let window = boxed.window;
    GPUI_RUNTIME.with(|slot| {
        let borrow = slot.borrow();
        if let Some(rt) = borrow.as_ref() {
            rt.update(|cx| {
                let _ = window.update(cx, |root, window, cx| {
                    root.on_destroy(window, cx);
                    window.remove_window();
                });
            });
        }
    });
}

/// Exports the `gpui_host_{create,command,broadcast,drop}` C ABI symbols for a
/// [`GpuiHostView`] implementation.
#[macro_export]
macro_rules! export_gpui_host_view {
    ($view:ty, assets = $assets:expr) => {
        ::std::thread_local! {
            static __GPUI_HOST_LIVE_WINDOWS: ::std::cell::RefCell<
                ::std::vec::Vec<::gpui::WindowHandle<$view>>,
            > = const { ::std::cell::RefCell::new(::std::vec::Vec::new()) };
        }

        #[cfg(target_os = "macos")]
        #[unsafe(no_mangle)]
        pub unsafe extern "C" fn gpui_host_create(
            id: i64,
            params_json: *const ::std::ffi::c_char,
            event_cb: $crate::EventCallback,
            out_view: *mut *mut ::std::ffi::c_void,
        ) -> *mut ::std::ffi::c_void {
            __GPUI_HOST_LIVE_WINDOWS.with(|windows| unsafe {
                $crate::create_view::<$view, _>(
                    id,
                    params_json,
                    event_cb,
                    out_view,
                    || $assets,
                    windows,
                )
            })
        }

        #[cfg(target_os = "macos")]
        #[unsafe(no_mangle)]
        pub unsafe extern "C" fn gpui_host_command(
            handle: *mut ::std::ffi::c_void,
            cmd_json: *const ::std::ffi::c_char,
        ) -> bool {
            unsafe { $crate::send_command::<$view>(handle, cmd_json) }
        }

        #[cfg(target_os = "macos")]
        #[unsafe(no_mangle)]
        pub unsafe extern "C" fn gpui_host_broadcast(
            payload_json: *const ::std::ffi::c_char,
        ) {
            __GPUI_HOST_LIVE_WINDOWS.with(|windows| unsafe {
                $crate::broadcast_payload::<$view>(payload_json, windows);
            });
        }

        #[cfg(target_os = "macos")]
        #[unsafe(no_mangle)]
        pub unsafe extern "C" fn gpui_host_drop(handle: *mut ::std::ffi::c_void) {
            __GPUI_HOST_LIVE_WINDOWS.with(|windows| unsafe {
                $crate::drop_view::<$view>(handle, windows);
            });
        }
    };
}
