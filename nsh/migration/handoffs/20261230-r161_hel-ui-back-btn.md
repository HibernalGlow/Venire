# V29-R161-HEL-UI-BACK-BTN 回执

- **任务**：`VenireFloatingBackButton.tsx` UI 与无障碍打磨
- **修改文件**：`nsh/packages/venire-ui/src/components/chrome/VenireFloatingBackButton.tsx`
- **日期**：2026-12-30

## 改动摘要
1. **无障碍补齐**：
   - 保留 `role="button"`，在根节点 `<View>` 新增 `accessibilityState={{ disabled: isDisabled(), expanded: expanded() }}`。
   - 对 `label` / `shortcutHint` / `accessibilityLabel` 增加 `.trim()` 兜底，避免传入空白字符串时丢失默认中文标签 `返回` 或出现空括弧。
   - 同步更新文件头 JSDoc 无障碍契约说明。
2. **浅/深色动态对比度增强（零硬编码静态色）**：
   - 全部颜色继续由 `resolveChromePalette(resolvedIsDark(), resolvedMode())` 驱动，无任何静态 hex 阻断动态主题。
   - 常态底色透明度从 `0.78` 调整为浅色 `0.88` / 深色 `0.86`（展开 `0.94`、按下 `0.97`、禁用 `0.56`）。
   - 常态描边改为动态 `palette().outline`（浅色 `0.42` / 深色 `0.48`），展开态 `palette().primary`（浅色 `0.52` / 深色 `0.62`），禁用态 `palette().outlineVariant`（浅色 `0.6` / 深色 `0.55`），图标禁用态透明度由 `0.45` 提至 `0.58`，容器禁用整体透明度由 `0.55` 提至 `0.62`。
   - 快捷键提示胶囊改用 `shortcutText()` 判定，背景透明度 `0.92`、描边改用 `palette().outline`（浅色 `0.35` / 深色 `0.42`）。

## 契约与约束核对
- 原有 props（`VenireFloatingBackButtonProps`）与全部 export（`FloatingBackCorner`、`FloatingBackPositionStyle`、`resolveFloatingBackCornerStyle`、`VenireFloatingBackButton`）均未变更，未新增导入。
- 未改动 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 及 `done_queue.jsonl`。
- 仅使用 `view_file` / `replace_file_content` / `write_to_file`，未调用 `run_command` / `grep_search` / `list_dir`。
- 构建/测试/提交交由宿主机 AGY 兜底执行。
