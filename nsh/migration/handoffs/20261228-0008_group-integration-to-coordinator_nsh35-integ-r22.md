# Handoff: `[V28-CORE-NSH35-INTEG-R22]` 五大模块导出签名、主题契约盘点与只读联动测试

- **From**: `@group-integration`
- **To**: `@coordinator`
- **Task**: `NSH-35`（`backlog/tasks/nsh-35 - P0-集成验证-瀑布流分组顶部自定义与设置联动真实页面桌面移动端验收.md`）
- **Status**: `In Progress` / `PARTIAL`（未修改 `App.tsx`，AC #1–#4 待串行集成与宿主机截图对账）
- **Date**: 2026-12-28 00:08

## 1. 五大模块目录映射与导出/主题契约盘点

实际目录映射（`nsh/packages/venire-ui/src/components/`）：

| 集成域 | 实际目录与核心文件 | 主题 / 配置 props 契约 | `nsh-m3` 复用 | 备注 |
|---|---|---|---|---|
| 瀑布流 (`masonry`) | `discover/`（36 文件，核心 `PtiloMasonryGrid.tsx`）、`cards/`（6 文件，核心 `PtiloOverlayArtworkCard.tsx` / `PtiloArtworkBadgeRow.tsx` / `PtiloTrendingTagCard.tsx`） | `cards/`：`colors` / `isDark`（未接 `themeMode`） | 无直接 import（领域瀑布流布局与卡片） | 需核对 `computeMasonryColumnCount` 在 1920/585 宽度下的列数与 `minWidth` clamp |
| Connected Group | `chrome/ConnectedButtonGroup.tsx` | `isDark` / `palette` | `m3=2` | 正则 `svg=1` 为既有守卫检查代码，非内联 SVG 资产 |
| 顶部自定义 (`top_bar`) | `chrome/PtiloTopBar.tsx`、`chrome/VenireSegmentedBar.tsx`、`chrome/ConnectedSettingsToolbar.tsx`、`chrome/chrome_tokens.ts` | `isDark` / `themeMode` / `palette` / `zoneConfig`（`PtiloTopBar`） | `m3=2`（`PtiloTopBar`）、`m3=1`（`ConnectedSettingsToolbar`） | `resolveChromePalette(isDark, themeMode)` 完整支持 `calm_m3e` 与 `energy` |
| 设置 (`settings`) | `settings/`（89 文件，核心 `PtiloFoundationSettingsPanel.tsx`、`PtiloSettingsDynamicStages*.tsx`、`settings_tokens.ts`） | `PtiloFoundationSettingsPanel` & `DynamicStages`：`colors`/`isDark`/`themeMode`；`Part2`/`Part3`：仅 `colors` | `DynamicStages*` 各 `m3=1` | `getSettingsScheme` 通过 `VENIRE_EXPRESSIVE_SURFACES` / `VENIRE_ENERGY_SURFACES` 取色 |
| 详情 (`detail`) | `detail/`（70 文件，核心 `PtiloImageDetailPage.tsx`、`PtiloDetailInspectorPanel.tsx`、`detail_tokens.ts`）、`detail_real/`（7 文件） | `detail/` 混用 `isDark`/`themeMode`/`palette`/`colors`；`detail_real/` 全量统一 `isDark`/`palette`/`themeMode` | `PtiloDetailInspectorPanel`、`PtiloImageDetailPage`、`VenireDetailIdentityActionCard` 各 `m3=2` | `getDetailScheme(isDark, themeMode, palette)` 支持 `"default"` 与 `"ptilo_sage"` |

## 2. 跨模块契约关键发现

1. **`calm_m3e` 主题三端完全一致**：
   - `chrome`、`settings`、`detail` 在暗色均为 `surface: #11140E`，亮色均为 `surface: #F9FAEF`，`primary` 与 `onSurface` 语义一致。
2. **`energy` 主题存在已知跨模块漂移**：
   - `resolveChromePalette(true, "energy").surface` === `#000000`、`getSettingsScheme(true, "energy").surface` === `#000000`（亮色均为 `#FFFFFF`）。
   - `getDetailScheme(true, "energy", "default").surface` === **`#0F1417`**（亮色 `#F5FAFD`），并非纯中性黑白。后续集成 `App.tsx` 时需由 coordinator 决策是否对齐 `VENIRE_ENERGY_SURFACES`。
3. **动态主题 props 传递非完全对称**：
   - `cards/` 不接收 `themeMode`（依赖外层传入的 `colors`）；`settings/PtiloSettingsDynamicStagesPart2/Part3` 仅接收 `colors`。

## 3. 改动文件（严格在白名单内）

- `nsh/workbench/Nsh35IntegrationContracts.test.tsx`（新增，无冲突只读契约测试，不改 `App.tsx`）：
  - 验证 `calm_m3e` 下 `chrome`/`settings`/`detail` 的 `surface`/`primary`/`onSurface` 一致性。
  - 锁定 `energy` 下 `chrome`/`settings`（`#000000`/`#FFFFFF`）与 `detail` 已知漂移（`#0F1417`）。
  - 验证 `resolveDetailBentoStyle` 全部 7 个变体返回合法色值与非负圆角。
  - 验证 `computeMasonryColumnCount` 与 `PTILO_WATERFALL_MIN_WIDTH_*` 约束不变量。
- `backlog/tasks/nsh-35 - P0-集成验证-瀑布流分组顶部自定义与设置联动真实页面桌面移动端验收.md`：更新状态为 `In Progress` 并追加 R22 Progress Notes（AC #1–#4 保持未勾选）。
- `nsh/migration/handoffs/20261228-0008_group-integration-to-coordinator_nsh35-integ-r22.md`（本文件，只追加）。

## 4. 命令与退出码

- `python3` 只读导出与主题契约盘点脚本（第 1 批 `discover`/`cards`/`icons`/`chrome`）：**Exit code `0`**
- `python3` 只读导出与主题契约盘点脚本（第 2 批 `chrome`/`settings`/`detail`/`detail_real`）：**Exit code `0`**
- 沙盒 `nsh test --offline` 受既有 `cargo metadata: No such file or directory (os error 2)` 阻塞，未在沙盒重复无效重试；需宿主机终端复跑 `Nsh35IntegrationContracts.test.tsx`。

## 5. 约束核查

- 未修改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`。
- 未执行 `git commit`。
