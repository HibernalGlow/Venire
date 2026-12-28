# Handoff: V28-BIG-NSH42-SAF-UI-R34 (`NSH-42` Android 登录态迁移 UI + 整合断言)

- **时间**: 2026-12-28 18:15
- **方向**: worker → coordinator
- **任务**: `V28-BIG-NSH42-SAF-UI-R34`
- **状态**: `PARTIAL`（4 份文件契约核查与新增边界/一致性断言已完成并通过静态审计；沙箱无 `nsh` CLI，未运行 `nsh test`）

## 1. 契约一致性审计结果

- **四态标签 100% 对齐**（`ptiloBackendAuth.ts` ↔ `PtiloSettingsMobileAuthCard.tsx`）：
  | 后端 `BackendAuthStateKind` | UI `SettingsMobileAuthStatus` | 统一中文标签 | 显示导入按钮 |
  |---|---|---|---|
  | `uninitialized` | `backendUninitialized` | `未初始化后端` | `false` |
  | `not_logged_in` | `unauthenticated` | `未登录` | `true` |
  | `expired` | `expired` | `登录态已失效` | `true` |
  | `ready` | `authenticated` | `已登录` | `false` |
- **安全脱敏核查**：
  - `freyaAuthMigration.ts`（492 行）：`redactSecret` 仅保留首尾 2 字符与长度（长度 ≤ 6 统一返回 `***`）；`summarizeFreyaAuthBundle` 与校验错误均不包含明文 `accessToken` / `refreshToken` / `cookie` / `apiKey`。
  - `PtiloSettingsMobileAuthCard.tsx`（188 行）：复用 `nsh-m3@0.3.3` `Card` / `Button` / `Chip` 与 `useVenireExpressiveTheme()` 动态语义色，`code_hex=0`，不渲染任何明文凭证。

## 2. 本轮修改文件

1. **修改** `nsh/workbench/FreyaAuthMigration.test.tsx`
   - 新增测试用例 7：`NSH-42 migration: 7) mixed valid/expired accounts, exact expiresAt boundary & apiKey redaction (R34)`（覆盖多账号混合有效/过期、`expiresAt === nowMs` 精确边界、`apiKeyMask` 脱敏防泄漏、非法 `expiresAt` 校验错误）。
   - 新增测试用例 8：`NSH-42 contract parity: ptiloBackendAuth labels match PtiloSettingsMobileAuthCard (R34)`（逐态校验后端与移动端登录引导卡文案及 `showsImportAction` 一致性）。

## 3. 命令退出码与阻塞

- `python3` 更新 `FreyaAuthMigration.test.tsx` + 静态审计 + `which nsh` + 禁改边界检查 → **`exit 0`**
- 禁改边界：`git status` 仅见任务前已有的 `M nsh/workbench/App.tsx` 与 `? vendor/ptilo`，未修改热点文件，未执行 `git commit`。
- **阻塞**：当前沙箱无 `nsh` CLI（`nsh_not_on_path`）。
- **建议验证命令**：
  ```bash
  cd nsh/workbench
  nsh check --offline
  nsh test --offline FreyaAuthMigration.test.tsx BackendAuthState.test.tsx
  ```
