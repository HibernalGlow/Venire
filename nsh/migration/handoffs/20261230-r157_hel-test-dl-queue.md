# V29-R157-HEL-TEST-DL-QUEUE

- 日期：2026-12-30
- 目标：`nsh/packages/venire-ui/src/components/me/download_queue_adapter.ts`
- 新增测试：`nsh/packages/venire-ui/src/components/me/download_queue_adapter.test.ts`

## 覆盖范围
- `normalizeDownloadStatus`：大小写/空白归一化、已知别名映射、`cancelled`/空/未知状态返回 `null`。
- `mapVenireDownloadTask`：字段转换、进度 `[0,1]` 钳位、非有限值/负数归零、`completed` 强制进度 `1`、`errorMessage` 修剪、空 ID/未知状态过滤。
- `mapFreyaDownloadRecord`：主字段与旧别名优先级（`canonicalKey`/`taskId`、`status`/`state`、`bytesDownloaded`/`downloadedBytes`、`updatedAtMs`/`updatedAt`、`errorMessage`/`error`）及边界过滤。
- `summarizeDownloadTasks` / `projectVenireDownloadQueue` / `projectFreyaDownloadList`：`null`/`undefined`/空列表零值、任务过滤与倒序 `fallbackUpdatedAt`、计数汇总、`explicitOverallProgress` 钳位与 `NaN` 回退均值计算。

## 约束与验证说明
- 使用 `import { describe, expect, test } from "nsh/test";`，未引入 `node:*` 模块，未使用 `expect.objectContaining`。
- 真实导入并直接调用被测纯函数，未修改生产代码、`App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`。
- 按工具铁律未执行本地命令，测试运行/构建/提交交由宿主机 AGY 兜底。
