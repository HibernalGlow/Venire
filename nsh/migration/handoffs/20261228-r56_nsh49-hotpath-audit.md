# R56 / NSH-49 Hot-Path Audit & `venire_timeline_core` Interface Contract

- **Task ID**: `NSH-49` (`backlog/tasks/nsh-49 - 时间线-搜索与筛选统一走-Rust-Core-venire_timeline_core-与分页游标.md`)
- **Card Metadata**: status=`To Do`, priority=`medium`, dependencies=`["NSH-44"]`, labels=`rust-first, timeline, search, flutter-compat, p2`
- **From**: `worker` (`V28-R56-NSH49-LIST-HOTPATH-AUDIT`)
- **To**: `coordinator`
- **Date**: `2026-12-28`
- **Builds On**: `nsh/migration/handoffs/20261228-r49_nsh49-timeline-search-rust-plan.md`
- **Status**: `AUDIT_COMPLETE / NOT_VERIFIED` (read-only audit + contract specification complete; `cargo test` blocked in sandbox by `/Users/glow/.cargo/bin: Operation not permitted`, and Phase 1–3 implementation + 4-panel UI parity pending)

---

## 1. Boundary & Constraint Check

| Constraint | Status |
|---|---|
| `AGENTS.md` (`App.tsx` <= 600 lines; UI in `nsh/packages/venire-ui/` reusing `nsh-m3 0.3.3` + `nsh-base`) | Confirmed (zero edits to `App.tsx`, `theme.json`, `index.ts`, `ledger/`, or UI components) |
| Unified Crux / `nshm` / `nsh-i18n` | Confirmed (contract designed for `serde(rename_all = "camelCase")` JSON across `venire_timeline_core` ↔ `venire_state_core` ↔ NSH) |
| Legacy Flutter compatibility (`flutter/packages/venire_search`) | Confirmed (`flutter/` untouched; proposed Rust APIs are purely additive) |
| Read-only `vendor/` | Confirmed |
| No `git commit` | Confirmed |
| No private data read from `/Users/glow/.local/zeron-cli` or `/Users/glow/.zeron` | Confirmed (`zeron status` only) |

---

## 2. Full-List Hot-Path Audit

### 2.1 `nsh/workbench/pages/PtiloLibraryPage.tsx` (988 lines)

| Priority | Symbol / Location | Current TSX Operation | Time Complexity / Amplification | Issue |
|---|---|---|---|---|
| **P0** | `filteredBookmarks()` (`:325-343`) | `sourceBookmarks().filter(...)` (tag + lowercase substring on `title`, `artistName`, `illustId`, `tags`) + `[...list].reverse()` / `.sort()` (`bookmarkCount` or `title.localeCompare`) | $O(N \cdot T + N \log N)$ per reactive read | Full copy + sort on every signal read; unmemoized |
| **P0** | `keepWorks()` (`:344-359`) | `new Set(localKeptIds())` + `.filter(...)` + substring search + `[...list].reverse()` / `.sort()` (`bookmarkCount`) | $O(N \cdot T + N \log N)$ per read | Same full-list copy + sort hot path as bookmarks |
| **P1** | `allTags()` (`:314-324`) | Loops `sourceBookmarks()` × `art.tags`, builds `Map<string, number>`, sorts all entries `b[1] - a[1]`, slices top 12 | $O(N \cdot T + U \log U)$ per read | Re-aggregates full tag histogram on every render |
| **P1** | `sourceBookmarks()` (`:306-313`) | `new Set(localRemovedBookmarkIds())` + `base.filter((a) => !removed.has(a.id))` | $O(N)$ per caller (`allTags`, `filteredBookmarks`, JSX `:736`) | Rebuilt multiple times per render pass |
| **P1** | `filteredHistory()` (`:369-382`) + `matchesHistoryTime()` (`ptilo_library_page_fixtures.tsx:162-172`) | Full `.filter()` + ad-hoc `new Date()` local midnight boundary math (`startToday`, `startYesterday`, `startWeek`) | $O(H \cdot T)$ + per-item date check | Duplicates `venire_timeline_core::CivilDate` timezone-aware day boundaries |
| **P1** | `renderMasonryGrid()` (`:851-870`) | `items.indexOf(art)` inside nested `columns.map` × `colItems.map` + `localRemovedBookmarkIds().includes(art.id)` per card | **$O(N^2)$** index lookup + **$O(N \cdot R)$** membership scan | Quadratic render blow-up on large libraries; replace with pre-indexed `{ item, globalIndex }` + hoisted `Set` |
| **P2** | `filteredFolders()` (`:360-368`) | Full `.filter()` on `groupKey` + substring (`name`, `description`) | $O(F)$ | Usually small $F$, optional sink for uniform search contract |
| **P2** | `filteredSiteTags()` (`:383-390`) | Full `.filter()` on `sourceId`, `mode`, substring | $O(S)$ | Usually small $S$, low priority |

Also note in `PtiloLibraryPage.tsx`:
- `toggleSelectAll()` (`:416-421`) calls `filteredBookmarks().map((a) => a.id)` and `new Set(selectedIds())` — once `filteredBookmarks` is backed by paged Rust output, select-all operates on the current loaded slice or passes `query_hash` to Rust for batch operations.

### 2.2 `nsh/workbench/pages/PtiloFollowingPage.tsx` (1796 lines)

| Priority | Symbol / Location | Current TSX Operation | Time Complexity / Amplification | Issue |
|---|---|---|---|---|
| **P0** | `groupArtworksByTimeBucket()` (`:276-304`) & `timeBuckets()` (`:675`) | `Date.parse(anchor)` + per-item `Date.parse((art.createDate \|\| "").slice(0, 10))` + `Math.floor((nowMs - parsed) / 86_400_000)` into `today` / `yesterday` / `thisWeek` / `earlier` | $O(N)$ date parsing + array allocation per read | Duplicates `TimelineBucketer::build` (`TimelineGranularity::SmartRelative`); ignores timezone offset |
| **P0** | `filteredItems()` (`:654-667`) | `lensItems().filter(...)` (`selectedArtistId`, `hideBookmarked`, `hideAi`) + `[...list].sort()` (`bookmarkCount` or `(b.createDate \|\| "").localeCompare(a.createDate \|\| "")`) | $O(N \log N)$ per reactive read | Full copy + sort on every signal change; `localeCompare` on ISO date strings is unnecessary |
| **P1** | `extractFollowingActiveArtists()` (`:244-272`) & `activeArtists()` (`:652-653`) | Full scan building 3 `Map`s (`counts`, `names`, `fallbackAvatars`) + `out.sort((a, b) => b.count - a.count)` | $O(N + A \log A)$ per read | Should be returned as pre-aggregated facet list from Rust |
| **P1** | `groupedByArtistEntries()` (`:676-685`) | Full scan of `filteredItems()` into `Map<string, ...>` + `Array.from(map.values())` | $O(N)$ per read | Duplicates `TimelineSubGroup::Artist` in `TimelineBucketer` |
| **P1** | `illustItems()` / `novelItems()` / `lensItems()` (`:644-651`) | `allItems().filter(isNovelArtwork)` evaluated separately for tab badges (`:774`, `:789`) and `lensItems()` | $O(N)$ × 3+ calls per render | Replace with Rust `facets.illustCount` / `facets.novelCount` |
| **P2** | `bookmarkedSet()` (`:584`) | `new Set(props.bookmarkedIds ? props.bookmarkedIds() : [])` | $O(B)$ per read | Rebuilt per `filteredItems()` invocation; pass as server/Rust filter or memoized set |

---

## 3. Existing `core/venire_timeline_core` Inventory

Pure Rust crate (edition 2024, deps: `serde` + `serde_json` only, zero UI/FFI deps). Currently **0** references in `core/venire_state_core` or other crates.

- `src/calendar.rs`: `CivilDate` (`from_epoch_ms`, `iso_week`, `quarter`), `parse_iso8601_to_epoch_ms`.
- `src/config.rs`: `TimelineAxis`, `TimelineOrder`, `TimelineGranularity`, `TimelineSubGroup`, `TimelineIntraSort`, `TimelineSubGroupLayout`, `TimelinePreset`, `TimelineScopeCapabilities::for_destination(dest)`, `TimelineConfig::normalize_for(&caps)`, `TimelineScopeConfigs`.
- `src/bucketer.rs`: `TimelineItemInput`, `TimelineBucketKind`, `TimelineSubGroupBucket`, `TimelineSection`, `TimelineBucketer::build(...)`, `TimelineBucketer::append_page(...)`, `UNDATED_BUCKET_KEY`.

---

## 4. Target Sinking Interface Contract (`venire_timeline_core`)

Keep existing exports untouched for compatibility. Add a new module `core/venire_timeline_core/src/query.rs` (pure Rust, `serde` + `serde_json` only, `#[serde(rename_all = "camelCase")]`).

### 4.1 Input Contract

```rust
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub enum TimelineSortSpec {
    #[default]
    PreserveOrder,
    TimeDesc,
    TimeAsc,
    PopularityDesc,
    TitleAsc,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub enum HistoryTimeWindow {
    #[default]
    All,
    Today,
    Yesterday,
    Week,
    Earlier,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct TimelineListFilter {
    #[serde(default)]
    pub query: String,                 // matched against title, artist, id, tags (case-folded in Rust)
    #[serde(default)]
    pub selected_tag: Option<String>,
    #[serde(default)]
    pub artist_key: Option<String>,
    #[serde(default)]
    pub media_kind: Option<String>,    // "illust" | "novel" | None
    #[serde(default)]
    pub restrict: Option<String>,      // "all" | "public" | "private"
    #[serde(default)]
    pub hide_ai: bool,
    #[serde(default)]
    pub hide_bookmarked: bool,
    #[serde(default)]
    pub history_window: Option<HistoryTimeWindow>,
    #[serde(default)]
    pub excluded_ids: Vec<String>,     // localRemovedBookmarkIds (deduplicated to HashSet in Rust)
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TimelineCursor {
    pub version: u8,                   // schema version = 1
    pub offset: usize,
    #[serde(default)]
    pub last_bucket_key: Option<String>,
    #[serde(default)]
    pub last_anchor_ms: Option<i64>,
    pub query_hash: u64,               // invalidates stale cursors when filter/sort/config changes
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TimelineQueryRequest {
    pub destination: String,           // "library" | "bookmarks" | "following" | "history" | "keep"
    pub config: TimelineConfig,        // normalized via TimelineScopeCapabilities::for_destination
    pub filter: TimelineListFilter,
    pub sort: TimelineSortSpec,
    #[serde(default)]
    pub cursor: Option<String>,        // opaque JSON/base64-encoded TimelineCursor
    pub limit: usize,                  // default 24; 0 returns facets + empty slice
    pub top_tags_limit: usize,         // default 12 (replaces allTags().slice(0, 12))
    pub now_ms: i64,
    pub tz_offset_seconds: i32,
}
```

### 4.2 Output Contract

```rust
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FacetCount {
    pub key: String,
    pub count: usize,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ArtistFacet {
    pub id: String,
    pub name: String,
    #[serde(default)]
    pub avatar_url: Option<String>,
    pub count: usize,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct TimelineFacetSummary {
    pub total_count: usize,
    pub illust_count: usize,
    pub novel_count: usize,
    #[serde(default)]
    pub top_tags: Vec<FacetCount>,
    #[serde(default)]
    pub active_artists: Vec<ArtistFacet>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TimelineQueryResponse {
    pub items_ids: Vec<String>,        // current page slice only
    pub sections: Vec<TimelineSection>,
    pub facets: TimelineFacetSummary,
    #[serde(default)]
    pub next_cursor: Option<String>,   // computed before client-side shrink
    pub has_more: bool,
    pub total_matched: usize,
}
```

### 4.3 Hot-Path → Rust Mapping

| TSX Hot Path | Replaced By |
|---|---|
| `PtiloLibraryPage.sourceBookmarks` | `TimelineListFilter.excluded_ids` + `restrict` |
| `PtiloLibraryPage.allTags` | `TimelineFacetSummary.top_tags` (`top_tags_limit = 12`) |
| `PtiloLibraryPage.filteredBookmarks` / `keepWorks` | `TimelineQueryRequest` + `TimelineQueryResponse.{items_ids, sections}` |
| `PtiloLibraryPage.filteredHistory` + `matchesHistoryTime` | `TimelineListFilter.history_window` + `CivilDate::from_epoch_ms(now_ms, tz_offset_seconds)` |
| `PtiloLibraryPage.renderMasonryGrid` (`indexOf` / `.includes`) | TSX-only fix: carry `globalIndex` in column chunks + hoist `removedSet` |
| `PtiloFollowingPage.illustItems` / `novelItems` / `lensItems` | `TimelineListFilter.media_kind` + `facets.{illust_count, novel_count}` |
| `PtiloFollowingPage.extractFollowingActiveArtists` | `TimelineFacetSummary.active_artists` (sorted desc by count, tie-broken deterministically by `id`) |
| `PtiloFollowingPage.filteredItems` | `TimelineListFilter.{artist_key, hide_ai, hide_bookmarked}` + `TimelineSortSpec` |
| `PtiloFollowingPage.groupArtworksByTimeBucket` | `TimelineBucketer::build` (`TimelineGranularity::SmartRelative`) |
| `PtiloFollowingPage.groupedByArtistEntries` | `TimelineConfig.sub_group = TimelineSubGroup::Artist` |

### 4.4 `venire_state_core` Integration (NSH-44 dependency)

Per `20261228-r49_nsh49-timeline-search-rust-plan.md` Phase A:
- Add `venire_timeline_core = { path = "../venire_timeline_core" }` to `core/venire_state_core/Cargo.toml`.
- Add `TimelineEvent::{ UpdateTimelineConfig, ApplyTimelinePreset, HydrateTimelineConfigs }` and `HostOperation::PersistTimelineConfig { destination, config_json }`.
- Keep `VenireViewModel` lightweight (config + cursor/facets metadata only — no full artwork arrays).

---

## 5. Executable Verification & Status

| Check | Command | Exit | Result |
|---|---|---|---|
| Zeron CLI status | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 47117)`, `Mode: synced`, `IPC: not listening on 127.0.0.1:27654` |
| Static hot-path scan | `python3` regex scan on `PtiloLibraryPage.tsx` (988 lines) & `PtiloFollowingPage.tsx` (1796 lines) | `0` | All P0/P1/P2 hot paths mapped with line numbers above |
| Core ref check | `grep -rn "venire_timeline_core\|TimelineConfig\|UpdateTimelineConfig" core/` | `0` | Confirmed `ZERO REFS IN core/` outside `core/venire_timeline_core` |
| Rust unit tests | `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path core/venire_timeline_core/Cargo.toml` | `127` | **Blocked in sandbox**: `cargo: command not found`; `ls: /Users/glow/.cargo/bin: Operation not permitted` |
| 4-panel parity capture | N/A (read-only audit; zero UI changes) | — | Deferred to Phase 3 TSX refactor (run `nsh/migration/tools/compare_parity.py` with Flutter & NSH same-size/same-theme/same-state captures) |

---

## 6. Recommended Next Steps

1. **Phase 1 (Rust Core)**: Add `core/venire_timeline_core/src/query.rs` implementing `TimelineQueryRequest` / `TimelineQueryResponse` / `TimelineCursor` / `TimelineFacetSummary`, plus unit tests covering filter semantics, `HistoryTimeWindow` timezone boundaries, cursor hash invalidation, and deterministic `active_artists` / `top_tags` ordering. Run `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path core/venire_timeline_core/Cargo.toml`.
2. **Phase 2 (State Bridge)**: Wire `venire_timeline_core` into `core/venire_state_core` once `NSH-44` unblocks.
3. **Phase 3 (TSX Hot-Path Removal)**: Replace the P0/P1 hot paths in `PtiloLibraryPage.tsx` and `PtiloFollowingPage.tsx` with Rust query calls, fix `renderMasonryGrid()` $O(N^2)$ `items.indexOf(art)`, and capture 4-panel parity (`Match(<=12) >= 95%`) before marking `NSH-49` `VERIFIED`.
