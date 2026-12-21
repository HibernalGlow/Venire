use std::collections::BTreeMap;
use std::fs;
use std::path::{Component, Path, PathBuf};

use crate::{
    DEFAULT_ANDROID_EXTERNAL_ROOT, FREYA_DIR_NAME, FREYA_VISIBLE_DOWNLOADS_DIR_NAME, FreyaError,
    PROJECT_PTILO,
};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum FreyaPlatform {
    MacOS,
    Windows,
    Linux,
    Android,
    Ios,
}

impl FreyaPlatform {
    pub fn current() -> Option<Self> {
        #[cfg(target_os = "macos")]
        {
            Some(Self::MacOS)
        }
        #[cfg(target_os = "windows")]
        {
            Some(Self::Windows)
        }
        #[cfg(target_os = "linux")]
        {
            Some(Self::Linux)
        }
        #[cfg(target_os = "android")]
        {
            Some(Self::Android)
        }
        #[cfg(target_os = "ios")]
        {
            Some(Self::Ios)
        }
        #[cfg(not(any(
            target_os = "macos",
            target_os = "windows",
            target_os = "linux",
            target_os = "android",
            target_os = "ios"
        )))]
        {
            None
        }
    }
}

pub fn env_map_from_process() -> BTreeMap<String, String> {
    std::env::vars().collect()
}

fn non_empty_abs(val: Option<&str>, platform: FreyaPlatform) -> Option<PathBuf> {
    let trimmed = val?.trim();
    if trimmed.is_empty() {
        return None;
    }
    let path = PathBuf::from(trimmed);
    let is_abs = match platform {
        FreyaPlatform::Windows => {
            path.is_absolute()
                || (trimmed.len() >= 3
                    && trimmed.as_bytes()[0].is_ascii_alphabetic()
                    && trimmed.as_bytes()[1] == b':'
                    && (trimmed.as_bytes()[2] == b'\\' || trimmed.as_bytes()[2] == b'/'))
                || trimmed.starts_with(r"\\")
        }
        _ => trimmed.starts_with('/'),
    };
    if is_abs { Some(path) } else { None }
}

fn join_platform(platform: FreyaPlatform, base: &Path, segments: &[&str]) -> PathBuf {
    if platform == FreyaPlatform::Windows && cfg!(not(windows)) {
        let mut s = base
            .to_string_lossy()
            .trim_end_matches(['\\', '/'])
            .to_string();
        for seg in segments {
            s.push('\\');
            s.push_str(seg);
        }
        PathBuf::from(s)
    } else {
        let mut out = base.to_path_buf();
        for seg in segments {
            out.push(seg);
        }
        out
    }
}

fn ensure_dot_freya_suffix(platform: FreyaPlatform, base: PathBuf) -> PathBuf {
    let raw = base.to_string_lossy();
    let trimmed = raw.trim_end_matches(['\\', '/']);
    let last = trimmed.rsplit(['\\', '/']).next().unwrap_or("");
    if last == FREYA_DIR_NAME {
        base
    } else {
        join_platform(platform, &base, &[FREYA_DIR_NAME])
    }
}

/// Resolves the canonical `.freya` root for the given platform (ADR-0023):
/// - Windows: `%USERPROFILE%\.freya`
/// - macOS / Linux: `$HOME/.freya`
/// - Android: `<platform_override_root>/.freya` or `/storage/emulated/0/.freya`
/// - iOS: `<platform_override_root>/.freya` (App Group container required)
pub fn resolve_host_root(
    platform: FreyaPlatform,
    env: &BTreeMap<String, String>,
    platform_override_root: Option<&Path>,
) -> Result<PathBuf, FreyaError> {
    if let Some(override_root) = platform_override_root {
        let s = override_root.to_string_lossy();
        if s.trim().is_empty() {
            return Err(FreyaError::PlatformRootUnavailable(
                "empty platform override root".into(),
            ));
        }
        return Ok(ensure_dot_freya_suffix(
            platform,
            override_root.to_path_buf(),
        ));
    }
    match platform {
        FreyaPlatform::MacOS | FreyaPlatform::Linux => {
            let home =
                non_empty_abs(env.get("HOME").map(String::as_str), platform).ok_or_else(|| {
                    FreyaError::PlatformRootUnavailable("HOME is missing or not absolute".into())
                })?;
            Ok(join_platform(platform, &home, &[FREYA_DIR_NAME]))
        }
        FreyaPlatform::Windows => {
            let profile = non_empty_abs(env.get("USERPROFILE").map(String::as_str), platform)
                .ok_or_else(|| {
                    FreyaError::PlatformRootUnavailable(
                        "USERPROFILE is missing or not absolute".into(),
                    )
                })?;
            Ok(join_platform(platform, &profile, &[FREYA_DIR_NAME]))
        }
        FreyaPlatform::Android => {
            Ok(PathBuf::from(DEFAULT_ANDROID_EXTERNAL_ROOT).join(FREYA_DIR_NAME))
        }
        FreyaPlatform::Ios => Err(FreyaError::PlatformRootUnavailable(
            "iOS App Group container path must be provided by the native host".into(),
        )),
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum AndroidMediaStoreCollection {
    Pictures,
    Movies,
    Downloads,
}

impl AndroidMediaStoreCollection {
    pub fn root_folder(&self) -> &'static str {
        match self {
            Self::Pictures => "Pictures",
            Self::Movies => "Movies",
            Self::Downloads => "Download",
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct AndroidMediaStoreTarget {
    pub collection: AndroidMediaStoreCollection,
    pub relative_path: String,
}

/// Resolves the Android 10+ Scoped Storage MediaStore collection and `RELATIVE_PATH`
/// without requiring legacy `WRITE_EXTERNAL_STORAGE`:
/// - Default mode (`unified_downloads == false`):
///   - `image` / `animation` -> `Pictures/Freya/<app>`
///   - `video` -> `Movies/Freya/<app>`
///   - `archive` / `document` / `audio` / other -> `Download/Freya/<app>`
/// - Unified mode (`unified_downloads == true`):
///   - All media types -> `Download/Freya/<app>`
pub fn resolve_android_mediastore_relative_path(
    media_kind: &str,
    app_name: &str,
    unified_downloads: bool,
) -> AndroidMediaStoreTarget {
    let collection = if unified_downloads {
        AndroidMediaStoreCollection::Downloads
    } else {
        match media_kind.trim().to_ascii_lowercase().as_str() {
            "image" | "animation" | "ugoira" => AndroidMediaStoreCollection::Pictures,
            "video" => AndroidMediaStoreCollection::Movies,
            _ => AndroidMediaStoreCollection::Downloads,
        }
    };
    let app_seg = sanitize_segment(app_name);
    let relative_path = if app_seg == "unknown" || app_seg == "invalid" {
        format!(
            "{}/{}",
            collection.root_folder(),
            FREYA_VISIBLE_DOWNLOADS_DIR_NAME
        )
    } else {
        format!(
            "{}/{}/{}",
            collection.root_folder(),
            FREYA_VISIBLE_DOWNLOADS_DIR_NAME,
            app_seg
        )
    };
    AndroidMediaStoreTarget {
        collection,
        relative_path,
    }
}

/// Resolves the default visible user downloads root (`Freya/`, without a leading dot):
/// - Explicit `override_root` or `FREYA_DOWNLOADS_ROOT` env var takes precedence
/// - macOS / Linux: `$HOME/Downloads/Freya`
/// - Windows: `%USERPROFILE%\Downloads\Freya`
/// - Android: `/storage/emulated/0/Download/Freya` (filesystem fallback; MediaStore preferred on Android 10+)
/// - iOS: requires explicit override path
pub fn resolve_default_downloads_root(
    platform: FreyaPlatform,
    env: &BTreeMap<String, String>,
    override_root: Option<&Path>,
) -> Result<PathBuf, FreyaError> {
    if let Some(custom) = override_root {
        let s = custom.to_string_lossy();
        if s.trim().is_empty() {
            return Err(FreyaError::PlatformRootUnavailable(
                "empty downloads override root".into(),
            ));
        }
        return Ok(custom.to_path_buf());
    }
    if let Some(env_override) =
        non_empty_abs(env.get("FREYA_DOWNLOADS_ROOT").map(String::as_str), platform)
    {
        return Ok(env_override);
    }
    match platform {
        FreyaPlatform::MacOS | FreyaPlatform::Linux => {
            let home =
                non_empty_abs(env.get("HOME").map(String::as_str), platform).ok_or_else(|| {
                    FreyaError::PlatformRootUnavailable("HOME is missing or not absolute".into())
                })?;
            Ok(join_platform(
                platform,
                &home,
                &["Downloads", FREYA_VISIBLE_DOWNLOADS_DIR_NAME],
            ))
        }
        FreyaPlatform::Windows => {
            let profile = non_empty_abs(env.get("USERPROFILE").map(String::as_str), platform)
                .ok_or_else(|| {
                    FreyaError::PlatformRootUnavailable(
                        "USERPROFILE is missing or not absolute".into(),
                    )
                })?;
            Ok(join_platform(
                platform,
                &profile,
                &["Downloads", FREYA_VISIBLE_DOWNLOADS_DIR_NAME],
            ))
        }
        FreyaPlatform::Android => Ok(PathBuf::from(DEFAULT_ANDROID_EXTERNAL_ROOT)
            .join("Download")
            .join(FREYA_VISIBLE_DOWNLOADS_DIR_NAME)),
        FreyaPlatform::Ios => Err(FreyaError::PlatformRootUnavailable(
            "iOS visible downloads root requires an explicit container path".into(),
        )),
    }
}

/// Explicit Application Support root used only for ADR-0019 Breeze read-only fallback
/// (never derived via `dirname` on `.freya`).
pub fn breeze_support_root(
    platform: FreyaPlatform,
    env: &BTreeMap<String, String>,
) -> Option<PathBuf> {
    match platform {
        FreyaPlatform::MacOS => non_empty_abs(env.get("HOME").map(String::as_str), platform)
            .map(|h| join_platform(platform, &h, &["Library", "Application Support"])),
        FreyaPlatform::Windows => {
            non_empty_abs(env.get("LOCALAPPDATA").map(String::as_str), platform)
        }
        FreyaPlatform::Linux => {
            non_empty_abs(env.get("XDG_DATA_HOME").map(String::as_str), platform).or_else(|| {
                non_empty_abs(env.get("HOME").map(String::as_str), platform)
                    .map(|h| join_platform(platform, &h, &[".local", "share"]))
            })
        }
        FreyaPlatform::Android | FreyaPlatform::Ios => None,
    }
}

/// ADR-0019 legacy v1 Freya root (`~/Library/Application Support/Freya`, `%LOCALAPPDATA%\Freya`,
/// `$XDG_DATA_HOME/freya` or `~/.local/share/freya`) used strictly for detection and migration.
pub fn legacy_v1_freya_root(
    platform: FreyaPlatform,
    env: &BTreeMap<String, String>,
) -> Option<PathBuf> {
    let support = breeze_support_root(platform, env)?;
    match platform {
        FreyaPlatform::MacOS | FreyaPlatform::Windows => {
            Some(join_platform(platform, &support, &["Freya"]))
        }
        FreyaPlatform::Linux => Some(join_platform(platform, &support, &["freya"])),
        FreyaPlatform::Android | FreyaPlatform::Ios => None,
    }
}

pub fn legacy_rossi_app_roots(
    platform: FreyaPlatform,
    env: &BTreeMap<String, String>,
) -> Vec<PathBuf> {
    let Some(support) = breeze_support_root(platform, env) else {
        return Vec::new();
    };
    [
        "com.hibernalglow.rossi",
        "com.hibernalglow.venire",
        "dev.venire.venireUnified",
    ]
    .into_iter()
    .map(|name| join_platform(platform, &support, &[name]))
    .collect()
}

pub fn legacy_ptilo_app_roots(
    platform: FreyaPlatform,
    env: &BTreeMap<String, String>,
) -> Vec<PathBuf> {
    match platform {
        FreyaPlatform::MacOS | FreyaPlatform::Linux | FreyaPlatform::Windows => {
            let home_key = if platform == FreyaPlatform::Windows {
                "USERPROFILE"
            } else {
                "HOME"
            };
            non_empty_abs(env.get(home_key).map(String::as_str), platform)
                .map(|h| vec![join_platform(platform, &h, &[".ptilo"])])
                .unwrap_or_default()
        }
        FreyaPlatform::Android | FreyaPlatform::Ios => Vec::new(),
    }
}

/// Canonical `.freya/` directory tree accessor (ADR-0023).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct FreyaLayout {
    root: PathBuf,
}

impl FreyaLayout {
    pub fn new(root: impl Into<PathBuf>) -> Self {
        Self { root: root.into() }
    }

    pub fn root(&self) -> &Path {
        &self.root
    }

    pub fn manifest_path(&self) -> PathBuf {
        self.root.join("manifest.json")
    }

    pub fn nomedia_path(&self) -> PathBuf {
        self.root.join(".nomedia")
    }

    pub fn system_dir(&self) -> PathBuf {
        self.root.join("system")
    }

    pub fn system_migrations_dir(&self) -> PathBuf {
        self.system_dir().join("migrations")
    }

    pub fn system_locks_dir(&self) -> PathBuf {
        self.system_dir().join("locks")
    }

    pub fn system_registry_dir(&self) -> PathBuf {
        self.system_dir().join("registry")
    }

    pub fn maintenance_barrier_path(&self) -> PathBuf {
        self.system_locks_dir().join("maintenance")
    }

    pub fn shared_dir(&self) -> PathBuf {
        self.root.join("shared")
    }

    pub fn shared_models_dir(&self) -> PathBuf {
        self.shared_dir().join("models")
    }

    pub fn shared_fonts_dir(&self) -> PathBuf {
        self.shared_dir().join("fonts")
    }

    pub fn shared_metadata_dir(&self) -> PathBuf {
        self.shared_dir().join("metadata")
    }

    pub fn shared_download_roots_path(&self) -> PathBuf {
        self.shared_metadata_dir().join("download_roots.json")
    }

    pub fn shared_download_migration_state_path(&self) -> PathBuf {
        self.shared_metadata_dir()
            .join("download_migration_state.json")
    }

    pub fn nomedia_policy_path(&self) -> PathBuf {
        self.shared_metadata_dir().join("nomedia_policy.json")
    }

    /// Returns Freya internal directories that are auto-protected with `.nomedia`
    /// so Android's MediaStore does not index internal assets, fonts, models, or caches.
    pub fn protected_nomedia_dirs(&self) -> Vec<(&'static str, PathBuf)> {
        vec![
            ("app_data", self.root.clone()),
            ("fonts", self.shared_fonts_dir()),
            ("models", self.shared_models_dir()),
            ("dictionaries", self.shared_dictionaries_dir()),
            ("cache", self.cache_dir()),
        ]
    }

    pub fn shared_dictionaries_dir(&self) -> PathBuf {
        self.shared_dir().join("dictionaries")
    }

    pub fn shared_ptilo_dictionaries_dir(&self) -> PathBuf {
        self.shared_dictionaries_dir().join(PROJECT_PTILO)
    }

    pub fn shared_resources_dir(&self) -> PathBuf {
        self.shared_dir().join("resources")
    }

    pub fn shared_downloads_dir(&self) -> PathBuf {
        self.shared_dir().join("downloads")
    }

    pub fn shared_download_source_dir(&self, source: &str, work_id: &str) -> PathBuf {
        self.shared_downloads_dir()
            .join(sanitize_segment(source))
            .join(sanitize_segment(work_id))
    }

    pub fn shared_download_index_dir(&self, source: &str) -> PathBuf {
        self.shared_metadata_dir()
            .join("downloads")
            .join(sanitize_segment(source))
    }

    pub fn shared_download_index_path(&self, source: &str, work_id: &str) -> PathBuf {
        self.shared_download_index_dir(source)
            .join(format!("{}.json", sanitize_segment(work_id)))
    }

    pub fn shared_pixiv_download_dir(&self, illustration_id: u64) -> PathBuf {
        self.shared_downloads_dir()
            .join("pixiv")
            .join(illustration_id.to_string())
    }

    pub fn shared_pixiv_index_dir(&self) -> PathBuf {
        self.shared_metadata_dir().join("pixiv_downloads")
    }

    pub fn shared_pixiv_index_path(&self, illustration_id: u64) -> PathBuf {
        self.shared_pixiv_index_dir()
            .join(format!("{illustration_id}.json"))
    }

    pub fn projects_dir(&self) -> PathBuf {
        self.root.join("projects")
    }

    pub fn project_dir(&self, project: &str) -> PathBuf {
        let clean = sanitize_project_name(project);
        self.projects_dir().join(clean)
    }

    pub fn project_database_dir(&self, project: &str) -> PathBuf {
        self.project_dir(project).join("database")
    }

    pub fn ptilo_rust_db_path(&self) -> PathBuf {
        self.project_database_dir(PROJECT_PTILO)
            .join("ptilo_rust.db")
    }

    pub fn ptilo_tag_user_db_path(&self) -> PathBuf {
        self.project_database_dir(PROJECT_PTILO)
            .join("ptilo_tag_user.db")
    }

    pub fn ptilo_agent_ops_db_path(&self) -> PathBuf {
        self.project_database_dir(PROJECT_PTILO)
            .join("ptilo_agent_ops.db")
    }

    pub fn project_library_dir(&self, project: &str) -> PathBuf {
        self.project_dir(project).join("library")
    }

    pub fn project_downloads_dir(&self, project: &str) -> PathBuf {
        self.project_dir(project).join("downloads")
    }

    pub fn project_plugins_dir(&self, project: &str) -> PathBuf {
        self.project_dir(project).join("plugins")
    }

    pub fn project_models_dir(&self, project: &str) -> PathBuf {
        self.project_dir(project).join("models")
    }

    pub fn project_cache_dir(&self, project: &str) -> PathBuf {
        self.project_dir(project).join("cache")
    }

    pub fn project_config_dir(&self, project: &str) -> PathBuf {
        self.project_dir(project).join("config")
    }

    pub fn project_workspace_dir(&self, project: &str) -> PathBuf {
        self.project_dir(project).join("workspace")
    }

    pub fn cache_dir(&self) -> PathBuf {
        self.root.join("cache")
    }

    pub fn logs_dir(&self) -> PathBuf {
        self.root.join("logs")
    }

    pub fn project_logs_dir(&self, project: &str) -> PathBuf {
        let clean = sanitize_project_name(project);
        self.logs_dir().join(clean)
    }
}

fn sanitize_project_name(name: &str) -> &str {
    let valid = !name.is_empty()
        && name
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_')
        && Path::new(name)
            .components()
            .all(|c| matches!(c, Component::Normal(_)));
    if valid { name } else { "invalid" }
}

fn sanitize_segment(raw: &str) -> String {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return "unknown".to_string();
    }
    let cleaned: String = trimmed
        .chars()
        .map(|c| {
            if c.is_ascii_alphanumeric() || c == '-' || c == '_' || c == '.' {
                c
            } else {
                '_'
            }
        })
        .collect();
    if cleaned.is_empty() || cleaned == "." || cleaned == ".." || cleaned.contains("..") {
        "invalid".to_string()
    } else {
        cleaned
    }
}

/// Ensures the top-level `.freya/` skeleton, `.nomedia` sentinel, and Windows hidden attribute.
pub fn ensure_root_skeleton(layout: &FreyaLayout) -> Result<(), FreyaError> {
    let dirs = [
        layout.root().to_path_buf(),
        layout.system_dir(),
        layout.system_migrations_dir(),
        layout.system_locks_dir(),
        layout.system_registry_dir(),
        layout.shared_dir(),
        layout.shared_models_dir(),
        layout.shared_metadata_dir(),
        layout.shared_dictionaries_dir(),
        layout.shared_ptilo_dictionaries_dir(),
        layout.shared_resources_dir(),
        layout.shared_downloads_dir(),
        layout.projects_dir(),
        layout.cache_dir(),
        layout.logs_dir(),
    ];
    for dir in dirs {
        if dir.is_symlink() {
            return Err(FreyaError::InvalidManifest(format!(
                "Freya directory must not be a symlink: {}",
                dir.display()
            )));
        }
        fs::create_dir_all(&dir)?;
    }

    #[cfg(windows)]
    set_windows_hidden_attribute(layout.root());

    let nomedia = layout.nomedia_path();
    if !nomedia.exists() {
        let _ = fs::write(&nomedia, b"");
    }
    Ok(())
}

#[cfg(windows)]
fn set_windows_hidden_attribute(path: &Path) {
    use std::os::windows::ffi::OsStrExt;
    const FILE_ATTRIBUTE_HIDDEN: u32 = 0x02;
    const FILE_ATTRIBUTE_DIRECTORY: u32 = 0x10;
    #[link(name = "kernel32")]
    unsafe extern "system" {
        fn GetFileAttributesW(lp_file_name: *const u16) -> u32;
        fn SetFileAttributesW(lp_file_name: *const u16, dw_file_attributes: u32) -> i32;
    }
    let wide: Vec<u16> = path.as_os_str().encode_wide().chain(Some(0)).collect();
    unsafe {
        let current = GetFileAttributesW(wide.as_ptr());
        let attrs = if current == u32::MAX {
            FILE_ATTRIBUTE_HIDDEN | FILE_ATTRIBUTE_DIRECTORY
        } else {
            current | FILE_ATTRIBUTE_HIDDEN
        };
        let _ = SetFileAttributesW(wide.as_ptr(), attrs);
    }
}
