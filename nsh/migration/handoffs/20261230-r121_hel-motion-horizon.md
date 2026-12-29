# V29-R121-HEL-MOTION-HORIZON Handoff

- **Date**: 2026-12-30
- **Task**: `V29-R121-HEL-MOTION-HORIZON` (Helium `--neon-limited` retry, single-file minimal change)
- **Target File**: `nsh/packages/venire-ui/src/components/energy/VenireEnergyHeaderHorizon.tsx`
- **Status**: Completed (no `git commit`, no `nsh test` / `cargo build`, no `done_queue.jsonl`)

## Changes Made

1. Imported `resolveVenireMotionSpec` and `useVenireMotion` from `../expressive/expressive_motion`.
2. Read the active motion scope via `const motion = useVenireMotion();` inside `VenireEnergyHeaderHorizon`.
3. Replaced the hardcoded `opacity.timing(target, { duration: 240, easing: [0.05, 0.7, 0.1, 1.0] })` inside `effect(...)` with role-based resolution via `resolveVenireMotionSpec("contentState", scope.tier, scope.systemReducedMotion)`:
   - **`off` / `systemReducedMotion`** (`spec.isInstant || spec.durationMs <= 0`): instantaneously settles with `opacity.set(target)`.
   - **`reduced`** (`!spec.enableSpatialTransform`): runs `opacity.timing(target, { duration: spec.durationMs, easing: "easeOut" })` where `contentState` resolves to `120ms` (`<= 150ms`).
   - **`standard` / `rich`**: runs `opacity.timing(target, { duration: spec.durationMs, easing: [0.05, 0.7, 0.1, 1.0] })` (`240ms`, preserving the recede fade curve).
4. Updated the `active` JSDoc comment to reflect motion-spec-driven timing.

## Self-Check

- **Reference parity**: Matches the sibling convention in `VenireEnergyHaloDecorator.tsx`.
- **Instant settle**: `off` and `systemReducedMotion` both yield `spec.isInstant === true` and `spec.durationMs === 0` in `expressive_motion.tsx`, triggering `opacity.set(target)`.
- **Reduced cap**: `resolveVenireMotionDuration("reduced", 240)` returns `Math.min(150, Math.round(240 * 0.5)) = 120ms` (`<= 150ms`).
- **Constraints honored**:
  - Only `VenireEnergyHeaderHorizon.tsx` and this handoff file were written/modified.
  - Did not touch `App.tsx`, `vendor/`, `theme.json`, `venire-ui/src/index.ts`, `ledger/`, or `done_queue.jsonl`.
  - Did not run `nsh test`, `cargo build`, or `git commit`.
