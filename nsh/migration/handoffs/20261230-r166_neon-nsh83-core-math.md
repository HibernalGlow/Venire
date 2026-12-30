# V29-R166-NEON-NSH83-CORE-MATH — `venire-reader` 纯 Rust 数学核心施工回执

- **任务编号**：V29-R166-NEON-NSH83-CORE-MATH
- **上游输入**：
  - `nsh/migration/handoffs/20261230-r144_hel-nsh83-rust-skel.md`
  - `nsh/migration/handoffs/20261230-r145_hel-nsh83-rust-tests.md`
  - `nsh/packages/reader-kit/src/rossi/rossi_reader_contract.ts`
- **新增文件**：`nsh/workbench/ext/venire-reader/src/math_core.rs`（独立文件，暂未修改 `lib.rs`）

## 落地清单（零 `todo!()`）
1. **叶节点归一化**：`clamp_rossi_page_index`、`clamp_rossi_zoom`、`normalize_rossi_rotation_deg`（含 `NaN`/`±Inf`/`-0.0`/`min > max` 防御）。
2. **`#1 compute_virtualized_viewport`**：`bottoms`/`tops` 双 `partition_point` 二分定位；空数组哨兵 `end_index: -1`；全部可选参数与宽高 `NaN`/`±Inf`/负值防御（`gap >= 0`、`estimated >= 40`、`safe_vh >= 1`、`overscan >= 0`）。
3. **`#2 compute_prefetch_window`**：前 8 / 后 4 交错调度、按边界截断防溢出、`epoch` 全量透传。
4. **`#3 select_next_prefetch_batch` + `is_stale_prefetch_result`**：`(epoch, page_index)` 跨代际隔离去重与并发上限截断。
5. **`#5 resolve_visible_spread_indices`**：单页、双页偶奇对齐、单页册/奇数尾页孤页与 `rtl` 反转。
6. **内联边界测试**：`#[cfg(test)] mod nsh83_boundary_tests` 完整覆盖 r145 边界矩阵与 r144 宽高比/交错用例。

## 挂载 `pub mod math_core;` 说明（供宿主机 AGY 启用）
1. 在 `nsh/workbench/ext/venire-reader/src/lib.rs` 末尾模块列表加入 `pub mod math_core;`（仅依赖 crate 已有 `serde` + `std`）。
2. 在宿主机外置 SSD 执行验证：`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test -p venire-reader nsh83_boundary_tests`。
3. 如后续拆分 `rossi_reader_nshm`，可直接整文件迁移零外部依赖。

## 约束核对
- 工具铁律：仅调用 `connect_folders` / `view_file` / `write_to_file`，零 `run_command` / `grep_search` / `list_dir` / 编译。
- 边界守恒：未改 `lib.rs`、`App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` 及 `done_queue.jsonl`。
