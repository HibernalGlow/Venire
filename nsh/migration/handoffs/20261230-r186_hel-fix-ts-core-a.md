# 20261230-r186_hel-fix-ts-core-a

## 任务
按 `/tmp/nsh_check_r185.json` 将以下 5 个文件修复至 **0 TS 错误**（保留全部 1:1 同名 `export`，单文件均 <=580 行）。

## 修复明细
1. `nsh/workbench/src/flutter_parity/module_prisma/creator_list_and_filter.tsx`（15 -> 0，530 行）
   - `onCleanup` 替换为 `cleanup`（导入与两处调用）
   - `@venire/ui` 相对路径由 `../../../packages/venire-ui/src/...` 修正为 `../../../../packages/venire-ui/src/...`
   - `CreatorArchiveServiceLabels` 改从 `../venire_source_contracts/source_models` 导入
   - 移除 `Chip`/`Card`/`View` 上非法的 `key` 属性（11 处）
2. `nsh/workbench/src/flutter_parity/venire_diagnostics_widgets.tsx`（11 -> 0，529 行）
   - `onCleanup` 替换为 `cleanup`（导入与三处调用）
   - `KpiCard` 图标 `image` -> `photos`、`network` -> `networkCheck`（对齐 `AppGlyphKey`）
   - 移除 `View`/`Chip` 上非法的 `key` 属性（8 处）
3. `nsh/workbench/src/flutter_parity/venire_notifications_widgets.tsx`（4 -> 0，502 行）
   - 移除 `View`/`VenireToastCard` 上非法的 `key` 属性（4 处）
4. `nsh/workbench/src/flutter_parity/venire_quick_review/quick_review_widgets.tsx`（4 -> 0，553 行）
   - 移除 `Chip` 上非法的 `key` 属性（4 处）
5. `nsh/workbench/src/flutter_parity/venire_widget_grid/grid_and_metrics.tsx`（4 -> 0，476 行）
   - `onCleanup` 替换为 `cleanup`（导入与 `cleanup(stopAnim)`）
   - 移除 `View` 上非法的 `key` 属性（3 处）

## 验证
命令：`CARGO_TARGET_DIR=/Volumes/BOX/nsh-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 ../../build/nsh/nsh-latest/bin/nsh check --offline --format json`
- 5 个目标文件合计：38 -> **0 errors**
- 全仓输出记录：`/tmp/nsh_check_r186_hel_a.json`（`TOTAL_ERRORS=1 TOTAL_DIAG=1`，非本批次文件）

## 约束核对
- 未删改既有 `export`
- 单文件行数均 <=580
- 未触碰 `vendor/`、`venire_swimlane`、`venire_telegram_ui`、`App.tsx`、共享热点及 `done_queue.jsonl`
