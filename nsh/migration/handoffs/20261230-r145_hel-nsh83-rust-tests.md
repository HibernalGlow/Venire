# V29-R145-HEL-NSH83-RUST-TESTS — Top-5 纯函数边界 `#[test]` 矩阵

- **任务编号**：V29-R145-HEL-NSH83-RUST-TESTS（只读规划，直接落盘，供宿主机 AGY 兜底编译/验证）
- **上游输入**：`nsh/migration/handoffs/20261230-r144_hel-nsh83-rust-skel.md`（前 150 行骨架与契约）
- **目标 Crate 归属**：
  - `rossi_reader_nshm`：叶节点归一化、`#1 compute_virtualized_viewport`、`#2 compute_prefetch_window`、`#3 select_next_prefetch_batch` + `is_stale_prefetch_result`、`#5 resolve_visible_spread_indices`
  - `venire_state_core`：`#4 update_zoom_pan_isolated`
- **约束核对**：未调用 `run_command` / `grep_search` / `list_dir`；未修改 `vendor/`、`App.tsx`（保持 448 行 <= 600）、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`；仅新增本 handoff 文件。

---

## 1. 边界覆盖矩阵（5 候选 × 5 维度）

| 候选函数 | 空数组 / `total <= 0` | `NaN` / `Inf` / 负值 | `RTL` / 单双页尾页 | `overscan` / 视口边界 | `epoch` / 代际与并发 |
| --- | --- | --- | --- | --- | --- |
| 叶节点归一化 | `clamp_rossi_page_index(5, 0) == 0`、`(-1, -5) == 0` | `zoom: NaN/±Inf -> 1.0`；`rot: NaN/±Inf/-0.0 -> 0` | — | — | — |
| `#1 compute_virtualized_viewport` | `pages = []` -> `end_index: -1`、`total_height: 0.0`、`visible_indices: []`、`heights: []` | `viewport_height`/`scroll_y`/`gap`/`estimated`/`width`/`height` 非有限值与负值安全回退 | N/A（垂直长卷无 RTL 索引反转，保留单调 `tops`） | `overscan_px: None`（默认 `0.75 * safe_vh`）、`Some(0.0)`、`Some(-50.0)`（钳为 `0.0`）、超大覆盖全卷、`scroll_y < 0` 与滚到底部后 | N/A（无状态几何计算） |
| `#2 compute_prefetch_window` | `total_pages == 0` / `-3` -> `vec![]` | `current_index < 0` 或 `>= total_pages` 钳位；`fwd=0, bwd=0, include_current=false` -> `vec![]` | N/A（按逻辑页序前后交错） | 默认 `fwd=8 / bwd=4` 边界截断 | `epoch: Some(7)` 全量透传、`Some(-1)` 透传、`None` 默认一致性 |
| `#3 select_next_prefetch_batch` + `is_stale_prefetch_result` | `tasks = []` -> `vec![]` | `max_concurrency == 0` -> `vec![]`；全部命中 `requested` -> `vec![]` | N/A | N/A | 同 `page_index` 不同 `epoch` 不得误去重；`is_stale_prefetch_result` 覆盖相等/旧/新/负代际 |
| `#4 update_zoom_pan_isolated` | 空补丁 `ZoomPanPatch::default()` 仍保持 `chrome_revision` 不变且 `transform_revision + 1` | `zoom: NaN/±Inf -> 1.0`；`pan_x/pan_y: NaN/±Inf` 保留旧值；`rotation_deg: NaN/±Inf/-0.0 -> 0` | N/A（旋转角走 `rem_euclid(360)` 归一化） | `zoom` 极值钳位 `[0.5, 8.0]` 与两位小数四舍五入 | `epoch`、`page_index`、`total_pages` 不可变透传；`serde` 相邻标签往返 |
| `#5 resolve_visible_spread_indices` | `total_pages == 0` / `-3` -> `vec![]` | `current_index = -10` / `999` 钳位到 `[0, total-1]` | 单页/双页偶奇对齐、尾页孤页、`rtl = true` 反转返回新 `Vec` | `total_pages == 1` 双页模式下仍只返回 `[0]` | N/A（纯索引映射） |

---

## 2. `rossi_reader_nshm` 边界 `#[test]` 代码块

```rust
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

        for non_finite in [f64::NAN, f64::INFINITY, f64::NEG_INFINITY] {
            assert_eq!(clamp_rossi_zoom(non_finite, ROSSI_ZOOM_MIN, ROSSI_ZOOM_MAX), ROSSI_ZOOM_DEFAULT);
            assert_eq!(normalize_rossi_rotation_deg(non_finite), 0);
        }
        assert_eq!(normalize_rossi_rotation_deg(-0.0), 0);
        assert_eq!(normalize_rossi_rotation_deg(-450.0), 270);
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
    fn viewport_overscan_modes_and_extreme_scroll() {
        // 5 页等高 500px，gap = 10px -> total_height = 5*500 + 4*10 = 2540
        let pages: Vec<PageDimensions> = (0..5)
            .map(|_| PageDimensions { width: None, height: Some(500.0) })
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
            let edge = compute_virtualized_viewport(&pages, sy, 500.0, &VirtualizedViewportOptions::default());
            assert!(edge.total_height.is_finite());
            assert!(edge.offset_top_px.is_finite() && edge.offset_top_px >= 0.0);
            assert!(edge.offset_bottom_px.is_finite() && edge.offset_bottom_px >= 0.0);
            assert!(edge.end_index >= 0 && (edge.end_index as usize) < pages.len());
        }
    }

    #[test]
    fn viewport_sanitizes_nan_and_negative_dimensions() {
        let pages = vec![
            PageDimensions { width: Some(f64::NAN), height: Some(f64::INFINITY) },
            PageDimensions { width: Some(-100.0), height: Some(-50.0) },
            PageDimensions { width: Some(0.0), height: Some(0.0) },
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
    fn prefetch_window_default_asymmetric_cap_and_order() {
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
        assert_eq!(tasks.len(), 1 + ROSSI_PREFETCH_FORWARD_WINDOW + ROSSI_PREFETCH_BACKWARD_WINDOW);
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
            PrefetchWindowOptions { epoch: Some(5), include_current: Some(true), ..Default::default() },
        );
        assert!(select_next_prefetch_batch(&tasks, &requested, 0).is_empty());

        // 不同 epoch 的同 page_index 不得被误去重
        let mut cross_epoch = HashSet::new();
        cross_epoch.insert((4, 0));
        cross_epoch.insert((6, 1));
        let batch = select_next_prefetch_batch(&tasks, &cross_epoch, 2);
        let picked: Vec<(i64, usize)> = batch.iter().map(|t| (t.epoch, t.page_index)).collect();
        assert_eq!(picked, vec![(5, 0), (5, 1)]);

        // 全部命中当前 epoch -> 空批次
        let all_done: HashSet<(i64, usize)> = tasks.iter().map(|t| (t.epoch, t.page_index)).collect();
        assert!(select_next_prefetch_batch(&tasks, &all_done, ROSSI_PREFETCH_MAX_ONLINE_CONCURRENCY).is_empty());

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
        assert_eq!(resolve_visible_spread_indices(0, 0, false, false), Vec::<usize>::new());
        assert_eq!(resolve_visible_spread_indices(0, -3, true, true), Vec::<usize>::new());

        // 单页册无论单双页、LTR/RTL 都仅返回 [0]
        for double_page in [false, true] {
            for rtl in [false, true] {
                assert_eq!(resolve_visible_spread_indices(0, 1, double_page, rtl), vec![0]);
                assert_eq!(resolve_visible_spread_indices(5, 1, double_page, rtl), vec![0]);
            }
        }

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
```

---

## 3. `venire_state_core` 边界 `#[test]` 代码块

```rust
#[cfg(test)]
mod nsh83_transform_boundary_tests {
    use super::*;

    fn sample_state() -> ReaderIsolatedState {
        ReaderIsolatedState {
            page_index: 4,
            total_pages: 20,
            epoch: 7,
            transform: ZoomPanTransform {
                zoom: 1.5,
                pan_x: 12.0,
                pan_y: -8.0,
                rotation_deg: 90,
            },
            chrome_revision: 11,
            transform_revision: 3,
        }
    }

    // ── #4 update_zoom_pan_isolated 边界 ─────────────────────────────
    #[test]
    fn zoom_pan_handles_nan_inf_negative_zero_and_empty_patch() {
        let base = sample_state();

        // 空补丁：字段保留，chrome_revision 不变，transform_revision + 1
        let noop = update_zoom_pan_isolated(&base, ZoomPanPatch::default());
        assert_eq!(noop.transform, base.transform);
        assert_eq!(noop.chrome_revision, base.chrome_revision);
        assert_eq!(noop.transform_revision, base.transform_revision + 1);
        assert_eq!(noop.epoch, base.epoch);
        assert_eq!(noop.page_index, base.page_index);
        assert_eq!(noop.total_pages, base.total_pages);

        // 全非有限值：zoom 回退默认 1.0，pan 保留旧值，rotation_deg 回退 0
        for bad in [f64::NAN, f64::INFINITY, f64::NEG_INFINITY] {
            let next = update_zoom_pan_isolated(
                &base,
                ZoomPanPatch {
                    zoom: Some(bad),
                    pan_x: Some(bad),
                    pan_y: Some(bad),
                    rotation_deg: Some(bad),
                },
            );
            assert_eq!(next.transform.zoom, 1.0);
            assert_eq!(next.transform.pan_x, 12.0);
            assert_eq!(next.transform.pan_y, -8.0);
            assert_eq!(next.transform.rotation_deg, 0);
            assert_eq!(next.chrome_revision, 11);
            assert_eq!(next.transform_revision, 4);
        }

        // -0.0 旋转角与极值缩放钳位
        let clamped = update_zoom_pan_isolated(
            &base,
            ZoomPanPatch {
                zoom: Some(99.0),
                pan_x: Some(0.0),
                pan_y: Some(-0.0),
                rotation_deg: Some(-0.0),
            },
        );
        assert_eq!(clamped.transform.zoom, 8.0);
        assert_eq!(clamped.transform.rotation_deg, 0);
        assert_eq!(clamped.chrome_revision, 11);
    }

    #[test]
    fn reader_transform_event_serde_adjacent_tag_roundtrip() {
        let ev = ReaderTransformEvent::UpdateZoomPan(ZoomPanPatch {
            zoom: Some(2.25),
            pan_x: None,
            pan_y: Some(-16.0),
            rotation_deg: None,
        });
        let json = serde_json::to_value(&ev).expect("serialize ReaderTransformEvent");
        assert_eq!(json["type"], "update_zoom_pan");
        assert_eq!(json["payload"]["zoom"], 2.25);
        assert_eq!(json["payload"]["panY"], -16.0);
        assert!(json["payload"].get("panX").is_none());
        assert!(json["payload"].get("rotationDeg").is_none());

        let decoded: ReaderTransformEvent = serde_json::from_value(json).expect("deserialize");
        assert_eq!(decoded, ev);
    }
}
```

---

## 4. 宿主机 AGY 执行清单

1. **挂载目标**：在 `Neon` 完成 5 个函数体替换 `todo!()` 后，将第 2、3 节分别并入 `rossi_reader_nshm` 与 `venire_state_core` 对应模块的 `#[cfg(test)]`。
2. **执行命令**（严格卸载到外置 SSD）：
   - `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test -p rossi_reader_nshm nsh83_boundary_tests`
   - `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test -p venire_state_core nsh83_transform_boundary_tests`
3. **不变量复核**：确认 `App.tsx` 行数仍 `<= 600`（当前 `448`），未改动 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`。
