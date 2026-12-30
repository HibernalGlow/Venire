//! Pure Rust mathematical core for NSH-83 Rossi Reader (zero DOM/GPU/FFI deps).
//!
//! Covers leaf normalizers, `#1 compute_virtualized_viewport`, `#2 compute_prefetch_window`,
//! `#3 select_next_prefetch_batch` + `is_stale_prefetch_result`, and `#5 resolve_visible_spread_indices`.
//! Mirrors `nsh/packages/reader-kit/src/rossi/rossi_reader_contract.ts` 1:1 with camelCase /
//! snake_case serde conventions from `20261230-r144_hel-nsh83-rust-skel.md`.

use serde::{Deserialize, Serialize};
use std::collections::HashSet;

pub const ROSSI_PREFETCH_FORWARD_WINDOW: usize = 8;
pub const ROSSI_PREFETCH_BACKWARD_WINDOW: usize = 4;
pub const ROSSI_PREFETCH_MAX_ONLINE_CONCURRENCY: usize = 3;

pub const ROSSI_ZOOM_MIN: f64 = 0.5;
pub const ROSSI_ZOOM_MAX: f64 = 8.0;
pub const ROSSI_ZOOM_DEFAULT: f64 = 1.0;

pub const ROSSI_DEFAULT_ESTIMATED_PAGE_HEIGHT: f64 = 720.0;
pub const ROSSI_DEFAULT_PAGE_GAP: f64 = 8.0;
pub const ROSSI_DEFAULT_VIEWPORT_HEIGHT: f64 = 800.0;

/// Clamps a signed page index into `[0, total_pages - 1]`; returns `0` when `total_pages <= 0`.
pub fn clamp_rossi_page_index(index: isize, total_pages: isize) -> usize {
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

/// Rounds zoom to 2 decimal places and clamps to `[min, max]`; non-finite inputs fall back to `ROSSI_ZOOM_DEFAULT`.
pub fn clamp_rossi_zoom(zoom: f64, min: f64, max: f64) -> f64 {
    if !zoom.is_finite() {
        return ROSSI_ZOOM_DEFAULT;
    }
    let lo = if min.is_finite() { min } else { ROSSI_ZOOM_MIN };
    let hi = if max.is_finite() { max } else { ROSSI_ZOOM_MAX };
    let (lo, hi) = if lo <= hi { (lo, hi) } else { (hi, lo) };
    let rounded = (zoom * 100.0).round() / 100.0;
    rounded.clamp(lo, hi)
}

/// Normalizes rotation degrees to `[0, 359]` via `rem_euclid(360)`, eliminating negatives and `-0.0`.
pub fn normalize_rossi_rotation_deg(deg: f64) -> i32 {
    if !deg.is_finite() {
        return 0;
    }
    (deg.round() as i64).rem_euclid(360) as i32
}

#[derive(Debug, Clone, Copy, Default, PartialEq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct PageDimensions {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub width: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub height: Option<f64>,
}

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

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct VirtualizedViewportResult {
    pub start_index: usize,
    /// Sentinel `-1` when `pages` is empty, matching TS `endIndex: -1`.
    pub end_index: isize,
    pub visible_indices: Vec<usize>,
    pub total_height: f64,
    pub offset_top_px: f64,
    pub offset_bottom_px: f64,
    pub heights: Vec<f64>,
}

/// `#1` Pure function: computes the virtualized viewport slice for vertical/webtoon reading
/// using monotonic binary search (`partition_point`) with full NaN/Inf/negative sanitization.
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
    let safe_scroll_y = if scroll_y.is_finite() {
        scroll_y.max(0.0)
    } else {
        0.0
    };
    let width_ref = options
        .viewport_width
        .filter(|&w| w.is_finite() && w > 0.0);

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

    // Monotonic binary search on `bottoms` for the first page whose bottom >= min_visible_y.
    let start_index = bottoms
        .partition_point(|&bottom| bottom < min_visible_y)
        .min(count - 1);

    // Monotonic binary search on `tops` for the last page whose top <= max_visible_y.
    let end_exclusive = tops.partition_point(|&top| top <= max_visible_y);
    let end_idx = end_exclusive
        .saturating_sub(1)
        .max(start_index)
        .min(count - 1);

    let visible_indices: Vec<usize> = (start_index..=end_idx).collect();
    let offset_top_px = tops[start_index];
    let offset_bottom_px = (total_height - bottoms[end_idx]).max(0.0);

    VirtualizedViewportResult {
        start_index,
        end_index: end_idx as isize,
        visible_indices,
        total_height,
        offset_top_px,
        offset_bottom_px,
        heights,
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum PrefetchDirection {
    Current,
    Forward,
    Backward,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PrefetchTask {
    pub page_index: usize,
    pub direction: PrefetchDirection,
    pub distance: usize,
    pub priority: usize,
    pub epoch: i64,
}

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

/// `#2` Pure function: interleaved neighbor prefetch schedule aligned with Rossi `PrefetchHub`
/// (`FORWARD = 8`, `BACKWARD = 4`), forwarding `epoch` onto every scheduled task.
pub fn compute_prefetch_window(
    current_index: isize,
    total_pages: isize,
    options: PrefetchWindowOptions,
) -> Vec<PrefetchTask> {
    if total_pages <= 0 {
        return Vec::new();
    }
    let total = total_pages as usize;
    let current = clamp_rossi_page_index(current_index, total_pages);
    let forward_window = options
        .forward_window
        .unwrap_or(ROSSI_PREFETCH_FORWARD_WINDOW);
    let backward_window = options
        .backward_window
        .unwrap_or(ROSSI_PREFETCH_BACKWARD_WINDOW);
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

/// `#3` Pure function: deduplicates against `(epoch, page_index)` and caps batch size at `max_concurrency`.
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

/// Companion pure check: returns `true` if an async prefetch result belongs to an outdated epoch.
#[inline]
pub const fn is_stale_prefetch_result(result_epoch: i64, current_epoch: i64) -> bool {
    result_epoch != current_epoch
}

/// `#5` Pure function: resolves visible spread page indices (at most 2) for single/double-page and RTL modes.
pub fn resolve_visible_spread_indices(
    current_index: isize,
    total_pages: isize,
    double_page: bool,
    rtl: bool,
) -> Vec<usize> {
    if total_pages <= 0 {
        return Vec::new();
    }
    let total = total_pages as usize;
    let current = clamp_rossi_page_index(current_index, total_pages);
    if !double_page || total == 1 {
        return vec![current];
    }
    let pair_start = if current % 2 == 0 {
        current
    } else {
        current - 1
    };
    let mut indices = if pair_start + 1 < total {
        vec![pair_start, pair_start + 1]
    } else {
        vec![pair_start]
    };
    if rtl {
        indices.reverse();
    }
    indices
}

#[cfg(test)]
mod nsh83_boundary_tests {
    use super::*;
    use std::collections::HashSet;

    // ── 叶节点归一化边界 ──────────────────────────────────────────────
    #[test]
    fn leaf_normalizers_empty_and_non_finite_matrix() {
        assert_eq!(clamp_rossi_page_index(0, 0), 0);
        assert_eq!(clamp_rossi_page_index(5, -4), 0);
        assert_eq!(clamp_rossi_page_index(-1, 1), 0);
        assert_eq!(clamp_rossi_page_index(100, 1), 0);
        assert_eq!(clamp_rossi_page_index(-3, 10), 0);
        assert_eq!(clamp_rossi_page_index(99, 10), 9);

        for non_finite in [f64::NAN, f64::INFINITY, f64::NEG_INFINITY] {
            assert_eq!(
                clamp_rossi_zoom(non_finite, ROSSI_ZOOM_MIN, ROSSI_ZOOM_MAX),
                ROSSI_ZOOM_DEFAULT
            );
            assert_eq!(normalize_rossi_rotation_deg(non_finite), 0);
        }
        assert_eq!(clamp_rossi_zoom(0.1, ROSSI_ZOOM_MIN, ROSSI_ZOOM_MAX), 0.5);
        assert_eq!(clamp_rossi_zoom(1.236, ROSSI_ZOOM_MIN, ROSSI_ZOOM_MAX), 1.24);
        assert_eq!(clamp_rossi_zoom(12.0, ROSSI_ZOOM_MIN, ROSSI_ZOOM_MAX), 8.0);

        assert_eq!(normalize_rossi_rotation_deg(-0.0), 0);
        assert_eq!(normalize_rossi_rotation_deg(-90.0), 270);
        assert_eq!(normalize_rossi_rotation_deg(-450.0), 270);
        assert_eq!(normalize_rossi_rotation_deg(360.0), 0);
        assert_eq!(normalize_rossi_rotation_deg(720.0), 0);
    }

    // ── #1 compute_virtualized_viewport 边界 ─────────────────────────
    #[test]
    fn viewport_empty_returns_sentinel_end_index() {
        let res = compute_virtualized_viewport(
            &[],
            f64::NAN,
            0.0,
            &VirtualizedViewportOptions {
                overscan_px: Some(f64::INFINITY),
                page_gap_px: Some(-20.0),
                estimated_page_height: Some(f64::NAN),
                viewport_width: Some(f64::NEG_INFINITY),
            },
        );
        assert_eq!(res.start_index, 0);
        assert_eq!(res.end_index, -1);
        assert!(res.visible_indices.is_empty());
        assert!(res.heights.is_empty());
        assert_eq!(res.total_height, 0.0);
        assert_eq!(res.offset_top_px, 0.0);
        assert_eq!(res.offset_bottom_px, 0.0);
    }

    #[test]
    fn viewport_aspect_ratio_and_estimated_height_slice() {
        let pages = vec![
            PageDimensions {
                width: Some(1000.0),
                height: Some(2000.0),
            },
            PageDimensions {
                width: None,
                height: None,
            },
            PageDimensions {
                width: None,
                height: Some(500.0),
            },
        ];
        let opts = VirtualizedViewportOptions {
            overscan_px: Some(0.0),
            page_gap_px: Some(10.0),
            estimated_page_height: Some(720.0),
            viewport_width: Some(500.0),
        };
        let res = compute_virtualized_viewport(&pages, 0.0, 1100.0, &opts);
        assert_eq!(res.heights, vec![1000.0, 720.0, 500.0]);
        assert_eq!(res.total_height, 2240.0);
        assert_eq!(res.start_index, 0);
        assert!(res.end_index >= 1);
    }

    #[test]
    fn viewport_overscan_modes_and_extreme_scroll() {
        // 5 页等高 500px，gap = 10px -> total_height = 5*500 + 4*10 = 2540
        let pages: Vec<PageDimensions> = (0..5)
            .map(|_| PageDimensions {
                width: None,
                height: Some(500.0),
            })
            .collect();

        // 1) overscan = 0，位于第 2 页中部
        let zero_os = compute_virtualized_viewport(
            &pages,
            1020.0,
            500.0,
            &VirtualizedViewportOptions {
                overscan_px: Some(0.0),
                page_gap_px: Some(10.0),
                ..Default::default()
            },
        );
        assert_eq!(zero_os.total_height, 2540.0);
        assert_eq!(zero_os.start_index, 2);
        assert_eq!(zero_os.end_index, 2);
        assert_eq!(zero_os.visible_indices, vec![2]);
        assert!(zero_os.offset_top_px > 0.0);
        assert!(zero_os.offset_bottom_px > 0.0);

        // 2) 负 overscan 等价于 0.0
        let neg_os = compute_virtualized_viewport(
            &pages,
            1020.0,
            500.0,
            &VirtualizedViewportOptions {
                overscan_px: Some(-200.0),
                page_gap_px: Some(10.0),
                ..Default::default()
            },
        );
        assert_eq!(neg_os.visible_indices, zero_os.visible_indices);
        assert_eq!(neg_os.offset_top_px, zero_os.offset_top_px);
        assert_eq!(neg_os.offset_bottom_px, zero_os.offset_bottom_px);

        // 3) 默认 overscan（None -> round(safe_vh * 0.75) = 375）应向前后扩张
        let default_os = compute_virtualized_viewport(
            &pages,
            1020.0,
            500.0,
            &VirtualizedViewportOptions {
                overscan_px: None,
                page_gap_px: Some(10.0),
                ..Default::default()
            },
        );
        assert!(default_os.start_index <= 1);
        assert!(default_os.end_index >= 3);

        // 4) 超大 overscan 覆盖整卷 -> offset_top/bottom 归零
        let huge_os = compute_virtualized_viewport(
            &pages,
            1020.0,
            500.0,
            &VirtualizedViewportOptions {
                overscan_px: Some(10_000.0),
                page_gap_px: Some(10.0),
                ..Default::default()
            },
        );
        assert_eq!(huge_os.start_index, 0);
        assert_eq!(huge_os.end_index, 4);
        assert_eq!(huge_os.offset_top_px, 0.0);
        assert_eq!(huge_os.offset_bottom_px, 0.0);

        // 5) 负滚动与滚出底部边界：结果始终有限且索引合法
        for sy in [-500.0, 99_999.0] {
            let edge = compute_virtualized_viewport(
                &pages,
                sy,
                500.0,
                &VirtualizedViewportOptions::default(),
            );
            assert!(edge.total_height.is_finite());
            assert!(edge.offset_top_px.is_finite() && edge.offset_top_px >= 0.0);
            assert!(edge.offset_bottom_px.is_finite() && edge.offset_bottom_px >= 0.0);
            assert!(edge.end_index >= 0 && (edge.end_index as usize) < pages.len());
        }
    }

    #[test]
    fn viewport_sanitizes_nan_and_negative_dimensions() {
        let pages = vec![
            PageDimensions {
                width: Some(f64::NAN),
                height: Some(f64::INFINITY),
            },
            PageDimensions {
                width: Some(-100.0),
                height: Some(-50.0),
            },
            PageDimensions {
                width: Some(0.0),
                height: Some(0.0),
            },
        ];
        let res = compute_virtualized_viewport(
            &pages,
            f64::NAN,
            f64::NEG_INFINITY,
            &VirtualizedViewportOptions {
                overscan_px: Some(0.0),
                page_gap_px: Some(-5.0),
                estimated_page_height: Some(10.0), // 下限钳到 >= 40.0
                viewport_width: Some(f64::NAN),
            },
        );
        assert_eq!(res.heights.len(), 3);
        assert!(res.heights.iter().all(|h| h.is_finite() && *h >= 40.0));
        assert!(res.total_height.is_finite() && res.total_height > 0.0);
        assert!(res.offset_top_px.is_finite() && res.offset_bottom_px.is_finite());
    }

    // ── #2 compute_prefetch_window 边界 ──────────────────────────────
    #[test]
    fn prefetch_window_empty_zero_windows_and_epoch_propagation() {
        assert!(compute_prefetch_window(0, 0, PrefetchWindowOptions::default()).is_empty());
        assert!(compute_prefetch_window(2, -5, PrefetchWindowOptions::default()).is_empty());

        let none_window = compute_prefetch_window(
            3,
            10,
            PrefetchWindowOptions {
                forward_window: Some(0),
                backward_window: Some(0),
                epoch: Some(42),
                include_current: Some(false),
            },
        );
        assert!(none_window.is_empty());

        // 越界 current_index (-3 -> 0) 与负 epoch 透传
        let clamped_low = compute_prefetch_window(
            -3,
            5,
            PrefetchWindowOptions {
                forward_window: Some(2),
                backward_window: Some(2),
                epoch: Some(-1),
                include_current: Some(true),
            },
        );
        let pages: Vec<usize> = clamped_low.iter().map(|t| t.page_index).collect();
        assert_eq!(pages, vec![0, 1, 2]);
        assert!(clamped_low.iter().all(|t| t.epoch == -1));
    }

    #[test]
    fn prefetch_window_interleaves_and_default_asymmetric_cap() {
        let interleaved = compute_prefetch_window(
            2,
            6,
            PrefetchWindowOptions {
                forward_window: Some(2),
                backward_window: Some(2),
                epoch: Some(7),
                include_current: Some(true),
            },
        );
        let pairs: Vec<(usize, PrefetchDirection, usize)> = interleaved
            .iter()
            .map(|t| (t.page_index, t.direction, t.priority))
            .collect();
        assert_eq!(
            pairs,
            vec![
                (2, PrefetchDirection::Current, 0),
                (3, PrefetchDirection::Forward, 1),
                (1, PrefetchDirection::Backward, 2),
                (4, PrefetchDirection::Forward, 3),
                (0, PrefetchDirection::Backward, 4),
            ]
        );
        assert!(interleaved.iter().all(|t| t.epoch == 7));

        // 中央页默认前 8 / 后 4，共 1 + 8 + 4 = 13（不含重复）
        let tasks = compute_prefetch_window(
            10,
            30,
            PrefetchWindowOptions {
                epoch: Some(9),
                include_current: Some(true),
                ..Default::default()
            },
        );
        assert_eq!(
            tasks.len(),
            1 + ROSSI_PREFETCH_FORWARD_WINDOW + ROSSI_PREFETCH_BACKWARD_WINDOW
        );
        assert_eq!(tasks[0].direction, PrefetchDirection::Current);
        assert_eq!(tasks[0].priority, 0);
        // 优先级严格递增 0..tasks.len()
        for (i, t) in tasks.iter().enumerate() {
            assert_eq!(t.priority, i);
            assert_eq!(t.epoch, 9);
        }
    }

    // ── #3 select_next_prefetch_batch + is_stale_prefetch_result 边界 ─
    #[test]
    fn prefetch_batch_empty_zero_cap_and_epoch_isolation() {
        let requested = HashSet::new();
        assert!(select_next_prefetch_batch(&[], &requested, 3).is_empty());

        let tasks = compute_prefetch_window(
            0,
            6,
            PrefetchWindowOptions {
                epoch: Some(5),
                include_current: Some(true),
                ..Default::default()
            },
        );
        assert!(select_next_prefetch_batch(&tasks, &requested, 0).is_empty());

        // 不同 epoch 的同 page_index 不得被误去重
        let mut cross_epoch = HashSet::new();
        cross_epoch.insert((4, 0));
        cross_epoch.insert((6, 1));
        let batch = select_next_prefetch_batch(&tasks, &cross_epoch, 2);
        let picked: Vec<(i64, usize)> = batch.iter().map(|t| (t.epoch, t.page_index)).collect();
        assert_eq!(picked, vec![(5, 0), (5, 1)]);

        // 同 epoch 去重与并发上限
        let mut same_epoch = HashSet::new();
        same_epoch.insert((5, 0));
        same_epoch.insert((5, 1));
        let deduped = select_next_prefetch_batch(&tasks, &same_epoch, 3);
        let idxs: Vec<usize> = deduped.iter().map(|t| t.page_index).collect();
        assert_eq!(idxs, vec![2, 3, 4]);

        // 全部命中当前 epoch -> 空批次
        let all_done: HashSet<(i64, usize)> =
            tasks.iter().map(|t| (t.epoch, t.page_index)).collect();
        assert!(
            select_next_prefetch_batch(&tasks, &all_done, ROSSI_PREFETCH_MAX_ONLINE_CONCURRENCY)
                .is_empty()
        );

        // 过期代际判定矩阵
        assert!(is_stale_prefetch_result(4, 5));
        assert!(is_stale_prefetch_result(6, 5));
        assert!(is_stale_prefetch_result(-1, 0));
        assert!(!is_stale_prefetch_result(5, 5));
        assert!(!is_stale_prefetch_result(0, 0));
    }

    // ── #5 resolve_visible_spread_indices 边界 ───────────────────────
    #[test]
    fn spread_indices_empty_single_clamped_tail_and_rtl() {
        // 空集合 / 负页数
        assert_eq!(
            resolve_visible_spread_indices(0, 0, false, false),
            Vec::<usize>::new()
        );
        assert_eq!(
            resolve_visible_spread_indices(0, -3, true, true),
            Vec::<usize>::new()
        );

        // 单页册无论单双页、LTR/RTL 都仅返回 [0]
        for double_page in [false, true] {
            for rtl in [false, true] {
                assert_eq!(resolve_visible_spread_indices(0, 1, double_page, rtl), vec![0]);
                assert_eq!(resolve_visible_spread_indices(5, 1, double_page, rtl), vec![0]);
            }
        }

        // 单页模式
        assert_eq!(resolve_visible_spread_indices(3, 10, false, false), vec![3]);
        assert_eq!(resolve_visible_spread_indices(3, 10, false, true), vec![3]);

        // 偶数/奇数索引对齐 + RTL 反转
        assert_eq!(resolve_visible_spread_indices(2, 10, true, false), vec![2, 3]);
        assert_eq!(resolve_visible_spread_indices(2, 10, true, true), vec![3, 2]);
        assert_eq!(resolve_visible_spread_indices(3, 10, true, false), vec![2, 3]);
        assert_eq!(resolve_visible_spread_indices(3, 10, true, true), vec![3, 2]);

        // 越界钳位 + 奇数总页数尾页孤页
        assert_eq!(resolve_visible_spread_indices(-10, 5, true, false), vec![0, 1]);
        assert_eq!(resolve_visible_spread_indices(-10, 5, true, true), vec![1, 0]);
        assert_eq!(resolve_visible_spread_indices(999, 5, true, false), vec![4]);
        assert_eq!(resolve_visible_spread_indices(999, 5, true, true), vec![4]);
    }
}
