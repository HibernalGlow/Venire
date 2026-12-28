# V28-GEN-REWRITE-DISCOVER-CORE-R44 Handoff

- **Task**: `V28-GEN-REWRITE-DISCOVER-CORE-R44`（原地重写 `nsh/packages/venire-ui/src/components/discover/` 下 10 个核心 `.gen.tsx` 为真实可工作 NSH TSX 组件）
- **Date**: `2026-12-28`
- **Status**: `IMPL_COMPLETE`（静态卫生审计 + `tsc --noEmit` 过滤零报错；未伪造真机四联图 `VERIFIED`）
- **Strict Constraints**:
  - 严禁修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`（均未修改）。
  - 严禁 `git commit`（未执行）。
  - 所有原版 Dart 源码均以只读方式参考 `vendor/ptilo/flutter/lib/features/discover/*.dart`。
  - 保留全部原有 `export function Tree_...` 导出名（0 缺失），接入 `nsh-m3@0.3.3` 与 `useVenireExpressiveTheme()` 动态语义色（`venire-ui` 当前导出的主题 Hook 为 `useVenireExpressiveTheme`）。

## 重写前后统计对比

| 文件 | 行数（前 → 后） | `⟦nX⟧`（前 → 后） | `props.scope?.`（前 → 后） | `key="index"`（前 → 后） | `bulk_emit`（前 → 后） | 硬编码 hex | 保留导出 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `ptilo_artwork_feed.gen.tsx` | 18 → 192 | 0 → 0 | 4 → 0 | 0 → 0 | 1 → 0 | 0 | `Tree_buildPtiloArtworkFeedSliver` |
| `ptilo_artwork_magnifier_lens.gen.tsx` | 116 → 374 | 7 → 0 | 34 → 0 | 1 → 0 | 1 → 0 | 0 | 3/3 保留 |
| `ptilo_discover_shelf_list.gen.tsx` | 304 → 494 | 12 → 0 | 42 → 0 | 1 → 0 | 1 → 0 | 0 | 11/11 保留 |
| `ptilo_discover_sub_channel.gen.tsx` | 113 → 180 | 5 → 0 | 33 → 0 | 4 → 0 | 1 → 0 | 0 | 3/3 保留 |
| `ptilo_discover_view.gen.tsx` | 190 → 337 | 4 → 0 | 52 → 0 | 3 → 0 | 1 → 0 | 0 | 8/8 保留 |
| `ptilo_feed_card_metadata.gen.tsx` | 123 → 329 | 2 → 0 | 36 → 0 | 1 → 0 | 1 → 0 | 0 | 7/7 保留 |
| `ptilo_feed_cards.gen.tsx` | 159 → 316 | 4 → 0 | 45 → 0 | 2 → 0 | 1 → 0 | 0 | 6/6 保留 |
| `ptilo_feed_layout_action.gen.tsx` | 10 → 92 | 0 → 0 | 0 → 0 | 0 → 0 | 1 → 0 | 0 | `Tree_ptiloFeedLayoutAction` |
| `ptilo_feed_tag_and_article_cards.gen.tsx` | 54 → 220 | 3 → 0 | 14 → 0 | 2 → 0 | 1 → 0 | 0 | 3/3 保留 |
| `ptilo_masonry_grid.gen.tsx` | 12 → 168 | 0 → 0 | 3 → 0 | 0 → 0 | 1 → 0 | 0 | `Tree_PtiloSliverMasonryGrid_build` |
| **合计** | **1,101 → 2,702** | **37 → 0** | **263 → 0** | **14 → 0** | **10 → 0** | **0** | **44/44 保留** |

所有 10 个文件均为 `numberOfLines=0`、`<svg>=0`、单文件最大 `494` 行（严格 `<= 1000`）。

## 关键功能还原点

1. `ptilo_masonry_grid.gen.tsx`：还原 `computePtiloAspectRatio`、`computePtiloAspectRatioOrNull`、`computeAdaptiveColumnCount`、`partitionIntoColumns`，实现自适应列数瀑布流与横向模式，空态提示。
2. `ptilo_feed_layout_action.gen.tsx`：还原布局切换按钮（`masonry`/`grid`/`stream` 循环及可选密度弹窗回调），复用 `nsh-m3` `Button`/`IconButton`。
3. `ptilo_artwork_feed.gen.tsx`：统一瀑布流/单列信息流渲染器，支持调用方自定义 `renderCard` 与默认卡片回退（无假数据），支持画师空 ID 回落详情页。
4. `ptilo_feed_tag_and_article_cards.gen.tsx`：还原 `PtiloHotTagClusterCard`（单图铺满 / 2–3 图拼贴）与 `PtiloSpotlightArticleCard`（16:9 封面 + 分类角标 + 发布日期）。
5. `ptilo_artwork_magnifier_lens.gen.tsx`：还原磁力放大镜悬浮详情卡（角标、标题/系列、画师、留存/下载/收藏操作、计数/尺寸/日期指标片、标签列表及摘要清洗）。
6. `ptilo_feed_card_metadata.gen.tsx`：还原卡片元数据子组件（标题、画师与关注标记、收藏数、快速下载、标签列表与角标组）。
7. `ptilo_feed_cards.gen.tsx`：还原 `PtiloOverlayArtworkCard`（`overlay` / `below` / `minimal` 三种信息栏样式、角标与留存位）、`PreviewHiddenAnchorSlot`、`CornerBadge` 与 `PtiloDiscoverSectionCard`。
8. `ptilo_discover_shelf_list.gen.tsx`：还原横向货架列表、当前最热 Hero Bento（#1/#2/#3 非对称布局 + 热榜入口）、最新投稿脉冲条、本月收藏精选 Bento、骨架屏及空态重试卡。
9. `ptilo_discover_sub_channel.gen.tsx`：还原推荐/排行/关注/最新子频道 `ButtonGroup` 切换、排行榜周期选择（日/周/月/原创/新人）、布局切换、刷新、加载更多与末页提示。
10. `ptilo_discover_view.gen.tsx`：还原发现页主货架视图（趋势标签、当前最热、本月精选、最新投稿、Pixivision 特辑）及子频道切换，全部由外部 props 驱动。

## 校验结果

- 静态卫生审计（Python）：`exit 0`，10 个文件 `⟦⟧=0`、`bulk=0`、`scope=0`、`keyIdx=0`、`hex=0`、`nl=0`、`svg=0`、`missing=[]`。
- TypeScript 校验：`npx tsc --noEmit -p nsh/workbench/tsconfig.json`（过滤 10 个目标文件）`exit 0`，输出 `ZERO_TS_ERRORS_IN_R44_FILES`。
