//! Minimal NSH macOS host bridge for the original Skwir embedded `NSView`.
//!
//! Registers `dev.venire/skwir` via `#[native_components(macos)]`, dlopens the
//! existing `libvenire_skwir_view.dylib` and wraps its raw `NSView` in an NSH
//! `NativeComponent`, mirroring `SkwirFactory.swift` direct mode.

use nsh_base::theme;
use nsh_core::prelude::*;

/// What the nshm exports to TSX, imported from `skwirnativeprobe-native`.
#[native_module("skwirnativeprobe-native")]
fn native(registry: &mut Registry) {
    registry
        .register::<Badge>()
        .module::<Format>()
        .class::<Counter>();
}

/// The props of [`Badge`].
#[derive(Debug, Clone, PartialEq, Props)]
pub struct BadgeProps {
    /// The text.
    pub label: Prop<SharedString>,
}

/// The events of a [`Badge`].
#[derive(Debug, Clone, PartialEq, Event)]
pub enum BadgeEvent {
    /// The badge was pressed.
    Press,
}

/// A pill with a label; pressing it reports `onPress`.
#[component]
pub fn Badge(props: BadgeProps, cx: Scope<BadgeEvent>) -> impl IntoElement {
    view()
        .px_4()
        .py_2()
        .rounded_full()
        .bg(move || theme().primary)
        .active(|s| s.bg(move || theme().primary.opacity(0.9)))
        .on_press(move || cx.emit(BadgeEvent::Press))
        .child(text(props.label).text_color(move || theme().primary_foreground))
}

/// Text helpers.
#[module]
pub struct Format;

#[module]
impl Format {
    /// "once", "twice", "3 times".
    pub fn times(count: u32) -> String {
        match count {
            1 => "once".to_owned(),
            2 => "twice".to_owned(),
            n => format!("{n} times"),
        }
    }
}

/// A count kept in Rust.
#[class]
pub struct Counter {
    count: u32,
}

#[class]
impl Counter {
    /// A counter at 0.
    pub fn new() -> Self {
        Counter { count: 0 }
    }

    /// Adds one; the new count.
    pub fn increment(&mut self) -> u32 {
        self.count += 1;
        self.count
    }

    /// The count.
    #[getter]
    pub fn count(&self) -> u32 {
        self.count
    }
}

#[cfg(target_os = "macos")]
mod macos {
    use std::collections::HashMap;
    use std::ffi::{CStr, CString, c_char, c_void};
    use std::path::PathBuf;
    use std::sync::{Mutex, OnceLock, atomic::AtomicI64, atomic::Ordering};

    use nsh_core::JsonValue;
    use nsh_platform_macos::{
        ComponentContext, Components, NativeComponent, objc2::MainThreadMarker,
        objc2::rc::Retained, objc2_app_kit::NSView,
    };
    use serde_json::json;

    const COMPONENT_NAME: &str = "dev.venire/skwir";

    type EventCallback = extern "C" fn(i64, *const c_char);
    type WakeCallback = extern "C" fn(i64);

    #[derive(Clone, Copy)]
    struct Lib {
        create: unsafe extern "C" fn(
            i64,
            *const c_char,
            EventCallback,
            *mut *mut c_void,
        ) -> *mut c_void,
        bind: unsafe extern "C" fn(*mut c_void, i64, Option<WakeCallback>),
        frame: unsafe extern "C" fn(*mut c_void, *mut c_void, bool) -> *mut c_void,
        next_target: unsafe extern "C" fn(bool),
        command: unsafe extern "C" fn(*mut c_void, *const c_char) -> bool,
        drop_view: unsafe extern "C" fn(*mut c_void),
        set_theme: unsafe extern "C" fn(*const c_char),
    }

    static EVENTS: Mutex<Option<HashMap<i64, ComponentContext>>> = Mutex::new(None);
    static NEXT_ID: AtomicI64 = AtomicI64::new(0);
    static LIB: OnceLock<Option<Lib>> = OnceLock::new();

    extern "C" fn on_event(id: i64, text: *const c_char) {
        if text.is_null() {
            return;
        }
        let Ok(raw) = (unsafe { CStr::from_ptr(text) }).to_str() else {
            return;
        };
        let Ok(payload) = serde_json::from_str::<JsonValue>(raw) else {
            return;
        };
        let ctx = EVENTS
            .lock()
            .ok()
            .and_then(|map| map.as_ref().and_then(|m| m.get(&id)).cloned());
        if let Some(ctx) = ctx {
            ctx.emit("event", payload);
        }
    }

    fn candidate_paths() -> Vec<PathBuf> {
        let mut out = Vec::new();
        if let Some(env) = std::env::var_os("VENIRE_SKWIR_DYLIB") {
            out.push(PathBuf::from(env));
        }
        out.push(PathBuf::from("Frameworks/libvenire_skwir_view.dylib"));
        let roots = [
            std::env::var_os("VENIRE_ROOT")
                .map(PathBuf::from)
                .unwrap_or_else(|| PathBuf::from("/Users/glow/Base/Code/Freya/Venire")),
            std::env::current_dir().unwrap_or_default(),
        ];
        for root in roots {
            for rel in [
                "build/skwir/migration-local/embedded-pin/Contents/Frameworks/libvenire_skwir_view.dylib",
                "build/FlutterSmoke.app/Contents/Frameworks/libvenire_skwir_view.dylib",
                "build/skwir/package-test/Contents/Frameworks/libvenire_skwir_view.dylib",
            ] {
                out.push(root.join(rel));
            }
        }
        out
    }

    fn set_worker_env(dylib: &std::path::Path) {
        if std::env::var_os("SKWIR_ARCHIVE_WORKER").is_some() {
            return;
        }
        let Some(parent) = dylib.parent() else {
            return;
        };
        let worker = parent.join("skwir-archive-worker");
        if worker.is_file()
            && let Ok(value) = CString::new(worker.to_string_lossy().as_bytes())
        {
            unsafe { libc::setenv(c"SKWIR_ARCHIVE_WORKER".as_ptr(), value.as_ptr(), 0) };
        }
    }

    fn load_lib() -> Option<Lib> {
        LIB.get_or_init(|| {
            let path = candidate_paths().into_iter().find(|p| p.is_file())?;
            let cpath = CString::new(path.to_string_lossy().as_bytes()).ok()?;
            // Process-lived: GPUI registers Objective-C classes in the dylib.
            let handle = unsafe { libc::dlopen(cpath.as_ptr(), libc::RTLD_NOW | libc::RTLD_LOCAL) };
            if handle.is_null() {
                log::error!("dev.venire/skwir: dlopen failed for {}", path.display());
                return None;
            }
            let some = |name: &[u8]| {
                let sym = unsafe { libc::dlsym(handle, CString::new(name).ok()?.as_ptr()) };
                (!sym.is_null()).then_some(sym)
            };
            set_worker_env(&path);
            let lib = Lib {
                create: unsafe { std::mem::transmute(some(b"venire_skwir_create\0")?) },
                bind: unsafe { std::mem::transmute(some(b"venire_skwir_bind\0")?) },
                frame: unsafe { std::mem::transmute(some(b"venire_skwir_frame\0")?) },
                next_target: unsafe { std::mem::transmute(some(b"venire_skwir_next_target\0")?) },
                command: unsafe { std::mem::transmute(some(b"venire_skwir_command\0")?) },
                drop_view: unsafe { std::mem::transmute(some(b"venire_skwir_drop\0")?) },
                set_theme: unsafe { std::mem::transmute(some(b"venire_skwir_set_theme\0")?) },
            };
            log::info!("dev.venire/skwir: loaded {}", path.display());
            Some(lib)
        })
        .copied()
    }

    struct SkwirNativeView {
        lib: Option<Lib>,
        id: i64,
        handle: *mut c_void,
        raw_view: *mut c_void,
        view: Retained<NSView>,
        path: Option<String>,
    }

    impl SkwirNativeView {
        fn new(ctx: ComponentContext) -> Self {
            let mtm = MainThreadMarker::new().expect("main thread");
            let Some(lib) = load_lib() else {
                ctx.emit("event", json!({"type": "failed", "reason": "dylib unavailable"}));
                return Self {
                    lib: None,
                    id: 0,
                    handle: std::ptr::null_mut(),
                    raw_view: std::ptr::null_mut(),
                    view: NSView::new(mtm),
                    path: None,
                };
            };
            let id = NEXT_ID.fetch_add(1, Ordering::Relaxed) + 1;
            if let Ok(mut guard) = EVENTS.lock() {
                guard.get_or_insert_with(HashMap::new).insert(id, ctx.clone());
            }
            let params = json!({"direct": true, "width": 960, "height": 720});
            let params_c = CString::new(params.to_string()).unwrap_or_default();
            let mut raw: *mut c_void = std::ptr::null_mut();
            let handle = unsafe { (lib.create)(id, params_c.as_ptr(), on_event, &mut raw) };
            if handle.is_null() || raw.is_null() {
                if let Ok(mut guard) = EVENTS.lock()
                    && let Some(map) = guard.as_mut()
                {
                    map.remove(&id);
                }
                ctx.emit("event", json!({"type": "failed", "reason": "venire_skwir_create"}));
                return Self {
                    lib: Some(lib),
                    id: 0,
                    handle: std::ptr::null_mut(),
                    raw_view: std::ptr::null_mut(),
                    view: NSView::new(mtm),
                    path: None,
                };
            }
            // Direct mode: GPUI's embedded NSView renders in the host window.
            unsafe {
                (lib.next_target)(false);
                (lib.bind)(raw, id, None);
                let _ = (lib.frame)(raw, std::ptr::null_mut(), true);
            }
            let view = unsafe { Retained::retain(raw as *mut NSView) }
                .unwrap_or_else(|| NSView::new(mtm));
            ctx.emit("event", json!({"type": "ready", "native": COMPONENT_NAME}));
            Self {
                lib: Some(lib),
                id,
                handle,
                raw_view: raw,
                view,
                path: None,
            }
        }

        fn run_command(&mut self, name: &str, args: &JsonValue) -> bool {
            let (Some(lib), true) = (self.lib, !self.handle.is_null()) else {
                return false;
            };
            let mut cmd = args.as_object().cloned().unwrap_or_default();
            cmd.insert("cmd".to_owned(), JsonValue::String(name.to_owned()));
            let Ok(text) = CString::new(JsonValue::Object(cmd).to_string()) else {
                return false;
            };
            unsafe { (lib.command)(self.handle, text.as_ptr()) }
        }
    }

    impl NativeComponent for SkwirNativeView {
        fn view(&self) -> Retained<NSView> {
            self.view.clone()
        }

        fn set_prop(&mut self, name: &str, value: Option<&JsonValue>) {
            match name {
                "path" => {
                    let path = value.and_then(JsonValue::as_str).map(ToOwned::to_owned);
                    if self.path != path {
                        self.path = path.clone();
                        if let Some(path) = path {
                            self.run_command("navigate", &json!({"path": path}));
                        }
                    }
                }
                "theme" => {
                    if let (Some(lib), Some(theme)) = (self.lib, value)
                        && let Ok(text) = CString::new(theme.to_string())
                    {
                        unsafe { (lib.set_theme)(text.as_ptr()) };
                    }
                }
                _ => {}
            }
        }

        fn command(&mut self, name: &str, args: &JsonValue) {
            self.run_command(name, args);
        }
    }

    impl Drop for SkwirNativeView {
        fn drop(&mut self) {
            if let (Some(lib), true) = (self.lib, !self.handle.is_null()) {
                unsafe {
                    (lib.bind)(self.raw_view, self.id, None);
                    (lib.drop_view)(self.handle);
                }
                if let Ok(mut guard) = EVENTS.lock()
                    && let Some(map) = guard.as_mut()
                {
                    map.remove(&self.id);
                }
                self.handle = std::ptr::null_mut();
            }
        }
    }

    #[native_components(macos)]
    fn register(components: &Components) {
        components.register(
            COMPONENT_NAME,
            std::rc::Rc::new(|ctx| Box::new(SkirNativeView::new(ctx)) as Box<dyn NativeComponent>),
        );
    }
}
