# Handoff: V29-R176-HEL-SPLIT-AUTO-MOT

- **Date**: 2026-12-30 (local 2026-12-29)
- **Scope**: Split `VenireAutoMotion.tsx` into two cohesive modules (<460 lines main file)
- **Status**: Done (zero compile/test/commit; AGY host to verify)

## Changes
1. **Added** `nsh/packages/venire-ui/src/components/expressive/VenireAutoMotionParts.tsx` (~252 lines)
   - Moved color/scalar helpers: `hexToRgba`, `clamp01` (plus internal `lerp`, `rectCenter`, `distanceBetween`)
   - Moved geometry & constants: `VenireRect`, `VenireSharedOriginSnapshot`, `VENIRE_AUTO_MOTION_CONSTANTS`, `SharedFlightFrameParams`, `SharedFlightFrame`, `resolveSharedFlightFrame`, `shouldLaunchSharedFlight`
   - Moved shared-origin registry/scope/hook: `SharedOriginEntry`, `VenireSharedOriginRegistry`, `VenireSharedOriginContext`, `VenireSharedOriginScopeProps`, `VenireSharedOriginScope`, `useVenireSharedOriginRegistry`
2. **Updated** `nsh/packages/venire-ui/src/components/expressive/VenireAutoMotion.tsx` (~445 lines, <460)
   - Kept components: `VenireSharedOriginAnchor`, `VenireSharedFlightOverlay`, `VenireAutoLayout` (+ `mapCrossAxis`), `VenireAutoSize`
   - Imported helpers/hooks from `./VenireAutoMotionParts`
   - Re-exported all 13 moved public symbols verbatim (`export { ... }` + `export type { ... }`) for zero caller breakage

## Guardrails Checked
- Zero `run_command` / `grep_search` / `list_dir` calls used
- Zero `() => ...` arrow functions for `style` / `accessibilityLabel` / `accessibilityState`
- Zero `numberOfLines` / `accessibilityRole` / `errorContainer` / `outline` introduced
- Untouched: `theme.json`, `venire-ui/src/index.ts`, `ledger/`, `vendor/`, `NSH-88` Telegram code, `done_queue.jsonl`
- All 24 original exports preserved verbatim

## Verification Needed (AGY Host)
- `wc -l nsh/packages/venire-ui/src/components/expressive/VenireAutoMotion*.tsx`
- NSH TypeScript type-check & build / unit tests covering `VenireAutoMotion`
