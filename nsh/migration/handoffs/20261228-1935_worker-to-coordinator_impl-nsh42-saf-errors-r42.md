# V28-IMPL-NSH42-SAF-ERRORS-R42 Handoff

- **Task**: `NSH-42` `freyaAuthMigration.ts` 损坏 Base64 / 超长字段 / 重复账号中文错误码与脱敏日志增强（R42）
- **Date**: 2026-12-28
- **Status**: `PARTIAL`（代码实现、单测扩充与静态校验完成；当前沙盒 `which nsh` 缺失，待宿主机运行 `nsh check`/`nsh test`）
- **Boundaries Respected**: 仅修改 `nsh/workbench/src/freyaAuthMigration.ts`、`nsh/workbench/FreyaAuthMigration.test.tsx` 并新增本 handoff；未触碰 `App.tsx`、热文件；未执行 `git commit`；零 `console.*`、零明文 token/cookie 泄露。

## 1. 改动清单

1. **`nsh/workbench/src/freyaAuthMigration.ts`**（492 → 709 行，`brace_diff=0, paren_diff=0, console=False`）
   - 新增长度上限常量：`FREYA_AUTH_MAX_ID_LEN = 128`、`FREYA_AUTH_MAX_DISPLAY_NAME_LEN = 128`、`FREYA_AUTH_MAX_USER_ACCOUNT_LEN = 128`、`FREYA_AUTH_MAX_CREDENTIAL_LEN = 8192`。
   - 扩展 `FreyaAuthValidationErrorCode`：新增 `"INVALID_BASE64"`、`"FIELD_TOO_LONG"`、`"DUPLICATE_ACCOUNT"`。
   - 新增纯 JS 严格 Base64 解码与校验入口（不依赖 `atob`/`Buffer`，兼容 NSH QuickJS）：
     - `decodeFreyaAuthBase64(raw)`
     - `parseAndValidateFreyaAuthBundleBase64(encodedBase64, nowMs?)`
   - 新增友好中文错误格式化与单行脱敏诊断日志函数（零明文凭证）：
     - `formatFreyaAuthValidationErrorZh(error)`
     - `formatFreyaAuthRedactedLogLine(result)`
   - `parseAndValidateFreyaAuthBundle` 内新增：`accountId` / `displayName` / `userAccount` / 四类凭证字段超长检查，以及基于 `${provider}:${accountId}` 的重复账号拦截。

2. **`nsh/workbench/FreyaAuthMigration.test.tsx`**（286 → 366 行，9 条用例，`console=False`）
   - 新增 `NSH-42 migration: 8) corrupted Base64, oversized fields, duplicate accounts & redacted log (R42)`：覆盖损坏/空白 Base64、超长 `accountId`/`displayName`/`accessToken`、重复 `(provider, accountId)` 中文提示以及脱敏日志零明文泄露断言。

## 2. 阻塞项与建议验证命令

当前沙盒环境未在 `PATH` 找到 `nsh`，请在本地环境执行：

```bash
cd nsh/workbench && nsh check --offline && nsh test --offline FreyaAuthMigration.test.tsx BackendAuthState.test.tsx
```
