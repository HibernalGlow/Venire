# V29-R177-HEL-SPLIT-DL-PROG

- **状态**: 已完成拆分（零编译，待宿主机 AGY 构建/测试/提交）
- **目录**: `nsh/packages/venire-ui/src/components/downloads/`

## 变更文件
1. **新增** `PtiloDownloadProgressParts.tsx` (~303 行)
   - 迁出 `PtiloDownloadStatusChipProps` / `PtiloDownloadStatusChip`
   - 迁出 `PtiloDownloadCompactStatsBarProps` / `PtiloDownloadCompactStatsBar`
2. **瘦身** `PtiloDownloadProgressAndStatus.tsx` (原 ~600+ 行 → ~394 行，目标 <=450 行)
   - 保留 `PtiloDownloadTaskStatusCardProps` / `PtiloDownloadTaskStatusCard`
   - 保留 `PtiloDownloadConfirmDialogProps` / `PtiloDownloadConfirmDialog`
   - 完整再导出 `PtiloDownloadStatusChip`、`PtiloDownloadCompactStatsBar`、`PtiloDownloadStatusChipProps`、`PtiloDownloadCompactStatsBarProps`，零调用方破坏。

## 约束核对
- 未调用 `run_command` / `grep_search` / `list_dir`
- 未改动任何既有 `export` 签名
- 未新增 `style`/`accessibilityLabel`/`accessibilityState` 箭头函数、`numberOfLines`/`accessibilityRole` 或未定义 token
- 未触碰 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`App.tsx`、`NSH-88`、`done_queue.jsonl`
