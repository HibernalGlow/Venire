# V29-R181-HEL-PORT-SDET-SHELL Handoff

- Source: `flutter/packages/venire_side_detail/lib/src/shell/venire_side_detail_shell.dart`
- Target: `nsh/packages/venire-ui/src/components/detail/side_detail_shell_parity.tsx`
- Date: 2026-12-30
- Scope: 1:1 Flutter→NSH port of all 8 SideDetail Shell symbols; no shared hotspot files (`theme.json`, `venire-ui/src/index.ts`, `ledger/`, `vendor/`, `done_queue.jsonl`) touched.

## Replicated Symbols (8/8)

1. `VenireSideDetailTab` — immutable tab model class (`id`, `label`, `icon`, `leading`, `tooltip`, `closable`, `itemKey`).
2. `VenireSideDetailTabStyle` — enum (`standard`, `compact`, `coverOnly`, `labelOnly`).
3. `VenireSideDetailTabStyleScope` — NSH context provider + `maybeStyleOf()` helper.
4. `VenireSideDetailTabCover` — rounded mini cover with `primaryContainer`/`surfaceContainerHighest` fallback, `selected` `primary` border, `defaultSize` (`26x32`), `defaultRadius` (`5`), compact scope auto-sizing (`20x24`, radius `4`).
5. `VenireSideDetailTabMenuAction` — menu action class (`id`, `label`, `onInvoke`, `icon`, `enabled`, `danger`, `dividerBefore`).
6. `VenireSideDetailTabStrip` — scrollable pill tab strip with real selection, close button, hover reorder triggers (`onReorderTabs`), anchored context menu (`tabMenuActionsOf`), `leading`/`trailing`, and bottom `outlineVariant` hairline.
7. `VenireSideDetailShell` — unified detail shell matching `_hasEmbeddedTabBar` (`tabs.length > 1 || (showTabsWhenSingle && tabs.length > 0)`), rendering strip + flex body + optional footer.
8. `VenireHoverDetailTabs` — hover/click expandable detail tabs trigger with count badge and Chinese `accessibilityLabel`.

## Notes

- Zero `run_command`/`grep_search`/`list_dir` calls used.
- No arrow functions on `style`/`accessibilityLabel`/`accessibilityState`; no `numberOfLines`/`accessibilityRole`; no `errorContainer`/`outline` tokens.
- All `role="button"` elements include accurate Chinese `accessibilityLabel`.
- Verification (typecheck/build/commit) deferred to host AGY.
