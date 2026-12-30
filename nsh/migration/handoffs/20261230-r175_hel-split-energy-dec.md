# V29-R175-HEL-SPLIT-ENERGY-DEC Handoff

## Result
- Status: completed (zero compile/test/build/commit; handed to host AGY)
- Target split: `nsh/packages/venire-ui/src/components/expressive/VenireEnergyDecorators.tsx` (~931 lines -> ~520 lines, `<600` target met)
- New cohesive module: `nsh/packages/venire-ui/src/components/expressive/VenireEnergyDecoratorsParts.tsx` (~410 lines)

## Changes
- Created `VenireEnergyDecoratorsParts.tsx`:
  - Color/canvas helpers: `parseHexRgb`, `hexAlpha`, `lerpHex`, `traceRoundedRect`
  - Halo/spectrum/overlap constants & types: `VENIRE_ENERGY_HALO_COLORS`, `VENIRE_ENERGY_SPECTRUM_COLORS`, `VenireEnergyOverlapPairSpec`, `VENIRE_ENERGY_OVERLAP_PAIRS`
  - Decorator components & props: `VenireEnergyHeaderHorizon` / `VenireEnergyHeaderHorizonProps`, `VenireEnergyHaloDecorator` / `VenireEnergyHaloDecoratorProps`, `VenireEnergyOverlapLab` / `VenireEnergyOverlapLabProps`
- Updated `VenireEnergyDecorators.tsx`:
  - Kept core accent family tokens/palettes, `energyAccentFamilyForIndex`, `energyRestingTint`, `getFamilyGeometry`, and `VenireEnergyOverlapBadge` / `VenireEnergyOverlapBadgeProps`
  - Imports `hexAlpha`, `lerpHex`, `traceRoundedRect` from `./VenireEnergyDecoratorsParts` (no circular deps)
  - Re-exports every moved public value and type via `export { ... }` / `export type { ... } from "./VenireEnergyDecoratorsParts"`
  - Dropped unused imports (`Text`, `Button`, `useVenireExpressiveTheme`) from main file

## Guardrail Checks
- Public API: 100% preserved (all 11 value exports & 7 type exports intact)
- NSH TSX rules: no arrow functions on `style`/`accessibilityLabel`/`accessibilityState`; no `numberOfLines`/`accessibilityRole`
- Scope: only touched the two expressive files + this handoff; untouched `App.tsx`, `vendor/`, `theme.json`, `venire-ui/src/index.ts`, `ledger/`, `NSH-88`, `done_queue.jsonl`
- Tools used: `client:connect_folders`, `client:view_file`, `client:write_to_file` only
