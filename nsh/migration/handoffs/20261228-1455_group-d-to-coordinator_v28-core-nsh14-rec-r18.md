# V28-CORE-NSH14-REC-R18 Handoff — NSH-14 PtiloRecommendPage

- **Task**: `NSH-14` (`V28-CORE-NSH14-REC-R18`)
- **Date**: `2026-12-28`
- **Status**: `In Progress` / `PARTIAL`

## 改动文件

1. `nsh/workbench/pages/PtiloRecommendPage.tsx`
   - **消除硬编码绿色**：移除硬编码 `getSagePalette()`（`#A9D28E` / `#2C4F1A` / `#C5EEA9` / `#0C0F09` / `#161A13` 等），改为 `mapThemeColorsToPalette(themeState().colors, dark())`；拆分 `PtiloRecommendPageInner` 置于 `<VenireExpressiveThemeProvider>` 内部，真正消费已导入的 `useVenireExpressiveTheme()` 动态语义色板。
   - **作品卡动态配色**：将 `RecommendArtworkCard` 中硬编码橄榄绿 `#标签` 胶囊（`rgba(56, 84, 38, 0.86)` / `#D3F0BA`）替换为 `palette.primaryContainer` / `palette.onPrimaryContainer`，将作者首字头像（`#3D4F35` / `#DCE8D1`）替换为 `palette.surfaceContainerHighest` / `palette.text`。
   - **消除空态假游标**：`nextCursor` 初始值改为 `props.initialWorks && props.initialWorks.length > 0 ? "ptilo:local-history:30" : null`，避免无数据时误显“加载更多推荐作品”。
   - **移动 Dock 底部避让**：`Scroll` 内容容器 `paddingBottom` 改为 `isCompact() ? 104 : 28`，避免移动端底部浮动 `VenireFloatingDock` 遮挡末行瀑布流卡片。
2. `backlog/tasks/nsh-14 - Home-Recommend-推荐主页-今日排行榜横条-多列瀑布流-Expressive-移动-Dock-复刻.md`
   - 状态更新为 `In Progress`，勾选 AC #1 / #2，保持 AC #3 / #4 未验收，并追加 R18 核验记录。

## 基准核对（只读查看）

- 已核对 `flutter_latest/ptilo/{desktop,mobile}/tab-recommend.png`：
  - 桌面端：`推荐` 顶栏 + Connected Action Group + `今日排行榜` 横条（`#1`～`#3` 异形徽章）+ 5 列瀑布流与多页右露切片。
  - 移动端：`Pixiv` 首行 + 次行双组按钮 + `今日排行榜` 横条 + 2 列瀑布流 + 底部浮动 4-Tab Dock（`推荐 / 发现 / 动态 / 我的`）。
- 已核对 `nsh/workbench/App.tsx`（只读）：`PtiloRecommendPage` 在 `App.tsx:808` 挂载；未改动 `App.tsx`（本轮禁改）。

## 命令与退出码

- `python3` 补丁 `PtiloRecommendPage.tsx` → **`exit 0`**（`REC_PATCH_OK`）
- `grep` 残留硬编码绿色检查 → **`exit 0`**（仅保留 `initialWorks.length > 0` 保护后的 `nextCursor` 一处，零硬编码绿色残留）
- Zeron CLI（`glow-air`）`cd nsh/workbench && nsh check --offline` → **`timedOut: true`, `exitCode: null`**（`durationMs: 120018`）：
  - 已通过 `venire-ptilo-native (15.9s)`、`venire-skwir-native (40.2s)`、`venire-wulfperl-native (11.7s)`，随后卡在 `waiting for another nsh using .nsh/rust-describe/.describe.lock` 触碰 120s 硬超时。
- 本地无 `tsc` 可执行文件（`NO_TSC`）。

## 阻塞

- 其他并发 `nsh` 进程占用 `nsh/workbench/.nsh/rust-describe/.describe.lock`，导致本轮 `nsh check --offline` 超时未能输出最终 TS 诊断；待锁释放后需复跑 `nsh check --offline` 确认 `0 errors`。
- AC #3（壳层 `VenireFloatingDock` 实机 4-Tab 联动验收）与 AC #4（`tab-recommend.png` 桌面/移动 4-Panel `>=95%`）仍未完成，维持 `PARTIAL`。
