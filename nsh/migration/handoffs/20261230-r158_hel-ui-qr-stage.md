# V29-R158-HEL-UI-QR-STAGE Handoff

- **Date**: 2026-12-30
- **Scope**: `nsh/packages/venire-ui/src/components/quick_review/PtiloQuickReviewStageAdapter.tsx`
- **Status**: Done (awaiting host AGY build/test/commit)

## Summary of Changes
- Imported `PTILO_DOWNLOAD_SCHEME_DARK` and `PTILO_DOWNLOAD_SCHEME_LIGHT` from `../downloads/ptilo_download_models`.
- Added local helpers `isLightHexColor` and `cardTextColor` (zero new exports) to pick a high-contrast foreground token (`PTILO_DOWNLOAD_SCHEME_LIGHT.onSurface` on light artwork `topColor`, `PTILO_DOWNLOAD_SCHEME_DARK.onSurface` on dark artwork `topColor`, or the caller's dynamic fallback token when `topColor` is absent).
- **Fixed 3 hardcoded hex colors + 1 hardcoded `rgba` color**:
  1. Expanded card text (`#FFFFFF` -> `cardTextColor(art().topColor, scheme().onSurface)`): fixed severe light-mode readability bug where white text sat on `scheme().surfaceContainerHigh` (`#E7E9DE`) when `art().topColor` was undefined.
  2. Collapsed top card background (`#2D4F40` -> `scheme().primaryContainer`): follows light (`#C9EEA7`) and dark (`#314E19`) sage theme dynamically when `currentArt()?.topColor` is undefined.
  3. Collapsed top card title (`#FFFFFF` -> `cardTextColor(currentArt()?.topColor, scheme().onPrimaryContainer)`): keeps high contrast in both light (`#0C2000`) and dark (`#C9EEA7`) themes.
  4. Collapsed top card subtitle (`rgba(255,255,255,0.82)` -> `cardTextColor(currentArt()?.topColor, scheme().onPrimaryContainer)` with `opacity: 0.82`).

## Safety & Contract Check
- Preserved all existing exported types, components, props, callbacks, and `testID`s.
- No new icon exports added.
- Did not touch `App.tsx`, `vendor/`, `theme.json`, `venire-ui/src/index.ts`, `ledger/`, or `done_queue.jsonl`.
