# V29-R176-HEL-SPLIT-DL-TOOLS 回执

- **状态**：已完成拆分，待宿主机 AGY 执行编译 / 测试 / 构建 / 提交
- **范围**：`nsh/packages/venire-ui/src/components/downloads/`
- **变更文件**：
  - 新增 `ptilo_download_center_tools_parts.tsx`（约 355 行）
  - 更新 `ptilo_download_center_tools.tsx`（796 行 → 约 460 行，<500 行目标达成）

## 拆分明细

- 拆至 `ptilo_download_center_tools_parts.tsx`：
  - `MetricPillProps`、`MetricPill`
  - `MenuRow`（供主文件与 `PtiloDownloadTaskMenu` 共用，新增导出）
  - `ConfirmDeleteWithFilesProps`、`ConfirmDeleteWithFilesDialog`
  - `PtiloDownloadTaskMenuProps`、`PtiloDownloadTaskMenu`
- 保留于 `ptilo_download_center_tools.tsx`：
  - `PtiloDownloadCompactStatsBarProps`、`PtiloDownloadCompactStatsBar`
  - `PtiloDownloadCenterToolbarProps`、`PtiloDownloadCenterToolbar`
  - 全部 `Tree_*` 兼容包装导出

## 兼容性与约束核对

- 原文件已完整导入并再导出 `MetricPill`、`ConfirmDeleteWithFilesDialog`、`PtiloDownloadTaskMenu` 及对应 Props 类型，零既有导出删改，零调用方破坏。
- 未改动 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` Telegram 业务码或 `done_queue.jsonl`。
- 原有文件中的 `style={() => ...}` 与 `errorContainer` 均按原样迁移，未新增任何违反 NSH TSX 硬规的写法。
- 未执行 `run_command` / 编译 / 测试 / 构建 / 提交，由宿主机 AGY 兜底。
