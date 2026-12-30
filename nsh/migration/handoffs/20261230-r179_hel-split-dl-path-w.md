# V29-R179-HEL-SPLIT-DL-PATH-W

## 改动摘要
- 拆分 `nsh/packages/venire-ui/src/components/downloads/ptilo_download_path_planner_widgets.tsx`（613 行 → ~375 行，`<380` 行目标达成）。
- 新建同目录 `ptilo_download_path_planner_widgets_parts.tsx`（~230 行），迁出后半部独立控件与对应 `Tree__*` 构建器：
  - `ActionPillProps`、`ActionPill`、`Tree__ActionPill_build`
  - `VariablePaletteChipProps`、`VariablePaletteChip`
  - `SeparatorPaletteChipProps`、`SeparatorPaletteChip`、`Tree__SeparatorPaletteChip_build`
- 原文件保留 `PtiloPathTokenKind`、`PtiloPathToken`、`PtiloPathVariableSpec`、`PtiloPathPreset`、`K_PTILO_PATH_VARIABLES`、`K_PTILO_PATH_PRESETS`、`findPtiloPathVariableSpec`、`PreviewSegmentPill*`、`PresetPillButton*`、`ComposerTokenChip*`、`Tree__PreviewSegmentPill_build`、`Tree__PresetPillButton_build`、`Tree__ComposerTokenChip_build`、`Tree__VariablePaletteChip_build`（避免与 `K_PTILO_PATH_VARIABLES` 产生运行时循环依赖）。
- 原文件通过 `export { ... } from "./ptilo_download_path_planner_widgets_parts"` 完整再导出所有已迁出符号，既有 `export` 零删改。
- 子文件中仅使用 `import type { PtiloPathVariableSpec }`，无运行时循环依赖。

## 顺手修复
- `ActionPill` destructive 分支中未定义 token `scheme.errorContainer` / `scheme.onErrorContainer` 替换为 `scheme.error` / `scheme.onError`。

## 未改 / 约束核对
- 未动 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` Telegram 业务码、`done_queue.jsonl`。
- 所有既有 `role="button"` 均保留原有 `accessibilityLabel` 与 `accessibilityState`。
- 零编译：未执行 `run_command` / `grep_search` / `list_dir`，待宿主机 AGY 统一运行类型检查与构建验证。
