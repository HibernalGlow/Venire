# R166 · HEL-UI-DETAIL-HOST (`NSH-80`)

## Scope
- `nsh/workbench/src/DesktopDetailSidebarHost.tsx`
- `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarModes.tsx`

## Changes
1. **DesktopDetailSidebarHost.tsx**
   - Added mode-aware `accessibilityLabel` and `accessibilityState={{ expanded: props.expanded() }}` on the root sidebar container (`desktop_detail_sidebar_${mode}`).
   - Hardened docked header (`desktop_detail_docked_header`) against narrow-width clipping with `width: "100%"`, `minWidth: 0`, `overflow-hidden`, `maxWidth: "100%"`, and wrapping right-side action group.
   - Added `accessibilityLabel` on `desktop_detail_module_order_toggle`, `desktop_detail_sidebar_close`, and `desktop_detail_sidebar_expand_btn`, with `accessibilityState` wrappers (`expanded` / `selected`) to avoid unverified `Button` prop assumptions.
   - Prevented badge overlap on `desktop_detail_responsive_badge_row`: added `columnGap: 8`, `overflow-hidden`, `flex: 1, minWidth: 0, numberOfLines={1}` on the responsive layout text, and `flexShrink: 0` on `desktop_detail_tab_style_cycle`.
   - Upgraded dynamic light/dark semantic contrast across panel borders, header divider, tab strip divider, badge row (`surfaceContainerLowest` dark / `surfaceContainer` light), tab-style pill (`onSurface` + `outline` border), module editor bottom divider, and collapsed edge pill.
2. **PtiloDetailSidebarModes.tsx**
   - `PtiloSidebarResizeHandle`: added side-aware `accessibilityLabel`, `accessibilityState={{ expanded: true, busy: dragging() }}`, and increased resting grip pill contrast (`onSurfaceVariant` alpha `0.35` → `0.55`).
   - `PtiloSidebarModeSwitcher`: added `accessibilityState={{ selected: active }}`, `flexShrink: 0`, and stronger pill border/glyph contrast (`outlineVariant` alpha `0.28` → `0.36`, active `primary` alpha `0.35` → `0.48`, inactive glyph `onSurface`).

## Guardrails
- Preserved all existing props and exports unchanged.
- No new imports added.
- Did not touch `App.tsx`, `vendor/`, `theme.json`, `venire-ui/src/index.ts`, `ledger/`, `NSH-88` Telegram code, or `done_queue.jsonl`.
- No compile/test/build/commit run (deferred to host AGY).
