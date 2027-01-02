//! Production NSH macOS bridge embedding the original Skwir `NSView`
//! (`libvenire_skwir_view.dylib`) as `dev.venire/skwir`.
//!
//! Registers the native component via `#[native_components(macos)]` and exposes
//! `SkwirNative.available()` to TSX so non-macOS hosts and missing dylibs keep
//! the existing cross-platform Wulfperl / Skwir UI.

use nsh_core::prelude::*;

/// Queries the original embedded Skwir dylib without loading a second UI.
#[module]
pub struct SkwirNative;

#[module]
impl SkwirNative {
    /// True when `libvenire_skwir_view.dylib` can be loaded on this host.
    pub fn available() -> bool {
        #[cfg(target_os = "macos")]
        {
            macos::available()
        }
        #[cfg(not(target_os = "macos"))]
        {
            false
        }
    }

    /// Resolved dylib path (empty when unavailable). Never returns private data.
    pub fn dylib_path() -> String {
        #[cfg(target_os = "macos")]
        {
            macos::resolved_path()
                .map(|p| p.to_string_lossy().into_owned())
                .unwrap_or_default()
        }
        #[cfg(not(target_os = "macos"))]
        {
            String::new()
        }
    }
}

#[native_module("venire-skwir-native")]
fn native(registry: &mut Registry) {
    registry.module::<SkwirNative>();
}

#[cfg(target_os = "macos")]
mod macos {
    use std::collections::HashMap;
    use std::ffi::{CStr, CString, c_char, c_void};
    use std::path::{Path, PathBuf};
    use std::sync::{
        Mutex, OnceLock,
        atomic::{AtomicBool, AtomicI64, Ordering},
    };

    use nsh_core::{FocusDirection, JsonValue};
    use nsh_platform_macos::{
        ComponentContext, Components, NativeComponent, objc2::MainThreadMarker,
        objc2::msg_send, objc2::rc::Retained, objc2_app_kit::NSView,
    };
    use serde_json::json;

    const COMPONENT_NAME: &str = "dev.venire/skwir";
    const DYLIB_NAME: &str = "libvenire_skwir_view.dylib";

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
    static MACOS_COMPONENT_REGISTERED: AtomicBool = AtomicBool::new(false);
    static NEXT_ID: AtomicI64 = AtomicI64::new(0);
    static LIB: OnceLock<Option<Lib>> = OnceLock::new();
    static PATH: OnceLock<Option<PathBuf>> = OnceLock::new();
    static LAST_ERROR: Mutex<Option<String>> = Mutex::new(None);
    static LAST_THEME: Mutex<Option<String>> = Mutex::new(None);
    static LAST_PATH: Mutex<Option<String>> = Mutex::new(None);
    static LAST_LOCALE: Mutex<Option<String>> = Mutex::new(None);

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

    /// GPUI's embedded `displayLayer` calls `wake` instead of drawing itself;
    /// the host must drive `venire_skwir_frame` on the main runloop.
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

    fn bundle_dylib_candidates(exe: &Path) -> Vec<PathBuf> {
        let mut out = Vec::new();
        // Standard macOS app bundle layout:
        // <App>.app/Contents/MacOS/<Binary> -> <App>.app/Contents/Frameworks/<dylib>
        if let Some(contents) = exe.parent().and_then(Path::parent) {
            out.push(contents.join("Frameworks").join(DYLIB_NAME));
        }
        // Fallback for non-standard flat layouts beside the executable.
        if let Some(exe_dir) = exe.parent() {
            out.push(exe_dir.join("Frameworks").join(DYLIB_NAME));
        }
        out
    }

    fn worker_candidates(dylib: &Path) -> Vec<PathBuf> {
        let mut out = Vec::new();
        let Some(parent) = dylib.parent() else {
            return out;
        };
        // Standard macOS app bundle layout (matches tools/skwir/package_macos.sh).
        if let Some(contents) = parent.parent() {
            out.push(contents.join("MacOS").join("skwir-archive-worker"));
        }
        // Legacy / flat layout beside the dylib.
        out.push(parent.join("skwir-archive-worker"));
        out
    }

    fn candidate_paths() -> Vec<PathBuf> {
        let mut out = Vec::new();
        if let Some(env) = std::env::var_os("VENIRE_SKWIR_DYLIB") {
            out.push(PathBuf::from(env));
        }
        // App bundle layout: <App>.app/Contents/Frameworks/libvenire_skwir_view.dylib
        if let Ok(exe) = std::env::current_exe() {
            out.extend(bundle_dylib_candidates(&exe));
        }
        #[cfg(debug_assertions)]
        if let Some(workbench) = Path::new(env!("CARGO_MANIFEST_DIR")).ancestors().nth(2) {
            out.push(workbench.join("target/debug").join(DYLIB_NAME));
        }
        out.push(PathBuf::from("Frameworks").join(DYLIB_NAME));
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

    fn set_worker_env(dylib: &Path) {
        if std::env::var_os("SKWIR_ARCHIVE_WORKER").is_some() {
            return;
        }
        let Some(worker) = worker_candidates(dylib).into_iter().find(|p| p.is_file()) else {
            return;
        };
        if let Ok(value) = CString::new(worker.to_string_lossy().as_bytes()) {
            unsafe { libc::setenv(c"SKWIR_ARCHIVE_WORKER".as_ptr(), value.as_ptr(), 0) };
        }
    }

    pub fn resolved_path() -> Option<PathBuf> {
        PATH.get_or_init(|| candidate_paths().into_iter().find(|p| p.is_file()))
            .clone()
    }

    pub fn component_registered() -> bool {
        MACOS_COMPONENT_REGISTERED.load(Ordering::Acquire)
    }

    /// Only probe/dlopen the legacy AppKit/Zed-GPUI dylib when `nsh-platform-macos`
    /// actually registered `dev.venire/skwir`. On `nsh-platform-gpui` hosts,
    /// `platform.name` still falls back to `"macos"` and dlopen'ing a second GPUI
    /// runtime into the same process crashes.
    pub fn available() -> bool {
        if !component_registered() {
            return false;
        }
        load_lib().is_some()
    }

    fn load_lib() -> Option<Lib> {
        LIB.get_or_init(|| {
            let path = resolved_path()?;
            let cpath = CString::new(path.to_string_lossy().as_bytes()).ok()?;
            // Process-lived: GPUI registers Objective-C classes in the dylib.
            let handle = unsafe { libc::dlopen(cpath.as_ptr(), libc::RTLD_NOW | libc::RTLD_LOCAL) };
            if handle.is_null() {
                let err = unsafe { libc::dlerror() };
                let msg = if err.is_null() {
                    "unknown".to_owned()
                } else {
                    unsafe { CStr::from_ptr(err) }.to_string_lossy().into_owned()
                };
                let detail = format!("dlopen {}: {}", path.display(), msg);
                log::error!("dev.venire/skwir: {detail}");
                if let Ok(mut guard) = LAST_ERROR.lock() {
                    *guard = Some(detail);
                }
                return None;
            }
            let some = |name: &[u8]| {
                let trimmed = name.strip_suffix(b"\0").unwrap_or(name);
                let cname = CString::new(trimmed).ok()?;
                let sym = unsafe { libc::dlsym(handle, cname.as_ptr()) };
                if sym.is_null() {
                    if let Ok(mut guard) = LAST_ERROR.lock() {
                        *guard = Some(format!("missing symbol {}", String::from_utf8_lossy(trimmed)));
                    }
                    return None;
                }
                Some(sym)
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

    fn last_error() -> String {
        LAST_ERROR
            .lock()
            .ok()
            .and_then(|g| g.clone())
            .unwrap_or_else(|| "dylib unavailable".to_owned())
    }

    /// `venire_skwir_set_theme` takes a JSON palette (`{"dark": true, ...}`),
    /// not a bare theme name; map `"dark"` / `"light"` shorthand too.
    fn theme_json(value: Option<&JsonValue>) -> Option<String> {
        let value = value?;
        match value {
            JsonValue::Object(_) => Some(value.to_string()),
            JsonValue::String(name) if name.eq_ignore_ascii_case("dark") => {
                Some(json!({"dark": true}).to_string())
            }
            JsonValue::String(name) if name.eq_ignore_ascii_case("light") => {
                Some(json!({"dark": false}).to_string())
            }
            _ => None,
        }
    }

    fn apply_theme(lib: Lib, value: Option<&JsonValue>) {
        let Some(text) = theme_json(value) else { return };
        if let Ok(mut guard) = LAST_THEME.lock() {
            if guard.as_deref() == Some(text.as_str()) {
                return;
            }
            *guard = Some(text.clone());
        }
        if let Ok(cstr) = CString::new(text) {
            unsafe { (lib.set_theme)(cstr.as_ptr()) };
        }
    }

    struct SkwirNativeView {
        lib: Option<Lib>,
        id: i64,
        handle: *mut c_void,
        raw_view: *mut c_void,
        view: Retained<NSView>,
        path: Option<String>,
        locale: Option<String>,
    }

    impl SkwirNativeView {
        fn new(ctx: ComponentContext) -> Self {
            let mtm = MainThreadMarker::new().expect("main thread");
            let Some(lib) = load_lib() else {
                ctx.emit("event", json!({"type": "failed", "reason": last_error()}));
                return Self {
                    lib: None,
                    id: 0,
                    handle: std::ptr::null_mut(),
                    raw_view: std::ptr::null_mut(),
                    view: NSView::new(mtm),
                    path: None,
                    locale: None,
                };
            };
            let id = NEXT_ID.fetch_add(1, Ordering::Relaxed) + 1;
            if let Ok(mut guard) = EVENTS.lock() {
                guard.get_or_insert_with(HashMap::new).insert(id, ctx.clone());
            }
            // Direct (self-drawn CAMetalLayer) mode must be selected before
            // GPUI creates the embedded window, matching SkwirFactory.swift.
            unsafe { (lib.next_target)(false) };
            if let Ok(guard) = LAST_THEME.lock()
                && let Some(theme) = guard.as_deref()
                && let Ok(cstr) = CString::new(theme)
            {
                unsafe { (lib.set_theme)(cstr.as_ptr()) };
            }
            let initial_path = LAST_PATH.lock().ok().and_then(|g| g.clone());
            let initial_locale = LAST_LOCALE.lock().ok().and_then(|g| g.clone());
            let mut params = json!({"direct": true, "width": 960, "height": 720});
            if let Some(path) = &initial_path {
                params["path"] = json!(path);
            }
            if let Some(locale) = &initial_locale {
                params["locale"] = json!(locale);
            }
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
                    locale: None,
                };
            }
            if let Ok(mut guard) = WAKE_VIEWS.lock() {
                guard.get_or_insert_with(HashMap::new).insert(id, (raw as usize, lib));
            }
            unsafe { (lib.bind)(raw, id, Some(on_wake)) };
            // NSH attaches the returned view right after the factory; force
            // frames on the next main-queue turns until GPUI's display link
            // takes over through `on_wake`.
            let raw_addr = raw as usize;
            dispatch2::DispatchQueue::main().exec_async(move || {
                unsafe { (lib.frame)(raw_addr as *mut c_void, std::ptr::null_mut(), true) };
                for ms in [50u64, 200, 600] {
                    let when = dispatch2::DispatchTime::try_from(
                        std::time::Duration::from_millis(ms),
                    )
                    .unwrap_or(dispatch2::DispatchTime::NOW);
                    let _ = dispatch2::DispatchQueue::main().after(when, move || {
                        unsafe {
                            (lib.frame)(raw_addr as *mut c_void, std::ptr::null_mut(), true)
                        };
                    });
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
                path: initial_path,
                locale: initial_locale,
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
                "suspended" => {
                    let suspended = value.and_then(JsonValue::as_bool).unwrap_or(false);
                    self.view.setHidden(suspended);
                    if suspended {
                        self.blur();
                    }
                    self.run_command("setSuspended", &json!({"suspended": suspended}));
                }
                "compact" => {
                    let compact = value.and_then(JsonValue::as_bool).unwrap_or(false);
                    self.run_command("setOptions", &json!({"compact": compact}));
                }
                "path" => {
                    let path = value.and_then(JsonValue::as_str).map(ToOwned::to_owned);
                    if let Ok(mut guard) = LAST_PATH.lock() {
                        *guard = path.clone();
                    }
                    if self.path != path {
                        self.path = path.clone();
                        if let Some(path) = path {
                            self.run_command("navigate", &json!({"path": path}));
                        }
                    }
                }
                "theme" => {
                    if let Some(lib) = self.lib {
                        apply_theme(lib, value);
                    }
                }
                "locale" => {
                    let locale = value.and_then(JsonValue::as_str).map(ToOwned::to_owned);
                    if let Ok(mut guard) = LAST_LOCALE.lock() {
                        *guard = locale.clone();
                    }
                    if self.locale != locale {
                        self.locale = locale.clone();
                    }
                }
                _ => {}
            }
        }

        fn command(&mut self, name: &str, args: &JsonValue) {
            self.run_command(name, args);
        }

        fn focus(&mut self, _direction: FocusDirection) -> bool {
            // Let GPUI's embedded NSView receive key events once NSH focuses
            // the component's container.
            unsafe {
                let accepted: objc2::runtime::Bool = msg_send![&*self.view, becomeFirstResponder];
                accepted.as_bool()
            }
        }

        fn blur(&mut self) {
            unsafe {
                let _: () = msg_send![&*self.view, resignFirstResponder];
            }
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
        MACOS_COMPONENT_REGISTERED.store(true, Ordering::Release);
        components.register(
            COMPONENT_NAME,
            std::rc::Rc::new(|ctx| Box::new(SkwirNativeView::new(ctx)) as Box<dyn NativeComponent>),
        );
    }

    #[cfg(test)]
    mod tests {
        use super::*;

        #[test]
        fn bundle_dylib_prefers_contents_frameworks() {
            let exe = Path::new("/Applications/Venire.app/Contents/MacOS/Venire");
            let candidates = bundle_dylib_candidates(exe);
            assert_eq!(
                candidates.first().map(PathBuf::as_path),
                Some(Path::new(
                    "/Applications/Venire.app/Contents/Frameworks/libvenire_skwir_view.dylib"
                ))
            );
        }

        #[test]
        fn worker_candidates_prefer_contents_macos() {
            let dylib = Path::new(
                "/Applications/Venire.app/Contents/Frameworks/libvenire_skwir_view.dylib",
            );
            let candidates = worker_candidates(dylib);
            assert_eq!(
                candidates,
                vec![
                    PathBuf::from("/Applications/Venire.app/Contents/MacOS/skwir-archive-worker"),
                    PathBuf::from(
                        "/Applications/Venire.app/Contents/Frameworks/skwir-archive-worker"
                    ),
                ]
            );
        }

        #[test]
        fn available_stays_false_without_macos_registration() {
            assert!(!component_registered());
            assert!(!available());
            assert!(LIB.get().is_none(), "must not dlopen when unregistered");
        }
    }
}

#[cfg(target_os = "macos")]
#[nsh_core::prelude::native_components(macos)]
fn register_macos_native_components(components: &nsh_platform_macos::Components) {
    macos::register(components);
}
