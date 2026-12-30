# V29-R162-HEL-UI-PG-FLW-CARD 回执

- **日期**：2026-12-30
- **任务**：关注动态卡片（`ptilo_following_page_cards.tsx`）动态明暗语义色、无障碍标签与缺图兜底可读性优化
- **改动文件**：`nsh/workbench/pages/ptilo_following_page_cards.tsx`

## 变更摘要

1. **动态明暗语义色**
   - `FollowingArtworkCard` 底部 scrim 上的收藏数 `♥` 改用 `scrimHeartColor`（暗色取 `theme().colors.error`，亮色取 `theme().colors.errorContainer`），避免亮色模式下深红 `error` 在深色遮罩上对比度不足。
   - 底部遮罩透明度由 `0.78 / 0.72` 微调为 `0.8 / 0.74`，未收藏心形图标提升至 `rgba(255, 255, 255, 0.92)`。
2. **无障碍标签（打开详情 / 作者 / 收藏）**
   - `FollowingArtworkCard` 卡片外层 `role="button"` 补充 `accessibilityLabel`：`打开作品详情：${safeTitle}，作者：${safeArtist}`。
   - 网格卡与信息流 Bento 卡作者区 `role="button"` 补充 `accessibilityLabel`：`查看作者：${safeArtist}`。
   - 网格卡收藏 `IconButton` 的 `accessibilityLabel` 细化为 `取消收藏：${safeTitle}` / `收藏：${safeTitle}`。
   - `FollowingStreamBentoCard` 动作按钮补充 `testID`（`following-stream-detail-${art.id}`、`following-stream-bookmark-${art.id}`，已核查 `VenireCoverTintedBentoAction` 契约支持）。
3. **空状态与缺图兜底可读性**
   - `FollowingArtworkCard` 缺图时不再渲染 `null`，改为在底部遮罩上方（`pb-[68px]`）展示 `surfaceContainerHighest` + `onSurfaceVariant` 居中文案兜底（`safeSourceLabel` + 存在来源标签时附加 `暂无预览图`）。
   - `FollowingStreamBentoCard` 缺图占位同步切换为 `surfaceContainerHighest` + `safeSourceLabel` + `暂无预览图` 提示。
   - 为标题、作者、日期、来源标签与计数添加空值兜底（`未命名作品` / `未知作者` / `最近更新` / `暂无封面` / `?? 0`）。

## 约束核对

- 原有 `props` 与 `export` 契约（`ArtistAvatarCircle`、`FollowingArtworkCard`、`FollowingStreamBentoCard`）保持不变。
- 未新增任何导入。
- 未触碰 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 及 `done_queue.jsonl`。
- 按工具约束未执行 `run_command` / `grep_search` / `list_dir`；测试、构建与提交交由宿主机 AGY 兜底。
