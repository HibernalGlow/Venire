# Handoff: group-search-ranking -> coordinator (`V28-IMPL-NSH5-6-FILTER-R40`)

- **From**: `@group-search` / `@group-ranking`
- **To**: `coordinator`
- **Tasks**: `NSH-5` / `NSH-6` 多条件筛选一键重置、空结果引导与超时错误友好提示实作
- **Date**: `2026-12-28`
- **Status**: `PARTIAL`（实作与纯函数单测完成，零硬编码 hex；待宿主机复跑 `nsh test --offline`）

## 1. 写域与边界合规
- 仅修改/新增：
  - `nsh/workbench/search/searchBackend.ts`（新增 `formatSearchErrorMessage` 并接入 `loadSearchPresets`/`loadSearchHistory` 异常分支）
  - `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingToolbar.tsx`（有活跃筛选条件时自动展示一键重置 `IconButton`）
  - `nsh/packages/venire-ui/src/components/search_workspace/search_filter_helpers.ts`（新增纯函数：筛选计数、一键重置、空结果引导）
  - `nsh/workbench/search/searchFilterAndError.test.ts`（新增纯函数单测）
  - 本 handoff 文件
- **未触碰**：`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
- **未执行**：`git commit`。

## 2. 实作清单
1. **`searchBackend.ts`**：新增 `formatSearchErrorMessage(err)`（覆盖超时 `timeout`/`timed out`/`ETIMEDOUT`、断网 `network`/`ECONNREFUSED`/`ENOTFOUND`/`fetch failed`、限流 `429`、鉴权 `401`/`403` 与空错误兜底），已接入预设与历史加载 `catch` 分支。
2. **`PtiloLocalRankingToolbar.tsx`**：`props.showReset?.() || filterBadge > 0` 时自动展示 `nsh-m3` `IconButton` 一键重置按钮，并补齐含筛选数量的 `accessibilityLabel`。
3. **`search_filter_helpers.ts`**：导出 `DEFAULT_SEARCH_FILTER_CRITERIA`、`resetSearchFilterDefaults()`、`countActiveSearchFilters(filters)`、`buildEmptySearchGuidance(opts)`（纯函数，0 硬编码 hex，0 IO 依赖）。
4. **`searchFilterAndError.test.ts`**：覆盖上述全部纯函数的边界分支与文案断言。
