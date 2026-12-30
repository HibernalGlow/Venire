# V29-R180-HEL-SPLIT-PG-QRV Handoff

- **Status**: Done (split & re-export complete; no compile/build/test/commit per instruction)
- **Scope**: `nsh/workbench/pages/PtiloQuickReviewShellPage.tsx` (602 lines -> ~295 lines, target `<370`)
- **Extracted file**: `nsh/workbench/pages/ptilo_quick_review_shell_parts.tsx` (~390 lines, `<=1000`)

## Changes
- Moved constants & error helper into `ptilo_quick_review_shell_parts.tsx`:
  - `PRESENTATION_LABELS`, `PERSIST_OPERATION_LABELS`
  - `QuickReviewPersistError`, `formatQuickReviewPersistError`
- Extracted UI sub-blocks into `ptilo_quick_review_shell_parts.tsx`:
  - `QuickReviewShellStatusBar` (`qr-shell-status-bar`)
  - `QuickReviewPersistErrorBanner` (`qr-shell-persist-error`)
  - `QuickReviewShellEmptyState` (`qr-shell-empty-state`)
- Re-exported `formatQuickReviewPersistError` and `type QuickReviewPersistError` from `PtiloQuickReviewShellPage.tsx`; kept `PtiloQuickReviewShellPageProps` and `PtiloQuickReviewShellPage` unchanged.

## Rule Checks
- No arrow-function `style` / `accessibilityLabel` / `accessibilityState`
- No `numberOfLines` / `accessibilityRole`
- No undefined tokens (only existing `scheme().*` & `nsh-m3` literal color names)
- Did not touch `vendor/`, `theme.json`, `venire-ui/src/index.ts`, `ledger/`, `NSH-88`, or `done_queue.jsonl`
