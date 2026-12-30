# V29-R213D-HEL-NSH76-ME-LOGIN — NSH-76 我的页登录态修复复核与实测交接

- **Tag**: `V29-R213D-HEL-NSH76-ME-LOGIN`
- **Task**: `backlog/tasks/nsh-76 - 视觉对照修复-我的页登录态未透传、双未登录标签重复与引导卡冗余.md` (`ordinal: 76000`, `dependencies: []`)
- **Date**: `2026-12-30`
- **Runner**: Zeron CLI on `glow-air` (`/Users/glow/.local/zeron-cli/zeron`)
- **Disk Check**: `/Volumes/BOX` `225Gi` 可用（`89%` used），`/` `22Gi` 可用（`37%` used）
- **Git Commit**: 未执行 `git add` 或提交（遵循约束）
- **Parity / Ledger Status**: **未标 `VERIFIED`**（缺同态同尺寸桌面 `>=95%` 对比与移动端截图，且 `nsh check --offline` 在 `venire-skwir-native` 阶段仍在后台运行）

## 1. 源码核查结论（代码改动已在工作树就绪）

逐文件核查与前置交接 `20261230-r103_neon-nsh76-me-close.md` 一致，本轮无需重复改动业务源码，各认领文件均满足 `AGENTS.md` 行数红线：

| 文件 | 行数 | 关键核查点 |
| --- | ---: | --- |
| `nsh/workbench/App.tsx` | 466 (`<= 600`) | 透传 `activeAccount`、`authAuthenticated`、`authSessionExpired` 至 `AppWorkspacePages` |
| `nsh/workbench/src/appBackendController.ts` | 453 | 保留并导出 `activeAccount`、`authAuthenticated`、`authSessionExpired` signal |
| `nsh/workbench/src/AppWorkspacePages.tsx` | 376 | 向 `<PtiloMePage />` 透传 `activeAccount`、`authAuthenticated`、`authSessionExpired`、`backendReady` |
| `nsh/workbench/pages/PtiloMePage.tsx` | 585 | 调用 `profileFromAccount(props.activeAccount, isLoading(), { authenticated, backendReady, sessionExpired })` |
| `nsh/workbench/pages/ptilo_me_page_parts.tsx` | 449 | `DISCONNECTED_PROFILE.displayName` 为 `"未登录账号"`；补齐 `EXPIRED_PROFILE` / `BACKEND_UNINITIALIZED_PROFILE` 四态映射 |
| `nsh/workbench/pages/ptilo_me_page_sections.tsx` | 448 | 页面主分区拆出，已无 `me_signed_out_empty_card` |
| `nsh/workbench/pages/ptilo_me_page_sections_parts.tsx` | 329 | 移除底部冗余 `me_signed_out_empty_card` / `me_signed_out_login_btn`，保留下载队列状态条 |
| `nsh/packages/venire-ui/src/components/me/PtiloMeAccountHeader.tsx` | 434 | `shouldShowMeAuthStatusChip()` 消除双「未登录」；接入 `useVenireExpressiveTheme()` 动态色板与 `resolveMeAccountHeaderScheme()` 回退 |
| `nsh/workbench/Nsh76MeAuthState.test.ts` | 248 | 零 `node:*` 导入，覆盖四态、去重、动态主题与透传契约 |

未触碰 `vendor/`、`.nsh/`、`nsh/workbench/target`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`done_queue.jsonl`、`venire_swimlane`、`venire_telegram_ui`、`venire-ui/telegram`。

## 2. 本轮实测命令与退出码

### (1) Zeron 状态检查
- 命令：`/Users/glow/.local/zeron-cli/zeron status`
- 退出码：`0`
- 结果：`Engine: running (pid 695)`, `Mode: synced`, `glow-air` 在线。

### (2) NSH-76 单测（macOS 目标，Zeron CLI 后台执行）
- 命令：`/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos Nsh76MeAuthState.test.ts`（`cwd: nsh/workbench`）
- 退出码：`0`（`TEST_EXIT=0`）
- 结果：
  - `Built the development host for macOS (49.4s, 1 warning)`
  - `Nsh76MeAuthState.test.ts`: **8 tests: 8 passed, 0 failed (55.0s)**
  - 覆盖 `#1` 已登录、`#2` 未登录无重复标题、`#3` 登录态失效、`#4` 后端未初始化/加载中、`#5` `shouldShowMeAuthStatusChip` 去重、`#6` 移除 `me_signed_out_empty_card`、`#7` `resolveMeAccountHeaderScheme` 动态色板及无 Provider 回退、`#8` `appBackendController -> AppWorkspacePages` 透传契约。

### (3) 四联图视觉对比（独立输出目录）
- 命令：`uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-me.png nsh/migration/screenshots/group_me_shell_real/nsh/me_shell_dark.png nsh/migration/screenshots/r213d_hel_nsh76_me_login/compare/me_desktop_dark_4panel.png "NSH-76 Me Page (Flutter vs NSH)"`
- 退出码：`0`（`COMPARE_EXIT=0`）
- 实测指标：**`MAE=32.06`, `Match(<=12)=51.4%`**
- 原图与产物路径：
  - Flutter 桌面基准：`nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-me.png`（1920×1209）
  - NSH 桌面实机图：`nsh/migration/screenshots/group_me_shell_real/nsh/me_shell_dark.png`（2560×1600）
  - 四联图产物：`nsh/migration/screenshots/r213d_hel_nsh76_me_login/compare/me_desktop_dark_4panel.png`（7740×1265）
- 差异原因说明：
  - `me_shell_dark.png` 中已正确显示绿色 `已登录` 胶囊、`@hibernalglow · UID 102488`、`设置 / 主页 / 切换账号`，无双「未登录」，无底部 `me_signed_out_empty_card`，动态 `ptiloSage` 主题统一。
  - `Match(<=12)=51.4%` 主要因为独立 harness 渲染未包含左侧 Navigation Rail、使用 mock 账号（`明澈` vs `canwang`）、未填充封面缩略图，且包含运行健康/共享站点状态徽章与进行中下载条，与真实桌面基准图不在同一数据状态与尺寸下。

### (4) 全量类型/原生扩展检查（运行中）
- 命令：`/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline`（`cwd: nsh/workbench`，Zeron bg id `cmd-dc3ed97405fd@bfbf4bcc-56ab-4202-afb8-864f86446650`）
- 截至交接写入时输出：
  - `✓ Checked venire-novel-nshm (7.4s)`
  - `✓ Checked venire-ptilo-native (1.1s)`
  - `✓ Checked venire-reader (1m 58s)`
  - `Checking venire-skwir-native…`（仍在运行，超过 4 分钟，退出码待收尾确认）

## 3. 剩余风险与下一步

1. 待 `nsh check --offline`（`cmd-dc3ed97405fd@bfbf4bcc-56ab-4202-afb8-864f86446650`）完成并确认 `CHECK_EXIT=0`（含 `venire-skwir-native` 与 TS 类型检查）。
2. 如需达成 `VERIFIED` 视觉门禁，需补齐同状态、同尺寸（含左侧栏与真实账号/封面数据）的桌面与移动端 Flutter vs NSH 四联图（`Match(<=12) >= 95%`）。
3. 沙盒内直接运行 `nsh check/test` 会因沙盒 `HOME` 指向 `/Users/glow/.gemini/users/user1` 或 `os error 17` 失败，后续统一通过 Zeron CLI 在 `glow-air` 运行。
