# V28-IMPL-NSH37-SETTINGS-CLEAN-R43

- **Time**: 2026-12-28 01:52 -08:00
- **Group**: `group-dynamic-color` -> `coordinator`
- **Task**: `NSH-37`（深化 `PtiloSettingsDynamicStages*.tsx` 与 `PtiloSettingsPage.tsx` 全部 20 个动态舞台的滑块边界钳制、无障碍实时读数与零硬编码 hex）
- **Status**: `EDIT_COMPLETE_HOST_TEST_PENDING`（沙盒 `PATH` 无 `nsh` CLI，未标记 `Done`/`VERIFIED`）

## 1. 改动内容

1. **`nsh/packages/venire-ui/src/components/settings/PtiloSettingsDynamicStagesPart2.tsx`**（448 行，非注释硬编码 hex: `0`）：
   - 加固 `clampInt(v, min, max)` 增加 `Number.isFinite(v)` 保护，非有限值安全回落 `min`。
   - 全部 5 个 `<Slider>`（`reader.fontSizeSp` `[12,24]`、`stackReview.maxTiltDeg` `[0,24]`、`stackReview.swipeThresholdDp` `[60,200]`、`pulseHub.rotateSeconds` `[3,15]`、`gestureCommands.fanRadiusDp` `[64,140]`）的 `value` 统一经过 `clampInt(..., min, max)`，并补齐带实时单位的无障碍 `accessibilityLabel`（例如 `` `正文字号，当前 ${clampInt(fontSizeSp(), 12, 24)}sp` ``）。
2. **`nsh/packages/venire-ui/src/components/settings/PtiloSettingsDynamicStagesPart3.tsx`**（412 行，非注释硬编码 hex: `0`）：
   - 加固 `clampInt(v, min, max)` 增加 `Number.isFinite(v)` 保护。
   - 全部 2 个 `<Slider>`（`browse.historyRetentionDays` `[7,180]`、`booru.danbooruWeight` `[10,90]`）统一 `value` 钳制与带实时单位的无障碍 `accessibilityLabel`。
3. **`nsh/workbench/pages/PtiloSettingsPage.tsx`**（1034 行，非注释硬编码 hex: `43 -> 0`）：
   - 加固 `clampInt(v, min, max)` 增加 `Number.isFinite(v)` 保护。
   - `Stepper` 组件统一将 `<Slider value={clampInt(opt.value, opt.min, opt.max)} ... />` 钳制，并为增/减 `IconButton` 与 `<Slider>` 补齐含实时值的 `accessibilityLabel`（`` `减少${opt.label}，当前 ${opt.valueText}` `` / `` `增加${opt.label}，当前 ${opt.valueText}` `` / `` `${opt.label}，当前 ${opt.valueText}` ``）。
   - 扩展 `resolveAccent` / `resolveSectionBg` 支持 `primary`/`secondary`/`tertiary`/`error`/`onSurfaceVariant` 及 `*Container` 语义令牌；改造 `BentoCardVisual` 接收 `colors` 对象。
   - 将文件内全部 43 处非注释硬编码 hex（`#99CFD2`、`#163B3D`、`#183638`、`#9DA696`、`#78B9BD`、`#1B2626`、`#1A2525`、`#E09A7A`、`#28221D`、`#192626`、`#7C8CE0`、`#C4C8B4`、`#1F343E`、`#FFFFFF`、`#FF5F57`、`#FEBC2E`、`#28C840`）迁移为 `tc()` / `sc` 语义主题色。
4. **`nsh/packages/venire-ui/src/components/settings/PtiloSettingsDynamicStages.tsx`**（653 行）：
   - 核查无 `<Slider>` 控件，仅 L218 为用户可见说明文案 `"深色模式下将画布背景压低至 #000000"`（非样式硬编码色值，保持语义可读未删改）。

## 2. 静态校验结果

- `python3` 校验（exit `0`）：
  - `PtiloSettingsDynamicStages.tsx`: `lines=653 counts={'(': (249, 249), '{': (258, 258), '[': (20, 20)} hex_lines=1`（仅 L218 文案说明）
  - `PtiloSettingsDynamicStagesPart2.tsx`: `lines=448 counts={'(': (338, 338), '{': (309, 309), '[': (16, 16)} hex_lines=0`
  - `PtiloSettingsDynamicStagesPart3.tsx`: `lines=412 counts={'(': (265, 265), '{': (274, 274), '[': (16, 16)} hex_lines=0`
  - `PtiloSettingsPage.tsx`: `lines=1034 counts={'(': (758, 758), '{': (927, 927), '[': (49, 49)} hex_lines=0`
- 沙盒 `PATH` 无 `nsh` CLI，需在宿主机 / Zeron 执行回归验证：
  - `nsh test --offline SettingsStagePreviewShowcase.test.tsx`
  - `nsh test --offline DynamicColorMatrix.test.tsx`
  - `nsh check`

## 3. 约束遵守

- 未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
- 未执行 `git commit`。
- 未在无宿主机 `nsh test` 实跑结果的情况下将任务标为 `Done`/`VERIFIED`。
