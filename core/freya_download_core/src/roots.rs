use std::fs;
use std::path::{Component, Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};

use freya_core::FreyaLayout;
use serde::{Deserialize, Serialize};

use crate::fs_ops::atomic_write_bytes;
use crate::{DownloadStoreError, SharedAssetEntry};

pub const DOWNLOAD_ROOTS_REGISTRY_VERSION: u32 = 1;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum DownloadRootKind {
    FsPath,
    AndroidMediaStore,
    AndroidSafTree,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum DownloadDeliveryMode {
    /// Default: write directly into the user-visible `Freya/` root (zero duplication).
    #[default]
    DirectVisible,
    /// Write into `.freya/` private vault with optional one-way export/publish (never bidirectional).
    PrivateWithOneWayPublish,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DownloadRootEntry {
    pub root_id: String,
    pub label: String,
    pub kind: DownloadRootKind,
    pub location: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub tree_uri: Option<String>,
    #[serde(default)]
    pub is_active: bool,
    #[serde(default)]
    pub file_count: u64,
    #[serde(default = "default_true")]
    pub permission_ok: bool,
    #[serde(default)]
    pub last_seen_at_ms: i64,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DownloadRootsRegistry {
    #[serde(default = "default_registry_version")]
    pub version: u32,
    #[serde(default)]
    pub delivery_mode: DownloadDeliveryMode,
    #[serde(default)]
    pub android_unified_downloads: bool,
    #[serde(default)]
    pub roots: Vec<DownloadRootEntry>,
}

impl Default for DownloadRootsRegistry {
    fn default() -> Self {
        Self {
            version: DOWNLOAD_ROOTS_REGISTRY_VERSION,
            delivery_mode: DownloadDeliveryMode::DirectVisible,
            android_unified_downloads: false,
            roots: Vec::new(),
        }
    }
}

impl DownloadRootsRegistry {
    pub fn active_root(&self) -> Option<&DownloadRootEntry> {
        self.roots.iter().find(|r| r.is_active)
    }

    pub fn find_root(&self, root_id: &str) -> Option<&DownloadRootEntry> {
        self.roots.iter().find(|r| r.root_id == root_id)
    }

    pub fn find_root_mut(&mut self, root_id: &str) -> Option<&mut DownloadRootEntry> {
        self.roots.iter_mut().find(|r| r.root_id == root_id)
    }
}

#[derive(Debug, Clone)]
pub struct RegisterDownloadRootRequest {
    pub root_id: String,
    pub label: String,
    pub kind: DownloadRootKind,
    pub location: String,
    pub tree_uri: Option<String>,
    pub permission_ok: bool,
}

fn default_true() -> bool {
    true
}

fn default_registry_version() -> u32 {
    DOWNLOAD_ROOTS_REGISTRY_VERSION
}

fn now_unix_ms() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as i64)
        .unwrap_or(0)
}

fn lock_registry(path: &Path) -> Result<fs::File, DownloadStoreError> {
    let lock_path = path.with_extension("lock");
    if let Some(parent) = lock_path.parent() {
        fs::create_dir_all(parent)?;
    }
    let lock = fs::OpenOptions::new()
        .create(true)
        .truncate(false)
        .read(true)
        .write(true)
        .open(lock_path)?;
    lock.lock()?;
    Ok(lock)
}

pub fn load_download_roots(layout: &FreyaLayout) -> Result<DownloadRootsRegistry, DownloadStoreError> {
    let path = layout.shared_download_roots_path();
    if !path.is_file() {
        return Ok(DownloadRootsRegistry::default());
    }
    let raw = fs::read_to_string(path)?;
    let mut reg: DownloadRootsRegistry = serde_json::from_str(&raw)?;
    reg.version = DOWNLOAD_ROOTS_REGISTRY_VERSION;
    Ok(reg)
}

pub fn save_download_roots(
    layout: &FreyaLayout,
    registry: &DownloadRootsRegistry,
) -> Result<(), DownloadStoreError> {
    let path = layout.shared_download_roots_path();
    let _lock = lock_registry(&path)?;
    write_registry_unlocked(&path, registry)
}

fn write_registry_unlocked(
    path: &Path,
    registry: &DownloadRootsRegistry,
) -> Result<(), DownloadStoreError> {
    let payload = serde_json::to_vec_pretty(registry)?;
    atomic_write_bytes(path, &payload, false)?;
    Ok(())
}

pub fn register_download_root(
    layout: &FreyaLayout,
    req: RegisterDownloadRootRequest,
    set_active: bool,
) -> Result<DownloadRootsRegistry, DownloadStoreError> {
    let root_id = req.root_id.trim();
    let location = req.location.trim();
    if root_id.is_empty() || location.is_empty() {
        return Err(DownloadStoreError::InvalidArgument(
            "root_id and location must be non-empty".into(),
        ));
    }
    if req.kind == DownloadRootKind::AndroidSafTree {
        let uri = req.tree_uri.as_deref().map(str::trim).unwrap_or("");
        if !validate_saf_tree_uri(uri) {
            return Err(DownloadStoreError::InvalidArgument(
                "android_saf_tree requires a valid content:// tree_uri".into(),
            ));
        }
    }

    let path = layout.shared_download_roots_path();
    let _lock = lock_registry(&path)?;
    let mut reg = load_download_roots(layout)?;
    let now = now_unix_ms();

    if set_active {
        for r in &mut reg.roots {
            r.is_active = false;
        }
    }

    if let Some(existing) = reg.find_root_mut(root_id) {
        existing.label = req.label.trim().to_string();
        existing.kind = req.kind;
        existing.location = location.to_string();
        existing.tree_uri = req.tree_uri.map(|u| u.trim().to_string()).filter(|u| !u.is_empty());
        existing.permission_ok = req.permission_ok;
        existing.last_seen_at_ms = now;
        if set_active {
            existing.is_active = true;
        }
    } else {
        let should_activate = set_active || reg.roots.is_empty();
        reg.roots.push(DownloadRootEntry {
            root_id: root_id.to_string(),
            label: if req.label.trim().is_empty() {
                root_id.to_string()
            } else {
                req.label.trim().to_string()
            },
            kind: req.kind,
            location: location.to_string(),
            tree_uri: req.tree_uri.map(|u| u.trim().to_string()).filter(|u| !u.is_empty()),
            is_active: should_activate,
            file_count: 0,
            permission_ok: req.permission_ok,
            last_seen_at_ms: now,
        });
    }

    write_registry_unlocked(&path, &reg)?;
    Ok(reg)
}

pub fn set_active_download_root(
    layout: &FreyaLayout,
    root_id: &str,
) -> Result<DownloadRootsRegistry, DownloadStoreError> {
    let path = layout.shared_download_roots_path();
    let _lock = lock_registry(&path)?;
    let mut reg = load_download_roots(layout)?;
    if !reg.roots.iter().any(|r| r.root_id == root_id) {
        return Err(DownloadStoreError::InvalidArgument(format!(
            "unknown download root_id: {root_id}"
        )));
    }
    let now = now_unix_ms();
    for r in &mut reg.roots {
        if r.root_id == root_id {
            r.is_active = true;
            r.last_seen_at_ms = now;
        } else {
            r.is_active = false;
        }
    }
    write_registry_unlocked(&path, &reg)?;
    Ok(reg)
}

pub fn set_delivery_mode(
    layout: &FreyaLayout,
    mode: DownloadDeliveryMode,
) -> Result<DownloadRootsRegistry, DownloadStoreError> {
    let path = layout.shared_download_roots_path();
    let _lock = lock_registry(&path)?;
    let mut reg = load_download_roots(layout)?;
    reg.delivery_mode = mode;
    write_registry_unlocked(&path, &reg)?;
    Ok(reg)
}

pub fn set_android_unified_downloads(
    layout: &FreyaLayout,
    unified: bool,
) -> Result<DownloadRootsRegistry, DownloadStoreError> {
    let path = layout.shared_download_roots_path();
    let _lock = lock_registry(&path)?;
    let mut reg = load_download_roots(layout)?;
    reg.android_unified_downloads = unified;
    write_registry_unlocked(&path, &reg)?;
    Ok(reg)
}

pub fn update_root_health(
    layout: &FreyaLayout,
    root_id: &str,
    permission_ok: bool,
    file_count: Option<u64>,
) -> Result<DownloadRootsRegistry, DownloadStoreError> {
    let path = layout.shared_download_roots_path();
    let _lock = lock_registry(&path)?;
    let mut reg = load_download_roots(layout)?;
    let Some(entry) = reg.find_root_mut(root_id) else {
        return Err(DownloadStoreError::InvalidArgument(format!(
            "unknown download root_id: {root_id}"
        )));
    };
    entry.permission_ok = permission_ok;
    if let Some(count) = file_count {
        entry.file_count = count;
    }
    entry.last_seen_at_ms = now_unix_ms();
    write_registry_unlocked(&path, &reg)?;
    Ok(reg)
}

/// Normalizes a relative path into forward-slash POSIX segments while rejecting `..` traversal.
pub fn normalize_relative_path(rel: &Path) -> Option<String> {
    let mut parts = Vec::new();
    for comp in rel.components() {
        match comp {
            Component::Normal(os) => {
                let s = os.to_string_lossy();
                if !s.is_empty() {
                    parts.push(s.into_owned());
                }
            }
            Component::CurDir => {}
            Component::ParentDir | Component::RootDir | Component::Prefix(_) => return None,
        }
    }
    if parts.is_empty() {
        None
    } else {
        Some(parts.join("/"))
    }
}

/// Finds the most specific registered `FsPath` root containing `file_path` and returns
/// `(root_id, posix_relative_path)`.
pub fn match_root_for_path(
    registry: &DownloadRootsRegistry,
    file_path: &Path,
) -> Option<(String, String)> {
    let mut best: Option<(usize, String, String)> = None;
    for root in &registry.roots {
        if root.kind != DownloadRootKind::FsPath {
            continue;
        }
        let root_path = Path::new(&root.location);
        if let Ok(rel) = file_path.strip_prefix(root_path)
            && let Some(norm) = normalize_relative_path(rel)
        {
            let depth = root.location.len();
            if best.as_ref().map(|(d, _, _)| depth > *d).unwrap_or(true) {
                best = Some((depth, root.root_id.clone(), norm));
            }
        }
    }
    best.map(|(_, id, rel)| (id, rel))
}

/// Resolved cross-platform asset location covering local disk paths,
/// Android SAF tree documents, and Android MediaStore content URIs (Task 3.3).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum ResolvedAssetLocation {
    DiskPath {
        path: PathBuf,
    },
    SafDocument {
        root_id: String,
        tree_uri: String,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        relative_path: Option<String>,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        content_uri: Option<String>,
        permission_ok: bool,
    },
    MediaStoreUri {
        #[serde(default, skip_serializing_if = "Option::is_none")]
        root_id: Option<String>,
        content_uri: String,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        relative_path: Option<String>,
        permission_ok: bool,
    },
}

/// Validates that an Android SAF tree URI uses the `content://` scheme with an authority and path.
pub fn validate_saf_tree_uri(uri: &str) -> bool {
    let trimmed = uri.trim();
    let Some(rest) = trimmed.strip_prefix("content://") else {
        return false;
    };
    let Some((authority, path)) = rest.split_once('/') else {
        return false;
    };
    !authority.is_empty() && !path.is_empty()
}

fn decode_percent_slashes(encoded: &str) -> String {
    encoded
        .replace("%2F", "/")
        .replace("%2f", "/")
        .replace("%20", " ")
}

fn extract_saf_tree_prefix(tree_uri: &str) -> Option<(&str, &str)> {
    let rest = tree_uri.trim().strip_prefix("content://")?;
    let (authority, path) = rest.split_once('/')?;
    let tree_doc = path.strip_prefix("tree/")?;
    let tree_id = tree_doc.split_once('/').map(|(id, _)| id).unwrap_or(tree_doc);
    if authority.is_empty() || tree_id.is_empty() {
        return None;
    }
    Some((authority, tree_id))
}

/// Matches an Android SAF `content://` tree or document URI against registered `AndroidSafTree`
/// roots, returning `(root_id, optional_posix_relative_path)` for the most specific matching root.
pub fn match_root_for_uri(
    registry: &DownloadRootsRegistry,
    uri: &str,
) -> Option<(String, Option<String>)> {
    let trimmed = uri.trim();
    let rest = trimmed.strip_prefix("content://")?;
    let (uri_authority, uri_path) = rest.split_once('/')?;

    let mut best: Option<(usize, String, Option<String>)> = None;
    for root in &registry.roots {
        if root.kind != DownloadRootKind::AndroidSafTree {
            continue;
        }
        let Some(tree_uri) = root.tree_uri.as_deref() else {
            continue;
        };
        let tree_trimmed = tree_uri.trim();
        if trimmed == tree_trimmed {
            let depth = tree_trimmed.len();
            if best.as_ref().map(|(d, _, _)| depth > *d).unwrap_or(true) {
                best = Some((depth, root.root_id.clone(), None));
            }
            continue;
        }
        let Some((root_auth, root_tree_id)) = extract_saf_tree_prefix(tree_trimmed) else {
            continue;
        };
        if root_auth != uri_authority {
            continue;
        }
        // Standard SAF child document URI:
        // content://<authority>/tree/<tree_id>/document/<tree_id>%2Fsub%2Ffile.png
        let doc_segment = uri_path
            .strip_prefix("tree/")
            .and_then(|s| s.split_once("/document/"))
            .map(|(_, doc)| doc)
            .or_else(|| uri_path.strip_prefix("document/"));
        let Some(doc_id) = doc_segment else {
            continue;
        };
        if doc_id == root_tree_id {
            let depth = root_tree_id.len();
            if best.as_ref().map(|(d, _, _)| depth > *d).unwrap_or(true) {
                best = Some((depth, root.root_id.clone(), None));
            }
            continue;
        }
        let suffix = doc_id
            .strip_prefix(root_tree_id)
            .and_then(|s| s.strip_prefix("%2F").or_else(|| s.strip_prefix("%2f")).or_else(|| s.strip_prefix('/')));
        if let Some(raw_rel) = suffix {
            let decoded = decode_percent_slashes(raw_rel);
            if let Some(norm) = normalize_relative_path(Path::new(&decoded)) {
                let depth = root_tree_id.len();
                if best.as_ref().map(|(d, _, _)| depth > *d).unwrap_or(true) {
                    best = Some((depth, root.root_id.clone(), Some(norm)));
                }
            }
        }
    }
    best.map(|(_, id, rel)| (id, rel))
}

/// Resolves the concrete on-disk path for a `SharedAssetEntry`:
/// 1. If `root_id` + `relative_path` match an online `FsPath` root in `registry`, joins them.
/// 2. Otherwise falls back to legacy `entry.path` when non-empty.
pub fn resolve_asset_disk_path(
    entry: &SharedAssetEntry,
    registry: Option<&DownloadRootsRegistry>,
) -> Option<PathBuf> {
    if let (Some(reg), Some(root_id), Some(rel)) = (
        registry,
        entry.root_id.as_deref(),
        entry.relative_path.as_deref(),
    ) && let Some(root) = reg.find_root(root_id)
        && root.kind == DownloadRootKind::FsPath
        && root.permission_ok
    {
        let mut out = PathBuf::from(&root.location);
        for seg in rel.split('/').filter(|s| !s.is_empty() && *s != ".") {
            if seg == ".." {
                return None;
            }
            out.push(seg);
        }
        return Some(out);
    }
    let trimmed = entry.path.trim();
    if trimmed.is_empty() {
        None
    } else {
        Some(PathBuf::from(trimmed))
    }
}

/// Resolves a `SharedAssetEntry` into a platform-aware location supporting
/// `FsPath`, `AndroidSafTree`, and `AndroidMediaStore` roots without silently
/// dropping SAF roots or masking revoked permissions.
pub fn resolve_asset_location(
    entry: &SharedAssetEntry,
    registry: Option<&DownloadRootsRegistry>,
) -> Option<ResolvedAssetLocation> {
    if let (Some(reg), Some(root_id)) = (registry, entry.root_id.as_deref())
        && let Some(root) = reg.find_root(root_id)
    {
        match root.kind {
            DownloadRootKind::FsPath => {
                if let Some(rel) = entry.relative_path.as_deref()
                    && root.permission_ok
                {
                    let mut out = PathBuf::from(&root.location);
                    for seg in rel.split('/').filter(|s| !s.is_empty() && *s != ".") {
                        if seg == ".." {
                            return None;
                        }
                        out.push(seg);
                    }
                    return Some(ResolvedAssetLocation::DiskPath { path: out });
                }
            }
            DownloadRootKind::AndroidSafTree => {
                let tree_uri = root.tree_uri.as_deref()?.trim();
                if !validate_saf_tree_uri(tree_uri) {
                    return None;
                }
                let normalized_rel = match entry.relative_path.as_deref() {
                    Some(raw) if !raw.trim().is_empty() => {
                        Some(normalize_relative_path(Path::new(raw))?)
                    }
                    _ => None,
                };
                let content_uri = entry
                    .content_uri
                    .as_deref()
                    .map(str::trim)
                    .filter(|u| !u.is_empty())
                    .map(ToOwned::to_owned);
                return Some(ResolvedAssetLocation::SafDocument {
                    root_id: root.root_id.clone(),
                    tree_uri: tree_uri.to_owned(),
                    relative_path: normalized_rel,
                    content_uri,
                    permission_ok: root.permission_ok,
                });
            }
            DownloadRootKind::AndroidMediaStore => {
                if let Some(uri) = entry
                    .content_uri
                    .as_deref()
                    .map(str::trim)
                    .filter(|u| u.starts_with("content://"))
                {
                    let normalized_rel = entry
                        .relative_path
                        .as_deref()
                        .and_then(|r| normalize_relative_path(Path::new(r)));
                    return Some(ResolvedAssetLocation::MediaStoreUri {
                        root_id: Some(root.root_id.clone()),
                        content_uri: uri.to_owned(),
                        relative_path: normalized_rel,
                        permission_ok: root.permission_ok,
                    });
                }
            }
        }
    }

    if let Some(uri) = entry
        .content_uri
        .as_deref()
        .map(str::trim)
        .filter(|u| u.starts_with("content://"))
    {
        return Some(ResolvedAssetLocation::MediaStoreUri {
            root_id: entry.root_id.clone(),
            content_uri: uri.to_owned(),
            relative_path: entry.relative_path.clone(),
            permission_ok: true,
        });
    }

    let trimmed = entry.path.trim();
    if trimmed.is_empty() {
        None
    } else {
        Some(ResolvedAssetLocation::DiskPath {
            path: PathBuf::from(trimmed),
        })
    }
}
