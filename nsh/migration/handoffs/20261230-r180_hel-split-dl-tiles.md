# V29-R180-HEL-SPLIT-DL-TILES Handoff

- **Date**: 2026-12-29
- **Status**: completed (awaiting host AGY typecheck/build/commit)
- **Task**: Split `ptilo_download_storage_tiles.tsx` (605 lines → ~177 lines, target `<370`)

## Changed Files
1. `nsh/packages/venire-ui/src/components/downloads/ptilo_download_storage_tiles_parts.tsx` (new, ~452 lines)
   - Extracted types & formatters (`FreyaDownloadRootKind`, `FreyaDownloadRootEntry`, `FreyaNomediaEntry`, `formatDownloadRootKindBadge`, `formatNomediaRoleLabel`) to avoid circular dependencies.
   - Extracted standalone tile components: `DownloadRootItemTileProps`, `DownloadRootItemTile`, `NomediaItemTileProps`, `NomediaItemTile`.
2. `nsh/packages/venire-ui/src/components/downloads/ptilo_download_storage_tiles.tsx` (updated, 605 → ~177 lines)
   - Keeps `SelectableOptionTileProps`, `SelectableOptionTile`, and the three `Tree__DownloadStorageTiles__*` builders.
   - Re-exports every moved type, formatter, and component so all 14 original exports remain intact with zero caller breakage.

## Rule Checks
- Zero arrow functions in `style` / `accessibilityLabel` / `accessibilityState`.
- Zero `numberOfLines` / `accessibilityRole`.
- Zero undefined theme tokens (`outlineVariant`, `primaryContainer`, `onPrimaryContainer`, `secondaryContainer`, `onSecondaryContainer`, `surfaceContainerHigh`, `surfaceContainerHighest`, `surfaceContainerLow`, `onSurface`, `onSurfaceVariant`, `primary` only).
- Untouched: `App.tsx`, `vendor/`, `theme.json`, `venire-ui/src/index.ts`, `ledger/`, `NSH-88`, `done_queue.jsonl`.

## Verification Pending (Host AGY)
- Run NSH/TS typecheck, tests, and git commit on the two TSX files and this handoff.
