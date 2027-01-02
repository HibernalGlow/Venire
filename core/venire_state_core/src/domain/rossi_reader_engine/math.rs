//! Pure framework-agnostic math & scheduling primitives for Rossi Reader Engine (`NSH-83`).
//!
//! Zero UI / NSH / GPUI / FRB / UniFFI dependencies.

use serde::{Deserialize, Serialize};
use std::collections::HashSet;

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

