# V29-R173-HEL-DET-CORE-B 详情基础原语闭环包 B 回执

- **批次**：`V29-R173-HEL-DET-CORE-B`
- **日期**：`2026-12-30`（本地会话 `2026-12-29`）
- **状态**：代码实改完成，零编译/零构建（统一由宿主机 AGY 兜底）

## 实改文件清单（5/5）

1. `nsh/packages/venire-ui/src/components/detail/DetailLaneBPrimitives.tsx`
   - `LaneBMiniPill` 补齐 `accessibilityState`（`selected`）及 `minWidth: 0` / `flexShrink: 1`。
   - `LaneBSectionHeader` 标题补齐 `minWidth: 0`，计数徽章与尾插槽补齐 `flexShrink: 0`。
   - `LaneBBentoSurface` 补齐 `minWidth: 0` 防止嵌套 flex 溢出。
   - `LaneBStatusNotice` 关闭与操作按钮补齐 `accessibilityState={{ disabled: false }}`、消息与操作文本补齐窄宽截断。
2. `nsh/packages/venire-ui/src/components/detail/PtiloDetailMediaModules.tsx`
   - 评论项作者/时间行补齐 `gap`、`flexShrink: 1` / `minWidth: 0` 与省略号。
   - 作品货架错误提示防裁切、重试按钮补齐 `accessibilityLabel`、货架卡片补齐 `accessibilityState` 及标题/画师窄宽截断。
   - 统计卡片行补齐 `flex-wrap`、`minWidth: 0` 与文本省略。
   - 媒体画布补齐 `accessibilityState` 与缺图标题 `flexShrink: 1`；缩放控制栏补齐 `flex-wrap` 与放大/缩小/重置的 `accessibilityState`。
3. `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarTabsAndOrder.tsx`
   - 多标签页项补齐 `accessibilityState={{ selected: active }}`，标题与副标题补齐 `flexShrink: 1` / `minWidth: 0`。
   - 模块顺序定制器头部补齐 `flex: 1, minWidth: 0` 防挤压“恢复默认”，重置按钮补齐 `accessibilityState`。
   - 列表项标题防裁切，上移/下移 `IconButton` 与 `Switch` 补齐 `accessibilityState`（`disabled` / `checked`）。
4. `nsh/packages/venire-ui/src/components/detail/PtiloImageDetailPage.tsx`
   - 新增 `sideDrawerVariantLabel()`，消除 `VenireNonModalSideDrawer` 副标题中的英文枚举泄漏。
   - 顶栏标题、会话错误、移动面板标题与宽屏双栏（`flex: 2/3`）补齐 `minWidth: 0` / `flexShrink: 1`。
   - 定制开关 `IconButton` 及侧栏 `ButtonGroupItem` 补齐 `accessibilityLabel` / `accessibilityState`。
5. `nsh/packages/venire-ui/src/components/detail/PtiloReaderDetailAdapter.tsx`
   - 标题、视口徽章与移动顶栏标题补齐 `textOverflow: "ellipsis"`、`flexShrink: 1`、`minWidth: 0`。
   - 收藏按钮补齐 `accessibilityState={{ selected: props.isBookmarked }}`；缩放/旋转 Chip 与按钮、标签 Chip、跳页与返回按钮补齐中文 `accessibilityLabel`。
   - 元数据行标签 `flexShrink: 0`、值补齐 `minWidth: 0` 与省略号；底部操作行补齐 `flex-wrap`。

## 规范核查

- 硬编码 Hex / 固定黑白 / 橄榄绿 / 青色：5 个目标文件均未新增或遗留硬编码色值，全部经 `VenireDetailScheme` / `useVenireExpressiveTheme().colors` 与 `detailHexAlpha` 驱动；已对照 `detail_tokens.ts` 确认 `errorContainer` / `onErrorContainer` / `outlineVariant` 均在类型定义内。
- NSH TSX 类型硬规：未使用箭头函数传递 `style` / `accessibilityLabel` / `accessibilityState`；未使用 `numberOfLines` 或 `accessibilityRole`。
- 工具与边界约束：仅使用 `view_file` / `replace_file_content` / `multi_replace_file_content` / `write_to_file`；未触碰 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` 或 `done_queue.jsonl`。

## 交接建议（AGY 兜底）

- 执行 TypeScript 检查与构建验证 5 个文件及依赖引用。
- 窄宽（<=360px）与暗亮主题实机/截图回归详情页、多标签侧栏与阅读器详情适配器。
