//! Quill's same-process GPUI Fast component for the NSH GPUI host.
//!
//! This mounts Quill's actual `QuillShell` into the host's GPUI application.
//! It does not load `libvenire_quill_view.dylib` or start a second GPUI app.

use std::collections::HashMap;
use std::ffi::{CStr, c_char};
use std::path::PathBuf;
use std::rc::Rc;
use std::sync::{Mutex, atomic::{AtomicI64, Ordering}};

use nsh_core::{JsonValue, element::Registry, prelude::*};
use nsh_platform_gpui::{ComponentContext, Components, NativeComponent};
use nsh_platform_gpui::gpui::{
    AnyElement, App, AppContext as _, Context, Entity, IntoElement, Render, Window,
};
use app_quill_macos_view::{EmbeddedQuill, EventCallback};
use serde_json::json;

const COMPONENT_NAME: &str = "dev.venire/quill";
static NEXT_ID: AtomicI64 = AtomicI64::new(1);
static EVENTS: Mutex<Option<HashMap<i64, ComponentContext>>> = Mutex::new(None);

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
    let context = EVENTS
        .lock()
        .ok()
        .and_then(|map| map.as_ref().and_then(|contexts| contexts.get(&id)).cloned());
    if let Some(context) = context {
        context.emit("event", payload);
    }
}

/// NSH module API for the same-process GPUI Fast host.
#[module]
pub struct QuillNative;

#[module]
impl QuillNative {
    pub fn native_view_available() -> bool { true }
    pub fn available() -> bool { tdjson_path().is_some() }
    pub fn view_dylib_path() -> String { String::new() }
    pub fn quill_path() -> String { String::new() }
    pub fn tdjson_path() -> String {
        tdjson_path().map(|path| path.to_string_lossy().into_owned()).unwrap_or_default()
    }
    pub fn data_dir() -> String { data_dir().to_string_lossy().into_owned() }
    pub fn status_json() -> String {
        let tdjson = tdjson_path();
        serde_json::to_string(&json!({
            "ok": true,
            "available": tdjson.is_some(),
            "nativeViewAvailable": true,
            "platformSupported": true,
            "tdlibVersion": "1.8.73",
            "running": false,
            "quillPath": "",
            "viewDylibPath": "",
            "tdjsonPath": tdjson.map(|path| path.to_string_lossy().into_owned()).unwrap_or_default(),
            "dataDir": data_dir().to_string_lossy().into_owned(),
            "credentialsConfigured": false
        })).unwrap_or_else(|_| "{}".to_owned())
    }
    pub fn launch(_options_json: String) -> String {
        r#"{"ok":false,"error":"Quill is embedded in this GPUI host"}"#.to_owned()
    }
    pub fn stop() -> String {
        r#"{"ok":false,"error":"Quill is embedded in this GPUI host"}"#.to_owned()
    }
}

pub fn module_registry() -> Registry {
    let mut registry = Registry::ui_set("venire-quill-native");
    registry.module::<QuillNative>();
    registry
}

pub fn register_component(components: &Components) {
    components.register(
        COMPONENT_NAME,
        Rc::new(|context| Box::new(QuillComponent::new(context))),
    );
}

struct QuillContent(Rc<EmbeddedQuill>);

impl Render for QuillContent {
    fn render(&mut self, _: &mut Window, _: &mut Context<Self>) -> impl IntoElement {
        self.0.element()
    }
}

struct MountedQuill {
    view: Rc<EmbeddedQuill>,
    root: Entity<gpui_base::Root>,
}

impl MountedQuill {
    fn new(window: &mut Window, cx: &mut App) -> Self {
        // NSH owns the window. EmbeddedQuill registers Kit's plugins, but only
        // constructing Root installs their per-window state for key handlers,
        // dialogs and inputs. Retain it across frames, including commands
        // delivered before the first render.
        let view = Rc::new(EmbeddedQuill::new(window, cx));
        let content = cx.new(|_| QuillContent(view.clone()));
        let root = cx.new(|cx| gpui_base::Root::new(content, window, cx));
        Self { view, root }
    }
}

struct QuillComponent {
    context: ComponentContext,
    id: i64,
    mounted: Option<MountedQuill>,
    pending_theme: Option<JsonValue>,
    pending_locale: Option<String>,
}

impl QuillComponent {
    fn new(context: ComponentContext) -> Self {
        let id = NEXT_ID.fetch_add(1, Ordering::Relaxed);
        Self {
            context,
            id,
            mounted: None,
            pending_theme: Some(json!("dark")),
            pending_locale: None,
        }
    }

    fn ensure_view(&mut self, window: &mut Window, cx: &mut App) -> &MountedQuill {
        self.mounted.get_or_insert_with(|| {
            let mounted = MountedQuill::new(window, cx);
            if let Ok(mut contexts) = EVENTS.lock() {
                contexts.get_or_insert_with(HashMap::new).insert(self.id, self.context.clone());
            }
            EmbeddedQuill::set_event_sink(self.id, Some(on_event as EventCallback));
            if let Some(locale) = &self.pending_locale {
                mounted.view.set_locale(locale, cx);
            }
            if let Some(theme) = &self.pending_theme {
                mounted.view.set_theme_value(theme, window, cx);
            }
            self.context.emit("event", json!({ "type": "ready", "native": COMPONENT_NAME }));
            mounted
        })
    }

    fn apply_theme(&mut self, value: &JsonValue, window: &mut Window, cx: &mut App) {
        if self.pending_theme.as_ref() == Some(value) {
            return;
        }
        self.pending_theme = Some(value.clone());
        if let Some(mounted) = &self.mounted {
            mounted.view.set_theme_value(value, window, cx);
        }
    }

    fn apply_locale(&mut self, raw: &str, cx: &mut App) {
        let trimmed = raw.trim();
        let next = (!trimmed.is_empty()).then(|| trimmed.to_owned());
        if self.pending_locale == next {
            return;
        }
        self.pending_locale = next;
        if let Some(mounted) = &self.mounted {
            mounted.view.set_locale(trimmed, cx);
        }
    }
}

impl NativeComponent for QuillComponent {
    fn render(&mut self, window: &mut Window, cx: &mut App) -> Option<AnyElement> {
        Some(self.ensure_view(window, cx).root.clone().into_any_element())
    }

    fn set_prop(&mut self, name: &str, value: Option<&JsonValue>, window: &mut Window, cx: &mut App) {
        match name {
            "theme" => {
                if let Some(val) = value {
                    self.apply_theme(val, window, cx);
                }
            }
            "locale" => {
                let raw = value.and_then(JsonValue::as_str).unwrap_or("");
                self.apply_locale(raw, cx);
            }
            "tab" => {
                let tab = value.and_then(JsonValue::as_str).unwrap_or("chats");
                if let Some(mounted) = &self.mounted {
                    let command = json!({ "type": "tab", "tab": tab });
                    let _ = mounted.view.command(&command, window, cx);
                }
            }
            _ => {}
        }
    }

    fn command(&mut self, name: &str, args: &JsonValue, window: &mut Window, cx: &mut App) {
        match name {
            "setOptions" => {
                if let Some(locale) = args.get("locale").and_then(JsonValue::as_str) {
                    self.apply_locale(locale, cx);
                }
                if let Some(theme) = args.get("theme") {
                    self.apply_theme(theme, window, cx);
                }
                return;
            }
            "setTheme" => {
                self.apply_theme(args, window, cx);
                return;
            }
            _ => {}
        }
        let mounted = self.ensure_view(window, cx);
        let mut command = args.clone();
        if command.get("type").and_then(JsonValue::as_str).is_none() {
            if let Some(object) = command.as_object_mut() {
                object.insert("type".to_owned(), name.into());
            }
        }
        let _ = mounted.view.command(&command, window, cx);
    }
}

impl Drop for QuillComponent {
    fn drop(&mut self) {
        EmbeddedQuill::set_event_sink(self.id, None);
        if let Ok(mut contexts) = EVENTS.lock() {
            if let Some(contexts) = contexts.as_mut() {
                contexts.remove(&self.id);
            }
        }
    }
}

fn tdjson_path() -> Option<PathBuf> {
    std::env::var_os("QUILL_TDJSON_PATH")
        .map(PathBuf::from)
        .filter(|path| path.is_file())
        .or_else(|| {
            std::env::var_os("HOME")
                .map(PathBuf::from)
                .map(|home| home.join(".freya/shared/runtime/tdlib/1.8.73/libtdjson.dylib"))
                .filter(|path| path.is_file())
        })
}

fn data_dir() -> PathBuf {
    EmbeddedQuill::data_root().unwrap_or_default()
}
