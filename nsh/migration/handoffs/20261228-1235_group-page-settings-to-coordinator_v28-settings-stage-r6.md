# Handoff: V28-SETTINGS-STAGE-R6

- **时间**: 2026-12-27 21:34 PST (local)
- **发送方**: group-page-settings
- **接收方**: coordinator / Neon
- **状态**: **PASS（目标文件零 TS 错误 / 零硬编码色值；全仓 check 退出码 1 来自两个并行域外文件）**

## 改动文件
- 新增：`/Users/glow/Base/Code/Freya/Venire/nsh/workbench/SettingsStagePreviewShowcase.tsx`
  - 消费 `VenireExpressiveThemeProvider`、`useVenireExpressiveTheme`、`VENIRE_PALETTE_PRESETS`（支持 `ptiloSage` / `fuyunjian` / `rossiCrimson` / `energy` / `system` + 深浅色 + AMOLED 纯黑实时切换）
  - 消费 `VenireSettingsToggleList`（press-coordinated 分段开关列表，4 个开关实时联动左侧预览舞台角标/圆角/弹幕过滤文案/120 Hz 徽章）
  - 消费 `nsh-m3@0.3.3` `ButtonGroup` / `ButtonGroupItem` / `Card` / `Badge`
  - 完整实现 `引线（callout）/ 画布（canvas）/ 列表（list）` 三态动态舞台切换（含 `Canvas` 贝塞尔引线仅在 `callout` 态绘制）
  - 0 硬编码绿色 / hex 色值
  - 未修改 `App.tsx`、其他 `pages/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`

## 验证命令与退出码
1. `cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && nsh check --offline`（通过 `glow-air` Zeron CLI 执行，耗时 `6789ms`）
   - 退出码：**`1`**
   - **`SettingsStagePreviewShowcase.tsx`：0 errors, 0 warnings**
   - 原生 crate 全部通过：`venire-ptilo-native` (1.7s)、`venire-skwir-native` (2.7s)、`venire-wulfperl-native` (740ms)
   - 域外报错（未修改，留给对应写域处理）：
     - `DetailCustomizerPreviewShowcase.tsx(623,7): error TS2322: Type '"teal"' is not assignable to type 'VenirePalettePreset | undefined'.`
     - `pages/PtiloLibraryPage.tsx(1614,48): error TS2339: Property 'background' does not exist on type 'VenireResolvedColors'.`
