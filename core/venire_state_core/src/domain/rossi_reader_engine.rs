//! Framework-agnostic Crux domain for Rossi Reader Engine (`NSH-83`).
//!
//! Zero UI / NSH / GPUI / FRB / UniFFI dependencies.
//! Consolidates Rosier (`viewer/pages.rs`, `viewer/column.rs`, `turn.rs`, `turns.rs`)
//! and latest OpenSpec (`reader-page-continuity/spec.md`) logic into a single
//! deterministic Crux slice (`Event -> Model -> Effect -> ViewModel`) with
//! monotonic `revision: u64` and `session_epoch: u64` fencing:
//! - Page-turn & single/double/RTL spread decisions (primary-texture ownership)
//! - Jump history stack (`back_stack` / `forward_stack`, max depth 20, RTL marks)
//! - Directional & interleaved prefetch window + concurrency batching + stale epoch check
//! - Neighbor prefetch readiness fencing (book/page/width/epoch invalidation + zero-redecode reuse)
//! - Virtualized column viewport planner (`partition_point` binary search)
//! - Reading progress continuity (periodic save idempotency, exit flush, webtoon relayout suppression)
//! - Local read temporary copy lifecycle (`default: true`, epoch-fenced cancel/cleanup)

use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, HashSet};

use crate::revision::StateError;

// ── Canonical Constants ─────────────────────────────────────────────────────

pub const ROSSI_PREFETCH_FORWARD_WINDOW: usize = 8;
pub const ROSSI_PREFETCH_BACKWARD_WINDOW: usize = 4;
pub const ROSSI_PREFETCH_MAX_ONLINE_CONCURRENCY: usize = 3;
pub const ROSSI_DEFAULT_ESTIMATED_PAGE_HEIGHT: f64 = 720.0;
pub const ROSSI_DEFAULT_PAGE_GAP: f64 = 8.0;
pub const ROSSI_DEFAULT_VIEWPORT_HEIGHT: f64 = 800.0;
pub const ROSSI_SLIDER_DISCRETE_TICK_MAX: usize = 36;
pub const ROSSI_JUMP_HISTORY_MAX_DEPTH: usize = 20;

// ── Pure Page-Turn & Spread Decision (Rosier `viewer/pages.rs`) ─────────────

/// Clamps a signed page index into `[0, total_pages - 1]`; returns `0` when `total_pages <= 0`.
pub fn clamp_page_index(index: isize, total_pages: isize) -> usize {
    if total_pages <= 0 {
        return 0;
    }
    let max_index = (total_pages - 1).max(0) as usize;
    if index <= 0 {
        0
    } else {
        (index as usize).min(max_index)
    }
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SpreadDecision {
    /// Visual left-to-right page order (reversed when `rtl == true`).
    pub visible_indices: Vec<usize>,
    /// Logical primary page that owns the shared GPU texture (`reader-page-continuity`).
    pub primary_texture_page: Option<usize>,
    /// Secondary companion page in double-page spread (displays alongside primary without driving texture).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub secondary_page: Option<usize>,
}

/// Resolves visible spread indices for single/double-page reading with optional
/// `cover_alone` offset and RTL visual ordering (Rosier `viewer/pages.rs`).
pub fn resolve_visible_spread(
    current_index: isize,
    total_pages: isize,
    double_page: bool,
    cover_alone: bool,
    rtl: bool,
) -> SpreadDecision {
    if total_pages <= 0 {
        return SpreadDecision {
            visible_indices: Vec::new(),
            primary_texture_page: None,
            secondary_page: None,
        };
    }
    let total = total_pages as usize;
    let current = clamp_page_index(current_index, total_pages);
    if !double_page || total == 1 || (cover_alone && current == 0) {
        return SpreadDecision {
            visible_indices: vec![current],
            primary_texture_page: Some(current),
            secondary_page: None,
        };
    }
    let pair_start = if cover_alone {
        if current % 2 == 1 { current } else { current - 1 }
    } else if current % 2 == 0 {
        current
    } else {
        current - 1
    };
    let mut indices = if pair_start + 1 < total {
        vec![pair_start, pair_start + 1]
    } else {
        vec![pair_start]
    };
    let secondary = indices.iter().copied().find(|&p| p != current);
    if rtl {
        indices.reverse();
    }
    SpreadDecision {
        visible_indices: indices,
        primary_texture_page: Some(current),
        secondary_page: secondary,
    }
}

/// Computes the next clamped page index for a page turn (`delta` in pages/spreads).
pub fn step_page_turn(
    current_index: usize,
    total_pages: usize,
    double_page: bool,
    cover_alone: bool,
    delta: i32,
) -> usize {
    if total_pages <= 1 || delta == 0 {
        return current_index.min(total_pages.saturating_sub(1));
    }
    let current = current_index.min(total_pages - 1);
    if !double_page {
        let target = current as isize + delta as isize;
        return clamp_page_index(target, total_pages as isize);
    }
    // In double-page mode, step by spread slots respecting cover_alone.
    let spread = resolve_visible_spread(current as isize, total_pages as isize, true, cover_alone, false);
    let min_in_spread = spread.visible_indices.iter().copied().min().unwrap_or(current);
    let max_in_spread = spread.visible_indices.iter().copied().max().unwrap_or(current);
    if delta > 0 {
        let step_base = max_in_spread + 1;
        let extra = ((delta - 1) as usize).saturating_mul(2);
        clamp_page_index((step_base + extra) as isize, total_pages as isize)
    } else {
        let back_steps = (-delta) as usize;
        if min_in_spread == 0 {
            return 0;
        }
        let target = min_in_spread.saturating_sub(1 + (back_steps - 1).saturating_mul(2));
        let landed = resolve_visible_spread(target as isize, total_pages as isize, true, cover_alone, false);
        landed.visible_indices.iter().copied().min().unwrap_or(target)
    }
}

// ── Jump History Stack (Rossi `slider.dart`) ────────────────────────────────

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct JumpHistoryState {
    pub back_stack: Vec<usize>,
    pub forward_stack: Vec<usize>,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum JumpMarkKind {
    Back,
    Forward,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct JumpHistoryMark {
    pub page_index: usize,
    pub kind: JumpMarkKind,
    pub left_percent: f64,
}

impl JumpHistoryState {
    /// Records a non-adjacent jump (`|to - from| > 1`), clearing forward stack
    /// and capping depth at `ROSSI_JUMP_HISTORY_MAX_DEPTH`.
    pub fn record_jump(&mut self, from_page: usize, to_page: usize, total_pages: usize) -> bool {
        if total_pages <= 1 {
            return false;
        }
        let from = from_page.min(total_pages - 1);
        let to = to_page.min(total_pages - 1);
        if from.abs_diff(to) <= 1 {
            return false;
        }
        if self.back_stack.last().copied() != Some(from) {
            self.back_stack.push(from);
            if self.back_stack.len() > ROSSI_JUMP_HISTORY_MAX_DEPTH {
                let excess = self.back_stack.len() - ROSSI_JUMP_HISTORY_MAX_DEPTH;
                self.back_stack.drain(0..excess);
            }
        }
        self.forward_stack.clear();
        true
    }

    pub fn step_back(&mut self, current_page: usize, total_pages: usize) -> Option<usize> {
        if total_pages <= 1 {
            return None;
        }
        let target = self.back_stack.pop()?.min(total_pages - 1);
        let current = current_page.min(total_pages - 1);
        if self.forward_stack.last().copied() != Some(current) {
            self.forward_stack.push(current);
            if self.forward_stack.len() > ROSSI_JUMP_HISTORY_MAX_DEPTH {
                let excess = self.forward_stack.len() - ROSSI_JUMP_HISTORY_MAX_DEPTH;
                self.forward_stack.drain(0..excess);
            }
        }
        Some(target)
    }

    pub fn step_forward(&mut self, current_page: usize, total_pages: usize) -> Option<usize> {
        if total_pages <= 1 {
            return None;
        }
        let target = self.forward_stack.pop()?.min(total_pages - 1);
        let current = current_page.min(total_pages - 1);
        if self.back_stack.last().copied() != Some(current) {
            self.back_stack.push(current);
            if self.back_stack.len() > ROSSI_JUMP_HISTORY_MAX_DEPTH {
                let excess = self.back_stack.len() - ROSSI_JUMP_HISTORY_MAX_DEPTH;
                self.back_stack.drain(0..excess);
            }
        }
        Some(target)
    }

    pub fn collect_marks(&self, current_page: usize, total_pages: usize, rtl: bool) -> Vec<JumpHistoryMark> {
        if total_pages <= 1 {
            return Vec::new();
        }
        let current = current_page.min(total_pages - 1);
        let mut seen = HashSet::new();
        seen.insert(current);
        let mut marks = Vec::new();
        for &idx in self.back_stack.iter().rev() {
            let clamped = idx.min(total_pages - 1);
            if seen.insert(clamped) {
                marks.push(JumpHistoryMark {
                    page_index: clamped,
                    kind: JumpMarkKind::Back,
                    left_percent: compute_track_position_percent(clamped, total_pages, rtl),
                });
            }
        }
        for &idx in self.forward_stack.iter().rev() {
            let clamped = idx.min(total_pages - 1);
            if seen.insert(clamped) {
                marks.push(JumpHistoryMark {
                    page_index: clamped,
                    kind: JumpMarkKind::Forward,
                    left_percent: compute_track_position_percent(clamped, total_pages, rtl),
                });
            }
        }
        marks
    }
}

// ── Progress & RTL Slider Ratios (Rossi `slider.dart` / `reader_progress_bar.dart`) ──

pub fn compute_progress_ratio(page_index: usize, total_pages: usize) -> f64 {
    if total_pages == 0 {
        return 0.0;
    }
    if total_pages == 1 {
        return 1.0;
    }
    let clamped = page_index.min(total_pages - 1);
    clamped as f64 / (total_pages - 1) as f64
}

pub fn compute_edge_progress_ratio(page_index: usize, total_pages: usize) -> f64 {
    if total_pages == 0 {
        return 0.0;
    }
    let display_page = page_index.min(total_pages - 1) + 1;
    (display_page as f64 / total_pages as f64).clamp(0.0, 1.0)
}

pub fn compute_track_position_percent(page_index: usize, total_pages: usize, rtl: bool) -> f64 {
    let ratio = compute_progress_ratio(page_index, total_pages);
    let raw = if rtl { (1.0 - ratio) * 100.0 } else { ratio * 100.0 };
    ((raw * 100.0).round() / 100.0).clamp(0.0, 100.0)
}

pub const fn should_show_slider_ticks(total_pages: usize) -> bool {
    total_pages > 1 && total_pages <= ROSSI_SLIDER_DISCRETE_TICK_MAX
}

// ── Directional Prefetch Scheduling (Rosier `turn.rs` / `prefetch_spread`) ──

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum PrefetchDirection {
    Current,
    Forward,
    Backward,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PrefetchTask {
    pub page_index: usize,
    pub direction: PrefetchDirection,
    pub distance: usize,
    pub priority: usize,
    pub epoch: i64,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct PrefetchWindowOptions {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub forward_window: Option<usize>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub backward_window: Option<usize>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub epoch: Option<i64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub include_current: Option<bool>,
}

pub fn compute_prefetch_window(
    current_index: isize,
    total_pages: isize,
    options: PrefetchWindowOptions,
) -> Vec<PrefetchTask> {
    if total_pages <= 0 {
        return Vec::new();
    }
    let total = total_pages as usize;
    let current = clamp_page_index(current_index, total_pages);
    let forward_window = options.forward_window.unwrap_or(ROSSI_PREFETCH_FORWARD_WINDOW);
    let backward_window = options.backward_window.unwrap_or(ROSSI_PREFETCH_BACKWARD_WINDOW);
    let epoch = options.epoch.unwrap_or(0);
    let include_current = options.include_current.unwrap_or(false);

    let forward_cap = forward_window.min(total.saturating_sub(current + 1));
    let backward_cap = backward_window.min(current);
    let mut tasks = Vec::with_capacity(
        usize::from(include_current)
            .saturating_add(forward_cap)
            .saturating_add(backward_cap),
    );
    if include_current {
        tasks.push(PrefetchTask {
            page_index: current,
            direction: PrefetchDirection::Current,
            distance: 0,
            priority: 0,
            epoch,
        });
    }
    let mut priority = tasks.len();
    let max_distance = forward_cap.max(backward_cap);
    for d in 1..=max_distance {
        if d <= forward_cap {
            tasks.push(PrefetchTask {
                page_index: current + d,
                direction: PrefetchDirection::Forward,
                distance: d,
                priority,
                epoch,
            });
            priority += 1;
        }
        if d <= backward_cap {
            tasks.push(PrefetchTask {
                page_index: current - d,
                direction: PrefetchDirection::Backward,
                distance: d,
                priority,
                epoch,
            });
            priority += 1;
        }
    }
    tasks
}

pub fn select_next_prefetch_batch(
    tasks: &[PrefetchTask],
    requested: &HashSet<(i64, usize)>,
    max_concurrency: usize,
) -> Vec<PrefetchTask> {
    if max_concurrency == 0 || tasks.is_empty() {
        return Vec::new();
    }
    let mut batch = Vec::with_capacity(max_concurrency.min(tasks.len()));
    for &task in tasks {
        if requested.contains(&(task.epoch, task.page_index)) {
            continue;
        }
        batch.push(task);
        if batch.len() >= max_concurrency {
            break;
        }
    }
    batch
}

#[inline]
pub const fn is_stale_prefetch_result(result_epoch: i64, current_epoch: i64) -> bool {
    result_epoch != current_epoch
}

// ── Virtualized Column Viewport (Rosier `viewer/column.rs`) ─────────────────

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, Default, PartialEq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct PageDimensions {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub width: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub height: Option<f64>,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, Default, PartialEq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct VirtualizedViewportOptions {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub overscan_px: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub page_gap_px: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub estimated_page_height: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub viewport_width: Option<f64>,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct VirtualizedViewportResult {
    pub start_index: usize,
    pub end_index: isize,
    pub visible_indices: Vec<usize>,
    pub total_height: f64,
    pub offset_top_px: f64,
    pub offset_bottom_px: f64,
    pub heights: Vec<f64>,
}

pub fn compute_virtualized_viewport(
    pages: &[PageDimensions],
    scroll_y: f64,
    viewport_height: f64,
    options: &VirtualizedViewportOptions,
) -> VirtualizedViewportResult {
    let count = pages.len();
    if count == 0 {
        return VirtualizedViewportResult {
            start_index: 0,
            end_index: -1,
            visible_indices: Vec::new(),
            total_height: 0.0,
            offset_top_px: 0.0,
            offset_bottom_px: 0.0,
            heights: Vec::new(),
        };
    }
    let gap = options
        .page_gap_px
        .filter(|v| v.is_finite())
        .unwrap_or(ROSSI_DEFAULT_PAGE_GAP)
        .max(0.0);
    let estimated = options
        .estimated_page_height
        .filter(|v| v.is_finite())
        .unwrap_or(ROSSI_DEFAULT_ESTIMATED_PAGE_HEIGHT)
        .max(40.0);
    let safe_vh = if viewport_height.is_finite() {
        viewport_height.max(1.0)
    } else {
        ROSSI_DEFAULT_VIEWPORT_HEIGHT
    };
    let overscan = options
        .overscan_px
        .filter(|v| v.is_finite())
        .unwrap_or((safe_vh * 0.75).round())
        .max(0.0);
    let safe_scroll_y = if scroll_y.is_finite() { scroll_y.max(0.0) } else { 0.0 };
    let width_ref = options.viewport_width.filter(|&w| w.is_finite() && w > 0.0);

    let mut heights = Vec::with_capacity(count);
    let mut tops = Vec::with_capacity(count);
    let mut bottoms = Vec::with_capacity(count);
    let mut cursor = 0.0_f64;

    for (i, page) in pages.iter().enumerate() {
        let mut h = estimated;
        match (page.width, page.height, width_ref) {
            (Some(w), Some(ph), Some(vw))
                if w.is_finite() && ph.is_finite() && w > 0.0 && ph > 0.0 =>
            {
                let scaled = (ph / w) * vw;
                if scaled.is_finite() {
                    h = scaled.round().max(120.0);
                }
            }
            (None, Some(ph), _) if ph.is_finite() && ph > 0.0 => {
                h = ph.round().max(120.0);
            }
            _ => {}
        }
        let top = cursor;
        let bottom = top + h;
        tops.push(top);
        heights.push(h);
        bottoms.push(bottom);
        cursor = bottom + if i + 1 < count { gap } else { 0.0 };
    }
    let total_height = cursor;

    let min_visible_y = (safe_scroll_y - overscan).max(0.0);
    let max_visible_y = (safe_scroll_y + safe_vh + overscan).min(total_height);

    let start_index = bottoms.partition_point(|&b| b < min_visible_y).min(count - 1);
    let end_exclusive = tops.partition_point(|&t| t <= max_visible_y);
    let end_idx = end_exclusive.saturating_sub(1).max(start_index).min(count - 1);

    VirtualizedViewportResult {
        start_index,
        end_index: end_idx as isize,
        visible_indices: (start_index..=end_idx).collect(),
        total_height,
        offset_top_px: tops[start_index],
        offset_bottom_px: (total_height - bottoms[end_idx]).max(0.0),
        heights,
    }
}

// ── Page Continuity: Neighbor Prefetch Readiness (`reader-page-continuity`) ──

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NeighborPrefetchSlot {
    pub book_key: String,
    pub page_index: usize,
    pub target_width_px: u32,
    pub epoch: u64,
    pub ready: bool,
}

// ── Page Continuity: Progress Persistence & Exit Flush ──────────────────────

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProgressContinuityState {
    pub last_saved_page: Option<usize>,
    pub dirty_page: Option<usize>,
    pub save_in_flight: bool,
    pub exit_flush_pending: bool,
    pub user_turned: bool,
    pub relayout_suppressing: bool,
}

// ── Page Continuity: Local Read Temporary Copy Lifecycle ────────────────────

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum LocalCopyPhase {
    #[default]
    Idle,
    Copying,
    Ready,
    FallbackOriginal,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LocalReadCopyState {
    pub enabled: bool,
    pub copy_epoch: u64,
    pub phase: LocalCopyPhase,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub active_copy_path: Option<String>,
}

impl Default for LocalReadCopyState {
    fn default() -> Self {
        Self {
            // OpenSpec `reader-page-continuity`: default enabled when unset.
            enabled: true,
            copy_epoch: 0,
            phase: LocalCopyPhase::Idle,
            active_copy_path: None,
        }
    }
}

// ── Crux Domain Events / Effects / State / ViewModel ────────────────────────

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "op", rename_all = "snake_case")]
pub enum RossiReaderEngineEvent {
    OpenBook {
        book_key: String,
        total_pages: usize,
        initial_page: usize,
        #[serde(default)]
        double_page: bool,
        #[serde(default)]
        cover_alone: bool,
        #[serde(default)]
        rtl: bool,
        #[serde(default)]
        display_width_px: u32,
    },
    /// Repeated `ReaderReady` notifications must never overwrite user turns or delay saves.
    ReaderReady {
        restored_page: Option<usize>,
    },
    TurnPage {
        delta: i32,
    },
    GoToPage {
        page_index: usize,
    },
    JumpBack,
    JumpForward,
    SetLayoutOptions {
        double_page: bool,
        cover_alone: bool,
        rtl: bool,
        display_width_px: u32,
    },
    BeginNeighborPrefetch {
        page_index: usize,
        target_width_px: u32,
    },
    CompleteNeighborPrefetch {
        book_key: String,
        page_index: usize,
        target_width_px: u32,
        epoch: u64,
    },
    UpdateNeighborRealWidth {
        page_index: usize,
        required_width_px: u32,
    },
    BeginRelayout {
        remapped_page: usize,
    },
    EndRelayout,
    ReportViewportPage {
        page_index: usize,
    },
    BeginProgressSave,
    CompleteProgressSave {
        saved_page: usize,
    },
    SetLocalCopyEnabled {
        enabled: bool,
    },
    CompleteLocalCopy {
        copy_epoch: u64,
        copy_path: String,
    },
    FailLocalCopy {
        copy_epoch: u64,
    },
    CloseBook,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum RossiReaderEngineEffect {
    PersistProgress {
        book_key: String,
        page_index: usize,
        is_exit_flush: bool,
    },
    StartLocalCopy {
        book_key: String,
        copy_epoch: u64,
    },
    CleanupLocalCopy {
        copy_path: String,
    },
}

#[derive(Debug, Clone, Default)]
pub struct RossiReaderEngineState {
    pub revision: u64,
    pub session_epoch: u64,
    pub book_key: Option<String>,
    pub total_pages: usize,
    pub current_page: usize,
    pub double_page: bool,
    pub cover_alone: bool,
    pub rtl: bool,
    pub display_width_px: u32,
    pub jump_history: JumpHistoryState,
    pub neighbor_slots: BTreeMap<usize, NeighborPrefetchSlot>,
    pub reused_ready_frame_count: u64,
    pub progress: ProgressContinuityState,
    pub local_copy: LocalReadCopyState,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct RossiReaderEngineView {
    pub revision: u64,
    pub session_epoch: u64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub book_key: Option<String>,
    pub total_pages: usize,
    pub current_page: usize,
    pub double_page: bool,
    pub cover_alone: bool,
    pub rtl: bool,
    pub display_width_px: u32,
    pub spread: SpreadDecision,
    pub progress_ratio: f64,
    pub edge_progress_ratio: f64,
    pub track_position_percent: f64,
    pub show_slider_ticks: bool,
    pub jump_back_count: usize,
    pub jump_forward_count: usize,
    pub ready_neighbor_pages: Vec<usize>,
    pub reused_ready_frame_count: u64,
    pub progress: ProgressContinuityState,
    pub local_copy: LocalReadCopyState,
}

impl Default for SpreadDecision {
    fn default() -> Self {
        Self {
            visible_indices: Vec::new(),
            primary_texture_page: None,
            secondary_page: None,
        }
    }
}

impl RossiReaderEngineState {
    pub fn validate(&self, event: &RossiReaderEngineEvent) -> Result<(), StateError> {
        match event {
            RossiReaderEngineEvent::OpenBook { book_key, .. } => {
                if book_key.trim().is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "book_key".into(),
                    });
                }
                Ok(())
            }
            _ => Ok(()),
        }
    }

    pub fn apply(&mut self, event: RossiReaderEngineEvent) -> (bool, Vec<RossiReaderEngineEffect>) {
        if self.validate(&event).is_err() {
            return (false, Vec::new());
        }
        let mut effects = Vec::new();
        let changed = match event {
            RossiReaderEngineEvent::OpenBook {
                book_key,
                total_pages,
                initial_page,
                double_page,
                cover_alone,
                rtl,
                display_width_px,
            } => {
                if let Some(old_copy) = self.local_copy.active_copy_path.take() {
                    effects.push(RossiReaderEngineEffect::CleanupLocalCopy {
                        copy_path: old_copy,
                    });
                }
                let trimmed = book_key.trim().to_string();
                self.session_epoch = self.session_epoch.saturating_add(1);
                self.book_key = Some(trimmed.clone());
                self.total_pages = total_pages;
                self.current_page = if total_pages == 0 {
                    0
                } else {
                    initial_page.min(total_pages - 1)
                };
                self.double_page = double_page;
                self.cover_alone = cover_alone;
                self.rtl = rtl;
                self.display_width_px = display_width_px;
                self.jump_history = JumpHistoryState::default();
                self.neighbor_slots.clear();
                self.reused_ready_frame_count = 0;
                self.progress = ProgressContinuityState {
                    last_saved_page: None,
                    dirty_page: None,
                    save_in_flight: false,
                    exit_flush_pending: false,
                    user_turned: false,
                    relayout_suppressing: false,
                };
                self.local_copy.copy_epoch = self.local_copy.copy_epoch.saturating_add(1);
                if self.local_copy.enabled {
                    self.local_copy.phase = LocalCopyPhase::Copying;
                    effects.push(RossiReaderEngineEffect::StartLocalCopy {
                        book_key: trimmed,
                        copy_epoch: self.local_copy.copy_epoch,
                    });
                } else {
                    self.local_copy.phase = LocalCopyPhase::FallbackOriginal;
                }
                true
            }
            RossiReaderEngineEvent::ReaderReady { restored_page } => {
                // Never overwrite user turns after reader started, and never reset save state.
                if self.book_key.is_none() || self.progress.user_turned {
                    false
                } else if let Some(page) = restored_page {
                    let clamped = if self.total_pages == 0 {
                        0
                    } else {
                        page.min(self.total_pages - 1)
                    };
                    if clamped != self.current_page {
                        self.current_page = clamped;
                        self.progress.last_saved_page = Some(clamped);
                        true
                    } else {
                        false
                    }
                } else {
                    false
                }
            }
            RossiReaderEngineEvent::TurnPage { delta } => {
                if self.book_key.is_none() || self.total_pages == 0 {
                    false
                } else {
                    let next = step_page_turn(
                        self.current_page,
                        self.total_pages,
                        self.double_page,
                        self.cover_alone,
                        delta,
                    );
                    self.transition_to_page(next, false)
                }
            }
            RossiReaderEngineEvent::GoToPage { page_index } => {
                if self.book_key.is_none() || self.total_pages == 0 {
                    false
                } else {
                    let next = page_index.min(self.total_pages - 1);
                    self.transition_to_page(next, true)
                }
            }
            RossiReaderEngineEvent::JumpBack => {
                if self.book_key.is_none() || self.total_pages <= 1 {
                    false
                } else if let Some(target) = self.jump_history.step_back(self.current_page, self.total_pages) {
                    self.transition_to_page(target, false)
                } else {
                    false
                }
            }
            RossiReaderEngineEvent::JumpForward => {
                if self.book_key.is_none() || self.total_pages <= 1 {
                    false
                } else if let Some(target) = self.jump_history.step_forward(self.current_page, self.total_pages) {
                    self.transition_to_page(target, false)
                } else {
                    false
                }
            }
            RossiReaderEngineEvent::SetLayoutOptions {
                double_page,
                cover_alone,
                rtl,
                display_width_px,
            } => {
                if self.double_page == double_page
                    && self.cover_alone == cover_alone
                    && self.rtl == rtl
                    && self.display_width_px == display_width_px
                {
                    false
                } else {
                    if self.display_width_px != display_width_px {
                        // Target display width changed: invalidate in-flight/ready slots at old width.
                        self.session_epoch = self.session_epoch.saturating_add(1);
                        self.neighbor_slots.clear();
                    }
                    self.double_page = double_page;
                    self.cover_alone = cover_alone;
                    self.rtl = rtl;
                    self.display_width_px = display_width_px;
                    true
                }
            }
            RossiReaderEngineEvent::BeginNeighborPrefetch {
                page_index,
                target_width_px,
            } => {
                let Some(book_key) = self.book_key.clone() else {
                    return (false, effects);
                };
                if page_index >= self.total_pages || target_width_px == 0 {
                    return (false, effects);
                }
                let slot = NeighborPrefetchSlot {
                    book_key,
                    page_index,
                    target_width_px,
                    epoch: self.session_epoch,
                    ready: false,
                };
                if self.neighbor_slots.get(&page_index) == Some(&slot) {
                    false
                } else {
                    self.neighbor_slots.insert(page_index, slot);
                    true
                }
            }
            RossiReaderEngineEvent::CompleteNeighborPrefetch {
                book_key,
                page_index,
                target_width_px,
                epoch,
            } => {
                // OpenSpec `reader-page-continuity`: reject stale completions if book/page/width/epoch changed.
                if epoch != self.session_epoch || self.book_key.as_deref() != Some(book_key.as_str()) {
                    false
                } else if let Some(slot) = self.neighbor_slots.get_mut(&page_index) {
                    if slot.epoch == epoch && slot.target_width_px == target_width_px && !slot.ready {
                        slot.ready = true;
                        true
                    } else {
                        false
                    }
                } else {
                    false
                }
            }
            RossiReaderEngineEvent::UpdateNeighborRealWidth {
                page_index,
                required_width_px,
            } => {
                // OpenSpec `reader-page-continuity`: if required draw width did NOT increase,
                // keep the existing in-flight or ready slot intact.
                if let Some(slot) = self.neighbor_slots.get(&page_index) {
                    if required_width_px > slot.target_width_px {
                        self.neighbor_slots.remove(&page_index);
                        true
                    } else {
                        false
                    }
                } else {
                    false
                }
            }
            RossiReaderEngineEvent::BeginRelayout { remapped_page } => {
                let clamped = if self.total_pages == 0 {
                    0
                } else {
                    remapped_page.min(self.total_pages - 1)
                };
                self.progress.relayout_suppressing = true;
                self.current_page = clamped;
                self.progress.dirty_page = Some(clamped);
                true
            }
            RossiReaderEngineEvent::EndRelayout => {
                if !self.progress.relayout_suppressing {
                    false
                } else {
                    self.progress.relayout_suppressing = false;
                    true
                }
            }
            RossiReaderEngineEvent::ReportViewportPage { page_index } => {
                // OpenSpec `reader-page-continuity`: ignore stale viewport reports during relayout.
                if self.book_key.is_none() || self.total_pages == 0 || self.progress.relayout_suppressing {
                    false
                } else {
                    let clamped = page_index.min(self.total_pages - 1);
                    self.transition_to_page(clamped, false)
                }
            }
            RossiReaderEngineEvent::BeginProgressSave => {
                let Some(book_key) = self.book_key.clone() else {
                    return (false, effects);
                };
                if self.progress.save_in_flight {
                    return (false, effects);
                }
                let Some(target) = self.progress.dirty_page else {
                    return (false, effects);
                };
                if self.progress.last_saved_page == Some(target) {
                    self.progress.dirty_page = None;
                    return (false, effects);
                }
                self.progress.save_in_flight = true;
                effects.push(RossiReaderEngineEffect::PersistProgress {
                    book_key,
                    page_index: target,
                    is_exit_flush: false,
                });
                true
            }
            RossiReaderEngineEvent::CompleteProgressSave { saved_page } => {
                if !self.progress.save_in_flight {
                    return (false, effects);
                }
                self.progress.save_in_flight = false;
                self.progress.last_saved_page = Some(saved_page);
                if self.progress.dirty_page == Some(saved_page) {
                    self.progress.dirty_page = None;
                }
                // If user turned to another page during in-flight save and exited, emit final flush now.
                if self.progress.exit_flush_pending {
                    if let (Some(book_key), Some(latest)) =
                        (self.book_key.clone(), self.progress.dirty_page)
                    {
                        if self.progress.last_saved_page != Some(latest) {
                            self.progress.save_in_flight = true;
                            effects.push(RossiReaderEngineEffect::PersistProgress {
                                book_key,
                                page_index: latest,
                                is_exit_flush: true,
                            });
                            return (true, effects);
                        }
                    }
                    self.progress.exit_flush_pending = false;
                    self.finish_close(&mut effects);
                }
                true
            }
            RossiReaderEngineEvent::SetLocalCopyEnabled { enabled } => {
                if self.local_copy.enabled == enabled {
                    false
                } else {
                    self.local_copy.enabled = enabled;
                    true
                }
            }
            RossiReaderEngineEvent::CompleteLocalCopy {
                copy_epoch,
                copy_path,
            } => {
                if copy_epoch != self.local_copy.copy_epoch || self.book_key.is_none() {
                    // Stale copy completed after leaving/switching books -> clean it up immediately.
                    if !copy_path.trim().is_empty() {
                        effects.push(RossiReaderEngineEffect::CleanupLocalCopy { copy_path });
                    }
                    false
                } else {
                    self.local_copy.phase = LocalCopyPhase::Ready;
                    self.local_copy.active_copy_path = Some(copy_path);
                    true
                }
            }
            RossiReaderEngineEvent::FailLocalCopy { copy_epoch } => {
                if copy_epoch != self.local_copy.copy_epoch {
                    false
                } else {
                    self.local_copy.phase = LocalCopyPhase::FallbackOriginal;
                    self.local_copy.active_copy_path = None;
                    true
                }
            }
            RossiReaderEngineEvent::CloseBook => {
                if self.book_key.is_none() {
                    false
                } else if self.progress.save_in_flight {
                    // Wait for in-flight save to finish before flushing final page & closing.
                    self.progress.exit_flush_pending = true;
                    true
                } else {
                    if let (Some(book_key), Some(latest)) =
                        (self.book_key.clone(), self.progress.dirty_page)
                    {
                        if self.progress.last_saved_page != Some(latest) {
                            effects.push(RossiReaderEngineEffect::PersistProgress {
                                book_key,
                                page_index: latest,
                                is_exit_flush: true,
                            });
                        }
                    }
                    self.finish_close(&mut effects);
                    true
                }
            }
        };

        if changed {
            self.revision = self.revision.saturating_add(1);
        }
        (changed, effects)
    }

    fn transition_to_page(&mut self, next: usize, record_jump: bool) -> bool {
        if next == self.current_page {
            return false;
        }
        let prev = self.current_page;
        if record_jump {
            self.jump_history.record_jump(prev, next, self.total_pages);
        }
        self.current_page = next;
        self.progress.user_turned = true;
        self.progress.dirty_page = Some(next);
        // OpenSpec `reader-page-continuity`: if neighbor frame is ready at current width & epoch,
        // consume directly on first frame without re-decoding.
        if let Some(slot) = self.neighbor_slots.remove(&next) {
            if slot.ready
                && slot.epoch == self.session_epoch
                && (self.display_width_px == 0 || slot.target_width_px >= self.display_width_px)
            {
                self.reused_ready_frame_count = self.reused_ready_frame_count.saturating_add(1);
            }
        }
        true
    }

    fn finish_close(&mut self, effects: &mut Vec<RossiReaderEngineEffect>) {
        self.session_epoch = self.session_epoch.saturating_add(1);
        self.local_copy.copy_epoch = self.local_copy.copy_epoch.saturating_add(1);
        if let Some(copy_path) = self.local_copy.active_copy_path.take() {
            effects.push(RossiReaderEngineEffect::CleanupLocalCopy { copy_path });
        }
        self.local_copy.phase = LocalCopyPhase::Idle;
        self.book_key = None;
        self.total_pages = 0;
        self.current_page = 0;
        self.neighbor_slots.clear();
        self.jump_history = JumpHistoryState::default();
        self.progress = ProgressContinuityState::default();
    }

    pub fn view(&self) -> RossiReaderEngineView {
        let spread = resolve_visible_spread(
            self.current_page as isize,
            self.total_pages as isize,
            self.double_page,
            self.cover_alone,
            self.rtl,
        );
        let ready_neighbor_pages = self
            .neighbor_slots
            .values()
            .filter(|s| s.ready && s.epoch == self.session_epoch)
            .map(|s| s.page_index)
            .collect();
        RossiReaderEngineView {
            revision: self.revision,
            session_epoch: self.session_epoch,
            book_key: self.book_key.clone(),
            total_pages: self.total_pages,
            current_page: self.current_page,
            double_page: self.double_page,
            cover_alone: self.cover_alone,
            rtl: self.rtl,
            display_width_px: self.display_width_px,
            spread,
            progress_ratio: compute_progress_ratio(self.current_page, self.total_pages),
            edge_progress_ratio: compute_edge_progress_ratio(self.current_page, self.total_pages),
            track_position_percent: compute_track_position_percent(
                self.current_page,
                self.total_pages,
                self.rtl,
            ),
            show_slider_ticks: should_show_slider_ticks(self.total_pages),
            jump_back_count: self.jump_history.back_stack.len(),
            jump_forward_count: self.jump_history.forward_stack.len(),
            ready_neighbor_pages,
            reused_ready_frame_count: self.reused_ready_frame_count,
            progress: self.progress.clone(),
            local_copy: self.local_copy.clone(),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Rosier `viewer/pages.rs` + `reader-page-continuity`: single/double/cover-alone/RTL spread & primary texture owner.
    #[test]
    fn spread_decision_and_step_turn_matrix() {
        let s = resolve_visible_spread(0, 6, true, true, false);
        assert_eq!(s.visible_indices, vec![0]);
        assert_eq!(s.primary_texture_page, Some(0));
        assert_eq!(s.secondary_page, None);

        let pair_rtl = resolve_visible_spread(1, 6, true, true, true);
        assert_eq!(pair_rtl.visible_indices, vec![2, 1]);
        assert_eq!(pair_rtl.primary_texture_page, Some(1));
        assert_eq!(pair_rtl.secondary_page, Some(2));

        assert_eq!(step_page_turn(0, 6, true, true, 1), 1);
        assert_eq!(step_page_turn(1, 6, true, true, 1), 3);
        assert_eq!(step_page_turn(3, 6, true, true, -1), 1);
        assert_eq!(step_page_turn(1, 6, true, true, -1), 0);
    }

    /// `reader-page-continuity`: neighbor prefetch reuse on sharp turn, stale epoch/width rejection, real-width preservation.
    #[test]
    fn neighbor_prefetch_continuity_and_stale_fencing() {
        let mut st = RossiReaderEngineState::default();
        let (changed, _) = st.apply(RossiReaderEngineEvent::OpenBook {
            book_key: "local:/a.cbz".into(),
            total_pages: 10,
            initial_page: 2,
            double_page: false,
            cover_alone: false,
            rtl: false,
            display_width_px: 1920,
        });
        assert!(changed);
        let ep1 = st.view().session_epoch;

        st.apply(RossiReaderEngineEvent::BeginNeighborPrefetch {
            page_index: 3,
            target_width_px: 1920,
        });
        // Real width arrives and does NOT exceed target_width_px -> slot preserved
        let (invalidated, _) = st.apply(RossiReaderEngineEvent::UpdateNeighborRealWidth {
            page_index: 3,
            required_width_px: 1600,
        });
        assert!(!invalidated);

        // Stale epoch completion rejected
        let (accepted_stale, _) = st.apply(RossiReaderEngineEvent::CompleteNeighborPrefetch {
            book_key: "local:/a.cbz".into(),
            page_index: 3,
            target_width_px: 1920,
            epoch: ep1 + 99,
        });
        assert!(!accepted_stale);

        // Matching completion marks neighbor ready
        let (accepted, _) = st.apply(RossiReaderEngineEvent::CompleteNeighborPrefetch {
            book_key: "local:/a.cbz".into(),
            page_index: 3,
            target_width_px: 1920,
            epoch: ep1,
        });
        assert!(accepted);
        assert_eq!(st.view().ready_neighbor_pages, vec![3]);

        // Turning to page 3 reuses the ready neighbor frame without re-decoding
        st.apply(RossiReaderEngineEvent::TurnPage { delta: 1 });
        assert_eq!(st.view().current_page, 3);
        assert_eq!(st.view().reused_ready_frame_count, 1);
    }

    /// `reader-page-continuity`: repeated ReaderReady idempotency, in-flight save + exit flush, webtoon relayout suppression.
    #[test]
    fn progress_continuity_exit_flush_and_relayout_guard() {
        let mut st = RossiReaderEngineState::default();
        st.apply(RossiReaderEngineEvent::OpenBook {
            book_key: "local:/b.cbz".into(),
            total_pages: 20,
            initial_page: 0,
            double_page: false,
            cover_alone: false,
            rtl: false,
            display_width_px: 1200,
        });
        // Initial restore works before user turns
        assert!(st.apply(RossiReaderEngineEvent::ReaderReady { restored_page: Some(4) }).0);
        assert_eq!(st.view().current_page, 4);

        // User turns to page 5 -> repeated ReaderReady must NOT overwrite page 5
        st.apply(RossiReaderEngineEvent::TurnPage { delta: 1 });
        assert_eq!(st.view().current_page, 5);
        assert!(!st.apply(RossiReaderEngineEvent::ReaderReady { restored_page: Some(4) }).0);
        assert_eq!(st.view().current_page, 5);

        // Start periodic save at page 5, user turns to page 7 and closes before save finishes
        let (_, eff1) = st.apply(RossiReaderEngineEvent::BeginProgressSave);
        assert_eq!(
            eff1,
            vec![RossiReaderEngineEffect::PersistProgress {
                book_key: "local:/b.cbz".into(),
                page_index: 5,
                is_exit_flush: false,
            }]
        );
        st.apply(RossiReaderEngineEvent::GoToPage { page_index: 7 });
        let (_, eff_close) = st.apply(RossiReaderEngineEvent::CloseBook);
        assert!(eff_close.is_empty());
        assert!(st.view().progress.exit_flush_pending);

        // Completing save for page 5 immediately triggers exit flush for page 7
        let (_, eff_flush) = st.apply(RossiReaderEngineEvent::CompleteProgressSave { saved_page: 5 });
        assert_eq!(
            eff_flush,
            vec![RossiReaderEngineEffect::PersistProgress {
                book_key: "local:/b.cbz".into(),
                page_index: 7,
                is_exit_flush: true,
            }]
        );

        // Completing exit flush finishes closing the book
        let (_, _) = st.apply(RossiReaderEngineEvent::CompleteProgressSave { saved_page: 7 });
        assert_eq!(st.view().book_key, None);

        // Relayout suppression test
        st.apply(RossiReaderEngineEvent::OpenBook {
            book_key: "local:/webtoon.cbz".into(),
            total_pages: 30,
            initial_page: 10,
            double_page: false,
            cover_alone: false,
            rtl: false,
            display_width_px: 1080,
        });
        st.apply(RossiReaderEngineEvent::BeginRelayout { remapped_page: 12 });
        assert!(!st.apply(RossiReaderEngineEvent::ReportViewportPage { page_index: 9 }).0);
        assert_eq!(st.view().current_page, 12);
        st.apply(RossiReaderEngineEvent::EndRelayout);
        assert!(st.apply(RossiReaderEngineEvent::ReportViewportPage { page_index: 13 }).0);
        assert_eq!(st.view().current_page, 13);
    }

    /// `reader-page-continuity`: local read temp copy default enabled + mid-copy book switch cleanup.
    #[test]
    fn local_copy_lifecycle_and_stale_cleanup() {
        let mut st = RossiReaderEngineState::default();
        assert!(st.view().local_copy.enabled);

        let (_, eff_open) = st.apply(RossiReaderEngineEvent::OpenBook {
            book_key: "local:/slow_usb.cbz".into(),
            total_pages: 5,
            initial_page: 0,
            double_page: false,
            cover_alone: false,
            rtl: false,
            display_width_px: 1280,
        });
        let ep1 = st.view().local_copy.copy_epoch;
        assert_eq!(
            eff_open,
            vec![RossiReaderEngineEffect::StartLocalCopy {
                book_key: "local:/slow_usb.cbz".into(),
                copy_epoch: ep1,
            }]
        );

        // Leave book mid-copy; stale completion must emit cleanup and never attach to session
        st.apply(RossiReaderEngineEvent::CloseBook);
        let (accepted, eff_stale) = st.apply(RossiReaderEngineEvent::CompleteLocalCopy {
            copy_epoch: ep1,
            copy_path: "/tmp/session-1/slow_usb.cbz".into(),
        });
        assert!(!accepted);
        assert_eq!(
            eff_stale,
            vec![RossiReaderEngineEffect::CleanupLocalCopy {
                copy_path: "/tmp/session-1/slow_usb.cbz".into(),
            }]
        );
    }

    /// Jump history stack + RTL track marks + prefetch batching + virtualized viewport.
    #[test]
    fn jump_history_prefetch_and_virtualized_viewport() {
        let mut jh = JumpHistoryState::default();
        assert!(!jh.record_jump(0, 1, 20)); // adjacent ignored
        assert!(jh.record_jump(0, 10, 20));
        assert!(jh.record_jump(10, 18, 20));
        let marks_rtl = jh.collect_marks(18, 20, true);
        assert_eq!(marks_rtl.len(), 2);
        assert_eq!(marks_rtl[0].page_index, 10);
        assert_eq!(jh.step_back(18, 20), Some(10));
        assert_eq!(jh.step_forward(10, 20), Some(18));

        let tasks = compute_prefetch_window(
            5,
            20,
            PrefetchWindowOptions {
                epoch: Some(3),
                include_current: Some(true),
                ..Default::default()
            },
        );
        assert_eq!(tasks.len(), 1 + ROSSI_PREFETCH_FORWARD_WINDOW + ROSSI_PREFETCH_BACKWARD_WINDOW);
        let mut req = HashSet::new();
        req.insert((3, 5));
        let batch = select_next_prefetch_batch(&tasks, &req, ROSSI_PREFETCH_MAX_ONLINE_CONCURRENCY);
        assert_eq!(batch.len(), 3);
        assert!(is_stale_prefetch_result(2, 3));
        assert!(!is_stale_prefetch_result(3, 3));

        let empty_vp = compute_virtualized_viewport(&[], 0.0, 800.0, &VirtualizedViewportOptions::default());
        assert_eq!(empty_vp.end_index, -1);
    }
}
