# V29-R167-HEL-UI-DET-ARTMIX 回执

- 日期：2026-12-30（任务标识 r167_hel-ui-det-artmix）
- 修改文件：`nsh/packages/venire-ui/src/components/detail/ptilo_artist_mix_controls.tsx`
- 契约检查：未改动任何 `props` / `export`（`PtiloArtistMixToolbarProps`、`PtiloArtistMixToolbar`、`PtiloArtistMixFooterProps`、`PtiloArtistMixFooter`、`Tree__PtiloArtistMixToolbarState_build`、`Tree__PtiloArtistMixFooter_build`），未新增导入。

## 改动摘要

1. **动态明暗语义色与层级边界**
   - 排序标签与「仅收藏」按钮补齐 `1px` 语义边框：选中态使用 `primary` 边框 + `primaryContainer` 背景 + `onPrimaryContainer` 文字/图标，未选中态使用 `outlineVariant` 边框 + `surfaceContainerHigh` 背景 + `onSurface` 文字，提升亮/暗主题对比度。
   - 搜索输入框容器补齐 `outlineVariant` 边框与 `surfaceContainerHigh` 背景。
   - Footer「加载更多」在 `loading` 态切换至 `surfaceContainerHigh` + `onSurfaceVariant`（`opacity: 0.72`），上下翻页按钮在禁用态切换至 `surfaceContainerHigh` + `outlineVariant` 边框 + `onSurfaceVariant` 图标（`opacity: 0.55`），避免暗色/亮色下对比不足。

2. **无障碍属性补齐**
   - `SORT_OPTIONS` 增加中文 `accessibilityLabel`（按最新发布/最早发布/热度/评分/标题排序），每个排序 `Pressable` 补齐 `accessibilityLabel` 与 `accessibilityState={{ selected }}`。
   - 「仅收藏」按钮补齐动态 `accessibilityLabel`（仅看收藏 / 取消仅看收藏）与 `accessibilityState={{ selected }}`。
   - 「加载更多」补齐 `accessibilityLabel` 与 `accessibilityState={{ disabled, busy }}`。
   - 分页「上一页」「下一页」按钮补齐 `accessibilityLabel` 与 `accessibilityState={{ disabled }}`；页码文本补齐 `accessibilityLabel`（当前第 X 页，共 Y 页）。

3. **中文标签可读性优化**
   - 排序标签与「仅收藏」字号统一提升至 `13`、`lineHeight: 18`，字重由偏粗的 `"800"` 调整为选中 `"700"` / 未选中 `"500"`~`"600"`，并适度放宽 pill 内边距与间距（`paddingHorizontal: 12~14`、`paddingVertical: 7~9`、翻页按钮 `36x36`）。
   - 加载文案由「加载中…」调整为「正在加载…」，与无障碍播报保持一致。

## 约束遵守

- 未调用 `run_command` / `grep_search` / `list_dir`。
- 未改动 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` 及 `done_queue.jsonl`。
- 未执行编译/测试/提交，交由宿主机 AGY 兜底验证。
