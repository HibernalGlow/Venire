# R49 / NSH-49 Audit & Refactor Plan: `venire_timeline_core` + Search/Discover/Favorites Rust-First Sinking

- **Task ID**: `NSH-49` (`backlog/tasks/nsh-49 - 时间线-搜索与筛选统一走-Rust-Core-venire_timeline_core-与分页游标.md`)
- **Card Metadata**: status=`To Do`, priority=`medium`, dependencies=`["NSH-44"]`, labels=`rust-first, timeline, search, flutter-compat, p2`
- **From**: `worker` (`V28-NEW-NSH49-TIMELINE-CORE-R49`)
- **To**: `coordinator`
- **Date**: `2026-12-28`
- **Status**: `AUDIT_COMPLETE / NOT_VERIFIED` (audit + executable tests + isolated 4-panel parity evidence collected; Rust sinking implementation & >=95% UI parity pending)

---

## 1. Boundary & Constraint Check

| Constraint | Status |
|---|---|
| UI components unified in `nsh/packages/venire-ui/` (TSX, `nsh-m3 0.3.3` + `nsh-base`) | Confirmed (read-only audit; no parallel generic M3 components added) |
| Legacy Flutter compatibility (`flutter/packages/venire_search`) | Confirmed (`flutter/` untouched; `venire_search.dart` exports only `Scaffold`, `ScaffoldState`, `AppBarSearchState`, `ScaffoldKeyword`, `VenireSearchHost`) |
| Read-only `vendor/` and `flutter/` | Confirmed |
| Untouched hotspots (`App.tsx`, `theme.json`, `venire-ui/src/index.ts`, `ledger/`) | Confirmed |
| No `git commit` | Confirmed |
| External SSD Rust target (`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target`) | Confirmed |
| No private data read from `/Users/glow/.local/zeron-cli` or `/Users/glow/.zeron` | Confirmed (official CLI `zeron status` only) |

---

## 2. Current State Audit

### 2.1 `core/venire_timeline_core` (Pure Rust, zero UI/FFI deps)
`core/venire_timeline_core/Cargo.toml` defines a standalone crate (`serde` + `serde_json` only, edition 2024).
- `src/calendar.rs`: `CivilDate` (Howard Hinnant Gregorian calendar, `from_epoch_ms`, `iso_week`, `quarter`) + `parse_iso8601_to_epoch_ms`.
- `src/config.rs`:
  - `TimelineAxis` (`PublishedAt | BookmarkedAt | IngestedAt`)
  - `TimelineOrder` (`Descending | Ascending`)
  - `TimelineGranularity` (`SmartRelative | Day | Week | Month | Quarter | Year | Burst`)
  - `TimelineSubGroup` (`None | Artist | Source | MediaKind | Series`)
  - `TimelineIntraSort` (`PreserveOrder | TimeDesc | TimeAsc | PopularityDesc`)
  - `TimelineSubGroupLayout` (`InheritFeed | HorizontalSwimlane`)
  - `TimelinePreset` (`Off | DailyFollow | ArtistChronicle | MonthlyHighlights`)
  - `TimelineScopeCapabilities::for_destination(destination)` (`following`, `artist`, `bookmarks`/`library`/`watchLater`, `search`, `ranking`)
  - `TimelineConfig::normalize_for(&capabilities)` (clamps unsupported axes, sub-groups, `collapse_after`, `burst_gap_hours` in `1..=720`)
  - `TimelineScopeConfigs` (`BTreeMap<String, TimelineConfig>`, JSON encode/decode)
- `src/bucketer.rs`:
  - `TimelineBucketer::build(items, config, now_ms, tz_offset_seconds) -> Vec<TimelineSection>`
  - `TimelineBucketer::append_page(existing_sections, existing_items, new_items, config, now_ms, tz_offset_seconds) -> Vec<TimelineSection>` (monotonic fast-path tail merge when `intra_sort == PreserveOrder` and `granularity != Burst`; full rebuild fallback on out-of-order page)
- **Key Gap**: Repo-wide grep across `core/` confirms **0** references to `venire_timeline_core` or `UpdateTimelineConfig` in `core/venire_state_core` or any other core crate yet.

### 2.2 `core/venire_state_core` (Dependency `NSH-44`)
`core/venire_state_core/src/app.rs` currently handles 5 domains in `VenireEvent`:
- `AccountSync(AccountSyncEvent)`
- `LibraryGuard(LibraryGuardEvent)`
- `Download(DownloadEvent)`
- `NovelProgress(NovelProgressEvent)`
- `ArtistWorkspace(ArtistWorkspaceEvent)`
- Plus `RequestOpaqueSurface`, `NotifyShellToast`, `HostAck`, `OpaqueSurfaceResolved`, `ShellBridgeAck`.
- **Missing**: No `Timeline` domain / `UpdateTimelineConfig` event / `TimelineScopeConfigs` state / `PersistTimelineConfig` `HostOperation` yet.

### 2.3 NSH Search / Discover / Favorites / Following Hot Paths (TSX/TS)

| File & Lines | Current Hot Path (TSX/TS) | Risk on Large Lists |
|---|---|---|
| `nsh/workbench/pages/PtiloLibraryPage.tsx:297-303` | `sourceBookmarks()` filters all bookmarks against `localRemovedBookmarkIds` `Set` on every read | O(N) scan per render/signal read |
| `nsh/workbench/pages/PtiloLibraryPage.tsx:305-315` | `allTags()` iterates all bookmarks + tags, builds `Map`, sorts `.sort((a, b) => b[1] - a[1]).slice(0, 12)` | O(N×T + U log U) on every render |
| `nsh/workbench/pages/PtiloLibraryPage.tsx:317-335` | `filteredBookmarks()` runs full-list `.filter()` (tag + substring across title/artist/id/tags) + `[...list].reverse()` / `.sort()` (`bookmarks`, `title`) | **P0 hot path**: full copy + sort in TSX |
| `nsh/workbench/pages/PtiloLibraryPage.tsx:337-352` | `keepWorks()` filters + reverses/sorts full Keep list | **P0 hot path** |
| `nsh/workbench/pages/PtiloLibraryPage.tsx:354-361` | `filteredFolders()` full-list `.filter()` | P2 (smaller folder count) |
| `nsh/workbench/pages/PtiloLibraryPage.tsx:363-376` | `filteredHistory()` full-list `.filter()` + local `matchesHistoryTime()` (`ptilo_library_page_fixtures.tsx:136-145`) | **P1 hot path**: duplicates `venire_timeline_core` date-boundary bucketing |
| `nsh/workbench/pages/PtiloLibraryPage.tsx:378-385` | `filteredSiteTags()` full-list `.filter()` | P2 |
| `nsh/workbench/pages/PtiloFollowingPage.tsx:299-326` | `extractFollowingActiveArtists()` scans full list + `out.sort((a, b) => b.count - a.count)` | **P1 hot path** |
| `nsh/workbench/pages/PtiloFollowingPage.tsx:331-358` | `groupArtworksByTimeBucket()` parses ISO dates via `Date.parse()` and buckets into `today/yesterday/thisWeek/earlier` | **P0 hot path**: duplicates `venire_timeline_core` `SmartRelative` bucketing |
| `nsh/workbench/pages/PtiloFollowingPage.tsx:701-726` | `illustItems()` / `novelItems()` / `filteredItems()` filter + `[...list].sort()` (`popular` / `newest` `localeCompare`) | **P0 hot path**: full copy + sort on every reactive read |
| `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchHistoryAdapters.tsx:55-171` | `ptiloSortTagCategories()`, `ptiloGroupSearchItemsByCategory()`, `ptiloGroupSearchItemsByTimeline()` (local `Date` boundaries + `indexed.sort()`) | P1 (bounded at 12/24 history entries today, but duplicates timeline logic) |
| `nsh/workbench/search/searchBackend.ts:440-445, 490-495` | Post-RPC client-side `minBm` `.filter()` on `search.illustrations` & `booru.search`/`booru.popular`; offset/page synthesized from `rawItems.length >= limit` instead of opaque Rust cursor | **P1 hot path**: breaks cursor accuracy when filtered pages shrink below `limit` |
| `nsh/packages/venire-ui/src/components/discover/ptilo_shaft_rank_view.tsx:73` | `allTags.filter(...)` | P2 (tag list filter) |
| `nsh/workbench/pages/PtiloDiscoverPage.tsx` | **0** `.filter(` / `.sort(` hits in page shell | Clean (no full-list hot path in page shell) |
| `nsh/workbench/PtiloSearchBoardView.tsx` | **0** `.filter(` / `.sort(` hits in board shell | Clean (delegated to `searchBackend.ts` & adapters) |

---

## 3. Refactoring Checklist: Sinking `UpdateTimelineConfig` & Pagination Cursor to Rust

### Phase A — Wire `venire_timeline_core` into `core/venire_state_core` (depends on NSH-44)
1. **Add dependency**: In `core/venire_state_core/Cargo.toml`, add `venire_timeline_core = { path = "../venire_timeline_core" }`.
2. **Add domain module**: Create `core/venire_state_core/src/domain/timeline.rs`:
   - `TimelineState`: holds `configs: TimelineScopeConfigs`.
   - `TimelineEvent`:
     - `UpdateTimelineConfig { destination: String, config: TimelineConfig }`
     - `ApplyTimelinePreset { destination: String, preset: TimelinePreset }`
     - `HydrateTimelineConfigs { configs: TimelineScopeConfigs }`
   - Validation: reject empty `destination`; always normalize via `TimelineScopeCapabilities::for_destination(&destination)`.
   - `TimelineView`: lightweight projection exposing `configs: TimelineScopeConfigs` (no artwork arrays in `VenireViewModel`).
3. **Wire into `VenireApp`** (`core/venire_state_core/src/app.rs`):
   - Add `VenireEvent::Timeline(TimelineEvent)` (serializes with `domain: "timeline"`).
   - Emit `HostOperation::PersistTimelineConfig { destination, config_json }` (or persist full `TimelineScopeConfigs` JSON) on config mutation so Flutter & NSH share one persisted format.
   - Add `pub timeline: TimelineView` with `#[serde(default)]` to `VenireViewModel` for backward compatibility.

### Phase B — Unified Rust Query, Filter, Sort & Opaque Pagination Cursor Contract
4. **Extend RPC / FFI payload contract** (keeping existing `search.illustrations`, `booru.search`, `local_ranking.list`, `feed.following`, and library endpoints backward-compatible):
   - **Input (`SearchTimelineQuery`)**:
     - `destination`: `"search" | "following" | "bookmarks" | "library" | "watchLater" | "ranking" | "artist"`
     - `query`: raw query string (parsed server/Rust-side into tags, exact/partial, users tier, smart route)
     - `filters`: `{ mediaKind, minBookmarks, aiMode, r18Mode, restrict, artistId, selectedTag, hideBookmarked, timeFilter }`
     - `sort`: `"popular_desc" | "date_desc" | "date_asc" | "title_asc"`
     - `cursor`: `Option<String>` (opaque cursor encoding `{ offset / remote_token, last_bucket_key, last_anchor_ms, query_hash }`)
     - `limit`: `u32` (default `24`)
     - `now_ms: i64`, `tz_offset_seconds: i32`
   - **Output (`TimelinePageResponse<T>`)**:
     - `items`: only the current page slice (never full library dump)
     - `sections`: `Vec<TimelineSection>` produced by `TimelineBucketer::build` / `append_page`
     - `active_artists_top`: pre-aggregated top artist counts (eliminates `extractFollowingActiveArtists` sort in TSX)
     - `top_tags`: pre-aggregated tag facet counts (eliminates `allTags()` map+sort in TSX)
     - `next_cursor`: `Option<String>` (computed **before** client-side shrink, eliminating the `rawItems.length >= limit` bug in `searchBackend.ts:449,499`)
     - `has_more`: `bool`
     - `total_matched`: `Option<u64>`
     - `applied_config`: normalized `TimelineConfig`
5. **Move `minBookmarks` filter into Rust**: Remove `rawItems.filter(minBm)` and `rawPosts.filter(minBm)` in `nsh/workbench/search/searchBackend.ts:440-445, 490-495` once the Rust endpoint returns pre-filtered pages + exact `next_cursor`.

### Phase C — Thin NSH TSX Consumers (Zero Full-List Filter/Sort)
6. **`nsh/workbench/pages/PtiloLibraryPage.tsx`**:
   - Replace `sourceBookmarks()`, `allTags()`, `filteredBookmarks()`, `keepWorks()`, `filteredHistory()` client-side `.filter()`/`.sort()` with paginated Rust query results + `top_tags` facet response.
   - Replace `matchesHistoryTime()` (`ptilo_library_page_fixtures.tsx:136-145`) with `TimelineBucketer` bucket kinds (`Today`, `Yesterday`, `ThisWeek`, etc.).
7. **`nsh/workbench/pages/PtiloFollowingPage.tsx`**:
   - Replace `filteredItems()`, `groupArtworksByTimeBucket()`, and `extractFollowingActiveArtists()` full-list passes with Rust `sections` + `active_artists_top`.
   - Keep `filterSheetOpen`, `quickBarSheetOpen`, hover, scroll, and animation progress strictly in TSX signals.
8. **`nsh/packages/venire-ui/src/components/search_workspace/`**:
   - Keep `PtiloSearchTimelineView.gen.tsx`, `_TimelineBucketSection.gen.tsx`, and `ptilo_timeline_feed.tsx` as pure renderers over `sections`.
   - Route history timeline grouping (`PtiloSearchHistoryAdapters.tsx:121-171`) to the shared Rust bucketer when history exceeds small local bounds.
   - Continue reusing `nsh-m3 0.3.3` (`Card`, `Button`, `Chip`, `SearchBar`, `Divider`, `Badge`) with no parallel generic M3 components.

### Phase D — Flutter Compatibility Verification
9. `flutter/packages/venire_search/` remains untouched (`lib/venire_search.dart` is pure search-bar scaffold UI). Existing Flutter timeline callers keep calling the same `TimelineConfig` camelCase JSON schema (`TimelineConfig::encode_json` / `decode_json_or_default`) and `TimelineScopeConfigs`.

---

## 4. Verification Evidence (Commands, Exit Codes, Outputs)

### 4.1 Zeron CLI Status
- **Command**: `/Users/glow/.local/zeron-cli/zeron status`
- **Exit Code**: `0`
- **Result**:
  - `Data dir: /Users/glow/.zeron`
  - `Mode: synced`
  - `Engine: running (pid 47117)`
  - `IPC: not listening on 127.0.0.1:27654`

### 4.2 Rust Unit Tests (`venire_timeline_core`)
- **Command**: `PATH="/opt/homebrew/opt/rustup/bin:/Users/glow/.cargo/bin:/opt/homebrew/bin:$PATH" RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --offline --manifest-path core/venire_timeline_core/Cargo.toml`
- **Exit Code**: `0`
- **Result**: **6 passed; 0 failed; 0 ignored** (0.00s):
  - `tests::burst_clustering_and_popularity_sort ... ok`
  - `tests::iso8601_and_timezone_day_boundary ... ok`
  - `tests::smart_relative_and_undated_buckets ... ok`
  - `tests::presets_round_trip_and_scope_normalization ... ok`
  - `tests::scope_configs_persist_and_clamp_per_destination ... ok`
  - `tests::incremental_append_page_merges_tail_artist_subgroup_and_handles_out_of_order ... ok`

### 4.3 Dependency Crate Test (`venire_state_core`)
- **Command**: `... CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --offline --manifest-path core/venire_state_core/Cargo.toml`
- **Result**: **BLOCKED** by `Blocking waiting for file lock on build directory` (shared `/Volumes/BOX/rossi-target` lock held by concurrent task). Terminated cleanly to avoid hang.

### 4.4 Isolated 4-Panel Parity Composites (`compare_parity.py`)
- **Output directory (isolated)**: `nsh/migration/screenshots/r49_nsh49_timeline_audit/compare/`
- **Exit Code**: `0` (all 6 runs succeeded via `python3 nsh/migration/tools/compare_parity.py ...`)

| Surface | Flutter Raw Baseline | NSH Raw Capture | 4-Panel Composite | MAE | Match(<=12) |
|---|---|---|---|---:|---:|
| Discover Desktop | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-discover.png` | `nsh/migration/screenshots/group_page_discover/nsh/discover_desktop.png` | `nsh/migration/screenshots/r49_nsh49_timeline_audit/compare/discover_desktop_4panel.png` | `73.84` | `19.3%` |
| Discover Mobile | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-discover.png` | `nsh/migration/screenshots/group_page_discover/nsh/discover_mobile.png` | `nsh/migration/screenshots/r49_nsh49_timeline_audit/compare/discover_mobile_4panel.png` | `83.02` | `15.6%` |
| Library Desktop | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-library.png` | `nsh/migration/screenshots/group_page_library/nsh/library_desktop_r4.png` | `nsh/migration/screenshots/r49_nsh49_timeline_audit/compare/library_desktop_4panel.png` | `51.38` | `26.6%` |
| Library Mobile | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-library.png` | `nsh/migration/screenshots/group_page_library/nsh/library_mobile_r4.png` | `nsh/migration/screenshots/r49_nsh49_timeline_audit/compare/library_mobile_4panel.png` | `46.82` | `33.7%` |
| Following Desktop | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-following.png` | `nsh/migration/screenshots/group_page_following/nsh/following_desktop.png` | `nsh/migration/screenshots/r49_nsh49_timeline_audit/compare/following_desktop_4panel.png` | `63.53` | `19.7%` |
| Following Mobile | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-following.png` | `nsh/migration/screenshots/group_page_following/nsh/following_mobile.png` | `nsh/migration/screenshots/r49_nsh49_timeline_audit/compare/following_mobile_4panel.png` | `67.20` | `26.2%` |

---

## 5. Blockers & Remaining Steps

1. **Dependency `NSH-44` not yet completed**: `core/venire_state_core` has no NSH runtime bridge or `Timeline` domain yet.
2. **Build-directory lock**: `cargo test` for `venire_state_core` blocked on `/Volumes/BOX/rossi-target` lock held by a concurrent build. Re-run once unlocked (or with an isolated `CARGO_TARGET_DIR` on `/Volumes/BOX`).
3. **`nsh` CLI not on PATH**: `which nsh` returned non-zero in the non-interactive shell; `nsh/workbench/search/*.test.*` could not be executed in this turn.
4. **Visual parity gap (`15.6%–33.7%` vs `>=95%` gate)**: Existing NSH captures differ from live-app Flutter baselines (real artwork/covers, fixture drift, shell chrome). Live same-state re-capture required after Phase A–C implementation.
5. **Next steps**:
   - Complete Phase A (`UpdateTimelineConfig` in `venire_state_core`) after `NSH-44` lands.
   - Implement Phase B (`SearchTimelineQuery` + opaque `next_cursor` + `top_tags` / `active_artists_top` in Rust RPC).
   - Remove TSX P0 `.filter()`/`.sort()` hot paths in `PtiloLibraryPage.tsx`, `PtiloFollowingPage.tsx`, and `searchBackend.ts`.
   - Re-run `venire_timeline_core`, `venire_state_core`, NSH contract tests, and fresh desktop/mobile 4-panel parity composites before marking `VERIFIED`.
