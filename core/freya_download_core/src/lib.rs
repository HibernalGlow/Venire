mod fs_ops;
mod index;
#[cfg(test)]
mod index_tests;
mod migration;
mod nomedia;
mod roots;
#[cfg(test)]
mod visible_downloads_tests;

use serde::{Deserialize, Serialize};
use thiserror::Error;

pub use fs_ops::{
    active_freya_layout, asset_map_key, atomic_copy_file, atomic_write_bytes, extract_extension,
    is_published_file, normalize_format, shared_fallback_asset_path,
};
pub use index::{
    RegisterAssetRequest, SharedWorkMetadata, SharedWorkTag, export_caption_sidecar, find_asset,
    format_caption_txt, inject_jpeg_xmp_keywords, list_all_work_indices, list_work_assets,
    read_work_index, read_work_metadata, register_asset, save_work_metadata,
};
pub use migration::{
    MigrationCheckpoint, MigrationExecutionReport, MigrationOptions, MigrationPlan,
    MigrationPlanItem, execute_migration, load_migration_checkpoint, plan_migration,
};
pub use nomedia::{
    NOMEDIA_POLICY_VERSION, NomediaDirectoryRole, NomediaEntry, NomediaMutationResult,
    NomediaPolicy, ensure_protected_nomedia, inspect_nomedia_entries, load_nomedia_policy,
    set_directory_nomedia,
};
pub use roots::{
    DOWNLOAD_ROOTS_REGISTRY_VERSION, DownloadDeliveryMode, DownloadRootEntry, DownloadRootKind,
    DownloadRootsRegistry, RegisterDownloadRootRequest, ResolvedAssetLocation, load_download_roots,
    match_root_for_path, match_root_for_uri, normalize_relative_path, register_download_root,
    resolve_asset_disk_path, resolve_asset_location, save_download_roots, set_active_download_root,
    set_android_unified_downloads, set_delivery_mode, update_root_health, validate_saf_tree_uri,
};

pub const SHARED_DOWNLOAD_INDEX_VERSION: u32 = 1;

#[derive(Debug, Error)]
pub enum DownloadStoreError {
    #[error("shared download storage is unavailable: {0}")]
    Unavailable(String),
    #[error("invalid shared download argument: {0}")]
    InvalidArgument(String),
    #[error("I/O error: {0}")]
    Io(#[from] std::io::Error),
    #[error("serialization error: {0}")]
    Serde(#[from] serde_json::Error),
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum SharedMediaKind {
    Image,
    Animation,
    Video,
    Archive,
    Document,
    Audio,
}

impl SharedMediaKind {
    pub fn from_extension(ext: &str) -> Self {
        match ext
            .trim()
            .trim_start_matches('.')
            .to_ascii_lowercase()
            .as_str()
        {
            "gif" | "apng" => Self::Animation,
            "mp4" | "webm" | "mov" | "mkv" | "m4v" | "avi" => Self::Video,
            "zip" | "cbz" | "cbr" | "7z" | "rar" | "tar" => Self::Archive,
            "txt" | "epub" | "pdf" | "md" | "html" => Self::Document,
            "mp3" | "wav" | "flac" | "ogg" | "m4a" | "aac" => Self::Audio,
            _ => Self::Image,
        }
    }

    pub fn parse_label(raw: &str, fallback_ext: &str) -> Self {
        match raw.trim().to_ascii_lowercase().as_str() {
            "image" | "illust" | "photo" => Self::Image,
            "animation" | "ugoira" | "gif" | "animated" => Self::Animation,
            "video" | "movie" | "mp4" | "webm" => Self::Video,
            "archive" | "zip" => Self::Archive,
            "document" | "novel" | "text" => Self::Document,
            "audio" => Self::Audio,
            _ => Self::from_extension(fallback_ext),
        }
    }

    pub fn as_str(self) -> &'static str {
        match self {
            Self::Image => "image",
            Self::Animation => "animation",
            Self::Video => "video",
            Self::Archive => "archive",
            Self::Document => "document",
            Self::Audio => "audio",
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SharedAssetEntry {
    pub slot: String,
    pub variant: String,
    pub kind: SharedMediaKind,
    pub format: String,
    pub path: String,
    pub size_bytes: u64,
    pub updated_at_ms: i64,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub source_url: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub root_id: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub relative_path: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub content_uri: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SharedWorkDownloadIndex {
    pub version: u32,
    pub source: String,
    pub work_id: String,
    #[serde(default)]
    pub assets: std::collections::BTreeMap<String, SharedAssetEntry>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub metadata: Option<SharedWorkMetadata>,
}
