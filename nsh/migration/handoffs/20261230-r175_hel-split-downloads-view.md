# R175 HEL Split `ptilo_downloads_view.tsx`

- Task: `V29-R175-HEL-SPLIT-DOWNLOADS-VIEW`
- Date: 2026-12-30
- Scope: Split `nsh/packages/venire-ui/src/components/downloads/ptilo_downloads_view.tsx` into two cohesive modules while preserving all exports and signatures.

## Changes
- Created `nsh/packages/venire-ui/src/components/downloads/ptilo_downloads_view_parts.tsx` (492 lines):
  - `DownloadSiteFilter` (moved here to avoid circular imports)
  - `taskStatusLabel`
  - `DownloadsSiteFilterBar`
  - `DownloadsStatusSubFilterBar`
  - `DownloadsTemplatePreviewCard`
  - `DownloadsTaskList`
  - `DownloadsHistoryList`
  - `Tree__PtiloDownloadsViewState__buildFeed_statusAction`
  - `Tree__PtiloDownloadsViewState__buildFeed`
- Slimmed `nsh/packages/venire-ui/src/components/downloads/ptilo_downloads_view.tsx` (~456 lines, well under 600-line target):
  - Retained `PtiloDownloadsViewProps`, `PtiloDownloadsView`, `Tree__PtiloDownloadsViewState__buildContent`, `Tree__PtiloDownloadsViewState_build`
  - Re-exported all moved symbols (`DownloadSiteFilter`, `taskStatusLabel`, `DownloadsSiteFilterBar`, `DownloadsStatusSubFilterBar`, `DownloadsTemplatePreviewCard`, `DownloadsTaskList`, `DownloadsHistoryList`, `Tree__PtiloDownloadsViewState__buildFeed`, `Tree__PtiloDownloadsViewState__buildFeed_statusAction`) from `./ptilo_downloads_view_parts`.

## Constraints & Verification
- Existing source read in full was 760 lines; no `run_command`/`grep_search`/`list_dir` invoked.
- Did not touch `vendor/`, `theme.json`, `venire-ui/src/index.ts`, `ledger/`, `NSH-88`, or `done_queue.jsonl`.
- No build/test/commit run (delegated to host AGY).
- Note: Existing `style`/`accessibilityLabel`/`accessibilityState` reactive accessors in moved JSX were preserved verbatim to avoid breaking NSH signal reactivity.
