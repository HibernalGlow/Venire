---
id: NSH-76
title: '[视觉对照修复] 我的页登录态未透传、双「未登录」标签重复与引导卡冗余'
status: To Do
assignee: []
created_date: '2026-12-29T15:05:00Z'
labels:
  - ui-parity
  - auth
  - bugfix
  - ptilo-me
priority: high
ordinal: 76000
dependencies: []
references:
  - nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-me.png
  - nsh/workbench/src/appBackendController.ts
  - nsh/workbench/src/AppWorkspacePages.tsx
  - nsh/workbench/pages/PtiloMePage.tsx
  - nsh/workbench/pages/ptilo_me_page_parts.tsx
  - nsh/workbench/pages/ptilo_me_page_sections.tsx
  - nsh/packages/venire-ui/src/components/me/PtiloMeAccountHeader.tsx
---

## Description

对比 Flutter 原版桌面基准截图 `tab-me.png` 与当前 NSH 实机截图发现：我的页显示为未登录状态（尽管局部统计已加载 `收藏 26` / `历史 8`），且账号卡片标题与状态 Chip 同时出现两个「未登录」文案，下方还多出一张「未登录账号」重复引导卡片。

## Root Cause (源码定位)

1. **登录态对象被丢弃，从未传给 `PtiloMePage`**：
   - `nsh/workbench/src/appBackendController.ts:219-227` 调用 `fetchAuthStatus()` 后，仅保存了 `activeAccountId: number` 和展示字符串 `authLabel: string`，丢弃了完整的 `auth.activeAccount`（`AuthAccountSummary`）和 `auth.authenticated`。
   - `nsh/workbench/src/AppWorkspacePages.tsx:167-187` 渲染 `<PtiloMePage ... />` 时**未传入 `profile` 或 `activeAccount` prop**。
   - `nsh/workbench/pages/PtiloMePage.tsx:95-96` 回退执行 `profileFromAccount(props.activeAccount, isLoading())`，因 `props.activeAccount === undefined`，在 `ptilo_me_page_parts.tsx:136-138` 永远返回 `DISCONNECTED_PROFILE`（`authenticated: false`）。
2. **双「未登录」标签重复渲染**：
   - `ptilo_me_page_parts.tsx:39-44` 将 `DISCONNECTED_PROFILE.displayName` 设为 `"未登录"`。
   - `PtiloMeAccountHeader.tsx:212-226` 同时渲染了标题 `{p.displayName}`（`"未登录"`）与状态 `<Chip label={statusLabel()} />`（`"未登录"`），导致红框内出现两个相邻的「未登录」。
3. **未登录态冗余引导卡 + 主题色未全量统一**：
   - `ptilo_me_page_sections.tsx:465-512` 在下载条下方再次渲染 `me_signed_out_empty_card`（`"未登录账号 · 登录后可同步云端收藏、历史与下载队列"`），与顶部账号卡片信息重复。
   - `PtiloMeAccountHeader.tsx:66` 使用 `getMeScheme(props.isDark(), pal())` 而非 `useVenireExpressiveTheme()` 动态主题色，导致账号卡与页面其余动态主题控件存在色差。

## Comparison vs Flutter Baseline (`tab-me.png`)

- **Flutter 原版**：显示真实用户名 `canwang` + 绿色 `已登录` 状态胶囊 + `@user_hzas2448 · UID 29371886`，右侧按钮为 `设置` / `主页` / `切换账号`。
- **NSH 当前**：永远回退到 `未登录` + `未登录` Chip + `与桌面端 CLI 共享多账号登录态` + `立即登录` + 下方重复的 `未登录账号` 卡片。

## Acceptance Criteria

- [ ] `appBackendController.ts` 保留 `activeAccount`（`AuthAccountSummary | null`）与 `authAuthenticated` signal，并经 `AppWorkspacePages.tsx` 透传给 `PtiloMePage`。
- [ ] 当 Rust 后端已登录时，我的页显示真实 `userName`、`@userAccount · UID`、状态 `已登录` 与 `切换账号`，不再出现假性未登录。
- [ ] 未登录态消除标题与 Chip 重复的「未登录」：标题改为 `游客` 或 `未登录账号` 时隐藏重复状态 Chip（或合并为单一状态展示），并评估去掉/合并底部重复的 `me_signed_out_empty_card`。
- [ ] `PtiloMeAccountHeader.tsx` 接入 `useVenireExpressiveTheme()` 动态色板，与页面其它 `nsh-m3` 控件配色一致。
- [ ] 补齐单元测试覆盖「已登录 / 未登录 / 登录态失效 / 后端未初始化」四种状态，运行 `cd nsh/workbench && nsh check --offline` 通过（exit 0）。
