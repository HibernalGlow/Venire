# Handoff: V29-R176-HEL-SPLIT-IMG-DET

- **Date**: 2026-12-30
- **Task**: Split `PtiloImageDetailPage.tsx` into two cohesive modules (main file `<490` lines, hard cap `<=600`).
- **Status**: Done (no build/test/commit executed; delegated to host AGY).

## Changed Files
1. `nsh/packages/venire-ui/src/components/detail/PtiloImageDetailPageParts.tsx` (new, ~320 lines)
   - Extracted `PtiloImageDetailPageProps` (unchanged contract)
   - Extracted `sideDrawerVariantLabel`, `PTILO_DETAIL_DIAL_ACTION_SPECS`
   - Extracted `PtiloDetailToolbar`, `PtiloDetailSessionErrorBanner`, `PtiloDetailMobileInspectorCard`, `PtiloDetailSidebarDrawerContent` + their `*Props` interfaces
2. `nsh/packages/venire-ui/src/components/detail/PtiloImageDetailPage.tsx` (rewritten, ~480 lines, down from ~658/784 lines)
   - Imports and re-exports all extracted symbols and types from `./PtiloImageDetailPageParts`
   - Preserves `PtiloImageDetailPage` and `PtiloImageDetailPageProps` exports with zero caller breakage
   - Added `cycleLayoutMode`, `sessionError`, `activeMobilePanel`, `customizeActive`, `commentsCount` local bindings
3. `nsh/migration/handoffs/20261230-r176_hel-split-img-det.md` (this receipt)

## Guardrails Checked
- Zero `run_command` / `grep_search` / `list_dir` calls.
- Zero arrow functions in `style` / `accessibilityLabel` / `accessibilityState`.
- Zero `numberOfLines` / `accessibilityRole`.
- Zero undefined tokens (`errorContainer`, `outline`, etc.).
- Untouched: `vendor/`, `theme.json`, `venire-ui/src/index.ts`, `ledger/`, `NSH-88`, `done_queue.jsonl`.

## Verification Pending (Host AGY)
- Run typecheck / lint / tests on `nsh/packages/venire-ui`.
- Confirm exact `wc -l` on both files and commit if clean.
