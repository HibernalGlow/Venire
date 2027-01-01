import { SystemMaterial } from "../../packages/venire-ui/src/components/chrome/system_material";
import { SiteChrome, SiteScroll, SiteTitle } from "../src/MobileSiteChrome";
import { PageTopBoard } from "../src/FreyaWidgetBoard";
import { FreyaWidgetBoard } from "../src/FreyaWidgetBoard";
import { DEFAULT_FOLLOWING_WIDGET_PLACEMENTS } from "../../packages/venire-ui/src/components/widget_board";
/**
 * [V28-FIX-FOLLOWING-BENTO-R2] Standalone Ptilo "我的动态 / 关注动态 (Following)" Page.
 * Sub-views and fetch/filter/layout helpers live in `ptilo_following_page_views.tsx`.
 */

import { cleanup, computed, effect, signal, Text, View } from "nsh";
import { resolvePtiloGridSpacing } from "../../packages/venire-ui/src/components/discover/PtiloMasonryGrid";
import { PtiloFeedDensityPopover } from "../../packages/venire-ui/src/components/discover/PtiloFeedDensityPanel";
import {
  bindFeedDensityPanelProps,
  createFeedDensityCruxController,
  type FeedDensityStorePort,
} from "../src/feedDensityCruxBridge";
import {
  VenireExpressiveThemeProvider,
  type VenirePalettePreset,
} from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import { resolveMobileBottomPadding } from "../../packages/venire-ui/src/components/mobile/VenireEnergyFloatingDock";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import { fetchAuxiliaryRecommendations, resolveCachedImageUrl, setFollow, type LivePtiloArtwork } from "../src/ptiloBackend";
import {
  FOLLOWING_RETRY_COOLDOWN_MS,
  K_FOLLOWING_QUICK_BAR_MODE_KEY,
  extractFollowingActiveArtists,
  groupArtworksByTimeBucket,
  isNovelArtwork,
  persistFollowingQuickBarMode,
  useFollowingPalette,
  type PtiloFollowingArtistSummary,
  type PtiloFollowingDataStatus,
  type PtiloFollowingLayoutMode,
  type PtiloFollowingMediaLens,
  type PtiloFollowingPageProps,
  type PtiloFollowingQuickBarMode,
  type PtiloFollowingRestrict,
  type PtiloFollowingSortOrder,
  type PtiloRecommendedArtistCardData,
} from "./ptilo_following_page_shared";
import { FollowingHeaderBar } from "./ptilo_following_page_header";
import {
  FollowingArtistRail,
  FollowingRecommendedStrip,
  FollowingToolbarRow,
} from "./ptilo_following_page_sections";
import { FollowingFeedStream } from "./ptilo_following_page_feed";
import {
  FollowingFilterSheetHost,
  FollowingLoadMoreButton,
  FollowingQuickBarSheetHost,
  buildFollowingFilterSummary,
  executeFollowingFeedFetch,
  queryFollowingFeed,
  groupFollowingByArtist,
  resolveFollowingDataStatus,
} from "./ptilo_following_page_views";

export {
  FOLLOWING_RETRY_COOLDOWN_MS,
  K_FOLLOWING_QUICK_BAR_MODE_KEY,
  extractFollowingActiveArtists,
  groupArtworksByTimeBucket,
  persistFollowingQuickBarMode,
  type PtiloFollowingArtistSummary,
  type PtiloFollowingDataStatus,
  type PtiloFollowingLayoutMode,
  type PtiloFollowingMediaLens,
  type PtiloFollowingPageProps,
  type PtiloFollowingQuickBarMode,
  type PtiloFollowingRestrict,
  type PtiloFollowingSortOrder,
  type PtiloRecommendedArtistCardData,
};

const recommendedArtistsSessionCache = new Map<number, readonly PtiloRecommendedArtistCardData[]>();

function PtiloFollowingPageInner(props: PtiloFollowingPageProps) {
  const material = SystemMaterial();
  const chrome = SiteChrome();
  const isDark = () =>
    props.isDark ? props.isDark() : props.sharedStore ? props.sharedStore.isDark() : true;
  const pageWidth = signal(0);
  const width = () => pageWidth() || props.viewportWidth?.() || 1180;
  const isCompact = () => width() < 600;
  const pal = useFollowingPalette();

  const restrict = signal<PtiloFollowingRestrict>(props.initialRestrict ?? "all");
  const mediaLens = signal<PtiloFollowingMediaLens>(props.initialMediaLens ?? "all");
  const cardConfig = computed(() => props.sharedStore?.cardDensityConfig() ?? null);
  const fallbackStore: FeedDensityStorePort = {
    stringValue: (_k, f) => f,
    boolValue: (_k, f) => f,
    numberValue: (_k, f) => f,
    setSettingValue: async () => {},
  };
  const densityCrux = createFeedDensityCruxController(props.sharedStore ?? fallbackStore, {
    destination: "following",
  });
  if (props.initialLayoutMode) {
    densityCrux.setLayoutMode(props.initialLayoutMode);
  }
  const showDensityPopover = signal(false);
  const layoutMode = (): PtiloFollowingLayoutMode =>
    densityCrux.effectiveLayoutMode() === "stream" ? "stream" : "masonry";
  const sortOrder = signal<PtiloFollowingSortOrder>("newest");
  const selectedArtistId = signal<string | null>(props.initialSelectedArtistId ?? null);
  const groupByArtist = signal(props.initialGroupByArtist ?? false);
  const hideBookmarked = signal(props.initialHideBookmarked ?? false);
  const hideAi = signal(props.initialHideAi ?? false);
  const quickBarMode = signal<PtiloFollowingQuickBarMode>(
    props.initialQuickBarMode ?? "groupAndArtists",
  );
  const filterSheetOpen = signal(props.initialFilterSheetOpen ?? false);
  const quickBarSheetOpen = signal(false);
  const showRecommended = signal(props.initialShowRecommended ?? true);
  const isReordering = signal(false);

  const internalLoading = signal(false);
  const internalError = signal<string | null>(null);
  const quickBarSaveError = signal<string | null>(null);
  const fetchedItems = signal<readonly LivePtiloArtwork[]>([]);
  const fetchedSource = signal<"live" | "walkthrough" | null>(null);

  const sourceItems = (): readonly LivePtiloArtwork[] =>
    props.items !== undefined ? props.items : fetchedItems();
  const isLoading = () => (props.loading ? props.loading() : internalLoading());
  const errorMessage = () => (props.error ? props.error() : internalError());
  const bookmarkedSet = computed(() => new Set(props.bookmarkedIds?.() ?? []));

  let bootedFetch = false;
  const lastRetryAtMs = signal<number>(0);
  const triggerBackendFetch = (nextRestrict: PtiloFollowingRestrict) => {
    if (errorMessage() !== null) {
      const now = Date.now();
      if (now - lastRetryAtMs() < FOLLOWING_RETRY_COOLDOWN_MS) return;
      lastRetryAtMs.set(now);
    }
    if (props.onRefresh) {
      props.onRefresh(nextRestrict);
      return;
    }
    if (props.items !== undefined) return;
    internalLoading.set(true);
    internalError.set(null);

    const stringFallbackCovers = (props.fallbackCovers ?? []).filter(
      (cover): cover is string => typeof cover === "string",
    );
    void executeFollowingFeedFetch(nextRestrict, stringFallbackCovers)
      .then((res) => {
        fetchedItems.set(res.items);
        fetchedSource.set(res.source);
      })
      .catch((err) => {
        internalError.set(
          err instanceof Error ? err.message : String(err || tr("following.load_failed")),
        );
      })
      .finally(() => internalLoading.set(false));
  };

  if (props.items === undefined && !bootedFetch) {
    bootedFetch = true;
    triggerBackendFetch(restrict());
  }

  const allItems = () => sourceItems();
  const illustItems = computed(() => allItems().filter((a) => !isNovelArtwork(a)));
  const novelItems = computed(() => allItems().filter((a) => isNovelArtwork(a)));
  const lensItems = computed(() =>
    mediaLens() === "novel" ? novelItems() : mediaLens() === "illust" ? illustItems() : allItems());

  // Header counts, filters and the feed share the same Rust timeline queries.
  const noExclusions = new Set<string>();
  const timeline = computed(() =>
    queryFollowingFeed({
      items: lensItems(),
      selectedArtistId: selectedArtistId(),
      bookmarkedSet: hideBookmarked() ? bookmarkedSet() : noExclusions,
      hideBookmarked: hideBookmarked(),
      hideAi: hideAi(),
      sortOrder: sortOrder(),
    }, props.nowIso));
  const filteredItems = () => timeline().items;
  const activeArtists = computed(() =>
    extractFollowingActiveArtists(lensItems(), props.artistAvatars, timeline().result));

  const dataStatus = (): PtiloFollowingDataStatus =>
    resolveFollowingDataStatus({
      isLoading: isLoading(),
      errorMessage: errorMessage(),
      filteredCount: filteredItems().length,
      hasControlledItems: props.items !== undefined,
      dataSource: props.dataSource,
      fetchedSource: fetchedSource(),
    });

  const timeBuckets = computed(() => groupArtworksByTimeBucket(filteredItems(), props.nowIso, timeline().result));
  const groupedByArtistEntries = computed(() => groupFollowingByArtist(filteredItems(), timeline().result));
  const filterSummary = () =>
    buildFollowingFilterSummary({
      restrict: restrict(),
      selectedArtistId: selectedArtistId(),
      activeArtists: activeArtists(),
      groupByArtist: groupByArtist(),
      hideBookmarked: hideBookmarked(),
      hideAi: hideAi(),
    });

  const hasActiveFilters = () =>
    restrict() !== "all" ||
    mediaLens() !== "all" ||
    sortOrder() !== "newest" ||
    selectedArtistId() !== null ||
    groupByArtist() ||
    hideBookmarked() ||
    hideAi();

  const resetAllFilters = () => {
    restrict.set("all");
    mediaLens.set("all");
    sortOrder.set("newest");
    selectedArtistId.set(null);
    groupByArtist.set(false);
    hideBookmarked.set(false);
    hideAi.set(false);
  };

  const handleSelectMediaLens = (nextLens: PtiloFollowingMediaLens) => {
    if (mediaLens() === nextLens) return;
    mediaLens.set(nextLens);
    const currentArtist = selectedArtistId();
    if (currentArtist) {
      const stillPresent = activeArtists().some(
        (artist) => artist.id === currentArtist,
      );
      if (!stillPresent) {
        selectedArtistId.set(null);
      }
    }
  };

  const handleSelectRestrict = (next: PtiloFollowingRestrict) => {
    if (restrict() === next) return;
    restrict.set(next);
    triggerBackendFetch(next);
  };

  const resolveQuickReviewHandler = (): (() => void) | undefined => {
    if (props.onOpenQuickReview) return props.onOpenQuickReview;
    const first = filteredItems()[0];
    if (first && props.onOpenDetail) return () => props.onOpenDetail?.(first);
    return undefined;
  };

  const handleSelectQuickBarMode = (mode: PtiloFollowingQuickBarMode) => {
    quickBarMode.set(mode);
    void persistFollowingQuickBarMode(props.sharedStore, mode, (msg) => {
      quickBarSaveError.set(msg);
    });
  };

  const hPad = () => (isCompact() ? 12 : 24);
  const gap = () => (isCompact() ? 8 : 12);
  const densityView = () => densityCrux.view();
  const gridSpacing = () =>
    resolvePtiloGridSpacing(densityView().grid_spacing_dp ?? gap());
  const cornerRadius = () => densityView().corner_radius_dp ?? cardConfig()?.cornerRadiusDp ?? 8;
  const cardMinWidth = () => densityView().masonry_min_width_dp ?? 210;
  const densityOffset = () => densityView().density_offset ?? 0;
  const aspectMode = () => densityView().aspect_mode ?? "masonry";
  const infoStyle = () => densityView().info_style ?? "overlay";
  const showTags = () => densityView().card_show_tags ?? true;
  const showAiBadge = () => cardConfig()?.cardShowAiBadge ?? true;
  const enableMultiCarousel = () => densityView().masonry_multi_image_carousel ?? true;
  const initialCachedArtists = () => {
    const id = props.accountId?.() ?? 0;
    return id > 0 ? (recommendedArtistsSessionCache.get(id) ?? []) : [];
  };
  const artists = signal<readonly PtiloRecommendedArtistCardData[]>(initialCachedArtists());
  const recommendationError = signal("");
  let request = 0;
  cleanup(() => { ++request; });
  effect(() => {
    const accountId = props.accountId?.() ?? 0;
    const current = ++request;
    recommendationError.set("");
    if (!accountId || props.recommendedArtists) {
      artists.set([]);
      return;
    }
    const onEnter = props.sharedStore?.recommendedArtistsRefreshOnEnter() ?? false;
    const cached = recommendedArtistsSessionCache.get(accountId);
    if (cached && cached.length > 0) {
      artists.set(cached);
      if (!onEnter) return;
    } else {
      artists.set([]);
    }
    void fetchAuxiliaryRecommendations("artist", { accountId, onEnter }).then(items => {
      if (current !== request) return;
      const mapped = items.flatMap(item => {
        const name = item.name ?? item.authorName;
        if (!item.id || !name) return [];
        return [{ id: String(item.id), name, followed: item.isFollowed,
          avatarUrl: item.avatarUrl ?? item.authorAvatarUrl,
          previews: (item.works ?? []).flatMap(w => w.previewUrl ? [w.previewUrl] : []) }];
      });
      if (mapped.length > 0) recommendedArtistsSessionCache.set(accountId, mapped);
      artists.set(mapped);
      for (const artist of mapped) {
        const avatar = artist.avatarUrl;
        if (typeof avatar === "string" && avatar.startsWith("http")) {
          void resolveCachedImageUrl(avatar).then(localUri => {
            if (!localUri || current !== request) return;
            artists.update(list => list.map(a => a.id === artist.id ? { ...a, avatarUrl: localUri } : a));
          });
        }
        for (const rawPreview of artist.previews) {
          if (typeof rawPreview === "string" && rawPreview.startsWith("http")) {
            void resolveCachedImageUrl(rawPreview).then(localUri => {
              if (!localUri || current !== request) return;
              artists.update(list => list.map(a => a.id === artist.id
                ? { ...a, previews: a.previews.map(p => p === rawPreview ? localUri : p) }
                : a));
            });
          }
        }
      }
    }).catch(e => { if (current === request) recommendationError.set(String(e)); });
  });
  const recommended = () => props.recommendedArtists ?? artists();
  const pendingFollow = new Set<string>();
  const toggleArtist = async (id: string) => {
    const item = artists().find(a => a.id === id);
    if (!item || pendingFollow.has(id)) return;
    const current = request;
    pendingFollow.add(id);
    try {
      await setFollow(Number(id), !item.followed);
      if (current === request) artists.update(list => list.map(a => a.id === id ? { ...a, followed: !item.followed } : a));
    } catch (e) {
      if (current === request) recommendationError.set(String(e));
    } finally { pendingFollow.delete(id); }
  };
  const headerBadgeText = () =>
    props.unreadCountText ?? (activeArtists().length > 0 ? String(activeArtists().length) : null);
  const headerAccountInitial = () =>
    props.accountInitial ?? (props.authenticated === false ? tr("following.guest_initial") : "");

  const title = () => (
    <FollowingHeaderBar
      pal={pal}
      isCompact={isCompact}
      zoneConfig={() => props.sharedStore?.resolveTopBarConfigForPage("following")}
      mediaLens={mediaLens}
      allCount={() => allItems().length}
      illustCount={() => illustItems().length}
      novelCount={() => novelItems().length}
      dataStatus={dataStatus}
      headerAccountInitial={headerAccountInitial}
      headerBadgeText={headerBadgeText}
      topBarBubble={props.topBarBubble}
      onBack={props.onBack}
      onSelectMediaLens={handleSelectMediaLens}
      onOpenQuickReview={resolveQuickReviewHandler()}
      isReordering={isReordering}
      onToggleReorder={() => isReordering.update((v) => !v)}
      onOpenSearch={props.onOpenSearch}
      onOpenSettings={props.onOpenSettings}
      onOpenTopBarCustomizer={props.onOpenTopBarCustomizer}
      onRefresh={() => triggerBackendFetch(restrict())}
      onOpenFilterSheet={() => filterSheetOpen.set(true)}
    />
  );

  return (
    <View
      testID="ptilo-following-page"
      onLayout={({ bounds }) => pageWidth.set(bounds.size.width)}
      accessibilityLabel={tr("following.page_a11y")}
      class="flex-1 relative"
      style={{ backgroundColor: material.content(pal().canvas), minWidth: 0 }}
    >
      {chrome ? <SiteTitle>
        <View style={{ paddingHorizontal: hPad(), paddingTop: 10 }}>{title()}</View>
      </SiteTitle> : null}
      <SiteScroll class="flex-1">
          <PageTopBoard page="following" hideTriggerWhenEmpty={true} />
        <View
          style={{
            minWidth: 0,
            paddingLeft: hPad(),
            paddingRight: hPad(),
            paddingTop: chrome ? gap() : isCompact() ? 42 : 12,
            paddingBottom: chrome ? 24 : isCompact()
              ? resolveMobileBottomPadding(props.safeAreaBottom, { fallback: 108 })
              : 88,
            gap: gap(),
          }}
        >
          {!chrome ? <SiteTitle>{title()}</SiteTitle> : null}
          <FollowingToolbarRow
            pal={pal}
            isCompact={isCompact}
            filterSummary={filterSummary}
            hasActiveFilters={hasActiveFilters}
            quickBarMode={quickBarMode}
            groupByArtist={groupByArtist}
            hideBookmarked={hideBookmarked}
            hideAi={hideAi}
            restrict={restrict}
            sortOrder={sortOrder}
            layoutMode={layoutMode}
            onToggleFilterSheet={() => filterSheetOpen.update((v) => !v)}
            onOpenFilterSheet={() => filterSheetOpen.set(true)}
            onToggleGroupByArtist={() => groupByArtist.update((v) => !v)}
            onToggleHideBookmarked={() => hideBookmarked.update((v) => !v)}
            onToggleHideAi={() => hideAi.update((v) => !v)}
            onSelectRestrict={handleSelectRestrict}
            onToggleQuickBarSheet={() => quickBarSheetOpen.update((v) => !v)}
            onToggleSortOrder={() =>
              sortOrder.update((s) => (s === "newest" ? "popular" : "newest"))
            }
            onToggleLayoutMode={() => showDensityPopover.update((v) => !v)}
          />
          {recommendationError() ? <Text style={{ color: pal().onSurface }}>{recommendationError()}</Text> : null}
          {recommended().length > 0 ? (
            !isReordering() ? (
              <FollowingRecommendedStrip
                pal={pal}
                isCompact={isCompact}
                recommended={recommended}
                previewCount={() => props.sharedStore?.numberValue("cards.recommendedArtistPreviewCount", 6) ?? 6}
                showRecommended={showRecommended}
                onToggleShowRecommended={() => showRecommended.update((v) => !v)}
                onOpenRecommendedArtists={props.onOpenRecommendedArtists}
                onOpenArtist={props.onOpenArtist}
                onToggleFollowArtist={props.onToggleFollowArtist ?? toggleArtist}
              />
            ) : (
              <FreyaWidgetBoard
                boardKey="following"
                defaults={DEFAULT_FOLLOWING_WIDGET_PLACEMENTS}
                editing={isReordering}
                toggleEditing={() => isReordering.update((v) => !v)}
                flexibleHeight={true}
                selfShelled={() => true}
                render={() => (
                  <FollowingRecommendedStrip
                    pal={pal}
                    isCompact={isCompact}
                    recommended={recommended}
                    previewCount={() => props.sharedStore?.numberValue("cards.recommendedArtistPreviewCount", 6) ?? 6}
                    showRecommended={showRecommended}
                    onToggleShowRecommended={() => showRecommended.update((v) => !v)}
                    onOpenRecommendedArtists={props.onOpenRecommendedArtists}
                    onOpenArtist={props.onOpenArtist}
                    onToggleFollowArtist={props.onToggleFollowArtist ?? toggleArtist}
                  />
                )}
              />
            )
          ) : null}
          {activeArtists().length > 0 ? (
            <FollowingArtistRail
              isCompact={isCompact}
              activeArtists={activeArtists}
              selectedArtistId={selectedArtistId}
              onSelectArtistId={(id) => selectedArtistId.set(id)}
            />
          ) : null}
          <FollowingFeedStream
            pal={pal}
            isDark={isDark}
            isCompact={isCompact}
            contentWidth={() => Math.max(0, pageWidth() - hPad() * 2)}
            gap={gap}
            gridSpacing={gridSpacing}
            cornerRadius={cornerRadius}
            cardMinWidth={cardMinWidth}
            densityOffset={densityOffset}
            aspectMode={aspectMode}
            infoStyle={infoStyle}
            showTags={showTags}
            showAiBadge={showAiBadge}
            enableMultiCarousel={enableMultiCarousel}
            isLoading={isLoading}
            errorMessage={errorMessage}
            filteredItems={filteredItems}
            authenticated={props.authenticated}
            hasActiveFilters={hasActiveFilters}
            groupByArtist={groupByArtist}
            layoutMode={layoutMode}
            bookmarkedSet={bookmarkedSet}
            artistAvatars={props.artistAvatars}
            groupedByArtistEntries={groupedByArtistEntries}
            timeBuckets={timeBuckets}
            onRetry={() => triggerBackendFetch(restrict())}
            onResetFilters={resetAllFilters}
            onOpenDetail={props.onOpenDetail}
            onOpenReader={props.onOpenReader}
            onToggleBookmark={props.onToggleBookmark}
            onOpenArtist={props.onOpenArtist}
          />
          {filteredItems().length > 0 && !errorMessage() && props.onLoadMore ? (
            <FollowingLoadMoreButton
              isLoading={isLoading}
              mediaLens={mediaLens}
              onLoadMore={props.onLoadMore}
            />
          ) : null}
        </View>
      </SiteScroll>
      <PtiloFeedDensityPopover
        testID="following-density-popover"
        open={showDensityPopover}
        onOpenChange={(open) => showDensityPopover.set(open)}
        anchorTop={() => (isCompact() ? 108 : 98)}
        anchorRight={hPad}
        {...bindFeedDensityPanelProps(densityCrux)}
        showTimeline={true}
        showDesktopOnly={!isCompact()}
        showWeightedWall={false}
      />
      <FollowingFilterSheetHost
        pal={pal}
        isCompact={isCompact}
        open={filterSheetOpen}
        hasActiveFilters={hasActiveFilters}
        restrict={restrict}
        groupByArtist={groupByArtist}
        hideBookmarked={hideBookmarked}
        hideAi={hideAi}
        quickBarMode={quickBarMode}
        onDismiss={() => filterSheetOpen.set(false)}
        onResetAllFilters={resetAllFilters}
        onSelectRestrict={handleSelectRestrict}
        onSetGroupByArtist={(v) => groupByArtist.set(v)}
        onSetHideBookmarked={(v) => hideBookmarked.set(v)}
        onSetHideAi={(v) => hideAi.set(v)}
        onSelectQuickBarMode={handleSelectQuickBarMode}
      />
      <FollowingQuickBarSheetHost
        pal={pal}
        isCompact={isCompact}
        open={quickBarSheetOpen}
        quickBarMode={quickBarMode}
        quickBarSaveError={quickBarSaveError}
        onSelectQuickBarMode={handleSelectQuickBarMode}
        onDismiss={() => quickBarSheetOpen.set(false)}
      />
    </View>
  );
}

export function PtiloFollowingPage(props: PtiloFollowingPageProps) {
  const isDark = () =>
    props.isDark ? props.isDark() : props.sharedStore ? props.sharedStore.isDark() : true;
  const themeCfg = () => props.sharedStore?.resolveThemeSeedConfig() ?? null;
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
      appearanceOverride={isDark() ? "dark" : "light"}
      containerColor={null}
    >
      <PtiloFollowingPageInner {...props} />
    </VenireExpressiveThemeProvider>
  );
}
