# V28-SETTINGS-GREEN-R5 Handoff

- **任务**: `【V28-SETTINGS-GREEN-R5】`（为 `Neon` 攻坚设置动态舞台清零硬编码绿色种子与装饰绿）
- **状态**: `PASS`（目标硬编码绿色全部清零、已接入 `VenireExpressiveThemeProvider` + `store.resolveThemeSeedConfig(accentColor())`、`check`/`build` 通过）
- **专属写域**: 仅修改 `nsh/workbench/pages/PtiloSettingsPage.tsx`（**963 行**，`<= 1000`）；未修改 `App.tsx`、其他 `pages/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未 `git commit`。

## 1. 改动清单（`nsh/workbench/pages/PtiloSettingsPage.tsx`）

- 拆分为外层 `PtiloSettingsPage`（调用 `props.store.resolveThemeSeedConfig(accentColor())` 驱动 `<VenireExpressiveThemeProvider>`）与内层 `PtiloSettingsPageInner`（消费 `useVenireExpressiveTheme()` 动态语义色角色 `tc()`）。
- 清除全部硬编码绿色并替换为语义色：
  - `#6B8E42`：`1 → 0`（移除写死 `<ThemeProvider seed=...>`）
  - `#A7D37C`：`31 → 0`（改为 `primary` / `tc().primary` / `props.primaryColor`）
  - `#B5D58E`：`10 → 0`（改为 `pri` / `tc().primary`）
  - `#364A21` / `#26391A` / `#3D561F` / `#283526` / `#2C3A28` / `#3F5432`：`各 1 → 0`（改为 `primaryContainer` / `surfaceContainerHigh` 等语义表面色）
  - `#11140E` / `#1E211A` / `#1F231A` / `#282B24`：移除手工暗色覆写，改由 `VenireExpressiveThemeProvider` 与 `getSettingsScheme()` 统一输出。
- 保留全部 20 个分区、三态布局（`callout`/`canvas`/`list`）、全部 `testID` 及 R2 的 `() => {}` 零空回调状态。

## 2. 命令与退出码（Zeron MCP `glow-air`）

- `python3` 正则复核（9 个绿色 hex）→ **`exit_code: 0`**（全部为 `0` 匹配，总行数 `963`）
- `nsh check --offline && nsh build --offline`（`nsh/migration/screenshots/group_page_settings/`，`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target`）→ **`exitCode: 0`**（`894ms`）
  - `✓ No type errors in .`
  - `✓ Built App.tsx into .nsh/out (276.8 KB js, 653.8 KB bytecode, 76ms)`
- 中途单行修复：第 541 行网络横幅图标 `props.onPrimaryContainer` → `tc().onPrimaryContainer`。

## 3. 阻塞与下一步

- **无阻塞**。`PtiloSettingsPage.tsx` 已可直接跟随 `ptiloSage` / 系统动态色 / EnergyUI（深/浅）/ AMOLED 纯黑实时换肤，后续可由 `Neon` 按 `V28-PREP-SETTINGS-NEON-R1` 清单补齐 `theme`、`aiTranslate`、`diagnostics` 等高价值动态舞台。
