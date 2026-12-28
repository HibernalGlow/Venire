# Handoff: Group E -> Coordinator (`V28-IMPL-NSH9-ME-EMPTY-R40`)

- **任务卡**: `NSH-9`（`backlog/tasks/nsh-9 - Group-E-Library-Me-AST-独立适配器与交互行为验收.md`，状态保持 `In Progress` / `PARTIAL`）
- **时间戳**: `2026-12-28 17:35`
- **写域确认**: 仅修改 `nsh/workbench/pages/PtiloMePage.tsx`、`nsh/workbench/pages/PtiloLibraryPage.tsx`、`nsh/workbench/MeShowcase.test.tsx`、更新 `nsh-9` 任务卡、新增本 handoff；未触碰 `App.tsx` 或其他热点文件，未执行 `git commit`。

## 实作改动

1. **`nsh/workbench/pages/PtiloMePage.tsx`（1,587 行）**
   - 将 `me_downloads_empty_hint` 容器升级为 `nsh-m3@0.3.3` `<Card variant="outlined" radius={12} containerColor="surfaceContainerLow">`。
   - 新增未登录引导卡片 `me_signed_out_empty_card`（`!profile().authenticated && !isLoading()`，复用 `Card` + `filled` `Button` `testID="me_signed_out_login_btn"`、`accessibilityLabel="前往登录账号"`），文案为「未登录账号 / 登录后可同步云端收藏、历史与下载队列」。
   - `accessibilityLabel` 合计 **12** 处（较 R39 +2）。
2. **`nsh/workbench/pages/PtiloLibraryPage.tsx`（1,774 行）**
   - 强化无收藏空态卡片 `lib-bookmarks-empty-card`（`accessibilityLabel="无收藏作品空态卡片"`、补齐引导副文案「可尝试清除搜索或切换标签筛选」）。
   - 强化无历史空态卡片 `lib-history-empty-card`（`Card` + `HISTORY` 图标 + 主副文案 + 筛选态 `Button` `testID="lib-history-empty-reset-btn"`「查看全部时间」一键重置时间与搜索条件）。
   - `accessibilityLabel` 合计 **18** 处（较 R39 +3）。
3. **`nsh/workbench/MeShowcase.test.tsx`（176 行）**
   - 在 `390×844` / `safeArea: { top: 47, bottom: 34, left: 0, right: 0 }` 用例中补充未登录 + 空态共存断言（`暂无收藏本地缓存预览`、`暂无下载任务`、`暂无常用设置`、`未登录`、`导入凭证`）。

## 验证结果

- **静态审计**: 3 个文件全部 **`ZERO_HEX_NUMBEROFLINES_SVG`**。
- **TypeScript 校验**（`tsc --noEmit -p nsh/workbench/tsconfig.json`，排除既有 `.nsh/tsconfig.json` `nsh-m3/icons/rounded` 环境级 TS2305）→ **`ZERO_R40_TSC_ERRORS`**。

## 阻塞与剩余步骤（不伪造 `VERIFIED`）

- 沙箱内 `nsh` CLI 仍报 `Operation not permitted`，Zeron IPC 未监听。请在宿主机非沙箱终端补跑：
  ```sh
  cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && nsh check --offline && nsh test --offline --target macos --headless
  cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/ptilo_ast/lanes/E && ./capture.sh
  ```
