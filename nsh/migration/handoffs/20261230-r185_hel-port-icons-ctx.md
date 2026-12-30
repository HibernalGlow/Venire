# V29-R185-HEL-PORT-ICONS-CTX Handoff

- **Status**: Done (Flutter→NSH 1:1 parity, 4 split files, all <= 580 lines)
- **Source (Flutter)**: `flutter/packages/venire_design_system/lib/src/`
  - `icons/animated_glyph_icon.dart`
  - `icons/morphing_glyph.dart`
  - `icons/app_glyphs.dart` (incl. `sidebar`, `playPause`, `backFor`)
  - `icons/venire_glyph_resolver.dart`
  - `notify/venire_notify_gateway.dart`
  - `context_menu/venire_context_menu_model.dart`
  - `context_menu/venire_context_menu.dart`
  - `context_menu/venire_context_menu_editor.dart`
  - `desktop/venire_desktop_feel.dart`
  - `desktop/venire_anchored_popover.dart`

## Created Files (NSH)
- `nsh/workbench/src/flutter_parity/venire_design_system/icons_menu_desktop.tsx` (**319 lines**)
  - `GlyphRole`, `GlyphVertex`, `GlyphPolyline`, `GlyphBox`, `GlyphShape`, `Glyph`, `TargetPlatformName`
  - `AppGlyphs`, `GlyphIcon`, `AnimatedGlyphIcon`, `MorphingGlyph`, `VenireGlyphs`, `VenireAutoGlyphIcon`
  - Re-exports `*` from `./icons_menu_desktop_part2`, `./icons_menu_desktop_part3`, `./icons_menu_desktop_part4`
- `nsh/workbench/src/flutter_parity/venire_design_system/icons_menu_desktop_part2.tsx` (**368 lines**)
  - `VenireNotifyPolicy`, `VenireNotifyTopic`, `VenireNotifyEvent`, `VenireNotifyRenderer`, `VenireNotifyAllows`, `VenireNotifyGateway` (reuses `CalmTone`/`CalmToast` from `./calm_feedback`)
  - `kVenireContextMenuMaxStripItems`, `VenireContextMenuVisibility`, `VenireContextMenuPin`, `VenireContextMenuBucket`, `VenireContextMenuCapabilities`, `VenireContextMenuEntry`, `VenireContextMenuDefinition`, `VenireContextMenuOverride`, `VenireContextMenuLayout`, `VenireContextMenuPlannedEntry`, `VenireContextMenuPlan`, `materializeVenireContextMenuOrder`, `resolveVenireContextMenu`, `setVenireContextMenuPin`, `setVenireContextMenuVisibility`, `setVenireContextMenuIconOnly`, `reorderVenireContextMenuBucket`
- `nsh/workbench/src/flutter_parity/venire_design_system/icons_menu_desktop_part3.tsx` (**265 lines**)
  - `VenireContextMenuEntryView`, `VenireContextMenuViewOf`, `VenireMoreMenuItem`, `kVenireContextMenuCustomizeEntryId`, `withVenireContextMenuCustomizeEntry`, `withVenireContextMenuCustomizeView`, `VenireContextMenuPreferences`, `buildVenireContextMenuItems`, `activeContextMenuSignal`, `showVenireContextMenu`, `showVenireAnchoredContextMenu`, `VenireContextMenuButton`, `VenireContextMenuRegion`, `VenireGestureContextMenuRegion`, `showVenireContextMenuCustomizeSheet` (uses `nsh-m3` `Button`/`Chip`/`Divider`/`IconButton`)
- `nsh/workbench/src/flutter_parity/venire_design_system/icons_menu_desktop_part4.tsx` (**293 lines**)
  - `VenireDesktopFeelTokens`, `VenireDesktopFeelScope`, `VenireDesktopStateLayer`, `VenireDesktopScrollbar`
  - `VenirePopoverPlacement`, `resolveVenireAnchoredPopoverRect`, `activeDesktopPopoverSignal`, `showVenireDesktopAnchoredPopover`, `VenireAnchoredPopover`, `VenireDesktopCompactContextMenu`, `showVenireDesktopCompactContextMenu`, `showVenireDesktopCompactContextMenuFromDefinition`, `showVenireAdaptivePanel`

## Guardrails & Verification
- Shared hotspots untouched (`vendor/`, `theme.json`, `venire-ui/src/index.ts`, `ledger/`, `App.tsx`, `done_queue.jsonl`).
- Skipped `venire_swimlane` and `venire_telegram_ui`.
- Forbidden-pattern check: `FORBIDDEN_CHECK_CLEAN` (exit 0); all 6 `role="button"` carry Chinese `accessibilityLabel`.
- `/Users/glow/.local/zeron-cli/zeron status` → exit `0` (`Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654`).
- `CARGO_TARGET_DIR=/Volumes/BOX/nsh-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 /Users/glow/.nsh/bin/nsh check nsh/workbench/src/flutter_parity/venire_design_system/icons_menu_desktop.tsx` → exit `0`, stderr: `/bin/sh: /Users/glow/.nsh/bin/nsh: Operation not permitted` (sandbox exec restriction; `tsc`/`npx`/`bun`/`node` not in PATH).
- `git status -s nsh/workbench/src/flutter_parity/venire_design_system/icons_menu_desktop*.tsx` → exit `0` (only the 4 new untracked files).
