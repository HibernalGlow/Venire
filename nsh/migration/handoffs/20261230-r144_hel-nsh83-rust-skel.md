# V29-R144-HEL-NSH83-RUST-SKEL — Top-5 纯函数 Rust 骨架、`serde` 约定与 `cargo test` 蓝图

- **任务编号**：V29-R144-HEL-NSH83-RUST-SKEL（只读规划，供 `10:57` 后 `Neon` 施工）
- **上游输入**：
  - `nsh/migration/handoffs/20261230-r143_hel-nsh83-sink-audit.md`
  - `nsh/packages/reader-kit/src/rossi/rossi_reader_contract.ts`（第 1–180 行及完整契约常量/类型）
- **目标 Crate 归属**：
  - `rossi_reader_nshm`：叶节点归一化工具、#1 `compute_virtualized_viewport`、#2 `compute_prefetch_window`、#3 `select_next_prefetch_batch`（含 `is_stale_prefetch_result`）、#5 `resolve_visible_spread_indices`
  - `venire_state_core`（Crux `Event -> Model -> Effect -> ViewModel`）：#4 `update_zoom_pan_isolated`（也可按需再导出 #5）
- **约束核对**：未调用 `run_command` / `grep_search`；未修改 `vendor/`、`App.tsx`（保持 448 行 <= 600）、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`；仅新增本 handoff 文件。

---

## 1. 统一 `serde` Tag 与字段命名约定

为了与 TS 侧 `rossi_reader_contract.ts` 保持 1:1 零胶水对齐，跨 FFI / JSON 边界统一采用以下约定：

| 类别 | 属性约定 | 说明 |
| --- | --- | --- |
| 数据结构体（Struct） | `#[serde(rename_all = "camelCase")]` | 字段名与 TS 接口完全一致（如 `pageIndex`、`totalHeight`、`chromeRevision`） |
| 可选入参结构体（Options / Patch） | `#[serde(default, rename_all = "camelCase")]` | 支持 TS 传入 `{}` 或部分字段对象 |
| 可选出参字段（`Option<T>`） | `#[serde(skip_serializing_if = "Option::is_none")]` | 避免把 `undefined` 序列化为 `null` 破坏 TS 可选字段判断 |
| 纯字符串枚举（如方向、模式） | `#[serde(rename_all = "snake_case")]` | 匹配 `"current" \| "forward" \| "backward"`、`"fit_width"` 等字面量 |
| Crux 事件/指令枚举（带载荷） | `#[serde(tag = "type", content = "payload", rename_all = "snake_case")]` | 相邻标签（adjacently tagged），便于 TS 侧 `switch (event.type)` 穷尽校验 |
| 空集合哨兵索引（`endIndex`） | `isize`（空输入返回 `-1`） | 严格对齐 TS `endIndex: -1`，禁止改用 `usize::MAX` |
| 预取去重键 | Rust 内部 `(i64, usize)` | 规避 `"${epoch}:${pageIndex}"` 字符串分配；仅在 JSON 入口解析 `"epoch:pageIndex"` |

---

## 2. 共享常量与伴生叶节点纯函数（`rossi_reader_nshm::normalize`）

```rust
pub const ROSSI_PREFETCH_FORWARD_WINDOW: usize = 8;
pub const ROSSI_PREFETCH_BACKWARD_WINDOW: usize = 4;
pub const ROSSI_PREFETCH_MAX_ONLINE_CONCURRENCY: usize = 3;

pub const ROSSI_ZOOM_MIN: f64 = 0.5;
pub const ROSSI_ZOOM_MAX: f64 = 8.0;
pub const ROSSI_ZOOM_DEFAULT: f64 = 1.0;

pub const ROSSI_DEFAULT_ESTIMATED_PAGE_HEIGHT: f64 = 720.0;
pub const ROSSI_DEFAULT_PAGE_GAP: f64 = 8.0;
pub const ROSSI_DEFAULT_VIEWPORT_HEIGHT: f64 = 800.0;

/// 对齐 TS `clampRossiPageIndex(index, totalPages)`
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

/// 对齐 TS `clampRossiZoom(zoom, min, max)`；非有限值回退 `ROSSI_ZOOM_DEFAULT`
pub fn clamp_rossi_zoom(zoom: f64, min: f64, max: f64) -> f64 {
    if !zoom.is_finite() {
        return ROSSI_ZOOM_DEFAULT;
    }
    let rounded = (zoom * 100.0).round() / 100.0;
    rounded.clamp(min, max)
}

/// 对齐 TS `normalizeRossiRotationDeg(deg)`；使用 `rem_euclid(360)` 消除负数与 `-0.0`
pub fn normalize_rossi_rotation_deg(deg: f64) -> i32 {
    if !deg.is_finite() {
        return 0;
    }
    (deg.round() as i64).rem_euclid(360) as i32
}
```

---

## 3. Top-5 可下沉纯函数 Rust 骨架

### 3.1 `#1` `compute_virtualized_viewport`（P0 · `rossi_reader_nshm::viewport`）

仅传递宽高标量切片 `PageDimensions`，避免跨 FFI 搬运 `src` / `tags` / `caption` 等冗余元数据。

```rust
use serde::{Deserialize, Serialize};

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
    /// 空输入时为 `-1`，对齐 TS `endIndex: -1`
    pub end_index: isize,
    pub visible_indices: Vec<usize>,
    pub total_height: f64,
    pub offset_top_px: f64,
    pub offset_bottom_px: f64,
    pub heights: Vec<f64>,
}

/// 纯函数：计算垂直/长卷阅读的虚拟化可视切片。
///
/// 实现要点：
/// 1. `pages.is_empty()` 直接返回 `end_index: -1`、`visible_indices: vec![]`、`heights: vec![]`。
/// 2. `gap = options.page_gap_px.unwrap_or(ROSSI_DEFAULT_PAGE_GAP).max(0.0)`
/// 3. `estimated = options.estimated_page_height.unwrap_or(ROSSI_DEFAULT_ESTIMATED_PAGE_HEIGHT).max(40.0)`
/// 4. `safe_vh = if viewport_height.is_finite() { viewport_height.max(1.0) } else { ROSSI_DEFAULT_VIEWPORT_HEIGHT }`
/// 5. `overscan = options.overscan_px.unwrap_or((safe_vh * 0.75).round()).max(0.0)`
/// 6. 定位 `start_index` 时推荐在单调递增的 `tops[i] + heights[i]` 上使用二分查找（`partition_point`）。
pub fn compute_virtualized_viewport(
    pages: &[PageDimensions],
    scroll_y: f64,
    viewport_height: f64,
    options: &VirtualizedViewportOptions,
) -> VirtualizedViewportResult {
    let _ = (pages, scroll_y, viewport_height, options);
    todo!("Neon 施工：填充高度累加、overscan 窗口与二分定位")
}
```

### 3.2 `#2` `compute_prefetch_window`（P0 · `rossi_reader_nshm::prefetch`）

```rust
use serde::{Deserialize, Serialize};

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

/// 纯函数：对齐 Rossi `PrefetchHub` 的前 `8` / 后 `4` 交错预取窗口。
///
/// `include_current == Some(true)` 时当前页占 `priority: 0`，其后按距离 `d = 1..=max(fwd, bwd)`
/// 先前向 (`current + d < total`) 后后向 (`current - d >= 0`) 依次递增分配优先级。
pub fn compute_prefetch_window(
    current_index: isize,
    total_pages: isize,
    options: PrefetchWindowOptions,
) -> Vec<PrefetchTask> {
    let _ = (current_index, total_pages, options);
    todo!("Neon 施工：填充交错调度逻辑")
}
```

### 3.3 `#3` `select_next_prefetch_batch` + `is_stale_prefetch_result`（P0 · `rossi_reader_nshm::prefetch`）

```rust
use std::collections::HashSet;

/// 纯函数：按 `(epoch, page_index)` 去重并限制并发上限（默认 `ROSSI_PREFETCH_MAX_ONLINE_CONCURRENCY = 3`）。
pub fn select_next_prefetch_batch(
    tasks: &[PrefetchTask],
    requested: &HashSet<(i64, usize)>,
    max_concurrency: usize,
) -> Vec<PrefetchTask> {
    let _ = (tasks, requested, max_concurrency);
    todo!("Neon 施工：跳过 requested 命中项，达到 max_concurrency 即停")
}

/// 伴生 1 行纯函数：判定异步预取结果是否属于过期代际。
#[inline]
pub const fn is_stale_prefetch_result(result_epoch: i64, current_epoch: i64) -> bool {
    result_epoch != current_epoch
}
```

### 3.4 `#4` `update_zoom_pan_isolated`（P1 · `venire_state_core::reader`）

```rust
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ZoomPanTransform {
    pub zoom: f64,
    pub pan_x: f64,
    pub pan_y: f64,
    pub rotation_deg: i32,
}

#[derive(Debug, Clone, Copy, Default, PartialEq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct ZoomPanPatch {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub zoom: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub pan_x: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub pan_y: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub rotation_deg: Option<f64>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ReaderIsolatedState {
    pub page_index: usize,
    pub total_pages: usize,
    pub epoch: i64,
    pub transform: ZoomPanTransform,
    pub chrome_revision: u64,
    pub transform_revision: u64,
}

/// Crux Reducer 事件骨架（相邻标签约定）
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "type", content = "payload", rename_all = "snake_case")]
pub enum ReaderTransformEvent {
    UpdateZoomPan(ZoomPanPatch),
}

/// 纯函数：不可变更新缩放/平移/旋转状态。
///
/// 核心不变量：必须保持 `chrome_revision` 不变，仅 `transform_revision += 1`。
/// 对 `pan_x` / `pan_y` 的非有限值（`NaN` / `Inf`）保留旧值。
pub fn update_zoom_pan_isolated(
    state: &ReaderIsolatedState,
    patch: ZoomPanPatch,
) -> ReaderIsolatedState {
    let _ = (state, patch);
    todo!("Neon 施工：应用 clamp_rossi_zoom / normalize_rossi_rotation_deg 并仅递增 transform_revision")
}
```

### 3.5 `#5` `resolve_visible_spread_indices`（P1 · `rossi_reader_nshm::spread`）

```rust
/// 纯函数：计算单/双页对开模式下的可见页码索引（最多 2 个元素）。
///
/// 规则：
/// - `total_pages <= 0` -> `vec![]`
/// - `!double_page || total_pages == 1` -> `vec![current]`
/// - `pair_start = if current % 2 == 0 { current } else { current - 1 }`
/// - 若 `pair_start + 1 < total_pages` 则 `[pair_start, pair_start + 1]`，否则 `[pair_start]`
/// - `rtl == true` 时反转返回新 `Vec`
pub fn resolve_visible_spread_indices(
    current_index: isize,
    total_pages: isize,
    double_page: bool,
    rtl: bool,
) -> Vec<usize> {
    let _ = (current_index, total_pages, double_page, rtl);
    todo!("Neon 施工：按单/双页与 RTL 规则返回索引")
}
```

---

## 4. 最小 `cargo test` 用例蓝图

建议 `Neon` 施工时优先补齐以下单元测试（在宿主机执行时务必设置 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target`）：

```rust
#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::HashSet;

    #[test]
    fn leaf_normalizers_handle_bounds_and_non_finite() {
        assert_eq!(clamp_rossi_page_index(-3, 10), 0);
        assert_eq!(clamp_rossi_page_index(99, 10), 9);
        assert_eq!(clamp_rossi_page_index(5, 0), 0);

        assert_eq!(clamp_rossi_zoom(f64::NAN, 0.5, 8.0), 1.0);
        assert_eq!(clamp_rossi_zoom(0.1, 0.5, 8.0), 0.5);
        assert_eq!(clamp_rossi_zoom(1.236, 0.5, 8.0), 1.24);
        assert_eq!(clamp_rossi_zoom(12.0, 0.5, 8.0), 8.0);

        assert_eq!(normalize_rossi_rotation_deg(-90.0), 270);
        assert_eq!(normalize_rossi_rotation_deg(360.0), 0);
        assert_eq!(normalize_rossi_rotation_deg(f64::INFINITY), 0);
    }

    #[test]
    fn virtualized_viewport_empty_and_aspect_ratio_slice() {
        let empty = compute_virtualized_viewport(&[], 0.0, 800.0, &VirtualizedViewportOptions::default());
        assert_eq!(empty.start_index, 0);
        assert_eq!(empty.end_index, -1);
        assert!(empty.visible_indices.is_empty());
        assert_eq!(empty.total_height, 0.0);

        let pages = vec![
            PageDimensions { width: Some(1000.0), height: Some(2000.0) },
            PageDimensions { width: None, height: None },
            PageDimensions { width: None, height: Some(500.0) },
        ];
        let opts = VirtualizedViewportOptions {
            overscan_px: Some(0.0),
            page_gap_px: Some(10.0),
            estimated_page_height: Some(720.0),
            viewport_width: Some(500.0),
        };
        let res = compute_virtualized_viewport(&pages, 0.0, 1100.0, &opts);
        // 预期 heights = [1000, 720, 500], total_height = 2240
        assert_eq!(res.heights, vec![1000.0, 720.0, 500.0]);
        assert_eq!(res.total_height, 2240.0);
        assert_eq!(res.start_index, 0);
        assert!(res.end_index >= 1);
    }

    #[test]
    fn prefetch_window_interleaves_and_respects_epoch() {
        let tasks = compute_prefetch_window(
            2,
            6,
            PrefetchWindowOptions {
                forward_window: Some(2),
                backward_window: Some(2),
                epoch: Some(7),
                include_current: Some(true),
            },
        );
        let pairs: Vec<(usize, PrefetchDirection, usize)> = tasks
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
        assert!(tasks.iter().all(|t| t.epoch == 7));
        assert!(compute_prefetch_window(0, 0, PrefetchWindowOptions::default()).is_empty());
    }

    #[test]
    fn select_next_prefetch_batch_dedups_and_caps_concurrency() {
        let tasks = compute_prefetch_window(
            0,
            10,
            PrefetchWindowOptions { epoch: Some(3), include_current: Some(true), ..Default::default() },
        );
        let mut requested = HashSet::new();
        requested.insert((3, 0));
        requested.insert((3, 1));
        let batch = select_next_prefetch_batch(&tasks, &requested, 3);
        let idxs: Vec<usize> = batch.iter().map(|t| t.page_index).collect();
        assert_eq!(idxs, vec![2, 3, 4]);
        assert!(is_stale_prefetch_result(2, 3));
        assert!(!is_stale_prefetch_result(3, 3));
    }

    #[test]
    fn update_zoom_pan_isolated_keeps_chrome_revision_unchanged() {
        let state = ReaderIsolatedState {
            page_index: 4,
            total_pages: 20,
            epoch: 1,
            transform: ZoomPanTransform { zoom: 1.0, pan_x: 12.0, pan_y: -5.0, rotation_deg: 0 },
            chrome_revision: 9,
            transform_revision: 3,
        };
        let next = update_zoom_pan_isolated(
            &state,
            ZoomPanPatch {
                zoom: Some(2.5),
                pan_x: Some(f64::NAN), // 非有限值应保留旧值 12.0
                pan_y: Some(24.0),
                rotation_deg: Some(-90.0),
            },
        );
        assert_eq!(next.chrome_revision, 9);
        assert_eq!(next.transform_revision, 4);
        assert_eq!(next.transform.zoom, 2.5);
        assert_eq!(next.transform.pan_x, 12.0);
        assert_eq!(next.transform.pan_y, 24.0);
        assert_eq!(next.transform.rotation_deg, 270);
    }

    #[test]
    fn resolve_spread_indices_covers_single_double_tail_and_rtl() {
        assert_eq!(resolve_visible_spread_indices(0, 0, true, false), Vec::<usize>::new());
        assert_eq!(resolve_visible_spread_indices(3, 10, false, false), vec![3]);
        assert_eq!(resolve_visible_spread_indices(3, 10, true, false), vec![2, 3]);
        assert_eq!(resolve_visible_spread_indices(3, 10, true, true), vec![3, 2]);
        assert_eq!(resolve_visible_spread_indices(4, 5, true, true), vec![4]);
    }
}
```
