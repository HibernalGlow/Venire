# V28-CORE-NSH3-MASONRY-R22 Handoff — NSH-3 Masonry & Feed Cards

- **Task**: `NSH-3` (`V28-CORE-NSH3-MASONRY-R22`)
- **Date**: `2026-12-28`
- **Status**: `In Progress` / `PARTIAL`

## 审计结论

仓库无 `components/masonry/` 目录，实际组件真源位于：
- `nsh/packages/venire-ui/src/components/discover/PtiloMasonryGrid.tsx`
- `nsh/packages/venire-ui/src/components/cards/{PtiloOverlayArtworkCard,PtiloArtworkBadgeRow,PtiloBookmarkHeartButton,PtiloTrendingTagCard}.tsx`

扫描结果：
- 残留 `numberOfLines`：**0**
- 残留内联 `<svg>` / `<Svg>`：**0**
- 硬编码 hex：`PtiloMasonryGrid.tsx` / `PtiloOverlayArtworkCard.tsx` / `PtiloArtworkBadgeRow.tsx` 均为 **0**；仅 `PtiloBookmarkHeartButton.tsx:96` 保留规范收藏心形 `#81D4C2`、`PtiloTrendingTagCard.tsx:33-36` 保留四族 EnergyUI 语义渐变色对。
- 列数与宽高比数学验算：移动 `<520` 为 `2` 列、桌面 `1180..1519` 为 `5` 列、`cardMinWidthDp` 上限 `8`（对齐 `ptilo_social_feed_layout.dart:88`）、宽高比钳制 `[0.60, 1.25]`、未知尺寸回退 `0.85`、无界瀑布流 `PTILO_MASONRY_MIN_CARD_HEIGHT = 144`。

## 改动文件

1. `nsh/packages/venire-ui/src/components/discover/PtiloMasonryGrid.tsx`
   - 修正 L99 过时 JSDoc 注释 `capped at \`7\`` → `capped at \`8\``，与实际 `clamp(raw, minCols, 8)` 一致。
2. `nsh/workbench/FeedCardsShowcase.test.tsx`
   - 合并去重 `PtiloMasonryGrid` 导入，新增 `PtiloMasonryGrid mobile 2-col / desktop 5-col / clamp(8) and aspect ratio invariants` 回归测试。
3. `backlog/tasks/nsh-3 - Group-D-PtiloFeedCards-真实导入基线重采与-4-Panel-对比.md`
   - 追加 `V28-CORE-NSH3-MASONRY-R22` 记录，维持 `In Progress` / `PARTIAL`。

## 命令与退出码

- `python3` 扫描脚本 → **`exit 0`**
- `python3` 补丁脚本 → **`exit 0`**
- Zeron CLI（`glow-air`）`cd nsh/workbench && nsh check --offline`：
  - 首跑 `exitCode: 1`（检出 `FeedCardsShowcase.test.tsx` 重复导入），去重后复跑 **`exit 0`**（`durationMs: 4200`，`✓ No type errors in .`）。

## 阻塞

- 仍待 `zephyr` Rust build hook 阻塞解除并在 2× Retina DPR 下完成真实导入基线重采与 4-Panel `>=95%` 验收，维持 `PARTIAL`。
