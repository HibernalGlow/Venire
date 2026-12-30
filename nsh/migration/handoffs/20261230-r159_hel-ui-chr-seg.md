# Handoff: 20261230-r159_hel-ui-chr-seg

- **Task**: `【V29-R159-HEL-UI-CHR-SEG】` Migrate hardcoded hex colors in `VenireSegmentedBar.tsx` and `VenireEnergyOverlapBadge.tsx` to `VENIRE_EXPRESSIVE_SURFACES` dynamic semantic tokens.
- **Status**: Done (awaiting host AGY build/test/commit).
- **Modified Files**:
  - `nsh/packages/venire-ui/src/components/chrome/VenireSegmentedBar.tsx`
    - Imported `VENIRE_EXPRESSIVE_SURFACES` from `../../tokens/venire_theme`.
    - `VenireFullscreenWorkspaceSegments`: replaced `"#FFFFFF"` with `VENIRE_EXPRESSIVE_SURFACES.light.onPrimary` and `rgba(255,255,255,${amt.toFixed(3)})` with `hexToRgba(VENIRE_EXPRESSIVE_SURFACES.light.onPrimary, amt)` (no `isDark` prop exists; props/export contract preserved).
    - Preserved drop shadow `rgba(0,0,0,0.38)` semantics.
  - `nsh/packages/venire-ui/src/components/chrome/VenireEnergyOverlapBadge.tsx`
    - Imported `VENIRE_EXPRESSIVE_SURFACES` from `../../tokens/venire_theme`.
    - Replaced static `const fg = props.foregroundColor ?? "#FFFFFF"` with reactive `resolveFg()` falling back to `props.isDark() ? VENIRE_EXPRESSIVE_SURFACES.dark.onSurface : VENIRE_EXPRESSIVE_SURFACES.light.onPrimary`, invoked inside `draw`.
    - Updated Layer 4 glass specular rim and dark-mode focus ring to use `hexToRgba(VENIRE_EXPRESSIVE_SURFACES.light.onPrimary, ...)` and `hexToRgba(VENIRE_EXPRESSIVE_SURFACES.dark.onSurface, 0.94)`.
- **Contract / Constraint Check**:
  - Props and exports unchanged in both files.
  - No unverified imports added (`../../tokens/venire_theme` matches `chrome_tokens.ts`).
  - Untouched: `App.tsx`, `vendor/`, `theme.json`, `venire-ui/src/index.ts`, `ledger/`, `done_queue.jsonl`.
  - Tools used: only `connect_folders` / `view_file` / `replace_file_content` / `write_to_file`.
- **Verification Needed (Host AGY)**:
  - Run typecheck/build and visual parity check across light/dark modes for `VenireSegmentedBar` and `VenireEnergyOverlapBadge`.
