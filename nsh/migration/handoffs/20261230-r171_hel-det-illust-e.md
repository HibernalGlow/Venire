# V29-R171-HEL-DET-ILLUST-E 回执

- **批次**：插画详情布局闭环包 E（5 文件）
- **目录**：`nsh/packages/venire-ui/src/components/detail/`
- **状态**：已完成源码实改，未执行编译/测试/构建/提交（交由宿主机 AGY 兜底）

## 修改清单

1. `ptilo_detail_download_feedback.tsx`
   - 补齐 `queued`（排队等待下载原图…）、`cancelled`（下载已取消）、`idle`（等待开始下载原图）中文状态文案，保持原 `DownloadTaskStatus` 与导出契约。
   - 进度卡片、进度条、`定位文件` / `重试` 按钮补齐 `role="button"`、`accessibilityLabel`、`accessibilityState`（含 `busy`/`disabled`）。
   - 状态行与文本补充 `minWidth: 0`、`flexShrink: 1`，操作按钮补充 `flexShrink: 0` 防窄宽裁切。
   - 全程使用 `theme().scheme.*` 动态明暗语义色，无硬编码色值。

2. `ptilo_detail_illust_danmaku.tsx`
   - 将 `visibleItems`、`shouldRenderOverlay`、`topPercent`、`alpha` 改为响应式派生函数，保证状态/透明度/源过滤动态生效。
   - 弹幕浮层与单项芯片补齐中文 `accessibilityLabel`（区分标签弹幕/评论弹幕，消除英文枚举外露）。
   - 单项芯片增加 `maxWidth: "100%"`、`flexShrink: 1`、`outlineVariant` 动态语义描边，文本补充 `numberOfLines={1}` 与 `flexShrink: 1` 防溢出。

3. `ptilo_detail_illust_layout.tsx`
   - 将 5 个布局函数的 `style` 统一改为 `() => ({ ... })` 响应式写法，确保明暗主题与动态色切换实时生效。
   - 操作栏补充 `flexWrap: "wrap"`、`rowGap: 6`、`minWidth: 0`、`flexShrink: 1`；各区域容器补充 `minWidth: 0`。
   - 补齐操作栏、空态卡片、卡片列表、主布局、侧栏优先布局、堆叠式布局的中文 `accessibilityLabel`。
   - 保留原有侧栏 `flexShrink: 0` 与全部 `Tree__*` 导出契约。

4. `ptilo_detail_illust_modes.tsx`
   - `IllustPageTile`、`IllustTopThumbnailDock` 与重试按钮补齐 `accessibilityLabel`、`accessibilityState`（含 `selected`/`disabled`）。
   - 空白预览兜底文案统一为“暂无图片预览”并居中防裁切；多页缩略图栏与 `quickStripSlot` 补充 `flexWrap: "wrap"` 与 `minWidth: 0`。
   - `SectionCard` 标题补充 `numberOfLines={2}` 与 `flexShrink: 1`，保留全部 `Tree__*` 导出契约。

5. `ptilo_detail_image_interaction_card.tsx`
   - `distancePaging` 与 `threshold` 改为响应式派生函数。
   - 阈值预设按钮由 `View` 升级为 `Pressable`（来自 `nsh`），补齐 `accessibilityLabel` 与 `accessibilityState`（`selected`）。
   - 3 个开关行容器补齐中文 `accessibilityLabel` 与 `accessibilityState`（`checked`），文本列补充 `minWidth: 0`、`flexShrink: 1` 防窄宽裁切。
   - 阈值行与预设行补充 `flexWrap: "wrap"`、`minWidth: 0`、`minWidth: 44`。

## 约束自检

- 未调用 `run_command` / `grep_search` / `list_dir`
- 未改动 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` Telegram 业务码
- 未写入 `done_queue.jsonl`
- 未破坏原有 props/export 契约
