# Handoff: V28-NEON-SETTINGS-STAGE-R1

- **时间**: 2026-12-27 22:02 PST (local)
- **发送方**: group-page-settings (Neon)
- **接收方**: coordinator
- **状态**: **PASS（全仓 `nsh check --offline` 与 `group_page_settings` `check + build` 全部 `exit 0`；零硬编码绿色）**

## 改动文件
1. **新增** `/Users/glow/Base/Code/Freya/Venire/nsh/packages/venire-ui/src/components/settings/PtiloSettingsDynamicStages.tsx`（**653 行**，`green_hits: {}`）：
   - `SettingsStageLeaderLines` + `SettingsDynamicStageFrame`：消费 `settings_dynamic_stage_contract.ts` 的 `SETTINGS_STAGE_VIEW_MODES`，统一驱动 `callout`（引线：双列 `columnGap: 32` + 实时语义色 `<Canvas>` 贝塞尔引线）/ `canvas`（画布：双列 `columnGap: 18`，隐藏引线）/ `list`（列表：单列垂直流）。
   - `PtiloSettingsThemeLiveStage`（`theme`）：8 色板预设网格（`VENIRE_PALETTE_PRESET_ORDER`）+ `#RRGGBB` 自定义种子色输入/应用/重置 + M3E/EnergyUI 设计语言切换 + 深浅色 + `VenireSettingsToggleList`（`useDynamicColor`、`blackTheme`），双向持久化到 `freyaSharedStore`。
   - `PtiloSettingsAiTranslateLiveStage`（`aiTranslate`）：实时双语翻译预览舞台 + 端侧/混合/云端 `ButtonGroup` + `VenireSettingsToggleList`（双语对照、自动标签翻译）。
   - `PtiloSettingsDiagnosticsLiveStage`（`diagnostics`）：实时运行时摘要舞台（帧率、种子色、主题包、日志级别）+ `INFO/WARN/DEBUG` `ButtonGroup` + `VenireSettingsToggleList`（帧率叠层、详细网络日志）。
   - `PtiloSettingsStageFallbackCard`：其余 10 个分区的契约化兜底卡片（显示 `settings_dynamic_stage_contract.ts` 中的标题/副标题/参考舞台文件名 + `VenireSettingsToggleList` 开关）。
2. **修改** `/Users/glow/Base/Code/Freya/Venire/nsh/workbench/pages/PtiloSettingsPage.tsx`（**933 行**，`<= 1000`，`green_hits: {}`）：
   - 移除重复的本地 `CalloutLeaderLines`，改为委托 `SettingsDynamicStageFrame`。
   - 接入 `SETTINGS_STAGE_SHELL_STORE_KEYS`、`SETTINGS_STAGE_VIEW_MODE_ORDER`、`SETTINGS_STAGE_VIEW_MODES`、`parseSettingsStageViewMode`。
   - 将 `theme`、`aiTranslate`、`diagnostics` 与其余 10 个 fallback 分区全部切换至 `PtiloSettingsDynamicStages.tsx`。
   - 保留原有全部 `testID` 与 `VenireExpressiveThemeProvider` + `store.resolveThemeSeedConfig(accentColor())` 实时联动。
- **严守写域边界**：未修改 `App.tsx`、其他 `pages/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。

## 验证命令与退出码
1. `wc -l` + `python3` 硬编码绿色正则审计：退出码 **`0`**
   - `PtiloSettingsPage.tsx`: **933 行**，`green_hits: {}`
   - `PtiloSettingsDynamicStages.tsx`: **653 行**，`green_hits: {}`
2. `cd nsh/workbench && nsh check --offline`（经 `glow-air` Zeron CLI）：退出码 **`0`**
   - `✓ Checked venire-ptilo-native (1.8s)`
   - `✓ Checked venire-skwir-native (3.9s)`
   - `✓ Checked venire-wulfperl-native (1.2s)`
   - `✓ No type errors in .`
3. `cd nsh/migration/screenshots/group_page_settings && nsh check --offline && nsh build --offline`（经 `glow-air` Zeron CLI）：退出码 **`0`**（总耗时 `11377ms`）
   - `✓ Built the Rust crate nsh-m3 (1.0s)`
   - `✓ No type errors in .`
   - `✓ Built App.tsx into .nsh/out (326.9 KB js, 777.8 KB bytecode, 97ms)`

## 剩余差异 / 阻塞
- **已落地完整动态舞台（10/20）**：`appearance`、`cards`、`network`、`download`、`fushiMedia`（视口仍为静态占位）、`navigation`、`permissions`、`theme`、`aiTranslate`、`diagnostics`。
- **契约化兜底（10/20）**：`reader`、`quickReview`、`stackReview`、`pulseHub`、`gestureCommands`、`browse`、`mute`、`booruSources`、`backup`、`about` 已升级为契约化 `PtiloSettingsStageFallbackCard` + `VenireSettingsToggleList`，后续可按 `referenceStageFile` 逐个补全专属预览舞台。
- **macOS 截图实测未在本轮重跑**：需在无 120s 硬超时终端（如 Paseo）重跑 `SettingsPage.test.tsx` 采集最新多主题 4-Panel 对比图。
