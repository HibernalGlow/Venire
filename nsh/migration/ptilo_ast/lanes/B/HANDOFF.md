# Group B Handoff — Independent Novel, Manga Series & Artist Workspace

- **Status**: `PARTIAL` (awaiting Lead registration into `emit.dart` / `index.ts`, live Rust host wiring, and formal ADR-0006 4-panel `>= 95%` golden comparison).
- **Boundaries Respected**: Shared worktree only. Zero edits to `detail/index.ts`, `detail_tokens.ts`, `venire-ui/src/index.ts`, `*.gen.tsx`, `emit.dart`, `bulk_emit.py`, `rpc_catalog.py`, `check_targets.py`, `nsh/theme.json`, `nsh/workbench/*`, `vendor/*`, `flutter/*`, or other lanes. No `git commit` performed by this lane.
- **Note on Existing Lane B Commits**: During the plan-review check, `git log` showed commits `f1b8c291`, `e3f79f7c`, and `2269ddb0` already containing the early Lane B files in the repo history (made outside this agent's calls); this agent did not run `git commit` and preserved all work untouched.

---

## 1. Audited 12 Group B Filtered Candidates

### A. Migrated Independent Adapters (5 files, 257 AST nodes in `.gen.tsx`)

| Source Dart (`vendor/ptilo/flutter/lib/features/detail/`) | Generated `.gen.tsx` | New Independent Adapter (`nsh/packages/venire-ui/src/components/detail/`) | AST Nodes (`structural` / `unresolved` / `total`) |
| --- | --- | --- | --- |
| `ptilo_novel_external_open.dart` | `ptilo_novel_external_open.gen.tsx` | `PtiloNovelExternalOpenAdapter.tsx` | `19 / 25 / 44` |
| `ptilo_artist_novel_series_section.dart` | `ptilo_artist_novel_series_section.gen.tsx` | `PtiloArtistNovelSeriesSectionAdapter.tsx` | `16 / 34 / 50` |
| `ptilo_artist_manga_series_section.dart` | `ptilo_artist_manga_series_section.gen.tsx` | `PtiloArtistMangaSeriesSectionAdapter.tsx` | `6 / 22 / 28` |
| `ptilo_manga_series_workspace_host.dart` | `ptilo_manga_series_workspace_host.gen.tsx` | `PtiloMangaSeriesWorkspaceAdapter.tsx` | `32 / 69 / 101` |
| `ptilo_artist_workspace_profile.dart` | `ptilo_artist_workspace_profile.gen.tsx` | `PtiloArtistWorkspaceProfileAdapter.tsx` | `4 / 30 / 34` |
| **Subtotal (5 migrated)** | — | **+ `DetailLaneBPrimitives.tsx`** | **`77 / 180 / 257`** |

### B. Skipped / Excluded Targets (7 files, 375 AST nodes — Read-Only)

| Source Dart (`vendor/ptilo/flutter/lib/features/detail/`) | AST Nodes (`structural` / `unresolved` / `total`) | Exclusion / Skip Reason |
| --- | --- | --- |
| `ptilo_detail_live_host.dart` | `1 / 19 / 20` | **EXCLUDED (Image detail full call chain)**: `PtiloLiveDetailHost` directly mounts `PtiloIllustInspectorPane` (L646) and owns image detail layout/danmaku/comments/translation. |
| `ptilo_live_detail_tabs.dart` | `0 / 10 / 10` | **EXCLUDED (Image detail full call chain)**: `part of 'ptilo_detail_live_host.dart'`. |
| `ptilo_detail_live_settings_sheet.dart` | `26 / 71 / 97` | **EXCLUDED (Image detail full call chain)**: `showPtiloDetailLiveSettingsSheet` (`part 'ptilo_detail_toolbar_preview.dart'`) customizes image detail layout, spatial dock, danmaku, ugoira, and module order. |
| `ptilo_detail_novel_inspector.dart` | `29 / 77 / 106` | **SKIP (Shared detail dependencies)**: imports `PtiloDetailTagsBentoCard`, `PtiloDetailCommentsBentoCard`, `PtiloDetailQuickStripRow`, `PtiloDetailTranslateAction`, `PtiloDetailTranslationScope`, and `PtiloDetailMoreMenuSpec` from the image detail chain. |
| `ptilo_artist_workspace.dart` | `11 / 79 / 90` | **SKIP (Shared host & image detail entry)**: `part of 'ptilo_detail_and_workspace_views.dart'`; calls `openBubbleDetail` and hosts shared banner/mix/selection/dock. |
| `ptilo_artist_workspace_header.dart` | `1 / 27 / 28` | **SKIP (Cross-group dependencies)**: depends on `site-shell` top bar/tabs, `search_workspace` filter sheet, `quick_review` (`openBubbleDetail`), and related artists sheet. |
| `ptilo_artist_workspace_grid.dart` | `0 / 24 / 24` | **SKIP (Image detail entry & shared feed cards)**: mounts `PtiloOverlayArtworkCard`, `PtiloSliverMasonryGrid`, `PtiloTimelineFeedSliver`, and opens image detail via `openBubbleDetail`. |
| **Subtotal (7 skipped)** | **`68 / 307 / 375`** | — |

---

## 2. Separate Counters (Structure / Behavior / Visual)

- **Structure**:
  - `.gen.tsx` baseline across the 5 migrated files: `77 structural / 180 unresolved / 257 total` (unchanged because `.gen.tsx` is read-only in shared worktrees; standalone rule functions & 16 verbatim node samples delivered in `rules/` for Lead registration).
  - Independent adapter coverage: `5 / 5` independent components implemented with pure helper functions + NSH semantic controls (`Menu`, `MenuItem`, `MenuSeparator`, `Button`, `Tooltip`, `Switch`, `Scroll`, `Each`, `If`, `Image`, `Canvas`).
  - `manual-ast-audit.json` hits for all 12 Group B candidates: `0`.
- **Behavior (`nsh check --offline && nsh build --offline && nsh test --offline` in `lanes/B`)**:
  - Type check: `0` errors.
  - Build (`App.tsx`): `39.2 KB js, 83.1 KB bytecode`, `0` warnings.
  - Tests: **`11 / 11 passed, 0 failed`**
    - `App.test.tsx` (`4 / 4`): pure helpers (incl. exact Dart `trim()`-before-dot-strip ordering in `sanitizePtiloExternalFileName`), `openPtiloNovelWithSystem` missing-body & launcher error notices, `Menu` desktop/pick/cancel/clear/mobile-chooser/disabled/busy single-shot guard, hover `<Tooltip><Text>` verification, light ↔ dark theme reactivity.
    - `Series.test.tsx` (`3 / 3`): novel/manga grouping (novel exclusion & blank-title skip), `resolveNovelSeriesId`, cross-series (`mergePerSeries`) vs single-series (`merge`, `"合并下载"`) payload, `"0P"` omission, `mergeDisabled` & `mangaDisabled`, non-bubbling novel series pill vs novel open, cover vs shaped fallback badge, empty hide, light ↔ dark theme reactivity.
    - `WorkspaceProfile.test.tsx` (`4 / 4`): `parseRemoteSeriesId`, deduplicated `collectMangaSeriesWorks` priority order, segmented radii, profile field/metric filtering (`@` dedupe, zero-count omission), order toggle reversing handoff, non-bubbling `"阅读"` pill vs row detail, first/latest actions, single-episode hides latest, invalid `seriesId` hides refresh, batch-download single-shot busy guard, artist pill disable, remote error retry, empty state, Premium header, bio expand/collapse, live-backend mute switch gating/toggle, null-profile fallback, light ↔ dark theme reactivity.
- **Visual**:
  - Captured **`13 / 13`** headless macOS 2× Retina PNGs under `nsh/migration/ptilo_ast/lanes/B/screenshots/` (background `--headless`, zero focus steal):
    - `b_novel_external_open_desktop_light.png` / `_dark.png` (`840×680`)
    - `b_novel_external_open_mobile_light.png` / `_dark.png` (`780×600`)
    - `b_artist_novel_series_light.png` / `_dark.png` (`1280×600`)
    - `b_artist_manga_series_light.png` / `_dark.png` (`1280×400`)
    - `b_manga_series_workspace_light.png` / `_dark.png` (`1120×1120`)
    - `b_manga_series_workspace_mobile_dark.png` (`780×1240`)
    - `b_artist_workspace_profile_light.png` / `_dark.png` (`1280×1120`)
  - Reference comparison performed against full-page Flutter captures in `nsh/migration/screenshots/flutter_latest/ptilo/desktop/` (`library-novels.png`, `shaft-series.png`, `shaft-longNovel.png`, `shaft-artistAvg.png`).
  - **Honest Visual Differences & Status (`PARTIAL`)**:
    1. Flutter references are full-page captures rather than isolated component goldens for sheets/menus/shelves, so no formal 4-panel `>= 95%` pixel-match score can be claimed yet.
    2. In `b_artist_workspace_profile_{light,dark}.png`, NSH `<Text>` with `numberOfLines: 6` merged lines 6 and 7 across the `\n` newline (`第六行示例简介文本。第七行折叠后隐藏。`) without clipping at line 6 with ellipsis. Needs Lead follow-up on NSH `Text` newline clamping vs pre-splitting/measuring lines.
    3. In `b_artist_novel_series_light.png`, the filled `book` glyph spine line (`rgba(0,0,0,0.18)` in `DetailLaneBPrimitives.tsx`) is faint against dark `onTertiaryContainer` (`#002021`), making the icon look slightly blocky at small size.
    4. In `b_manga_series_workspace_mobile_dark.png` (`390pt` logical width), the horizontal `ConnectedButtonGroup` scrolls cleanly and clips the third pill (`刷新目录`) at the viewport edge, matching Dart's `SingleChildScrollView(scrollDirection: Axis.horizontal)`.
    5. `PtiloArtistExpressiveNovelTile` uses sibling `<Button>` nodes for the title and series pill to prevent bubbling; cover/chevron click forwarding can be wired by Lead as non-nested buttons if full-card click area is desired.
    6. `VenireShapedBox` / `VenireShapedButton` currently render the rounded superellipse fallback (`borderRadius: 12 / 14 / 16`) without dynamic M3E polygon clipping (`M3EShapeKind`).

---

## 3. Rust RPC Inventory & Call Chains

From `out/rpc-catalog.json` (read-only). Offline Lane B uses injected async props (`ensureBody`, `fileLauncher`, `webLauncher`, `programPicker`, `onSaveProgramPath`, `onBatchDownload`, `onRefreshRemote`, `onToggleMute`) because:
1. Lane B runs as a standalone TSX-only NSH test project without linking `venire-ptilo-native` / `libptilo_uniffi`.
2. External opening (`PtiloDownloadOpener`) invokes OS apps (`osascript`, `OpenFilex`, Android `Intent.createChooser`) and temp file writes.
3. No real account/network/download mutations are allowed in lane verification.

| Method | Dart Bridge Call Chain |
| --- | --- |
| `novel.read` | `bridges/ptilo_bridge/lib/src/ptilo_core_client.dart:475` (`PtiloCoreClient.readNovel`) → `PtiloCoreTransport.invoke` |
| `novel.series` | `ptilo_core_client_series_download.dart:19` (`loadNovelSeriesDetail`) → `ptilo_core_client_rust_ext.dart:15` (`_invokeDataMap`) → `invoke` |
| `illust.series` | `ptilo_core_client_series_download.dart:47` (`loadIllustSeries`) → `ptilo_core_client_rust_ext.dart:15` (`_invokeDataMap`) → `invoke` |
| `settings.get` | `ptilo_core_client_settings.dart:11` (`_PtiloCoreClientSettings.getSetting`) → `invoke` |
| `settings.set` | `ptilo_core_client_settings.dart:24` (`_PtiloCoreClientSettings.setSetting`) → `invoke` |
| `download.novel` | `ptilo_core_client_downloads.dart:45` (`_PtiloCoreClientDownloads.downloadNovel`) → `invoke` |
| `download.novels` | `ptilo_core_client_series_download.dart:61` (`downloadNovels`) → `ptilo_core_client_rust_ext.dart:15` (`_invokeDataMap`) → `invoke` |
| `novel.export_txt` | `ptilo_core_client_rust_ext.dart:945` (`exportNovelTxtRust`) → `_invokeDataMap` (L15) → `invoke` |
| `user.novels` | `ptilo_core_client.dart:405` (`PtiloCoreClient.getUserNovels`) → `invoke` |
| `artist.resolve` | `ptilo_core_client_artist_identity_ext.dart:202` (`resolveArtistIdentityRust`) → `_invokeArtistDataMap` (L171) → `invoke` |
| `artist.works` | `vendor/ptilo/flutter/lib/workspace/ptilo_workspace_artist_mix_loads.dart:530` (`loadArtistMix`) → `invoke` |
| `pawchive.creator_tags` / `_links` / `_announcements` | `ptilo_core_client_external_sites_ext.dart:200/216/232` → `_invokeExternalDataMap` (L12) → `invoke` |

---

## 4. Unwired Parent Nodes & Lead Integration Checklist

- `ptilo_detail_novel_inspector.dart:382` → `PtiloNovelExternalOpenButton`
- `features/reader/ptilo_novel_workspace_view.dart:407` → `openPtiloNovelWithSystem`
- `ptilo_detail_and_workspace_views.dart:61-62, 83-87` → `ptilo_artist_manga_series_section.dart`, `ptilo_artist_novel_series_section.dart`, `ptilo_artist_workspace*.dart`
- `ptilo_detail_live_host.dart:18-23, 31` → `PtiloMangaSeriesWorkspaceHost`, `PtiloNovelInspectorPane`, `showPtiloDetailLiveSettingsSheet`
- `ptilo_artist_workspace_profile.dart:41` → `PtiloExternalArtistBioDetail` (currently defaulted via `externalBioFallback` slot)
- `ptilo_artist_workspace_profile.dart:133, 250` → `PtiloReactionInlineRow.artist` & `PtiloArtistPlatformIdentitiesCard` (not mounted in standalone profile adapter)
- Export the 6 new files from `nsh/packages/venire-ui/src/components/detail/index.ts` and register `rules/lane_b_rules.dart` in `nsh/migration/ptilo_ast/emit.dart` when ready.

---

## 5. Reproducible Commands

```sh
# Headless typecheck, build, and tests (no focus steal)
cd nsh/migration/ptilo_ast/lanes/B
nsh check --offline && nsh build --offline && nsh test --offline

# Re-capture dual-theme 2x macOS screenshots in background
cd nsh/migration/ptilo_ast/lanes/B
cp capture.tsx _capture_run.test.tsx
nsh test --offline --target macos --headless _capture_run.test.tsx
rm -f _capture_run.test.tsx
```

## 6. Files Delivered by Lane B

- Adapters (`nsh/packages/venire-ui/src/components/detail/`):
  - `DetailLaneBPrimitives.tsx`
  - `PtiloNovelExternalOpenAdapter.tsx`
  - `PtiloArtistNovelSeriesSectionAdapter.tsx`
  - `PtiloArtistMangaSeriesSectionAdapter.tsx`
  - `PtiloMangaSeriesWorkspaceAdapter.tsx`
  - `PtiloArtistWorkspaceProfileAdapter.tsx`
- Lane B project (`nsh/migration/ptilo_ast/lanes/B/`):
  - `nsh.json`, `tsconfig.json`, `theme.json` (symlink → `../../../../theme.json`)
  - `App.tsx`, `App.test.tsx`
  - `SeriesTestHost.tsx`, `Series.test.tsx`
  - `WorkspaceProfileTestHost.tsx`, `WorkspaceProfile.test.tsx`
  - `ShowcaseApp.tsx`, `capture.tsx`, `screenshots/*.png` (13 files)
  - `rules/lane_b_rules.dart`, `rules/samples.json`, `rules/README.md`
  - `HANDOFF.md`
