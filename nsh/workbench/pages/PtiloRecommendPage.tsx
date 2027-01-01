import { SystemMaterial } from "../../packages/venire-ui/src/components/chrome/system_material";
import { SiteChrome, SiteScroll, SiteTitle } from "../src/MobileSiteChrome";
/**
 * Standalone Ptilo Recommend Page (`recommend`) — migrated to `nsh-m3@0.3.3` +
 * Batch 2 Venire Expressive surfaces (`VenireSuperellipseSurface`, `VenireCoverTintedBentoCard`).
 *
 * Flutter/Dart sources of truth:
 * - `vendor/ptilo/flutter/lib/features/discover/ptilo_recommend_view.dart`
 * - `vendor/ptilo/flutter/lib/features/discover/ptilo_masonry_grid.dart`
 * - `vendor/ptilo/flutter/lib/features/discover/ptilo_artwork_feed.dart`
 * - `vendor/ptilo/flutter/lib/features/discover/ptilo_local_ranking_board.dart`
 * - `vendor/ptilo/flutter/lib/features/discover/ptilo_feed_cards.dart`
 * - `vendor/ptilo/flutter/lib/features/discover/ptilo_recommendation_history_cards.dart`
 *
 * Single source of truth:
 * - Reuses `FreyaSharedStore` (`nsh/workbench/src/freyaSharedStore.ts`)
 * - Reuses `ptiloBackend` (`nsh/workbench/src/ptiloBackend.ts`)
 * - NEVER introduces a second independent config store or touches old merged grid.
 */

import { computed, signal, Text, View } from "nsh";
import { Switch } from "nsh-m3";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import {
  PTILO_MASONRY_MAX_COLUMNS,
  PtiloMasonryGrid,
  normalizePtiloFeedLayoutMode,
  resolveArtworkWeightedWallScore,
  resolvePtiloGridSpacing,
  resolvePtiloWaterfallColumns,
  type PtiloCardAspectMode,
  type PtiloCardInfoStyle,
  type PtiloFeedLayoutMode,
} from "../../packages/venire-ui/src/components/discover/PtiloMasonryGrid";
import { PtiloFeedDensityPopover } from "../../packages/venire-ui/src/components/discover/PtiloFeedDensityPanel";
import { resolveMobileBottomPadding } from "../../packages/venire-ui/src/components/mobile/VenireEnergyFloatingDock";
import {
  VenireExpressiveThemeProvider,
  useVenireExpressiveTheme,
  type VenirePalettePreset,
} from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  fetchFeed,
  fetchTrendingTags,
  setBookmark,
  type LivePtiloArtwork,
  type LiveTrendingTag,
} from "../src/ptiloBackend";
import {
  DEFAULT_FALLBACK_COVERS,
  RECOMMEND_REFRESH_THROTTLE_MS,
  RECOMMEND_RETRY_COOLDOWN_MS,
  mapThemeColorsToPalette,
  resolveRecommendFeedState,
  type PtiloRecommendBatchInfo,
  type PtiloRecommendPageProps,
  type RecommendFeedStatus,
  type RecommendMediaLens,
} from "./ptilo_recommend_page_shared";
import { RecommendArtworkCard } from "./ptilo_recommend_page_cards";
import {
  RecommendEmptyOrLoadingFeed,
  RecommendHeaderBar,
  RecommendInlinePanels,
  RecommendPagingFooter,
  RecommendRankingStrip,
  RecommendTrendingTagsTab,
} from "./ptilo_recommend_page_sections";
import {
  bindFeedDensityPanelProps,
  createFeedDensityCruxController,
  type FeedDensityCruxController,
  type FeedDensityStorePort,
} from "../src/feedDensityCruxBridge";

export {
  RECOMMEND_REFRESH_THROTTLE_MS,
  RECOMMEND_RETRY_COOLDOWN_MS,
  resolveRecommendFeedState,
  type PtiloRecommendBatchInfo,
  type PtiloRecommendPageProps,
  type RecommendFeedStatus,
  type RecommendMediaLens,
};

const FALLBACK_DENSITY_STORE: FeedDensityStorePort = {
  stringValue: (_key, fallback) => fallback,
  boolValue: (_key, fallback) => fallback,
  numberValue: (_key, fallback) => fallback,
  setSettingValue: async () => {},
};

/** One set of presentation controls backed by Crux Rust (`feed_density`) + Freya KV. */
export function createRecommendLayout(
  store: PtiloRecommendPageProps["store"],
  destination?: string,
) {
  const crux: FeedDensityCruxController = createFeedDensityCruxController(
    store ?? FALLBACK_DENSITY_STORE,
    { destination },
  );
  return {
    crux,
    layoutMode: Object.assign(
      (): PtiloFeedLayoutMode => (store ? store.cardLayoutMode() : crux.effectiveLayoutMode()),
      { set(value: PtiloFeedLayoutMode) { crux.setLayoutMode(value); } },
    ),
    infoStyle: Object.assign(
      (): PtiloCardInfoStyle => (store ? store.cardInfoStyle() : crux.view().info_style),
      { set(value: PtiloCardInfoStyle) { crux.setInfoStyle(value); } },
    ),
    aspectMode: Object.assign(
      (): PtiloCardAspectMode => (store ? store.cardAspectMode() : crux.view().aspect_mode),
      { set(value: PtiloCardAspectMode) { crux.setAspectMode(value); } },
    ),
    densityOffset: Object.assign(
      (): number => (store ? store.cardDensityOffset() : crux.view().density_offset),
      { set(value: number) { crux.setDensityOffset(value); } },
    ),
    weightedWall: Object.assign(
      (): boolean => (store ? store.boolValue("cards.masonryWeightedWall", false) : crux.view().masonry_weighted_wall),
      { set(value: boolean) { crux.setMasonryWeightedWall(value); } },
    ),
  };
}

function PtiloRecommendPageInner(props: PtiloRecommendPageProps) {
  const material = SystemMaterial();
  const chrome = SiteChrome();
  const themeState = useVenireExpressiveTheme();
  const dark = () => themeState().isDark;
  const palette = () => mapThemeColorsToPalette(themeState().colors, dark());
  // Flutter's SliverPadding leaves 20 on each side of the actual workspace.
  const horizontalPadding = props.embeddedFeed ? 0 : 20;
  const pageWidth = signal(0);
  const viewportWidth = () => pageWidth() ||
    (typeof props.viewportWidth === "function" ? props.viewportWidth() : props.viewportWidth ?? 1280);
  const isCompact = computed(() => viewportWidth() < 760);

  const gridSpacing = () =>
    resolvePtiloGridSpacing(props.store ? props.store.cardGridSpacingDp() : 12);
  const cornerRadius = () => (props.store ? props.store.cardCornerRadiusDp() : 8);
  const cardMinWidth = () => (props.store ? props.store.cardMinWidthDp() : 210);
  const showTags = () => (props.store ? props.store.cardShowTags() : true);
  const showAiBadge = () => (props.store ? props.store.cardShowAiBadge() : true);
  const enableMultiCarousel = () =>
    props.store ? props.store.masonryMultiImageCarousel() : true;
  const autoLoadMore = () =>
    props.store ? props.store.autoLoadMoreRecommendations() : false;

  const activePageTab = signal<0 | 1>(0);
  const feedLayout = props.feedLayout ?? createRecommendLayout(props.store, "recommend");
  const {layoutMode, infoStyle, aspectMode, densityOffset, weightedWall} = feedLayout;
  const densityCrux = "crux" in feedLayout && feedLayout.crux
    ? feedLayout.crux
    : createFeedDensityCruxController(props.store ?? FALLBACK_DENSITY_STORE, { destination: "recommend" });
  const mediaLens = signal<RecommendMediaLens>("all");
  const showDensityPopover = signal(false);
  const showHistoryDrawer = signal(false);
  const showFilterChips = signal(false);
  const showMoreMenu = signal(false);
  const r18Enabled = signal(false);
  const loading = signal(false);
  const lastRefreshAtMs = signal<number>(0);
  const lastRetryAtMs = signal<number>(0);
  const feedStatus = signal<RecommendFeedStatus>(
    props.initialWorks && props.initialWorks.length > 0 ? "ready" : "idle",
  );
  const errorMessage = signal<string | null>(null);
  const works = signal<readonly LivePtiloArtwork[]>(props.initialWorks ?? []);
  const trendingTags = signal<readonly LiveTrendingTag[]>(props.initialTrendingTags ?? []);
  const bookmarkedIds = signal<ReadonlySet<string>>(
    new Set((props.initialWorks ?? []).filter((w) => w.isBookmarked).map((w) => w.id)),
  );
  const activeBatchId = signal<string>(
    props.initialBatches && props.initialBatches.length > 0
      ? props.initialBatches[0].id
      : "rec-live-01",
  );
  const batchCounter = signal(1);
  const nextCursor = signal<string | null>(
    props.initialWorks && props.initialWorks.length > 0 ? "ptilo:local-history:30" : null,
  );

  const activeWorks = () => (props.liveWorks ? props.liveWorks() : works());
  const activeTrendingTags = () =>
    props.liveTrendingTags && props.liveTrendingTags().length > 0
      ? props.liveTrendingTags()
      : trendingTags();
  const activeBookmarks = computed(() =>
    props.liveBookmarkedIds ? new Set(props.liveBookmarkedIds()) : bookmarkedIds());
  const isArtworkBookmarked = (id: string) => activeBookmarks().has(id);

  const feedView = () =>
    resolveRecommendFeedState({
      localLoading: loading(),
      liveLoading: props.liveLoading?.(),
      localError: errorMessage(),
      liveError: props.liveError?.(),
      localStatus: feedStatus(),
      hasLiveWorks: Boolean(props.liveWorks),
      hasInitialWorks: Boolean(props.initialWorks && props.initialWorks.length > 0),
      liveWorksCount: props.liveWorks ? props.liveWorks().length : 0,
      localWorksCount: works().length,
    });
  const isLoading = () => feedView().loading;
  const activeError = () => feedView().error;
  const effectiveStatus = () => feedView().status;
  /** Transparent data-source tag so live vs seeded vs empty is always explicit. */
  const dataSourceLabel = () => feedView().sourceLabel;

  const rankingList = () => {
    if (props.liveRankingItems) {
      const live = props.liveRankingItems();
      if (live.length > 0) return live;
    }
    if (props.rankingItems && props.rankingItems.length > 0) {
      return props.rankingItems;
    }
    return activeWorks().slice(0, 8);
  };

  const batches = (): readonly PtiloRecommendBatchInfo[] => {
    if (props.initialBatches && props.initialBatches.length > 0) return props.initialBatches;
    const sample = activeWorks();
    return [
      {
        id: activeBatchId(),
        label: tr("recommend.batch_label", { num: batchCounter() }),
        createdAt: tr("recommend.today"),
        count: sample.length,
        pageCount: Math.max(1, Math.ceil(sample.length / 12)),
        complete: true,
        source: props.liveWorks ? "live-store" : props.initialWorks ? "seed" : "local-history",
        previews: sample.slice(0, 4).map((w) => w.cover),
      },
    ];
  };

  const contentWidth = () => Math.max(0, pageWidth() - horizontalPadding * 2);
  const hasWidth = computed(() => contentWidth() > 0);
  const resolvedColumns = () => Math.min(
    PTILO_MASONRY_MAX_COLUMNS,
    resolvePtiloWaterfallColumns({
      width: contentWidth(),
      layoutMode: normalizePtiloFeedLayoutMode(layoutMode()),
      densityOffset: densityOffset(),
      cardMinWidthDp: cardMinWidth(),
      spacing: gridSpacing(),
    }),
  );

  const toggleBookmark = async (art: LivePtiloArtwork) => {
    const prev = bookmarkedIds();
    const next = new Set(prev);
    const shouldBookmark = !next.has(art.id);
    if (shouldBookmark) next.add(art.id);
    else next.delete(art.id);
    bookmarkedIds.set(next);
    if (art.illustId > 0 && !props.initialWorks) {
      try {
        await setBookmark(art.illustId, shouldBookmark);
      } catch {
        bookmarkedIds.set(prev);
        errorMessage.set(tr("recommend.bookmark_sync_rollback"));
        feedStatus.set("error");
      }
    }
  };

  const handleRefresh = async () => {
    const now = Date.now();
    if (isLoading()) return;
    if (activeError() !== null) {
      if (now - lastRetryAtMs() < RECOMMEND_RETRY_COOLDOWN_MS) return;
      lastRetryAtMs.set(now);
    } else if (now - lastRefreshAtMs() < RECOMMEND_REFRESH_THROTTLE_MS) {
      return;
    }
    lastRefreshAtMs.set(now);
    loading.set(true);
    errorMessage.set(null);
    feedStatus.set("loading");
    try {
      if (props.onRefresh) {
        const refreshed = await props.onRefresh();
        if (refreshed && refreshed.length > 0) works.set(refreshed);
        if (!props.liveLoading?.() && !props.liveError?.()) feedStatus.set("ready");
      } else if (!props.initialWorks) {
        const covers = props.fallbackCovers ?? DEFAULT_FALLBACK_COVERS;
        const res = await fetchFeed("recommend", covers, {
          accountId: props.accountId,
          refresh: true,
        });
        if (res.items.length > 0) works.set(res.items);
        if (res.batchId) activeBatchId.set(res.batchId);
        nextCursor.set(res.nextCursor);
        const tags = await fetchTrendingTags(covers).catch(() => []);
        if (tags.length > 0) trendingTags.set(tags);
        feedStatus.set("ready");
      } else {
        feedStatus.set("ready");
      }
      batchCounter.update((n) => n + 1);
      activeBatchId.set(`rec-b${batchCounter()}-${Date.now().toString(36).slice(-4)}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      errorMessage.set(msg || tr("recommend.refresh_failed"));
      feedStatus.set("error");
    } finally {
      loading.set(false);
    }
  };

  const handleLoadMore = async () => {
    if (isLoading()) return;
    loading.set(true);
    errorMessage.set(null);
    try {
      if (props.onLoadMore) {
        const extra = await props.onLoadMore();
        if (extra && extra.length > 0) works.update((prev) => [...prev, ...extra]);
      } else if (!props.initialWorks) {
        const covers = props.fallbackCovers ?? DEFAULT_FALLBACK_COVERS;
        const res = await fetchFeed("recommend", covers, {
          accountId: props.accountId,
          batchId: activeBatchId(),
          continueHistory: true,
        });
        if (res.items.length > 0) {
          works.update((prev) => [...prev, ...res.items]);
        }
        nextCursor.set(res.nextCursor);
      }
      feedStatus.set("ready");
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      errorMessage.set(msg || tr("recommend.load_more_failed"));
      feedStatus.set("error");
    } finally {
      loading.set(false);
    }
  };

  const filteredWorks = computed(() => {
    const base = activeWorks();
    if (!r18Enabled()) return base;
    const matches = base.filter((work) => work.isR18);
    return matches.length ? matches : base;
  });
  const emptyFeed = computed(() => filteredWorks().length === 0);

  const hasInlinePanels = () =>
    Boolean(activeError()) ||
    showMoreMenu() ||
    showFilterChips() ||
    showHistoryDrawer();

  const title = () => (
    <RecommendHeaderBar
      embeddedFeed={props.embeddedFeed}
      palette={palette}
      dark={dark}
      isCompact={isCompact}
      zoneConfig={() => props.store?.resolveTopBarConfigForPage("recommend")}
      activePageTab={activePageTab}
      layoutMode={layoutMode}
      showDensityPopover={showDensityPopover}
      showHistoryDrawer={showHistoryDrawer}
      showFilterChips={showFilterChips}
      showMoreMenu={showMoreMenu}
      r18Enabled={r18Enabled}
      isLoading={isLoading}
      effectiveStatus={effectiveStatus}
      dataSourceLabel={dataSourceLabel}
      onSelectTab={(tab) => activePageTab.set(tab)}
      onToggleDensityPopover={() => showDensityPopover.update((v) => !v)}
      onToggleR18={() => {
        r18Enabled.update((v) => !v);
        props.onOpenR18?.();
      }}
      onRefresh={handleRefresh}
      onToggleFilterChips={() => showFilterChips.update((v) => !v)}
      onOpenSearch={props.onOpenSearch}
      onOpenSettings={props.onOpenSettings}
      topBarBubble={props.topBarBubble}
      onOpenTopBarCustomizer={props.onOpenTopBarCustomizer}
      onToggleMoreMenu={() => showMoreMenu.update((v) => !v)}
      onToggleHistoryDrawer={() => showHistoryDrawer.update((v) => !v)}
    />
  );

  const content = () => (
        <View
          style={{
            paddingHorizontal: horizontalPadding,
            paddingTop: props.embeddedFeed ? 0 : chrome ? 12 : isCompact() ? 40 : 10,
            paddingBottom: props.embeddedFeed ? 0 : chrome ? 24 : isCompact() ? resolveMobileBottomPadding(props.safeAreaBottom) : 24,
            gap: 12,
          }}
        >
          {/* 1. Top Header Bar */}
          {props.showHeader !== false && (props.embeddedFeed ? title() : !chrome ? <SiteTitle>{title()}</SiteTitle> : null)}

          {/* Inline Error Banner, Density Popover, More Menu, Filter Chips & History Drawer */}
          {hasInlinePanels() ? (
            <RecommendInlinePanels
              palette={palette}
              errorColor={() => themeState().colors.error}
              isCompact={isCompact}
              activeError={activeError}
              showDensityPopover={showDensityPopover}
              onSetShowDensityPopover={(open) => showDensityPopover.set(open)}
              densityController={densityCrux}
              showMoreMenu={showMoreMenu}
              showFilterChips={showFilterChips}
              showHistoryDrawer={showHistoryDrawer}
              infoStyle={infoStyle}
              layoutMode={layoutMode}
              densityOffset={densityOffset}
              aspectMode={aspectMode}
              weightedWall={weightedWall}
              mediaLens={mediaLens}
              filteredCount={() => filteredWorks().length}
              resolvedColumns={resolvedColumns}
              dataSourceLabel={dataSourceLabel}
              autoLoadMore={autoLoadMore}
              activeBatchId={activeBatchId}
              batches={batches}
              onRefresh={handleRefresh}
              onSetInfoStyle={(style) => infoStyle.set(style)}
              onSetLayoutMode={(mode) => layoutMode.set(mode)}
              onSetDensityOffset={(off) => densityOffset.set(off)}
              onSetAspectMode={(mode) => aspectMode.set(mode)}
              onToggleWeightedWall={() => weightedWall.set(!weightedWall())}
              onSelectMediaLens={(lens) => {
                mediaLens.set(lens);
                showMoreMenu.set(false);
              }}
              onOpenHistoryFromMenu={() => {
                showHistoryDrawer.update((v) => !v);
                showMoreMenu.set(false);
              }}
              onSelectBatch={(id) => {
                activeBatchId.set(id);
                showHistoryDrawer.set(false);
              }}
            />
          ) : null}

          {/* 2. Main Tab Body */}
          {activePageTab() === 1 ? (
            <RecommendTrendingTagsTab
              palette={palette}
              isCompact={isCompact}
              contentWidth={contentWidth}
              isLoading={isLoading}
              activeTrendingTags={activeTrendingTags}
              onRefresh={handleRefresh}
              onOpenTagSearch={props.onOpenTagSearch}
            />
          ) : (
            <View style={{ gap: isCompact() ? 12 : 12 }}>
              {!props.embeddedFeed && rankingList().length > 0 ? (
                <View
                  style={{
                    borderRadius: 24,
                    borderCurve: "continuous",
                    overflow: "hidden",
                  }}
                >
                  <RecommendRankingStrip
                    items={rankingList()}
                    palette={palette()}
                    compact={isCompact()}
                    onOpenFullRanking={props.onOpenRanking}
                    onSelectArtwork={(art) => props.onOpenDetail?.(art)}
                  />
                </View>
              ) : null}

              {emptyFeed() ? props.embeddedFeed ? null : (
                <RecommendEmptyOrLoadingFeed
                  palette={palette}
                  isLoading={isLoading}
                  activeError={activeError}
                  emptyHint={() => feedView().emptyHint}
                  gridSpacing={gridSpacing}
                  cornerRadius={cornerRadius}
                  onRefresh={handleRefresh}
                  onOpenSearch={props.onOpenSearch}
                />
              ) : hasWidth() ? (
                <PtiloMasonryGrid<LivePtiloArtwork>
                  anchorTracker={props.anchorTracker}
                  itemKey={(art) => art.id}
                  testID="recommend-masonry-grid"
                  items={filteredWorks()}
                  viewportWidth={contentWidth()}
                  columnCount={resolvedColumns()}
                  layoutMode={normalizePtiloFeedLayoutMode(layoutMode())}
                  cardMinWidthDp={cardMinWidth()}
                  spacing={gridSpacing()}
                  aspectMode={aspectMode()}
                  weightedSpan={weightedWall()}
                  getItemWeight={(art, index) =>
                    props.getItemWeight
                      ? props.getItemWeight(art, index)
                      : resolveArtworkWeightedWallScore(art, { isBookmarked: isArtworkBookmarked(art.id) })
                  }
                  getItemSize={(art) => ({ width: art.width, height: art.height })}
                  renderItem={(art, geometry) => {
                    const active = props.prepareArtwork?.(art) ?? (() => art);
                    const imgH = Math.round(geometry.width / geometry.aspectRatio);
                    const render = (item: LivePtiloArtwork) => (
                      <RecommendArtworkCard
                        testID={props.artworkTestID?.(item)}
                        artwork={item}
                        width={geometry.width}
                        imageHeight={imgH}
                        cornerRadius={cornerRadius()}
                        infoStyle={infoStyle()}
                        showTags={showTags()}
                        showAiBadge={showAiBadge()}
                        enableMultiCarousel={enableMultiCarousel()}
                        isDark={dark}
                        bookmarked={() => isArtworkBookmarked(art.id)}
                        onOpenDetail={page => props.onOpenDetail?.(art, page)}
                        onOpenReader={props.onOpenReader ? index => props.onOpenReader?.(art, index) : undefined}
                        showHoverReaderButton={
                          typeof props.showHoverReaderButton === "function"
                            ? props.showHoverReaderButton(item)
                            : props.showHoverReaderButton
                        }
                        onToggleBookmark={() =>
                          props.onToggleBookmark
                            ? props.onToggleBookmark(art.id)
                            : toggleBookmark(art)
                        }
                        onOpenArtist={() => props.onArtworkSearch ? props.onArtworkSearch(item, item.artistName) : props.onOpenArtist?.(art.authorId, art.artistName)}
                        onTagPress={(tag) => props.onArtworkSearch ? props.onArtworkSearch(item, tag) : props.onOpenTagSearch?.(tag)}
                      />
                    );
                    return props.prepareArtwork ? <>{render(active())}</> : render(art);
                  }}
                />
              ) : null}

              {!props.embeddedFeed ? <RecommendPagingFooter
                nextCursor={nextCursor}
                isLoading={isLoading}
                activeBatchId={activeBatchId}
                onLoadMore={handleLoadMore}
                onToggleHistoryDrawer={() => showHistoryDrawer.update((v) => !v)}
              /> : null}
            </View>
          )}
        </View>
  );
  const densityOverlay = (
    <PtiloFeedDensityPopover
      testID="recommend-density-popover"
      open={showDensityPopover}
      onOpenChange={(open) => showDensityPopover.set(open)}
      anchorTop={() => (props.embeddedFeed ? 44 : isCompact() ? 94 : 56)}
      anchorRight={() => (props.embeddedFeed ? 4 : isCompact() ? 12 : horizontalPadding)}
      {...bindFeedDensityPanelProps(densityCrux)}
      showTimeline={false}
      showDesktopOnly={!isCompact()}
      extraMasonrySlot={
        <View
          testID="recommend-weighted-wall-toggle"
          class="flex-row items-center justify-between"
          style={{ gap: 10, paddingVertical: 2 }}
        >
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <Text class="truncate" style={{ fontSize: 13, fontWeight: "500", color: palette().text }}>
              展墙权重占比
            </Text>
            <Text class="truncate" style={{ fontSize: 11, color: palette().textMuted }}>
              高赞与收藏作品自动扩大展示画幅
            </Text>
          </View>
          <Switch
            checked={weightedWall()}
            onChange={() => weightedWall.set(!weightedWall())}
          />
        </View>
      }
    />
  );
  if (props.embeddedFeed) {
    return <View testID={props.testID} class="w-full relative" onLayout={({bounds}) => {
      // display:none on a retained tab is not a new grid measurement.
      if (bounds.size.width > 0) pageWidth.set(bounds.size.width);
    }}>
      {content()}
      {densityOverlay}
    </View>;
  }
  return (
    <View
      testID={props.testID ?? "ptilo-recommend-page"}
      accessibilityLabel={tr("recommend.page_a11y")}
      class="relative"
      onLayout={({ bounds }) => pageWidth.set(bounds.size.width)}
      style={{
        flex: 1,
        width: "100%",
        height: "100%",
        backgroundColor: material.content(palette().bg),
      }}
    >
      {chrome && props.showHeader !== false ? (
        <SiteTitle>
          <View style={{ paddingHorizontal: horizontalPadding, paddingTop: 10 }}>{title()}</View>
        </SiteTitle>
      ) : null}
      <SiteScroll style={{ flex: 1 }}>
        {content()}
      </SiteScroll>
      {densityOverlay}
    </View>
  );
}

export function PtiloRecommendPage(props: PtiloRecommendPageProps) {
  if (props.embeddedFeed) return <PtiloRecommendPageInner {...props} />;
  const dark = () =>
    props.isDark ? props.isDark() : props.store ? props.store.isDark() : true;
  const themeCfg = () => props.store?.resolveThemeSeedConfig() ?? null;
  const resolvedPreset = (): VenirePalettePreset =>
    props.themePreset ?? ((themeCfg()?.preset as VenirePalettePreset | undefined) ?? "system");
  const resolvedCustomSeed = () =>
    props.customSeedColor !== undefined
      ? props.customSeedColor
      : (themeCfg()?.customSeedColor ?? null);
  const resolvedAmoled = () => props.amoledBlack ?? themeCfg()?.amoledBlack ?? false;

  return (
    <VenireExpressiveThemeProvider
      preset={resolvedPreset()}
      customSeedColor={resolvedCustomSeed()}
      amoledBlack={resolvedAmoled()}
      scheme="tonalSpot"
      appearanceOverride={dark() ? "dark" : "light"}
      containerColor={null}
    >
      <PtiloRecommendPageInner {...props} />
    </VenireExpressiveThemeProvider>
  );
}
