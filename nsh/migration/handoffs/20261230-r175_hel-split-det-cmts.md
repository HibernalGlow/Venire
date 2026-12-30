# Handoff: V29-R175-HEL-SPLIT-DET-CMTS

- **Date**: 2026-12-30
- **Scope**: Split `PtiloDetailCommentsAndSwipe.tsx` into cohesive modules under single-file `<1000` line limit (target main file `<=650`, `<550` lines).
- **Zero compile/test/commit**: Skipped per task rules; delegated to host AGY.

## Files Changed

1. **Created**: `nsh/packages/venire-ui/src/components/detail/PtiloDetailCommentsParts.tsx` (~408 lines)
   - Data models: `PtiloCommentReplyItem`, `PtiloCommentFloorItem`, `SwipeNavAction`, `SwipeDeltaInput`, `SwipeDeltaOutcome`
   - Pure state machine helpers: `buildLocalCommentEntry`, `toggleCommentLike`, `toggleCommentExpanded`, `appendCommentReplies`, `resolveSwipeDeltaOutcome`, `resolveKeyboardNavKey`
   - Subcomponent: `PtiloCommentFloorCard` + `PtiloCommentFloorCardProps` (extracted verbatim from `renderCommentCard`)

2. **Updated**: `nsh/packages/venire-ui/src/components/detail/PtiloDetailCommentsAndSwipe.tsx` (~410 lines)
   - Imports internal dependencies and `PtiloCommentFloorCard` from `./PtiloDetailCommentsParts`
   - Re-exports all extracted types/functions cleanly (`export type { ... }` and `export { ... }`) for zero caller breakage
   - Keeps `PtiloDetailCommentsPaneProps`, `PtiloDetailCommentsPane`, `PtiloDetailSwipeContainerProps`, `PtiloDetailSwipeContainer`

## Guardrail Checks

- **NSH TSX types**: No arrow functions for `style` / `accessibilityLabel` / `accessibilityState`; no `numberOfLines` / `accessibilityRole`.
- **Exports preserved**: All 15 original exports retained/re-exported identically (plus `PtiloCommentFloorCard`).
- **Untouched**: `App.tsx`, `vendor/`, `theme.json`, `venire-ui/src/index.ts`, `ledger/`, `NSH-88`, `done_queue.jsonl`.
- **Next step**: Host AGY runs typecheck/tests/build/commit.
