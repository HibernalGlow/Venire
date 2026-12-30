# V29-R156-HEL-CODE-CARD-HEART — PtiloBookmarkHeartButton Timer Cleanup

- **Date**: 2026-12-30 (dispatch run 2026-12-29)
- **Task**: Fix `R147` audit timer leak in `PtiloBookmarkHeartButton`
- **File Changed**: `nsh/packages/venire-ui/src/components/cards/PtiloBookmarkHeartButton.tsx`
- **Status**: Applied (awaiting host AGY build/test/commit)

## Summary of Change
1. Imported `cleanup` from `"nsh"`.
2. Registered `cleanup(() => { if (animTimer !== undefined) { clearInterval(animTimer); animTimer = undefined; } });` in `PtiloBookmarkHeartButton` immediately after declaring `animTimer`.
3. Left animation logic, spring timing, and styles unchanged.

## Constraints Check
- Only touched `PtiloBookmarkHeartButton.tsx` and this handoff file.
- Did not touch `App.tsx`, `vendor/`, `theme.json`, `venire-ui/src/index.ts`, `ledger/`, or `done_queue.jsonl`.
