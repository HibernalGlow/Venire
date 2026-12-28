# Handoff: V28-SETTINGS-STAGETEST-R7

- **时间**: 2026-12-27 21:40 PST (local)
- **发送方**: group-page-settings
- **接收方**: coordinator / Neon
- **状态**: **PASS（全仓 `nsh check --offline` 零错误退出码 `0`）**

## 改动文件
- 新增：`/Users/glow/Base/Code/Freya/Venire/nsh/workbench/SettingsStagePreviewShowcase.test.tsx`
  - **开关圆角联动**：测试 `resolveSegmentedListPosition` 与 `resolveSegmentedListCorners` 在 single / first / middle / last 静止态（`16/4`）以及按下 `index=1` 时的邻项圆角协调（自身 `16`、上/下邻项贴边圆角 `12`、非邻项不变）。
  - **动态色切换优先级**：测试 `resolveVenireThemeSeed`（`customSeedColor > preset > systemAccent > ptiloSage`）与 `buildVenireM3ThemeOptions` 的 `energy` + `amoledBlack` 表面色覆盖（`dark: "#000000"`）。
  - **三态动态舞台 E2E 交互**：通过 `open("./SettingsStagePreviewShowcase.tsx", { platform: "macos", width: 1080, height: 760 })` 覆盖 `callout`（引线）→ `canvas`（画布）→ `list`（列表）→ `callout` 三态切换、3 个开关实时联动预览角标/文案/帧率徽章与计数、以及 `fuyunjian` / `rossiCrimson` / `energy` 预设 + 深浅色 + AMOLED 纯黑切换。
  - 未修改 `App.tsx`、其他 `pages/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。

## 验证命令与退出码
1. `cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && nsh check --offline`（通过 `glow-air` Zeron CLI 执行，耗时 `6066ms`）
   - 退出码：**`0`**
   - 输出：`✓ Checked venire-ptilo-native (1.4s)`、`✓ Checked venire-skwir-native (2.4s)`、`✓ Checked venire-wulfperl-native (647ms)`、`✓ No type errors in .`
