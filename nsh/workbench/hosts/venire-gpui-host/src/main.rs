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
    AppOptions, AppSource, AssetBase, Bundle, Limits, WindowDisplay, dev, run_app,
};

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

fn build_ui_sets() -> Vec<Registry> {
    let mut sets = vec![nsh_base::registry()];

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

    sets
}

fn print_feature_summary() {
    let mut enabled = vec!["nsh-base(minimal)", "dev", "js", "net", "svg", "websocket"];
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

    let mut source = None;
    let mut options = AppOptions {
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
}
