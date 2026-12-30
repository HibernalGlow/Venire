# 20261230-r158_hel-ui-set-appear

- **Task**: `V29-R158-HEL-UI-SET-APPEAR`
- **File changed**: `nsh/packages/venire-ui/src/components/settings/ptilo_settings_appearance_live_stage.tsx`
- **Status**: Done (code updated; test/build/commit delegated to host AGY)

## Summary

Migrated the 3 hardcoded macOS window traffic light hex colors in `Tree__PtiloAppearanceLiveStageState__buildTrafficLights` to reactive semantic tokens from `useVenireExpressiveTheme()`:

- `#FF5F57` -> `theme().colors.error`
- `#FEBC2E` -> `theme().colors.tertiary`
- `#28C840` -> `theme().colors.primary`

All props and export contracts (`Tree__PtiloAppearanceLiveStageState__buildTrafficLights`, `Tree__PtiloAppearanceLiveStageState_build`, exported types) remain unchanged.

## Constraints Checked

- Did not touch `App.tsx`, `vendor/`, `theme.json`, `venire-ui/src/index.ts`, `ledger/`, or `done_queue.jsonl`.
- Only used `view_file`, `replace_file_content`, and `write_to_file` (plus `connect_folders`).
- No unverified icon exports added.

## Follow-up Note (Out of Scope)

- Line 100 calls `<PtiloMiniBadgePill label={...} tone={...} />`, while `PtiloMiniBadgePill.tsx` currently declares `{ testID?, text, bg, fg }`. Left untouched to avoid scope creep.
