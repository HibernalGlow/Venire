# V29-R103-NEON-NSH76-ME-CLOSE — NSH-76 我的页登录态闭环交接

- **Tag**: `V29-R103-NEON-NSH76-ME-CLOSE`
- **Task**: `backlog/tasks/nsh-76 - 视觉对照修复-我的页登录态未透传、双未登录标签重复与引导卡冗余.md`
- **Date**: `2026-12-30`
- **Git Commit**: 未提交（按约束跳过 `git commit`）

## 改动摘要

1. **后端登录态 signal 保留 (`nsh/workbench/src/appBackendController.ts`)**
   - 新增并导出 `activeAccount`（`signal<AuthAccountSummary | null>(null)`）、`authAuthenticated`（`signal(false)`）与 `authSessionExpired`（`signal(false)`）。
   - `bootOriginalRustBackend()` 在后端不可用、已登录、会话失效（`!auth.authenticated && (auth.activeAccount || auth.totalAccounts > 0)`）及游客未登录分支下完整维护三项 signal，不再丢弃 `auth.activeAccount` 与 `auth.authenticated`。

2. **壳层与页面透传 (`nsh/workbench/App.tsx`, `nsh/workbench/src/AppWorkspacePages.tsx`, `nsh/workbench/pages/ptilo_me_page_types.ts`, `nsh/workbench/pages/PtiloMePage.tsx`)**
   - `App.tsx`（440 行，严格 `<= 600`）将 `backend.activeAccount`、`backend.authAuthenticated`、`backend.authSessionExpired` 透传给 `AppWorkspacePages`。
   - `AppWorkspacePages.tsx` 扩展可选 props 并向 `<PtiloMePage />` 透传 `activeAccount`、`authAuthenticated`、`authSessionExpired`、`backendReady`。
   - `PtiloMePage.tsx` 调用 `profileFromAccount(props.activeAccount, isLoading(), { authenticated, backendReady, sessionExpired })`。

3. **四态映射、去重与动态主题 (`nsh/workbench/pages/ptilo_me_page_parts.tsx`, `nsh/workbench/pages/ptilo_me_page_sections.tsx`, `nsh/packages/venire-ui/src/components/me/PtiloMeAccountHeader.tsx`)**
   - `ptilo_me_page_parts.tsx`：将 `DISCONNECTED_PROFILE.displayName` 改为 `"未登录账号"` 并补充 `EXPIRED_PROFILE`、`BACKEND_UNINITIALIZED_PROFILE`；扩展 `profileFromAccount` 支持已登录 / 未登录 / 登录态失效 / 后端未初始化 4 态及加载中，保持旧双参调用兼容。
   - `ptilo_me_page_sections.tsx`：移除底部重复的 `me_signed_out_empty_card` / `me_signed_out_login_btn`，保留下载队列各状态条与兼容 props 定义。
   - `PtiloMeAccountHeader.tsx`：
     - 新增 `shouldShowMeAuthStatusChip()`，在标题已表达未登录（`"未登录"` / `"未登录账号"`）或与状态文案完全一致时隐藏重复的 `<Chip>`，彻底消除双「未登录」。
     - 将原底部引导卡的同步提示合并到桌面端未登录副标题（`"登录后可同步云端收藏、历史与下载队列 · 与桌面端 CLI 共享多账号登录态"`）。
     - 接入 `useVenireExpressiveTheme()` 与 `resolveMeAccountHeaderScheme()`，在 `VenireExpressiveThemeProvider` 内自动跟随动态色板，无 Provider 或独立覆盖 `isDark`/`palette` 时安全回退至 `getMeScheme(isDark, palette)`。

4. **纯 TS 单测 (`nsh/workbench/Nsh76MeAuthState.test.ts`)**
   - 零 `node:*` 导入，仅使用 `nsh/test`（`test`/`expect`）。
   - 覆盖已登录 / 未登录 / 登录态失效 / 后端未初始化 4 态（含加载态与旧双参兼容）、双「未登录」去重、冗余 `me_signed_out_empty_card` 移除、`useVenireExpressiveTheme()` 动态色板与无 Provider fallback、以及 `appBackendController` -> `AppWorkspacePages` 透传契约。

## 约束核对

- `nsh/workbench/App.tsx`：440 行（`<= 600`）。
- 未修改 `vendor/`、`theme.json`、`nsh/packages/venire-ui/src/index.ts`、`ledger/`。
- 单测 `nsh/workbench/Nsh76MeAuthState.test.ts` 零 `node:*` 导入。

## 验证状态与待复跑说明（`/Volumes/BOX` 满盘豁免）

- 因宿主机 `/Volumes/BOX` 当前仅剩 ~4.9Mi，本次严格遵守环境警示，**未执行**任何写入 `/Volumes/BOX` 的 `cargo build/check/test` 或 `nsh build/check/test`。
- 已完成改动文件人工静态核对与 `git diff --stat` 检查。
- **待宿主机 `/Volumes/BOX` 清理释放空间后复跑**：
  1. `cd nsh/workbench && nsh check --offline`
  2. `cd nsh/workbench && nsh test Nsh76MeAuthState.test.ts`
