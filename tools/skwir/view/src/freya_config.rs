//! Isolated `.freya` configuration overlay for embedded Skwir.
//!
//! Layout under `~/.freya` (or `$FREYA_HOME`):
//! - `~/.freya/projects/skwir/settings.toml` — Venire/embedded override settings (read-write)
//! - `~/.freya/projects/skwir/data.toml`     — Venire/embedded user data overrides (read-write)
//! - `~/.freya/projects/skwir/state.toml`    — Embedded window state (isolated, never synced)
//! - `~/.freya/cache/skwir/`                 — Embedded cache root
//!
//! Native Skwir files (`~/Library/Application Support/skwir/{settings,data}.toml` on macOS)
//! are mounted as a **read-only base layer** behind the `.freya` overlay so shared preferences
//! are inherited automatically while edits made inside Venire stay isolated in `.freya`.
use std::fs;
use std::path::PathBuf;

use skwir_core::app::AppConfig;
use skwir_core::settings::Settings;

pub struct SkwirConfigPaths {
    pub freya_dir: PathBuf,
    pub freya_settings: PathBuf,
    pub freya_data: PathBuf,
    pub freya_state: PathBuf,
    pub freya_cache: PathBuf,
    pub native_settings: PathBuf,
    pub native_data: Option<PathBuf>,
}

fn freya_root() -> PathBuf {
    if let Some(custom) = std::env::var_os("FREYA_HOME")
        && !custom.is_empty()
    {
        return PathBuf::from(custom);
    }
    std::env::var_os("HOME")
        .map(|h| PathBuf::from(h).join(".freya"))
        .unwrap_or_else(|| std::env::temp_dir().join(".freya"))
}

pub fn resolve_paths() -> SkwirConfigPaths {
    let root = freya_root();
    let freya_dir = root.join("projects").join("skwir");
    let freya_cache = root.join("cache").join("skwir");

    let native_settings = Settings::default_path();
    let native_data = Settings::default_data_path();

    SkwirConfigPaths {
        freya_settings: freya_dir.join("settings.toml"),
        freya_data: freya_dir.join("data.toml"),
        freya_state: freya_dir.join("state.toml"),
        freya_dir,
        freya_cache,
        native_settings,
        native_data,
    }
}

/// Build an [`AppConfig`] that reads native Skwir config/data as a read-only base
/// layer and persists all embedded edits strictly into `~/.freya/projects/skwir/`.
pub fn embedded_app_config() -> AppConfig {
    let paths = resolve_paths();
    let _ = fs::create_dir_all(&paths.freya_dir);
    let _ = fs::create_dir_all(&paths.freya_cache);

    AppConfig {
        workers: std::thread::available_parallelism().map_or(2, |n| n.get().clamp(2, 4)),
        cache_root: paths.freya_cache,
        settings_path: Some(paths.freya_settings),
        state_path: Some(paths.freya_state),
        data_path: Some(paths.freya_data),
        base_settings_path: Some(paths.native_settings),
        base_data_path: paths.native_data,
        ..AppConfig::default()
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::time::{SystemTime, UNIX_EPOCH};

    fn unique_temp_dir(tag: &str) -> PathBuf {
        let nanos = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap()
            .as_nanos();
        let dir = std::env::temp_dir().join(format!("freya-skwir-test-{tag}-{nanos}"));
        fs::create_dir_all(&dir).unwrap();
        dir
    }

    #[test]
    fn layered_settings_reads_native_base_and_isolates_freya_writes() {
        let dir = unique_temp_dir("layered");
        let native_settings = dir.join("native/settings.toml");
        let native_data = dir.join("native/data.toml");
        let freya_settings = dir.join("freya/settings.toml");
        let freya_data = dir.join("freya/data.toml");

        fs::create_dir_all(native_settings.parent().unwrap()).unwrap();
        fs::create_dir_all(freya_settings.parent().unwrap()).unwrap();

        fs::write(
            &native_settings,
            "[ui]\ntheme = \"dark\"\nfont_size = 14\n[behavior]\nshow_hidden = true\n",
        )
        .unwrap();
        fs::write(&native_data, "[bookmarks]\nhome = \"/Users/test\"\n").unwrap();

        let settings = Settings::load(freya_settings.clone())
            .with_data(freya_data.clone())
            .with_base(Some(native_settings.clone()), Some(native_data.clone()));

        // Base values are readable even when .freya overlay is empty.
        assert_eq!(settings.get::<String>("ui.theme").as_deref(), Some("dark"));
        assert_eq!(settings.get::<i64>("ui.font_size"), Some(14));
        assert_eq!(settings.get::<bool>("behavior.show_hidden"), Some(true));
        assert_eq!(
            settings.get::<String>("bookmarks.home").as_deref(),
            Some("/Users/test")
        );

        // Editing in Venire writes ONLY to .freya overlay; native remains untouched.
        settings.set("ui.font_size", toml::Value::Integer(18));
        settings.save().unwrap();

        assert_eq!(settings.get::<i64>("ui.font_size"), Some(18));
        assert_eq!(settings.get::<String>("ui.theme").as_deref(), Some("dark"));

        let native_after = fs::read_to_string(&native_settings).unwrap();
        assert!(native_after.contains("font_size = 14"));
        assert!(!native_after.contains("18"));

        let overlay = fs::read_to_string(&freya_settings).unwrap();
        assert!(overlay.contains("font_size = 18"));
        assert!(!overlay.contains("dark"));
        fs::remove_dir_all(&dir).unwrap();
    }
}
