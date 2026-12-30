# V29-R163-HEL-UI-PG-QR-SHELL 回执

- **日期**：2026-12-30（本地 2026-12-29T18:29-08:00）
- **目标文件**：`nsh/workbench/pages/PtiloQuickReviewShellPage.tsx`
- **契约保持**：完整保留 `QuickReviewPersistError`、`formatQuickReviewPersistError`、`PtiloQuickReviewShellPageProps`、`PtiloQuickReviewShellPage` 导出与全部 `~/.freya/` 存储键读写逻辑。
- **未触碰**：`App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`。

## 实质性 UI 与无障碍改进

1. **动态明暗语义色**
   - 接入 `useVenireExpressiveTheme()`（`expressive_theme.tsx` 已核实），根容器与状态条、错误提示、空态卡片统一使用 `scheme().surface`、`surfaceContainerLow`、`surfaceContainerHigh`、`outlineVariant`、`onSurface`、`onSurfaceVariant`、`primaryContainer`/`onPrimaryContainer`、`secondaryContainer`/`onSecondaryContainer`、`tertiaryContainer`/`onTertiaryContainer`、`error` 等动态明暗色角色。
2. **壳层状态条与控制按钮（`qr-shell-status-bar`）**
   - 新增当前视图模式（卡片栈 / 信息流 / 网格 / 瀑布流）、批次编号与已审计数、自动续批徽标及待浏览数量提示。
   - 补齐「上一批」「撤销」「暂停/开始批次」「气泡」控制按钮的 `accessibilityLabel` 与外层 `View` 的 `accessibilityState`（`disabled` / `selected`）。
3. **持久化错误状态提示（`qr-shell-persist-error`）**
   - 将保存异常提升为壳层可见卡片提示，使用 `scheme().error` 边框与文字，附 `accessibilityLabel`、`accessibilityState={{ expanded: true }}` 及「知道了」忽略按钮（`qr-shell-dismiss-error-btn`）。
4. **壳层空态（`qr-shell-empty-state`）**
   - 当 `artworks.length === 0` 时渲染居中空态卡片，补充 `accessibilityLabel` 与 `accessibilityState={{ busy: false }}`，提供「恢复默认配置」（`qr-shell-empty-reset-btn`）及可选「查看气泡」（`qr-shell-empty-bubbles-btn`）操作入口。

## 验证说明

- 按工具约束未执行 `run_command` / `grep_search` / `list_dir`；仅使用 `view_file` / `replace_file_content` / `write_to_file`。
- 新增导入全部来自已核实模块：`nsh`（`signal, Text, View, type JSX`）、`nsh-m3`（`Badge, Button, Card`）、`expressive_theme.tsx`（`useVenireExpressiveTheme`）。
- 构建、类型检查、测试与提交交由宿主机 AGY 兜底。
