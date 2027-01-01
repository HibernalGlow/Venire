use serde::{Deserialize, Serialize};
use std::collections::{HashMap, HashSet};

use crate::model::WorkspaceBubbleItem;

pub const DEFAULT_WORKSPACE_BASE_BYTES: i64 = 2 * 1024 * 1024;
pub const DEFAULT_MAX_RETAINED_CACHE_BYTES: i64 = 64 * 1024 * 1024;
pub const DEFAULT_HIGH_MEMORY_RATIO: f64 = 0.80;
pub const DEFAULT_HIGH_MEMORY_LIVE_COUNT: usize = 3;
pub const DEFAULT_CRITICAL_MEMORY_RATIO: f64 = 0.90;
pub const DEFAULT_CRITICAL_MEMORY_LIVE_COUNT: usize = 1;
pub const LRU_ACTIVE_LIMIT: usize = 6;

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WorkspaceMemorySnapshot {
    pub used_bytes: i64,
    pub max_bytes: i64,
}

impl WorkspaceMemorySnapshot {
    pub fn usage_ratio(&self) -> f64 {
        if self.max_bytes > 0 {
            (self.used_bytes as f64 / self.max_bytes as f64).clamp(0.0, 1.0)
        } else {
            0.0
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WorkspaceResourceUsage {
    pub estimated_bytes: i64,
    pub item_count: i64,
    pub is_loading: bool,
}

impl Default for WorkspaceResourceUsage {
    fn default() -> Self {
        Self {
            estimated_bytes: DEFAULT_WORKSPACE_BASE_BYTES,
            item_count: 0,
            is_loading: false,
        }
    }
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WorkspaceRetentionConfig {
    #[serde(default = "default_max_live")]
    pub max_live_workspaces: usize,
    #[serde(default = "default_max_cache_bytes")]
    pub max_retained_cache_bytes: i64,
    #[serde(default = "default_high_ratio")]
    pub high_memory_usage_ratio: f64,
    #[serde(default = "default_high_live")]
    pub high_memory_target_live_count: usize,
    #[serde(default = "default_critical_ratio")]
    pub critical_memory_usage_ratio: f64,
    #[serde(default = "default_critical_live")]
    pub critical_memory_target_live_count: usize,
}

fn default_max_live() -> usize {
    LRU_ACTIVE_LIMIT
}
fn default_max_cache_bytes() -> i64 {
    DEFAULT_MAX_RETAINED_CACHE_BYTES
}
fn default_high_ratio() -> f64 {
    DEFAULT_HIGH_MEMORY_RATIO
}
fn default_high_live() -> usize {
    DEFAULT_HIGH_MEMORY_LIVE_COUNT
}
fn default_critical_ratio() -> f64 {
    DEFAULT_CRITICAL_MEMORY_RATIO
}
fn default_critical_live() -> usize {
    DEFAULT_CRITICAL_MEMORY_LIVE_COUNT
}

impl Default for WorkspaceRetentionConfig {
    fn default() -> Self {
        Self {
            max_live_workspaces: LRU_ACTIVE_LIMIT,
            max_retained_cache_bytes: DEFAULT_MAX_RETAINED_CACHE_BYTES,
            high_memory_usage_ratio: DEFAULT_HIGH_MEMORY_RATIO,
            high_memory_target_live_count: DEFAULT_HIGH_MEMORY_LIVE_COUNT,
            critical_memory_usage_ratio: DEFAULT_CRITICAL_MEMORY_RATIO,
            critical_memory_target_live_count: DEFAULT_CRITICAL_MEMORY_LIVE_COUNT,
        }
    }
}

pub fn estimate_artist_workspace_bytes(
    works_count: i64,
    bookmarks_count: i64,
    artwork_tabs_count: i64,
) -> i64 {
    let safe_works = works_count.max(0);
    let safe_bookmarks = bookmarks_count.max(0);
    let safe_tabs = artwork_tabs_count.max(0);
    DEFAULT_WORKSPACE_BASE_BYTES
        + (safe_works + safe_bookmarks) * 48 * 1024
        + safe_tabs * 512 * 1024
}

pub fn estimate_novel_workspace_bytes(text_chars: i64, image_count: i64) -> i64 {
    let safe_chars = text_chars.max(0);
    let safe_images = image_count.max(0);
    DEFAULT_WORKSPACE_BASE_BYTES + safe_chars * 6 + safe_images * 256 * 1024
}

pub fn estimate_special_panel_bytes(item_count: i64, has_detail_open: bool) -> i64 {
    let safe_items = item_count.max(0);
    let detail_bytes = if has_detail_open { 512 * 1024 } else { 0 };
    (DEFAULT_WORKSPACE_BASE_BYTES + safe_items * 48 * 1024 + detail_bytes).min(16 * 1024 * 1024)
}

/// 1:1 移植 Ptilo CMP `WorkspaceRetentionPolicy.kt` 的 `computeDormantWorkspaceIds`：
/// 1. 仅在超出实时存活上限、估算缓存预算超限或堆内存压力较高时触发回收；
/// 2. 当前受保护工作区永不被回收；
/// 3. 非危急内存压力下优先回收空闲（未在后台加载）且非特殊排行/搜索面板的最久未用工作区；
/// 4. 已休眠工作区保持休眠，直到显式切回唤醒。
pub fn compute_dormant_workspace_ids(
    workspaces: &[WorkspaceBubbleItem],
    protected_workspace_id: Option<&str>,
    usage_by_id: &HashMap<String, WorkspaceResourceUsage>,
    memory_snapshot: Option<WorkspaceMemorySnapshot>,
    config: &WorkspaceRetentionConfig,
) -> HashSet<String> {
    if workspaces.is_empty() {
        return HashSet::new();
    }

    let mut dormant_ids: HashSet<String> = workspaces
        .iter()
        .filter(|ws| ws.dormant)
        .map(|ws| ws.workspace_id.clone())
        .collect();

    let mut live: Vec<&WorkspaceBubbleItem> = workspaces.iter().filter(|ws| !ws.dormant).collect();
    if live.len() <= 1 {
        return dormant_ids;
    }

    let ratio = memory_snapshot.map(|s| s.usage_ratio()).unwrap_or(0.0);
    let is_critical_memory =
        memory_snapshot.is_some() && ratio >= config.critical_memory_usage_ratio;
    let is_high_memory = memory_snapshot.is_some() && ratio >= config.high_memory_usage_ratio;
    let target_live_count = if is_critical_memory {
        config.critical_memory_target_live_count
    } else if is_high_memory {
        config.high_memory_target_live_count
    } else {
        config.max_live_workspaces
    }
    .max(1);

    let ws_bytes = |ws: &WorkspaceBubbleItem| -> i64 {
        usage_by_id
            .get(&ws.workspace_id)
            .map(|u| u.estimated_bytes)
            .unwrap_or(DEFAULT_WORKSPACE_BASE_BYTES)
    };

    let mut total_bytes: i64 = live.iter().map(|ws| ws_bytes(ws)).sum();
    let needs_count_trim = live.len() > target_live_count;
    let needs_budget_trim = total_bytes > config.max_retained_cache_bytes;
    if !needs_count_trim && !needs_budget_trim {
        return dormant_ids;
    }

    let mut candidates: Vec<&WorkspaceBubbleItem> = live
        .iter()
        .copied()
        .filter(|ws| Some(ws.workspace_id.as_str()) != protected_workspace_id)
        .collect();

    candidates.sort_by(|a, b| {
        if !is_critical_memory {
            let a_loading = usage_by_id
                .get(&a.workspace_id)
                .map(|u| u.is_loading)
                .unwrap_or(false)
                || a.background_loading;
            let b_loading = usage_by_id
                .get(&b.workspace_id)
                .map(|u| u.is_loading)
                .unwrap_or(false)
                || b.background_loading;
            if a_loading != b_loading {
                return a_loading.cmp(&b_loading);
            }
            let a_special = matches!(a.kind, crate::model::WorkspaceBubbleKind::SpecialPanel);
            let b_special = matches!(b.kind, crate::model::WorkspaceBubbleKind::SpecialPanel);
            if a_special != b_special {
                return a_special.cmp(&b_special);
            }
        }
        a.last_used_at.cmp(&b.last_used_at)
    });

    for candidate in candidates {
        let over_count = live.len() > target_live_count;
        let over_budget = total_bytes > config.max_retained_cache_bytes && live.len() > 1;
        if !over_count && !over_budget {
            break;
        }
        if let Some(pos) = live
            .iter()
            .position(|ws| ws.workspace_id == candidate.workspace_id)
        {
            live.remove(pos);
            total_bytes -= ws_bytes(candidate);
            dormant_ids.insert(candidate.workspace_id.clone());
        }
    }

    dormant_ids
}
