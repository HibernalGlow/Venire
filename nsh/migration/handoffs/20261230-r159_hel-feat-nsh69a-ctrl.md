# 20261230-r159_hel-feat-nsh69a-ctrl

## 变更摘要
- 新增 `nsh/workbench/src/wulfperlThumbCacheController.ts`，导出 `createWulfperlThumbCacheController()` 及完整 TS 类型（`WulfperlThumbCacheAdapter`、`WulfperlThumbCacheFrameInput`、`WulfperlThumbCachePlanOutcome`、`WulfperlThumbCacheFinishInput`、`WulfperlThumbCacheControllerState`、`WulfperlThumbCacheController`）。
- 仅复用 `./wulfperlThumbCache` 已有导出（`isThumbCacheBridgeAvailable`、`planThumbCacheFrame`、`finishThumbCacheEntry`、`setThumbCacheSmall`、`clearThumbCache` 及对应返回类型），零新增外部依赖。
- 未修改 `WulfperlSkwirTabView.tsx`、`wulfperlThumbCache.ts`、`App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 及 `done_queue.jsonl`。

## 行为契约
- `planFrame({ sourceKey, side, visible, ahead })`：`sourceKey` 切换时自动调用 `clear()` 并更新 `activeEpoch`，防止跨目录/跨归档串图；对相同的 `(sourceKey, side, visible, ahead)` 签名直接返回缓存快照（`deduped: true`）。
- `finishTile({ sourceKey, index, side, epoch, uri })`：拦截非当前 `sourceKey` 或过期 `epoch` 的回写请求，直接返回 `{ used: false, evicted: [] }`。
- `setLowMemory(lowMemory)`：对重复布尔值去重；状态变化时清除 `lastPlanSignature` 并调用 `setSmall(lowMemory)`。
- `reset()`：调用 `clear()` 并清空控制器内部状态（`sourceKey`、`lastPlanSignature`、`lastPlan`），同步 `epoch`。
- `getState()` / `isAvailable()`：提供只读状态快照与桥接可用性查询。

## 验证说明
- 本轮按工具约束未执行构建/测试，请宿主机 AGY 在合入前执行 TypeScript 类型检查与单元测试兜底。
