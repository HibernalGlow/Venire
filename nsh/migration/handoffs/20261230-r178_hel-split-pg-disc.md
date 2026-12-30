# V29-R178-HEL-SPLIT-PG-DISC

- Date: 2026-12-30
- Scope: Split `nsh/workbench/pages/PtiloDiscoverPage.tsx` (712 lines -> ~395 lines)
- Helper module: `nsh/workbench/pages/ptilo_discover_page_helpers.tsx` (~345 lines)

## Changes
- Extracted 5 cohesive sub-view components into `ptilo_discover_page_helpers.tsx`:
  - `DiscoverHeaderBar` (compact & desktop top bar + `DiscoverActionCluster`)
  - `DiscoverEditBanner`
  - `DiscoverErrorBanner`
  - `DiscoverBentoSkeleton`
  - `DiscoverEmptyState`
- Kept `PtiloDiscoverPageInner`, `PtiloDiscoverPage`, Bento body layout, and `allFeedsEmpty` helper in `PtiloDiscoverPage.tsx`.
- Preserved 100% of existing exports verbatim (`DISCOVER_REFRESH_THROTTLE_MS`, `DISCOVER_RETRY_COOLDOWN_MS`, `PTILO_DISCOVER_CHANNELS`, `PTILO_DISCOVER_RANKING_PERIODS`, `PTILO_SHAFT_RANK_CHANNELS`, `PtiloDiscoverPage`, and all exported types).
- Followed NSH TSX type rules: no arrow functions in `style`/`accessibilityLabel`/`accessibilityState`, no `numberOfLines`/`accessibilityRole`, no undefined theme tokens.

## Guardrails
- No changes to `vendor/`, `theme.json`, `venire-ui/src/index.ts`, `ledger/`, `App.tsx`, or `NSH-88` Telegram code.
- Did not touch `done_queue.jsonl`.
- No build/test/commit executed (deferred to host AGY).
