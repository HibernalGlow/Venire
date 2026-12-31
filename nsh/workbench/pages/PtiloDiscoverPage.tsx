import { SiteChrome, SiteScroll, SiteTitle } from "../src/MobileSiteChrome";
import { openUrl } from "nsh";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import { bindDiscoverWidgets, projectDiscoverFeed } from "../src/discoverWidgetSources";
import { PageTopBoard, FreyaWidgetBoard } from "../src/FreyaWidgetBoard";
import { DEFAULT_DISCOVER_WIDGET_PLACEMENTS } from "../../packages/venire-ui/src/components/widget_board";
/** Standalone Ptilo 「发现 (Discover)」 page (NSH 0.11 + `nsh-m3@0.3.3` + Batch 2 Expressive). */

import { computed, Scroll, signal, Text, View } from "nsh";
import { Button, ButtonGroup, ButtonGroupItem, Chip } from "nsh-m3";
import {
  VENIRE_SHAPE_TOKENS,
  VenireExpressiveThemeProvider,
  VenireSuperellipseSurface,
  type VenirePalettePreset,
} from "../../packages/venire-ui/src/components/expressive";
import { resolveMobileBottomPadding } from "../../packages/venire-ui/src/components/mobile/VenireEnergyFloatingDock";
import type { LivePtiloArtwork } from "../src/ptiloBackend";
import {
  DISCOVER_REFRESH_THROTTLE_MS,
  DISCOVER_RETRY_COOLDOWN_MS,
  DiscoverIcon,
  PTILO_DISCOVER_CHANNELS,
  PTILO_DISCOVER_RANKING_PERIODS,
  PTILO_SHAFT_RANK_CHANNELS,
  useDiscoverSemanticPalette,
  type PtiloDiscoverChannel,
  type PtiloDiscoverGlyphName,
  type PtiloDiscoverMediaLens,
  type PtiloDiscoverPageProps,
  type PtiloDiscoverRankingPeriod,
  type PtiloDiscoverSpotlightArticle,
  type PtiloShaftArtistRankPreview,
  type PtiloShaftRankChannelId,
  type PtiloShaftRankEntry,
} from "./ptilo_discover_page_shared";
import {
  DiscoverBentoSkeleton,
  DiscoverEmptyState,
  DiscoverErrorBanner,
  DiscoverHeaderBar,
} from "./ptilo_discover_page_helpers";
import {
  DiscoverHottestHeroBento,
  DiscoverLatestPulseStrip,
  DiscoverMonthlyCuratedBento,
} from "./ptilo_discover_page_bento";
import {
  DiscoverHotTagsShelf,
  DiscoverPixivisionShelf,
  DiscoverShaftRanksBento,
} from "./ptilo_discover_page_shelves";
import {
  DiscoverShaftRankBoardView,
  DiscoverSubChannelView,
} from "./ptilo_discover_page_views";

export {
  DISCOVER_REFRESH_THROTTLE_MS,
  DISCOVER_RETRY_COOLDOWN_MS,
  PTILO_DISCOVER_CHANNELS,
  PTILO_DISCOVER_RANKING_PERIODS,
  PTILO_SHAFT_RANK_CHANNELS,
  type PtiloDiscoverChannel,
  type PtiloDiscoverGlyphName,
  type PtiloDiscoverMediaLens,
  type PtiloDiscoverPageProps,
  type PtiloDiscoverRankingPeriod,
  type PtiloDiscoverSpotlightArticle,
  type PtiloShaftArtistRankPreview,
  type PtiloShaftRankChannelId,
  type PtiloShaftRankEntry,
};

// ---------------------------------------------------------------------------
// Category & Media Lens Filtering Helpers (aligned with Flutter discover)
// ---------------------------------------------------------------------------

const DISCOVER_MEDIA_LENSES: readonly {
  readonly id: PtiloDiscoverMediaLens;
  readonly label: string;
}[] = [
  { id: "all", get label() { return tr("common.all"); } },
  { id: "illust", get label() { return tr("recommend.lens_illust_manga"); } },
  { id: "novel", get label() { return tr("recommend.lens_novel"); } },
];

function PtiloDiscoverPageInner(props: PtiloDiscoverPageProps) {
  const chrome = SiteChrome();
  const measuredWidth = signal(1200);
  const subChannel = signal<PtiloDiscoverChannel | null>(props.initialSubChannel ?? null);
  const rankingPeriod = signal<PtiloDiscoverRankingPeriod>("day");
  const mediaLens = signal<PtiloDiscoverMediaLens>("all");
  const isEditing = signal<boolean>(props.initialEditing ?? false);
  const moreMenuOpen = signal<boolean>(false);
  const shaftChannel = signal<PtiloShaftRankChannelId | null>(props.initialShaftChannel ?? null);
  const live = props.liveAccount ? bindDiscoverWidgets(props.liveAccount, rankingPeriod, shaftChannel, subChannel) : null;
  const refreshing = signal<boolean>(false);
  const localError = signal<string | null>(null);
  const lastRefreshAtMs = signal<number>(0);
  const lastRetryAtMs = signal<number>(0);

  const resolvedLoading = () =>
    refreshing() || (live?.loading() && allFeedsEmpty()) ||
    (typeof props.isLoading === "function" ? props.isLoading() : Boolean(props.isLoading));
  const resolvedError = () =>
    localError() ?? live?.error() ??
    (typeof props.errorMessage === "function"
      ? props.errorMessage()
      : (props.errorMessage ?? null));

  const handleRefresh = async () => {
    const now = Date.now();
    if (resolvedLoading()) return;
    if (resolvedError() !== null) {
      if (now - lastRetryAtMs() < DISCOVER_RETRY_COOLDOWN_MS) return;
      lastRetryAtMs.set(now);
    } else if (now - lastRefreshAtMs() < DISCOVER_REFRESH_THROTTLE_MS) {
      return;
    }
    if (!props.onRefresh) return;
    lastRefreshAtMs.set(now);
    refreshing.set(true);
    localError.set(null);
    try {
      live?.refresh();
      await props.onRefresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      localError.set(msg || tr("discover.refresh_failed"));
    } finally {
      refreshing.set(false);
    }
  };

  const isDark = () =>
    props.isDark ? props.isDark() : props.sharedStore ? props.sharedStore.isDark() : true;
  const width = () => (props.viewportWidth ? props.viewportWidth() : measuredWidth());
  const isCompact = () => width() < 760;

  const rawHotWorks = () => live?.day() ?? props.hotWorks?.() ?? [];
  const rawMonthlyWorks = () => live?.month() ?? props.monthlyWorks?.() ?? [];
  const rawLatestWorks = () => props.latestWorks?.() ?? [];
  const tags = () => props.trendingTags?.() ?? [];
  const articles = () => live?.spotlight() ?? props.spotlightArticles?.() ?? [];
  const shaftArtists = () => live?.artists() ?? props.shaftArtists?.() ?? [];
  const bookmarkedIds = () => props.bookmarkedIds?.() ?? [];

  const toggleBookmark = (id: string) => {
    const art = rawHotWorks().find(a => a.id === id) ?? rawLatestWorks().find(a => a.id === id);
    props.onToggleBookmark?.(id, art);
  };
  const openArticle = async (a: PtiloDiscoverSpotlightArticle) => {
    if (a.articleUrl && /^https:\/\/(?:www\.)?pixivision\.net\//i.test(a.articleUrl)) {
      try { if ((await openUrl(a.articleUrl)).opened) return; }
      catch (e) { localError.set(String(e)); return; }
    }
    props.onOpenTagSearch?.(a.title);
  };
  const hotWorks = computed(() => projectDiscoverFeed(rawHotWorks(), mediaLens()));
  const monthlyWorks = computed(() => projectDiscoverFeed(rawMonthlyWorks(), mediaLens()));
  const latestWorks = computed(() => projectDiscoverFeed(rawLatestWorks(), mediaLens()));

  const allFeedsEmpty = () =>
    rawHotWorks().length === 0 &&
    rawMonthlyWorks().length === 0 &&
    rawLatestWorks().length === 0 &&
    tags().length === 0 &&
    articles().length === 0;

  const hasAnyFilteredArtwork = () =>
    hotWorks().length > 0 || monthlyWorks().length > 0 || latestWorks().length > 0;

  const isLensEmpty = () =>
    mediaLens() !== "all" &&
    !allFeedsEmpty() &&
    !hasAnyFilteredArtwork();

  const p = useDiscoverSemanticPalette();

  const activeSubItems = computed(() => {
    const ch = subChannel();
    if (!ch) return [];
    if (ch === "latest") return latestWorks();
    if (live) return projectDiscoverFeed(live.selected(), mediaLens());
    // A host without the live service may supply day and month lists. Never
    // fabricate a weekly, original or rookie ranking from unrelated sources.
    if (ch === "ranking") return rankingPeriod() === "month" ? monthlyWorks() : rankingPeriod() === "day" ? hotWorks() : [];
    return projectDiscoverFeed([...rawHotWorks(), ...rawLatestWorks(), ...rawMonthlyWorks()], mediaLens(), ch === "following");
  });

  const activeLensLabel = () =>
    DISCOVER_MEDIA_LENSES.find((lens) => lens.id === mediaLens())?.label ?? tr("common.all");

  const title = () => (
    <View
      style={{
        paddingTop: isCompact() ? 2 : 0,
        paddingBottom: 2,
        paddingRight: isCompact() ? 0 : 2,
      }}
    >
      <DiscoverHeaderBar
        compact={isCompact()}
        isEditing={isEditing}
        isRefreshing={resolvedLoading}
        moreMenuOpen={moreMenuOpen}
        onMoreOpenChange={(open) => moreMenuOpen.set(open)}
        onOpenMore={props.onOpenMore}
        onToggleEdit={() => isEditing.update((v) => !v)}
        onOpenRanking={() => {
          rankingPeriod.set("day");
          subChannel.set("ranking");
        }}
        onOpenLatest={() => subChannel.set("latest")}
        onOpenShaft={() => shaftChannel.set("artistTotal")}
        onOpenSearch={props.onOpenSearch}
        onRefresh={handleRefresh}
        onOpenSettings={props.onOpenSettings}
        onOpenTopBarCustomizer={props.onOpenTopBarCustomizer}
      />
    </View>
  );

  return (
    <View
      testID="ptilo-discover-page"
      accessibilityLabel={tr("discover.page_label")}
      class="flex-1 flex-col"
      style={{ backgroundColor: p().canvas }}
      onLayout={(e) => {
        if (e.bounds.size.width > 0 && Math.abs(e.bounds.size.width - measuredWidth()) > 4) {
          measuredWidth.set(e.bounds.size.width);
        }
      }}
    >
      {shaftChannel() ? (
        <DiscoverShaftRankBoardView
          activeChannel={shaftChannel()!}
          artists={shaftArtists()}
          account={props.liveAccount}
          onOpenDetail={props.onOpenDetail}
          onOpenReader={props.onOpenReader}
          isDark={isDark}
          onBack={() => shaftChannel.set(null)}
          onSelectChannel={(ch) => shaftChannel.set(ch)}
          onOpenArtist={props.onOpenArtist}
        />
      ) : subChannel() ? (
        <DiscoverSubChannelView
          channel={subChannel()!}
          rankingPeriod={rankingPeriod}
          mediaLens={mediaLens}
          items={activeSubItems()}
          loading={subChannel() === "latest" ? resolvedLoading() : live?.selectedLoading()}
          error={subChannel() === "latest" ? props.errorMessage && (typeof props.errorMessage === "function" ? props.errorMessage() : props.errorMessage) : live?.selectedError()}
          retry={subChannel() === "latest" ? handleRefresh : live?.retrySelected}
          isDark={isDark}
          compact={isCompact()}
          onBack={() => subChannel.set(null)}
          onSelectChannel={(ch) => subChannel.set(ch)}
          onSelectPeriod={(period) => rankingPeriod.set(period)}
          onSelectLens={(lens) => mediaLens.set(lens)}
          onOpenDetail={props.onOpenDetail}
          onOpenReader={props.onOpenReader}
        />
      ) : (
        <>
        {chrome ? <SiteTitle>
          <View style={{ paddingHorizontal: 14, paddingTop: 10 }}>{title()}</View>
        </SiteTitle> : null}
        <SiteScroll class="flex-1" accessibilityLabel={tr("discover.main_list_label")}>
          <PageTopBoard page="discover" />
          <View
            class="flex-col"
            style={{
              paddingHorizontal: isCompact() ? 14 : 22,
              paddingTop: isCompact() ? 10 : 14,
              paddingBottom: chrome ? 24 : isCompact() ? resolveMobileBottomPadding(props.safeAreaBottom) : 32,
              gap: isCompact() ? 14 : 18,
            }}
          >
            {!chrome ? title() : null}

            {/* Category Filter & Channel Quick-Switch Strip */}
            <Scroll horizontal={true} accessibilityLabel={tr("discover.filter_strip_label")}>
              <View class="flex-row items-center" style={{ gap: 8 }}>
                <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
                  {DISCOVER_MEDIA_LENSES.map((lens) => (
                    <ButtonGroupItem
                      testID={`discover-lens-chip-${lens.id}`}
                      label={lens.label}
                      selected={mediaLens() === lens.id}
                      accessibilityLabel={tr("discover.lens_filter_a11y", { label: lens.label })}
                      accessibilityState={{ selected: mediaLens() === lens.id }}
                      onPress={() => mediaLens.set(lens.id)}
                    />
                  ))}
                </ButtonGroup>
                <View
                  style={{
                    width: 1,
                    height: 18,
                    backgroundColor: p().outlineHairline,
                    marginHorizontal: 2,
                  }}
                />
                {PTILO_DISCOVER_CHANNELS.map((ch) => (
                  <Chip
                    variant="assist"
                    testID={`discover-channel-chip-${ch.id}`}
                    label={ch.label}
                    accessibilityLabel={tr("discover.channel_enter_a11y", { label: ch.label })}
                    onPress={() => {
                      if (ch.id === "ranking") rankingPeriod.set("day");
                      subChannel.set(ch.id);
                    }}
                  />
                ))}
              </View>
            </Scroll>



            {resolvedError() ? (
              <DiscoverErrorBanner
                message={`${resolvedError()}`}
                isLoading={resolvedLoading()}
                canRefresh={Boolean(props.onRefresh)}
                onRefresh={handleRefresh}
              />
            ) : null}

            {resolvedLoading() && allFeedsEmpty() ? (
              <DiscoverBentoSkeleton compact={isCompact()} />
            ) : null}

            {!resolvedLoading() && allFeedsEmpty() ? (
              <DiscoverEmptyState
                isLoading={resolvedLoading()}
                canRefresh={Boolean(props.onRefresh)}
                onRefresh={handleRefresh}
                onOpenSearch={props.onOpenSearch}
              />
            ) : null}

            {!resolvedLoading() && isLensEmpty() ? (
              <View
                testID="discover-filtered-empty-state"
                accessibilityLabel={tr("discover.lens_empty_a11y", { label: activeLensLabel() })}
              >
                <VenireSuperellipseSurface
                  radius={VENIRE_SHAPE_TOKENS.extraLarge}
                  fillColor={p().surfaceLow}
                  borderColor={p().outlineHairline}
                  borderWidth={1}
                  class="flex-col items-center justify-center"
                  style={{ paddingHorizontal: 20, paddingVertical: 28, gap: 10 }}
                >
                  <DiscoverIcon name="compass" size={26} color="onSurfaceVariant" />
                  <Text style={{ fontSize: 14.5, fontWeight: "800", color: p().onSurface }}>
                    {tr("discover.lens_empty_title", { label: activeLensLabel() })}
                  </Text>
                  <Text style={{ fontSize: 12, color: p().onSurfaceVariant }}>
                    {tr("discover.lens_empty_body")}
                  </Text>
                  <View class="flex-row items-center" style={{ gap: 8, marginTop: 4 }}>
                    <Button
                      variant="tonal"
                      size="small"
                      label={tr("following.reset_filters")}
                      accessibilityLabel={tr("discover.lens_reset_a11y")}
                      onPress={() => mediaLens.set("all")}
                    />
                    {props.onOpenSearch ? (
                      <Button
                        variant="outlined"
                        size="small"
                        label={tr("recommend.go_search")}
                        accessibilityLabel={tr("discover.go_search_a11y")}
                        onPress={() => props.onOpenSearch?.()}
                      />
                    ) : null}
                  </View>
                </VenireSuperellipseSurface>
              </View>
            ) : null}

            {!allFeedsEmpty() || isEditing() ? (
              <FreyaWidgetBoard boardKey="discover" defaults={DEFAULT_DISCOVER_WIDGET_PLACEMENTS}
                cellHeight={isCompact() ? 168 : 188} editing={isEditing} toggleEditing={() => isEditing.update(v => !v)}
                render={scope => {
                  switch (scope.id) {
                    case "hottest": return <DiscoverHottestHeroBento
                    items={hotWorks()}
                    isDark={isDark}
                    height={Math.max(80, scope.heightDp - 12)}
                    compact={scope.widthDp < 480}
                    isEditing={false}
                    bookmarkedIds={bookmarkedIds}
                    onOpenDetail={props.onOpenDetail}
                    onOpenReader={props.onOpenReader}
                    onToggleBookmark={props.onToggleBookmark ? toggleBookmark : undefined}
                    onOpenRanking={() => {
                      rankingPeriod.set("day");
                      subChannel.set("ranking");
                    }}
                  />;
                    case "hot_tags": return <DiscoverHotTagsShelf
                    tags={tags()}
                    isDark={isDark}
                    compact={scope.widthDp < 480}
                    isEditing={false}
                    onOpenTag={props.onOpenTagSearch}
                    onOpenAll={props.onOpenSearch}
                  />;
                    case "latest": return <DiscoverLatestPulseStrip
                    items={latestWorks()}
                    isDark={isDark}
                    compact={scope.widthDp < 480}
                    isEditing={false}
                    bookmarkedIds={bookmarkedIds}
                    onOpenDetail={props.onOpenDetail}
                    onOpenReader={props.onOpenReader}
                    onToggleBookmark={props.onToggleBookmark ? toggleBookmark : undefined}
                    onOpenLatest={() => subChannel.set("latest")}
                  />;
                    case "monthly": return <DiscoverMonthlyCuratedBento
                    items={monthlyWorks()}
                    isDark={isDark}
                    height={Math.max(80, scope.heightDp - 12)}
                    isEditing={false}
                    onOpenDetail={props.onOpenDetail}
                    onOpenReader={props.onOpenReader}
                    onOpenMonthly={() => {
                      rankingPeriod.set("month");
                      subChannel.set("ranking");
                    }}
                  />;
                    case "pixivision": return <DiscoverPixivisionShelf
                    articles={articles()}
                    isDark={isDark}
                    height={Math.max(80, scope.heightDp - 12)}
                    isEditing={false}
                    onOpenArticle={a => void openArticle(a)}
                  />;
                    case "shaft_ranks": return <DiscoverShaftRanksBento
                    isDark={isDark}
                    isEditing={false}
                    onOpenChannel={(ch) => shaftChannel.set(ch)}
                  />;
                    default: return null;
                  }
                }} />
            ) : null}
          </View>
        </SiteScroll>
        </>
      )}
    </View>
  );
}

export function PtiloDiscoverPage(props: PtiloDiscoverPageProps) {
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
    >
      <PtiloDiscoverPageInner {...props} />
    </VenireExpressiveThemeProvider>
  );
}
