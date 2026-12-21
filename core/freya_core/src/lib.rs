pub mod manifest;
pub mod migration;
pub mod migration_fs;
pub mod migration_ptilo;
pub mod migration_rossi;
pub mod paths;
pub mod probe;
pub mod sha256;

use std::io;
use thiserror::Error;

pub const FREYA_DIR_NAME: &str = ".freya";
pub const FREYA_VISIBLE_DOWNLOADS_DIR_NAME: &str = "Freya";
pub const FREYA_PRODUCT_NAME: &str = "Freya";
pub const FREYA_DATA_LAYOUT_VERSION: u32 = 1;

pub const PROJECT_ROSSI: &str = "rossi";
pub const PROJECT_PTILO: &str = "ptilo";
pub const PROJECT_VENIRE: &str = "venire";

pub const ROSSI_TARGET_SCHEMA_VERSION: u32 = 5;
pub const ROSSI_TARGET_DATA_VERSION: u32 = 2;

/// Room 3.0.3 requires `PRAGMA user_version = 14` to remain untouched (ADR-0018).
pub const PTILO_TARGET_SCHEMA_VERSION: u32 = 14;
pub const PTILO_TARGET_DATA_VERSION: u32 = 2;

pub const VENIRE_TARGET_SCHEMA_VERSION: u32 = 1;
pub const VENIRE_TARGET_DATA_VERSION: u32 = 1;

pub const IOS_APP_GROUP_ID: &str = "group.com.hibernalglow.freya";
pub const DEFAULT_ANDROID_EXTERNAL_ROOT: &str = "/storage/emulated/0";

#[derive(Debug, Error)]
pub enum FreyaError {
    #[error("Freya storage is under maintenance: {0}")]
    UnderMaintenance(String),

    #[error("Storage permission is required to access Freya root: {0}")]
    PermissionRequired(String),

    #[error("Platform Freya root unavailable: {0}")]
    PlatformRootUnavailable(String),

    #[error("Incompatible Freya data_layout_version {found} (supported <= {supported})")]
    IncompatibleLayoutVersion { found: u32, supported: u32 },

    #[error("Divergent legacy sources detected; manual reconciliation required")]
    DivergentLegacySources(Vec<String>),

    #[error("Invalid Freya manifest: {0}")]
    InvalidManifest(String),

    #[error("Database integrity verification failed: {0}")]
    DatabaseIntegrityFailed(String),

    #[error("Storage capability probe failed: {0}")]
    StorageProbeFailed(String),

    #[error("I/O error: {0}")]
    Io(#[from] io::Error),

    #[error("SQLite error: {0}")]
    Sqlite(#[from] rusqlite::Error),

    #[error("JSON error: {0}")]
    Json(#[from] serde_json::Error),
}

pub use manifest::{FreyaManifest, ProjectManifestEntry, load_manifest, save_manifest_atomic};
pub use migration::{
    FreyaProjectPrepareRequest, FreyaProjectPrepareResult, FreyaStatus, ensure_venire_project,
    inspect_rossi_project, prepare_ptilo_project, prepare_rossi_project,
};
pub use paths::{
    AndroidMediaStoreCollection, AndroidMediaStoreTarget, FreyaLayout, FreyaPlatform,
    breeze_support_root, ensure_root_skeleton, legacy_ptilo_app_roots, legacy_rossi_app_roots,
    legacy_v1_freya_root, resolve_android_mediastore_relative_path, resolve_default_downloads_root,
    resolve_host_root,
};
pub use probe::{
    SqliteJournalStrategy, StorageCapabilities, apply_sqlite_journal_pragmas,
    probe_storage_capabilities,
};
pub use sha256::{sha256_bytes, sha256_file};
