use std::collections::BTreeMap;
use std::fs;
use std::path::{Path, PathBuf};

use freya_core::FreyaLayout;
use serde::{Deserialize, Serialize};

use crate::fs_ops::atomic_write_bytes;
use crate::roots::{DownloadRootKind, DownloadRootsRegistry};
use crate::DownloadStoreError;

pub const NOMEDIA_POLICY_VERSION: u32 = 1;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum NomediaDirectoryRole {
    AppData,
    Fonts,
    Models,
    Dictionaries,
    Cache,
    Downloads,
    Custom,
}

impl NomediaDirectoryRole {
    fn from_protected_tag(tag: &str) -> Self {
        match tag {
            "app_data" => Self::AppData,
            "fonts" => Self::Fonts,
            "models" => Self::Models,
            "dictionaries" => Self::Dictionaries,
            "cache" => Self::Cache,
            _ => Self::AppData,
        }
    }

    pub fn is_internal_protected(self) -> bool {
        matches!(
            self,
            Self::AppData | Self::Fonts | Self::Models | Self::Dictionaries | Self::Cache
        )
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NomediaEntry {
    pub path: PathBuf,
    pub role: NomediaDirectoryRole,
    pub locked: bool,
    pub has_nomedia: bool,
    pub desired_hidden: bool,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NomediaPolicy {
    #[serde(default = "default_policy_version")]
    pub version: u32,
    #[serde(default)]
    pub overrides: BTreeMap<String, bool>,
}

impl Default for NomediaPolicy {
    fn default() -> Self {
        Self {
            version: NOMEDIA_POLICY_VERSION,
            overrides: BTreeMap::new(),
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NomediaMutationResult {
    pub path: PathBuf,
    pub role: NomediaDirectoryRole,
    pub hidden: bool,
    pub changed: bool,
    /// Signals the Android native bridge to invoke `MediaScannerConnection` so the gallery updates.
    pub needs_media_rescan: bool,
}

fn default_policy_version() -> u32 {
    NOMEDIA_POLICY_VERSION
}

pub fn load_nomedia_policy(layout: &FreyaLayout) -> NomediaPolicy {
    let path = layout.nomedia_policy_path();
    let Ok(raw) = fs::read_to_string(path) else {
        return NomediaPolicy::default();
    };
    serde_json::from_str(&raw).unwrap_or_default()
}

fn save_nomedia_policy(
    layout: &FreyaLayout,
    policy: &NomediaPolicy,
) -> Result<(), DownloadStoreError> {
    let payload = serde_json::to_vec_pretty(policy)?;
    atomic_write_bytes(&layout.nomedia_policy_path(), &payload, false)?;
    Ok(())
}

/// Inspects all Freya internal protected directories and all registered `FsPath` download roots,
/// reporting their `.nomedia` lock status, on-disk presence, and desired visibility.
pub fn inspect_nomedia_entries(
    layout: &FreyaLayout,
    registry: &DownloadRootsRegistry,
) -> Vec<NomediaEntry> {
    let policy = load_nomedia_policy(layout);
    let mut entries = Vec::new();

    for (tag, dir) in layout.protected_nomedia_dirs() {
        let role = NomediaDirectoryRole::from_protected_tag(tag);
        let has_nomedia = dir.join(".nomedia").is_file();
        entries.push(NomediaEntry {
            path: dir,
            role,
            locked: true,
            has_nomedia,
            desired_hidden: true,
        });
    }

    for root in &registry.roots {
        if root.kind != DownloadRootKind::FsPath {
            continue;
        }
        let dir = PathBuf::from(&root.location);
        if entries.iter().any(|e| e.path == dir) {
            continue;
        }
        let key = dir.to_string_lossy().into_owned();
        let desired_hidden = policy.overrides.get(&key).copied().unwrap_or(false);
        let has_nomedia = dir.join(".nomedia").is_file();
        entries.push(NomediaEntry {
            path: dir,
            role: NomediaDirectoryRole::Downloads,
            locked: false,
            has_nomedia,
            desired_hidden,
        });
    }

    entries
}

/// Ensures `.nomedia` exists in every existing Freya internal protected directory.
pub fn ensure_protected_nomedia(layout: &FreyaLayout) -> Result<Vec<PathBuf>, DownloadStoreError> {
    let mut created = Vec::new();
    for (_, dir) in layout.protected_nomedia_dirs() {
        if !dir.is_dir() {
            continue;
        }
        let marker = dir.join(".nomedia");
        if !marker.is_file() {
            fs::write(&marker, b"")?;
            created.push(marker);
        }
    }
    Ok(created)
}

/// Toggles `.nomedia` visibility for a directory.
/// Refuses to un-hide locked Freya internal directories unless `force == true`.
/// Returns `needs_media_rescan = true` whenever the on-disk `.nomedia` state changed.
pub fn set_directory_nomedia(
    layout: &FreyaLayout,
    registry: &DownloadRootsRegistry,
    dir_path: &Path,
    hidden: bool,
    force: bool,
) -> Result<NomediaMutationResult, DownloadStoreError> {
    let existing = inspect_nomedia_entries(layout, registry);
    let matched = existing.iter().find(|e| e.path == dir_path);
    let role = matched
        .map(|e| e.role)
        .unwrap_or(NomediaDirectoryRole::Custom);
    let locked = matched.map(|e| e.locked).unwrap_or(false);

    if locked && !hidden && !force {
        return Err(DownloadStoreError::InvalidArgument(format!(
            "refusing to remove .nomedia from protected Freya internal directory: {}",
            dir_path.display()
        )));
    }

    fs::create_dir_all(dir_path)?;
    let marker = dir_path.join(".nomedia");
    let was_hidden = marker.is_file();

    let changed = if hidden {
        if !was_hidden {
            fs::write(&marker, b"")?;
            true
        } else {
            false
        }
    } else if was_hidden {
        fs::remove_file(&marker)?;
        true
    } else {
        false
    };

    if !role.is_internal_protected() {
        let mut policy = load_nomedia_policy(layout);
        policy
            .overrides
            .insert(dir_path.to_string_lossy().into_owned(), hidden);
        save_nomedia_policy(layout, &policy)?;
    }

    Ok(NomediaMutationResult {
        path: dir_path.to_path_buf(),
        role,
        hidden,
        changed,
        needs_media_rescan: changed,
    })
}
