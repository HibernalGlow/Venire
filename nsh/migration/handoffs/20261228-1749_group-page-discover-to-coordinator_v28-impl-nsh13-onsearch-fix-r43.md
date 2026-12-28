# V28-IMPL-NSH13-ONSEARCH-FIX-R43 Handoff

- **日期 / 时间**：2026-12-28 17:49（1749）
- **小组**：`group-page-discover` → `coordinator`
- **任务**：`V28-IMPL-NSH13-ONSEARCH-FIX-R43`（在 `PtiloDiscoverPageProps` 中补齐可选 `onSearch?: (query: string) => void;` 并核对零 TS 报错）
- **写边界合规**：仅修改 `nsh/workbench/pages/PtiloDiscoverPage.tsx` 并新增本 handoff；未修改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 1. 核查与改动

- 核查发现：R42 后 `PtiloDiscoverPage.tsx` L1836 与 L1842 的空态 `前往搜索` 按钮已绑定为 `props.onOpenSearch`（`DiscoverActionCluster` 内保持局部 `props.onSearch` 不变）。
- 按本轮要求，在 `PtiloDiscoverPageProps` 中新增可选回调签名：
  ```ts
  /** Optional direct search callback (with optional query). */
  readonly onSearch?: (query: string) => void;
  ```
  保持与既有 `readonly onOpenSearch?: () => void;` 完全兼容、零破坏。

## 2. 校验结果

- `nsh check --offline`（经 `nsh/migration/screenshots/group_page_discover/_r43_check_tmp.tsx` 重导出 `PtiloDiscoverPage`，校验后已删除 `TMP_CLEANED: OK`）：
  - `GLOBAL_NSH_CHECK_EXIT=0`
  - `GLOBAL_TS_ERROR_COUNT=0`
- 运行时说明：本轮未运行 headless `nsh test` 与实机截图验收。
