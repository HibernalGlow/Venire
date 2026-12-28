# V28-NSH37-STORE-R2 Handoff

- **任务**: `【V28-NSH37-STORE-R2】`（`NSH-37`）
- **状态**: `PASS`（4 个动态色 getter 与 `resolveThemeSeedConfig()` 已补齐并通过 `nsh check --offline` 类型检查）
- **专属写域**: 仅修改 `nsh/workbench/src/freyaSharedStore.ts`；未修改 `App.tsx`、其他 `pages/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未 `git commit`。

## 1. 新增接口（`nsh/workbench/src/freyaSharedStore.ts`）

保持向后兼容，不改变现有 `isDark()` 与 `uiThemeStyle()` 行为，新增并导出：
- `useDynamicColor(): boolean` — 读取 `appearance.useDynamicColor`（默认 `FREYA_PTILO_DEFAULTS.appearance.useDynamicColor`，即 `false`）。
- `themePreset(): string` — 读取 `appearance.activeThemePresetId`（默认 `FREYA_PTILO_DEFAULTS.appearance.activeThemePresetId`，即 `"system"`）。
- `customSeedColor(): string | null` — 读取 `appearance.customSeedColor`，校验并规范化为大写 `#RRGGBB`（无效或未设置返回 `null`）。
- `amoledBlack(): boolean` — 读取 `appearance.blackTheme`（默认 `FREYA_PTILO_DEFAULTS.appearance.blackTheme`，即 `false`）。
- `resolveThemeSeedConfig(systemAccent?: string | null)` — 无 `nsh-m3` 运行时依赖，严格按 `customSeedColor > explicit preset (non-system) > systemAccent > ptiloSage (#5D7A44)` 返回 `{ preset, seed, source, customSeedColor, useDynamicColor, amoledBlack, isEnergy, isDark }`。

## 2. 命令与退出码（Zeron MCP `glow-air`）

- `nsh check --offline`（`nsh/migration/screenshots/group_page_settings/`）→ **`exitCode: 0`**（`515ms`）
  - `✓ No type errors in .`

## 3. 阻塞与下一步

- **无阻塞**。后续各页面专属写域可直接消费 `store.resolveThemeSeedConfig(accentColor())` 替换硬编码 `#5D7A44` / `preset="ptiloSage"` / 原始 `<ThemeProvider>`。
