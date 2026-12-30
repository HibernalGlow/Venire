# 20261230-r179_hel-split-dl-wiz

- **任务编号**：`V29-R179-HEL-SPLIT-DL-WIZ`
- **状态**：已完成拆分与再导出（零编译，交由宿主机 AGY 统一验证/构建/提交）
- **改动文件**：
  1. `nsh/packages/venire-ui/src/components/downloads/ptilo_download_migration_wizard_parts.tsx`（新建，~455 行）
     - 迁入类型：`MigrationRootOption`、`MigrationPlanSnapshot`、`MigrationReportSnapshot`
     - 迁入步骤/摘要子视图：`MigrationWizardHeader`、`MigrationTargetSelector`、`MigrationPlanPreview`、`MigrationReportSummary`、`MigrationWizardFooter`
  2. `nsh/packages/venire-ui/src/components/downloads/ptilo_download_migration_wizard_dialog.tsx`（627 行 → ~140 行，<390 行）
     - 完整保留既有导出：`Tree__PtiloDownloadMigrationWizardDialogState_build`、`Tree_showPtiloDownloadMigrationWizardDialog`、`PtiloDownloadMigrationWizardDialogProps`
     - 完整再导出迁移出的类型与子视图组件，保证零调用方破坏
- **类型与无障碍硬规核对**：
  - 未把 `style` / `accessibilityLabel` / `accessibilityState` 写成箭头函数
  - 未使用 `numberOfLines` / `accessibilityRole`
  - 已将拆出及涉及的 `errorContainer` / `onErrorContainer` 替换为已定义 token `error` / `onError`
  - 既有 4 处 `role="button"`（目标目录 chip、清理源文件 chip、重新扫描按钮、取消/完成与执行按钮）均保留完整 `accessibilityLabel` 与 `accessibilityState`
- **边界核对**：未触碰 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` Telegram 业务码及 `done_queue.jsonl`
