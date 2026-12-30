# V29-R157-HEL-TEST-SRCH-FLT 回执

- **任务**：为 `nsh/packages/venire-ui/src/components/search_workspace/search_filter_helpers.ts` 补齐真实纯函数单元测试。
- **新增文件**：
  - `nsh/packages/venire-ui/src/components/search_workspace/search_filter_helpers.test.ts`
  - `nsh/migration/handoffs/20261230-r157_hel-test-srch-flt.md`
- **覆盖范围**：
  - `DEFAULT_SEARCH_FILTER_CRITERIA` 默认值断言与 `resetSearchFilterDefaults()` 返回独立浅拷贝（修改副本不污染默认值及后续返回值）。
  - `countActiveSearchFilters()`：默认值/重置值返回 `0`；5 个筛选字段逐项计数；空字符串 `sortLabel`/`usersTier`、空白/`"0"`/`"  0  "` `minBookmarks` 视为未启用；带空白/特殊字符/大小写或前导零值边界；全部启用返回 `5`。
  - `buildEmptySearchGuidance()`：本地模式启用/未启用筛选；远程模式筛选优先；非空查询首尾 trim 且保留大小写与特殊字符；空/纯空白查询兜底；负数 `activeFilterCount` 边界。
- **规范检查**：
  - 使用 `import { describe, expect, test } from "nsh/test";`，直接 import 被测纯函数，无 mock。
  - 未使用 `expect.objectContaining` 或 `node:*` 模块。
  - 未修改任何生产代码、`App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 或 `done_queue.jsonl`。
- **后续动作**：交由宿主机 AGY 执行测试、构建与提交验证。
