use std::collections::BTreeMap;
use std::fs::{self, File, OpenOptions};
use std::path::{Path, PathBuf};

use serde::{Deserialize, Serialize};

use crate::{
    FREYA_DATA_LAYOUT_VERSION, FreyaError, FreyaLayout, FreyaPlatform, PROJECT_ROSSI,
    PROJECT_VENIRE, PTILO_TARGET_DATA_VERSION, PTILO_TARGET_SCHEMA_VERSION,
    ROSSI_TARGET_DATA_VERSION, ROSSI_TARGET_SCHEMA_VERSION, VENIRE_TARGET_DATA_VERSION,
    VENIRE_TARGET_SCHEMA_VERSION, ensure_root_skeleton,
    manifest::{
        FreyaManifest, PROJECT_STATUS_ACTIVE, ProjectManifestEntry, load_manifest,
        load_or_default_manifest, save_manifest_atomic,
    },
    migration_ptilo::prepare_ptilo_internal,
    migration_rossi::prepare_rossi_internal,
    paths::{env_map_from_process, resolve_host_root},
    probe::{SqliteJournalStrategy, probe_storage_capabilities},
};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum FreyaStatus {
    Active,
    Migrated,
    InitializedFresh,
    PermissionRequired,
    DivergentLegacySources,
    UnderMaintenance,
    Unavailable,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FreyaProjectPrepareRequest {
    pub platform: Option<String>,
    #[serde(default)]
    pub platform_override_root: Option<PathBuf>,
    #[serde(default = "default_true")]
    pub has_storage_permission: bool,
    #[serde(default)]
    pub app_private_root: Option<PathBuf>,
    #[serde(default)]
    pub legacy_db_paths: Vec<PathBuf>,
    #[serde(default = "default_true")]
    pub allow_fresh_init: bool,
    #[serde(default)]
    pub env_overrides: BTreeMap<String, String>,
}

fn default_true() -> bool {
    true
}

impl Default for FreyaProjectPrepareRequest {
    fn default() -> Self {
        Self {
            platform: None,
            platform_override_root: None,
            has_storage_permission: true,
            app_private_root: None,
            legacy_db_paths: Vec::new(),
            allow_fresh_init: true,
            env_overrides: BTreeMap::new(),
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct FreyaProjectPrepareResult {
    pub status: FreyaStatus,
    pub freya_root: Option<String>,
    pub project_root: Option<String>,
    pub database_dir: Option<String>,
    pub library_dir: Option<String>,
    pub downloads_dir: Option<String>,
    pub plugins_dir: Option<String>,
    pub models_dir: Option<String>,
    pub shared_models_dir: Option<String>,
    #[serde(default)]
    pub shared_metadata_dir: Option<String>,
    #[serde(default)]
    pub shared_downloads_dir: Option<String>,
    pub cache_dir: Option<String>,
    pub config_dir: Option<String>,
    pub logs_dir: Option<String>,
    pub data_layout_version: u32,
    pub schema_version: u32,
    pub data_version: u32,
    pub mode: Option<String>,
    pub journal_strategy: Option<SqliteJournalStrategy>,
    pub migrated_from: Option<String>,
    pub legacy_candidates: Vec<String>,
    pub message: Option<String>,
    pub needs_user_action: bool,
}

impl FreyaProjectPrepareResult {
    pub(crate) fn with_layout_paths(
        status: FreyaStatus,
        layout: &FreyaLayout,
        project: &str,
        schema_version: u32,
        data_version: u32,
        mode: Option<String>,
        journal_strategy: Option<SqliteJournalStrategy>,
    ) -> Self {
        Self {
            status,
            freya_root: Some(layout.root().display().to_string()),
            project_root: Some(layout.project_dir(project).display().to_string()),
            database_dir: Some(layout.project_database_dir(project).display().to_string()),
            library_dir: Some(layout.project_library_dir(project).display().to_string()),
            downloads_dir: Some(layout.project_downloads_dir(project).display().to_string()),
            plugins_dir: Some(layout.project_plugins_dir(project).display().to_string()),
            models_dir: Some(layout.project_models_dir(project).display().to_string()),
            shared_models_dir: Some(layout.shared_models_dir().display().to_string()),
            shared_metadata_dir: Some(layout.shared_metadata_dir().display().to_string()),
            shared_downloads_dir: Some(layout.shared_downloads_dir().display().to_string()),
            cache_dir: Some(layout.project_cache_dir(project).display().to_string()),
            config_dir: Some(layout.project_config_dir(project).display().to_string()),
            logs_dir: Some(layout.project_logs_dir(project).display().to_string()),
            data_layout_version: FREYA_DATA_LAYOUT_VERSION,
            schema_version,
            data_version,
            mode,
            journal_strategy,
            migrated_from: None,
            legacy_candidates: Vec::new(),
            message: None,
            needs_user_action: false,
        }
    }

    pub(crate) fn non_active(
        status: FreyaStatus,
        freya_root: Option<PathBuf>,
        schema_version: u32,
        data_version: u32,
        message: impl Into<String>,
        needs_user_action: bool,
    ) -> Self {
        Self {
            status,
            freya_root: freya_root.map(|p| p.display().to_string()),
            project_root: None,
            database_dir: None,
            library_dir: None,
            downloads_dir: None,
            plugins_dir: None,
            models_dir: None,
            shared_models_dir: None,
            shared_metadata_dir: None,
            shared_downloads_dir: None,
            cache_dir: None,
            config_dir: None,
            logs_dir: None,
            data_layout_version: FREYA_DATA_LAYOUT_VERSION,
            schema_version,
            data_version,
            mode: None,
            journal_strategy: None,
            migrated_from: None,
            legacy_candidates: Vec::new(),
            message: Some(message.into()),
            needs_user_action,
        }
    }
}

pub(crate) fn parse_platform(raw: Option<&str>) -> Option<FreyaPlatform> {
    match raw.map(|s| s.trim().to_ascii_lowercase()).as_deref() {
        Some("macos" | "darwin") => Some(FreyaPlatform::MacOS),
        Some("windows" | "win32") => Some(FreyaPlatform::Windows),
        Some("linux") => Some(FreyaPlatform::Linux),
        Some("android") => Some(FreyaPlatform::Android),
        Some("ios") => Some(FreyaPlatform::Ios),
        None => FreyaPlatform::current(),
        Some(_) => None,
    }
}

pub(crate) fn merged_env(overrides: &BTreeMap<String, String>) -> BTreeMap<String, String> {
    if !overrides.is_empty() {
        return overrides.clone();
    }
    env_map_from_process()
}

pub(crate) struct LockGuard {
    _file: Option<File>,
}

pub(crate) fn acquire_migration_lock(
    layout: &FreyaLayout,
    project: &str,
) -> Result<LockGuard, FreyaError> {
    let locks_dir = layout.system_locks_dir();
    fs::create_dir_all(&locks_dir)?;
    let lock_path = locks_dir.join(format!("{project}.migration.lock"));
    let file = OpenOptions::new()
        .read(true)
        .write(true)
        .create(true)
        .truncate(false)
        .open(&lock_path)?;
    if let Err(err) = file.lock() {
        // Some Android FUSE filesystems reject POSIX advisory locks; fall back to atomic staging.
        let unsupported = err.kind() == std::io::ErrorKind::Unsupported
            || matches!(err.raw_os_error(), Some(95 | 38));
        if !unsupported {
            return Err(FreyaError::Io(err));
        }
        return Ok(LockGuard { _file: None });
    }
    Ok(LockGuard { _file: Some(file) })
}

pub(crate) fn check_maintenance_barrier(layout: &FreyaLayout) -> Result<(), FreyaError> {
    let barrier = layout.maintenance_barrier_path();
    if barrier.exists() || barrier.is_symlink() {
        return Err(FreyaError::UnderMaintenance(barrier.display().to_string()));
    }
    Ok(())
}

pub fn prepare_rossi_project(req: &FreyaProjectPrepareRequest) -> FreyaProjectPrepareResult {
    let Some(platform) = parse_platform(req.platform.as_deref()) else {
        return FreyaProjectPrepareResult::non_active(
            FreyaStatus::Unavailable,
            None,
            ROSSI_TARGET_SCHEMA_VERSION,
            ROSSI_TARGET_DATA_VERSION,
            "unsupported platform",
            false,
        );
    };
    let env = merged_env(&req.env_overrides);
    let root = match resolve_host_root(platform, &env, req.platform_override_root.as_deref()) {
        Ok(root) => root,
        Err(err) => {
            return FreyaProjectPrepareResult::non_active(
                FreyaStatus::Unavailable,
                None,
                ROSSI_TARGET_SCHEMA_VERSION,
                ROSSI_TARGET_DATA_VERSION,
                err.to_string(),
                false,
            );
        }
    };
    if !req.has_storage_permission {
        return FreyaProjectPrepareResult::non_active(
            FreyaStatus::PermissionRequired,
            Some(root),
            ROSSI_TARGET_SCHEMA_VERSION,
            ROSSI_TARGET_DATA_VERSION,
            "Storage permission required to access .freya shared root",
            true,
        );
    }

    let layout = FreyaLayout::new(&root);
    if let Err(err) = check_maintenance_barrier(&layout) {
        return FreyaProjectPrepareResult::non_active(
            FreyaStatus::UnderMaintenance,
            Some(root),
            ROSSI_TARGET_SCHEMA_VERSION,
            ROSSI_TARGET_DATA_VERSION,
            err.to_string(),
            false,
        );
    }
    if let Err(err) = ensure_root_skeleton(&layout) {
        return map_prepare_error(
            Some(root),
            err,
            ROSSI_TARGET_SCHEMA_VERSION,
            ROSSI_TARGET_DATA_VERSION,
        );
    }
    let caps = match probe_storage_capabilities(&layout) {
        Ok(caps) => caps,
        Err(err) => {
            return map_prepare_error(
                Some(root),
                err,
                ROSSI_TARGET_SCHEMA_VERSION,
                ROSSI_TARGET_DATA_VERSION,
            );
        }
    };
    match prepare_rossi_internal(platform, &env, &layout, req, caps.journal_strategy) {
        Ok(res) => res,
        Err(err) => map_prepare_error(
            Some(root),
            err,
            ROSSI_TARGET_SCHEMA_VERSION,
            ROSSI_TARGET_DATA_VERSION,
        ),
    }
}

pub fn inspect_rossi_project(req: &FreyaProjectPrepareRequest) -> FreyaProjectPrepareResult {
    let Some(platform) = parse_platform(req.platform.as_deref()) else {
        return FreyaProjectPrepareResult::non_active(
            FreyaStatus::Unavailable,
            None,
            ROSSI_TARGET_SCHEMA_VERSION,
            ROSSI_TARGET_DATA_VERSION,
            "unsupported platform",
            false,
        );
    };
    let env = merged_env(&req.env_overrides);
    let root = match resolve_host_root(platform, &env, req.platform_override_root.as_deref()) {
        Ok(root) => root,
        Err(err) => {
            return FreyaProjectPrepareResult::non_active(
                FreyaStatus::Unavailable,
                None,
                ROSSI_TARGET_SCHEMA_VERSION,
                ROSSI_TARGET_DATA_VERSION,
                err.to_string(),
                false,
            );
        }
    };
    if !req.has_storage_permission {
        return FreyaProjectPrepareResult::non_active(
            FreyaStatus::PermissionRequired,
            Some(root),
            ROSSI_TARGET_SCHEMA_VERSION,
            ROSSI_TARGET_DATA_VERSION,
            "Storage permission required to access .freya shared root",
            true,
        );
    }
    let layout = FreyaLayout::new(&root);
    if let Err(err) = check_maintenance_barrier(&layout) {
        return FreyaProjectPrepareResult::non_active(
            FreyaStatus::UnderMaintenance,
            Some(root),
            ROSSI_TARGET_SCHEMA_VERSION,
            ROSSI_TARGET_DATA_VERSION,
            err.to_string(),
            false,
        );
    }
    match load_manifest(&layout) {
        Ok(Some(manifest)) => {
            if let Some(entry) = manifest.projects.get(PROJECT_ROSSI)
                && entry.status == PROJECT_STATUS_ACTIVE
                && layout
                    .project_database_dir(PROJECT_ROSSI)
                    .join("breeze_db.sqlite3")
                    .is_file()
            {
                let mut res = FreyaProjectPrepareResult::with_layout_paths(
                    FreyaStatus::Active,
                    &layout,
                    PROJECT_ROSSI,
                    entry.schema_version,
                    entry.data_version,
                    Some(entry.mode.clone()),
                    None,
                );
                res.migrated_from = entry.migrated_from.clone();
                return res;
            }
            FreyaProjectPrepareResult::non_active(
                FreyaStatus::Unavailable,
                Some(root),
                ROSSI_TARGET_SCHEMA_VERSION,
                ROSSI_TARGET_DATA_VERSION,
                "Rossi project is not yet activated in .freya",
                true,
            )
        }
        Ok(None) => FreyaProjectPrepareResult::non_active(
            FreyaStatus::Unavailable,
            Some(root),
            ROSSI_TARGET_SCHEMA_VERSION,
            ROSSI_TARGET_DATA_VERSION,
            ".freya/manifest.json has not been initialized yet",
            true,
        ),
        Err(err) => map_prepare_error(
            Some(root),
            err,
            ROSSI_TARGET_SCHEMA_VERSION,
            ROSSI_TARGET_DATA_VERSION,
        ),
    }
}

pub fn prepare_ptilo_project(req: &FreyaProjectPrepareRequest) -> FreyaProjectPrepareResult {
    let Some(platform) = parse_platform(req.platform.as_deref()) else {
        return FreyaProjectPrepareResult::non_active(
            FreyaStatus::Unavailable,
            None,
            PTILO_TARGET_SCHEMA_VERSION,
            PTILO_TARGET_DATA_VERSION,
            "unsupported platform",
            false,
        );
    };
    let env = merged_env(&req.env_overrides);
    let root = match resolve_host_root(platform, &env, req.platform_override_root.as_deref()) {
        Ok(root) => root,
        Err(err) => {
            return FreyaProjectPrepareResult::non_active(
                FreyaStatus::Unavailable,
                None,
                PTILO_TARGET_SCHEMA_VERSION,
                PTILO_TARGET_DATA_VERSION,
                err.to_string(),
                false,
            );
        }
    };
    if !req.has_storage_permission {
        return FreyaProjectPrepareResult::non_active(
            FreyaStatus::PermissionRequired,
            Some(root),
            PTILO_TARGET_SCHEMA_VERSION,
            PTILO_TARGET_DATA_VERSION,
            "Storage permission required to access .freya shared root",
            true,
        );
    }

    let layout = FreyaLayout::new(&root);
    if let Err(err) = check_maintenance_barrier(&layout) {
        return FreyaProjectPrepareResult::non_active(
            FreyaStatus::UnderMaintenance,
            Some(root),
            PTILO_TARGET_SCHEMA_VERSION,
            PTILO_TARGET_DATA_VERSION,
            err.to_string(),
            false,
        );
    }
    if let Err(err) = ensure_root_skeleton(&layout) {
        return map_prepare_error(
            Some(root),
            err,
            PTILO_TARGET_SCHEMA_VERSION,
            PTILO_TARGET_DATA_VERSION,
        );
    }
    let caps = match probe_storage_capabilities(&layout) {
        Ok(caps) => caps,
        Err(err) => {
            return map_prepare_error(
                Some(root),
                err,
                PTILO_TARGET_SCHEMA_VERSION,
                PTILO_TARGET_DATA_VERSION,
            );
        }
    };
    match prepare_ptilo_internal(platform, &env, &layout, req, caps.journal_strategy) {
        Ok(res) => res,
        Err(err) => map_prepare_error(
            Some(root),
            err,
            PTILO_TARGET_SCHEMA_VERSION,
            PTILO_TARGET_DATA_VERSION,
        ),
    }
}

pub fn ensure_venire_project(req: &FreyaProjectPrepareRequest) -> FreyaProjectPrepareResult {
    let Some(platform) = parse_platform(req.platform.as_deref()) else {
        return FreyaProjectPrepareResult::non_active(
            FreyaStatus::Unavailable,
            None,
            VENIRE_TARGET_SCHEMA_VERSION,
            VENIRE_TARGET_DATA_VERSION,
            "unsupported platform",
            false,
        );
    };
    let env = merged_env(&req.env_overrides);
    let root = match resolve_host_root(platform, &env, req.platform_override_root.as_deref()) {
        Ok(root) => root,
        Err(err) => {
            return FreyaProjectPrepareResult::non_active(
                FreyaStatus::Unavailable,
                None,
                VENIRE_TARGET_SCHEMA_VERSION,
                VENIRE_TARGET_DATA_VERSION,
                err.to_string(),
                false,
            );
        }
    };
    if !req.has_storage_permission {
        return FreyaProjectPrepareResult::non_active(
            FreyaStatus::PermissionRequired,
            Some(root),
            VENIRE_TARGET_SCHEMA_VERSION,
            VENIRE_TARGET_DATA_VERSION,
            "Storage permission required to access .freya shared root",
            true,
        );
    }
    let layout = FreyaLayout::new(&root);
    if let Err(err) = check_maintenance_barrier(&layout) {
        return FreyaProjectPrepareResult::non_active(
            FreyaStatus::UnderMaintenance,
            Some(root),
            VENIRE_TARGET_SCHEMA_VERSION,
            VENIRE_TARGET_DATA_VERSION,
            err.to_string(),
            false,
        );
    }
    if let Err(err) = ensure_root_skeleton(&layout) {
        return map_prepare_error(
            Some(root),
            err,
            VENIRE_TARGET_SCHEMA_VERSION,
            VENIRE_TARGET_DATA_VERSION,
        );
    }
    let _lock = match acquire_migration_lock(&layout, PROJECT_VENIRE) {
        Ok(guard) => guard,
        Err(err) => {
            return map_prepare_error(
                Some(root),
                err,
                VENIRE_TARGET_SCHEMA_VERSION,
                VENIRE_TARGET_DATA_VERSION,
            );
        }
    };

    for dir in [
        layout.project_dir(PROJECT_VENIRE),
        layout.project_database_dir(PROJECT_VENIRE),
        layout.project_workspace_dir(PROJECT_VENIRE),
        layout.project_config_dir(PROJECT_VENIRE),
        layout.project_logs_dir(PROJECT_VENIRE),
    ] {
        if let Err(err) = fs::create_dir_all(dir) {
            return map_prepare_error(
                Some(root),
                FreyaError::Io(err),
                VENIRE_TARGET_SCHEMA_VERSION,
                VENIRE_TARGET_DATA_VERSION,
            );
        }
    }

    let mut manifest: FreyaManifest = match load_or_default_manifest(&layout) {
        Ok(m) => m,
        Err(err) => {
            return map_prepare_error(
                Some(root),
                err,
                VENIRE_TARGET_SCHEMA_VERSION,
                VENIRE_TARGET_DATA_VERSION,
            );
        }
    };
    manifest
        .projects
        .entry(PROJECT_VENIRE.to_string())
        .or_insert_with(|| ProjectManifestEntry {
            schema_version: VENIRE_TARGET_SCHEMA_VERSION,
            data_version: VENIRE_TARGET_DATA_VERSION,
            status: PROJECT_STATUS_ACTIVE.to_string(),
            mode: "venire-v1".to_string(),
            migrated_from: None,
            migrated_at: None,
            cutover_token: None,
        });
    if let Err(err) = save_manifest_atomic(&layout, &mut manifest) {
        return map_prepare_error(
            Some(root),
            err,
            VENIRE_TARGET_SCHEMA_VERSION,
            VENIRE_TARGET_DATA_VERSION,
        );
    }

    FreyaProjectPrepareResult::with_layout_paths(
        FreyaStatus::Active,
        &layout,
        PROJECT_VENIRE,
        VENIRE_TARGET_SCHEMA_VERSION,
        VENIRE_TARGET_DATA_VERSION,
        Some("venire-v1".to_string()),
        None,
    )
}

fn map_prepare_error(
    root: Option<PathBuf>,
    err: FreyaError,
    schema_version: u32,
    data_version: u32,
) -> FreyaProjectPrepareResult {
    match err {
        FreyaError::PermissionRequired(msg) => FreyaProjectPrepareResult::non_active(
            FreyaStatus::PermissionRequired,
            root,
            schema_version,
            data_version,
            msg,
            true,
        ),
        FreyaError::UnderMaintenance(msg) => FreyaProjectPrepareResult::non_active(
            FreyaStatus::UnderMaintenance,
            root,
            schema_version,
            data_version,
            msg,
            false,
        ),
        FreyaError::DivergentLegacySources(candidates) => {
            let mut res = FreyaProjectPrepareResult::non_active(
                FreyaStatus::DivergentLegacySources,
                root,
                schema_version,
                data_version,
                "Multiple divergent legacy databases found; manual reconciliation required",
                true,
            );
            res.legacy_candidates = candidates;
            res
        }
        other => FreyaProjectPrepareResult::non_active(
            FreyaStatus::Unavailable,
            root,
            schema_version,
            data_version,
            other.to_string(),
            false,
        ),
    }
}

pub(crate) fn is_non_empty_sqlite_file(path: &Path) -> bool {
    if !path.is_file() || path.is_symlink() {
        return false;
    }
    let Ok(mut f) = File::open(path) else {
        return false;
    };
    let mut header = [0u8; 16];
    std::io::Read::read_exact(&mut f, &mut header).is_ok() && &header == b"SQLite format 3\0"
}
