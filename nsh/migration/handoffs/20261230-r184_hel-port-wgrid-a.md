# 20261230-r184_hel-port-wgrid-a — venire_widget_grid 1:1 布局与几何迁移回执

- **任务 ID**: `V29-R184-HEL-PORT-WGRID-A`
- **目标文件**: `nsh/workbench/src/flutter_parity/venire_widget_grid/grid_and_metrics.tsx`（476 行，<= 580）
- **真源精读**:
  - `flutter/packages/venire_widget_grid/lib/src/card_layout_scope.dart`
  - `flutter/packages/venire_widget_grid/lib/src/grid.dart`
  - `flutter/packages/venire_widget_grid/lib/src/motion_grid.dart`
  - `flutter/packages/venire_widget_grid/lib/src/workspace_card_metrics.dart`
  - `flutter/packages/venire_widget_grid/lib/src/venire_widget_board.dart`（补 `VenireAsyncSlotPacker`）
  - 辅助契约参照：`flutter/packages/venire_widget_board/lib/src/{grid_layout,widget_contract}.dart`

## 1:1 同名导出符号（真实现）
- **card_layout_scope**: `HiddenCardEntry`、`CardLayoutScope`（含 `context` / `maybeOf` / `updateShouldNotify`）
- **workspace_card_metrics**: `WorkspaceGridBand`（`compact=4` / `medium=8` / `expanded=12` / `of` / `columnsOf`）、`workspaceDefaultUnitHeight`（96）、`workspaceCollapsedHeight`（44）、`WorkspaceCardMetrics`（含 `maybeOf` / `of` / `heightOf` / `updateShouldNotify`）
- **grid**: `WrapBuilder`、`GridParentData`、`GridItem`（含 `applyParentData` / `wrap`）、`RenderGrid`（含 `performLayout`、`gridStride`、`packGridSlots`、反转主轴与 RTL 偏移及溢出判断）、`Grid`
- **motion_grid**: `MotionGrid`（重排位移插值、高度收缩过渡、退出淡出/缩放、`reduceMotion` 降级与 `onCleanup`）
- **venire_widget_board**: `VenireAsyncSlotPacker` 及配套 `WidgetSpan`、`WidgetSlotRect`、`WidgetPackResult`、`VenireWidgetPlacement`、`WidgetSurfaceStyle`、`WidgetChromeMode`、`WidgetPresentation`、`ResponsiveWidgetBoardMetrics`、`resolveResponsiveBoardMetrics`、`gridStride`、`packGridSlots`、`packWidgetSlots`
- **几何基础**: `Axis`、`AxisDirection`、`TextDirection`、`axisDirectionToAxis`、`axisDirectionIsReversed`、`Offset`、`Size`、`BoxConstraints`

## 硬规与边界自检
- 文件行数：`476 <= 580`（通过）
- 禁用模式（`numberOfLines` / `accessibilityRole` / `errorContainer` / `outline` / 箭头函数 `style`/`accessibilityLabel`/`accessibilityState`）：0 命中（`CLEAN`）
- `role="button"`：0 处（纯布局与上下文原语）
- 未改动 `App.tsx`（43 行）、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`

## 验证命令与退出码
1. `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`（`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`）
2. `wc -l` / `grep` 禁用模式 / 导出符号 / `App.tsx` 行数 / `git status --short` → `exit_code: 0`（`476` 行、`CLEAN`、`?? nsh/workbench/src/flutter_parity/venire_widget_grid/`）
3. `tsc --noEmit`（已带 `CARGO_TARGET_DIR=/Volumes/BOX/nsh-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1`）→ 未找到 `tsc`/`nsh`（`TSC_RC=127`；`nsh/workbench/node_modules/.bin/tsc` 不存在；`/Users/glow/.nsh/bin` 在当前沙箱报 `Operation not permitted`）
