# V29-R166-NEON-NSH83-CRUX-ZOOM — NSH-83 Crux 纯 Rust 变换核心回执

- **任务编号**：V29-R166-NEON-NSH83-CRUX-ZOOM
- **状态**：代码与边界单测已落盘（零编译，交宿主机 AGY 统一挂接并跑 `cargo test`）
- **参考输入**：
  - `core/venire_state_core/src/lib.rs`、`Cargo.toml`、`src/domain/mod.rs`
  - `nsh/migration/handoffs/20261230-r144_hel-nsh83-rust-skel.md`（§1、§2、§3.4、§4）
  - `nsh/packages/reader-kit/src/rossi/rossi_reader_contract.ts`

## 产出文件

- 新增独立文件：`core/venire_state_core/src/domain/reader_transform.rs`（未改 `domain/mod.rs` 与 `lib.rs`，避免干扰正在进行的构建）

## 核心实现摘要

- **零 FRB / 零 NSH / 零 UI 依赖**：仅使用已在 `Cargo.toml` 核实的 `serde`（以及测试内 `serde_json`）。
- **常量与叶节点纯函数**：`ROSSI_ZOOM_MIN = 0.5`、`ROSSI_ZOOM_MAX = 8.0`、`ROSSI_ZOOM_DEFAULT = 1.0`、`clamp_rossi_zoom`（2 位小数四舍五入 + clamp，NaN/±Inf 回退 `1.0`）、`normalize_rossi_rotation_deg`（`rem_euclid(360)` 消除负数与 `-0.0`，NaN/±Inf 回退 `0`）。
- **数据结构与 Wire 契约**：
  - `ZoomPanTransform`、`ReaderIsolatedState`：`#[serde(rename_all = "camelCase")]`
  - `ZoomPanPatch`：`#[serde(default, rename_all = "camelCase")]` + `#[serde(skip_serializing_if = "Option::is_none")]`
  - `ReaderTransformEvent`：`#[serde(tag = "type", content = "payload", rename_all = "snake_case")]`
- **隔离更新与 Reducer**：`update_zoom_pan_isolated` 与 `reduce_reader_transform`，严格保证 `chrome_revision`、`page_index`、`total_pages`、`epoch` 不变，仅 `transform_revision` 递增（`saturating_add(1)`），非有限 `pan_x`/`pan_y` 保留旧值。
- **边界单测**：同文件内置 `#[cfg(test)] mod nsh83_transform_boundary_tests`（6 组测试：chrome_revision 隔离、zoom clamp/舍入/非有限回退、pan 非有限保留旧值、rotation 负角/绕回/非有限归零、空 patch 与 `u64::MAX` 饱和、相邻标签与 camelCase JSON 往返）。

## 宿主机 AGY 后续挂接建议

1. 在构建窗口空闲时于 `core/venire_state_core/src/domain/mod.rs` 新增 `pub mod reader_transform;`，按需在 `lib.rs` 再导出。
2. 执行 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test -p venire_state_core nsh83_transform_boundary_tests`。

## 约束核对

- 严格未调用 `run_command` / `grep_search` / `list_dir`；仅使用 `connect_folders` / `view_file` / `write_to_file`。
- 未改动 `domain/mod.rs`、`lib.rs`、`App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` 及 `done_queue.jsonl`。
