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

use gpui::{AnyElement, App, DispatchPhase, IntoElement, ParentElement as _, Styled as _, Window, canvas, div};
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

const MATCHED_ONLY_KEY: &str = "search_pool.matched_only";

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
            // Ship built-in l10n catalogs (including zh-Hans) and load system
            // languages before SkwirApp or any Words are created.
            skwir::speak();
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

fn parse_rgb_hsla(v: Option<&JsonValue>) -> Option<gpui::Hsla> {
    let val = v?;
    let rgb24: u32 = if let Some(n) = val.as_u64() {
        (n & 0x00FF_FFFF) as u32
    } else if let Some(s) = val.as_str() {
        let hex = s.trim().trim_start_matches('#');
        if hex.len() != 6 {
            return None;
        }
        u32::from_str_radix(hex, 16).ok()? & 0x00FF_FFFF
    } else {
        return None;
    };
    Some(gpui::rgb(rgb24).into())
}

fn parse_host_palette(value: &JsonValue) -> Option<skwir_ui::theme::HostPalette> {
    match value {
        JsonValue::String(name) if name.eq_ignore_ascii_case("dark") => {
            Some(skwir_ui::theme::HostPalette {
                dark: true,
                bg: None,
                surface: None,
                sidebar: None,
                text: None,
                text_muted: None,
                border: None,
                outline: None,
                accent: None,
                accent_ink: None,
                selection: None,
                error: None,
            })
        }
        JsonValue::String(name) if name.eq_ignore_ascii_case("light") => {
            Some(skwir_ui::theme::HostPalette {
                dark: false,
                bg: None,
                surface: None,
                sidebar: None,
                text: None,
                text_muted: None,
                border: None,
                outline: None,
                accent: None,
                accent_ink: None,
                selection: None,
                error: None,
            })
        }
        JsonValue::Object(obj) => {
            let dark = obj.get("dark").and_then(JsonValue::as_bool).unwrap_or(false);
            let selection = parse_rgb_hsla(obj.get("selection"))
                .zip(parse_rgb_hsla(obj.get("selectionText")));
            Some(skwir_ui::theme::HostPalette {
                dark,
                bg: parse_rgb_hsla(obj.get("bg")),
                surface: parse_rgb_hsla(obj.get("surface")),
                sidebar: parse_rgb_hsla(obj.get("sidebar")),
                text: parse_rgb_hsla(obj.get("text")),
                text_muted: parse_rgb_hsla(obj.get("textMuted")),
                border: parse_rgb_hsla(obj.get("border")),
                outline: parse_rgb_hsla(obj.get("outline").or_else(|| obj.get("outlineVariant"))),
                accent: parse_rgb_hsla(obj.get("accent")),
                accent_ink: parse_rgb_hsla(obj.get("accentInk")),
                selection,
                error: parse_rgb_hsla(obj.get("error")),
            })
        }
        _ => None,
    }
}

fn normalize_skwir_locale(raw: &str) -> Option<String> {
    let trimmed = raw.trim().replace('_', "-");
    let lower = trimmed.to_ascii_lowercase();
    match lower.as_str() {
        "" | "system" | "auto" | "default" => None,
        "zh" | "zh-cn" | "zh-sg" | "zh-hans" | "zh-hans-cn" | "zh-hans-sg" => {
            Some("zh-Hans".to_owned())
        }
        "en" | "en-us" | "en-gb" => Some("en".to_owned()),
        _ => Some(trimmed),
    }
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

const VIDEO_EXTS: &[&str] = &[
    "mp4", "m4v", "mov", "webm", "mkv", "avi", "mpeg", "mpg", "flv", "ogv", "m3u8", "ts", "3gp",
];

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
            if (has_ext(path, ARCHIVE_EXTS) || has_ext(path, VIDEO_EXTS)) && path.is_file() {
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

fn option_changed_payload(
    penetration_enabled: Option<bool>,
    open_folder_in_new_tab: Option<bool>,
    matched_pages_only: Option<bool>,
) -> Option<JsonValue> {
    if penetration_enabled.is_none()
        && open_folder_in_new_tab.is_none()
        && matched_pages_only.is_none()
    {
        return None;
    }
    let mut payload = json!({ "type": "optionChanged" });
    if let Some(pen) = penetration_enabled {
        payload["penetrationEnabled"] = JsonValue::Bool(pen);
    }
    if let Some(new_tab) = open_folder_in_new_tab {
        payload["openFolderInNewTab"] = JsonValue::Bool(new_tab);
    }
    if let Some(matched_only) = matched_pages_only {
        payload["matchedPagesOnly"] = JsonValue::Bool(matched_only);
    }
    Some(payload)
}

fn query_matched_pages(app: &SkwirApp, path: &Path) -> Vec<String> {
    let args = json!({ "path": path.to_string_lossy() });
    for cmd in ["light_reader.matched_hits", "pool.matched_hits"] {
        if let Ok(skwir_core::command::Outcome::Value(val)) =
            app.dispatch(&skwir_core::command::Invocation::with_args(cmd, &args))
            && let Some(pages) = val
                .get("pages")
                .and_then(JsonValue::as_array)
                .map(|arr| {
                    arr.iter()
                        .filter_map(JsonValue::as_str)
                        .filter(|s| !s.is_empty())
                        .map(str::to_owned)
                        .collect::<Vec<String>>()
                })
                .filter(|p| !p.is_empty())
        {
            return pages;
        }
    }
    Vec::new()
}

fn should_open_folder_in_new_tab(
    path: &Path,
    kind: &OpenEntryKind,
    penetration: bool,
    open_folder_in_new_tab: bool,
) -> bool {
    if !open_folder_in_new_tab || !path.is_dir() {
        return false;
    }
    let OpenEntryKind::Default { force_enter, .. } = kind else {
        return false;
    };
    *force_enter || !penetration || !dir_is_direct_image_set(path)
}

struct EmbeddedSkwirComponent {
    ctx: ComponentContext,
    handle: Option<EmbeddedHandle>,
    init_failed: bool,
    suspended: bool,
    compact: bool,
    pending_path: Option<String>,
    pending_locale: Option<String>,
    pending_theme: Option<JsonValue>,
    last_location: String,
    penetration_enabled: Rc<Cell<bool>>,
    open_folder_in_new_tab: Rc<Cell<bool>>,
    pending_matched_only: Option<bool>,
    scroll_offset_y: Rc<Cell<f64>>,
    scroll_last_sent_y: Rc<Cell<f64>>,
}

impl EmbeddedSkwirComponent {
    fn new(ctx: ComponentContext) -> Self {
        Self {
            ctx,
            handle: None,
            init_failed: false,
            suspended: false,
            compact: false,
            pending_path: None,
            pending_locale: None,
            pending_theme: None,
            last_location: String::new(),
            penetration_enabled: Rc::new(Cell::new(true)),
            open_folder_in_new_tab: Rc::new(Cell::new(false)),
            pending_matched_only: None,
            scroll_offset_y: Rc::new(Cell::new(0.0)),
            scroll_last_sent_y: Rc::new(Cell::new(0.0)),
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
        if let Some(locale) = &self.pending_locale {
            skwir_core::locale::set_chosen(normalize_skwir_locale(locale));
        }
        if let Some(theme) = &self.pending_theme {
            skwir_ui::desktop_style::set_host_palette(parse_host_palette(theme));
        }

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
        let new_tab_flag = Rc::clone(&self.open_folder_in_new_tab);
        if let Some(only) = self.pending_matched_only.take() {
            app.settings.set(MATCHED_ONLY_KEY, only.into());
        }
        let app_for_open = std::sync::Arc::clone(&app);
        let on_open_entry: skwir_ui::embed::OpenEntryCallback =
            Rc::new(move |location, kind, listing, _window, _cx| {
                let Some(path) = location.path() else {
                    return OpenEntryOutcome::PassThrough;
                };
                if matches!(
                    kind,
                    OpenEntryKind::Custom(cmd)
                        if cmd == "pool.open_matched" || cmd == "rossi.open_matched_in_reader"
                ) {
                    let matched_pages = query_matched_pages(&app_for_open, &path);
                    if !matched_pages.is_empty() {
                        let _ = app_for_open.dispatch(&skwir_core::command::Invocation::with_args(
                            "pool.record_opened",
                            &json!({ "path": path.to_string_lossy() }),
                        ));
                        app_for_open.record_read_progress(&path, 0, None);
                        let first = matched_pages[0].clone();
                        open_ctx.emit(
                            "event",
                            json!({
                                "type": "open",
                                "source": path.to_string_lossy(),
                                "isArchive": has_ext(&path, ARCHIVE_EXTS),
                                "isVideo": false,
                                "initialPageName": first,
                                "matchedOnly": true,
                                "matchedPages": matched_pages,
                            }),
                        );
                    } else {
                        open_ctx.emit(
                            "event",
                            json!({
                                "type": "status",
                                "message": "当前搜索下没有匹配的压缩包内页",
                            }),
                        );
                    }
                    return OpenEntryOutcome::Consumed;
                }
                if let Some((source, initial_page)) =
                    should_open_in_reader(&path, kind, pen_flag.get())
                {
                    let is_archive = has_ext(&source, ARCHIVE_EXTS);
                    let matched_pages = if is_archive && app_for_open.settings.get::<bool>(MATCHED_ONLY_KEY).unwrap_or(false) {
                        query_matched_pages(&app_for_open, &source)
                    } else {
                        Vec::new()
                    };
                    // Record last opened file & current sort for active search preset (if any).
                    let _ = app_for_open.dispatch(&skwir_core::command::Invocation::with_args(
                        "pool.record_opened",
                        &json!({ "path": path.to_string_lossy() }),
                    ));
                    // Immediately mark opened file(s) as read in Skwir views.
                    app_for_open.record_read_progress(&path, 0, None);
                    if source != path {
                        app_for_open.record_read_progress(&source, 0, None);
                    }
                    let mut payload = json!({
                        "type": "open",
                        "source": source.to_string_lossy(),
                        "isArchive": is_archive,
                        "isVideo": has_ext(&source, VIDEO_EXTS),
                    });
                    if !matched_pages.is_empty() {
                        payload["initialPageName"] = JsonValue::String(matched_pages[0].clone());
                        payload["matchedOnly"] = JsonValue::Bool(true);
                        payload["matchedPages"] = json!(matched_pages);
                    } else {
                        if has_ext(&source, VIDEO_EXTS) || initial_page.is_some() {
                            let items: Vec<_> = listing.entries.iter().filter(|entry| {
                                entry.parent()==path.parent() &&
                                    (has_ext(entry, IMAGE_EXTS) || has_ext(entry, VIDEO_EXTS))
                            }).collect();
                            if items.iter().any(|p| has_ext(p,VIDEO_EXTS)) {
                                payload["mediaPaths"] = json!(items);
                            }
                        }
                        if let Some(name) = initial_page {
                            payload["initialPageName"] = JsonValue::String(name);
                        }
                    }
                    open_ctx.emit("event", payload);
                    OpenEntryOutcome::Consumed
                } else if should_open_folder_in_new_tab(
                    &path,
                    kind,
                    pen_flag.get(),
                    new_tab_flag.get(),
                ) {
                    OpenEntryOutcome::OpenInNewTab(location.clone())
                } else {
                    OpenEntryOutcome::PassThrough
                }
            });

        let vp = window.viewport_size();
        let initial_size = (
            f32::from(vp.width).max(320.0),
            f32::from(vp.height).max(240.0),
        );
        let handle = mount_embedded_shell(
            app,
            EmbeddedOptions {
                initial,
                on_close: Some(on_close),
                on_open_entry: Some(on_open_entry),
                install_keymap: true,
                initial_size,
            },
            window,
            cx,
        );

        // An explicit command may create the component after the host
        // has already sent the initial suspended prop.
        if self.suspended {
            handle.set_suspended(true, window, cx);
        }
        self.last_location = initial_str.clone();
        self.ctx.emit(
            "event",
            json!({
                "type": "ready",
                "location": initial_str,
                "native": COMPONENT_NAME,
            }),
        );
        self.pending_path = None;
        self.handle = Some(handle);
        if self.compact {
            self.sync_compact_panels(cx);
        }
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
            self.scroll_offset_y.set(0.0);
            self.scroll_last_sent_y.set(0.0);
            self.ctx
                .emit("event", json!({ "type": "location", "location": loc }));
        }
    }

    fn apply_theme(&mut self, value: &JsonValue, window: &mut Window, cx: &mut App) {
        if self.pending_theme.as_ref() == Some(value) {
            return;
        }
        let palette = parse_host_palette(value);
        if palette.is_none() {
            return;
        }
        self.pending_theme = Some(value.clone());
        // Applies strictly to embedded shells (`shell.rs:967`); standalone Skwir is unaffected.
        skwir_ui::desktop_style::set_host_palette(palette);
        if let Some(handle) = self.handle.clone() {
            handle.refresh_theme(window, cx);
        }
    }

    fn apply_locale(&mut self, raw: &str, cx: &mut App) {
        let trimmed = raw.trim();
        let next = (!trimmed.is_empty()).then(|| trimmed.to_owned());
        if self.pending_locale == next {
            return;
        }
        self.pending_locale = next;
        let chosen = normalize_skwir_locale(trimmed);
        skwir_core::locale::set_chosen(chosen);
        if let Some(handle) = &self.handle {
            cx.notify(handle.shell.entity_id());
            handle.app.wake();
        }
    }

    fn sync_compact_panels(&self, cx: &mut App) {
        if let Some(handle) = &self.handle {
            handle.shell.update(cx, |shell, cx| {
                shell.set_compact_panels(self.compact, cx);
            });
        }
    }

    fn apply_compact(&mut self, compact: bool, cx: &mut App) {
        if self.compact == compact {
            return;
        }
        self.compact = compact;
        self.sync_compact_panels(cx);
    }

    fn navigate_raw(&mut self, raw: &str, window: &mut Window, cx: &mut App) {
        let trimmed = raw.trim();
        if trimmed.is_empty() {
            return;
        }
        let Some(handle) = self.handle.as_ref().filter(|_| !self.suspended) else {
            self.pending_path = Some(trimmed.to_owned());
            if !self.suspended {
                self.ensure_mounted(window, cx);
            }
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
        // Keep the browser entity (location, selection and scroll) alive, but
        // omit its GPUI hitboxes and drag/menu handlers under the Reader.
        if self.suspended {
            return None;
        }
        let element = self.ensure_mounted(window, cx)?.shell.clone();
        self.emit_location(cx);
        let ctx = self.ctx.clone();
        let offset_y = Rc::clone(&self.scroll_offset_y);
        let last_sent_y = Rc::clone(&self.scroll_last_sent_y);
        let scroll_sensor = canvas(
            |_bounds, _window, _cx| (),
            move |bounds, _state, window, _cx| {
                let ctx = ctx.clone();
                let offset_y = Rc::clone(&offset_y);
                let last_sent_y = Rc::clone(&last_sent_y);
                window.on_mouse_event(move |event: &gpui::ScrollEvent, phase, window, _cx| {
                    if phase != DispatchPhase::Capture || !bounds.contains(&event.position) {
                        return;
                    }
                    let delta = event.delta.pixel_delta(window.line_height());
                    let dy = f32::from(delta.y) as f64;
                    let dx = f32::from(delta.x) as f64;
                    if !dy.is_finite() || dy.abs() <= dx.abs() || dy.abs() < 0.01 {
                        return;
                    }
                    let next = (offset_y.get() - dy).max(0.0);
                    offset_y.set(next);
                    let prev_sent = last_sent_y.get();
                    if (next == 0.0 && prev_sent != 0.0) || (next - prev_sent).abs() >= 12.0 {
                        last_sent_y.set(next);
                        let viewport_h = f32::from(bounds.size.height).max(1.0) as f64;
                        ctx.emit(
                            "event",
                            json!({
                                "type": "scroll",
                                "offsetY": next,
                                "contentHeight": next + 10_000.0,
                                "viewportHeight": viewport_h,
                            }),
                        );
                    }
                });
            },
        )
        .size_full()
        .absolute()
        .top_0()
        .left_0();
        Some(
            div()
                .size_full()
                .relative()
                .child(element)
                .child(scroll_sensor)
                .into_any_element(),
        )
    }

    fn set_prop(
        &mut self,
        name: &str,
        value: Option<&JsonValue>,
        window: &mut Window,
        cx: &mut App,
    ) {
        match name {
            "suspended" => {
                let suspended = value.and_then(JsonValue::as_bool).unwrap_or(false);
                if self.suspended == suspended {
                    return;
                }
                self.suspended = suspended;
                if let Some(handle) = &self.handle {
                    handle.set_suspended(suspended, window, cx);
                }
                if !suspended && let Some(path) = self.pending_path.take() {
                    self.navigate_raw(&path, window, cx);
                }
                window.refresh();
            }
            "compact" => {
                let compact = value.and_then(JsonValue::as_bool).unwrap_or(false);
                self.apply_compact(compact, cx);
            }
            "path" | "location" => {
                if let Some(raw) = value.and_then(JsonValue::as_str) {
                    self.navigate_raw(raw, window, cx);
                }
            }
            "theme" => {
                if let Some(val) = value {
                    self.apply_theme(val, window, cx);
                }
            }
            "locale" => {
                let raw = value.and_then(JsonValue::as_str).unwrap_or("");
                self.apply_locale(raw, cx);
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
                let changed_pen = args
                    .get("penetrationEnabled")
                    .and_then(JsonValue::as_bool)
                    .filter(|&pen| self.penetration_enabled.replace(pen) != pen);
                let changed_new_tab = args
                    .get("openFolderInNewTab")
                    .and_then(JsonValue::as_bool)
                    .filter(|&new_tab| self.open_folder_in_new_tab.replace(new_tab) != new_tab);
                let changed_matched_only = args
                    .get("matchedPagesOnly")
                    .and_then(JsonValue::as_bool)
                    .filter(|&only| {
                        if let Some(handle) = self.handle.as_ref() {
                            let old = handle.app.settings.get::<bool>(MATCHED_ONLY_KEY);
                            handle.app.settings.set(MATCHED_ONLY_KEY, only.into());
                            old != Some(only)
                        } else {
                            self.pending_matched_only.replace(only) != Some(only)
                        }
                    });
                if let Some(payload) =
                    option_changed_payload(changed_pen, changed_new_tab, changed_matched_only)
                {
                    self.ctx.emit("event", payload);
                }
                if let Some(compact) = args.get("compact").and_then(JsonValue::as_bool) {
                    self.apply_compact(compact, cx);
                }
                if let Some(locale) = args.get("locale").and_then(JsonValue::as_str) {
                    self.apply_locale(locale, cx);
                }
                if let Some(theme) = args.get("theme") {
                    self.apply_theme(theme, window, cx);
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
            "recordReadingProgress" => {
                if let Some(path) = args.get("path").and_then(JsonValue::as_str)
                    && !path.is_empty()
                    && let Some(handle) = &self.handle
                {
                    let page_index = args
                        .get("pageIndex")
                        .and_then(JsonValue::as_u64)
                        .and_then(|v| u32::try_from(v).ok())
                        .unwrap_or(0);
                    let page_count = args
                        .get("pageCount")
                        .and_then(JsonValue::as_u64)
                        .and_then(|v| u32::try_from(v).ok())
                        .filter(|&n| n > 0);
                    handle
                        .app
                        .record_read_progress(Path::new(path), page_index, page_count);
                    cx.notify(handle.shell.entity_id());
                }
            }
            "syncReadingProgress" => {
                if let Some(items) = args.get("items").and_then(JsonValue::as_array)
                    && let Some(handle) = &self.handle
                {
                    let parsed: Vec<(PathBuf, u32, Option<u32>)> = items
                        .iter()
                        .filter_map(|item| {
                            let path = item.get("path").and_then(JsonValue::as_str)?;
                            if path.is_empty() {
                                return None;
                            }
                            let page_index = item
                                .get("pageIndex")
                                .and_then(JsonValue::as_u64)
                                .and_then(|v| u32::try_from(v).ok())
                                .unwrap_or(0);
                            let page_count = item
                                .get("pageCount")
                                .and_then(JsonValue::as_u64)
                                .and_then(|v| u32::try_from(v).ok())
                                .filter(|&n| n > 0);
                            Some((PathBuf::from(path), page_index, page_count))
                        })
                        .collect();
                    handle.app.sync_read_progress(parsed);
                    cx.notify(handle.shell.entity_id());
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

    #[test]
    fn normalizes_venire_locales_for_skwir() {
        assert_eq!(normalize_skwir_locale("zh").as_deref(), Some("zh-Hans"));
        assert_eq!(normalize_skwir_locale("zh-CN").as_deref(), Some("zh-Hans"));
        assert_eq!(normalize_skwir_locale("zh_CN").as_deref(), Some("zh-Hans"));
        assert_eq!(normalize_skwir_locale("zh-Hans").as_deref(), Some("zh-Hans"));
        assert_eq!(normalize_skwir_locale("en-US").as_deref(), Some("en"));
        assert_eq!(normalize_skwir_locale("system"), None);
        assert_eq!(normalize_skwir_locale(""), None);
    }

    #[test]
    fn parses_host_palette_for_embedded_ptilo_theme() {
        let p = parse_host_palette(&json!({
            "dark": true,
            "bg": "#000000",
            "accent": "#5D7A44",
            "outlineVariant": "#ACD28B",
            "selection": "#314E19",
            "selectionText": "#FFFFFF"
        }))
        .expect("palette");
        assert!(p.dark);
        assert!(p.bg.is_some());
        assert!(p.accent.is_some());
        assert!(p.outline.is_some());
        assert!(p.selection.is_some());

        assert!(parse_host_palette(&json!("dark")).is_some_and(|p| p.dark));
        assert!(parse_host_palette(&json!("light")).is_some_and(|p| !p.dark));
        assert!(parse_rgb_hsla(Some(&json!("#XYZ"))).is_none());
        assert!(parse_rgb_hsla(Some(&json!("#123"))).is_none());
    }

    #[test]
    fn builds_option_changed_payload_for_flutter_contract() {
        assert!(option_changed_payload(None, None, None).is_none());
        assert_eq!(
            option_changed_payload(Some(false), None, None),
            Some(json!({
                "type": "optionChanged",
                "penetrationEnabled": false,
            }))
        );
        assert_eq!(
            option_changed_payload(None, Some(true), None),
            Some(json!({
                "type": "optionChanged",
                "openFolderInNewTab": true,
            }))
        );
        assert_eq!(
            option_changed_payload(Some(true), Some(false), Some(true)),
            Some(json!({
                "type": "optionChanged",
                "penetrationEnabled": true,
                "openFolderInNewTab": false,
                "matchedPagesOnly": true,
            }))
        );
    }

    #[test]
    fn opens_folder_in_new_tab_when_enabled() {
        let dir = std::env::temp_dir();
        let default = OpenEntryKind::Default {
            force_enter: false,
            single_click: false,
        };
        let force_enter = OpenEntryKind::Default {
            force_enter: true,
            single_click: false,
        };
        assert!(!should_open_folder_in_new_tab(&dir, &default, true, false));
        assert!(should_open_folder_in_new_tab(&dir, &force_enter, true, true));
        assert!(should_open_folder_in_new_tab(&dir, &default, false, true));
        assert!(!should_open_folder_in_new_tab(
            &dir,
            &OpenEntryKind::Custom("rossi.open_in_reader".into()),
            false,
            true,
        ));
    }
}
