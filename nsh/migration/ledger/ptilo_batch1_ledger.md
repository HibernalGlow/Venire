# Ptilo NSH Batch 1 Migration Ledger

> Architecture: Rust-first, NSH 0.11.1 + TSX replaceable UI, single-source `nsh/theme.json`, decoupled Rossi/Ptilo pages, Zeron CLI primary runner.
> Static Parity Bar: `Match(<=12px) >= 95%` (2× Retina, **real imported Dart widgets**, `PingFang SC`, zero hand-written mocks). Motion Bar: Motion Inventory + deterministic Keyframe Filmstrip.

| Group | Scope / Component | Flutter Source (Latest Timestamp) | NSH Package / Harness | Baseline Provenance & Real Compare Metrics | Status |
|---|---|---|---|---|---|
| **Group A** | `VenireSidebar` | `venire_sidebar*.dart` (`2026-12-21 8d05bf07`), `expressive_shapes.dart` (`2026-12-24 feb1cebb`) | `components/sidebar/`, `SidebarShowcase.tsx` | Expanded Bare Light `4.59 / 95.2%`, Dark `4.48 / 93.2%`; origin test script not retained on disk | **AUDIT_PENDING** |
| **Group B** | `SidebarWorkspaceBubbles` | `flutter/packages/venire_workspace_bubbles/lib/` (`2026-12-26 52d3df98`) | `components/bubbles/`, `BubblesShowcase.tsx` | Dark `3.80 / 94.5%`, Light `3.55 / 95.4%`; origin test script not retained on disk | **AUDIT_PENDING** |
| **Group C** | `PtiloTopBar` + `VenireEnergyHeaderHorizon` + `VenireEnergyOverlapBadge` | `ptilo_top_bar.dart`, `energy_decorators.dart` | `components/chrome/`, `components/energy/`, `TopBarShowcase.tsx` | Re-verified via REAL `import`ed `venire_design_system` baseline (`venire_energy_real_dark.png`, `1440×440`, `PingFang SC`); `energy_math.ts` spectrum & halo hexes match `venire_energy_theme.dart` 1:1; `TopBarShowcase.test.tsx` `1/1` passed (`3.9s`) | **REAL_ENERGY_VERIFIED** |
| **Group D** | `PtiloFeedCards` (`PtiloTrendingTagCard`, `PtiloOverlayArtworkCard`, `PtiloArtworkBadgeRow`, `PtiloBookmarkHeartButton`) | `ptilo_feed_cards.dart` (`2026-12-26 27bc6bf9c`) | `components/cards/`, `FeedCardsShowcase.tsx` | Rolled back: prior baseline used hand-written Dart reconstruction instead of importing real `ptilo_feed_cards.dart` | **NEEDS_REAL_BASELINE** |
| **Group E** | Tooling: `compare_motion.py` + `compare_parity.py` + `run_sidebar_matrix_compare.py` | — | `migration/tools/` | General-purpose 4-panel & multi-frame motion filmstrip CLI tools | **VERIFIED** |
| **Group F** | `PtiloImageDetailPage` (`detail/` + `6875e9883`) | `venire_bento_detail/lib/`, `vendor/ptilo/flutter/lib/features/detail/` (`2026-12-26 6875e9883`) | `components/detail/`, `DetailShowcase.tsx`, `DetailParityShowcase.tsx` | REAL `venire_bento_detail` 2× Retina baseline (`ptiloSage`) + `~/.Freya` defaults; `DetailShowcase` (`ptilo_detail_real_nsh_{dark,light}`): Dark `15.08 / 77.1%`, Light `14.08 / 81.1%`; `DetailParityShowcase` (`48px` header): **Wide Dark `4.96 / 93.5%`**, Energy Dark `18.54 / 73.6%` (was `12.17 / 83.3%` before concurrent `detail/` edit), Energy Light `27.59 / 76.5%` (was `13.10 / 85.4%`) | **REAL_BASELINE_COMPARED** |
| **Group G** | `PtiloSearchWorkspace` (`PtiloSearchBar` + Autocomplete, `VenireEnergyHaloDecorator`, `PtiloSearchTypeSwitcher`) | `ptilo_search_*.dart` (`2026-12-26 34b910d05`) | `components/search_workspace/`, `SearchWorkspaceShowcase.tsx` | Energy halo shader re-verified via REAL `venire_design_system` baseline (`venire_energy_real_dark.png`); `SearchWorkspaceShowcase.test.tsx` `1/1` passed (`3.8s`); full `ptilo_search_*.dart` page baseline blocked by `zephyr` Rust hook | **ENERGY_VERIFIED** |
| **Local Ranking** | `PtiloLocalRankingRunControls`, `PtiloLocalRankingToolbar` | `ptilo_local_ranking_*.dart` (`2026-12-26 34b910d05`) | `components/local_ranking/`, `LocalRankingShowcase.tsx` | Rolled back: prior baseline was hand-written reconstruction (`93.1% / 94.0%` sRGB), not real `import`ed Dart widgets | **NEEDS_REAL_BASELINE** |
| **Tag & Article** | `PtiloSpotlightArticleCard` (`PtiloHotTagClusterCard` re-exports `../cards`) | `ptilo_feed_tag_and_article_cards.dart` (`2026-12-17 a0484d638`) | `components/tag_article_cards/`, `TagArticleCardsShowcase.tsx` | Hand-written `_tmp_ptilo_tag_article_baseline_test.dart` deleted; NSH test passes with zero warnings; awaiting real `import`ed baseline | **NEEDS_REAL_BASELINE** |
| **Shared Layer** | `components/energy/` + `components/icons/drawVenireGlyph.ts` + root `src/index.ts` | `energy_decorators.dart`, `expressive_motion.dart` | `packages/venire-ui/src/index.ts` | Shared energy math & glyphs | **VERIFIED** |
| **Shell** | Assembled `App.tsx` | `ptilo_navigation_shell.dart` (`2026-12-26 27bc6bf9c`) | `workbench/App.tsx`, `App.test.tsx` | Headless tests green | **UI_VERIFIED** |

## Real Local Defaults Snapshot (`~/.freya/projects/ptilo/database/ptilo_rust.db`)

Synced into `nsh/packages/venire-ui/src/tokens/freya_defaults.ts` (strictly non-sensitive UI preferences only):

- **Theme**: `appearance.themePackId = material_3_expressive` (`calm_m3e`), `appTheme = dark`, `shapeFixedHeroPreset = CLOVER_4_LEAF`, `shapeMorphEnabled = true`
- **Active Workspace**: `activeWorkspaceId = ptilo` (`Pixiv` / `PX`, `pinned: true`)
- **Desktop Dock / Sidebar**:
  - `navigation.dockTabOrder`: `recommend, discover, following, search, me, settings` (hidden: `ranking, library, keep, watchLater, quickReview, stats, downloads`)
  - `navigation.sidebarExpanded = false`, `navigation.layeredIcons = false`, `navigation.sideRailStyle = FLOATING_ISLAND`
  - `ptiloExtensions.desktopDockProfile`: `style = SIDE_RAIL`, `sidebarStyle = CLASSIC_RAIL`, `labelMode = SELECTED_ONLY`, `vibrant = true`
- **Top Bar (`navigation.topBarCustomization.default`)**: `showSearchBox = true`, `tabDisplayMode = compact`, `pageActions = [layout, quickReview, r18]` (overflow: `history`), `topBarActions = [bubble, customize, settings]`
- **Detail Panel (`detail.toolbarCustomization`)**:
  - `default`: `floatingCenter`, `sidebarSide = right`, `sidebarWidth = 417` (`cards.detailSidebarWidthDp = 444`), `moduleOrder = [identity, tags, comments, artistMore, related, stats]`, `toolbarActions = [pin, bubble, layout]` (overflow: `danmaku, close, customize`)
  - Contexts: `artist` (`sidePanel`, `399px`, `tabs` first), `search` (`sidePanel`, `408px`, `tabs` first), `following` (`sidePanel`, `396px`), `quickReview` (`sidePanel`, `470px`)
  - `ptiloExtensions.detailTranslation`: `automatic = true`, `engine = index_translate`, `model = Index-Translate-9B`, `fallbacks = [google]`, `concurrency = 3`, `segmentChars = 320`

