# 20261230-r143_hel-nsh42-edge-tests — NSH-42 边界单测交付

## 1. 范围与约束核对

- 任务：`[V29-R143-HEL-NSH42-EDGE-TESTS]`
- 参考文档与源码：
  - `nsh/migration/handoffs/20261230-r140_hel-nsh42-gaps.md`
  - `nsh/workbench/src/appMobileShell.ts`
  - `nsh/workbench/src/appMobileShell.test.ts`（只读核对，未修改）
  - `nsh/workbench/src/predictiveBackPolicy.ts`（只读核对，未修改）
  - `nsh/packages/venire-ui/src/components/mobile/mobileDockLayout.ts`（只读核对，未修改）
- 约束确认：
  - 未调用 `run_command` 或 `grep_search`，仅使用 `view_file` / `write_to_file`。
  - 未修改 `App.tsx`、`appMobileShell.test.ts`、`vendor/`、共享热点（`theme.json` / `venire-ui/src/index.ts` / `ledger/`）或 `done_queue.jsonl`。
  - 新测试文件为纯 `nsh/test`（仅 `import { expect, test } from "nsh/test"`，零 `node:*`、零 `nsh` 运行时 `signal` 依赖）。

## 2. 新增文件

- `nsh/workbench/Nsh42EdgeCases.test.ts`（6 个独立 `test(...)` 用例）：
  1. **`PB-1`**：模拟 `bindAppRootBackHandler` 卸载重建与重复挂载，断言旧监听不再触发、仅最新监听消费一次、重复 `dispose()` / `cleanup()` 幂等且不误删新监听。
  2. **`PB-2`**：覆盖 `createPredictiveBackDispatcher` 在 `cooldownMs = +Infinity` 下不锁死（回退为 `0`），以及 `250ms` 冷却期发生时钟回拨（`900 < 1000`）时保持防抖、`1249ms` 仍防抖、`1250ms` 正常恢复消费下一层。
  3. **`PB-3`**：覆盖 `selectedNav` 为 `"wulfperl"` / `"settings"` 且 `activeDetailId` 非空时的混合仲裁——依次关闭详情、回退 `"recommend"`、最终返回 `false`（`yield_to_system`）交还系统，并与纯策略函数 `resolvePredictiveBackStep` 结果对齐。
  4. **`SA-1`**：横屏左挖孔（`left: 44`）→ 竖屏 → 横屏右挖孔（`right: 44`）→ 竖屏，断言每次翻转后旧边值清零无残留。
  5. **`SA-2`**：IME 弹出（`280px`）期间 `safeBottom` 从 `24` 变更为 `48`，收起后断言 Dock 恢复并使用最新 `48` 计算 `contentBottomPadding`（`132`）而非旧值 `108`。
  6. **`SA-3`**：`safeBottom` 在 `0` → `24` → `0` 往返切换及 `resolveMobileBottomPadding(..., { base: 0 })` / `resolveMobileDockBottomOffset(0, 0)` 零基准断言，无旧值残留且无硬编码 `32/20` 回退。

## 3. 宿主机 AGY 兜底验证建议

- 在 `nsh/workbench` 下执行：
  - `nsh test Nsh42EdgeCases.test.ts`
  - `nsh check`
- 确认通过后由宿主机 AGY 完成提交与后续队列更新。
