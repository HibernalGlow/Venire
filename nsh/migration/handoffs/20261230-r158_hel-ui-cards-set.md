# V29-R158-HEL-UI-CARDS-SET

- Date: 2026-12-30
- Scope: `nsh/packages/venire-ui/src/components/settings/PtiloCardsSettingControls.tsx`
- Status: Code edited; build/test/commit pending host AGY fallback.

## Changes

Migrated all 8 hardcoded hex color literals in `PtiloCardsSettingControls.tsx` to dynamic semantic tokens from `props.scheme()` (already backed by `VENIRE_EXPRESSIVE_SURFACES` / `VENIRE_ENERGY_SURFACES` in `settings_tokens.ts`):

1. `MiniArtworkFrameGlyph` (4 literals -> dynamic `overlayScrim()` / `overlayInk()`):
   - Added `overlayScrim()` returning `sc.isDark ? sc.surface : sc.inverseSurface` (dark scrim in both light/dark themes) and `overlayInk()` returning `sc.isDark ? sc.onSurface : sc.onInverseSurface` (light ink over dark scrim in both light/dark themes).
   - `overlay` scrim `withAlpha("#000000", 0.48)` -> `withAlpha(overlayScrim(), 0.48)`.
   - `overlay` title bar `withAlpha("#FFFFFF", 0.90)` -> `withAlpha(overlayInk(), 0.90)`.
   - `overlay` subtitle bar `withAlpha("#FFFFFF", 0.60)` -> `withAlpha(overlayInk(), 0.60)`.
   - `minimal` corner dot `withAlpha("#FFFFFF", 0.72)` -> `withAlpha(overlayInk(), 0.72)`.

2. `PtiloExpressiveScrubPill` Slider transparent overlay (4 literals -> `withAlpha(props.scheme().surface, 0)`):
   - `trackStyle.backgroundColor`: `"#00000000"` -> `withAlpha(props.scheme().surface, 0)`
   - `indicatorStyle.backgroundColor`: `"#00000000"` -> `withAlpha(props.scheme().surface, 0)`
   - `rangeStyle.backgroundColor`: `"#00000000"` -> `withAlpha(props.scheme().surface, 0)`
   - `thumbStyle.backgroundColor`: `"#00000000"` -> `withAlpha(props.scheme().surface, 0)`

## Verification & Constraints

- Zero hardcoded `#` hex color literals remain in `PtiloCardsSettingControls.tsx`.
- All exported types, constants, functions, and component props remain unchanged.
- No new icon exports added.
- Did not modify `App.tsx`, `vendor/`, `theme.json`, `venire-ui/src/index.ts`, `ledger/`, or `done_queue.jsonl`.
- Only `view_file`, `replace_file_content`, `write_to_file` (and `connect_folders`) were used.
- Typecheck/build/visual parity & git commit left to host AGY.
