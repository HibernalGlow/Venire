# V29-R178-HEL-SPLIT-PG-LIB

- **Status**: Done (no compile/test/build/commit; handed off to host AGY)
- **Target**: `nsh/workbench/pages/PtiloLibraryPage.tsx` → split into cohesive chrome/bookmark view builder module
- **Created**: `nsh/workbench/pages/ptilo_library_page_views.tsx` (~445 lines)
  - Exports `LibraryPageViewsCtx` and `createLibraryPageViews(ctx)`
  - Contains `renderLeftRail`, `renderSectionSwitcher`, `renderHeader`, `renderFilterChipStrip`, `renderTagFilterBar`, `renderBatchToolbar`, `renderMasonryGrid`
- **Modified**: `nsh/workbench/pages/PtiloLibraryPage.tsx` (~345 lines, `< 450` target met)
  - Removed unused UI/icon imports moved to `ptilo_library_page_views.tsx`
  - Preserved all existing type exports (`export type { ... } from "./ptilo_library_page_shared"`), `PtiloLibraryPage`, and `export default PtiloLibraryPage`
  - Also re-exported `createLibraryPageViews` and `type LibraryPageViewsCtx`
- **Guardrails Checked**:
  - No arrow-function `style` / `accessibilityLabel` / `accessibilityState`
  - No `numberOfLines` / `accessibilityRole`
  - No undefined tokens (`errorContainer` / `outline`); only existing `outlineVariant` & theme tokens preserved
  - Untouched: `vendor/`, `theme.json`, `venire-ui/src/index.ts`, `ledger/`, `NSH-88`, `done_queue.jsonl`
  - Only `view_file` / `replace_file_content` / `write_to_file` used
