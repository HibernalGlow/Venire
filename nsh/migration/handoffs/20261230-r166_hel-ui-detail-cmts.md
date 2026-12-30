# 20261230-r166_hel-ui-detail-cmts

- 任务：`V29-R166-HEL-UI-DETAIL-CMTS`
- 文件：`nsh/packages/venire-ui/src/components/detail/PtiloDetailCommentsAndSwipe.tsx`
- 约束核验：未新增未核实导入；props/export 契约保持不变；未触碰 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` Telegram 业务码及 `done_queue.jsonl`；未调用 `run_command`/`grep_search`/`list_dir`。

## 改动摘要
1. 评论楼层与子回复动态明暗语义色：
   - 楼层点赞图标/计数按 `liked()` 与 `isLocal` 切换 `primary` / `onSecondaryContainer` / `onSurfaceVariant`。
   - 子回复左侧竖线与作者/正文色随 `isLocal` 切换 `onSecondaryContainer` / `outlineVariant` / `onSurface` / `onSurfaceVariant`。
   - 子回复点赞按钮新增 `FAVORITE` `leadingIcon`（按点赞态与 `isLocal` 切换语义色）。
2. 无障碍属性（`accessibilityLabel` / `accessibilityState`）：
   - 作者可点击区补齐 `accessibilityLabel`；楼层/子回复点赞按钮补齐 `accessibilityState={{ selected }}` 与动态 `accessibilityLabel`。
   - 回复展开/收起 `Chip` 补齐 `accessibilityLabel` 与 `accessibilityState={{ expanded }}`。
   - 加载态补齐 `accessibilityState={{ busy: true }}`；加载更多与发送按钮补齐 `accessibilityState={{ busy, disabled }}` 与 `accessibilityLabel`。
   - 错误提示与重试/返回按钮补齐 `accessibilityLabel`（复用既有 `detail.retry_comments_a11y`、`common.back`）。
3. 加载态/空评论态中文文案与容器：
   - 加载态保持 `detail.loading_comments`（“正在加载评论…”），补齐语义状态。
   - 空评论态升级为 `surfaceContainerLow` 圆角卡片，组合展示既有中文键 `detail.no_comments`（“暂无评论”）与 `detail.comments_empty_prompt`（“还没有评论，来写下第一条吧”），并补齐组合 `accessibilityLabel`。
4. 滑动手势导航栏（`PtiloDetailSwipeContainer`）：
   - 底部导航栏增加 `surfaceContainerLow` 背景与 `outlineVariant` 顶边分隔，适配明暗模式。
   - 新增 `atStart` / `atEnd` 边界判定，上下项图标在边界降级为 `onSurfaceVariant`（保留 `onPress` 以便触发边界回弹提示），并补齐 `accessibilityState={{ disabled }}` 与边界中文提示 `accessibilityLabel`/`tooltip`。
   - 边界提示 `Chip` 与页码计数器补齐 `accessibilityLabel`（复用 `detail.page_of_total_a11y`）。

## 待宿主机 AGY 兜底
- 请宿主机运行 TypeScript 类型检查与对应单测/渲染测试验证 `accessibilityState` 属性及明暗主题快照。
