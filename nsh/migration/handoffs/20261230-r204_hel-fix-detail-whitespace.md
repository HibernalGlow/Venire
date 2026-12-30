# R204 HEL: Fix `whiteSpace` unsupported style warning in Detail Tab Pill

- **Date**: 2026-12-30
- **Task**: `V29-R204-HEL-FIX-DETAIL-WHITESPACE`
- **Status**: DONE (no `whiteSpace` warning in `nsh test` bundle/runtime)

## Change
- File: `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarTabsAndOrder.tsx` (615 lines, <=1000)
- Removed both occurrences of unsupported `whiteSpace: "nowrap"` in `PtiloDetailSidebarTabStrip` (`tab.title` line 227, `tab.subtitle` line 244).
- Replaced with legal NSH layout constraint `flexWrap: "nowrap"`, keeping existing `overflow: "hidden"`, `textOverflow: "ellipsis"`, `flexShrink: 1`, `minWidth: 0`.
- Did not use `numberOfLines` or touch any forbidden/shared files (`theme.json`, `venire-ui/src/index.ts`, `ledger/`, `vendor/`, `done_queue.jsonl`, etc.).

## Verification
- `grep -n "whiteSpace" packages/venire-ui/src/components/detail/PtiloDetailSidebarTabsAndOrder.tsx` → 0 matches.
- `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/.nsh/bin/nsh test DetailShellRealParity.test.tsx` (in `migration/screenshots/group_detail_shell_real`, zero-dep shim `nsh.json`):
  - Bundled `DetailShellRealParity.tsx` (684462 B) with **zero** `warn unsupported style property whiteSpace` warnings.
  - All UI text rendered cleanly (`晨雾松林与青苔庭院`, `4P`, `×`, etc.); test stopped only at `app.screenshot(...)` ("a screenshot needs a real platform").
- `nsh test --target macos DetailShellRealParity.test.tsx` could not complete because `/Users/glow/.nsh/bin/nsh-macos-host` is absent (and `cargo` build is prohibited by task rules).
