/**
 * Standalone Ptilo 「发现 (Discover)」 page component for NSH 0.11 + `nsh-m3@0.3.3` + Batch 2 Expressive.
 *
 * Components used:
 * - `nsh-m3@0.3.3`: `Badge`, `ButtonGroup`, `ButtonGroupItem`, `Chip`, `Icon`, `IconButton`,
 *   `Shape`, `Tab`, `Tabs`
 * - Batch 2 `expressive/`:
 *   - `VenireExpressiveThemeProvider` / `useVenireExpressiveTheme` (wraps `nsh-m3` `ThemeProvider`)
 *   - `VenireSuperellipseSurface` / `VENIRE_SHAPE_TOKENS` (continuous-corner superellipse containers)
 *   - `deriveCoverTintedSurface` / `guardDarkCalmContainer` / `contrastRatio` (0.30 tint + calm/WCAG guardrails)
 *   - `VenireCoverTintedBentoCard` (Cookie12 rank stamp + 0.30 tint + Connected ButtonGroup)
 *
 * Domain-specific Ptilo Discover Bento structures remain aligned with `vendor/ptilo/flutter/lib/features/discover/`.
 */

import { Scroll, signal, Text, View } from "nsh";
import { Button, Card, Chip, IconButton } from "nsh-m3";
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
  DiscoverActionCluster,
  DiscoverIcon,
  DiscoverShapeBadge,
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

  const hotWorks = () => props.hotWorks?.() ?? [];
  const monthlyWorks = () => props.monthlyWorks?.() ?? [];
  const latestWorks = () => props.latestWorks?.() ?? [];
  const tags = () => props.trendingTags?.() ?? [];
  const articles = () => props.spotlightArticles?.() ?? [];
  const shaftArtists = () => props.shaftArtists?.() ?? [];
  const bookmarkedIds = () => props.bookmarkedIds?.() ?? [];

  const p = useDiscoverSemanticPalette();

  const activeSubItems = (): readonly LivePtiloArtwork[] => {
    const ch = subChannel();
    if (ch === "ranking") {
      return rankingPeriod() === "month" ? monthlyWorks() : hotWorks();
    }
    if (ch === "latest") return latestWorks();
    return hotWorks().length > 0 ? hotWorks() : latestWorks();
  };

  return (
      <View
        testID="ptilo-discover-page"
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
          <Scroll class="flex-1">
            <View
              class="flex-col"
              style={{
                paddingHorizontal: isCompact() ? 14 : 20,
                paddingTop: isCompact() ? 14 : 16,
                paddingBottom: isCompact() ? resolveMobileBottomPadding(props.safeAreaBottom) : 28,
                gap: isCompact() ? 14 : 16,
              }}
            >
              {/* Header Bar */}
              {isCompact() ? (
                <View
                  class="flex-col"
                  style={{ gap: 10 }}
                  accessibilityLabel="发现页顶部栏"
                >
                  <View class="flex-row items-center justify-between" style={{ gap: 8 }}>
                    <View
                      class="flex-row items-center"
                      style={{ gap: 10, flex: 1, minWidth: 0 }}
                      accessibilityLabel="Ptilo 发现主页"
                    >
                      <View style={{ flexShrink: 0 }}>
                        <DiscoverShapeBadge
                          size={32}
                          shape="cookie4Sided"
                          containerColor="tertiary"
                          contentColor="onTertiary"
                          glyph="apps"
                        />
                      </View>
                      <View class="flex-col" style={{ minWidth: 0, flexShrink: 1 }}>
                        <Text style={{ fontSize: 23, fontWeight: "900", color: p().onSurface }}>
                          发现
                        </Text>
                        <Text style={{ fontSize: 11, fontWeight: "600", color: p().onSurfaceVariant }}>
                          热榜、新作与精选特辑
                        </Text>
                      </View>
                    </View>
                    <View class="flex-row items-center" style={{ gap: 8, flexShrink: 0 }}>
                      <View
                        class="rounded-full items-center justify-center"
                        accessibilityLabel="当前 Ptilo 账户标识"
                        style={{
                          width: 34,
                          height: 34,
                          flexShrink: 0,
                          backgroundColor: p().primaryContainer,
                          borderColor: p().outlineHairline,
                          borderWidth: 1,
                        }}
                      >
                        <Text style={{ fontSize: 12, fontWeight: "900", color: p().onPrimaryContainer }}>
                          P
                        </Text>
                      </View>
                      <IconButton
                        accessibilityLabel="打开发现设置"
                        accessibilityState={{ disabled: !props.onOpenSettings }}
                        variant="tonal"
                        size="extraSmall"
                        onPress={props.onOpenSettings}
                      >
                        <DiscoverIcon name="settings" size={16} />
                      </IconButton>
                    </View>
                  </View>
                  <View class="flex-row justify-end">
                    <DiscoverActionCluster
                      compact={true}
                      isEditing={isEditing}
                      isRefreshing={resolvedLoading}
                      moreOpen={moreMenuOpen}
                      onMoreOpenChange={(open) => moreMenuOpen.set(open)}
                      onOpenMore={props.onOpenMore}
                      onToggleEdit={() => isEditing.update((v) => !v)}
                      onOpenRanking={() => {
                        rankingPeriod.set("day");
                        subChannel.set("ranking");
                      }}
                      onOpenLatest={() => subChannel.set("latest")}
                      onOpenShaft={() => shaftChannel.set("artistTotal")}
                      onSearch={props.onOpenSearch}
                      onRefresh={handleRefresh}
                      onSettings={props.onOpenSettings}
                    />
                  </View>
                </View>
              ) : (
                <View
                  class="flex-row items-center justify-between"
                  style={{ gap: 12 }}
                  accessibilityLabel="发现页顶部栏"
                >
                  <View
                    class="flex-row items-center"
                    style={{ gap: 10, minWidth: 0, flexShrink: 1 }}
                    accessibilityLabel="Ptilo 发现主页"
                  >
                    <View style={{ flexShrink: 0 }}>
                      <DiscoverShapeBadge
                        size={32}
                        shape="cookie4Sided"
                        containerColor="tertiary"
                        contentColor="onTertiary"
                        glyph="apps"
                      />
                    </View>
                    <View class="flex-col" style={{ minWidth: 0, flexShrink: 1 }}>
                      <Text style={{ fontSize: 24, fontWeight: "900", color: p().onSurface }}>
                        发现
                      </Text>
                      <Text style={{ fontSize: 11.5, fontWeight: "600", color: p().onSurfaceVariant }}>
                        推荐作品、实时热榜与精选专题
                      </Text>
                    </View>
                  </View>
                  <View style={{ flexShrink: 0 }}>
                    <DiscoverActionCluster
                      compact={false}
                      isEditing={isEditing}
                      isRefreshing={resolvedLoading}
                      moreOpen={moreMenuOpen}
                      onMoreOpenChange={(open) => moreMenuOpen.set(open)}
                      onOpenMore={props.onOpenMore}
                      onToggleEdit={() => isEditing.update((v) => !v)}
                      onOpenRanking={() => {
                        rankingPeriod.set("day");
                        subChannel.set("ranking");
                      }}
                      onOpenLatest={() => subChannel.set("latest")}
                      onOpenShaft={() => shaftChannel.set("artistTotal")}
                      onSearch={props.onOpenSearch}
                      onRefresh={handleRefresh}
                      onSettings={props.onOpenSettings}
                    />
                  </View>
                </View>
              )}

              {/* Edit Mode Banner */}
              {isEditing() ? (
                <View
                  testID="discover-edit-banner"
                  accessibilityLabel="编辑模式已开启，可自定义小组件顺序、跨度与异形容器"
                  accessibilityState={{ selected: true }}
                >
                  <VenireSuperellipseSurface
                    radius={VENIRE_SHAPE_TOKENS.large}
                    fillColor={p().secondaryContainer}
                    borderColor={p().outlineHairline}
                    borderWidth={1}
                    class="flex-row items-center justify-between"
                    style={{ paddingHorizontal: 14, paddingVertical: 10, gap: 10 }}
                  >
                    <Text
                      class="flex-1"
                      style={{ fontSize: 12, fontWeight: "700", color: p().onSecondaryContainer, minWidth: 0 }}
                    >
                      编辑模式已开启：可自定义小组件顺序、跨度与异形容器
                    </Text>
                    <View style={{ flexShrink: 0 }}>
                      <Chip
                        variant="assist"
                        accessibilityLabel="完成小组件布局编辑"
                        accessibilityState={{ selected: true }}
                        label="完成"
                        onPress={() => isEditing.set(false)}
                      />
                    </View>
                  </VenireSuperellipseSurface>
                </View>
              ) : null}

              {/* Explicit Error Retry Banner (`nsh-m3` Card + Button) */}
              {resolvedError() ? (
                <View
                  testID="discover-error-banner"
                  accessibilityLabel={`发现内容加载失败：${resolvedError()}`}
                  accessibilityState={{ busy: resolvedLoading() }}
                >
                  <Card
                    variant="outlined"
                    shape="large"
                    containerColor="surfaceContainer"
                  >
                    <View
                      class="flex-row items-center justify-between"
                      style={{
                        paddingHorizontal: 14,
                        paddingVertical: 10,
                        gap: 10,
                        borderColor: p().error,
                        borderWidth: 1,
                        borderRadius: VENIRE_SHAPE_TOKENS.large,
                      }}
                    >
                      <View class="flex-1 flex-col" style={{ gap: 2, minWidth: 0 }}>
                        <Text
                          style={{ fontSize: 12.5, fontWeight: "800", color: p().error }}
                        >
                          发现内容加载失败
                        </Text>
                        <Text
                          style={{ fontSize: 12, fontWeight: "600", color: p().onSurface }}
                        >
                          {`${resolvedError()}`}
                        </Text>
                      </View>
                      {props.onRefresh ? (
                        <Button
                          variant="tonal"
                          size="extraSmall"
                          disabled={resolvedLoading()}
                          accessibilityLabel={
                            resolvedLoading() ? "正在重试加载发现内容" : "重试加载发现内容"
                          }
                          accessibilityState={{
                            busy: resolvedLoading(),
                            disabled: resolvedLoading(),
                          }}
                          label={resolvedLoading() ? "重试中…" : "重试"}
                          onPress={handleRefresh}
                        />
                      ) : null}
                    </View>
                  </Card>
                </View>
              ) : null}

              {/* Bento Skeleton when loading with empty feeds */}
              {resolvedLoading() &&
              hotWorks().length === 0 &&
              monthlyWorks().length === 0 &&
              latestWorks().length === 0 &&
              tags().length === 0 &&
              articles().length === 0 ? (
                <View
                  testID="discover-bento-skeleton"
                  class="flex-col"
                  style={{ gap: 12 }}
                  accessibilityLabel="正在加载发现内容，请稍候"
                  accessibilityState={{ busy: true }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: "600",
                      color: p().onSurfaceVariant,
                    }}
                  >
                    正在加载推荐、热榜与精选特辑…
                  </Text>
                  <View class="flex-row" style={{ gap: 12 }}>
                    <VenireSuperellipseSurface
                      radius={VENIRE_SHAPE_TOKENS.extraLarge}
                      fillColor={p().surfaceHigh}
                      borderColor={p().outlineHairline}
                      borderWidth={1}
                      style={{ flex: 6, height: isCompact() ? 180 : 280 }}
                    />
                    <VenireSuperellipseSurface
                      radius={VENIRE_SHAPE_TOKENS.extraLarge}
                      fillColor={p().surfaceContainer}
                      borderColor={p().outlineHairline}
                      borderWidth={1}
                      style={{ flex: 4, height: isCompact() ? 180 : 280 }}
                    />
                  </View>
                  <VenireSuperellipseSurface
                    radius={VENIRE_SHAPE_TOKENS.large}
                    fillColor={p().surfaceContainer}
                    borderColor={p().outlineHairline}
                    borderWidth={1}
                    style={{ height: isCompact() ? 110 : 140 }}
                  />
                </View>
              ) : null}

              {/* Empty state when all Discover feeds are empty (`nsh-m3` Card + Button) */}
              {!resolvedLoading() &&
              hotWorks().length === 0 &&
              monthlyWorks().length === 0 &&
              latestWorks().length === 0 &&
              tags().length === 0 &&
              articles().length === 0 ? (
                <View
                  testID="discover-empty-state"
                  accessibilityLabel="暂无发现内容，可刷新重新获取或前往搜索探索"
                >
                  <Card
                    variant="filled"
                    shape="extraLarge"
                    containerColor="surfaceContainer"
                  >
                    <View
                      class="flex-col items-center justify-center"
                      style={{
                        paddingVertical: 40,
                        paddingHorizontal: 24,
                        gap: 12,
                        borderColor: p().outlineHairline,
                        borderWidth: 1,
                        borderRadius: VENIRE_SHAPE_TOKENS.extraLarge,
                      }}
                    >
                      <DiscoverShapeBadge
                        size={40}
                        shape="cookie6Sided"
                        containerColor="secondaryContainer"
                        contentColor="onSecondaryContainer"
                        glyph="compass"
                      />
                      <Text style={{ fontSize: 15, fontWeight: "800", color: p().onSurface }}>
                        暂无发现内容
                      </Text>
                      <Text style={{ fontSize: 12, color: p().onSurfaceVariant }}>
                        {props.onRefresh
                          ? "点击刷新重新获取推荐、热榜与特辑，或前往搜索探索"
                          : "当前暂无可展示的推荐、热榜与特辑，请稍后再试"}
                      </Text>
                      <View class="flex-row items-center" style={{ gap: 8 }}>
                        {props.onRefresh ? (
                          <Button
                            variant="tonal"
                            size="small"
                            disabled={resolvedLoading()}
                            accessibilityLabel="刷新发现内容"
                            accessibilityState={{
                              busy: resolvedLoading(),
                              disabled: resolvedLoading(),
                            }}
                            label="刷新发现"
                            onPress={handleRefresh}
                          />
                        ) : null}
                        {props.onOpenSearch ? (
                          <Button
                            variant="outlined"
                            size="small"
                            accessibilityLabel="前往搜索探索内容"
                            accessibilityState={{ disabled: !props.onOpenSearch }}
                            label="前往搜索"
                            onPress={() => props.onOpenSearch?.()}
                          />
                        ) : null}
                      </View>
                    </View>
                  </Card>
                </View>
              ) : null}

              {/* Main Bento Body: Desktop 2-Column vs Mobile Vertical Stack */}
              {isCompact() ? (
                <View class="flex-col" style={{ gap: 16 }}>
                  <DiscoverHottestHeroBento
                    items={hotWorks()}
                    isDark={isDark}
                    height={280}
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
                    height={290}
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
                <View class="flex-col" style={{ gap: 16 }}>
                  {/* Row 1: Hottest Bento (left) + Hot Tags & Latest Pulse Strip (right) */}
                  <View class="flex-row" style={{ gap: 16 }}>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <DiscoverHottestHeroBento
                        items={hotWorks()}
                        isDark={isDark}
                        height={420}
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
                        height={380}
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
                        height={380}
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
              )}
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
