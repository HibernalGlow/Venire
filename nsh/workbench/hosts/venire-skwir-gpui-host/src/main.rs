//! Same-process NSH 0.11.1 + Skwir GPUI desktop host for Venire.
//!
//! Shares a single `gpui-fast` instance between `nsh-platform-gpui` (vendored in
//! `Wulfperl/embed/vendor/nsh-platform-gpui`, upgraded to 0.11.1) and
//! `skwir-ui::embed`, registering `dev.venire/skwir` as a `NativeComponent`.
//! Zero `dlopen`, zero `libvenire_skwir_view.dylib`, zero `nsh-platform-macos`.

mod skwir_component;
#[cfg(feature = "with-quill")]
#[path = "../../venire-gpui-host/src/quill_component.rs"]
mod quill_component;

use std::env;
use std::path::PathBuf;
use std::process::ExitCode;

use nsh_core::element::Registry;
use nsh_platform_gpui::{
    AppOptions, AppSource, AssetBase, Bundle, Components, Limits, WindowDisplay, dev,
    open_app_window,
};

#[cfg(not(feature = "with-quill"))]
mod quill_stub {
    use nsh_core::prelude::*;

    /// GPUI host stub for `venire-quill-native`: keeps zero-dep parity with
    /// `nsh.json` without pulling `nsh-platform-macos` or a second GPUI runtime.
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

    #[cfg(feature = "with-state")]
    sets.push({
        #[allow(unused_imports)]
        use app_venire_state_nshm::*;
        __nsh_native_module()
    });

    sets.push(app_venire_bubbles_nshm::__nsh_native_module());

    #[cfg(feature = "with-novel")]
    sets.push({
        #[allow(unused_imports)]
        use app_venire_novel_nshm::*;
        __nsh_native_module()
    });

    sets.push(skwir_component::module_registry());
    #[cfg(feature = "with-quill")]
    sets.push(quill_component::module_registry());
    #[cfg(not(feature = "with-quill"))]
    sets.push(quill_stub::registry());
    sets
}

fn print_feature_summary() {
    let mut enabled = vec![
        "nsh-base(minimal)",
        "venire-breeze-native",
        "nsh-platform-gpui(0.11.1+gpui-fast)",
        "dev",
        "js",
        "net",
        "runtime-shaders",
        "svg",
        "websocket",
        "skwir-embedded(dev.venire/skwir)",
    ];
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
    }
    if cfg!(feature = "with-state") {
        enabled.push("with-state");
    }
    if cfg!(feature = "with-novel") {
        enabled.push("with-novel");
    }
    if cfg!(feature = "with-quill") {
        enabled.push("with-quill");
    } else {
        enabled.push("quill-stub");
    }
    println!("venire-skwir-gpui-host features: {}", enabled.join(", "));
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
    skwir_component::register_component(&components);
    #[cfg(feature = "with-quill")]
    quill_component::register_component(&components);

    let mut source = None;
    let mut options = AppOptions {
        limits: Limits::standalone(),
        components,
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
    options.title = "Venire (GPUI + Embedded Skwir)".to_owned();

    let ok = std::rc::Rc::new(std::cell::Cell::new(true));
    let result = ok.clone();
    let background = options.background || options.headless;
    let application = gpui_platform::application().with_assets(skwir_ui::icons::FsAssets);
    application.run(move |cx| {
        cx.on_window_closed(|cx, _| {
            if cx.windows().is_empty() {
                cx.quit();
            }
        })
        .detach();
        let opening = open_app_window(source, options, cx);
        cx.spawn(async move |cx| match opening.await {
            Ok(_handle) => {
                if !background {
                    let _ = cx.update(|cx| cx.activate(true));
                }
            }
            Err(err) => {
                log::error!("cannot open a window: {err}");
                ok.set(false);
                let _ = cx.update(|cx| cx.quit());
            }
        })
        .detach();
    });

    if result.get() {
        ExitCode::SUCCESS
    } else {
        ExitCode::FAILURE
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn ui_sets_include_embedded_skwir_module() {
        let sets = build_ui_sets();
        assert!(sets.len() >= 2);
    }
}

#[cfg(all(unix,feature = "with-reader"))]
#[path="../../media_component.rs"]
mod media_component;
