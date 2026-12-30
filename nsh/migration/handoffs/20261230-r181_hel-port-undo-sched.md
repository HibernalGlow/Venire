# R181 · Flutter→NSH 1:1 复刻回执（venire_undo + venire_request_scheduler）

- 任务：`V29-R181-HEL-PORT-UNDO-SCHED`
- 日期：`2026-12-30`
- 状态：已完成（零编译，交宿主机 AGY 构建/测试/提交）

## 复刻文件与同名符号

1. `nsh/workbench/src/flutter_parity/venire_undo.ts`（真源：`flutter/packages/venire_undo/lib/venire_undo.dart`）
   - `VenireUndo`（interface：`canUndo`、`undo()`）
   - `VenireEditHistory<T>`（完整 undo/redo 栈、`capacity` 上限与校验、`equals`/`shouldMerge`/`mergeKey` 合并、`subscribe` 订阅、`apply`/`undo`/`redo`/`clear`）
   - `VenireDelegatedUndo`（异步委托回调、`available`/`perform` 防重入 `_running` 守卫、`subscribe` 订阅）

2. `nsh/workbench/src/flutter_parity/venire_request_scheduler.ts`（真源：`flutter/packages/venire_request_scheduler/lib/venire_request_scheduler.dart`）
   - `VenireRequestPriority`（`background = 0`、`normal = 1`、`high = 2`、`focused = 3`）
   - `VenireRequestCancelled`（继承 `Error`，消费者清空/scope 已释放时 reject）
   - `VenireRequestScope`（`ceiling` 动态调权、`dispose()` 级联取消并触发 `_drain()`）
   - `VenireRequestScheduler`（`shared` 单例、`maxConcurrent`/`reserved`/`secondaryDuringFocus` 并发校验、focused 优先 + 每第 5 个次级槽位反饥饿 FIFO 调度）
   - `VenireRequestGroup<K, T>`（按 key 合并在途请求、`isPending`/`forget`/`clear`）

## 约束自查

- 未调用 `run_command`/`grep_search`/`list_dir`
- 未修改 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` 或 `done_queue.jsonl`
- 两个新建 `.ts` 文件均远低于 600 行，无未定义 token 或禁用 TSX 属性
