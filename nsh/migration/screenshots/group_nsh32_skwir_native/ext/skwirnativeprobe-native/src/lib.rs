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
    static WAKE_VIEWS: Mutex<Option<HashMap<i64, (usize, Lib)>>> = Mutex::new(None);
    static NEXT_ID: AtomicI64 = AtomicI64::new(0);
    static LIB: OnceLock<Option<Lib>> = OnceLock::new();
    static LAST_DLERROR: Mutex<Option<String>> = Mutex::new(None);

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

    extern "C" fn on_wake(id: i64) {
        dispatch2::DispatchQueue::main().exec_async(move || {
            let entry = WAKE_VIEWS
                .lock()
                .ok()
                .and_then(|map| map.as_ref().and_then(|m| m.get(&id).copied()));
            if let Some((raw, lib)) = entry {
                unsafe { (lib.frame)(raw as *mut c_void, std::ptr::null_mut(), true) };
            }
        });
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
            let candidates = candidate_paths();
            let path = candidates.iter().find(|p| p.is_file())?;
            log::info!("dev.venire/skwir: candidates={:?}", candidates);
            let cpath = CString::new(path.to_string_lossy().as_bytes()).ok()?;
            // Process-lived: GPUI registers Objective-C classes in the dylib.
            let handle = unsafe { libc::dlopen(cpath.as_ptr(), libc::RTLD_NOW | libc::RTLD_LOCAL) };
            if handle.is_null() {
                let err = unsafe { libc::dlerror() };
                let msg = if err.is_null() {
                    "unknown".to_owned()
                } else {
                    unsafe { std::ffi::CStr::from_ptr(err) }.to_string_lossy().into_owned()
                };
                log::error!("dev.venire/skwir: dlopen failed for {}: {}", path.display(), msg);
                if let Ok(mut guard) = LAST_DLERROR.lock() {
                    *guard = Some(format!("{}: {}", path.display(), msg));
                }
                return None;
            }
            let some = |name: &[u8]| {
                let trimmed = name.strip_suffix(b"\0").unwrap_or(name);
                let cname = CString::new(trimmed).ok()?;
                let sym = unsafe { libc::dlsym(handle, cname.as_ptr()) };
                if sym.is_null()
                    && let Ok(mut guard) = LAST_DLERROR.lock()
                {
                    *guard = Some(format!(
                        "missing symbol {}",
                        String::from_utf8_lossy(name)
                    ));
                }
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
        .as_ref()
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
                let candidates: Vec<String> = candidate_paths()
                    .iter()
                    .map(|p| format!("{}:{}", p.display(), p.is_file()))
                    .collect();
                let detail = LAST_DLERROR
                    .lock()
                    .ok()
                    .and_then(|g| g.clone())
                    .unwrap_or_else(|| "no file".to_owned());
                ctx.emit("event", json!({"type": "failed", "reason": format!("dlopen: {detail} | files={}", candidates.join(",")), "candidates": candidates}));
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
            // Set direct (self-drawn CAMetalLayer) mode before the GPUI window
            // is created, matching SkwirFactory.swift's `lib.mode(pool != nil)`.
            unsafe { (lib.next_target)(false) };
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
            if let Ok(mut guard) = WAKE_VIEWS.lock() {
                guard.get_or_insert_with(HashMap::new).insert(id, (raw as usize, lib));
            }
            unsafe {
                (lib.bind)(raw, id, Some(on_wake));
            }
            // NSH attaches the returned view right after the factory; ask for a
            // frame on the next main-queue turn so the view is in a window.
            let raw_addr = raw as usize;
            dispatch2::DispatchQueue::main().exec_async(move || {
                unsafe { (lib.frame)(raw_addr as *mut c_void, std::ptr::null_mut(), true) };
                for ms in [50u64, 200, 600] {
                    let when = dispatch2::DispatchTime::try_from(
                        std::time::Duration::from_millis(ms),
                    )
                    .unwrap_or(dispatch2::DispatchTime::NOW);
                    let _ = dispatch2::DispatchQueue::main().after(
                        when,
                        move || {
                            unsafe {
                                (lib.frame)(raw_addr as *mut c_void, std::ptr::null_mut(), true)
                            };
                        },
                    );
                }
            });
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
                if let Ok(mut guard) = WAKE_VIEWS.lock()
                    && let Some(map) = guard.as_mut()
                {
                    map.remove(&self.id);
                }
                self.handle = std::ptr::null_mut();
            }
        }
    }

    pub fn register(components: &Components) {
        components.register(
            COMPONENT_NAME,
            std::rc::Rc::new(|ctx| Box::new(SkwirNativeView::new(ctx)) as Box<dyn NativeComponent>),
        );
    }
}

#[cfg(target_os = "macos")]
#[nsh_core::prelude::native_components(macos)]
fn register_macos_native_components(components: &nsh_platform_macos::Components) {
    macos::register(components);
}
