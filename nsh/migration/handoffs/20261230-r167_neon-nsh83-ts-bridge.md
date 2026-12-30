# Handoff: V29-R167-NEON-NSH83-TS-BRIDGE

- **Task**: NSH-83 Rust↔TS 1:1 Wire 契约桥
- **Status**: READY_FOR_AGY_VERIFY（零编译，构建/测试/提交交宿主机 AGY 兜底）

## Changes
- Added `nsh/packages/reader-kit/src/rossi/rossi_math_bridge.ts`（纯 TS，零 DOM、零 `node:*`、零手写 `.d.ts`，仅从已核实 `./rossi_reader_contract` 导入）。

## 1:1 Rust `serde` Wire Alignment
- **Sources verified**:
  - `nsh/workbench/ext/venire-reader/src/math_core.rs` (L1-200+)
  - `core/venire_state_core/src/domain/reader_transform.rs` (L1-160+)
- **Wire types**:
  - `PageDimensionsWire`, `VirtualizedViewportOptionsWire`, `VirtualizedViewportResultWire` (`EMPTY_VIRTUALIZED_VIEWPORT_RESULT_WIRE`)
  - `PrefetchDirectionWire` (`"current" | "forward" | "backward"`, `snake_case`), `PrefetchTaskWire`, `PrefetchWindowOptionsWire`
  - `ZoomPanTransformWire`, `ZoomPanPatchWire`, `ReaderIsolatedStateWire`, `UpdateZoomPanEventWire`, `ReaderTransformEventWire`
- **Invariants enforced**:
  - `VirtualizedViewportResultWire`: 严格保持空页哨兵 `endIndex: -1`（`heights.length === 0` 或 `endIndex < 0` 时归一化回 `EMPTY_VIRTUALIZED_VIEWPORT_RESULT_WIRE`）。
  - `ZoomPanPatchWire` / `PageDimensionsWire` / `*OptionsWire`: 对应 Rust `#[serde(skip_serializing_if = "Option::is_none")]`，缺省或非有限值直接省略键，不输出 `null`。
  - `ReaderTransformEventWire`: 严格保持相邻标签 `{"type": "update_zoom_pan", "payload": {...}}`（`tag = "type", content = "payload", rename_all = "snake_case"`）。
  - `epoch` 允许有符号 `i64` 安全整数；`zoom` 经 `clampRossiZoom`、`rotationDeg` 经 `normalizeRossiRotationDeg` 归一化并消除 `-0`。
- **Type guards & JSON codecs**:
  - `is*Wire` 类型守卫（覆盖全部 10 个 Wire 类型）
  - `normalize*Wire` + `createUpdateZoomPanEventWire` + `serialize*Wire` / `deserialize*Wire`

## Guardrails
- 未触碰 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` Telegram 代码及 `done_queue.jsonl`。
- 未调用 `run_command` / `grep_search` / `list_dir`。
