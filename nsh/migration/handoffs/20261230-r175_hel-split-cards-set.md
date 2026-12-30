# R175 HEL — Split `PtiloCardsSettingControls.tsx`

- **Task**: `V29-R175-HEL-SPLIT-CARDS-SET`
- **Date**: 2026-12-30
- **Status**: completed (file split only; build/test/commit deferred to host AGY)

## Changes

1. Created `nsh/packages/venire-ui/src/components/settings/PtiloCardsSettingControlsParts.tsx` (~404 lines):
   - `computeScrubPillNextValue`
   - `PtiloExpressiveScrubPill`, `PtiloExpressiveScrubPillProps`
   - `PtiloCornerRadiusGlyph`
   - `PtiloBorderStrokeGlyph`
   - `PtiloElevationShadowGlyph`
   - `PtiloVisualOptionTile`, `PtiloVisualOptionTileProps`
2. Slimmed `nsh/packages/venire-ui/src/components/settings/PtiloCardsSettingControls.tsx` (~505 lines):
   - Kept `PtiloMiniBadgePill` re-export, `PtiloCardInfoStyle`, `DEFAULT_PTILO_CARD_INFO_STYLE`, `PtiloExpressiveToggleChip`, `PtiloCompactSlider`, `PtiloFrameStyleTileGroup`, `PtiloFrameStyleTile`, and `MiniArtworkFrameGlyph`.
   - Removed unused `Canvas` import from `"nsh"`.
   - Added full re-export block from `./PtiloCardsSettingControlsParts`.

## Compliance

- Zero existing exports removed or altered (full re-export preserved).
- Zero circular imports (`PtiloCardsSettingControlsParts.tsx` only depends on `nsh`, `nsh/base`, and `./settings_tokens`).
- NSH TSX rules satisfied (no arrow functions for `style`/`accessibilityLabel`/`accessibilityState`, no `numberOfLines`/`accessibilityRole`).
- Did not touch `App.tsx`, `vendor/`, `theme.json`, `venire-ui/src/index.ts`, `ledger/`, `NSH-88`, or `done_queue.jsonl`.
