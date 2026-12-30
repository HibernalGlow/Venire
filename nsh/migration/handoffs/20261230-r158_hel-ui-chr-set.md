# V29-R158-HEL-UI-CHR-SET Handoff

- **日期**: 2026-12-29
- **改动文件**: `nsh/packages/venire-ui/src/components/chrome/ConnectedSettingsToolbar.tsx`
- **任务目标**: 完成 `ConnectedSettingsToolbar` 两项可见 UI 改进，不改动契约与共享热点。

## 变更摘要

1. **修复英文枚举泄漏**：
   - 新增 `SORT_LABELS: Record<ToolbarSortMode, string>`（`latest: "最新"` / `score: "最高分"` / `random: "随机"`）。
   - 从 `CARD_STYLE_OPTIONS` 与 `SORT_LABELS` 映射 `cardStyleLabel()` / `sortLabel()`。
   - 顶部摘要 `connected-settings-active-summary` 由 `{`${cardStyle()} · ${sortMode()}`}` 改为 `{`${cardStyleLabel()} · ${sortLabel()}`}`（如 `图下信息 · 最新`）。
   - `ConnectedButtonGroup` 的 `items` 标签同步复用 `SORT_LABELS`，避免文案分叉。
2. **`compact` 态容器联动缩放**：
   - 外层容器 `padding: props.compact ? 10 : 14`、`borderRadius: props.compact ? 16 : 20`、`rowGap: props.compact ? 8 : 10`。

## 契约与约束核对

- 原有 `testID`（`connected-settings-toolbar`、`connected-settings-active-summary`、`connected-settings-card-style`、`connected-toolbar-sort`）、`props`、导出类型与图标导入均保持不变。
- 未新增未核实图标导出名，未触碰 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 或 `done_queue.jsonl`。
- 按工具铁律未执行 `run_command` / `grep_search` / `list_dir`；测试、构建与提交由宿主机 AGY 兜底。
