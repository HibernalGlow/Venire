# V29-R159-HEL-UI-DISC-RNK — Handoff

- **Task**: UI theme fix on `PtiloShaftRankCardsAdapter.tsx`
- **File edited**: `nsh/packages/venire-ui/src/components/discover/PtiloShaftRankCardsAdapter.tsx`
- **Status**: Applied (typecheck/build/test deferred to host AGY per tool rules)

## Changes
- Replaced hardcoded preview-card bookmark pill overlay colors in `PtiloShaftArtistRankCardAdapter`:
  - `backgroundColor: "rgba(0, 0, 0, 0.62)"` → `shaftHexAlpha(props.scheme().surfaceContainerLowest, props.scheme().isDark ? 0.82 : 0.88)`
  - Added subtle border `borderWidth: 1` with `borderColor: shaftHexAlpha(props.scheme().outlineVariant, 0.35)`
  - `color: "#FFFFFF"` → `props.scheme().onSurface`
- Added safe theme fallback for empty preview `fallbackColor`:
  - `art().fallbackColor` → `art().fallbackColor || props.scheme().surfaceContainerHigh`

## Contrast & Parity Notes
- Light mode: frosted `surfaceContainerLowest` (`0.88` alpha) + `onSurface` ink avoids harsh fixed black badge over bright surfaces while maintaining clear contrast.
- Dark mode: translucent dark `surfaceContainerLowest` (`0.82` alpha) + `onSurface` ink keeps high legibility against artwork thumbnails.
- All other card surfaces/text/borders in the file already used `props.scheme().*` dynamic tokens (`surfaceContainerLow`, `primaryContainer`, `secondaryContainer`, `tertiaryContainer`, `onSurface`, `onSurfaceVariant`, `primary`, `outlineVariant`).
- No new imports added; all props and exports unchanged.

## Constraints Checked
- Did not touch `App.tsx`, `vendor/`, `theme.json`, `venire-ui/src/index.ts`, `ledger/`, or `done_queue.jsonl`.
- No `run_command`, `grep_search`, or `list_dir` invoked.

## Host Verification Needed
- Run package typecheck/build and visual parity check in both light and dark modes on `PtiloShaftArtistRankCardAdapter`.
