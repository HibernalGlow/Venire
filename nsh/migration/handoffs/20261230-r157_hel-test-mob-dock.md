# 20261230-r157_hel-test-mob-dock

- Task: `V29-R157-HEL-TEST-MOB-DOCK`
- Status: Ready for host AGY test/build/commit

## Files Created
- `nsh/packages/venire-ui/src/components/mobile/mobileDockLayout.test.ts`
- `nsh/migration/handoffs/20261230-r157_hel-test-mob-dock.md`

## Coverage
- Constants: `MOBILE_DOCK_OUTER_HEIGHT_PX`, `MOBILE_DOCK_ACTIVE_PILL_HEIGHT_PX`, `MOBILE_DOCK_ORB_SIZE_PX`, `MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX`, `MOBILE_DOCK_MAX_CLEARANCE_PX`
- `normalizeSafeAreaBottom`: omitted/undefined, `0`, `-0`, negatives, `NaN`, `±Infinity`, positive integers, rounding decimals (`0.4`/`0.5`/`20.4`/`20.5`/`33.8`), and reactive getter function across valid/invalid values
- `resolveMobileDockBottomOffset`: `sa === 0` (default/custom fallback incl. `0`, negative, `NaN`, `0.4`, getter), `sa > 0` (`sa + 8`, decimal rounding, getter, ignores fallback)
- `resolveMobileBottomPadding`: `sa === 0` (default/custom `fallback` incl. `0`, ignores `base`), `sa > 0` (default `base` `64 + 20`, custom `base` incl. `0`, decimal rounding, getter, ignores `fallback`)

## Constraints Checked
- Used `import { describe, expect, test } from "nsh/test";` and direct import from `./mobileDockLayout.ts`
- No `expect.objectContaining`, no `node:*` imports, no mocks of target functions
- No edits to production code, `App.tsx`, `vendor/`, `theme.json`, `venire-ui/src/index.ts`, `ledger/`, or `done_queue.jsonl`
- Did not call `run_command`, `grep_search`, or `list_dir`
