//! Same-process embedded Skwir `NativeComponent` (`dev.venire/skwir`) for
//! `venire-skwir-gpui-host`.
//!
//! Mounts `skwir_ui::embed::mount_embedded_shell` directly inside the host NSH
//! GPUI window with zero `dlopen`, zero `libvenire_skwir_view.dylib`, and zero
//! `nsh-platform-macos` dependency. Implements the same prop/command/event
//! contract consumed by `WulfperlSkwirTabView.tsx` (`skwirOpenContract.ts`).

use std::cell::Cell;
use std::path::{Path, PathBuf};
use std::rc::Rc;
use std::sync::{Arc, OnceLock};

use gpui::{AnyElement, App, IntoElement, Window};
use nsh_core::element::Registry;
use nsh_platform_gpui::{ComponentContext, Components, NativeComponent};
use serde_json::{Value as JsonValue, json};
use skwir_core::app::AppConfig;
use skwir_core::{App as SkwirApp, Location};
use skwir_ui::embed::{
    EmbeddedHandle, EmbeddedOptions, OpenEntryKind, OpenEntryOutcome, mount_embedded_shell,
};

pub const COMPONENT_NAME: &str = "dev.venire/skwir";

const ARCHIVE_EXTS: &[&str] = &["zip", "cbz", "rar", "cbr", "7z", "cb7", "tar", "lzh", "lha"];
const IMAGE_EXTS: &[&str] = &[
    "png", "jpg", "jpeg", "webp", "avif", "gif", "bmp", "tif", "tiff", "jxl", "heic", "heif",
];

static SKWIR_APP: OnceLock<Result<Arc<SkwirApp>, String>> = OnceLock::new();

/// NSH native module replacing `venire-skwir-native` on the same-process GPUI
/// host so `WulfperlSkwirTabView.tsx` mounts the embedded GPUI `dev.venire/skwir`
/// component directly without loading any dylib.
#[nsh_core::prelude::module]
pub struct SkwirNative;

#[nsh_core::prelude::module]
impl SkwirNative {
    /// Always true in `venire-skwir-gpui-host` because `dev.venire/skwir` is
    /// compiled directly into this process via `AppOptions::components`.
    pub fn available() -> bool {
        true
    }

    /// Empty because there is no external `libvenire_skwir_view.dylib`.
    pub fn dylib_path() -> String {
        String::new()
    }
}

pub fn module_registry() -> Registry {
    let mut reg = Registry::ui_set("venire-skwir-native");
    reg.module::<SkwirNative>();
    reg
}

pub fn register_component(components: &Components) {
    components.register(
        COMPONENT_NAME,
        Rc::new(|ctx| Box::new(EmbeddedSkwirComponent::new(ctx)) as Box<dyn NativeComponent>),
    );
}

fn ensure_skwir_app() -> Result<Arc<SkwirApp>, String> {
    SKWIR_APP
        .get_or_init(|| {
            let app = SkwirApp::new(AppConfig::default()).map_err(|e| format!("{e:#}"))?;
            app.plugins.take_stock(&app, env!("CARGO_PKG_VERSION"));
            for plugin in skwir::at_start(&app) {
                app.plugins.add(plugin, &app);
            }
            app.plugins.found_all(&app);
            skwir_platform::shell_environment::follow(&app);
            Ok(app)
        })
        .clone()
}

fn has_ext(path: &Path, exts: &[&str]) -> bool {
    path.extension()
        .and_then(|e| e.to_str())
        .is_some_and(|e| exts.iter().any(|x| e.eq_ignore_ascii_case(x)))
}

fn resolve_location(app: &SkwirApp, raw: &str) -> Location {
    let parsed = Location::parse(raw);
    if !parsed.is_path() && app.provider(&parsed.scheme).is_some() {
        return parsed;
    }
    let path = PathBuf::from(raw);
    let abs = std::path::absolute(&path).unwrap_or(path);
    Location::from_path(abs)
}

fn default_location() -> Option<Location> {
    std::env::var_os("HOME")
        .map(PathBuf::from)
        .filter(|p| p.exists())
        .map(Location::from_path)
}

fn should_open_in_reader(path: &Path, kind: &OpenEntryKind, penetration: bool) -> Option<(PathBuf, Option<String>)> {
    match kind {
        OpenEntryKind::Custom(cmd) if cmd == "rossi.open_in_reader" => {
            if path.is_file() && has_ext(path, IMAGE_EXTS) {
                let parent = path.parent()?.to_path_buf();
                let name = path.file_name().map(|n| n.to_string_lossy().into_owned());
                return Some((parent, name));
            }
            Some((path.to_path_buf(), None))
        }
        OpenEntryKind::Custom(_) => None,
        OpenEntryKind::Default { force_enter, .. } => {
            if *force_enter {
                return None;
            }
            if has_ext(path, ARCHIVE_EXTS) && path.is_file() {
                return Some((path.to_path_buf(), None));
            }
            if has_ext(path, IMAGE_EXTS) && path.is_file() {
                let parent = path.parent()?.to_path_buf();
                let name = path.file_name().map(|n| n.to_string_lossy().into_owned());
                return Some((parent, name));
            }
            if penetration && path.is_dir() && dir_is_direct_image_set(path) {
                return Some((path.to_path_buf(), None));
            }
            None
        }
    }
}

fn dir_is_direct_image_set(dir: &Path) -> bool {
    let Ok(rd) = std::fs::read_dir(dir) else {
        return false;
    };
    let mut saw_image = false;
    for entry in rd.flatten() {
        let path = entry.path();
        let name = entry.file_name();
        if name.to_string_lossy().starts_with('.') {
            continue;
        }
        if path.is_dir() {
            return false;
        }
        if path.is_file() && has_ext(&path, IMAGE_EXTS) {
            saw_image = true;
        }
    }
    saw_image
}

struct EmbeddedSkwirComponent {
    ctx: ComponentContext,
    handle: Option<EmbeddedHandle>,
    init_failed: bool,
    pending_path: Option<String>,
    last_location: String,
    penetration_enabled: Rc<Cell<bool>>,
    open_folder_in_new_tab: Rc<Cell<bool>>,
}

impl EmbeddedSkwirComponent {
    fn new(ctx: ComponentContext) -> Self {
        Self {
            ctx,
            handle: None,
            init_failed: false,
            pending_path: None,
            last_location: String::new(),
            penetration_enabled: Rc::new(Cell::new(true)),
            open_folder_in_new_tab: Rc::new(Cell::new(false)),
        }
    }

    fn ensure_mounted(&mut self, window: &mut Window, cx: &mut App) -> Option<&EmbeddedHandle> {
        if self.handle.is_some() {
            return self.handle.as_ref();
        }
        if self.init_failed {
            return None;
        }
        let app = match ensure_skwir_app() {
            Ok(app) => app,
            Err(err) => {
                self.init_failed = true;
                self.ctx
                    .emit("event", json!({ "type": "failed", "reason": err }));
                return None;
            }
        };

        let initial = self
            .pending_path
            .as_deref()
            .filter(|s| !s.trim().is_empty())
            .map(|raw| resolve_location(&app, raw))
            .or_else(default_location);
        let initial_str = initial
            .as_ref()
            .map(ToString::to_string)
            .unwrap_or_default();

        let close_ctx = self.ctx.clone();
        let on_close: skwir_ui::embed::CloseCallback = Rc::new(move |_window, _cx| {
            close_ctx.emit("event", json!({ "type": "close" }));
        });

        let open_ctx = self.ctx.clone();
        let pen_flag = Rc::clone(&self.penetration_enabled);
        let on_open_entry: skwir_ui::embed::OpenEntryCallback =
            Rc::new(move |location, kind, _listing, _window, _cx| {
                let Some(path) = location.path() else {
                    return OpenEntryOutcome::PassThrough;
                };
                if let Some((source, initial_page)) =
                    should_open_in_reader(&path, kind, pen_flag.get())
                {
                    let mut payload = json!({
                        "type": "open",
                        "source": source.to_string_lossy(),
                        "isArchive": has_ext(&source, ARCHIVE_EXTS),
                    });
                    if let Some(name) = initial_page {
                        payload["initialPageName"] = JsonValue::String(name);
                    }
                    open_ctx.emit("event", payload);
                    OpenEntryOutcome::Consumed
                } else {
                    OpenEntryOutcome::PassThrough
                }
            });

        let handle = mount_embedded_shell(
            app,
            EmbeddedOptions {
                initial,
                on_close: Some(on_close),
                on_open_entry: Some(on_open_entry),
                install_keymap: true,
                initial_size: (960.0, 720.0),
            },
            window,
            cx,
        );

        self.last_location = initial_str.clone();
        self.ctx.emit(
            "event",
            json!({
                "type": "ready",
                "location": initial_str,
                "native": COMPONENT_NAME,
            }),
        );
        self.handle = Some(handle);
        self.handle.as_ref()
    }

    fn emit_location(&mut self, cx: &App) {
        let Some(handle) = &self.handle else {
            return;
        };
        let loc = handle
            .current_location(cx)
            .map(|l| l.to_string())
            .unwrap_or_default();
        if !loc.is_empty() && loc != self.last_location {
            self.last_location = loc.clone();
            self.ctx
                .emit("event", json!({ "type": "location", "location": loc }));
        }
    }

    fn navigate_raw(&mut self, raw: &str, window: &mut Window, cx: &mut App) {
        let trimmed = raw.trim();
        if trimmed.is_empty() {
            return;
        }
        self.pending_path = Some(trimmed.to_owned());
        let Some(handle) = self.ensure_mounted(window, cx).cloned() else {
            return;
        };
        let loc = resolve_location(&handle.app, trimmed);
        let loc_str = loc.to_string();
        handle.navigate(loc, window, cx);
        if loc_str != self.last_location {
            self.last_location = loc_str.clone();
            self.ctx
                .emit("event", json!({ "type": "location", "location": loc_str }));
        }
    }
}

impl NativeComponent for EmbeddedSkwirComponent {
    fn render(&mut self, window: &mut Window, cx: &mut App) -> Option<AnyElement> {
        let element = self.ensure_mounted(window, cx)?.shell.clone();
        self.emit_location(cx);
        Some(element.into_any_element())
    }

    fn set_prop(
        &mut self,
        name: &str,
        value: Option<&JsonValue>,
        window: &mut Window,
        cx: &mut App,
    ) {
        match name {
            "path" | "location" => {
                if let Some(raw) = value.and_then(JsonValue::as_str) {
                    self.navigate_raw(raw, window, cx);
                }
            }
            "theme" => {
                if let Some(handle) = self.handle.clone() {
                    handle.refresh_theme(window, cx);
                }
            }
            _ => {}
        }
    }

    fn command(&mut self, name: &str, args: &JsonValue, window: &mut Window, cx: &mut App) {
        match name {
            "navigate" => {
                if let Some(raw) = args
                    .get("path")
                    .or_else(|| args.get("location"))
                    .and_then(JsonValue::as_str)
                {
                    self.navigate_raw(raw, window, cx);
                }
            }
            "openTab" => {
                if let Some(raw) = args
                    .get("path")
                    .or_else(|| args.get("location"))
                    .and_then(JsonValue::as_str)
                    && let Some(handle) = self.ensure_mounted(window, cx).cloned()
                {
                    let loc = resolve_location(&handle.app, raw);
                    let loc_str = loc.to_string();
                    handle.open_tab(loc, None, window, cx);
                    self.last_location = loc_str.clone();
                    self.ctx
                        .emit("event", json!({ "type": "location", "location": loc_str }));
                }
            }
            "setOptions" => {
                if let Some(pen) = args.get("penetrationEnabled").and_then(JsonValue::as_bool) {
                    self.penetration_enabled.set(pen);
                }
                if let Some(new_tab) = args.get("openFolderInNewTab").and_then(JsonValue::as_bool) {
                    self.open_folder_in_new_tab.set(new_tab);
                }
                if args.get("theme").is_some()
                    && let Some(handle) = self.handle.clone()
                {
                    handle.refresh_theme(window, cx);
                }
            }
            "invoke" => {
                if let Some(cmd) = args.get("command").and_then(JsonValue::as_str)
                    && let Some(handle) = self.ensure_mounted(window, cx)
                {
                    let cmd_args = args.get("args").cloned().unwrap_or_else(|| json!({}));
                    handle.invoke(cmd, cmd_args);
                }
            }
            "state" => {
                if let Some(handle) = &self.handle {
                    let loc = handle
                        .current_location(cx)
                        .map(|l| l.to_string())
                        .unwrap_or_default();
                    self.last_location = loc.clone();
                    self.ctx
                        .emit("event", json!({ "type": "location", "location": loc }));
                }
            }
            _ => {}
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn module_reports_embedded_available_without_dylib() {
        assert!(SkwirNative::available());
        assert!(SkwirNative::dylib_path().is_empty());
    }

    #[test]
    fn detects_archives_and_images_case_insensitively() {
        assert!(has_ext(Path::new("/tmp/book.CBZ"), ARCHIVE_EXTS));
        assert!(has_ext(Path::new("/tmp/page.WEBP"), IMAGE_EXTS));
        assert!(!has_ext(Path::new("/tmp/notes.txt"), IMAGE_EXTS));
    }
}
