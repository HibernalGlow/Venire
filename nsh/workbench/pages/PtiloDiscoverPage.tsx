/** Standalone Ptilo 「发现 (Discover)」 page (NSH 0.11 + `nsh-m3@0.3.3` + Batch 2 Expressive). */

import { Scroll, signal, Text, View } from "nsh";
import { Button, Chip } from "nsh-m3";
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
  DiscoverEditBanner,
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
  { id: "all", label: "全部" },
  { id: "illust", label: "插画·漫画" },
  { id: "novel", label: "小说" },
];

function isNovelArtwork(art: LivePtiloArtwork): boolean {
  const src = art.sourceLabel.toLowerCase();
  if (src.includes("novel") || src.includes("小说")) return true;
  return (art.tags ?? []).some((tag) => {
    const name = tag.name.toLowerCase();
    return name === "novel" || name === "小说" || name === "小説";
  });
}

function isOriginalArtwork(art: LivePtiloArtwork): boolean {
  return (art.tags ?? []).some((tag) => {
    const name = tag.name.toLowerCase();
    return name === "original" || name === "原创" || name === "オリジナル";
  });
}

function matchesMediaLens(art: LivePtiloArtwork, lens: PtiloDiscoverMediaLens): boolean {
  if (lens === "all") return true;
  const novel = isNovelArtwork(art);
  return lens === "novel" ? novel : !novel;
}

function dedupeArtworks(lists: readonly (readonly LivePtiloArtwork[])[]): LivePtiloArtwork[] {
  const seen = new Set<string>();
  const out: LivePtiloArtwork[] = [];
  for (const list of lists) {
    for (const item of list) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      out.push(item);
    }
  }
  return out;
}

function resolveRankingItems(
  period: PtiloDiscoverRankingPeriod,
  hot: readonly LivePtiloArtwork[],
  monthly: readonly LivePtiloArtwork[],
  latest: readonly LivePtiloArtwork[],
): readonly LivePtiloArtwork[] {
  if (period === "month") return monthly;
  if (period === "week") {
    return dedupeArtworks([hot, monthly]).sort((a, b) => b.bookmarkCount - a.bookmarkCount);
  }
  if (period === "original") {
    return dedupeArtworks([hot, monthly, latest]).filter(isOriginalArtwork);
  }
  if (period === "rookie") {
    return dedupeArtworks([latest, hot]).filter((art) => !art.isAi);
  }
  return hot;
}

// ---------------------------------------------------------------------------
// Main Export: PtiloDiscoverPage
// ---------------------------------------------------------------------------

function PtiloDiscoverPageInner(props: PtiloDiscoverPageProps) {
  const measuredWidth = signal(1200);
  const subChannel = signal<PtiloDiscoverChannel | null>(props.initialSubChannel ?? null);
  const rankingPeriod = signal<PtiloDiscoverRankingPeriod>("day");
  const mediaLens = signal<PtiloDiscoverMediaLens>("all");
  const isEditing = signal<boolean>(props.initialEditing ?? false);
  const moreMenuOpen = signal<boolean>(false);
  const shaftChannel = signal<PtiloShaftRankChannelId | null>(props.initialShaftChannel ?? null);
  const refreshing = signal<boolean>(false);
  const localError = signal<string | null>(null);
  const lastRefreshAtMs = signal<number>(0);
  const lastRetryAtMs = signal<number>(0);

  const resolvedLoading = () =>
    refreshing() ||
    (typeof props.isLoading === "function" ? props.isLoading() : Boolean(props.isLoading));
  const resolvedError = () =>
    localError() ??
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
      await props.onRefresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      localError.set(msg || "发现页刷新失败，请检查网络后重试");
    } finally {
      refreshing.set(false);
    }
  };

  const isDark = () =>
    props.isDark ? props.isDark() : props.sharedStore ? props.sharedStore.isDark() : true;
  const width = () => (props.viewportWidth ? props.viewportWidth() : measuredWidth());
  const isCompact = () => width() < 760;

  const rawHotWorks = () => props.hotWorks?.() ?? [];
  const rawMonthlyWorks = () => props.monthlyWorks?.() ?? [];
  const rawLatestWorks = () => props.latestWorks?.() ?? [];
  const tags = () => props.trendingTags?.() ?? [];
  const articles = () => props.spotlightArticles?.() ?? [];
  const shaftArtists = () => props.shaftArtists?.() ?? [];
  const bookmarkedIds = () => props.bookmarkedIds?.() ?? [];

  const hotWorks = () => rawHotWorks().filter((art) => matchesMediaLens(art, mediaLens()));
  const monthlyWorks = () => rawMonthlyWorks().filter((art) => matchesMediaLens(art, mediaLens()));
  const latestWorks = () => rawLatestWorks().filter((art) => matchesMediaLens(art, mediaLens()));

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

  const activeSubItems = (): readonly LivePtiloArtwork[] => {
    const ch = subChannel();
    const lens = mediaLens();
    let list: readonly LivePtiloArtwork[];
    if (ch === "ranking") {
      list = resolveRankingItems(rankingPeriod(), rawHotWorks(), rawMonthlyWorks(), rawLatestWorks());
    } else if (ch === "latest") {
      list = rawLatestWorks();
    } else if (ch === "following") {
      list = dedupeArtworks([rawHotWorks(), rawLatestWorks(), rawMonthlyWorks()]).filter(
        (art) => art.authorFollowed || art.artistRelation === "followed",
      );
    } else {
      list = dedupeArtworks([rawHotWorks(), rawLatestWorks()]);
    }
    return list.filter((art) => matchesMediaLens(art, lens));
  };

  const activeLensLabel = () =>
    DISCOVER_MEDIA_LENSES.find((lens) => lens.id === mediaLens())?.label ?? "全部";

  return (
    <View
      testID="ptilo-discover-page"
      accessibilityLabel="Ptilo 发现页"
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
        <Scroll class="flex-1" accessibilityLabel="发现页主内容列表">
          <View
            class="flex-col"
            style={{
              paddingHorizontal: isCompact() ? 14 : 22,
              paddingTop: isCompact() ? 10 : 14,
              paddingBottom: isCompact() ? resolveMobileBottomPadding(props.safeAreaBottom) : 32,
              gap: isCompact() ? 14 : 18,
            }}
          >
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
              />
            </View>

            {/* Category Filter & Channel Quick-Switch Strip */}
            <Scroll horizontal={true} accessibilityLabel="发现分类与频道筛选">
              <View class="flex-row items-center" style={{ gap: 8 }}>
                {DISCOVER_MEDIA_LENSES.map((lens) => (
                  <Chip
                    variant="filter"
                    testID={`discover-lens-chip-${lens.id}`}
                    label={lens.label}
                    selected={mediaLens() === lens.id}
                    accessibilityLabel={`内容筛选：${lens.label}`}
                    accessibilityState={{ selected: mediaLens() === lens.id }}
                    onPress={() => mediaLens.set(lens.id)}
                  />
                ))}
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
                    accessibilityLabel={`进入${ch.label}频道`}
                    onPress={() => {
                      if (ch.id === "ranking") rankingPeriod.set("day");
                      subChannel.set(ch.id);
                    }}
                  />
                ))}
              </View>
            </Scroll>

            {isEditing() ? (
              <DiscoverEditBanner onDone={() => isEditing.set(false)} />
            ) : null}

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
                accessibilityLabel={`当前「${activeLensLabel()}」分类下暂无作品，可重置为全部`}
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
                    {`「${activeLensLabel()}」分类下暂无作品`}
                  </Text>
                  <Text style={{ fontSize: 12, color: p().onSurfaceVariant }}>
                    可重置筛选查看全部内容，或切换至其他频道浏览。
                  </Text>
                  <View class="flex-row items-center" style={{ gap: 8, marginTop: 4 }}>
                    <Button
                      variant="tonal"
                      size="small"
                      label="重置筛选"
                      accessibilityLabel="重置发现页分类筛选为全部"
                      onPress={() => mediaLens.set("all")}
                    />
                    {props.onOpenSearch ? (
                      <Button
                        variant="outlined"
                        size="small"
                        label="前往搜索"
                        accessibilityLabel="前往搜索探索内容"
                        onPress={() => props.onOpenSearch?.()}
                      />
                    ) : null}
                  </View>
                </VenireSuperellipseSurface>
              </View>
            ) : null}

            {/* Main Bento Body: Desktop 2-Column vs Mobile Vertical Stack */}
            {!allFeedsEmpty() ? (
              isCompact() ? (
                <View class="flex-col" style={{ gap: 16 }}>
                  <DiscoverHottestHeroBento
                    items={hotWorks()}
                    isDark={isDark}
                    height={296}
                    compact={true}
                    isEditing={isEditing()}
                    bookmarkedIds={bookmarkedIds}
                    onOpenDetail={props.onOpenDetail}
                    onOpenReader={props.onOpenReader}
                    onToggleBookmark={props.onToggleBookmark}
                    onOpenRanking={() => {
                      rankingPeriod.set("day");
                      subChannel.set("ranking");
                    }}
                  />
                  <DiscoverHotTagsShelf
                    tags={tags()}
                    isDark={isDark}
                    compact={true}
                    isEditing={isEditing()}
                    onOpenTag={props.onOpenTagSearch}
                    onOpenAll={props.onOpenSearch}
                  />
                  <DiscoverLatestPulseStrip
                    items={latestWorks()}
                    isDark={isDark}
                    compact={true}
                    isEditing={isEditing()}
                    bookmarkedIds={bookmarkedIds}
                    onOpenDetail={props.onOpenDetail}
                    onOpenReader={props.onOpenReader}
                    onToggleBookmark={props.onToggleBookmark}
                    onOpenLatest={() => subChannel.set("latest")}
                  />
                  <DiscoverMonthlyCuratedBento
                    items={monthlyWorks()}
                    isDark={isDark}
                    height={304}
                    isEditing={isEditing()}
                    onOpenDetail={props.onOpenDetail}
                    onOpenReader={props.onOpenReader}
                    onOpenMonthly={() => {
                      rankingPeriod.set("month");
                      subChannel.set("ranking");
                    }}
                  />
                  <DiscoverPixivisionShelf
                    articles={articles()}
                    isDark={isDark}
                    height={240}
                    isEditing={isEditing()}
                    onOpenArticle={(a) => props.onOpenTagSearch?.(a.title)}
                  />
                  <DiscoverShaftRanksBento
                    isDark={isDark}
                    isEditing={isEditing()}
                    onOpenChannel={(ch) => shaftChannel.set(ch)}
                  />
                </View>
              ) : (
                <View class="flex-col" style={{ gap: 18 }}>
                  {/* Row 1: Hottest Bento (left) + Hot Tags & Latest Pulse Strip (right) */}
                  <View class="flex-row" style={{ gap: 16 }}>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <DiscoverHottestHeroBento
                        items={hotWorks()}
                        isDark={isDark}
                        height={432}
                        compact={false}
                        isEditing={isEditing()}
                        bookmarkedIds={bookmarkedIds}
                        onOpenDetail={props.onOpenDetail}
                        onOpenReader={props.onOpenReader}
                        onToggleBookmark={props.onToggleBookmark}
                        onOpenRanking={() => {
                          rankingPeriod.set("day");
                          subChannel.set("ranking");
                        }}
                      />
                    </View>
                    <View class="flex-col justify-between" style={{ flex: 1, gap: 14, minWidth: 0 }}>
                      <DiscoverHotTagsShelf
                        tags={tags()}
                        isDark={isDark}
                        compact={false}
                        isEditing={isEditing()}
                        onOpenTag={props.onOpenTagSearch}
                        onOpenAll={props.onOpenSearch}
                      />
                      <DiscoverLatestPulseStrip
                        items={latestWorks()}
                        isDark={isDark}
                        compact={false}
                        isEditing={isEditing()}
                        bookmarkedIds={bookmarkedIds}
                        onOpenDetail={props.onOpenDetail}
                        onOpenReader={props.onOpenReader}
                        onToggleBookmark={props.onToggleBookmark}
                        onOpenLatest={() => subChannel.set("latest")}
                      />
                    </View>
                  </View>

                  {/* Row 2: Monthly Curated Bento (left) + Pixivision Spotlight Articles (right) */}
                  <View class="flex-row" style={{ gap: 16 }}>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <DiscoverMonthlyCuratedBento
                        items={monthlyWorks()}
                        isDark={isDark}
                        height={392}
                        isEditing={isEditing()}
                        onOpenDetail={props.onOpenDetail}
                        onOpenReader={props.onOpenReader}
                        onOpenMonthly={() => {
                          rankingPeriod.set("month");
                          subChannel.set("ranking");
                        }}
                      />
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <DiscoverPixivisionShelf
                        articles={articles()}
                        isDark={isDark}
                        height={392}
                        isEditing={isEditing()}
                        onOpenArticle={(a) => props.onOpenTagSearch?.(a.title)}
                      />
                    </View>
                  </View>

                  {/* Row 3: Shaft Rankings Entry Strip */}
                  <DiscoverShaftRanksBento
                    isDark={isDark}
                    isEditing={isEditing()}
                    onOpenChannel={(ch) => shaftChannel.set(ch)}
                  />
                </View>
              )
            ) : null}
          </View>
        </Scroll>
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
