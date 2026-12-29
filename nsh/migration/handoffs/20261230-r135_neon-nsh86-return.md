# V29-R135-NEON-NSH86-RETURN Handoff

- **Date**: 2026-12-30
- **Task**: `V29-R135-NEON-NSH86-RETURN`
- **Scope**: 仅修改 `nsh/workbench/src/skwirReaderBridge.ts` 与 `nsh/workbench/src/skwirReaderBridge.test.ts`（零 `vendor/`、零 `App.tsx`、零共享热点 `theme.json`/`venire-ui/src/index.ts`/`ledger/`、零 `done_queue.jsonl`）。

## 变更摘要

### 1. `nsh/workbench/src/skwirReaderBridge.ts`
- 新增内部边界归一化工具：
  - `normalizeReturnPageIndex(pageIndex, pageCount?)`：统一处理 `undefined` / `NaN` / `±Infinity` / 负数页 / 小数页，并在传入 `pageCount` 时处理空页（`pageCount <= 0` 或非有限负数 -> `0`）与越界页（clamp 至 `pageCount - 1`）。
  - `normalizeInitialPageName(initialPageName?)`：将空字符串或纯空白页名规范为 `undefined`，保留有效文件名。
  - `normalizeBookNavigation(nav)`：过滤空路径项，空数组返回 `null`，并将 `currentIndex` 归一化至 `[0, items.length - 1]`。
- 补强三大返回上下文函数（完全向后兼容）：
  - `createSkwirReturnContext`：支持可选 `pageCount` 参数，对 `lastPageIndex`、`initialPageName`、`bookNavigation` 全部执行边界归一化。
  - `updateReturnContextPage`：支持可选第 5 参数 `pageCount`，空 `sourcePath` 不再覆写已有路径，统一归一化 `lastPageIndex` 与 `bookNavigation`。
  - `resolveReturnRestorePlan`：支持可选第 3 参数 `pageCount`，对外部直接传入的 `ctx` 执行 `lastPageIndex` / `initialPageName` / `bookNavigation` 归一化，并将纯空白 `location` 视为不可导航路径（`currentDir: null`、`syncNativeLocation: null`）。
- 同步 `SkwirReaderSessionController` 内部调用：`completeOpen`、`setPageIndex`、`closeAndBuildRestorePlan` 透传 `pageCount` 并统一走 `normalizeReturnPageIndex`，避免 `NaN`/空页源下出现越界或 `NaN` 索引。

### 2. `nsh/workbench/src/skwirReaderBridge.test.ts`
- 新增 3 组纯 `nsh/test`（零 `node:*` 依赖）单元测试：
  - `createSkwirReturnContext`：覆盖负数页、`-0.5`、`NaN`/`±Infinity`、空页（`pageCount: 0` / `-3`）、越界页、小数页、空白 `initialPageName` 与异常 `bookNavigation`。
  - `updateReturnContextPage`：覆盖 `null` 上下文、空页归零、空 `sourcePath` 保护、负数/`NaN`/`Infinity`/越界页更新，以及 `bookNavigation` 负数索引归一化与显式 `null` 清空。
  - `resolveReturnRestorePlan`：覆盖原始 `ctx` 的负数/越界/空页/`NaN` 归一化、纯空白 `location` 拦截，以及 `SkwirReaderSessionController` 打开 0 页空源后的 `setPageIndex` 与 `closeAndBuildRestorePlan` 全链路断言。

## 待宿主机 AGY 验证
- 因远程环境未调用 `run_command`，请宿主机 AGY 运行：
  - `nsh test`（含 `nsh/workbench/src/skwirReaderBridge.test.ts`）
  - `nsh check`
  - `cargo test`（如需要）与分类提交。
