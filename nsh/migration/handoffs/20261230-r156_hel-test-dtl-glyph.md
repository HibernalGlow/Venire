# V29-R156-HEL-TEST-DTL-GLYPH Handoff

- Date: 2026-12-30
- Scope: Real unit test backfill for `DetailGlyph` (`nsh/packages/venire-ui/src/components/detail/DetailGlyph.test.ts`)

## Files Changed
- Added: `nsh/packages/venire-ui/src/components/detail/DetailGlyph.test.ts`
- Added: `nsh/migration/handoffs/20261230-r156_hel-test-dtl-glyph.md`

## Read Inputs
- `nsh/packages/venire-ui/src/components/detail/DetailGlyph.tsx`
- `nsh/packages/venire-ui/src/components/icons/VenireGlyph.tsx` (L1-100)
- `nsh/packages/venire-ui/src/components/detail/PtiloDetailTagGroups.test.tsx`
- `nsh/packages/venire-ui/src/components/icons/drawVenireGlyph.ts`
- `nsh/packages/venire-ui/src/components/icons/app_glyphs.ts`

## Test Coverage
1. Compile-time exhaustiveness & assignability guard: all 20 `DetailGlyphName` entries are unique and assignable to `VenireGlyphName`.
2. Runtime resolution: all 20 names resolve via `resolveVenireGlyph` to non-`AppGlyphs.dot` glyphs with non-empty `shapes`, and `defaultFill` is `1` only for `heartFilled` / `bookmarkFilled`.
3. Canonical alias mapping assertions: `back`, `chevronRight`, `maximize`, `heartFilled`, `bookmarkFilled`, `clock`.
4. Forwarding contract (without `expect.objectContaining`): `DetailGlyph.toString()` delegates to `VenireGlyph`, applies `props.size ?? 16`, and forwards `props.color` without eager `props.color()`.

## Constraints & Verification
- Did not touch `App.tsx`, `vendor/`, `theme.json`, `venire-ui/src/index.ts`, `ledger/`, or `done_queue.jsonl`.
- Only used `connect_folders`, `view_file`, and `write_to_file` (no `run_command`/`grep_search`/`list_dir`).
- Tests/build/commit deferred to host AGY.
