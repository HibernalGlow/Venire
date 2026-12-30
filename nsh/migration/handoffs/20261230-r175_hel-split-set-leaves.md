# Handoff: V29-R175-HEL-SPLIT-SET-LEAVES

- **Date**: 2026-12-30
- **Task**: Split `PtiloSettingsBoundLeaves.tsx` (802 lines -> <520 lines) to eliminate 1000-line risk.
- **Result**: Done (zero compile/test/build/commit; awaiting host AGY verification).

## Changes
- Created `nsh/packages/venire-ui/src/components/settings/PtiloSettingsBoundLeavesParts.tsx` (~372 lines) containing sections 3–5:
  - `VenireTitleBarStyle`, `PtiloWindowChromeSettingCardProps`, `PtiloWindowChromeSettingCard` (with private `TITLE_BAR_OPTIONS`)
  - `PtiloPerformanceProfile`, `PTILO_PERFORMANCE_SETTING_KEY`, `performanceProfileTargetHz`, `readPtiloPerformanceProfile`, `PtiloPerformanceProfileSelectorProps`, `PtiloPerformanceProfileSelector`
  - `PtiloSyncDomainChipsWrapProps`, `PtiloSyncDomainChipsWrap`
- Updated `nsh/packages/venire-ui/src/components/settings/PtiloSettingsBoundLeaves.tsx` (~445 lines) keeping sections 1–2 (`PtiloNetworkProxyBypassTile`, `PtiloNetworkModeSettings`), removing unused imports (`signal`, `PtiloExpressiveToggleChip`, `PtiloSettingsGroupCard`, `PtiloConnectedPillGroup`), and re-exporting all 11 moved symbols via `export { ... } from "./PtiloSettingsBoundLeavesParts"`.

## Constraints Checked
- All existing exports preserved verbatim with zero caller breakage.
- No new arrow functions on `style`/`accessibilityLabel`/`accessibilityState`, no `numberOfLines`/`accessibilityRole`.
- Untouched: `App.tsx`, `vendor/`, `theme.json`, `venire-ui/src/index.ts`, `ledger/`, `NSH-88`, `done_queue.jsonl`.
