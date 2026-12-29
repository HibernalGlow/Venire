/**
 * Configuration-driven external site home view (`PtiloSiteHomeView`),
 * ported 1:1 from `vendor/ptilo/flutter/lib/features/discover/ptilo_site_home.dart`,
 * `ptilo_site_top_tabs.dart`, and `ptilo_floating_bottom_dock.dart`.
 *
 * Upgraded for `nsh-m3@0.3.3` (`Button`, `ButtonGroup`, `ButtonGroupItem`, `Card`, `Chip`),
 * dynamic semantic themes (`calm_m3e` dark/light & `energy` dark/light), rating filters,
 * pagination controls, empty/error states, and zero hardcoded hex colors.
 */

import { signal, Text, View, type ImageAsset } from "nsh";
import { Button, ButtonGroup, ButtonGroupItem, Card, Chip } from "nsh-m3";
import { tr } from "../../i18n/nsh_i18n";
import { FREYA_PTILO_DEFAULTS } from "../../tokens/freya_defaults";
import {
  VENIRE_ENERGY_SURFACES,
  VENIRE_EXPRESSIVE_SURFACES,
  type VenireThemeMode,
} from "../../tokens/venire_theme";
import {
  PtiloOverlayArtworkCard,
  type PtiloOverlayArtworkData,
} from "../cards/PtiloOverlayArtworkCard";
import { PtiloSiteGlyph } from "./PtiloSiteGlyph";
import {
  resolveBooruCardTitle,
  resolveSiteDockLayout,
  resolveSiteHomeTabs,
  SITE_RATING_FILTER_OPTIONS,
  type SitePresetConfig,
  type SiteRatingFilter,
} from "./site_archetype_config";

export interface SiteFeedWorkItem {
  readonly id: string;
  readonly characters: readonly string[];
  readonly copyrights: readonly string[];
  readonly fallbackTitle?: string;
  readonly artistName: string;
  readonly bookmarkCount: number;
  readonly cover: string | ImageAsset;
  readonly aspectRatio?: number;
  readonly rankBadge?: number;
  readonly isR18?: boolean;
  readonly isAi?: boolean;
  readonly ratingBadge?: string;
  readonly tags?: readonly { readonly name: string; readonly kind?: "favorite" | "blocked" | "normal" }[];
}

export interface PtiloSiteHomeViewProps {
  readonly preset: SitePresetConfig;
  readonly items: readonly SiteFeedWorkItem[];
  readonly isDark: () => boolean;
  readonly themeMode?: () => VenireThemeMode;
  readonly isCompact?: () => boolean;
  readonly initialTabId?: string;
  readonly initialDate?: string | null;
  readonly initialNavTabId?: string;
  readonly initialRatingFilter?: SiteRatingFilter;
  readonly currentPage?: () => number;
  readonly totalPages?: () => number;
  readonly errorMessage?: () => string | null;
  readonly onPageChange?: (page: number) => void;
  readonly onRetry?: () => void;
  readonly onOpenSearch?: () => void;
  readonly onOpenDetail?: (id: string) => void;
  readonly testID?: string;
}

interface SiteResolvedPalette {
  readonly canvas: string;
  readonly sidebarBg: string;
  readonly surfaceContainer: string;
  readonly surfaceHigh: string;
  readonly outlineHairline: string;
  readonly onSurface: string;
  readonly onSurfaceVariant: string;
  readonly primary: string;
  readonly onPrimary: string;
  readonly primaryContainer: string;
  readonly onPrimaryContainer: string;
  readonly secondaryContainer: string;
  readonly onSecondaryContainer: string;
  readonly tertiary: string;
  readonly error: string;
}

function resolveSitePalette(isDark: boolean, mode: VenireThemeMode): SiteResolvedPalette {
  const base = isDark ? VENIRE_EXPRESSIVE_SURFACES.dark : VENIRE_EXPRESSIVE_SURFACES.light;
  if (mode === "energy") {
    const energy = isDark ? VENIRE_ENERGY_SURFACES.dark : VENIRE_ENERGY_SURFACES.light;
    return {
      canvas: energy.canvas,
      sidebarBg: energy.surfaceLow,
      surfaceContainer: energy.surfaceContainer,
      surfaceHigh: energy.surfaceHigh,
      outlineHairline: energy.outlineHairline,
      onSurface: energy.neutralInk,
      onSurfaceVariant: base.onSurfaceVariant,
      primary: energy.neutralInk,
      onPrimary: energy.canvas,
      primaryContainer: energy.neutralTonal,
      onPrimaryContainer: energy.neutralInk,
      secondaryContainer: energy.neutralTonal,
      onSecondaryContainer: energy.neutralInk,
      tertiary: base.tertiary,
      error: base.error,
    };
  }
  return {
    canvas: base.canvas,
    sidebarBg: base.sidebarBg,
    surfaceContainer: base.surfaceContainer,
    surfaceHigh: base.surfaceHigh,
    outlineHairline: base.outlineHairline,
    onSurface: base.onSurface,
    onSurfaceVariant: base.onSurfaceVariant,
    primary: base.primary,
    onPrimary: base.onPrimary,
    primaryContainer: base.primaryContainer,
    onPrimaryContainer: base.onPrimaryContainer,
    secondaryContainer: base.secondaryContainer,
    onSecondaryContainer: base.onSecondaryContainer,
    tertiary: base.tertiary,
    error: base.error,
  };
}

export function PtiloSiteHomeView(props: PtiloSiteHomeViewProps) {
  const tabs = resolveSiteHomeTabs(props.preset);
  const dock = resolveSiteDockLayout(props.preset.canonicalKey, props.preset.archetype);

  const selectedTabId = signal(props.initialTabId ?? tabs[0]?.id ?? "latest");
  const selectedDate = signal<string | null>(props.initialDate ?? null);
  const activeNavTab = signal(
    props.initialNavTabId ?? dock.desktopTabs[0]?.id ?? "recommend",
  );
  const layoutMode = signal<"masonry" | "stream">(
    FREYA_PTILO_DEFAULTS.cards.feedLayoutMode === "masonry" ? "masonry" : "stream",
  );
  const ratingFilter = signal<SiteRatingFilter>(props.initialRatingFilter ?? "ALL");
  const localPage = signal(1);
  const bookmarkedIds = signal<ReadonlySet<string>>(new Set());

  const activeTabSpec = () =>
    tabs.find((t) => t.id === selectedTabId()) ?? tabs[0];

  const mode = () => (props.themeMode ? props.themeMode() : "calm_m3e");
  const palette = () => resolveSitePalette(props.isDark(), mode());
  const compact = () => (props.isCompact ? props.isCompact() : false);

  const emblemColor = () => {
    const p = palette();
    if (props.preset.accentRole === "tertiary") return p.tertiary;
    if (props.preset.accentRole === "secondary") return p.secondaryContainer;
    return props.preset.accentColor ?? p.primary;
  };

  const pageNumber = () => (props.currentPage ? props.currentPage() : localPage());
  const pageTotal = () => Math.max(1, props.totalPages ? props.totalPages() : 3);
  const setPage = (next: number) => {
    const clamped = Math.min(pageTotal(), Math.max(1, next));
    if (props.onPageChange) props.onPageChange(clamped);
    else localPage.set(clamped);
  };

  const filteredItems = () => {
    const active = ratingFilter();
    if (active === "ALL") return props.items;
    return props.items.filter(
      (item) => (item.ratingBadge ?? "").trim().toUpperCase() === active,
    );
  };

  const errorText = () => (props.errorMessage ? props.errorMessage() : null);

  const toggleBookmark = (id: string) => {
    const next = new Set(bookmarkedIds());
    if (next.has(id)) next.delete(id);
    else next.add(id);
    bookmarkedIds.set(next);
  };

  const resetFilters = () => {
    ratingFilter.set("ALL");
    selectedDate.set(null);
    setPage(1);
  };

  const toOverlayData = (
    item: SiteFeedWorkItem,
    idx: number,
    usesRanking: boolean,
  ): PtiloOverlayArtworkData => {
    const semanticTitle =
      props.preset.archetype === "booru"
        ? resolveBooruCardTitle(
            item.characters,
            item.copyrights,
            props.preset.booruTitleMode,
          )
        : item.fallbackTitle ?? "";
    const resolvedTitle =
      props.preset.archetype === "booru" && props.preset.booruTitleMode === "HIDDEN"
        ? ""
        : semanticTitle || item.fallbackTitle || "";
    return {
      id: item.id,
      title: resolvedTitle,
      artistName: item.artistName,
      bookmarkCount: item.bookmarkCount,
      cover: item.cover,
      rankBadge: usesRanking ? (item.rankBadge ?? idx + 1) : undefined,
      isR18: item.isR18,
      isAi: item.isAi,
      metaBadge: item.ratingBadge,
      tags: item.tags,
      maxVisibleTags: 2,
    };
  };

  const spacing = FREYA_PTILO_DEFAULTS.cards.cardGridSpacingDp;

  const renderFeedCard = (item: SiteFeedWorkItem, idx: number, usesRanking: boolean) => {
    const cardWidth = compact() ? 170 : 196;
    const ratio = item.aspectRatio ?? 0.75;
    const cardHeight = Math.round(cardWidth / ratio);
    return (
      <PtiloOverlayArtworkCard
        artwork={toOverlayData(item, idx, usesRanking)}
        bookmarked={() => bookmarkedIds().has(item.id)}
        onToggleBookmark={() => toggleBookmark(item.id)}
        onOpenDetail={() => props.onOpenDetail?.(item.id)}
        width={cardWidth}
        height={cardHeight}
        isDark={props.isDark}
        testID={usesRanking ? `site-ranking-card-${item.id}` : `site-feed-card-${item.id}`}
      />
    );
  };

  return (
    <View
      testID={props.testID ?? `site-home-${props.preset.canonicalKey}`}
      accessibilityLabel={tr("ingest.site_home_a11y", { name: props.preset.name })}
      style={{
        flex: 1,
        width: "100%",
        height: "100%",
        flexDirection: compact() ? "column" : "row",
        backgroundColor: palette().canvas,
      }}
    >
      {/* Desktop Narrow Navigation Rail driven by `~/.freya/` siteDockLayouts */}
      {!compact() ? (
        <View
          testID="site-desktop-rail"
          accessibilityLabel={tr("ingest.site_rail_a11y")}
          style={{
            width: 68,
            paddingTop: 14,
            paddingBottom: 14,
            paddingHorizontal: 8,
            backgroundColor: palette().sidebarBg,
            borderRightWidth: 1,
            borderColor: palette().outlineHairline,
            alignItems: "center",
            rowGap: 10,
          }}
        >
          <View
            testID="site-workspace-emblem"
            accessibilityLabel={tr("ingest.site_workspace_icon_a11y", { name: props.preset.name })}
            style={{
              width: 42,
              height: 42,
              borderRadius: 14,
              borderCurve: "continuous",
              backgroundColor: emblemColor(),
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <PtiloSiteGlyph
              siteKey={props.preset.canonicalKey}
              size={22}
              accessibilityLabel={tr("ingest.site_emblem_a11y", { name: props.preset.name })}
              color={() => palette().onPrimary}
              detailColor={() => palette().primaryContainer}
            />
          </View>

          <View style={{ height: 4 }} />

          {dock.desktopTabs.map((nav) => {
            const isActive = () => activeNavTab() === nav.id;
            return (
              <View
                role="button"
                testID={`site-rail-tab-${nav.id}`}
                accessibilityLabel={nav.label}
                onPress={() => activeNavTab.set(nav.id)}
                style={{
                  width: 52,
                  paddingVertical: 8,
                  borderRadius: 14,
                  borderCurve: "continuous",
                  backgroundColor: isActive()
                    ? palette().secondaryContainer
                    : "transparent",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                }}
              >
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: isActive() ? "700" : "500",
                    color: isActive()
                      ? palette().onSecondaryContainer
                      : palette().onSurfaceVariant,
                  }}
                >
                  {nav.label}
                </Text>
              </View>
            );
          })}
        </View>
      ) : null}

      {/* Main Content Area */}
      <View style={{ flex: 1, flexDirection: "column", minWidth: 0 }}>
        {/* Top Bar (`PtiloTopBarPageHost` for `booruHome`) */}
        <View
          testID="site-top-bar"
          style={{
            paddingHorizontal: compact() ? 12 : 16,
            paddingTop: compact() ? 10 : 12,
            paddingBottom: 6,
            flexDirection: compact() ? "column" : "row",
            alignItems: compact() ? "stretch" : "center",
            justifyContent: "space-between",
            rowGap: compact() ? 8 : 0,
            columnGap: 12,
          }}
        >
          {/* Left: Site Title Anchor + Archetype Badge */}
          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
            <View
              style={{
                width: 28,
                height: 28,
                borderRadius: 9,
                borderCurve: "continuous",
                backgroundColor: palette().surfaceHigh,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <PtiloSiteGlyph
                siteKey={props.preset.canonicalKey}
                size={18}
                accessibilityLabel={tr("ingest.site_icon_a11y", { name: props.preset.name })}
                color={() => palette().primary}
                detailColor={() => palette().tertiary}
              />
            </View>
            <Text
              style={{
                fontSize: compact() ? 18 : 20,
                fontWeight: "800",
                color: palette().onSurface,
              }}
            >
              {props.preset.name}
            </Text>
            <Chip
              variant="assist"
              label={props.preset.archetypeBadge}
              selected={false}
            />
          </View>

          {/* Center: Connected Segmented Feed Tabs (reusing nsh-m3 ButtonGroup) */}
          <View testID="site-home-tabs" accessibilityLabel={tr("ingest.site_tabs_a11y")}>
            <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
              {tabs.map((tab) => (
                <ButtonGroupItem
                  testID={`site-home-tab-${tab.id}`}
                  label={tab.label}
                  onPress={() => selectedTabId.set(tab.id)}
                />
              ))}
            </ButtonGroup>
          </View>

          {/* Right: Page Action Strip (reusing nsh-m3 Button) */}
          {!compact() ? (
            <View
              testID="site-page-actions"
              style={{
                flexDirection: "row",
                alignItems: "center",
                columnGap: 6,
              }}
            >
              <Button
                testID="site-action-search"
                variant="tonal"
                size="extraSmall"
                label={tr("common.search")}
                onPress={() => props.onOpenSearch?.()}
              />

              {activeTabSpec()?.supportsDate ? (
                <Button
                  testID="site-action-date"
                  variant={selectedDate() ? "filled" : "tonal"}
                  size="extraSmall"
                  label={selectedDate() ?? tr("detail.stat_date")}
                  onPress={() =>
                    selectedDate.set(selectedDate() ? null : "2026-12-27")
                  }
                />
              ) : null}

              <Button
                testID="site-action-layout"
                variant="outlined"
                size="extraSmall"
                label={layoutMode() === "masonry" ? tr("ingest.site_layout_masonry") : tr("ingest.site_layout_stream")}
                onPress={() =>
                  layoutMode.set(layoutMode() === "masonry" ? "stream" : "masonry")
                }
              />
            </View>
          ) : null}
        </View>

        {/* Rating Filter Chip Strip + Active Date Chip */}
        <View
          testID="site-filter-strip"
          accessibilityLabel={tr("ingest.site_filter_strip_a11y")}
          style={{
            paddingHorizontal: compact() ? 12 : 16,
            paddingBottom: 6,
            flexDirection: "row",
            flexWrap: "wrap",
            alignItems: "center",
            columnGap: 6,
            rowGap: 6,
          }}
        >
          {SITE_RATING_FILTER_OPTIONS.map((opt) => (
            <Chip
              testID={`site-rating-chip-${opt.id}`}
              variant="filter"
              label={opt.label}
              selected={ratingFilter() === opt.id}
              onPress={() => ratingFilter.set(opt.id)}
            />
          ))}

          {activeTabSpec()?.supportsDate && selectedDate() ? (
            <Chip
              testID="site-date-chip-clear"
              variant="filter"
              label={`${selectedDate()} ×`}
              selected={true}
              onPress={() => selectedDate.set(null)}
            />
          ) : null}

          <View
            testID="site-theme-mode-badge"
            style={{
              marginLeft: "auto",
              paddingHorizontal: 8,
              paddingVertical: 3,
              borderRadius: 999,
              backgroundColor: palette().surfaceContainer,
              borderWidth: 1,
              borderColor: palette().outlineHairline,
            }}
          >
            <Text style={{ fontSize: 10.5, fontWeight: "600", color: palette().onSurfaceVariant }}>
              {mode() === "energy" ? "Energy" : "Expressive"}
            </Text>
          </View>
        </View>

        {/* Body: Error State / Empty State / Feed Grid */}
        {errorText() ? (
          <View
            testID="site-error-state"
            style={{ flex: 1, paddingHorizontal: 16, paddingTop: 18 }}
          >
            <Card variant="outlined" radius={20} containerColor="surfaceContainerLow">
              <View style={{ padding: 20, rowGap: 10, alignItems: "center" }}>
                <Text style={{ fontSize: 15, fontWeight: "700", color: palette().error }}>
                  {tr("ptilo.load_failed")}
                </Text>
                <Text style={{ fontSize: 12.5, color: palette().onSurfaceVariant }}>
                  {errorText() ?? tr("ingest.site_connect_error")}
                </Text>
                <Button
                  testID="site-error-retry"
                  variant="filled"
                  size="small"
                  label={tr("common.retry")}
                  onPress={() => props.onRetry?.()}
                />
              </View>
            </Card>
          </View>
        ) : filteredItems().length === 0 ? (
          <View
            testID="site-empty-state"
            style={{ flex: 1, paddingHorizontal: 16, paddingTop: 18 }}
          >
            <Card variant="outlined" radius={20} containerColor="surfaceContainerLow">
              <View style={{ padding: 20, rowGap: 10, alignItems: "center" }}>
                <Text style={{ fontSize: 15, fontWeight: "700", color: palette().onSurface }}>
                  {tr("ingest.site_empty_title")}
                </Text>
                <Text style={{ fontSize: 12.5, color: palette().onSurfaceVariant }}>
                  {tr("ingest.site_empty_subtitle")}
                </Text>
                <Button
                  testID="site-empty-reset"
                  variant="tonal"
                  size="small"
                  label={tr("ingest.site_reset_filters")}
                  onPress={resetFilters}
                />
              </View>
            </Card>
          </View>
        ) : (
          <View
            testID={activeTabSpec()?.usesRankingLayout ? "site-feed-grid-ranking" : "site-feed-grid"}
            style={{
              flex: 1,
              paddingHorizontal: 12,
              paddingTop: 6,
              paddingBottom: compact() ? 16 : 8,
              flexDirection: "row",
              flexWrap: "wrap",
              columnGap: spacing,
              rowGap: spacing,
            }}
          >
            {filteredItems().map((item, idx) =>
              renderFeedCard(item, idx, Boolean(activeTabSpec()?.usesRankingLayout)),
            )}
          </View>
        )}

        {/* Pagination Bar */}
        {!errorText() ? (
          <View
            testID="site-pagination-bar"
            accessibilityLabel={tr("ingest.pagination_a11y")}
            style={{
              paddingHorizontal: compact() ? 12 : 16,
              paddingTop: 4,
              paddingBottom: compact() ? 76 : 12,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              columnGap: 8,
            }}
          >
            <Button
              testID="site-page-prev"
              variant="outlined"
              size="extraSmall"
              label={tr("ingest.page_prev")}
              onPress={() => setPage(pageNumber() - 1)}
            />
            <Text
              testID="site-page-indicator"
              style={{ fontSize: 12, fontWeight: "600", color: palette().onSurfaceVariant }}
            >
              {tr("ingest.page_indicator", { current: pageNumber(), total: pageTotal() })}
            </Text>
            <Button
              testID="site-page-next"
              variant="tonal"
              size="extraSmall"
              label={tr("ingest.page_next")}
              onPress={() => setPage(pageNumber() + 1)}
            />
          </View>
        ) : null}
      </View>

      {/* Mobile Floating Bottom Dock driven by `~/.freya/` mobileDockTabOrder */}
      {compact() ? (
        <View
          testID="site-mobile-dock"
          accessibilityLabel={tr("ingest.mobile_dock_a11y")}
          style={{
            position: "absolute",
            left: 16,
            right: 16,
            bottom: 14,
            height: 56,
            borderRadius: 999,
            backgroundColor: palette().surfaceContainer,
            borderWidth: 1,
            borderColor: palette().outlineHairline,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            columnGap: 12,
            paddingHorizontal: 14,
          }}
        >
          {dock.mobileTabs.map((nav) => {
            const isActive = () => activeNavTab() === nav.id;
            return (
              <View
                role="button"
                testID={`site-mobile-tab-${nav.id}`}
                accessibilityLabel={nav.label}
                onPress={() => activeNavTab.set(nav.id)}
                style={{
                  height: 40,
                  paddingHorizontal: 18,
                  borderRadius: 999,
                  backgroundColor: isActive()
                    ? palette().primaryContainer
                    : "transparent",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                }}
              >
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: isActive() ? "700" : "500",
                    color: isActive()
                      ? palette().onPrimaryContainer
                      : palette().onSurfaceVariant,
                  }}
                >
                  {nav.label}
                </Text>
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}
