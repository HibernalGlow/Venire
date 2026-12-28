# Handoff: R62 NSH-54 Quick Review 死按钮与静默 catch 修复

- **任务编号**: `V28-R62-NSH54-FIX-DEAD-BUTTONS`
- **关联任务卡**: `backlog/tasks/nsh-54 - 回顾功能-Quick-Review-完整功能复原-含可自定义轮盘操作.md`
- **日期**: `2026-12-28`
- **Git 提交**: 按要求未执行 `git commit`，未改动 `vendor/` 与 `App.tsx`。

## 改动摘要

1. **`nsh/packages/venire-ui/src/components/quick_review/PtiloQuickReviewPageAdapter.tsx`**
   - 修复 `PtiloScopedQuickReviewAdapter` 中原 `312, 313, 318` 行 3 处空回调（`onNextBatch={() => {}}`、`onPreviousBatch={() => {}}`、`onOpenSettings={() => {}}`）。
   - 抽取并导出纯函数 `computeScopedBatchState<T>(allItems, batchIndex, batchSize)` 与类型 `ScopedBatchState<T>`，集中计算 `totalBatches`、`clampedBatchIndex`、当前切片 `items`、`canGoPreviousBatch` 与 `canGoNextBatch`。
   - 扩展 `PtiloScopedQuickReviewProps`（全部可选，保持向后兼容）：`batchSize`、`onNextBatch`、`onPreviousBatch`、`onOpenSettings`。
   - 接入真实信号状态（`batchIndex`、`maxBatchIndex`、`settingsOpen`、`localBatchSize`）：
     - `onNextBatch` / `onPreviousBatch`：若宿主传入回调则透传；否则基于 `computeScopedBatchState` 切换批次并更新 `batchIndex`、`batchHistoryCount`、`canGoPreviousBatch`。
     - `onOpenSettings`：若宿主传入回调则透传；否则展开/收起内联批次设置面板（`scoped_quick_review_settings_panel`），支持切换每批数量（`10` / `20` / `50`）并重置到第 1 批。

2. **`nsh/workbench/pages/PtiloQuickReviewShellPage.tsx`**
   - 修复原 `94, 99, 104, 109` 行 4 处静默 `.catch(() => {})`（`controlConfig`、`presentation`、`autoAdvance`、`autoEnterReview`）。
   - 新增并导出结构化错误类型 `QuickReviewPersistError` 与格式化函数 `formatQuickReviewPersistError(key, operation, err)`（含 `key`、`operation`、`message`、`timestamp`）。
   - 新增 `lastPersistError` signal 与可选回调 `onPersistError?: (error: QuickReviewPersistError) => void`；写入成功时自动清除同 `key` 的旧错误，写入失败时写入结构化错误状态、触发 `onPersistError`、输出 `console.error(...)` 日志，并将错误文案透传给 `Tree__PtiloQuickReviewPageState_build` 的 `error` prop。

3. **`nsh/workbench/PtiloQuickReviewDeadButtons.test.tsx`**
   - 新增与项目现有 `nsh/test` 约定一致的单元测试（对齐 `QuickReviewDial.test.tsx` / `BackendAuthState.test.tsx`），覆盖 `formatQuickReviewPersistError` 与 `computeScopedBatchState` 边界行为。

## 验证结果

| 命令 / 检查 | 退出码 | 结果 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | Engine running (`pid 47117`)，IPC `not listening on 127.0.0.1:27654` |
| `/opt/homebrew/bin/bun` TSX 转译检查（3 个文件） | `0` | `TRANSPILE_OK`（无语法错误） |
| `/opt/homebrew/bin/bun` 纯函数断言验证 | `0` | `ALL_UNIT_ASSERTIONS_PASSED` |
| `/Users/glow/.nsh/bin/nsh --version` | `126` / `0`（stderr 报 `Operation not permitted`） | 沙箱禁止执行 `/Users/glow/.nsh/bin/nsh` |

## 未完成 / 阻塞项（缺证据不标 VERIFIED）

- 因当前沙箱对 `/Users/glow/.nsh/bin/nsh` 报 `Operation not permitted`，且 Zeron IPC 未监听 `127.0.0.1:27654`，未能在本轮直接执行：
  1. `nsh check --offline`
  2. `nsh test`（运行 `nsh/workbench/PtiloQuickReviewDeadButtons.test.tsx`）
  3. Flutter 与 NSH 同尺寸同主题同状态真实截图与 `compare_parity.py` 四联图对比。
- 宿主机解除限制后请补跑上述 3 项并核对 `MAE` 与 `Match(<=12)` 后再将 `NSH-54` AC #3 标为通过。
