# 20261230-r160_hel-test-nsh69a-ctrl

## 任务
为 `nsh/workbench/src/wulfperlThumbCacheController.ts` 新增行为单测 `nsh/workbench/WulfperlThumbCacheController.test.ts`。

## 变更
- 新增 `nsh/workbench/WulfperlThumbCacheController.test.ts`（使用 `import { describe, expect, test } from "nsh/test";`，未引入 `expect.objectContaining` 或 `node:*`）。
- 使用内存 mock `WulfperlThumbCacheAdapter` 直接调用 `createWulfperlThumbCacheController()`，覆盖 6 个用例：
  1. `isAvailable` 透传与初始状态检查；
  2. 切换 `sourceKey` 自动触发 `clear` 防串图并推进 `epoch`；
  3. 相同 `(sourceKey, side, visible, ahead)` 帧去重及非负整数取整归一化；
  4. `finishTile` 丢弃未规划、旧 `sourceKey`、旧 `epoch` 完成回调，并透传合法完成项；
  5. `setLowMemory` 幂等去重、使帧去重缓存失效并更新容量模式；
  6. `reset` 清空 `sourceKey`/`lastPlan`、推进 `epoch` 并拒绝重置前的完成回调。

## 约束检查
- 未修改 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 及 `done_queue.jsonl`。
- 未调用 `run_command` / `grep_search` / `list_dir`。
- 未新增未核实的导入或改动现有 props/export 契约。

## 验证
- 待宿主机 AGY 兜底执行测试与构建。
