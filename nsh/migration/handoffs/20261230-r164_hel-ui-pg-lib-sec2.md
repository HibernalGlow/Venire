# V29-R164-HEL-UI-PG-LIB-SEC2 Handoff

- **Date**: 2026-12-29 (handoff id: `20261230-r164_hel-ui-pg-lib-sec2`)
- **File changed**: `nsh/workbench/pages/ptilo_library_page_sections.tsx` (only `renderCurationSection` & `renderHistorySection`; L1-260 untouched)
- **Contract check**: Zero new imports, zero props/export signature changes; `App.tsx`, `vendor/`, `theme.json`, `venire-ui/src/index.ts`, `ledger/`, and `done_queue.jsonl` untouched.

## Summary of Changes

1. **Curation Section (`renderCurationSection`)**
   - Derived `trimmedSearch`, `activeGroup`, `hasCurationFilter`, `activeGroupName`, and extracted local `handleCreateFolder`.
   - Added `testID="lib-curation-search-input"`, dynamic `accessibilityLabel` (reflecting active keyword), and responsive placeholder (`"搜索画单…"` / `"搜索策展画单名称…"`).
   - Updated `lib-curation-add-btn` `accessibilityLabel` to indicate target group (`未分组` / group name) when filtered.
   - Updated `lib-curation-empty-card` with dynamic `accessibilityLabel`, clearer empty-state copy, and an unfiltered `lib-curation-empty-add-btn` CTA alongside the filtered `lib-curation-empty-reset-btn` CTA.
   - Added `accessibilityLabel` on each folder card announcing name, item count, and pinned status.

2. **History Section (`renderHistorySection`)**
   - Derived `trimmedHistorySearch`, `activeTimeFilter`, `hasHistoryFilter`, and `isHistoryEmpty`.
   - Added `testID="lib-history-search-input"`, dynamic `accessibilityLabel` (reflecting active keyword), and responsive placeholder (`"搜索历史…"` / `"搜索历史标题或画师…"`).
   - Added `testID="lib-history-clear-btn"`, dynamic `accessibilityLabel` (reporting empty / filtered / total count), and `accessibilityState={{ disabled: isHistoryEmpty }}`.
   - Distinguished empty-state title, description, and reset CTA (`清除筛选` / `清除搜索` / `查看全部时间`) across search-empty, time-filtered-empty, and truly-empty states; updated `lib-history-empty-card` `accessibilityLabel`.
   - Added `accessibilityLabel` on both list rows and grid cards announcing title, author, page count (list), and visited time.

## Verification Status

- Tooling restricted to file read/edit only (`run_command`, `grep_search`, `list_dir` disabled per task rules).
- Only props already verified in this file (`testID`, `accessibilityLabel`, `accessibilityState`, `placeholder`, `label`, `variant`, `size`, `leadingIcon`, `onPress`, `onChange`, `onClear`) were used.
- Type-check / build / test / commit deferred to host AGY.
