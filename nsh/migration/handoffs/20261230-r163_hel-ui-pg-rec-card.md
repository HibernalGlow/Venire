# 20261230-r163_hel-ui-pg-rec-card

- **任务**: V29-R163-HEL-UI-PG-REC-CARD（推荐页卡片无障碍、徽标可读性与动态明暗语义色）
- **改动文件**: `nsh/workbench/pages/ptilo_recommend_page_cards.tsx`
- **状态**: 已完成源码修改；测试/构建/提交交由宿主机 AGY 兜底

## 主要改动
1. **无障碍标签补全**
   - `ExpressiveRankBadge`: 外层补充 `accessibilityLabel="排名第 N 名"`（#1/#2/#3/#4+）。
   - `HistoryBatchCard`: 批次入口补充 `accessibilityLabel`，包含批次名称、件数与完成/已加载页数状态。
   - `RecommendArtworkCard`:
     - 外层卡片补充聚合 `detailA11yLabel`（`打开作品详情：<title>，作者…，页数/AI/R-18，收藏数`）。
     - `PtiloBookmarkHeartButton`（`overlay` 与 `below`/`classic` 双模式）补充带作品名的 `accessibilityLabel`（`收藏/取消收藏 <title>`）。
     - 作者入口（`overlay` 模式及新增 `below`/`classic` 模式可点击包裹）补充 `accessibilityLabel="查看作者 <artistName>"`。
     - `overlay` 顶部标签补充 `accessibilityLabel="按标签 <tag> 筛选"`。
     - 多图预览条（存在第二页且传入 `onOpenReader` 时）补充 `role="button"` 与 `accessibilityLabel="预览第 2 页：<title>"`。
2. **徽标可读性与窄卡适配**
   - 左上角 `Badge` 容器增加 `right: 8`、`flexWrap: "wrap"`、`rowGap: 4` 与汇总 `accessibilityLabel`，避免窄卡溢出裁切。
   - `overlay` 标签胶囊微调为 `paddingHorizontal: 7`、`paddingVertical: 2`、`borderRadius: 8` 并增加 `0.5px` `palette.outlineVariant` 描边。
   - `overlay` 作者头像圆标与多图第二页预览条增加 `0.5px` `palette.outlineVariant` 描边以增强明暗主题边缘分离度。
3. **动态明暗语义色对齐**
   - 两处 `PtiloBookmarkHeartButton` 均显式传入 `color={palette.heartCoral}`，使已收藏实心心形与相邻收藏数图标动态语义色一致。
   - `below`/`classic` 模式收藏按钮增加圆角衬底（已收藏 `palette.surfaceContainerHigh` / 未收藏 `rgba(18, 18, 18, 0.34)` + `palette.outlineVariant` 描边），解决浅色主题下白色空心心形对比度不足问题。
   - `overlay` 作者名文字透明度微调 `0.82 -> 0.86` 提升可读性。

## 契约与红线检查
- `ExpressiveRankBadge` / `HistoryBatchCard` / `RecommendArtworkCard` 原有 props 与 export 契约完全保持不变。
- 未新增任何导入；未改动 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 或 `done_queue.jsonl`。
- 按工具铁律未执行 `run_command` / `grep_search` / `list_dir`，待宿主机 AGY 运行 typecheck、构建、视觉验收与提交。
