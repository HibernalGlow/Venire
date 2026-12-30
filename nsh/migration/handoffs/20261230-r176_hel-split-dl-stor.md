# V29-R176-HEL-SPLIT-DL-STOR

- **任务**: 拆分 `PtiloDownloadStorageAdapter.tsx`（原 799 行）→ 主文件 `<500` 行，零导出破坏。
- **改动文件**:
  - 新增 `nsh/packages/venire-ui/src/components/downloads/PtiloDownloadStorageAdapterParts.tsx`（344 行）：迁出共享类型、`rootKindBadgeLabel`、`nomediaRoleLabel`、`PtiloDownloadMigrationWizardDialogProps`、`PtiloDownloadMigrationWizardDialogAdapter`。
  - 修改 `nsh/packages/venire-ui/src/components/downloads/PtiloDownloadStorageAdapter.tsx`（477 行）：保留 `PtiloDownloadStoragePanelProps` / `PtiloDownloadStoragePanelAdapter`，导入并完整再导出子文件全部既有 `export`。
- **兼容性校验**:
  - 既有全部 13 个导出（9 个类型/接口 + 4 个函数/组件）100% 保留并在原文件再导出，无循环依赖。
  - 未改动 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` Telegram 业务码，未写 `done_queue.jsonl`。
  - 未引入箭头函数 `style`/`accessibilityLabel`/`accessibilityState`、`numberOfLines`/`accessibilityRole` 或 `errorContainer`/`outline` token。
- **验证状态**: 未运行编译/测试/提交（由宿主机 AGY 兜底）。
