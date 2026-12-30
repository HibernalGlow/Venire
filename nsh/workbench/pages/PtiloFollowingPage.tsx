/**
 * [V28-FIX-FOLLOWING-BENTO-R2] Standalone Ptilo "我的动态 / 关注动态 (Following)" Page.
 *
 * Batch 2 & real-data-state integration:
 * - Direct path imports (no `expressive/index.ts` barrel):
 *   - `VenireExpressiveThemeProvider`
 *   - `VenireSuperellipseSurface` / `VENIRE_SHAPE_TOKENS`
 *   - `VenireCoverTintedBentoCard` (stream feed Bento cards with Connected `ButtonGroup`)
 * - Real `nsh-m3@0.3.3` primitives matching `nsh/workbench/.nsh/types/nsh-m3.d.ts`
 * - Explicit data state model: `"live" | "preset" | "walkthrough" | "loading" | "empty" | "error"`
 *   (no silent `.catch(() => {})` swallowing, retryable error card, real `<Image>` covers/previews,
 *   no hardcoded `"99+"` / `"2026-12-27"` assumptions).
 *
 * Retained domain logic (from `vendor/ptilo/flutter/lib/features/library/`):
 * - `extractFollowingActiveArtists` / `groupArtworksByTimeBucket` / `isNovelArtwork`
 * - `FollowingArtworkCard` overlay scrim, R-18 / series / 1/NP badges, `#tag` pills
 * - Recommended artists multi-preview strip, artist-grouped stream, masonry/stream feed
 * - `VenireGlyph` minimal bridge pending verified `nsh-m3/icons/rounded` exports
 */

import { Scroll, signal, Text, View } from "nsh";
import { BottomSheet, Button, Dialog, Divider, IconButton } from "nsh-m3";
import {
  VenireExpressiveThemeProvider,
  type VenirePalettePreset,
} from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import { VenireGlyph } from "../../packages/venire-ui/src/components/icons/VenireGlyph";
import { resolveMobileBottomPadding } from "../../packages/venire-ui/src/components/mobile/VenireEnergyFloatingDock";
import {
  dispatchRpc,
  fetchFeed,
  type LivePtiloArtwork,
} from "../src/ptiloBackend";
import {
  FOLLOWING_RETRY_COOLDOWN_MS,
  K_FOLLOWING_QUICK_BAR_MODE_KEY,
  QUICK_BAR_MODE_META,
  RESTRICT_LABELS,
  artistKeyOf,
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
  FollowingFilterSheetContent,
  FollowingRecommendedStrip,
  FollowingToolbarRow,
} from "./ptilo_following_page_sections";
import { FollowingFeedStream } from "./ptilo_following_page_feed";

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

// ---------------------------------------------------------------------------
// Main Component: PtiloFollowingPage
// ---------------------------------------------------------------------------

function PtiloFollowingPageInner(props: PtiloFollowingPageProps) {
  const isDark = () =>
    props.isDark ? props.isDark() : props.sharedStore ? props.sharedStore.isDark() : true;
  const width = () => (props.viewportWidth ? props.viewportWidth() : 1180);
  const isCompact = () => width() < 600;
  const pal = useFollowingPalette();

  // Interactive page states (1:1 with `_PtiloFollowingViewState` in Dart)
  const restrict = signal<PtiloFollowingRestrict>(props.initialRestrict ?? "all");
  const mediaLens = signal<PtiloFollowingMediaLens>(props.initialMediaLens ?? "all");
  const layoutMode = signal<PtiloFollowingLayoutMode>(props.initialLayoutMode ?? "masonry");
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

  // Explicit backend data states
  const internalLoading = signal(false);
  const internalError = signal<string | null>(null);
  const quickBarSaveError = signal<string | null>(null);
  const fetchedItems = signal<readonly LivePtiloArtwork[]>([]);
  const fetchedSource = signal<"live" | "walkthrough" | null>(null);

  const sourceItems = (): readonly LivePtiloArtwork[] =>
    props.items !== undefined ? props.items : fetchedItems();
  const isLoading = () => (props.loading ? props.loading() : internalLoading());
  const errorMessage = () => (props.error ? props.error() : internalError());
  const bookmarkedSet = () => new Set(props.bookmarkedIds ? props.bookmarkedIds() : []);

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

    const run = async () => {
      if (nextRestrict !== "all") {
        const raw = await dispatchRpc<{ items?: Array<Record<string, unknown>> }>(
          "feed.following",
          { restrict: nextRestrict, limit: 24 },
        );
        const list = Array.isArray(raw?.items) ? raw.items : [];
        if (list.length > 0) {
          const fallback = props.fallbackCovers ?? [];
          const res = await fetchFeed(
            "following",
            fallback,
            undefined,
            async () => ({ items: list }) as never,
          );
          fetchedItems.set(res.items);
          fetchedSource.set(res.sourceMethod === "feed.walkthrough" ? "walkthrough" : "live");
          return;
        }
        fetchedItems.set([]);
        fetchedSource.set("live");
        return;
      }
      const res = await fetchFeed("following", props.fallbackCovers ?? []);
      fetchedItems.set(res.items);
      fetchedSource.set(res.sourceMethod === "feed.walkthrough" ? "walkthrough" : "live");
    };

    void run()
      .catch((err) => {
        const msg = err instanceof Error ? err.message : String(err || "加载关注动态失败");
        internalError.set(msg);
      })
      .finally(() => internalLoading.set(false));
  };

  if (props.items === undefined && !bootedFetch) {
    bootedFetch = true;
    triggerBackendFetch(restrict());
  }

  // Derived lists
  const allItems = () => sourceItems();
  const illustItems = () => allItems().filter((a) => !isNovelArtwork(a));
  const novelItems = () => allItems().filter((a) => isNovelArtwork(a));
  const lensItems = () => {
    const lens = mediaLens();
    if (lens === "novel") return novelItems();
    if (lens === "illust") return illustItems();
    return allItems();
  };

  const activeArtists = () =>
    extractFollowingActiveArtists(lensItems(), props.artistAvatars);

  const filteredItems = () => {
    const selArtist = selectedArtistId();
    const bm = bookmarkedSet();
    const list = lensItems().filter((a) => {
      if (selArtist && artistKeyOf(a) !== selArtist) return false;
      if (hideBookmarked() && bm.has(a.id)) return false;
      if (hideAi() && a.isAi) return false;
      return true;
    });
    if (sortOrder() === "popular") {
      return [...list].sort((a, b) => b.bookmarkCount - a.bookmarkCount);
    }
    return [...list].sort((a, b) => (b.createDate || "").localeCompare(a.createDate || ""));
  };

  const dataStatus = (): PtiloFollowingDataStatus => {
    if (isLoading()) return "loading";
    if (errorMessage()) return "error";
    if (filteredItems().length === 0) return "empty";
    if (props.items !== undefined) return props.dataSource ?? "preset";
    return fetchedSource() ?? "live";
  };

  const timeBuckets = () => groupArtworksByTimeBucket(filteredItems(), props.nowIso);

  const groupedByArtistEntries = () => {
    const map = new Map<string, { id: string; name: string; works: LivePtiloArtwork[] }>();
    for (const art of filteredItems()) {
      const id = artistKeyOf(art);
      const existing = map.get(id);
      if (existing) existing.works.push(art);
      else map.set(id, { id, name: art.artistName || "未知画师", works: [art] });
    }
    return Array.from(map.values());
  };

  const filterSummary = () => {
    const parts: string[] = [RESTRICT_LABELS[restrict()]];
    const sel = selectedArtistId();
    if (sel) {
      const hit = activeArtists().find((a) => a.id === sel);
      if (hit) parts.push(hit.name);
    }
    if (groupByArtist()) parts.push("分组");
    if (hideBookmarked()) parts.push("未收藏");
    if (hideAi()) parts.push("去 AI");
    return parts.join(" · ");
  };

  const hasActiveFilters = () =>
    restrict() !== "all" ||
    selectedArtistId() !== null ||
    groupByArtist() ||
    hideBookmarked() ||
    hideAi();

  const resetAllFilters = () => {
    restrict.set("all");
    selectedArtistId.set(null);
    groupByArtist.set(false);
    hideBookmarked.set(false);
    hideAi.set(false);
  };

  const handleSelectRestrict = (next: PtiloFollowingRestrict) => {
    if (restrict() === next) return;
    restrict.set(next);
    triggerBackendFetch(next);
  };

  const handleSelectQuickBarMode = (mode: PtiloFollowingQuickBarMode) => {
    quickBarMode.set(mode);
    void persistFollowingQuickBarMode(props.sharedStore, mode, (msg) => {
      quickBarSaveError.set(msg);
    });
  };

  const hPad = () => (isCompact() ? 12 : 24);
  const gap = () => (isCompact() ? 8 : 12);
  const colCount = () => {
    const w = width() - hPad() * 2;
    if (isCompact()) return 2;
    if (w >= 960) return 4;
    if (w >= 640) return 3;
    return 2;
  };
  const cardWidth = () => {
    const cols = colCount();
    const usable = Math.max(240, width() - hPad() * 2 - gap() * (cols - 1));
    return Math.floor(usable / cols);
  };
  const cardHeight = () => Math.round(cardWidth() * (isCompact() ? 1.38 : 1.34));
  const recommended = () => props.recommendedArtists ?? [];
  const headerBadgeText = () =>
    props.unreadCountText ?? (activeArtists().length > 0 ? String(activeArtists().length) : null);
  const headerAccountInitial = () =>
    props.accountInitial ?? (props.authenticated === false ? "客" : "PX");

  const renderFilterSheetContent = () => (
    <FollowingFilterSheetContent
      pal={pal}
      hasActiveFilters={hasActiveFilters}
      restrict={restrict}
      groupByArtist={groupByArtist}
      hideBookmarked={hideBookmarked}
      hideAi={hideAi}
      quickBarMode={quickBarMode}
      onResetAllFilters={resetAllFilters}
      onClose={() => filterSheetOpen.set(false)}
      onSelectRestrict={handleSelectRestrict}
      onSetGroupByArtist={(v) => groupByArtist.set(v)}
      onSetHideBookmarked={(v) => hideBookmarked.set(v)}
      onSetHideAi={(v) => hideAi.set(v)}
      onSelectQuickBarMode={handleSelectQuickBarMode}
    />
  );

  const renderQuickBarSheetContent = () => (
    <View class="gap-[10px]">
      <View class="flex-row items-center justify-between" style={{ gap: 8 }}>
        <Text
          class="text-[15px] font-extrabold"
          style={{ color: pal().onSurface, minWidth: 0, flexShrink: 1 }}
        >
          自定义快捷栏
        </Text>
        <View style={{ flexShrink: 0 }}>
          <IconButton
            accessibilityLabel="关闭快捷栏设置"
            variant="tonal"
            size={28}
            onPress={() => quickBarSheetOpen.set(false)}
          >
            <VenireGlyph name="close" size={14} color={() => pal().onSurface} />
          </IconButton>
        </View>
      </View>
      <Divider />
      {quickBarSaveError() ? (
        <Text
          testID="following-quickbar-save-error"
          class="text-[11px] font-semibold"
          style={{ color: pal().error }}
        >
          {`${quickBarSaveError()}，可重新点击选项重试`}
        </Text>
      ) : null}
      {QUICK_BAR_MODE_META.map((mode) => {
        const sel = quickBarMode() === mode.id;
        return (
          <View
            role="button"
            accessibilityLabel={`快捷栏模式：${mode.label}，${mode.description}`}
            accessibilityState={{ selected: sel }}
            onPress={() => {
              handleSelectQuickBarMode(mode.id);
              quickBarSheetOpen.set(false);
            }}
            class="rounded-[14px] px-[12px] py-[10px] gap-[2px]"
            style={{
              backgroundColor: sel ? pal().primaryContainer : pal().surfaceHigh,
            }}
          >
            <Text
              class="text-[13px] font-bold"
              style={{ color: sel ? pal().onPrimaryContainer : pal().onSurface }}
            >
              {mode.label}
            </Text>
            <Text
              class="text-[11px]"
              style={{ color: sel ? pal().onPrimaryContainer : pal().onSurfaceVariant }}
            >
              {mode.description}
            </Text>
          </View>
        );
      })}
    </View>
  );

  return (
    <View
      testID="ptilo-following-page"
      accessibilityLabel="关注动态页面"
      class="flex-1 relative"
      style={{ backgroundColor: pal().canvas, minWidth: 0 }}
    >
      <Scroll class="flex-1">
        <View
          style={{
            minWidth: 0,
            paddingLeft: hPad(),
            paddingRight: hPad(),
            paddingTop: isCompact() ? 42 : 18,
            paddingBottom: isCompact()
              ? resolveMobileBottomPadding(props.safeAreaBottom, { fallback: 108 })
              : 88,
            gap: gap(),
          }}
        >
          {/* 1. Header Row */}
          <FollowingHeaderBar
            pal={pal}
            isCompact={isCompact}
            mediaLens={mediaLens}
            allCount={() => allItems().length}
            illustCount={() => illustItems().length}
            novelCount={() => novelItems().length}
            dataStatus={dataStatus}
            headerAccountInitial={headerAccountInitial}
            headerBadgeText={headerBadgeText}
            onBack={props.onBack}
            onSelectMediaLens={(lens) => mediaLens.set(lens)}
            onOpenQuickReview={props.onOpenQuickReview}
            onRefresh={() => triggerBackendFetch(restrict())}
            onOpenFilterSheet={() => filterSheetOpen.set(true)}
          />

          {/* 2. Filter & Layout Switch Toolbar Row */}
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
            onToggleLayoutMode={() =>
              layoutMode.update((m) => (m === "masonry" ? "stream" : "masonry"))
            }
          />

          {/* 3. Recommended Artists Strip */}
          {recommended().length > 0 ? (
            <FollowingRecommendedStrip
              pal={pal}
              isCompact={isCompact}
              recommended={recommended}
              showRecommended={showRecommended}
              onToggleShowRecommended={() => showRecommended.update((v) => !v)}
              onOpenRecommendedArtists={props.onOpenRecommendedArtists}
              onOpenArtist={props.onOpenArtist}
              onToggleFollowArtist={props.onToggleFollowArtist}
            />
          ) : null}

          {/* 4. Top Horizontal Followed Artists Avatar Rail */}
          {activeArtists().length > 0 ? (
            <FollowingArtistRail
              isCompact={isCompact}
              activeArtists={activeArtists}
              selectedArtistId={selectedArtistId}
              onSelectArtistId={(id) => selectedArtistId.set(id)}
            />
          ) : null}

          {/* 5. Main Feed Stream */}
          <FollowingFeedStream
            pal={pal}
            isDark={isDark}
            isCompact={isCompact}
            width={width}
            hPad={hPad}
            gap={gap}
            cardWidth={cardWidth}
            cardHeight={cardHeight}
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
            onToggleBookmark={props.onToggleBookmark}
            onOpenArtist={props.onOpenArtist}
          />

          {/* 6. Load More Pill Button */}
          {filteredItems().length > 0 && !errorMessage() ? (
            <View
              class="items-center pt-[8px]"
              accessibilityState={{ busy: isLoading(), disabled: isLoading() || !props.onLoadMore }}
            >
              <Button
                testID="following-load-more-btn"
                variant="tonal"
                size="small"
                loading={isLoading()}
                accessibilityLabel={
                  isLoading()
                    ? "正在加载更多关注动态"
                    : mediaLens() === "novel"
                      ? "加载更多小说"
                      : mediaLens() === "illust"
                        ? "加载更多插画"
                        : "加载更多动态"
                }
                label={
                  isLoading()
                    ? "加载中…"
                    : mediaLens() === "novel"
                      ? "加载更多小说"
                      : mediaLens() === "illust"
                        ? "加载更多插画"
                        : "加载更多动态"
                }
                onPress={props.onLoadMore}
              />
            </View>
          ) : null}
        </View>
      </Scroll>

      {/* Advanced Filter Sheet (BottomSheet on compact mobile, Dialog on desktop) */}
      {isCompact() ? (
        <BottomSheet
          testID="following-filter-sheet"
          open={filterSheetOpen()}
          modal={true}
          showHandle={true}
          accessibilityLabel="筛选关注动态"
          onDismiss={() => filterSheetOpen.set(false)}
        >
          <View class="p-[16px] pb-[24px]">{renderFilterSheetContent()}</View>
        </BottomSheet>
      ) : (
        <Dialog
          testID="following-filter-sheet"
          variant="basic"
          open={filterSheetOpen()}
          accessibilityLabel="筛选关注动态"
          closeOnBackdrop={true}
          onDismiss={() => filterSheetOpen.set(false)}
        >
          {renderFilterSheetContent()}
        </Dialog>
      )}

      {/* Quick Bar Customizer Sheet */}
      {isCompact() ? (
        <BottomSheet
          open={quickBarSheetOpen()}
          modal={true}
          showHandle={true}
          accessibilityLabel="自定义快捷栏"
          onDismiss={() => quickBarSheetOpen.set(false)}
        >
          <View class="p-[16px] pb-[24px]">{renderQuickBarSheetContent()}</View>
        </BottomSheet>
      ) : (
        <Dialog
          variant="basic"
          open={quickBarSheetOpen()}
          accessibilityLabel="自定义快捷栏"
          closeOnBackdrop={true}
          onDismiss={() => quickBarSheetOpen.set(false)}
        >
          {renderQuickBarSheetContent()}
        </Dialog>
      )}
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
      containerColor="surface"
    >
      <PtiloFollowingPageInner {...props} />
    </VenireExpressiveThemeProvider>
  );
}
