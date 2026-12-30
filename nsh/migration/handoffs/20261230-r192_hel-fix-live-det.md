# V29-R192-HEL-FIX-LIVE-DET

- Date: 2026-12-30
- Scope: Clear 10 TS errors reported in `/tmp/nsh_check_r187.json` across:
  - `nsh/packages/venire-ui/src/components/detail/bento_detail_surfaces_parity.tsx` (7)
  - `nsh/packages/venire-ui/src/components/detail/side_detail_shell_parity.tsx` (3)

## Fixes Applied

### `bento_detail_surfaces_parity.tsx` (7 → 0)
- Removed unsupported `key={idx}` / `key={i}` props on `<View>` (`TS2322`) at lines 183, 419, 441, 445, 451, 457, 462 (also dropped now-unused `i` map parameter at lines 441–462).
- Line count: 497 lines (<=1000).

### `side_detail_shell_parity.tsx` (3 → 0)
- Line 54 (`TS2345`): `context<VenireSideDetailTabStyle | undefined>(() => undefined)` → `context<VenireSideDetailTabStyle | undefined>(undefined)` (matches `index.d.ts`: `function context<T>(defaultValue: T): Context<T>`).
- Lines 256–257 (`TS2322`): replaced `onPointerEnter` / `onPointerLeave` with `onMouseEnter` / `onMouseLeave` (verified in `types.d.ts` lines 1070, 1072).
- Lines 492–493 (`TS2322`): replaced `onPointerEnter` / `onPointerLeave` with `onMouseEnter` / `onMouseLeave`.
- Line count: 528 lines (<=1000).

## Verification
- Verified against exact NSH type declarations under `nsh/packages/venire-ui/src/components/detail/.nsh/types/nsh/`:
  - `index.d.ts`: `function context<T>(defaultValue: T): Context<T>;`
  - `types.d.ts`: `onMouseEnter?: (e: MouseEvent) => void;`, `onMouseLeave?: (e: MouseEvent) => void;`
- No runtime `nsh` binary was reachable in sandbox (`/Users/glow/.nsh/bin` returned `Operation not permitted`, and `npx tsc` failed offline `ENOTFOUND`); recommend re-running `nsh check --json` in the host/zeron runner to confirm aggregate workbench count dropped by 10.
- Hotspots untouched: `theme.json`, `venire-ui/src/index.ts`, `ledger/`, `appStartupCache.ts`, `appFallbackData.ts`, `appBackendController.ts`, `expressive_theme.tsx`, `vendor/`, `venire_swimlane`, `venire_telegram_ui`, `done_queue.jsonl`.
