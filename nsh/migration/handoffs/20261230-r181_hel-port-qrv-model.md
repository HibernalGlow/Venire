# V29-R181-HEL-PORT-QRV-MODEL Handoff

- Source:
  - `flutter/packages/venire_quick_review/lib/src/quick_review_models.dart`
  - `flutter/packages/venire_quick_review/lib/src/quick_review_undo_entry.dart`
  - `flutter/packages/venire_quick_review/lib/src/stack_review_geometry.dart`
- Output: `nsh/workbench/src/flutter_parity/venire_quick_review/models_and_geometry.ts` (<=600 lines, pure TypeScript, zero stubs, zero edits to shared hotspots/vendor/done_queue.jsonl)

## Exported 1:1 Symbols

### Enums & Labels
- `QuickReviewReadState` + `QuickReviewReadStateLabel`
- `QuickReviewLayout` + `QuickReviewLayoutLabel`
- `QuickReviewSource` + `QuickReviewSourceLabel`
- `QuickReviewMedia` + `QuickReviewMediaLabel`
- `QuickReviewResetScope`
- `QuickReviewAction`
- `ReviewPhase`
- `SettleTarget`

### Functions
- `parseReviewSize`

### Classes & Init Interfaces
- `QuickReviewPreferences` + `QuickReviewPreferencesInit` (`limit`, `toJson`, `normalized`, `copyWith`, `equals`)
- `QuickReviewBatchSnapshot` + `QuickReviewBatchSnapshotInit` (`totalItemCount`, `copyWith`)
- `QuickReviewController` + `QuickReviewControllerInit` (full state machine, batch history, account-isolated `toJson`/`restoreFromJson`, `saveViewportForBatch`, `completeBatch`, `markWorkStatus`, `undoLast`, `savePreferences`, `setUseStackMode`, `setAutoAdvance`, `setBusy`, `setExternalError`, `runBusyAction`, `compositeWorkKey`, `recordSeenPage`, `recordBookmarked`, `effectiveSeenPages`, `firstUnseenPage`, `readBadgeLabel`, `markPageSeen`, `resetRead`, `maxBatchHistory = 20`; internal `ReviewUndoEntry` wire format preserved)
- `StackReviewConfig` + `StackReviewConfigInit`
- `StackMetrics`
- `CardGeometry`
- `StackGeometry` (`computeMetrics`, `computeDragProgress`, `applyRubberBand`, `smoothstep`, `lerp`, `resolveSettleTarget`, `collapsedOffsetY`, `expandedOffsetY`, `computeCardGeometry`)

## Verification Notes
- Zero compile/test/commit executed here per task rule; handed off to host AGY for typecheck/test/commit.
- Dart `QuickReviewPreferences.operator ==` mapped to `.equals(...)`.
- Dart `ChangeNotifier` mapped to explicit `addListener`/`removeListener`/`dispose`.
