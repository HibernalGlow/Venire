# R178 Handoff — Split PtiloDetailSidebarModes

- **Task**: `V29-R178-HEL-SPLIT-DET-SIDE-M`
- **Status**: Done (zero compile/test/commit per instruction; handed to host AGY)

## Changes
- Created `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarModeSwitcher.tsx`
  - Moved pure mode motion helpers: `resolveDetailSidebarM3Token`, `resolveDetailSidebarMotionSpec`, `resolveDetailSidebarProgress`, `resolveDetailSidebarTransitionStyle`, `computeDetailSidebarPanelTransform`, `resolveDetailSidebarPanelStyle`.
  - Moved switcher UI & types: `PtiloSidebarModeSwitcherProps`, `PtiloSidebarModeSwitcher`.
- Updated `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarModes.tsx`
  - Kept `PtiloDetailSidebarModesProps` and `PtiloDetailSidebarModes` host logic intact.
  - Re-exported all moved symbols/types from `./PtiloDetailSidebarModeSwitcher` so existing callers see zero breaking changes.
  - Preserved `export * from "./detail_sidebar_modes_contract"` and all `./PtiloDetailSidebarResizeHandle` re-exports verbatim.
  - Cleaned unused imports (`Text`, `PTILO_DETAIL_SIDEBAR_MODE_LIST`, `buildVenireTransitionStyle`, `evaluateVenireSpringCurve`, `resolveM3MotionToken`, `resolveVenireMotionSpec`, `VenireMotionSpec`, `VenireTransitionStyle`).

## Constraints Check
- No `run_command` / `grep_search` / `list_dir` invoked.
- No arrow-function `style`/`accessibilityLabel`/`accessibilityState`, no `numberOfLines`/`accessibilityRole`, no undefined tokens.
- Did not touch `vendor/`, `theme.json`, `venire-ui/src/index.ts`, `ledger/`, `NSH-88`, or `done_queue.jsonl`.
