# V29-R175-HEL-SPLIT-DL-HIST 回执

- **任务**: 拆分 `nsh/packages/venire-ui/src/components/downloads/ptilo_download_history_widgets.tsx`（原 827 行）为两个内聚模块。
- **结果**:
  - 新增 `nsh/packages/venire-ui/src/components/downloads/ptilo_download_history_parts.tsx`：迁出 `PtiloDownloadHistoryMenuProps`、`HistoryMenuRow`（内部）、`PtiloDownloadHistoryMenu`、`HistoryBadge`、`PtiloDownloadHistoryTileProps`、`PtiloDownloadHistoryTile`。
  - 瘦身 `nsh/packages/venire-ui/src/components/downloads/ptilo_download_history_widgets.tsx`：保留 `ConfirmDialogProps`、两个确认弹窗、`PtiloDownloadHistoryControls`、`PtiloDownloadHistorySliver` 与全部 `Tree_*` 包装函数；引入并在原文件顶部通过 `export { ... } from "./ptilo_download_history_parts"` 完整再导出所有迁出符号与类型。
- **导出完整性**: 原文件全部 19 个既有 `export` 完整保留，无签名变动、无删除。
- **约束核对**:
  - 未使用 `run_command` / `grep_search` / `list_dir`；仅使用 `view_file` / `write_to_file`。
  - 未引入新的箭头函数 `style`/`accessibilityLabel`/`accessibilityState` 或 `numberOfLines`/`accessibilityRole`。
  - 未改动 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` 或 `done_queue.jsonl`。
- **待办**: 编译、类型检查、测试与提交交由宿主机 AGY 兜底执行。
