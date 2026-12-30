# Handoff: R166 HEL UI Detail Media

- Task: `V29-R166-HEL-UI-DETAIL-MEDIA`
- Date: `2026-12-30`
- Scope: `nsh/packages/venire-ui/src/components/detail/PtiloDetailMedia.tsx`
- Contract: Preserved all exports (`detailPageLimit`, `DetailMediaProps`, `VenireDetailThumbnailStrip`, `PtiloDetailMedia`), props, and imports unchanged.

## Changes
- Dynamic light/dark semantic colors (grounded in `detail_tokens.ts` `VenireDetailScheme`):
  - Thumbnail strip, indicator pill, media tiles, and floating tab bar now tune border/surface alphas using `p.scheme().isDark` + `detailHexAlpha`.
  - Failed thumbnails, failed media tiles, and retry controls use `error` / `errorContainer` / `onErrorContainer` instead of neutral `surfaceContainerHigh` / `onSurface`.
  - Top tab bar adds subtle `outlineVariant` border, bold active tab label, and `onSurfaceVariant` for unselected tabs.
- Accessibility (`accessibilityLabel` / `accessibilityState`):
  - Thumbnail items announce page number, current page, and loading/failed status.
  - Strip indicator announces current page, total count, and grid overview action.
  - Media tiles announce loading/failed/active state plus click action, and expose `accessibilityState={{ selected: isActive() }}`.
  - Retry button exposes `accessibilityState={{ disabled: false }}`.
  - Carousel pager announces total count and current page; floating tabs announce current vs. switch-to action.
- Chinese loading/error placeholder copy:
  - Loading placeholder: `第 N 页 · 图片加载中…` inside a themed pill.
  - Failed without retry: `第 N 页加载失败` inside an `errorContainer` pill.
  - Failed with retry: `第 N 页加载失败，点击重试`.

## Guardrails & Verification
- Did not touch `App.tsx`, `vendor/`, `theme.json`, `venire-ui/src/index.ts`, `ledger/`, `NSH-88`, or `done_queue.jsonl`.
- No unverified imports added; only `view_file` / `write_to_file` used (no `run_command` / `grep_search` / `list_dir`).
- Compile, tests, build, and git commit deferred to host AGY.
