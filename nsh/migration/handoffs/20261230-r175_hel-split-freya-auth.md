# V29-R175-HEL-SPLIT-FREYA-AUTH

- Date: 2026-12-30
- Scope: `nsh/workbench/src/freyaAuthMigration.ts` → split into `freyaAuthMigration.ts` + `freyaAuthMigrationHelpers.ts`
- Goal: 瘦身消除大文件隐患（主文件目标 `<480` 行），零 `node:*`、零行为变更、零导出破坏

## 变更文件

1. 新增 `nsh/workbench/src/freyaAuthMigrationHelpers.ts`（约 340 行）
   - 常量与类型：`FREYA_AUTH_BUNDLE_SCHEMA`、`FREYA_AUTH_BUNDLE_VERSION`、`FREYA_AUTH_MAX_ID_LEN`、`FREYA_AUTH_MAX_DISPLAY_NAME_LEN`、`FREYA_AUTH_MAX_USER_ACCOUNT_LEN`、`FREYA_AUTH_MAX_CREDENTIAL_LEN`、`FreyaAuthPlatform`、`FreyaAuthProvider`、`FreyaCredentialSecret`、`FreyaAuthAccountRecord`、`FreyaAuthBundleV1`、`FreyaAuthValidationErrorCode`、`FreyaAuthValidationError`、`FreyaAuthRedactedAccountSummary`、`FreyaAuthBundleSummary`、`FreyaAuthImportResult`、`ExportFreyaAuthBundleInput`
   - 内部集合与纯辅助：`VALID_PLATFORMS`、`VALID_PROVIDERS`、`isRecord`、`asNonEmptyString`、`parseIsoTimestampMs`
   - 脱敏/过期/凭证检测：`redactSecret`、`isTimestampExpired`、`hasAnyCredential`
   - 纯 JS UTF-8 Base64 编解码：`encodeFreyaAuthBase64`、`decodeFreyaAuthBase64`
   - 格式化/脱敏日志：`formatFreyaAuthValidationErrorZh`、`formatFreyaAuthRedactedLogLine`
2. 更新 `nsh/workbench/src/freyaAuthMigration.ts`（约 423 行，`<480` 行）
   - 保留核心业务编排：`exportFreyaAuthBundleBase64`、`parseAndValidateFreyaAuthBundleBase64`、`exportFreyaAuthBundle`、`summarizeFreyaAuthBundle`、`parseAndValidateFreyaAuthBundle`
   - 从 `./freyaAuthMigrationHelpers` 显式导入并在原文件通过 `export { ... }` + `export type { ... }` 完整再导出全部既有导出（兼容 `isolatedModules` / `verbatimModuleSyntax`）

## 约束核对

- 无循环依赖：`freyaAuthMigrationHelpers.ts` 不反向导入 `freyaAuthMigration.ts`
- 无 `node:*` 导入，兼容 QuickJS/NSH 运行时
- 未改动既有函数签名、错误码、文案及导出集合
- 未触碰 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88`、`done_queue.jsonl`
- 本轮零编译/零命令行执行，类型检查、测试与提交由宿主机 AGY 兜底
