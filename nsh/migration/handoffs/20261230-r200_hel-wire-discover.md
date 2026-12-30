# 20261230-r200_hel-wire-discover

## 任务
精修 `nsh/workbench/pages/PtiloDiscoverPage.tsx`（纯文件），对照 Flutter `discover` 补齐真实分类筛选、空态、语义色 token 与 `string` 无障碍标签（`<=600` 行、零硬编码 Hex、保留全部导出，不跑 `nsh test`）。

## 变更文件
- `nsh/workbench/pages/PtiloDiscoverPage.tsx`（593 行）

## 主要改动
1. **真实分类与媒体筛选接线**
   - 新增纯函数 `isNovelArtwork`、`isOriginalArtwork`、`matchesMediaLens`、`dedupeArtworks`、`resolveRankingItems`。
   - `hotWorks` / `monthlyWorks` / `latestWorks` 与子频道 `activeSubItems()` 均按 `mediaLens`（`all` / `illust` / `novel`）真实过滤。
   - `rankingPeriod` 补齐全 5 档：`day`、`week`（去重按收藏降序）、`month`、`original`（筛选原创标签）、`rookie`（筛选非 AI 新作）。
   - `following` 子频道按 `authorFollowed || artistRelation === "followed"` 真实过滤；`recommend` 去重合并热榜与新作。
2. **主发现页分类筛选条与频道快捷切换**
   - 在 `DiscoverHeaderBar` 下方新增横向 `Chip` 筛选条：媒体筛选（`全部` / `插画·漫画` / `小说`，`variant="filter"`）+ 频道直达（`为你推荐` / `排行榜` / `关注动态` / `最新作品`，`variant="assist"`）。
3. **空态收敛**
   - 新增筛选空态 `discover-filtered-empty-state`（当 `mediaLens !== "all"` 且无匹配作品时展示，提供「重置筛选」与「前往搜索」按钮）。
   - 当 `allFeedsEmpty()` 为真时隐藏下方空的 Bento 骨架/货架，避免双空态叠加。
4. **语义色与无障碍**
   - 全部新增容器/文字/边框均走 `useDiscoverSemanticPalette()`（`p().canvas` / `p().surfaceLow` / `p().outlineHairline` / `p().onSurface` / `p().onSurfaceVariant`），零硬编码 Hex。
   - 为页面根节点、主 `Scroll`、分类筛选条、筛选空态、各 `Chip` 与 `Button` 补齐 `string` 类型 `accessibilityLabel` 与 `accessibilityState`。
5. **导出与约束校验**
   - 保留原有全部常量、类型与 `PtiloDiscoverPage` 导出。
   - 未改动共享热点（`theme.json` / `venire-ui/src/index.ts` / `ledger/`）及任何禁改文件。
   - 未运行 `cargo` 与 `nsh test`。

## 验证
- `wc -l nsh/workbench/pages/PtiloDiscoverPage.tsx` -> `593` 行（`<= 600`）。
- 静态扫描 Hex / 禁用 NSH API（`numberOfLines` / `accessibilityRole` / `errorContainer` / `outline` / `key=` / `Each` / `If` / `Pressable` / `ScrollView` / `onCleanup`）-> 0 命中。
