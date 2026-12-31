//! Dual-track NSH native bridge for embedding `HibernalGlow/quill` directly
//! into Venire's Telegram site content area (`dev.venire/quill`, `NSH-88`).
//!
//! Tracks:
//! - macOS AppKit (`native` target): embeds `libvenire_quill_view.dylib` as a
//!   borderless `NSView` (`dev.venire/quill`) via `#[native_components(macos)]`,
//!   mirroring `venire-skwir-native`'s proven C ABI (`venire_quill_*`).
//!   Strictly gated behind `MACOS_COMPONENT_REGISTERED` so `gpui` / `gpui-slim`
//!   hosts NEVER `dlopen` a second GPUI runtime into the same process.
//! - GPUI target: future zero-dylib same-process `NativeComponent` host
//!   (Quill already uses `gpui-fast 0.1.25`).
//! - Fallback / Mode 2 launcher: spawns standalone Quill with explicit
//!   `QUILL_TDJSON_PATH` and `QUILL_DATA_ROOT` when the embedded dylib isn't
//!   built yet.
//!
//! Mobile isolation:
//! - Top-level `[dependencies]` contains ONLY `nsh-core = "0.11.1"`.
//! - Android / iOS / Web compile only a tiny stub returning `false`.

use nsh_core::prelude::*;

/// Desktop Quill embedded view & runtime launcher (`NSH-88`).
#[module]
pub struct QuillNative;

#[module]
impl QuillNative {
    /// True only when `nsh-platform-macos` registered `dev.venire/quill` AND
    /// `libvenire_quill_view.dylib` can be loaded (never `dlopen`s on GPUI hosts).
    pub fn native_view_available() -> bool {
        #[cfg(target_os = "macos")]
        {
            macos_view::available()
        }
        #[cfg(not(target_os = "macos"))]
        {
            false
        }
    }

    /// Resolved path to `libvenire_quill_view.dylib` (filesystem check only, zero `dlopen`).
    pub fn view_dylib_path() -> String {
        #[cfg(target_os = "macos")]
        {
            macos_view::resolved_path()
                .map(|p| p.to_string_lossy().into_owned())
                .unwrap_or_default()
        }
        #[cfg(not(target_os = "macos"))]
        {
            String::new()
        }
    }

    /// True on desktop hosts when both a Quill executable and TDLib `1.8.73`
    /// shared library are resolved. Filesystem checks only (no `dlopen`).
    pub fn available() -> bool {
        #[cfg(any(target_os = "macos", target_os = "linux", target_os = "windows"))]
        {
            desktop::is_available()
        }
        #[cfg(not(any(target_os = "macos", target_os = "linux", target_os = "windows")))]
        {
            false
        }
    }

    /// Returns a redacted JSON status snapshot (never includes `api_hash`, phone, or codes).
    pub fn status_json() -> String {
        #[cfg(any(target_os = "macos", target_os = "linux", target_os = "windows"))]
        {
            desktop::status_json()
        }
        #[cfg(not(any(target_os = "macos", target_os = "linux", target_os = "windows")))]
        {
            r#"{"ok":true,"available":false,"nativeViewAvailable":false,"platformSupported":false,"tdlibVersion":"1.8.73","running":false,"quillPath":"","viewDylibPath":"","tdjsonPath":"","dataDir":"","credentialsConfigured":false}"#.to_owned()
        }
    }

    /// Resolved path to `libtdjson` (empty when missing). Never searches Homebrew.
    pub fn tdjson_path() -> String {
        #[cfg(any(target_os = "macos", target_os = "linux", target_os = "windows"))]
        {
            desktop::resolve_tdjson_path()
                .map(|p| p.to_string_lossy().into_owned())
                .unwrap_or_default()
        }
        #[cfg(not(any(target_os = "macos", target_os = "linux", target_os = "windows")))]
        {
            String::new()
        }
    }

    /// Resolved path to the Quill desktop executable (empty when missing).
    pub fn quill_path() -> String {
        #[cfg(any(target_os = "macos", target_os = "linux", target_os = "windows"))]
        {
            desktop::resolve_quill_path()
                .map(|p| p.to_string_lossy().into_owned())
                .unwrap_or_default()
        }
        #[cfg(not(any(target_os = "macos", target_os = "linux", target_os = "windows")))]
        {
            String::new()
        }
    }

    /// Isolated Venire data directory for Quill (`~/.freya/projects/quill`).
    pub fn data_dir() -> String {
        #[cfg(any(target_os = "macos", target_os = "linux", target_os = "windows"))]
        {
            desktop::default_data_dir()
                .map(|p| p.to_string_lossy().into_owned())
                .unwrap_or_default()
        }
        #[cfg(not(any(target_os = "macos", target_os = "linux", target_os = "windows")))]
        {
            String::new()
        }
    }

    /// Fallback Mode 2 launcher when `libvenire_quill_view.dylib` is not yet built.
    pub fn launch(options_json: String) -> String {
        #[cfg(any(target_os = "macos", target_os = "linux", target_os = "windows"))]
        {
            desktop::launch(&options_json)
        }
        #[cfg(not(any(target_os = "macos", target_os = "linux", target_os = "windows")))]
        {
            let _ = options_json;
            r#"{"ok":false,"error":"Quill is supported on desktop hosts only"}"#.to_owned()
        }
    }

    /// Stops the child Quill process launched by this host, if running.
    pub fn stop() -> String {
        #[cfg(any(target_os = "macos", target_os = "linux", target_os = "windows"))]
        {
            desktop::stop()
        }
        #[cfg(not(any(target_os = "macos", target_os = "linux", target_os = "windows")))]
        {
            r#"{"ok":false,"error":"Quill is supported on desktop hosts only"}"#.to_owned()
        }
    }
}

#[native_module("venire-quill-native")]
fn native(registry: &mut Registry) {
    registry.module::<QuillNative>();
}

#[cfg(target_os = "macos")]
mod macos_view {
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

    const COMPONENT_NAME: &str = "dev.venire/quill";
    const DYLIB_NAME: &str = "libvenire_quill_view.dylib";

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
            .and_then(|map| map.as_ref().and_then(|m| m.get(&id).cloned()));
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

    pub fn bundle_dylib_candidates(exe: &Path) -> Vec<PathBuf> {
        let mut out = Vec::new();
        if let Some(contents) = exe.parent().and_then(Path::parent) {
            out.push(contents.join("Frameworks").join(DYLIB_NAME));
        }
        if let Some(exe_dir) = exe.parent() {
            out.push(exe_dir.join("Frameworks").join(DYLIB_NAME));
        }
        out
    }

    fn candidate_paths() -> Vec<PathBuf> {
        let mut out = Vec::new();
        if let Some(env) = std::env::var_os("VENIRE_QUILL_DYLIB")
            && !env.is_empty()
        {
            out.push(PathBuf::from(env));
        }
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
            out.push(root.join("build/quill/Contents/Frameworks").join(DYLIB_NAME));
            out.push(root.join("build/quill").join(DYLIB_NAME));
        }
        out
    }

    pub fn resolved_path() -> Option<PathBuf> {
        PATH.get_or_init(|| candidate_paths().into_iter().find(|p| p.is_file()))
            .clone()
    }

    pub fn component_registered() -> bool {
        MACOS_COMPONENT_REGISTERED.load(Ordering::Acquire)
    }

    /// Only probe/`dlopen` `libvenire_quill_view.dylib` when `nsh-platform-macos`
    /// actually registered `dev.venire/quill`. On `gpui` hosts, `platform.name`
    /// falls back to `"macos"` and loading a second GPUI runtime crashes.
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
            let handle = unsafe { libc::dlopen(cpath.as_ptr(), libc::RTLD_NOW | libc::RTLD_LOCAL) };
            if handle.is_null() {
                let err = unsafe { libc::dlerror() };
                let msg = if err.is_null() {
                    "unknown".to_owned()
                } else {
                    unsafe { CStr::from_ptr(err) }.to_string_lossy().into_owned()
                };
                let detail = format!("dlopen {}: {msg}", path.display());
                log::error!("{COMPONENT_NAME}: {detail}");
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
            let lib = Lib {
                create: unsafe { std::mem::transmute(some(b"venire_quill_create\0")?) },
                bind: unsafe { std::mem::transmute(some(b"venire_quill_bind\0")?) },
                frame: unsafe { std::mem::transmute(some(b"venire_quill_frame\0")?) },
                next_target: unsafe { std::mem::transmute(some(b"venire_quill_next_target\0")?) },
                command: unsafe { std::mem::transmute(some(b"venire_quill_command\0")?) },
                drop_view: unsafe { std::mem::transmute(some(b"venire_quill_drop\0")?) },
                set_theme: unsafe { std::mem::transmute(some(b"venire_quill_set_theme\0")?) },
            };
            log::info!("{COMPONENT_NAME}: loaded {}", path.display());
            Some(lib)
        })
        .as_ref()
        .copied()
    }

    struct QuillNativeView {
        id: i64,
        ctx: ComponentContext,
        view: Retained<NSView>,
        raw_view: *mut c_void,
        handle: *mut c_void,
        lib: Option<Lib>,
    }

    impl QuillNativeView {
        fn new(ctx: ComponentContext) -> Self {
            let mtm = unsafe { MainThreadMarker::new_unchecked() };
            let id = NEXT_ID.fetch_add(1, Ordering::Relaxed) + 1;
            let mut raw_view: *mut c_void = std::ptr::null_mut();
            let mut handle: *mut c_void = std::ptr::null_mut();

            let lib = if component_registered() {
                load_lib()
            } else {
                None
            };

            if let Some(lib) = lib {
                let mut opts = serde_json::Map::new();
                if let Some(tdjson) = super::desktop::resolve_tdjson_path() {
                    opts.insert(
                        "tdjsonPath".to_owned(),
                        JsonValue::String(tdjson.to_string_lossy().into_owned()),
                    );
                }
                if let Some(data_dir) = super::desktop::default_data_dir() {
                    let _ = std::fs::create_dir_all(&data_dir);
                    opts.insert(
                        "dataRoot".to_owned(),
                        JsonValue::String(data_dir.to_string_lossy().into_owned()),
                    );
                }
                let opts_c = CString::new(JsonValue::Object(opts).to_string())
                    .unwrap_or_else(|_| CString::new("{}").expect("empty json"));
                if let Ok(mut guard) = EVENTS.lock() {
                    guard.get_or_insert_with(HashMap::new).insert(id, ctx.clone());
                }
                unsafe {
                    (lib.next_target)(false);
                    handle = (lib.create)(id, opts_c.as_ptr(), on_event, &mut raw_view);
                    if !handle.is_null() && !raw_view.is_null() {
                        (lib.bind)(raw_view, id, Some(on_wake));
                        if let Ok(mut guard) = WAKE_VIEWS.lock() {
                            guard
                                .get_or_insert_with(HashMap::new)
                                .insert(id, (raw_view as usize, lib));
                        }
                    }
                }
            }

            let view = if !raw_view.is_null() {
                unsafe { Retained::retain(raw_view.cast::<NSView>()) }
                    .unwrap_or_else(|| NSView::new(mtm))
            } else {
                let reason = LAST_ERROR
                    .lock()
                    .ok()
                    .and_then(|g| g.clone())
                    .unwrap_or_else(|| format!("{DYLIB_NAME} unavailable"));
                ctx.emit("event", json!({ "type": "failed", "reason": reason }));
                NSView::new(mtm)
            };

            Self {
                id,
                ctx,
                view,
                raw_view,
                handle,
                lib,
            }
        }

        fn run_command(&self, name: &str, args: &JsonValue) {
            let Some(lib) = self.lib else {
                return;
            };
            if self.handle.is_null() {
                return;
            }
            let mut payload = args.as_object().cloned().unwrap_or_default();
            payload.insert("type".to_owned(), JsonValue::String(name.to_owned()));
            if let Ok(cjson) = CString::new(JsonValue::Object(payload).to_string()) {
                unsafe { (lib.command)(self.handle, cjson.as_ptr()) };
            }
        }
    }

    impl NativeComponent for QuillNativeView {
        fn view(&self) -> Retained<NSView> {
            self.view.clone()
        }

        fn set_prop(&mut self, name: &str, value: Option<&JsonValue>) {
            match name {
                "theme" => {
                    if let (Some(lib), Some(val)) = (self.lib, value)
                        && let Ok(cjson) = CString::new(val.to_string())
                    {
                        unsafe { (lib.set_theme)(cjson.as_ptr()) };
                    }
                }
                "tab" => {
                    if let Some(tab) = value.and_then(JsonValue::as_str) {
                        self.run_command("tab", &json!({ "tab": tab }));
                    }
                }
                _ => {}
            }
        }

        fn command(&mut self, name: &str, args: &JsonValue) {
            if name == "setTheme"
                && let Some(lib) = self.lib
                && let Ok(cjson) = CString::new(args.to_string())
            {
                unsafe { (lib.set_theme)(cjson.as_ptr()) };
                return;
            }
            self.run_command(name, args);
            let _ = &self.ctx;
        }

        fn focus(&mut self, _direction: FocusDirection) -> bool {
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

    impl Drop for QuillNativeView {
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
            std::rc::Rc::new(|ctx| Box::new(QuillNativeView::new(ctx)) as Box<dyn NativeComponent>),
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
                    "/Applications/Venire.app/Contents/Frameworks/libvenire_quill_view.dylib"
                ))
            );
        }

        #[test]
        fn native_view_stays_false_without_macos_registration() {
            assert!(!component_registered());
            assert!(!available());
            assert!(LIB.get().is_none(), "must not dlopen when unregistered");
        }
    }
}

#[cfg(target_os = "macos")]
#[nsh_core::prelude::native_components(macos)]
fn register_macos_native_components(components: &nsh_platform_macos::Components) {
    macos_view::register(components);
}

#[cfg(any(target_os = "macos", target_os = "linux", target_os = "windows"))]
mod desktop {
    use std::path::{Path, PathBuf};
    use std::process::{Child, Command, Stdio};
    use std::sync::Mutex;

    use serde::{Deserialize, Serialize};

    pub const TDLIB_VERSION: &str = "1.8.73";

    static CHILD: Mutex<Option<Child>> = Mutex::new(None);
    static LAST_ERROR: Mutex<Option<String>> = Mutex::new(None);

    #[derive(Debug, Serialize)]
    #[serde(rename_all = "camelCase")]
    pub struct QuillStatus {
        pub ok: bool,
        pub available: bool,
        pub native_view_available: bool,
        pub platform_supported: bool,
        pub tdlib_version: &'static str,
        pub running: bool,
        pub quill_path: String,
        pub view_dylib_path: String,
        pub tdjson_path: String,
        pub data_dir: String,
        pub credentials_configured: bool,
        #[serde(skip_serializing_if = "Option::is_none")]
        pub last_error: Option<String>,
    }

    #[derive(Debug, Default, Deserialize)]
    #[serde(rename_all = "camelCase")]
    pub struct LaunchOptions {
        #[serde(default)]
        pub deep_link: Option<String>,
        #[serde(default)]
        pub ipc_socket: Option<String>,
        #[serde(default)]
        pub data_dir: Option<String>,
    }

    #[derive(Debug, Serialize)]
    #[serde(rename_all = "camelCase")]
    struct LaunchResult {
        ok: bool,
        #[serde(skip_serializing_if = "Option::is_none")]
        pid: Option<u32>,
        #[serde(skip_serializing_if = "Option::is_none")]
        already_running: Option<bool>,
        #[serde(skip_serializing_if = "Option::is_none")]
        error: Option<String>,
    }

    pub fn tdjson_filename() -> &'static str {
        if cfg!(target_os = "macos") {
            "libtdjson.dylib"
        } else if cfg!(windows) {
            "tdjson.dll"
        } else {
            "libtdjson.so"
        }
    }

    pub fn freya_home() -> Option<PathBuf> {
        if let Some(env) = std::env::var_os("FREYA_HOME")
            && !env.is_empty()
        {
            return Some(PathBuf::from(env));
        }
        std::env::var_os("HOME")
            .or_else(|| std::env::var_os("USERPROFILE"))
            .filter(|v| !v.is_empty())
            .map(|h| PathBuf::from(h).join(".freya"))
    }

    pub fn default_data_dir() -> Option<PathBuf> {
        // Match the fork's settings::safe_app_root in both the dylib and
        // child process. Never create a relative directory for a key file.
        #[cfg(target_os = "macos")]
        {
            let custom = std::env::var_os("QUILL_DATA_ROOT")
                .filter(|path| !path.is_empty())
                .map(PathBuf::from);
            profile_dir(custom, freya_home())
        }
        #[cfg(not(target_os = "macos"))]
        freya_home().map(|h| h.join("projects").join("quill"))
    }

    #[cfg(target_os = "macos")]
    fn profile_dir(custom: Option<PathBuf>, freya: Option<PathBuf>) -> Option<PathBuf> {
        custom
            .or_else(|| freya.map(|base| base.join("projects/quill")))
            .filter(|path| path.is_absolute())
    }

    pub fn tdjson_candidates(
        env_override: Option<PathBuf>,
        freya: Option<&Path>,
        venire_root: Option<&Path>,
    ) -> Vec<PathBuf> {
        let mut out = Vec::new();
        if let Some(path) = env_override {
            out.push(path);
        }
        if let Some(home) = freya {
            out.push(
                home.join("shared")
                    .join("runtime")
                    .join("tdlib")
                    .join(TDLIB_VERSION)
                    .join(tdjson_filename()),
            );
        }
        if let Some(root) = venire_root {
            out.push(root.join("build").join("quill").join(tdjson_filename()));
        }
        out
    }

    pub fn resolve_tdjson_path() -> Option<PathBuf> {
        let env_override = std::env::var_os("QUILL_TDJSON_PATH")
            .filter(|v| !v.is_empty())
            .map(PathBuf::from);
        let freya = freya_home();
        let venire_root = std::env::var_os("VENIRE_ROOT")
            .filter(|v| !v.is_empty())
            .map(PathBuf::from);
        tdjson_candidates(env_override, freya.as_deref(), venire_root.as_deref())
            .into_iter()
            .find(|p| p.is_file())
    }

    pub fn resolve_quill_path() -> Option<PathBuf> {
        let mut candidates = Vec::new();
        if let Some(env) = std::env::var_os("QUILL_BIN")
            && !env.is_empty()
        {
            candidates.push(PathBuf::from(env));
        }
        if let Some(freya) = freya_home() {
            candidates.push(
                freya
                    .join("shared")
                    .join("runtime")
                    .join("quill")
                    .join(if cfg!(windows) { "quill.exe" } else { "quill" }),
            );
        }
        if let Ok(exe) = std::env::current_exe()
            && let Some(dir) = exe.parent()
        {
            candidates.push(dir.join(if cfg!(windows) { "quill.exe" } else { "quill" }));
        }
        let bin_name = if cfg!(windows) { "quill.exe" } else { "quill" };
        #[cfg(all(target_os = "macos", debug_assertions))]
        if let Some(workbench) = Path::new(env!("CARGO_MANIFEST_DIR")).ancestors().nth(2) {
            candidates.push(workbench.join("target/debug").join(bin_name));
        }
        candidates.push(PathBuf::from(format!(
            "/Users/glow/Base/Code/Freya/quill/target/release/{bin_name}"
        )));
        candidates.push(PathBuf::from(format!(
            "/Users/glow/Base/Code/Freya/quill/target/debug/{bin_name}"
        )));
        #[cfg(target_os = "macos")]
        {
            candidates.push(PathBuf::from("/Applications/Quill.app/Contents/MacOS/Quill"));
        }
        candidates.into_iter().find(|p| p.is_file())
    }

    pub fn credentials_configured() -> bool {
        let has = |k: &str| std::env::var_os(k).is_some_and(|v| !v.is_empty());
        (has("TELEGRAM_API_ID") || has("QUILL_API_ID"))
            && (has("TELEGRAM_API_HASH") || has("QUILL_API_HASH"))
    }

    fn is_running() -> bool {
        let Ok(mut guard) = CHILD.lock() else {
            return false;
        };
        let Some(child) = guard.as_mut() else {
            return false;
        };
        match child.try_wait() {
            Ok(None) => true,
            _ => {
                *guard = None;
                false
            }
        }
    }

    pub fn is_available() -> bool {
        resolve_quill_path().is_some() && resolve_tdjson_path().is_some()
    }

    pub fn status_json() -> String {
        let quill = resolve_quill_path();
        let tdjson = resolve_tdjson_path();
        #[cfg(target_os = "macos")]
        let (native_view_available, view_dylib_path) = (
            super::macos_view::available(),
            super::macos_view::resolved_path()
                .map(|p| p.to_string_lossy().into_owned())
                .unwrap_or_default(),
        );
        #[cfg(not(target_os = "macos"))]
        let (native_view_available, view_dylib_path) = (false, String::new());

        let status = QuillStatus {
            ok: true,
            available: quill.is_some() && tdjson.is_some(),
            native_view_available,
            platform_supported: true,
            tdlib_version: TDLIB_VERSION,
            running: is_running(),
            quill_path: quill
                .map(|p| p.to_string_lossy().into_owned())
                .unwrap_or_default(),
            view_dylib_path,
            tdjson_path: tdjson
                .map(|p| p.to_string_lossy().into_owned())
                .unwrap_or_default(),
            data_dir: default_data_dir()
                .map(|p| p.to_string_lossy().into_owned())
                .unwrap_or_default(),
            credentials_configured: credentials_configured(),
            last_error: LAST_ERROR.lock().ok().and_then(|g| g.clone()),
        };
        serde_json::to_string(&status).unwrap_or_else(|_| r#"{"ok":false}"#.to_owned())
    }

    fn set_error(msg: String) -> String {
        if let Ok(mut guard) = LAST_ERROR.lock() {
            *guard = Some(msg.clone());
        }
        serde_json::to_string(&LaunchResult {
            ok: false,
            pid: None,
            already_running: None,
            error: Some(msg),
        })
        .unwrap_or_else(|_| r#"{"ok":false}"#.to_owned())
    }

    pub fn launch(options_json: &str) -> String {
        let opts: LaunchOptions = if options_json.trim().is_empty() {
            LaunchOptions::default()
        } else {
            match serde_json::from_str(options_json) {
                Ok(v) => v,
                Err(e) => return set_error(format!("invalid launch options: {e}")),
            }
        };

        if is_running() {
            return serde_json::to_string(&LaunchResult {
                ok: true,
                pid: CHILD.lock().ok().and_then(|g| g.as_ref().map(Child::id)),
                already_running: Some(true),
                error: None,
            })
            .unwrap_or_else(|_| r#"{"ok":true,"alreadyRunning":true}"#.to_owned());
        }

        let Some(quill_bin) = resolve_quill_path() else {
            return set_error(
                "Quill executable not found (set QUILL_BIN or build HibernalGlow/quill)".to_owned(),
            );
        };
        let Some(tdjson) = resolve_tdjson_path() else {
            return set_error(format!(
                "TDLib {TDLIB_VERSION} ({}) not found (set QUILL_TDJSON_PATH or place at ~/.freya/shared/runtime/tdlib/{TDLIB_VERSION}/{})",
                tdjson_filename(),
                tdjson_filename(),
            ));
        };

        let data_dir = opts
            .data_dir
            .filter(|s| !s.trim().is_empty())
            .map(PathBuf::from)
            .or_else(default_data_dir);

        let mut cmd = Command::new(&quill_bin);
        cmd.env("QUILL_TDJSON_PATH", &tdjson)
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::null());

        if let Some(dir) = &data_dir {
            let _ = std::fs::create_dir_all(dir);
            cmd.env("QUILL_DATA_ROOT", dir);
        }
        if let Some(sock) = opts.ipc_socket.filter(|s| !s.trim().is_empty()) {
            cmd.env("VENIRE_QUILL_IPC_SOCKET", sock);
        }
        if let Some(link) = opts.deep_link.filter(|s| !s.trim().is_empty()) {
            cmd.arg(link);
        }

        match cmd.spawn() {
            Ok(child) => {
                let pid = child.id();
                if let Ok(mut guard) = LAST_ERROR.lock() {
                    *guard = None;
                }
                if let Ok(mut guard) = CHILD.lock() {
                    *guard = Some(child);
                }
                serde_json::to_string(&LaunchResult {
                    ok: true,
                    pid: Some(pid),
                    already_running: Some(false),
                    error: None,
                })
                .unwrap_or_else(|_| r#"{"ok":true}"#.to_owned())
            }
            Err(e) => set_error(format!("failed to spawn {}: {e}", quill_bin.display())),
        }
    }

    pub fn stop() -> String {
        let Ok(mut guard) = CHILD.lock() else {
            return r#"{"ok":false,"error":"lock poisoned"}"#.to_owned();
        };
        let Some(mut child) = guard.take() else {
            return r#"{"ok":true,"stopped":false}"#.to_owned();
        };
        match child.kill() {
            Ok(()) => {
                let _ = child.wait();
                r#"{"ok":true,"stopped":true}"#.to_owned()
            }
            Err(e) => set_error(format!("failed to stop Quill: {e}")),
        }
    }

    #[cfg(test)]
    mod tests {
        use super::*;

        #[cfg(target_os = "macos")]
        #[test]
        fn macos_profile_matches_standalone_and_rejects_relative_roots() {
            let base = Some(PathBuf::from("/home/test/.freya"));
            assert_eq!(
                profile_dir(None, base.clone()),
                Some(PathBuf::from("/home/test/.freya/projects/quill"))
            );
            let custom = Some(PathBuf::from("/other/profile"));
            assert_eq!(profile_dir(custom.clone(), base.clone()), custom);
            assert_eq!(profile_dir(Some(PathBuf::from("relative")), base), None);
            assert_eq!(profile_dir(None, None), None);
        }

        #[test]
        fn tdjson_candidates_prefer_env_then_freya_and_never_homebrew() {
            let env_path = PathBuf::from("/custom/libtdjson.dylib");
            let freya = Path::new("/Users/tester/.freya");
            let root = Path::new("/repo/Venire");
            let list = tdjson_candidates(Some(env_path.clone()), Some(freya), Some(root));
            assert_eq!(list[0], env_path);
            assert_eq!(
                list[1],
                PathBuf::from("/Users/tester/.freya/shared/runtime/tdlib/1.8.73")
                    .join(tdjson_filename())
            );
            assert_eq!(
                list[2],
                PathBuf::from("/repo/Venire/build/quill").join(tdjson_filename())
            );
            for p in list {
                let s = p.to_string_lossy();
                assert!(!s.contains("homebrew"), "must never search Homebrew: {s}");
                assert!(!s.starts_with("/usr/local"), "must never search /usr/local: {s}");
            }
        }

        #[test]
        fn status_json_contains_no_secret_fields() {
            let raw = status_json();
            assert!(!raw.contains("apiHash"));
            assert!(!raw.contains("api_hash"));
            assert!(raw.contains("\"tdlibVersion\":\"1.8.73\""));
            assert!(raw.contains("\"platformSupported\":true"));
            assert!(raw.contains("\"nativeViewAvailable\":false"));
        }
    }
}
