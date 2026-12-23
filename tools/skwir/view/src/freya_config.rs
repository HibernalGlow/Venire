//! Storage boundary for embedded Skwir.
//!
//! Embedded Skwir **directly shares** native Skwir configuration, user data, and cache
//! with standalone Skwir (`AppConfig::default()`):
//! - `settings.toml` (`Settings::default_path()`)      — shared read-write
//! - `data.toml`     (`Settings::default_data_path()`) — shared read-write
//! - `cache_root`    (`Cache::default_root()`)         — shared cache
//!
//! Only embedded/Venire-specific state and special data stay isolated under
//! `~/.freya/projects/skwir/` (or `$FREYA_HOME/projects/skwir/`):
//! - `~/.freya/projects/skwir/state.toml` — embedded card tabs, layout, and `core.last_location`
use std::fs;
use std::path::PathBuf;

use skwir_core::app::AppConfig;
use skwir_core::cache::Cache;
use skwir_core::settings::Settings;

pub struct SkwirConfigPaths {
    pub freya_dir: PathBuf,
    pub freya_state: PathBuf,
    pub shared_settings: PathBuf,
    pub shared_data: Option<PathBuf>,
    pub shared_cache: PathBuf,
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
    let freya_dir = freya_root().join("projects").join("skwir");
    let freya_state = freya_dir.join("state.toml");

    let shared_settings = Settings::default_path();
    let shared_data = Settings::default_data_path();
    let shared_cache = Cache::default_root();

    SkwirConfigPaths {
        freya_dir,
        freya_state,
        shared_settings,
        shared_data,
        shared_cache,
    }
}

/// Build an [`AppConfig`] that directly shares native Skwir `settings.toml`,
/// `data.toml`, and `cache_root`, while isolating embedded `state.toml` under
/// `~/.freya/projects/skwir/`.
pub fn embedded_app_config() -> AppConfig {
    let paths = resolve_paths();
    let _ = fs::create_dir_all(&paths.freya_dir);

    AppConfig {
        workers: std::thread::available_parallelism().map_or(2, |n| n.get().clamp(2, 4)),
        cache_root: paths.shared_cache,
        settings_path: Some(paths.shared_settings),
        data_path: paths.shared_data,
        state_path: Some(paths.freya_state),
        base_settings_path: None,
        base_data_path: None,
        ..AppConfig::default()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn embedded_config_shares_native_settings_data_cache_and_isolates_state() {
        let cfg = embedded_app_config();
        let default = AppConfig::default();

        assert_eq!(cfg.settings_path, default.settings_path);
        assert_eq!(cfg.data_path, default.data_path);
        assert_eq!(cfg.cache_root, default.cache_root);
        assert_eq!(cfg.base_settings_path, None);
        assert_eq!(cfg.base_data_path, None);

        let state = cfg.state_path.expect("state_path must be set");
        assert!(state.ends_with(PathBuf::from(".freya/projects/skwir/state.toml")));
        assert_ne!(Some(state), default.state_path);
    }
}
