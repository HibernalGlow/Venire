# Handoff: 20261230-r120_hel-site-coord-test

- **Task ID**: V29-R120-HEL-SITE-COORD-TEST
- **Date**: 2026-12-30 (local 2026-12-29T12:50-08:00)
- **Status**: Done (no test runner executed per Neon-limited constraint)

## Summary

Read `nsh/workbench/src/siteSwitchCoordinator.ts` (unmodified) and `nsh/workbench/src/siteArchetype.ts` (unmodified), and added a pure `nsh/test` contract unit test file at `nsh/workbench/SiteSwitchCoordinator.test.ts` with zero `node:*` imports.

## Files Added / Modified

- Added: `nsh/workbench/SiteSwitchCoordinator.test.ts`
- Added: `nsh/migration/handoffs/20261230-r120_hel-site-coord-test.md`
- Unmodified: `nsh/workbench/src/siteSwitchCoordinator.ts`, `vendor/`, `theme.json`, `venire-ui/src/index.ts`, `ledger/`, `App.tsx`

## Test Coverage

1. `normalizeRouteId`: trims whitespace, lowercases, handles empty / whitespace-only / `null` / `undefined`.
2. `resolveSiteIdentity`: default `pixiv`, `ptilo`, `booru.danbooru_v2`, `booru.gelbooru_dapi`, `prisma.pawarchive`, `breeze.local`, `telegram`, `X`, and explicit valid `archetype` override precedence.
3. `resolveDefaultRouteForArchetype` & `resolveDefaultRouteForSite`: all 6 archetypes (`pixiv`, `creatorArchive`, `booru`, `comic`, `messaging`, `social`).
4. `isRouteAllowedForSite` & `resolveFallbackRoute`: `booru` legacy `discover` flag, global spine access, standalone-tab isolation (`chats`/`feed`), `creatorArchive` gating, and fallback on unsupported / `null` / `undefined` routes.
5. `filterSidebarRoutesForSite`, `groupSidebarRoutesForSite`, and `classifySidebarRoute`: `includeSpine: false`, `allowDiscoverForLegacy: true`, non-standalone section ordering (`browse` -> `spine`), standalone section ordering (`standalone`), and empty section omission.
6. `resolveSidebarRouteLabel` & `coordinateSiteSwitch`: contextual labels and one-shot switch resolution including `didFallback`.

## Verification

- Static self-check only (no `nsh test` / `cargo build` run per `--neon-limited` constraint).
- Confirmed zero `node:*` imports; only `import { expect, test } from "nsh/test"` and relative import `./src/siteSwitchCoordinator`.
- No `git commit` performed.
- `done_queue.jsonl` not written (per prompt instruction).
