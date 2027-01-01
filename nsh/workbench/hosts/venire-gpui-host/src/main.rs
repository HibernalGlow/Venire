//! Trimmed GPUI development host for Venire.
//!
//! Bypasses official `nsh-gpui-host` (which hard-codes `editor`, `math`, `plot`,
//! `shader`, `term`, `highlight`, `rich-editor`, `emoji-picker`, `webview`,
//! `updater`, and `shot`) and gates heavy `venire-*` extensions behind Cargo
//! features so host-only iteration stays fast.

use std::env;
use std::path::PathBuf;
use std::process::ExitCode;

use nsh_core::element::Registry;
use nsh_platform_gpui::{
    AppOptions, AppSource, AssetBase, Bundle, Components, Limits, WindowDisplay, dev, run_app,
};

#[cfg(feature = "with-quill")]
mod quill_component;

#[cfg(not(feature = "with-skwir-native"))]
mod skwir_stub {
    use nsh_core::prelude::*;

    /// GPUI host stub for `venire-skwir-native`: avoids pulling `nsh-platform-macos`
    /// and prevents `dlopen`ing the legacy Zed GPUI `libvenire_skwir_view.dylib`.
    #[module]
    pub struct SkwirNative;

    #[module]
    impl SkwirNative {
        pub fn available() -> bool {
            false
        }

        pub fn dylib_path() -> String {
            String::new()
        }
    }

    pub fn registry() -> Registry {
        let mut reg = Registry::ui_set("venire-skwir-native");
        reg.module::<SkwirNative>();
        reg
    }
}

#[cfg(not(feature = "with-quill"))]
mod quill_stub {
    use nsh_core::prelude::*;

    /// GPUI host stub for `venire-quill-native`: avoids pulling `nsh-platform-macos`
    /// and prevents `dlopen`ing `libvenire_quill_view.dylib` into GPUI hosts.
    #[module]
    pub struct QuillNative;

    #[module]
    impl QuillNative {
        pub fn native_view_available() -> bool {
            false
        }
        pub fn view_dylib_path() -> String {
            String::new()
        }
        pub fn available() -> bool {
            false
        }
        pub fn status_json() -> String {
            r#"{"ok":true,"available":false,"nativeViewAvailable":false,"platformSupported":false,"tdlibVersion":"1.8.73","running":false,"quillPath":"","viewDylibPath":"","tdjsonPath":"","dataDir":"","credentialsConfigured":false}"#.to_owned()
        }
        pub fn tdjson_path() -> String {
            String::new()
        }
        pub fn quill_path() -> String {
            String::new()
        }
        pub fn data_dir() -> String {
            String::new()
        }
        pub fn launch(_options_json: String) -> String {
            r#"{"ok":false,"error":"venire-quill-native stubbed in GPUI host"}"#.to_owned()
        }
        pub fn stop() -> String {
            r#"{"ok":false,"error":"venire-quill-native stubbed in GPUI host"}"#.to_owned()
        }
    }

    pub fn registry() -> Registry {
        let mut reg = Registry::ui_set("venire-quill-native");
        reg.module::<QuillNative>();
        reg
    }
}

#[cfg(not(feature = "with-reader"))]
mod reader_stub {
    use nsh_core::{JsonValue, prelude::*};

    /// GPUI minimal stub for `venire-reader`: allows `App.tsx` to boot without
    /// compiling `rossi-reader-engine`, `wulfperl`, `skwir-core`, or `nsh-gpu`.
    #[module]
    pub struct Reader;

    #[module]
    impl Reader {
        pub fn open(_source_descriptor: JsonValue) -> u32 {
            0
        }
        pub fn go_to(_page: u32) {}
        pub fn next() {}
        pub fn prev() {}
        pub fn set_sort(_order: String) {}
        pub fn set_slideshow(_interval_ms: u32) {}
        pub fn pause_slideshow(_paused: bool) {}
        pub fn set_mode(_mode: String) {}
        pub fn set_direction(_direction: String) {}
        pub fn set_fit(_fit: String) {}
        pub fn zoom_to(_zoom: f64) {}
        pub fn rotate(_degrees: i32) {}
        pub fn memory_pressure() {}
        pub fn close() {}
    }

    pub fn registry() -> Registry {
        let mut reg = Registry::ui_set("venire-reader");
        reg.module::<Reader>();
        reg
    }
}

#[cfg(not(feature = "with-state"))]
#[path = "../../../ext/venire-state-nshm/src/dev_launcher.rs"]
mod dev_launcher;

#[cfg(not(feature = "with-state"))]
mod state_stub {
    use nsh_core::prelude::*;

    /// GPUI minimal stub for `venire-state-nshm`: allows `App.tsx` to boot without
    /// compiling `venire_state_core`.
    #[module]
    pub struct StateFacade;

    #[module]
    impl StateFacade {
        pub fn dispatch(_event_json: String) -> String {
            r#"{"ok":false,"changed":false,"revision":0,"error":"venire-state-nshm disabled in minimal host"}"#.to_owned()
        }

        pub fn subscribe(since_revision: u64) -> String {
            format!(r#"{{"revision":{since_revision},"changed":false}}"#)
        }

        pub fn get_view_model() -> String {
            r#"{"revision":0}"#.to_owned()
        }

        pub async fn execute(_command_json: String) -> String {
            r#"{"ok":false,"command":"stub","revision":0,"error":"venire-state-nshm disabled in minimal host"}"#.to_owned()
        }
    }

    pub fn registry() -> Registry {
        let mut reg = Registry::ui_set("venire-state-nshm");
        reg.module::<StateFacade>().module::<super::dev_launcher::DevLauncher>();
        reg
    }
}

fn build_ui_sets() -> Vec<Registry> {
    let mut sets = vec![nsh_base::registry(), app_venire_breeze_native::__nsh_native_module()];

    #[cfg(feature = "with-m3")]
    sets.push({
        #[allow(unused_imports)]
        use app_nsh_m3::*;
        __nsh_native_module()
    });

    #[cfg(feature = "with-ptilo")]
    sets.push({
        #[allow(unused_imports)]
        use app_venire_ptilo_native::*;
        __nsh_native_module()
    });

    #[cfg(feature = "with-wulfperl")]
    sets.push({
        #[allow(unused_imports)]
        use app_venire_wulfperl_native::*;
        __nsh_native_module()
    });

    #[cfg(feature = "with-reader")]
    sets.push({
        #[allow(unused_imports)]
        use app_venire_reader::*;
        __nsh_native_module()
    });

    #[cfg(not(feature = "with-reader"))]
    sets.push(reader_stub::registry());

    #[cfg(feature = "with-state")]
    sets.push({
        #[allow(unused_imports)]
        use app_venire_state_nshm::*;
        __nsh_native_module()
    });

    #[cfg(not(feature = "with-state"))]
    sets.push(state_stub::registry());

    sets.push(app_venire_bubbles_nshm::__nsh_native_module());

    #[cfg(feature = "with-novel")]
    sets.push({
        #[allow(unused_imports)]
        use app_venire_novel_nshm::*;
        __nsh_native_module()
    });

    #[cfg(feature = "with-skwir-native")]
    sets.push({
        #[allow(unused_imports)]
        use app_venire_skwir_native::*;
        __nsh_native_module()
    });

    #[cfg(not(feature = "with-skwir-native"))]
    sets.push(skwir_stub::registry());

    #[cfg(feature = "with-quill")]
    sets.push(quill_component::module_registry());

    #[cfg(not(feature = "with-quill"))]
    sets.push(quill_stub::registry());

    sets
}

fn print_feature_summary() {
    let mut enabled = vec!["nsh-base(minimal)",
        "venire-breeze-native", "dev", "js", "net", "svg", "websocket"];
    if cfg!(feature = "with-m3") {
        enabled.push("with-m3");
    }
    if cfg!(feature = "with-ptilo") {
        enabled.push("with-ptilo");
    }
    if cfg!(feature = "with-wulfperl") {
        enabled.push("with-wulfperl");
    }
    if cfg!(feature = "with-reader") {
        enabled.push("with-reader");
    } else {
        enabled.push("reader-stub");
    }
    if cfg!(feature = "with-state") {
        enabled.push("with-state");
    } else {
        enabled.push("state-stub");
    }
    if cfg!(feature = "with-novel") {
        enabled.push("with-novel");
    }
    if cfg!(feature = "with-quill") {
        enabled.push("with-quill");
    } else {
        enabled.push("quill-stub");
    }
    if cfg!(feature = "with-skwir-native") {
        enabled.push("with-skwir-native");
    } else {
        enabled.push("skwir-stub");
    }
    if cfg!(feature = "with-shot") {
        enabled.push("with-shot");
    }
    println!("venire-gpui-host features: {}", enabled.join(", "));
}

fn main() -> ExitCode {
    if env::args().skip(1).any(|a| a == "--print-features") {
        print_feature_summary();
        return ExitCode::SUCCESS;
    }

    dev::init_logging();
    nsh_platform_gpui::set_ui_sets(build_ui_sets());

    let components = Components::default();
    #[cfg(all(unix,feature = "with-reader"))]
    media_component::register(&components);
    #[cfg(feature = "with-quill")]
    quill_component::register_component(&components);

    let mut source = None;
    let mut options = AppOptions {
        components,
        limits: Limits::standalone(),
        ..AppOptions::default()
    };

    let mut args = env::args().skip(1);
    while let Some(arg) = args.next() {
        match arg.as_str() {
            "--dev-server" => source = args.next().map(AppSource::DevServer),
            "--bundle" => {
                let path = PathBuf::from(args.next().unwrap_or_default());
                // SAFETY: matches official `nsh-gpui-host`: developer specifies the bundle path.
                let bundle = match unsafe { Bundle::read_trusted(&path) } {
                    Ok(bundle) => bundle,
                    Err(err) => {
                        log::error!("cannot read bundle {}: {err}", path.display());
                        return ExitCode::FAILURE;
                    }
                };
                options.asset_base = path
                    .parent()
                    .map(|dir| AssetBase::Directory(dir.join("assets")));
                source = Some(AppSource::Bundle(bundle));
            }
            "--trace" => options.trace = true,
            "--app-id" => {
                if let Some(id) = args.next().filter(|id| !id.is_empty()) {
                    options.app_id = id;
                }
            }
            "--fps" => options.fps = true,
            "--background" => options.background = true,
            "--headless" => options.headless = true,
            "--display" => match args.next().as_deref() {
                Some("secondary") => options.display = Some(WindowDisplay::Secondary),
                Some(n) => match n.parse::<usize>() {
                    Ok(n) if n > 0 => options.display = Some(WindowDisplay::Index(n - 1)),
                    _ => log::warn!("--display takes a display's number, from 1, or `secondary`"),
                },
                None => log::warn!("--display takes a display's number, from 1, or `secondary`"),
            },
            "--keep-window-size" => options.keep_size = true,
            "--data-dir" => {
                options.data_dir = args.next().map(PathBuf::from);
                if let Some(dir) = &options.data_dir {
                    options.cache = nsh_engine::CacheOptions::at(nsh_engine::CacheLocation::Dir(
                        dir.join("cache"),
                    ));
                }
            }
            "--window-size" => {
                if let Some((w, h)) = args.next().as_deref().and_then(|s| s.split_once('x')) {
                    options.size = (w.parse().unwrap_or(1200), h.parse().unwrap_or(800));
                }
            }
            other => log::warn!("unknown argument {other}"),
        }
    }

    let source = source.unwrap_or_else(|| {
        use nsh_dev::protocol::{DEFAULT_PORT, WS_PATH};
        AppSource::DevServer(format!("ws://127.0.0.1:{DEFAULT_PORT}{WS_PATH}"))
    });
    options.title = "Venire (GPUI Slim)".to_owned();
    run_app(source, options)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn ui_sets_build_without_panic() {
        let sets = build_ui_sets();
        assert!(!sets.is_empty());
    }

    #[cfg(not(feature = "with-skwir-native"))]
    #[test]
    fn skwir_stub_never_reports_available() {
        assert!(!skwir_stub::SkwirNative::available());
        assert!(skwir_stub::SkwirNative::dylib_path().is_empty());
    }

    #[cfg(not(feature = "with-reader"))]
    #[test]
    fn reader_stub_open_returns_zero() {
        assert_eq!(reader_stub::Reader::open(nsh_core::JsonValue::Null), 0);
    }

    #[cfg(not(feature = "with-state"))]
    #[test]
    fn state_stub_returns_valid_json() {
        let disp = state_stub::StateFacade::dispatch("{}".to_owned());
        assert!(disp.contains("\"ok\":false"));
        let sub = state_stub::StateFacade::subscribe(3);
        assert!(sub.contains("\"revision\":3"));
        assert!(state_stub::StateFacade::get_view_model().contains("\"revision\":0"));
    }
}

#[cfg(all(unix,feature = "with-reader"))]
#[path="../../media_component.rs"]
mod media_component;
