# Handoff: V29-R158-HEL-UI-CARD-HEART

- **Date**: 2026-12-29
- **Scope**: `nsh/packages/venire-ui/src/components/cards/PtiloBookmarkHeartButton.tsx`
- **Status**: Applied (typecheck / build / commit deferred to host AGY)

## Changes
1. **Dynamic `accessibilityLabel`**: Changed fallback from static `"收藏"` to `(props.bookmarked() ? "取消收藏" : "收藏")` while keeping explicit `props.accessibilityLabel` override intact.
2. **Eliminate double-damping transform conflict**: Changed `transitionProperty` from conditional `"transform"` to `"none"` so frame-by-frame `setInterval` spring `scale` updates render crisply without CSS transition lag/ghosting.
3. Preserved `reducedMotion`, `cleanup`, `PTILO_CARD_NSH_SPRINGS` import/style property, and all existing props/export contracts.

## Guardrails Checked
- Did not touch `App.tsx`, `vendor/`, `theme.json`, `venire-ui/src/index.ts`, `ledger/`, or `done_queue.jsonl`.
- No new icon exports added.
- Only `view_file`, `replace_file_content`, and `write_to_file` used (plus initial `connect_folders`).

## Host Verification Needed
- Run package typecheck / tests / visual motion check for `PtiloBookmarkHeartButton` and commit.
