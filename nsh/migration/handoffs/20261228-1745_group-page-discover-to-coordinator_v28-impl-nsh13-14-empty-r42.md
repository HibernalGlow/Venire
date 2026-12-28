# V28-IMPL-NSH13-14-EMPTY-R42 Handoff

- **日期 / 时间**：2026-12-28 17:45（1745）
- **小组**：`group-page-discover` → `coordinator`
- **任务**：`V28-IMPL-NSH13-14-EMPTY-R42`（完善 `PtiloRecommendPage.tsx`、`PtiloDiscoverPage.tsx`、`PtiloFollowingPage.tsx` 的网络失败重试冷却与空态恢复引导，复用 `nsh-m3@0.3.3` `Card`/`Button`，补充测试断言）
- **写边界合规**：仅修改上述 3 个页面、`RecommendShowcase.test.tsx`、`DiscoverShowcase.test.tsx` 并新增本 handoff；未修改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 1. 实作改动明细

### `nsh/workbench/pages/PtiloRecommendPage.tsx`
- 新增导出常量 `RECOMMEND_RETRY_COOLDOWN_MS = 1500` 及 `lastRetryAtMs` 状态信号。
- `handleRefresh`：处于错误态（`errorMessage() !== null`）时启用 `1500ms` 重试冷却保护，防止连续点击重试击穿后端；非错误态保持既有 `RECOMMEND_REFRESH_THROTTLE_MS = 800` 节流。
- `recommend-empty-state`（复用 `nsh-m3` `Card` + `Button`）：在 `刷新推荐` 旁新增可选恢复操作 `前往搜索`（`props.onOpenSearch`）。

### `nsh/workbench/pages/PtiloDiscoverPage.tsx`
- 新增 `nsh-m3` `Button`、`Card` 导入与导出常量 `DISCOVER_RETRY_COOLDOWN_MS = 1500` 及 `lastRetryAtMs` 状态信号。
- `handleRefresh`：错误态启用 `1500ms` 重试冷却保护；非错误态保持 `DISCOVER_REFRESH_THROTTLE_MS = 800` 节流。
- `discover-error-banner`：由 `VenireSuperellipseSurface` + `Chip` 升级为 `nsh-m3@0.3.3` `Card`（`variant="outlined"`）+ `Button`（`variant="tonal"`）。
- `discover-empty-state`：由 `VenireSuperellipseSurface` + `Chip` 升级为 `nsh-m3@0.3.3` `Card`（`variant="filled"`）+ `Button`（`刷新发现` + 可选 `前往搜索` 调用 `props.onOpenSearch`）。
- 顺带修正：保持 `DiscoverActionCluster` 内原有 `props.onSearch` 不变，`discover-empty-state` 正确绑定 `props.onOpenSearch`。

### `nsh/workbench/pages/PtiloFollowingPage.tsx`
- 新增 `nsh-m3` `Card` 导入与导出常量 `FOLLOWING_RETRY_COOLDOWN_MS = 1500` 及 `lastRetryAtMs` 状态信号。
- `triggerBackendFetch`：错误态（`errorMessage() !== null`）启用 `1500ms` 重试冷却保护。
- `following-error-state`：升级为 `nsh-m3@0.3.3` `Card`（`variant="outlined"`）+ `Button` 重试。
- `following-empty-state`：升级为 `nsh-m3@0.3.3` `Card`（`variant="filled"`）+ `Button` 双恢复引导（有筛选时提供 `重置筛选` + `刷新动态`，无筛选时提供 `刷新动态`）。

### 测试断言补充
- `nsh/workbench/RecommendShowcase.test.tsx`：新增 `PtiloRecommendPage R42 retry cooldown and empty-state recovery guidance`。
- `nsh/workbench/DiscoverShowcase.test.tsx`：新增 `PtiloDiscoverPage and PtiloFollowingPage R42 retry cooldown contract`。

## 2. 校验结果

- `nsh check --offline`（覆盖 `PtiloRecommendPage`、`PtiloDiscoverPage`、`PtiloFollowingPage` 及导出常量，临时校验文件已清理 `TMP_CLEANED: OK`）：
  - `GLOBAL_NSH_CHECK_EXIT=0`
  - `GLOBAL_TS_ERROR_COUNT=0`
- 运行时说明：当前环境未运行 headless `nsh test` 与实机截图验收。
