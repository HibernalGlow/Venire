# V28-BIG-NSH42-SAF-R27 Handoff：`NSH-42` Freya 凭证包导入/导出与脱敏摘要

- **时间**：2026-12-28T00:30-08:00
- **任务卡**：`backlog/tasks/nsh-42 - 移动端适配-隐藏-Skwir-Tab-打通-Android-Freya-登录态与数据目录-接入-Predictive-Back-与-Safe-Area.md`
- **前置参考**：`.agents/skills/nsh-mobile-adaptation/SKILL.md`、R26 handoff `20261228-0026_group-page-me-to-coordinator_v28-big-nsh42-native-r26.md`

## 1. 改动文件

| 文件 | 操作 | 行数 | 说明 |
| --- | --- | --- | --- |
| `nsh/workbench/src/freyaAuthMigration.ts` | 新增 | 492 | 纯 TS 实现 `freya.auth.bundle` v1 导入/导出 Schema、严格字段校验、包级/账号级过期检测与 `redactSecret` 脱敏摘要（零 `console.*`） |
| `nsh/workbench/FreyaAuthMigration.test.tsx` | 新增 | 165 | 覆盖合法导入/导出往返、缺字段、损坏 JSON、过期凭证、空/纯空白输入、脱敏摘要零明文泄露共 6 类边界用例 |
| `backlog/tasks/nsh-42 - 移动端适配-隐藏-Skwir-Tab-打通-Android-Freya-登录态与数据目录-接入-Predictive-Back-与-Safe-Area.md` | 修改 | — | 勾选 AC #2（标注宿主机测试/真机冒烟待跑）并追加 R27 记录 |

## 2. 关键设计

- **跨平台通用 Schema**：`FREYA_AUTH_BUNDLE_SCHEMA = "freya.auth.bundle"`，`FREYA_AUTH_BUNDLE_VERSION = 1`，支持 `sourcePlatform`（`android` / `macos` / `linux` / `windows` / `ios`）与 `provider`（`pixiv` / `danbooru` / `gelbooru` / `yandere` / `konachan` / `custom`）。
- **严格校验**：区分 `EMPTY_INPUT`、`INVALID_JSON`、`INVALID_ROOT`、`UNSUPPORTED_SCHEMA`、`UNSUPPORTED_VERSION`、`MISSING_FIELD`、`INVALID_FIELD`、`EMPTY_ACCOUNTS`、`MISSING_CREDENTIAL`。
- **过期检测**：`isTimestampExpired` 同时支持 bundle 级 `expiresAt` 与账号级 `credentials.expiresAt`，汇总输出 `bundleExpired`、`validAccountCount`、`expiredAccountCount`。
- **脱敏保证**：`redactSecret()` 仅保留前 2 位/后 2 位与长度（`<=6` 位直接返回 `"***"`）；摘要结构 `FreyaAuthBundleSummary` 与校验错误均不含任何明文 token/cookie/apiKey。

## 3. 校验结果与退出码

- `python3` 静态与括号配平校验 → **`exit 0`**（`R27_STATIC_CHECKS_OK`）：
  - `nsh/workbench/src/freyaAuthMigration.ts`: `lines=492`, `bal=(0, 0, 0)`, `console=False`
  - `nsh/workbench/FreyaAuthMigration.test.tsx`: `lines=165`, `bal=(0, 0, 0)`, `console=False`

## 4. 边界与待宿主机验证

- **边界核对**：未修改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。
- **宿主机待执行**：
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench/ext/venire-ptilo-native
  cargo check && cargo test
  cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
  nsh check --offline
  nsh test BackendAuthState.test.tsx FreyaAuthMigration.test.tsx
  ```
