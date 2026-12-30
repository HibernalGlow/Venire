# V29-R175-HEL-SPLIT-PTILO-BACKEND

- **Date**: 2026-12-30
- **Task**: Split `nsh/workbench/src/ptiloBackend.ts` into two cohesive modules to stay well under the 1000-line ceiling while preserving all exports and signatures.
- **Changes**:
  - Created `nsh/workbench/src/ptiloBackendCodec.ts` (~430 lines): domain/wire types (`LivePtiloArtwork`, `LiveTrendingTag`, `FeedTabKey`, `Workspace*`, `RecommendationHistoryFeed*`, `FetchFeedOptions`, `RpcDispatcher`, `Raw*`, `ArtworkDetailReply`), envelope decoder & error normalizer (`decodeReply`), URL/setting helpers (`toFileUrl`, `encodeSettingValue`, `isCloudRecommendationPlaceholder`, `stripHtmlCaption`, `detailCount`, `argbToHex`), and pure mappers/normalizers (`mapIllustSummary`, `mapBooruPost`, `buildBaseDetailData`, `mapArtworkDetail`, `normalizeWorkspaceRecord`, `normalizeWorkspaceRegistryPayload`).
  - Updated `nsh/workbench/src/ptiloBackend.ts` (~480 lines): kept RPC orchestration, facade calls, and `imageUrlCache`/`imageInflight` maps; imported helpers from `./ptiloBackendCodec` (passing `imageUrlCache` explicitly into `mapIllustSummary` and `mapBooruPost`); preserved `export * from "./ptiloBackendAuth"` and re-exported every moved symbol (`export { ... }` + `export type { ... }`) for zero caller breakage.
- **Export parity**:
  - Value re-exports: `buildBaseDetailData`, `decodeReply`, `encodeSettingValue`, `mapArtworkDetail`, `normalizeWorkspaceRecord`, `toFileUrl`.
  - Type re-exports: `ArtworkDetailReply`, `FeedTabKey`, `FetchFeedOptions`, `LivePtiloArtwork`, `LiveTrendingTag`, `RecommendationHistoryFeedOptions`, `RecommendationHistoryFeedResult`, `RpcDispatcher`, `WorkspaceDefRecord`, `WorkspaceProviderBinding`, `WorkspaceRegistryPayload`, `WorkspaceSessionSnapshot`.
- **Verification**: Static split only per tool rules (no `run_command`/`grep_search`/`list_dir`, no build/tests/commit, no edits to `vendor/`, `theme.json`, `venire-ui/src/index.ts`, `ledger/`, `NSH-88`, or `done_queue.jsonl`). Typecheck/build/commit deferred to host AGY.
