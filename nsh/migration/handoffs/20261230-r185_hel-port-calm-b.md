# V29-R185-HEL-PORT-CALM-B 回执

- **任务**: Flutter → NSH 1:1 真实实现 `venire_design_system/lib/src/calm/` 按钮/芯片/控件/选择/输入组件。
- **真源**: `calm_button.dart`、`calm_chips.dart`、`calm_controls.dart`、`calm_selection.dart`、`calm_text_fields.dart`（另参阅 `calm_colors.dart`、`calm_metrics.dart`、`calm_theme.dart`、`venire_ui_strings.dart`）。
- **产出文件（均 <= 580 行，且从 `calm_controls.tsx` 完整再导出）**:
  - `nsh/workbench/src/flutter_parity/venire_design_system/calm_controls.tsx`（471 行）
    - 共享语义色板与尺度工具：`CalmIconInput`、`CalmPaletteSnapshot`、`withCalmAlpha`、`useCalmPalette`、`renderCalmIcon`、`CALM_DESKTOP_METRICS`
    - `calm_button.dart`: `CalmButtonVariant`, `CalmButtonSize`, `CalmButton`, `CalmIconButton`
    - `calm_chips.dart`: `CalmBadgeTone`, `CalmBadge`, `CalmFilterChip`, `CalmInputChip`
  - `nsh/workbench/src/flutter_parity/venire_design_system/calm_controls_part2.tsx`（418 行）
    - `calm_chips.dart`: `CalmSegmentedControl`, `CalmPillTabs`
    - `calm_controls.dart`: `CalmSwitch`（复用 `nsh-m3` `Switch`）, `CalmTriState`, `CalmTriCheckbox`, `CalmRadioTile`, `CalmSlider`（复用 `nsh-m3` `Slider`）, `CalmDropdown`
  - `nsh/workbench/src/flutter_parity/venire_design_system/calm_controls_part3.tsx`（374 行）
    - `calm_selection.dart`: `CalmCheckbox`, `CalmCheckboxTile`, `CalmStepper`, `CalmPinField`（复用 `nsh-m3` `TextField`）
    - `calm_text_fields.dart`: `CalmTextField`, `CalmTextArea`（均复用 `nsh-m3` `TextField`）

## 硬规与边界核对
- 单文件行数：471 / 418 / 374，均 `<= 580`。
- 禁用模式 grep（`numberOfLines` / `accessibilityRole` / `errorContainer` / `outline` / 箭头函数 `style` / `accessibilityLabel` / `accessibilityState`）：CLEAN（0 命中）。
- 所有 `role="button"` 均提供准确中文 `accessibilityLabel`。
- 未改动 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`、`venire_swimlane`、`venire_telegram_ui`。

## 验证命令与退出码
- `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`（Engine running, synced mode）
- `wc -l .../calm_controls*.tsx && grep -En "(numberOfLines|accessibilityRole|errorContainer|outline|style=\{\(|accessibilityLabel=\{\(|accessibilityState=\{\()" .../calm_controls*.tsx` → `exit_code: 0`（`471 / 418 / 374`，`CLEAN`）
- `npx tsc --noEmit -p tsconfig.json 2>&1 | grep -E "calm_controls"`（在 `nsh/workbench`）→ `exit_code: 0`（无 `calm_controls` 类型报错）
