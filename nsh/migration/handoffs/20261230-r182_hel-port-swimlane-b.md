# R182 `hel-port-swimlane-b` 回执

- 产物：`nsh/workbench/src/flutter_parity/venire_swimlane/interaction_and_dwell.ts`（单文件 <=600 行，纯 TypeScript 零 UI 依赖）
- Flutter 真源：`flutter/packages/venire_swimlane/lib/src/{dwell,lane_focus,lane_interaction}.dart`（参照 `strip_metrics.dart` 仅定义结构化输入接口 `WorkspaceStripSlotLike` / `WorkspaceStripMetricsLike`，避免跨未落盘文件断链）

## 已复刻的 Flutter 同名符号

1. `WorkspaceDwell`（`dwell.dart`）
   - `settleMs` (`60`)、`pendingId`、`isPending`、`isSuppressed`
   - `enter`、`noteMotion`、`isArmed`、`leave`、`cancel`、`setSuppressed`、`isDue`、`takeDue`、`remainingMs`
2. `WorkspaceLaneFocusGeometry`（`lane_focus.dart`）
   - `start`、`width`、`contentWidth`
   - `fromMetrics`、`containsLane`、`endOf`、`maxOffset`、`clampOffset`、`focusOffset`、`revealOffset`
   - 完整保留 `anchorLaneId` / `readerLaneId`、`readerPeekWidth`、`keepReaderVisible` 最小水平位移与主泳道窄缝计算
3. `WorkspaceLaneInteraction`（`lane_interaction.dart`）
   - `inputTargetOnHover`、`autoReveal`、`hoverDelayMs`（含正整数断言校验）
   - `copyWith`（保留 `hoverDelayMs?: () => number | null` 语义）、`toJson`、`fromJson`（含 `defaultAutoReveal`）、`equals`、`hashCode`

## 约束自检

- 未调用 `run_command` / `grep_search` / `list_dir`
- 未改动 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88`、`done_queue.jsonl`
- 零编译、测试/构建/提交交由宿主机 AGY 兜底
