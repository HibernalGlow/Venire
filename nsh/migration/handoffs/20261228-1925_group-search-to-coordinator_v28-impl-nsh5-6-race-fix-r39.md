# Handoff: group-search-ranking -> coordinator (`V28-IMPL-NSH5-6-RACE-FIX-R39`)

- **From**: `@group-search` / `@group-ranking`
- **To**: `coordinator`
- **Tasks**: `NSH-5`（搜索后端防乱序加固）、`NSH-6`（本地榜单空态与错误重试回调加固）
- **Date**: `2026-12-28`
- **Status**: `PARTIAL`（生产代码加固与真实导出纯函数单测已完成，零硬编码 hex；待宿主机复跑 `nsh check --offline` 与 `nsh test --offline`）

## 1. 写域与边界合规
- 仅修改：
  - `nsh/workbench/search/searchBackend.ts`（新增导出 `createSearchRequestGuard`、`runLatestSearchTask`、`getSearchChannelGuard`）
  - `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingRunControls.tsx`（新增可选 `errorText` / `onEmptyStart` / `onRetry` props 与 `nsh-m3` `Button` 重试条）
  - `nsh/workbench/search/searchEdge.test.ts`（直接导入测试真实导出 API）
  - 本 handoff 文件
- **未触碰**：`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
- **未执行**：`git commit`。

## 2. 本轮实作改动
1. **`nsh/workbench/search/searchBackend.ts`**：
   - 新增可复用单调递增请求序号守卫 `createSearchRequestGuard()`（`next` / `isLatest` / `invalidate` / `current`）。
   - 新增 `runLatestSearchTask(guard, task)`：在过期响应返回时返回 `{ stale: true, seq }`，在过期请求抛错时静默吞掉以避免覆盖新结果，仅最新请求透传结果或错误。
   - 新增 `getSearchChannelGuard(channel)`：按 `"works" | "artists" | "novels" | "local_ranking" | "history" | "presets"` 隔离序号计数器，完全向后兼容既有 RPC 函数签名。
2. **`nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingRunControls.tsx`**：
   - 新增 3 个向后兼容可选 props：`errorText?: () => string | null`、`onEmptyStart?: () => void`、`onRetry?: () => void`。
   - 空态（`!busy && totalCount <= 0`）主按钮优先触发 `onEmptyStart`（无则回退 `onToggleRun`）。
   - 存在 `errorText` 时展示内联错误条（`ptilo-local-ranking-error-banner`，使用 `theme().colors.error`，**0 硬编码 hex**），并复用 `nsh-m3` `Button`（`ptilo-local-ranking-retry-btn`）触发 `onRetry`。
3. **`nsh/workbench/search/searchEdge.test.ts`**：
   - 替换为直接测试 `searchBackend.ts` 真实导出的 `createSearchRequestGuard`、`runLatestSearchTask`、`getSearchChannelGuard`（覆盖乱序成功/失败丢弃、`invalidate` 取消、最新错误透出与重试恢复、跨通道序号隔离）。

## 3. 静态卫生与复验
- 本轮修改的 3 个文件均 **0 硬编码 hex**、**0 `numberOfLines`**、**0 内联 `<svg>`**，全部 `< 1000` 行。
- 请在宿主机终端执行复验：
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
  CARGO_TARGET_DIR=/Volumes/BOX/rossi-target nsh check --offline
  CARGO_TARGET_DIR=/Volumes/BOX/rossi-target nsh test --offline
  ```
