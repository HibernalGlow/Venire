# Handoff: V29-R162-HEL-UI-PG-LIB-SEC

- **Date**: 2026-12-29 (r162)
- **Target**: `nsh/workbench/pages/ptilo_library_page_sections.tsx`
- **Status**: 代码已落地（待宿主机 AGY 执行类型检查/构建/提交）

## Changes
1. **无障碍补齐 (`accessibilityLabel` / `accessibilityState`)**
   - `renderMirrorControlCard`: 补齐 `lib-restrict-public` / `lib-restrict-private`、`lib-toggle-local`（compact/desktop）、`lib-search-input`、`lib-sort-pill`、`lib-filter-toggle` 的标签与状态。
   - `renderCurationSection`: 补齐画单 `SearchBar`、`lib-curation-add-btn`、全部分组/未分组/自定义分组 `Chip` 的标签与选中态；在空态卡片新增筛选态一键重置按钮 `lib-curation-empty-reset-btn`。
   - `renderKeepSection`: 补齐「最新留存 / 最早留存 / 按热度」三个排序项的标签与选中态。
   - `renderHistorySection`: 补齐历史 `SearchBar`、画廊/列表切换、清空历史、时间筛选 `Chip` 的标签与选中态。
   - `renderCacheSection`: 补齐标签模式/站点切换、`SearchBar`、正则开关 `.*`、「添加」按钮及可移除标签 `Chip` 的标签与选中态。
2. **消除硬编码静态色值**
   - `renderHistorySection` 画廊卡片文本色由 `"rgba(255,255,255,0.95)"` / `"rgba(255,255,255,0.82)"` 改为 `theme().colors.onSurface` / `theme().colors.onSurfaceVariant`。
3. **消除英文枚举泄漏**
   - `renderCacheSection` 将 `状态：${st.status}` 映射为中文状态（`READY`→`已校准`、`SYNCING`→`同步中`、`ERROR`→`同步异常`、`IDLE`→`未同步`、其他→`未校准完`），与 `ptilo_library_page_shared.tsx` 的 `formatLibraryMirrorStatusText` 保持一致。
   - 站点按钮文案由 `PIXIV` / `DANBOORU` 统一为 `Pixiv` / `Danbooru`。

## Guardrails Check
- Props 与导出契约未变（`LibrarySectionCtx`、`createLibraryExtractedSections`）。
- 未新增任何未核实导入。
- 未改动 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`。
- 未调用 `run_command` / `grep_search` / `list_dir`。
