# V29-R167-HEL-UI-DET-AICMP 回执

- 日期：2026-12-30（本地 2026-12-29）
- 目标文件：`nsh/packages/venire-ui/src/components/detail/ptilo_ai_compare_viewer.tsx`
- 契约检查：未新增导入、未改动 props / export 签名（保留 `CompareBadge`、`PtiloAiCompareViewer` 及全部 `Tree_*` 与工具函数导出）。

## 改动摘要

1. **滑块与控件无障碍（`accessibilityLabel` / `accessibilityState`）**
   - `ai_compare_stage`：根据原图/增强图就绪态动态输出中文 `accessibilityLabel`，并补充 `accessibilityState={{ disabled: !hasAnyImage() }}` 与完整比例 `accessibilityValue.text`。
   - `ai_compare_reset_button`：补充 `accessibilityState={{ selected: isDefaultSplit() }}` 与动态中文文案（当前已为默认 50% / 重置提示当前占比）。
   - `ai_compare_nudge_left` / `ai_compare_nudge_right`：边界时设置 `disabled`、`accessibilityState={{ disabled }}` 与最小/最大比例中文提示。
   - `ai_compare_preset_*`：增强已选/未选时的双侧占比中文 `accessibilityLabel`，保留 `accessibilityState={{ selected }}`。
2. **动态明暗语义色**
   - 仅沿用组件内已核实的 `theme().scheme.*` 令牌（`primary`、`primaryContainer`、`onPrimaryContainer`、`surface`、`surfaceContainerLow`、`surfaceContainerHigh`、`onSurface`、`onSurfaceVariant`、`outlineVariant`）。
   - 重置/预设/微调/关闭按钮及分割线补充 `outlineVariant` / `surface` 描边与禁用态透明度，提升明暗主题及浅/深图像背景下的辨识度。
3. **中文空态与待加载提示**
   - 对 `originalUrl` / `enhancedUrl` 进行 `.trim()` 判空，避免空白字符串传入 `<Image src="" />`。
   - 双图均为空时在画布居中展示 `ai_compare_empty_state`（“暂无可对比图片 / 等待原图与 AI 增强图加载”）。
   - 单侧缺失时更新对应图层 fallback、角标徽章（`原图待加载` / `AI 增强待加载`）及底部 `ai_compare_status_hint` 状态文案。

## 约束遵守

- 未调用 `run_command` / `grep_search` / `list_dir`
- 未改动 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88`、`done_queue.jsonl`
- 零编译：交由宿主机 AGY 执行类型检查、测试与提交。
