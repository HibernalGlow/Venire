# V29-R166-HEL-UI-DETAIL-TAGGRP

- Date: 2026-12-30
- File: `nsh/packages/venire-ui/src/components/detail/PtiloDetailTagGroups.tsx`
- Status: Ready for host AGY compile/test/commit (zero compile/test run here)

## Summary of Changes

1. **Tag chips (`renderChip`)**
   - Tuned dynamic light/dark semantic colors using verified `VenireResolvedColors` roles only (`expressive_theme.tsx`):
     - `favorite`: `tertiaryContainer` / `onTertiaryContainer`, border `onTertiaryContainer` (selected) or `tertiary` (resting).
     - `blocked`: calmer resting `surfaceContainerHighest` / `error` with `error` border; escalates to solid `error` / `onError` when selected.
     - `normal`: `primaryContainer` / `onPrimaryContainer` with `primary` border when selected; `surfaceContainerHigh` / `onSurfaceVariant` with `outlineVariant` border when resting.
   - Added `accessibilityLabel` (tag display label + category label + selected state when active) and `accessibilityState={{ selected: isSelected() }}`.

2. **Header toggles**
   - Wrapped `detail-tags-lang-toggle` with `accessibilityState={{ selected: displayMode() === "translated" }}`.
   - Wrapped `detail-tags-group-toggle` with `accessibilityState={{ selected: grouped() }}`.
   - Wrapped `detail-tags-collapse-toggle` with `accessibilityState={{ expanded: !localCardCollapsed() }}`.

3. **Group section cards & collapse headers**
   - Styled each grouped section as a subtle inner card using `c().surfaceContainer` + `1px` `c().outlineVariant` (`borderRadius: 14`, `paddingHorizontal: 10`, `paddingVertical: 8`).
   - Added pill styling (`surfaceContainerHigh`, `onSurfaceVariant`) for each group item count badge.
   - Aligned chevron to trailing edge (`justifyContent: "space-between"`).
   - Added `accessibilityLabel` (group name, count, expand/collapse label) and `accessibilityState={{ expanded: !isCollapsed() }}` on `detail-tag-group-header-${sec.category}`.

## Guardrails

- Props, exports, `testID`s, and imports unchanged.
- Did not touch `App.tsx`, `vendor/`, `theme.json`, `venire-ui/src/index.ts`, `ledger/`, `NSH-88`, or `done_queue.jsonl`.
- Verified all color roles against `VenireResolvedColors` in `expressive_theme.tsx` (avoided unverified `errorContainer`/`onErrorContainer`).
