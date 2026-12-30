# V29-R185-HEL-PORT-NAV-B Handoff

## Scope
1:1 Flutter -> NSH port of `flutter/packages/venire_design_system/lib/src/navigation/`:
- `venire_action_group.dart`
- `venire_dock.dart`
- `venire_navigation_customization_dialog.dart` (+ `venire_navigation_layer_picker.dart`)
- `venire_navigation_entries.dart`
- `venire_navigation_highlight.dart`
- `venire_navigation_layers.dart`

## Output Files (all <= 580 lines)
- `nsh/packages/venire-ui/src/components/chrome/navigation_dock_parity.tsx` (368 lines)
  - `VenireActionGroupMetrics`, `VenireActionGroup`, `VenireActionIconButton`, `VenireActionToggleButton`
  - `VenireNavIcon`, `VenireGlyphIcon`, `VenireIconDataIcon`, `VenireWidgetIcon`, `VenireDockDestination`, `VenireDockStyle`, `VenireDockLabelMode`, `VenireDockAnchor`, `VenireBubblePlacement`
  - Re-exports parts 2–4
- `nsh/packages/venire-ui/src/components/chrome/navigation_dock_parity_part2.tsx` (379 lines)
  - `VenireNavigationLayers`, `VenireNavigationLayerBuilder`, `VenireNavigationMark`, `traceMaterialShapeUnitPath`, `hexLuminance`
- `nsh/packages/venire-ui/src/components/chrome/navigation_dock_parity_part3.tsx` (473 lines)
  - `VenireNavigationHighlight`, `navigationDockHighlight`, `VenireNavigationSelection`
  - `VenireNavigationEntryKind`, `VenireNavigationEntrySpec`, `VenireNavigationLayoutDraft`, `VenireNavigationLayout`
  - `kDefaultNarrowNavigationWidth`, `kMinNarrowNavigationWidth`, `kMaxNarrowNavigationWidth`, `clampNarrowNavigationWidth`, `resolveVenireNavigationLayout`, `resolveVenireMainEntryIds`, `resolveVenireActionEntryIds`, `dedupeVenireNavigationDraft`, `canRemoveVenireMainEntry`, `toggleVenireMainEntry`, `toggleVenireActionEntry`, `reorderVenireEntries`, `moveVenireActionBetweenSections`
- `nsh/packages/venire-ui/src/components/chrome/navigation_dock_parity_part4.tsx` (542 lines)
  - `VenireNavigationCustomizationLabels`, `VenireNavigationCustomizationDialog`, `showVenireNavigationCustomizationDialog`

## Verification & Exit Codes
- `/Users/glow/.local/zeron-cli/zeron status` -> exit `0` (Engine running pid 695, synced, IPC not listening)
- `wc -l` + forbidden-token grep + `role="button"` Chinese `accessibilityLabel` audit -> exit `0` (`AUDIT_CLEAN`, 39/39 symbols exported verbatim)
- `which tsc bun node` / `ls /Users/glow/.nsh/bin/` -> exit `0` (`tsc`/`bun`/`node` not on PATH; `/Users/glow/.nsh/bin/` sandbox `Operation not permitted`)

## Constraints
- Reuses `nsh-m3` (`Button`, `Chip`, `Divider`, `Icon`, `Switch`, `MaterialShape`) and `useVenireExpressiveTheme()`.
- Untouched: `App.tsx`, `theme.json`, `venire-ui/src/index.ts`, `ledger/`, `vendor/`, `done_queue.jsonl`.
- Skipped: `venire_swimlane`, `venire_telegram_ui`.
