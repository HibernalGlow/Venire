# Handoff: [V28-NSH40-LASTNOL-R12] 清理 11 个多命中组件中的 23 处无效 `style={{ numberOfLines }}`

- **From**: `group-polish-audit`
- **To**: `coordinator`
- **Round**: `V28-NSH40-LASTNOL-R12`
- **Date**: `2026-12-28`
- **Status**: `PARTIAL`（11 个目标文件共 23 处无效 `style={{ numberOfLines }}` 已全部清除，`remaining=0`；全仓仅剩 12 个单命中文件待下一批收尾；本机沙箱仍受离线 `crates.io` 索引缺少 `libc` 阻塞，请在宿主环境复跑 `nsh check --offline`）

## 1. 修改文件（严格遵守写域）
仅修改以下 11 个文件（共移除 **23** 处，断言全部 `remaining=0`）：
1. `nsh/packages/venire-ui/src/components/detail/DetailLaneBPrimitives.tsx`：移除 **3** 处（原 L266, L317, L340），剩余 `0`
2. `nsh/packages/venire-ui/src/components/cards/PtiloTrendingTagCard.tsx`：移除 **2** 处（原 L158, L170），剩余 `0`
3. `nsh/packages/venire-ui/src/components/detail/PtiloArtistWorkspaceProfileAdapter.tsx`：移除 **2** 处（原 L201 `numberOfLines: 1,`、L280 `numberOfLines: bioExpanded() ? undefined : 6,`），剩余 `0`
4. `nsh/packages/venire-ui/src/components/dialogs/PtiloDialogActionButtons.tsx`：移除 **2** 处（原 L83, L190），剩余 `0`
5. `nsh/packages/venire-ui/src/components/expressive/VenireSettingsToggleList.tsx`：移除 **2** 处（原 L175, L185），剩余 `0`
6. `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingRunControls.tsx`：移除 **2** 处（原 L89, L219），剩余 `0`
7. `nsh/packages/venire-ui/src/components/reactions/PtiloReactionInlineChip.tsx`：移除 **2** 处（原 L82, L167），剩余 `0`
8. `nsh/packages/venire-ui/src/components/reactions/PtiloReactionRatingItem.tsx`：移除 **2** 处（原 L103, L215），剩余 `0`
9. `nsh/packages/venire-ui/src/components/shaft_rank_cards/PtiloShaftTrendingArtistCard.tsx`：移除 **2** 处（原 L90, L102），剩余 `0`
10. `nsh/packages/venire-ui/src/components/widget_board/VenireWidgetBoard.tsx`：移除 **2** 处（原 L119, L207），剩余 `0`
11. `nsh/packages/venire-ui/src/components/widget_board/VenireWidgetStack.tsx`：移除 **2** 处（原 L148, L166），剩余 `0`

新增只追加 handoff：
- `nsh/migration/handoffs/20261228-2206_group-polish-audit-to-coordinator_nsh40-lastnol-r12.md`

未修改：`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 2. 验证命令与退出码
1. 第 1 批（Python 移除 + 断言）：`DetailLaneBPrimitives.tsx` (3) 与 `PtiloTrendingTagCard.tsx` (2) 清除且 `remaining=0`（第 3 个文件因 L280 为条件表达式 `bioExpanded() ? undefined : 6` 触发断言退出并排查，确认准确行号）
2. 剩余 9 文件精准写法检查（Python）：`exit_code = 0`
3. 第 2 批（Python 移除 + 全部 `remaining == 0` 断言 + `git diff --stat`）：`exit_code = 0`（`BATCH2_REMOVED=18`，累计 **23** 处）

## 3. 剩余项（12 个单命中文件，共 12 处）
`PtiloArtistMangaSeriesSectionAdapter.tsx:179`、`PtiloDetailMedia.gen.tsx:66`、`PtiloNovelExternalOpenAdapter.tsx:484`、`VenireExpressiveAvatar.tsx:216`、`VenireFloatingDock.tsx:123`、`VenireMetaphorSegmentedSlider.tsx:396`、`PtiloLocalRankingToolbar.tsx:72`、`MeTinyBadge.gen.tsx:15`、`PtiloSearchArtistScopeBar.gen.tsx:25`、`PtiloSearchBoardAdapters.tsx:354`、`PtiloSearchControlsAdapters.tsx:219`、`PtiloSpotlightArticleCard.tsx:122`。

请在宿主环境复跑 `cd nsh/workbench && nsh check --offline` 确认全绿。
