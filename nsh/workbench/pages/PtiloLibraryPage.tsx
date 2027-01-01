import { SiteScroll, SiteTitle } from "../src/MobileSiteChrome";
import { PageTopBoard } from "../src/FreyaWidgetBoard";
/**
 * PtiloLibraryPage — standalone NSH 0.11 page component for Ptilo's
 * 「收藏 / 书库（library）」tab, migrated onto `nsh-m3@0.3.3` Material 3
 * Expressive primitives per `nsh-m3-flutter-design-system-ast-mapping.md`.
 *
 * Domain sources (`vendor/ptilo/flutter/lib/features/library/`):
 * - `ptilo_library_sections.dart`
 * - `ptilo_library_bookmarks.dart`
 * - `ptilo_library_filter_and_grid.dart`
 * - `ptilo_curation_folders_view.dart`
 * - `ptilo_keep_view.dart` / `ptilo_library_keep_section.dart`
 * - `ptilo_library_history_filter.dart`
 * - `ptilo_site_tag_panel.dart`
 *
 * Shared types, constants, and pure helpers live in `./ptilo_library_page_shared.tsx`.
 * Fixtures, secondary sections, and chrome/bookmark view builders live in
 * `./ptilo_library_page_fixtures.tsx`, `./ptilo_library_page_sections.tsx`,
 * and `./ptilo_library_page_views.tsx` ([V29-R178-HEL-SPLIT-PG-LIB]).
 */

import { signal, Text, View } from "nsh";
import { Card } from "nsh-m3";
import {
  VenireExpressiveThemeProvider,
  useVenireExpressiveTheme,
  type VenirePalettePreset,
} from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import { resolveMobileBottomPadding } from "../../packages/venire-ui/src/components/mobile/VenireEnergyFloatingDock";
import {
  PTILO_MASONRY_MAX_COLUMNS,
  PTILO_WATERFALL_MIN_WIDTH_DEFAULT,
  resolvePtiloWaterfallColumns,
} from "../../packages/venire-ui/src/components/discover/PtiloMasonryGrid";
import { resolveMeSafeAreaTop } from "../../packages/venire-ui/src/components/me";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import {
  resolveResponsiveBoardMetrics,
  WorkspaceCardMetrics,
  WorkspaceGridBand,
} from "../src/flutter_parity/venire_widget_grid/grid_and_metrics";
// Fixture-only defaults: gated strictly by props.useFixtures === true; production falls back to empty state.
import {
  DEFAULT_BOOKMARKS,
  DEFAULT_FOLDERS,
  DEFAULT_HISTORY,
  DEFAULT_MIRROR_STATS,
  DEFAULT_PRIVATE_BOOKMARKS,
  DEFAULT_SITE_TAGS,
  EMPTY_MIRROR_STATS,
} from "./ptilo_library_page_fixtures";
import { createLibraryExtractedSections } from "./ptilo_library_page_sections";
import { createLibraryPageViews } from "./ptilo_library_page_views";
import {
  collectLibraryTags,
  DEFAULT_LOCAL_KEPT_FIXTURE_IDS,
  filterAndSortLibraryBookmarks,
  filterAndSortLibraryKeepWorks,
  filterLibraryFolders,
  filterLibraryHistory,
  filterLibrarySiteTags,
  formatLibraryMirrorStatusText,
  hasLibraryThemeOverride,
  mergeUniqueIds,
  nextLibrarySortKey,
  removeMatchingLibraryTag,
  resolveLibraryActiveMeta,
  toggleAllIdsInList,
  toggleIdInList,
  type BookmarkRestrictMode,
  type HistoryTimeFilter,
  type HistoryViewMode,
  type LibraryArtworkItem,
  type LibraryCurationFolder,
  type LibraryHistoryItem,
  type LibrarySectionId,
  type LibrarySortKey,
  type LibraryTagEntry,
  type PtiloLibraryPageProps,
  type SiteTagPanelMode,
} from "./ptilo_library_page_shared";

export type {
  BookmarkRestrictMode,
  HistoryTimeFilter,
  HistoryViewMode,
  LibraryArtworkItem,
  LibraryCurationFolder,
  LibraryCurationGroup,
  LibraryHistoryItem,
  LibraryLoadState,
  LibraryMirrorStats,
  LibrarySectionId,
  LibrarySharedStoreLike,
  LibrarySortKey,
  LibraryTagEntry,
  PtiloLibraryPageProps,
  SiteTagPanelMode,
} from "./ptilo_library_page_shared";

export {
  createLibraryPageViews,
  type LibraryPageViewsCtx,
} from "./ptilo_library_page_views";

// ---------------------------------------------------------------------------
// Main Component: PtiloLibraryPage
// ---------------------------------------------------------------------------

function PtiloLibraryPageInner(props: PtiloLibraryPageProps) {
  const theme = useVenireExpressiveTheme();
  const isDark = () => theme().isDark;
  const measuredWidth = signal(0);
  const width = () => measuredWidth() || (props.viewportWidth ?? 1280);
  const isCompact = () => props.isCompact ?? width() < 760;
  const contentPadTop = () => (isCompact() ? resolveMeSafeAreaTop(props.safeAreaTop, 6, 4) : 6);
  const contentPadBottom = () =>
    isCompact() ? resolveMobileBottomPadding(props.safeAreaBottom, { base: 24, fallback: 48 }) : 40;
  const cardRadius = () => (props.sharedStore ? props.sharedStore.cardCornerRadiusDp() : 8);
  const gridGap = () => (props.sharedStore ? Math.max(4, props.sharedStore.cardGridSpacingDp()) : 12);
  const cardMinWidth = () =>
    props.sharedStore?.cardMinWidthDp?.() ?? PTILO_WATERFALL_MIN_WIDTH_DEFAULT;
  const densityOffset = () => props.sharedStore?.cardDensityOffset?.() ?? 0;
  const siteName = () => props.activeSiteName ?? "Pixiv";
  // 合法空态兜底开关：默认 false（生产不静默注入 DEFAULT_BOOKMARKS 等样例数据），仅测试/Harness 显式启用
  const useFixtures = () => props.useFixtures === true;
  const mirrorStats = () =>
    props.mirrorStats ?? (useFixtures() ? DEFAULT_MIRROR_STATS : EMPTY_MIRROR_STATS);

  // Domain state signals
  const activeSection = signal<LibrarySectionId>(props.initialSection ?? "bookmarks");
  const restrictMode = signal<BookmarkRestrictMode>(props.initialRestrict ?? "public");
  const useLocalMirror = signal<boolean>(true);
  const lockToActiveSite = signal<boolean>(true);
  const searchQuery = signal<string>("");
  const sortKey = signal<LibrarySortKey>("recent");
  const selectedTag = signal<string | null>(null);
  const showTagFilterBar = signal<boolean>(false);
  const showOrganizeDrawer = signal<boolean>(false);
  const selecting = signal<boolean>(false);
  const selectedIds = signal<string[]>([]);
  const highlightedId = signal<string | null>(
    props.initialHighlightedId ?? (useFixtures() ? DEFAULT_BOOKMARKS[3].id : null), // 默认 null
  );
  const localRemovedBookmarkIds = signal<string[]>([]);
  const localKeptIds = signal<string[]>(
    useFixtures() ? [...DEFAULT_LOCAL_KEPT_FIXTURE_IDS] : [],
  );
  const statusBanner = signal<string>("");

  // Curation / Keep / History / Cache state
  const selectedGroupKey = signal<string | null>(null);
  const curationSearch = signal<string>("");
  const customFolders = signal<LibraryCurationFolder[]>([
    ...(props.curationFolders ?? (useFixtures() ? DEFAULT_FOLDERS : [])),
  ]);
  const keepSort = signal<"recent" | "oldest" | "bookmarks">("recent");
  const historySearch = signal<string>("");
  const historyTimeFilter = signal<HistoryTimeFilter>("all");
  const historyViewMode = signal<HistoryViewMode>("grid");
  const localHistory = signal<LibraryHistoryItem[]>([
    ...(props.historyItems ?? (useFixtures() ? DEFAULT_HISTORY : [])),
  ]);
  const tagPanelMode = signal<SiteTagPanelMode>("favorite");
  const tagPanelSite = signal<string>("pixiv");
  const tagInput = signal<string>("");
  const allowRegexMode = signal<boolean>(false);
  const localSiteTags = signal<LibraryTagEntry[]>([
    ...(props.siteTags ?? (useFixtures() ? DEFAULT_SITE_TAGS : [])),
  ]);

  // Derived collections (delegated to pure helpers)
  const sourceBookmarks = () => {
    const removed = new Set(localRemovedBookmarkIds());
    const base =
      restrictMode() === "public"
        ? (props.bookmarks ?? (useFixtures() ? DEFAULT_BOOKMARKS : [])) // 合法空态兜底：默认 []
        : (props.privateBookmarks ?? (useFixtures() ? DEFAULT_PRIVATE_BOOKMARKS : []));
    return base.filter((a) => !removed.has(a.id));
  };
  const allTags = () => collectLibraryTags(sourceBookmarks());
  const filteredBookmarks = () =>
    filterAndSortLibraryBookmarks(sourceBookmarks(), searchQuery(), selectedTag(), sortKey());
  const keepWorks = () => {
    const keptSet = new Set(localKeptIds());
    const base =
      props.keepItems ??
      (props.bookmarks ?? (useFixtures() ? DEFAULT_BOOKMARKS : [])).filter((a) => keptSet.has(a.id)); // 合法空态兜底：默认 []
    return filterAndSortLibraryKeepWorks(base, searchQuery(), keepSort());
  };
  const filteredFolders = () =>
    filterLibraryFolders(customFolders(), selectedGroupKey(), curationSearch());
  const filteredHistory = () =>
    filterLibraryHistory(localHistory(), historySearch(), historyTimeFilter());
  const filteredSiteTags = () =>
    filterLibrarySiteTags(localSiteTags(), tagPanelMode(), tagPanelSite(), tagInput());

  // Actions
  const clearSelection = () => {
    selecting.set(false);
    selectedIds.set([]);
  };
  const switchSection = (next: LibrarySectionId) => {
    activeSection.set(next);
    clearSelection();
    statusBanner.set("");
  };
  const cycleSort = () => sortKey.set(nextLibrarySortKey(sortKey()));
  const toggleSelectId = (id: string) => selectedIds.set(toggleIdInList(selectedIds(), id));
  const toggleSelectAll = () =>
    selectedIds.set(toggleAllIdsInList(filteredBookmarks().map((a) => a.id), selectedIds()));
  const toggleBookmarkItem = (art: LibraryArtworkItem) => {
    props.onToggleBookmark?.(art);
    localRemovedBookmarkIds.set(toggleIdInList(localRemovedBookmarkIds(), art.id));
  };
  const toggleKeepItem = (art: LibraryArtworkItem) => {
    props.onToggleKeep?.(art);
    localKeptIds.set(toggleIdInList(localKeptIds(), art.id));
  };
  const handleBatchKeep = () => {
    const ids = selectedIds();
    if (ids.length === 0) return;
    localKeptIds.set(mergeUniqueIds(localKeptIds(), ids));
    statusBanner.set(tr("library.batch_keep_done", { count: ids.length }));
  };
  const handleBatchMove = (folderId: string) => {
    const ids = selectedIds();
    if (ids.length === 0) return;
    props.onBatchMoveToFolder?.(ids, folderId);
    const target = customFolders().find((f) => f.id === folderId);
    statusBanner.set(
      tr("library.batch_move_done", {
        count: ids.length,
        folder: target?.name ?? tr("library.curation_folder_fallback"),
      }),
    );
    clearSelection();
  };
  const handleBatchRemoveBookmarks = () => {
    const ids = selectedIds();
    if (ids.length === 0) return;
    localRemovedBookmarkIds.set(mergeUniqueIds(localRemovedBookmarkIds(), ids));
    statusBanner.set(tr("library.batch_remove_done", { count: ids.length }));
    clearSelection();
  };
  const handleAddTag = () => {
    const trimmed = tagInput().trim();
    if (!trimmed) return;
    const entry: LibraryTagEntry = {
      sourceId: tagPanelSite(),
      tag: trimmed,
      mode: tagPanelMode(),
      isRegex: tagPanelMode() === "allowlist" && allowRegexMode(),
      enabled: true,
    };
    localSiteTags.set([entry, ...localSiteTags()]);
    props.onAddSiteTag?.(entry);
    tagInput.set("");
  };
  const handleRemoveTag = (entry: LibraryTagEntry) => {
    localSiteTags.set(removeMatchingLibraryTag(localSiteTags(), entry));
    props.onRemoveSiteTag?.(entry);
  };

  const activeMeta = () => resolveLibraryActiveMeta(activeSection());
  const padH = () => (isCompact() ? 10 : 12);
  const contentWidth = () =>
    Math.max(240, width() - (props.showStandaloneShell && !isCompact() ? 64 : 0) - padH() * 2);
  const cols = () =>
    Math.min(
      PTILO_MASONRY_MAX_COLUMNS,
      resolvePtiloWaterfallColumns({
        width: contentWidth(),
        layoutMode: "masonry",
        densityOffset: densityOffset(),
        cardMinWidthDp: cardMinWidth(),
        spacing: gridGap(),
      }),
    );
  const gridBand = () => WorkspaceGridBand.of(contentWidth());
  const boardMetrics = () =>
    resolveResponsiveBoardMetrics({
      availableWidth: contentWidth(),
      preferredColumns: cols(),
      maxColumns: cols(),
      spacing: gridGap(),
      minCellHeight: isCompact() ? 148 : 188,
      maxCellHeight: isCompact() ? 228 : 272,
      targetAspectRatio: 0.72,
    });
  const mirrorStatusText = () => formatLibraryMirrorStatusText(mirrorStats(), useLocalMirror());

  const handleOpenSettings = () => {
    if (props.onOpenSettings) props.onOpenSettings();
    else props.onNavigateTab?.("settings");
  };
  const canOpenSettings = Boolean(props.onOpenSettings || props.onNavigateTab);
  const canOpenQuickSettings = Boolean(props.onOpenQuickSettings || canOpenSettings);
  const handleQuickSettings =
    props.onOpenQuickSettings ?? (canOpenSettings ? handleOpenSettings : undefined);

  const {
    renderLeftRail,
    renderHeader,
    renderFilterChipStrip,
    renderTagFilterBar,
    renderBatchToolbar,
    renderMasonryGrid,
  } = createLibraryPageViews({
    props, theme, isCompact, padH, contentPadTop, contentPadBottom, cardRadius,
    gridGap, cols, boardMetrics, siteName, activeMeta, activeSection, lockToActiveSite,
    showTagFilterBar, showOrganizeDrawer, selecting, selectedIds, highlightedId,
    searchQuery, selectedTag, sortKey, allTags, sourceBookmarks,
    filteredBookmarks, customFolders, localKeptIds, localRemovedBookmarkIds,
    canOpenSettings, canOpenQuickSettings, handleOpenSettings, handleQuickSettings,
    switchSection, cycleSort, clearSelection, toggleSelectId, toggleSelectAll,
    toggleBookmarkItem, toggleKeepItem, handleBatchKeep, handleBatchMove,
    handleBatchRemoveBookmarks,
  });

  const {
    renderBackendStateCard,
    renderMirrorControlCard,
    renderCurationSection,
    renderKeepSection,
    renderHistorySection,
    renderCacheSection,
  } = createLibraryExtractedSections({
    props, theme, isDark, isCompact, padH, contentPadBottom, cardRadius,
    mirrorStats, mirrorStatusText, siteName, activeSection, useLocalMirror,
    restrictMode, sortKey, selectedTag, showTagFilterBar, selecting,
    selectedIds, searchQuery, curationSearch, selectedGroupKey, customFolders,
    keepSort, historySearch, historyTimeFilter, historyViewMode, localHistory, tagPanelMode,
    tagPanelSite, tagInput, allowRegexMode, statusBanner, filteredFolders,
    keepWorks, filteredHistory, filteredSiteTags, cycleSort, handleAddTag,
    handleRemoveTag, renderMasonryGrid,
  });

  const backendState = () => props.loadState;
  return (
    <WorkspaceCardMetrics
      unitHeight={boardMetrics().cellHeight}
      collapsedHeight={44}
      crossAxisCount={boardMetrics().columns}
      band={gridBand()}
    >
      <View
        testID="ptilo-library-page"
        accessibilityLabel={tr("library.page_a11y", { title: activeMeta().headerTitle })}
        class="w-full h-full flex-row"
        style={{ backgroundColor: theme().colors.surface }}
        onLayout={({ bounds }) => {
          if (bounds.size.width > 0) measuredWidth.set(bounds.size.width);
        }}
      >
        {props.showStandaloneShell && !isCompact() ? renderLeftRail() : null}
        <View style={{ flex: 1, minWidth: 0, height: "100%" }}>
          <SiteTitle>{renderHeader()}</SiteTitle>
          {statusBanner().length > 0 ? (
            <Card
              variant="filled"
              radius={12}
              containerColor="secondaryContainer"
              accessibilityLabel={tr("library.status_banner_a11y", { message: statusBanner() })}
              style={{
                marginHorizontal: padH(),
                marginBottom: 8,
                borderWidth: 1,
                borderColor: theme().colors.outlineVariant,
              }}
            >
              <View style={{ paddingHorizontal: 12, paddingVertical: 7 }}>
                <Text class="text-[12px] font-semibold" style={{ color: theme().colors.onSecondaryContainer }}>{statusBanner()}</Text>
              </View>
            </Card>
          ) : null}
          <SiteScroll style={{ flex: 1 }}>
          <PageTopBoard page="library" hideTriggerWhenEmpty={true} />
            {backendState() === "loading" ? renderBackendStateCard("loading") : backendState() === "error" ? renderBackendStateCard("error") : (
              <>
                {activeSection() === "bookmarks" ? (
                  <View>
                    {renderMirrorControlCard()}
                    {renderFilterChipStrip()}
                    {renderTagFilterBar()}
                    {renderBatchToolbar()}
                    {renderMasonryGrid(filteredBookmarks(), tr("library.bookmarks_empty"))}
                  </View>
                ) : null}
                {activeSection() === "curation" ? renderCurationSection() : null}
                {activeSection() === "keep" ? renderKeepSection() : null}
                {activeSection() === "history" ? renderHistorySection() : null}
                {activeSection() === "cache" ? renderCacheSection() : null}
              </>
            )}
          </SiteScroll>
        </View>
      </View>
    </WorkspaceCardMetrics>
  );
}

export function PtiloLibraryPage(props: PtiloLibraryPageProps) {
  if (!hasLibraryThemeOverride(props)) {
    return <PtiloLibraryPageInner {...props} />;
  }
  const dark = () => props.isDark ?? (props.sharedStore ? props.sharedStore.isDark() : true);
  const themeCfg = () => props.sharedStore?.resolveThemeSeedConfig?.() ?? null;
  const resolvedPreset = (): VenirePalettePreset =>
    props.themePreset ?? ((themeCfg()?.preset as VenirePalettePreset | undefined) ?? "system");
  const resolvedCustomSeed = () =>
    props.customSeedColor !== undefined ? props.customSeedColor : (themeCfg()?.customSeedColor ?? null);
  const resolvedAmoled = () => props.amoledBlack ?? themeCfg()?.amoledBlack ?? false;
  return (
    <VenireExpressiveThemeProvider
      preset={resolvedPreset()}
      customSeedColor={resolvedCustomSeed()}
      amoledBlack={resolvedAmoled()}
      scheme="tonalSpot"
      appearanceOverride={dark() ? "dark" : "light"}
      containerColor="surface"
    >
      <PtiloLibraryPageInner {...props} />
    </VenireExpressiveThemeProvider>
  );
}

export default PtiloLibraryPage;
