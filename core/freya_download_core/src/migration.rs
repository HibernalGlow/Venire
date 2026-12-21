use std::collections::{BTreeMap, BTreeSet};
use std::fs;
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};

use freya_core::FreyaLayout;
use serde::{Deserialize, Serialize};

use crate::fs_ops::{atomic_copy_file, atomic_write_bytes, is_published_file};
use crate::index::{list_all_work_indices, read_work_index};
use crate::roots::{
    DownloadRootKind, load_download_roots, normalize_relative_path, resolve_asset_disk_path,
};
use crate::DownloadStoreError;

#[derive(Debug, Clone)]
pub struct MigrationOptions {
    pub source_root_id: Option<String>,
    pub source_dir: Option<PathBuf>,
    pub target_root_id: String,
    pub delete_source_after_verify: bool,
    pub resume_from_checkpoint: bool,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MigrationPlanItem {
    pub item_key: String,
    pub source: String,
    pub work_id: String,
    pub asset_key: String,
    pub src_path: PathBuf,
    pub dst_path: PathBuf,
    pub relative_path: String,
    pub size_bytes: u64,
    pub conflict: bool,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MigrationPlan {
    pub source_dir: PathBuf,
    pub target_root_id: String,
    pub target_dir: PathBuf,
    pub file_count: usize,
    pub total_bytes: u64,
    pub skipped_missing_count: usize,
    pub conflict_count: usize,
    pub items: Vec<MigrationPlanItem>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MigrationCheckpoint {
    pub source_dir: PathBuf,
    pub target_root_id: String,
    pub target_dir: PathBuf,
    pub completed_keys: BTreeSet<String>,
    pub failed_items: BTreeMap<String, String>,
    pub finished: bool,
    pub updated_at_ms: i64,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MigrationExecutionReport {
    pub plan_file_count: usize,
    pub migrated_count: usize,
    pub resumed_skipped_count: usize,
    pub deleted_source_count: usize,
    pub failed_count: usize,
    pub bytes_copied: u64,
    pub failed_items: BTreeMap<String, String>,
    pub completed: bool,
}

fn now_unix_ms() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as i64)
        .unwrap_or(0)
}

fn resolve_endpoints(
    layout: &FreyaLayout,
    options: &MigrationOptions,
) -> Result<(PathBuf, String, PathBuf), DownloadStoreError> {
    let registry = load_download_roots(layout)?;
    let target = registry
        .find_root(&options.target_root_id)
        .ok_or_else(|| {
            DownloadStoreError::InvalidArgument(format!(
                "unknown target_root_id: {}",
                options.target_root_id
            ))
        })?;
    if target.kind != DownloadRootKind::FsPath {
        return Err(DownloadStoreError::InvalidArgument(
            "filesystem migration requires an fs_path target root".into(),
        ));
    }
    let target_dir = PathBuf::from(&target.location);

    let source_dir = if let Some(dir) = &options.source_dir {
        dir.clone()
    } else if let Some(src_id) = &options.source_root_id {
        let src = registry.find_root(src_id).ok_or_else(|| {
            DownloadStoreError::InvalidArgument(format!("unknown source_root_id: {src_id}"))
        })?;
        if src.kind != DownloadRootKind::FsPath {
            return Err(DownloadStoreError::InvalidArgument(
                "filesystem migration requires an fs_path source root".into(),
            ));
        }
        PathBuf::from(&src.location)
    } else {
        layout.shared_downloads_dir()
    };

    if source_dir == target_dir {
        return Err(DownloadStoreError::InvalidArgument(
            "source_dir and target_dir must be different".into(),
        ));
    }
    Ok((source_dir, target.root_id.clone(), target_dir))
}

/// Dry-run migration planner: inspects indexed downloads under `source_dir` without modifying disk.
pub fn plan_migration(
    layout: &FreyaLayout,
    options: &MigrationOptions,
) -> Result<MigrationPlan, DownloadStoreError> {
    let (source_dir, target_root_id, target_dir) = resolve_endpoints(layout, options)?;
    let registry = load_download_roots(layout)?;

    let mut items = Vec::new();
    let mut total_bytes: u64 = 0;
    let mut skipped_missing_count: usize = 0;
    let mut conflict_count: usize = 0;

    let indices = list_all_work_indices_raw(layout);
    for index in indices {
        for (asset_key, entry) in &index.assets {
            let Some(resolved) = resolve_asset_disk_path(entry, Some(&registry)) else {
                continue;
            };
            let rel_path = if let Ok(rel) = resolved.strip_prefix(&source_dir) {
                normalize_relative_path(rel)
            } else if options
                .source_root_id
                .as_deref()
                .is_some_and(|id| entry.root_id.as_deref() == Some(id))
            {
                entry.relative_path.clone()
            } else {
                None
            };
            let Some(relative_path) = rel_path else {
                continue;
            };

            if !is_published_file(&resolved) {
                skipped_missing_count += 1;
                continue;
            }
            let size_bytes = fs::metadata(&resolved).map(|m| m.len()).unwrap_or(0);
            let mut dst_path = target_dir.clone();
            for seg in relative_path.split('/').filter(|s| !s.is_empty()) {
                dst_path.push(seg);
            }
            let conflict = dst_path.exists()
                && fs::metadata(&dst_path).map(|m| m.len()).unwrap_or(u64::MAX) != size_bytes;
            if conflict {
                conflict_count += 1;
            }
            total_bytes = total_bytes.saturating_add(size_bytes);
            items.push(MigrationPlanItem {
                item_key: format!("{}:{}:{}", index.source, index.work_id, asset_key),
                source: index.source.clone(),
                work_id: index.work_id.clone(),
                asset_key: asset_key.clone(),
                src_path: resolved,
                dst_path,
                relative_path,
                size_bytes,
                conflict,
            });
        }
    }

    Ok(MigrationPlan {
        source_dir,
        target_root_id,
        target_dir,
        file_count: items.len(),
        total_bytes,
        skipped_missing_count,
        conflict_count,
        items,
    })
}

fn list_all_work_indices_raw(layout: &FreyaLayout) -> Vec<crate::SharedWorkDownloadIndex> {
    let root = layout.shared_metadata_dir().join("downloads");
    let Ok(sources) = fs::read_dir(&root) else {
        return Vec::new();
    };
    let mut out = Vec::new();
    for source_entry in sources.flatten() {
        let source_path = source_entry.path();
        if !source_path.is_dir() {
            continue;
        }
        let Ok(files) = fs::read_dir(&source_path) else {
            continue;
        };
        for file_entry in files.flatten() {
            let file_path = file_entry.path();
            if !file_path.is_file() {
                continue;
            }
            if !file_path
                .extension()
                .and_then(|s| s.to_str())
                .is_some_and(|e| e.eq_ignore_ascii_case("json"))
            {
                continue;
            }
            if let Ok(raw) = fs::read_to_string(&file_path)
                && let Ok(index) = serde_json::from_str::<crate::SharedWorkDownloadIndex>(&raw)
            {
                out.push(index);
            }
        }
    }
    out
}

pub fn load_migration_checkpoint(layout: &FreyaLayout) -> Option<MigrationCheckpoint> {
    let raw = fs::read_to_string(layout.shared_download_migration_state_path()).ok()?;
    serde_json::from_str(&raw).ok()
}

fn save_migration_checkpoint(
    layout: &FreyaLayout,
    cp: &MigrationCheckpoint,
) -> Result<(), DownloadStoreError> {
    let payload = serde_json::to_vec_pretty(cp)?;
    atomic_write_bytes(&layout.shared_download_migration_state_path(), &payload, false)?;
    Ok(())
}

/// Executes a resumable, verified migration:
/// 1. Atomic copy each asset to `target_dir` (skipping if identical size already exists).
/// 2. Verify destination byte length matches source byte length.
/// 3. Atomically rewrite the work index entry's `path`, `root_id`, and `relative_path`.
/// 4. Optionally delete the source file ONLY after both copy verification and index update succeed.
pub fn execute_migration(
    layout: &FreyaLayout,
    options: &MigrationOptions,
) -> Result<MigrationExecutionReport, DownloadStoreError> {
    let plan = plan_migration(layout, options)?;
    fs::create_dir_all(&plan.target_dir)?;

    let mut checkpoint = if options.resume_from_checkpoint {
        load_migration_checkpoint(layout)
            .filter(|cp| {
                !cp.finished
                    && cp.source_dir == plan.source_dir
                    && cp.target_root_id == plan.target_root_id
                    && cp.target_dir == plan.target_dir
            })
            .unwrap_or_else(|| MigrationCheckpoint {
                source_dir: plan.source_dir.clone(),
                target_root_id: plan.target_root_id.clone(),
                target_dir: plan.target_dir.clone(),
                completed_keys: BTreeSet::new(),
                failed_items: BTreeMap::new(),
                finished: false,
                updated_at_ms: now_unix_ms(),
            })
    } else {
        MigrationCheckpoint {
            source_dir: plan.source_dir.clone(),
            target_root_id: plan.target_root_id.clone(),
            target_dir: plan.target_dir.clone(),
            completed_keys: BTreeSet::new(),
            failed_items: BTreeMap::new(),
            finished: false,
            updated_at_ms: now_unix_ms(),
        }
    };

    let mut migrated_count: usize = 0;
    let mut resumed_skipped_count: usize = 0;
    let mut deleted_source_count: usize = 0;
    let mut bytes_copied: u64 = 0;

    for item in &plan.items {
        if checkpoint.completed_keys.contains(&item.item_key)
            && is_published_file(&item.dst_path)
            && fs::metadata(&item.dst_path).map(|m| m.len()).unwrap_or(0) == item.size_bytes
        {
            resumed_skipped_count += 1;
            continue;
        }

        let step_result: Result<(bool, bool), DownloadStoreError> = (|| {
            let already_same = is_published_file(&item.dst_path)
                && fs::metadata(&item.dst_path)?.len() == item.size_bytes;
            let copied_now = if already_same {
                false
            } else {
                atomic_copy_file(&item.src_path, &item.dst_path, false)?;
                true
            };

            let dst_len = fs::metadata(&item.dst_path)?.len();
            if dst_len != item.size_bytes {
                return Err(DownloadStoreError::Unavailable(format!(
                    "size mismatch after copy: expected {}, got {}",
                    item.size_bytes, dst_len
                )));
            }

            rewrite_index_entry(
                layout,
                &item.source,
                &item.work_id,
                &item.asset_key,
                &item.dst_path,
                &plan.target_root_id,
                &item.relative_path,
            )?;

            let mut deleted = false;
            if options.delete_source_after_verify && item.src_path.is_file() {
                fs::remove_file(&item.src_path)?;
                deleted = true;
            }
            Ok((copied_now, deleted))
        })();

        match step_result {
            Ok((copied_now, deleted)) => {
                migrated_count += 1;
                if copied_now {
                    bytes_copied = bytes_copied.saturating_add(item.size_bytes);
                }
                if deleted {
                    deleted_source_count += 1;
                }
                checkpoint.completed_keys.insert(item.item_key.clone());
                checkpoint.failed_items.remove(&item.item_key);
                checkpoint.updated_at_ms = now_unix_ms();
                save_migration_checkpoint(layout, &checkpoint)?;
            }
            Err(err) => {
                checkpoint
                    .failed_items
                    .insert(item.item_key.clone(), err.to_string());
                checkpoint.updated_at_ms = now_unix_ms();
                let _ = save_migration_checkpoint(layout, &checkpoint);
            }
        }
    }

    let failed_count = checkpoint.failed_items.len();
    checkpoint.finished = failed_count == 0;
    checkpoint.updated_at_ms = now_unix_ms();
    save_migration_checkpoint(layout, &checkpoint)?;

    // Also keep `list_all_work_indices` callable cleanly for verification.
    let _ = list_all_work_indices;

    Ok(MigrationExecutionReport {
        plan_file_count: plan.file_count,
        migrated_count,
        resumed_skipped_count,
        deleted_source_count,
        failed_count,
        bytes_copied,
        failed_items: checkpoint.failed_items,
        completed: checkpoint.finished,
    })
}

fn rewrite_index_entry(
    layout: &FreyaLayout,
    source: &str,
    work_id: &str,
    asset_key: &str,
    dst_path: &Path,
    target_root_id: &str,
    relative_path: &str,
) -> Result<(), DownloadStoreError> {
    let index_path = layout.shared_download_index_path(source, work_id);
    let Some(mut index) = read_work_index(layout, source, work_id) else {
        return Err(DownloadStoreError::Unavailable(format!(
            "work index missing for {source}/{work_id}"
        )));
    };
    let Some(entry) = index.assets.get_mut(asset_key) else {
        return Err(DownloadStoreError::Unavailable(format!(
            "asset key {asset_key} missing in {source}/{work_id}"
        )));
    };
    entry.path = dst_path.to_string_lossy().into_owned();
    entry.root_id = Some(target_root_id.to_string());
    entry.relative_path = Some(relative_path.to_string());
    entry.updated_at_ms = now_unix_ms();
    let payload = serde_json::to_vec(&index)?;
    atomic_write_bytes(&index_path, &payload, false)?;
    Ok(())
}
