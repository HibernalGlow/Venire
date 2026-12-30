# V29-R161-HEL-UI-DISC-VIEW 回执

- 日期：2026-12-30
- 目标文件：`nsh/packages/venire-ui/src/components/discover/ptilo_discover_view.tsx`
- 关联目录：`/Users/glow/Base/Code/Freya/Venire`（已关联）
- 状态：已完成最小手术修改（未触碰 `App.tsx` / `vendor/` / `theme.json` / `venire-ui/src/index.ts` / `ledger/` / `done_queue.jsonl`）

## 变更摘要

1. **趋势标签（`hotTags`）加载态与空态**：
   - 在 `Tree__PtiloDiscoverViewState__buildShelfHomeContentForWidth_buildDiscoverWidget` 引入已有 `useVenireExpressiveTheme()`。
   - `hotTags.length === 0` 时补齐语义色占位容器（`surfaceContainerLow` + `onSurfaceVariant`），区分：
     - 加载中：`正在加载趋势标签…`（副标题同步为 `正在同步热门标签…`，`accessibilityLabel="正在加载趋势标签"`）
     - 空态：`暂无趋势标签，点击右上角“刷新”重试或前往搜索`（`accessibilityLabel="暂无趋势标签，可点击刷新重试或前往搜索"`）
2. **切换与操作控件无障碍标签**：
   - `ptilo_discover_reorder_btn` 的 `accessibilityLabel` 改为随 `isReordering` 动态切换：`完成发现页小组件布局编辑` / `定制发现页小组件布局`。
   - 刷新按钮 `accessibilityLabel` 改为随 `loading` 动态切换：`正在刷新发现页货架` / `刷新发现页货架`。
   - 编辑模式提示条（`isReordering`）补充 `accessibilityLabel="编辑模式：可调整发现页货架与展示顺序"`。
3. **语义色核查**：
   - 本文件内无硬编码灰/白/黑底色或字色，全部沿用 `theme().colors.*` 与 `containerColor="primaryContainer"`。
   - 仅核查确认同级 `ptilo_feed_cards.tsx` / `ptilo_feed_tag_and_article_cards.tsx` 的 props 契约，未改动其他文件。

## 契约与验证

- `PtiloDiscoverViewProps` 与全部 `export` 签名保持不变；无新增导入。
- 本次严格遵守工具约束（仅使用 `view_file` / `replace_file_content` / `write_to_file`），类型检查、构建、视觉核验与提交交由宿主机 AGY 兜底。
