# Handoff: group-search-ranking -> coordinator (`V28-BIG-NSH5-6-M3E-SRCRANK-R36`)

- **From**: `@group-search` / `@group-ranking`
- **To**: `coordinator`
- **Tasks**: `NSH-5`（搜索工作台）、`NSH-6`（本地榜单）深化 `nsh-m3@0.3.3` 复用与测试扩充
- **Date**: `2026-12-28`
- **Status**: `PARTIAL`（`local_ranking/` 两处手搓圆形图标按钮已替换为 `nsh-m3@0.3.3` `IconButton`；`search_workspace/` 9 个手写组件盘点完成；两个测试文件已扩充）

## 1. 写域与边界合规
- 仅修改：
  - `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingToolbar.tsx`
  - `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingRunControls.tsx`
  - `nsh/workbench/LocalRankingShowcase.test.tsx`
  - `nsh/workbench/search/SearchResultsPane.test.tsx`
  - 本 handoff 文件
- **未触碰**：热点文件（`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`）。
- **未执行**：`git commit`。

## 2. `nsh-m3@0.3.3` 复用替换清单（已完成）
1. `local_ranking/PtiloLocalRankingToolbar.tsx`：
   - 引入 `IconButton`，将 `ptilo-local-ranking-reset-btn`（手搓 `<View role="button">`）替换为 `<IconButton variant="tonal" size="small" accessibilityLabel="重置筛选">`。
2. `local_ranking/PtiloLocalRankingRunControls.tsx`：
   - 引入 `IconButton`，将 `ptilo-local-ranking-actions`（手搓 `<View role="button">`）替换为 `<IconButton variant="tonal" size="small" accessibilityLabel="更多榜单操作">`。
   - 完成后 `local_ranking/` 仅剩 1 处复合容器 `ptilo-local-ranking-preset-strip`（含图标+标题+计数+下拉箭头），其余控件全部为 `nsh-m3` 原生组件（`Button` / `ButtonGroup` / `ButtonGroupItem` / `Chip` / `IconButton`）。

## 3. `search_workspace/` 手搓按钮现状盘点（待按调用方主题包装分批迁移）
- 当前仅 `PtiloSearchTypeSwitcher.tsx` 引入了 `nsh-m3`（`Icon`），其余 8 个手写文件仍依赖 `VenireDetailScheme` / `resolveSearchPalette` 传入色值：
  - `PtiloSearchSourceScopeStrip.tsx`（11 处）、`PtiloSearchPresetAdapters.tsx`（9 处）、`PtiloSearchBar.tsx`（8 处）、`PtiloSearchHistoryAdapters.tsx`（5 处）、`PtiloSearchBoardAdapters.tsx`（2 处）、`PtiloSearchControlsAdapters.tsx`（2 处）、`PtiloSearchSourceScopeSheetAdapter.tsx`（2 处）、`PtiloSearchFavoriteTagsCardAdapter.tsx`（1 处）。
- **不直接强替原因**：需先确认所有调用方均位于 `<ThemeProvider>` / `<VenireExpressiveThemeProvider>` 作用域内，避免暗亮主题或独立 showcase 失配。

## 4. 测试扩充
- `nsh/workbench/LocalRankingShowcase.test.tsx`：新增 `ptilo-local-ranking-actions` `IconButton` 点击断言。
- `nsh/workbench/search/SearchResultsPane.test.tsx`：新增 `refresh:0` / `back:0` / `clear:0` 状态切换稳定性断言。
