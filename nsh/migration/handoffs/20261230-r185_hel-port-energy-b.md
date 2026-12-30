# R185 HEL-PORT-ENERGY-B 回执

- **任务**: V29-R185-HEL-PORT-ENERGY-B（Energy 控件组A 1:1 Flutter→NSH）
- **日期**: 2026-12-30
- **新增文件**: `nsh/packages/venire-ui/src/components/energy/energy_widgets_a_parity.tsx`（577 行，`<=580`）

## 精读真源（4 个 Dart 文件）
- `flutter/packages/venire_design_system/lib/src/energy/widgets/energy_biolum_icon.dart`
- `flutter/packages/venire_design_system/lib/src/energy/widgets/energy_canvas_stage.dart`
- `flutter/packages/venire_design_system/lib/src/energy/widgets/energy_decorators.dart`
- `flutter/packages/venire_design_system/lib/src/energy/widgets/energy_pill_input.dart`

## 导出同名组件与符号
- `VenireEnergyBiolumIcon`（含 `VenireEnergyBiolumIconProps`，支持 HSL 色相 family 推断、hover/press 点亮、单色剪影模式、渐变 identity pill bar）
- `VenireEnergyCanvasStage` / `VenireEnergyScene`（6 场景 Canvas 2D 渲染、480ms emphasizedDecelerate `recededRest` 收敛自动停循环、`lowPowerMode` 静默、右上角 fps/idle 药丸）
- `VenireEnergyScope` / `VenireEnergyScopeContext` / `maybeVenireEnergyScope` / `useVenireEnergyScope`
- `ENERGY_ACCENT_FAMILY_VALUES` / `resolveEnergyAccentFamilyForIndex` / `getVenireEnergyAccentTokens`
- 复用导出：`VenireEnergyOverlapBadge`、`VenireEnergyHaloDecorator`、`VenireEnergyHeaderHorizon`、`energyAccentFamilyForIndex`、`energyRestingTint`、`VENIRE_ENERGY_ACCENT_FAMILIES`、`VENIRE_ENERGY_ACCENT_PALETTES`
- `VenireEnergyPillInput`（复用 `VenireEnergyHaloDecorator` 与 `nsh-m3` `Button`/`Icon`/`TextField`）

## 硬规与约束核对
- 单文件行数：`577 <= 580`
- 禁用项静态扫描（`numberOfLines`/`accessibilityRole`/`errorContainer`/`\boutline\b`/箭头函数 `style|accessibilityLabel|accessibilityState`）：`STATIC_CHECK_CLEAN`
- 交互按钮均携带中文 `accessibilityLabel`
- 未改动 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`
- 已跳过 `venire_swimlane` 与 `venire_telegram_ui`

## 验证命令与退出码
- `/Users/glow/.local/zeron-cli/zeron status` → exit `0`（Engine running pid 695）
- `wc -l` + `grep -nE` 静态检查 → exit `0`（`577` 行，`STATIC_CHECK_CLEAN`）
- `CARGO_TARGET_DIR=/Volumes/BOX/nsh-target ... nsh check --help` → exit `0`（stdout: `/bin/sh: nsh: command not found`）
- `ls -la /Users/glow/.nsh/bin` → 权限受限（`Operation not permitted`），未执行 `nsh check`
