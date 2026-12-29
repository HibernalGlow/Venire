# Handoff: V28-R64-NSH14-RECOMMEND-LIVE-WIRE

- **Date**: 2026-12-28
- **Task**: `V28-R64-NSH14-RECOMMEND-LIVE-WIRE` (`NSH-14`, `ordinal: 14000`, dependency: `NSH-13`)
- **Status**: `PARTIAL`（**未标为 VERIFIED**：代码与单测已落地，受限于沙箱无法执行 `/Users/glow/.nsh/bin/nsh` 且 Zeron IPC 未监听，待补跑 `nsh test`、`nsh check --offline` 与 4-Panel 实机截图对比）
- **Commit**: 未执行 `git commit`

## 1. 根因排查（`PtiloRecommendPage.tsx:1677`）

- 排查 `nsh/workbench/src/AppWorkspacePages.tsx:204` 发现壳层**已经**向 `PtiloRecommendPage` 传递了 `liveWorks`、`liveRankingItems`、`liveTrendingTags`、`liveBookmarkedIds`、`onRefresh` 与 `onLoadMore`（绑定 `backend.loadFeed`）。
- 真正断链点有两处：
  1. `App.tsx` 与 `AppWorkspacePages.tsx` 未透传 `appBackendController.ts` 已有的 `feedLoading` 与 `feedError` 信号，导致页面顶栏徽标、骨架屏、错误重试横幅与空态无法感知壳层实时刷新状态；且 `backend.loadFeed` 返回 `void`，`PtiloRecommendPage` 在 `await props.onRefresh()` 返回后会提前把 `feedStatus` 置为 `"ready"`。
  2. `PtiloRecommendPage.tsx:1677` 在无 `props.liveWorks` 时（如独立 harness）仍显示误导性的 `"当前未接入实时数据流，点击刷新拉取推荐批次"`，但组件本身已支持直接调用 `fetchFeed("recommend", ...)`。

## 2. 本轮改动（严控 `App.tsx` 行数）

1. **`nsh/workbench/pages/recommendFeedState.ts`**（新增，60 行）
   - 抽离纯函数 `resolveRecommendFeedState(...)` 与 `RecommendFeedStatus` 类型，统一合并本地（`loading` / `errorMessage` / `feedStatus`）与壳层（`liveLoading` / `liveError` / `liveWorks`）状态。
   - 输出统一 `{ loading, error, status, sourceLabel, emptyHint }`：
     - 错误优先级：本地错误 `errorMessage` > 壳层错误 `liveError`，对应文案 `"加载失败，请检查网络或登录状态后点击重试"`。
     - 有 `liveWorks` 空态：`"请确认 Pixiv 登录状态或点击刷新重试"`。
     - 无 `liveWorks` 独立空态：`"暂无缓存推荐批次，点击刷新从后端拉取"`（彻底移除旧 `"当前未接入实时数据流"` 文案）。
2. **`nsh/workbench/pages/PtiloRecommendPage.tsx`**（1804 → 1815 行，仅 +11 行）
   - 新增可选 props：`liveLoading?: () => boolean`、`liveError?: () => string | null`。
   - 顶栏状态徽标（桌面/移动）、刷新按钮 `loading`、错误横幅 `recommend-error-banner`、瀑布流骨架屏 `recommend-waterfall-skeleton`、空态文案/按钮（错误态切为 `"重试加载"`）、标签空态刷新按钮、分页底栏“加载更多”按钮统一改为读取 `isLoading()` / `activeError()` / `effectiveStatus()` / `feedView().emptyHint`。
   - `handleRefresh` 在 `props.onRefresh()` 返回时若 `props.liveLoading?.()` 或 `props.liveError?.()` 仍活跃，不再抢先覆盖为 `"ready"`。
   - `handleRefresh` / `handleLoadMore` 节流与重试冷却（`RECOMMEND_REFRESH_THROTTLE_MS` / `RECOMMEND_RETRY_COOLDOWN_MS`）改用 `isLoading()` 与 `activeError()`。
3. **`nsh/workbench/src/AppWorkspacePages.tsx`**（234 行）
   - `AppWorkspacePagesProps` 新增可选 `feedLoading?: () => boolean`、`feedError?: () => string | null`，并透传给 `<PtiloRecommendPage liveLoading={props.feedLoading} liveError={props.feedError} />`。
4. **`nsh/workbench/App.tsx`**（434 → 436 行，严守 `<= 600` 行红线）
   - 在 `workspacePagesCommonProps` 仅透传 2 行：`feedLoading: backend.feedLoading`、`feedError: backend.feedError`。
5. **`nsh/workbench/RecommendShowcase.test.tsx`**（137 → 229 行）
   - 新增 `PtiloRecommendPage R64 unified live/local refresh, loading, error retry, and empty hints` 单测，直接导入并校验 `resolveRecommendFeedState` 覆盖：壳层 `liveLoading`、壳层 `liveError` 重试提示、本地错误优先于壳层错误、`liveWorks` 就绪态、`initialWorks` 预置态、以及无 `liveWorks` 空态不再包含 `"未接入实时数据流"`。

## 3. 已执行检查与命令结果

- `grep -rn "未接入实时数据流" nsh/workbench/pages/PtiloRecommendPage.tsx nsh/workbench/pages/recommendFeedState.ts` → `exit 0`（`PtiloRecommendPage.tsx` **0 残留**；仅 `recommendFeedState.ts:6` 注释说明用途）。
- `wc -l` → `App.tsx: 436`、`AppWorkspacePages.tsx: 234`、`recommendFeedState.ts: 60`、`PtiloRecommendPage.tsx: 1815`、`RecommendShowcase.test.tsx: 229`。
- `/Users/glow/.local/zeron-cli/zeron status` → `exit 0`（`Engine: running (pid 47117)`，`IPC: not listening on 127.0.0.1:27654`）。

## 4. 阻塞与剩余验证步骤

- **阻塞原因**：
  - 本会话 `client:run_command` 沙箱执行 `/Users/glow/.nsh/bin/nsh` 返回 `exit 126`：`Access denied by sandbox: Gemini cannot read /Users/glow/.nsh/bin because it is not in a connected folder for this chat` / `Operation not permitted`。
  - `/Users/glow/.local/zeron-cli/zeron status` 显示 `IPC: not listening on 127.0.0.1:27654`，因此本轮无法经由 Zeron IPC 代理执行无沙箱命令。
- **待调度者/有权限终端补跑**：
  1. `cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && /Users/glow/.nsh/bin/nsh test RecommendShowcase.test.tsx`
  2. `cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && /Users/glow/.nsh/bin/nsh check --offline`
  3. 桌面/移动同尺寸同主题截图与 `nsh/migration/tools/compare_parity.py` 四联图对比（`flutter_latest/ptilo/{desktop,mobile}/tab-recommend.png`），确认 `Match(<=12px) >= 95%` 后再将 `NSH-14` 标为 `VERIFIED`。
- **说明**：未改动 `vendor/`、`flutter/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts` 或 `nsh/migration/ledger/`。
