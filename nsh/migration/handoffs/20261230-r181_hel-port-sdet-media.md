# V29-R181-HEL-PORT-SDET-MEDIA Handoff

- Task: Flutter -> NSH 1:1 parity for `flutter/packages/venire_side_detail/lib/src/media/` (5 `.dart` sources).
- Output: `nsh/packages/venire-ui/src/components/detail/side_detail_media_parity.tsx`
- Read sources:
  - `venire_detail_media_mode.dart`
  - `venire_detail_media_view.dart`
  - `venire_detail_thumbnail_strip.dart`
  - `venire_image_load_settings.dart`
  - `venire_side_detail_customize_sheet.dart`

## Exported Matching Symbols (10 required + helpers)

1. `VenireDetailMediaMode` (`auto` | `tabs` | `strip`)
2. `VenireDetailTabsPlacement` (`overlay` | `outside`)
3. `VenireSideDetailConfig` (interface + `normalizeVenireSideDetailConfig`)
4. `VenireDetailMediaView` (TSX view: signal page state, `mediaKey`/`initialPage` reset, overlay/outside tabs, strip mode, built-in all-pages grid fallback)
5. `VenireThumbnailIndicatorPosition` (`right` | `left`)
6. `VenireThumbnailContainerStyle` (`capsule` | `roundedCard` | `translucentGlass` | `seamlessFlat`)
7. `VenireThumbnailItemShape` (`expressiveMorph` | `circle` | `roundedSquare`)
8. `VenireThumbnailBarSettings` (interface + `DEFAULT_VENIRE_THUMBNAIL_BAR_SETTINGS` + `normalizeVenireThumbnailBarSettings`)
9. `VenireImageLoadSettings` (TSX settings panel: preview, 6 indicator styles, percent/border/center toggles, 4 border styles)
10. `VenireSideDetailAppearance` (interface + `normalizeVenireSideDetailAppearance`)

Additional parity helpers exported in the same module:
- `resolveVenireDetailMediaMode`
- `venireThumbnailWindow`
- `VenireDetailThumbnailStrip`

## Constraints Check

- No `run_command` / `grep_search` / `list_dir` used; only `view_file` / `write_to_file`.
- No arrow functions for `style` / `accessibilityLabel` / `accessibilityState`.
- No `numberOfLines` / `accessibilityRole` / `errorContainer` / `outline`.
- All `role="button"` elements include Chinese `accessibilityLabel`.
- Hotspots untouched (`theme.json`, `venire-ui/src/index.ts`, `ledger/`, `vendor/`, `done_queue.jsonl`, `NSH-88`).
- Compile/test/commit deferred to host AGY per task contract.
