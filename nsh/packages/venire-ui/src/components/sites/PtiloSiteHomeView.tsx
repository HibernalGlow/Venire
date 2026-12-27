/**
 * Configuration-driven external site home view (`PtiloSiteHomeView`),
 * ported 1:1 from `vendor/ptilo/flutter/lib/features/discover/ptilo_site_home.dart`,
 * `ptilo_site_top_tabs.dart`, and `ptilo_floating_bottom_dock.dart`.
 *
 * Consumes `FREYA_PTILO_DEFAULTS` (NSH-13) + `resolveSiteDockLayout` (`~/.freya/`
 * `navigation.siteDockLayouts`) and reuses `@venire/ui` `PtiloOverlayArtworkCard`.
 */

import { signal, Text, View, type ImageAsset } from "nsh";
import { FREYA_PTILO_DEFAULTS } from "../../tokens/freya_defaults";
import { VENIRE_EXPRESSIVE_SURFACES } from "../../tokens/venire_theme";
import {
  PtiloOverlayArtworkCard,
  type PtiloOverlayArtworkData,
} from "../cards/PtiloOverlayArtworkCard";
import { PtiloSiteGlyph } from "./PtiloSiteGlyph";
import {
  resolveBooruCardTitle,
  resolveSiteDockLayout,
  resolveSiteHomeTabs,
  type SitePresetConfig,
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
  readonly isCompact?: () => boolean;
  readonly initialTabId?: string;
  readonly initialDate?: string | null;
  readonly initialNavTabId?: string;
  readonly onOpenSearch?: () => void;
  readonly onOpenDetail?: (id: string) => void;
  readonly testID?: string;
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
  const bookmarkedIds = signal<ReadonlySet<string>>(new Set());

  const activeTabSpec = () =>
    tabs.find((t) => t.id === selectedTabId()) ?? tabs[0];

  const palette = () =>
    props.isDark() ? VENIRE_EXPRESSIVE_SURFACES.dark : VENIRE_EXPRESSIVE_SURFACES.light;

  const compact = () => (props.isCompact ? props.isCompact() : false);

  const toggleBookmark = (id: string) => {
    const next = new Set(bookmarkedIds());
    if (next.has(id)) next.delete(id);
    else next.add(id);
    bookmarkedIds.set(next);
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
    return {
      id: item.id,
      title: semanticTitle || item.fallbackTitle || "",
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

  return (
    <View
      testID={props.testID ?? `site-home-${props.preset.canonicalKey}`}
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
          {/* Site Workspace Emblem */}
          <View
            testID="site-workspace-emblem"
            style={{
              width: 42,
              height: 42,
              borderRadius: 14,
              borderCurve: "continuous",
              backgroundColor: props.preset.accentColor,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <PtiloSiteGlyph
              siteKey={props.preset.canonicalKey}
              size={22}
              color={() => "#FFFFFF"}
              detailColor={() => "rgba(255, 255, 255, 0.85)"}
            />
          </View>

          <View style={{ height: 4 }} />

          {dock.desktopTabs.map((nav) => {
            const isActive = () => activeNavTab() === nav.id;
            return (
              <View
                role="button"
                testID={`site-rail-tab-${nav.id}`}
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
            paddingBottom: 8,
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
            <View
              style={{
                paddingHorizontal: 7,
                paddingVertical: 2,
                borderRadius: 999,
                backgroundColor: palette().secondaryContainer,
              }}
            >
              <Text
                style={{
                  fontSize: 10.5,
                  fontWeight: "700",
                  color: palette().onSecondaryContainer,
                }}
              >
                {props.preset.archetypeBadge}
              </Text>
            </View>
          </View>

          {/* Center: Connected Segmented Feed Tabs (`resolveSiteHomeTabs`) */}
          <View
            testID="site-home-tabs"
            style={{
              flexDirection: "row",
              alignItems: "center",
              backgroundColor: palette().surfaceContainer,
              borderRadius: 999,
              padding: 3,
              columnGap: 2,
              borderWidth: 1,
              borderColor: palette().outlineHairline,
            }}
          >
            {tabs.map((tab) => {
              const selected = () => selectedTabId() === tab.id;
              return (
                <View
                  role="button"
                  testID={`site-home-tab-${tab.id}`}
                  onPress={() => selectedTabId.set(tab.id)}
                  style={{
                    height: compact() ? 30 : 34,
                    paddingHorizontal: compact() ? 10 : 14,
                    borderRadius: 999,
                    backgroundColor: selected()
                      ? palette().primaryContainer
                      : "transparent",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                  }}
                >
                  <Text
                    style={{
                      fontSize: compact() ? 11.5 : 12.5,
                      fontWeight: selected() ? "700" : "500",
                      color: selected()
                        ? palette().onPrimaryContainer
                        : palette().onSurfaceVariant,
                    }}
                  >
                    {tab.label}
                  </Text>
                </View>
              );
            })}
          </View>

          {/* Right: Page Action Strip (`search`, `date`, `layout`, `collect`, `refresh`) */}
          {!compact() ? (
            <View
              testID="site-page-actions"
              style={{
                flexDirection: "row",
                alignItems: "center",
                columnGap: 6,
              }}
            >
              <View
                role="button"
                testID="site-action-search"
                onPress={() => props.onOpenSearch?.()}
                style={{
                  height: 34,
                  paddingHorizontal: 11,
                  borderRadius: 999,
                  backgroundColor: palette().surfaceHigh,
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: "600", color: palette().onSurface }}>
                  搜索
                </Text>
              </View>

              {activeTabSpec()?.supportsDate ? (
                <View
                  role="button"
                  testID="site-action-date"
                  onPress={() =>
                    selectedDate.set(selectedDate() ? null : "2026-12-27")
                  }
                  style={{
                    height: 34,
                    paddingHorizontal: 11,
                    borderRadius: 999,
                    backgroundColor: selectedDate()
                      ? palette().primaryContainer
                      : palette().surfaceHigh,
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: "600",
                      color: selectedDate()
                        ? palette().onPrimaryContainer
                        : palette().onSurface,
                    }}
                  >
                    {selectedDate() ?? "日期"}
                  </Text>
                </View>
              ) : null}

              <View
                role="button"
                testID="site-action-layout"
                onPress={() =>
                  layoutMode.set(layoutMode() === "masonry" ? "stream" : "masonry")
                }
                style={{
                  height: 34,
                  paddingHorizontal: 11,
                  borderRadius: 999,
                  backgroundColor: palette().surfaceHigh,
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: "600", color: palette().onSurface }}>
                  {layoutMode() === "masonry" ? "瀑布流" : "信息流"}
                </Text>
              </View>
            </View>
          ) : null}
        </View>

        {/* Active Date Filter Chip (when popular tab has date selected) */}
        {activeTabSpec()?.supportsDate && selectedDate() ? (
          <View
            testID="site-date-chip-row"
            style={{
              paddingHorizontal: compact() ? 12 : 16,
              paddingBottom: 6,
              flexDirection: "row",
              alignItems: "center",
            }}
          >
            <View
              role="button"
              testID="site-date-chip-clear"
              onPress={() => selectedDate.set(null)}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 4,
                borderRadius: 999,
                backgroundColor: palette().tertiaryContainer,
                cursor: "pointer",
              }}
            >
              <Text style={{ fontSize: 11.5, fontWeight: "600", color: palette().onSurface }}>
                {`${selectedDate()} ×`}
              </Text>
            </View>
          </View>
        ) : null}

        {/* Feed Grid: matches `ptilo_site_home.dart:460-480` (`usesRankingLayout ? buildPtiloRankingFeed : buildPtiloRecommendationFeed`) */}
        {activeTabSpec()?.usesRankingLayout ? (
          <View
            testID="site-feed-grid-ranking"
            style={{
              flex: 1,
              paddingHorizontal: 12,
              paddingTop: 6,
              paddingBottom: compact() ? 76 : 16,
              flexDirection: "row",
              flexWrap: "wrap",
              columnGap: spacing,
              rowGap: spacing,
            }}
          >
            {props.items.map((item, idx) => {
              const cardWidth = compact() ? 170 : 196;
              const ratio = item.aspectRatio ?? 0.75;
              const cardHeight = Math.round(cardWidth / ratio);
              return (
                <PtiloOverlayArtworkCard
                  artwork={toOverlayData(item, idx, true)}
                  bookmarked={() => bookmarkedIds().has(item.id)}
                  onToggleBookmark={() => toggleBookmark(item.id)}
                  onOpenDetail={() => props.onOpenDetail?.(item.id)}
                  width={cardWidth}
                  height={cardHeight}
                  isDark={props.isDark}
                  testID={`site-ranking-card-${item.id}`}
                />
              );
            })}
          </View>
        ) : (
          <View
            testID="site-feed-grid"
            style={{
              flex: 1,
              paddingHorizontal: 12,
              paddingTop: 6,
              paddingBottom: compact() ? 76 : 16,
              flexDirection: "row",
              flexWrap: "wrap",
              columnGap: spacing,
              rowGap: spacing,
            }}
          >
            {props.items.map((item, idx) => {
              const cardWidth = compact() ? 170 : 196;
              const ratio = item.aspectRatio ?? 0.75;
              const cardHeight = Math.round(cardWidth / ratio);
              return (
                <PtiloOverlayArtworkCard
                  artwork={toOverlayData(item, idx, false)}
                  bookmarked={() => bookmarkedIds().has(item.id)}
                  onToggleBookmark={() => toggleBookmark(item.id)}
                  onOpenDetail={() => props.onOpenDetail?.(item.id)}
                  width={cardWidth}
                  height={cardHeight}
                  isDark={props.isDark}
                  testID={`site-feed-card-${item.id}`}
                />
              );
            })}
          </View>
        )}
      </View>

      {/* Mobile Floating Bottom Dock driven by `~/.freya/` mobileDockTabOrder */}
      {compact() ? (
        <View
          testID="site-mobile-dock"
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
