/**
 * Primary Bento sections for `PtiloDiscoverPage`:
 * Hottest hero bento, Latest pulse strip, and Monthly curated bento.
 */

import { Image, Text, View } from "nsh";
import { VenireExpressiveCarousel } from "../../packages/venire-ui/src/components/carousel/VenireExpressiveCarousel";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import {
  useVenireExpressiveTheme,
  VENIRE_SHAPE_TOKENS,
  VenireCoverTintedBentoCard,
  VenireSuperellipseSurface,
} from "../../packages/venire-ui/src/components/expressive";
import type { LivePtiloArtwork } from "../src/ptiloBackend";
import {
  DISCOVER_ICON_SVGS,
  DiscoverArtworkHeroTile,
  DiscoverIcon,
  DiscoverShapeBadge,
  useDiscoverSemanticPalette,
  WidgetEditHeader,
} from "./ptilo_discover_page_shared";

// ---------------------------------------------------------------------------
// Bento Section 1: 当前最热 (Batch 2 `VenireCoverTintedBentoCard`: Cookie12 + 0.30 tint + ButtonGroup)
// ---------------------------------------------------------------------------

export function DiscoverHottestHeroBento(props: {
  items: readonly LivePtiloArtwork[];
  isDark: () => boolean;
  height: number;
  compact: boolean;
  isEditing: boolean;
  bookmarkedIds: () => readonly string[];
  onOpenDetail?: (art: LivePtiloArtwork) => void;
  onOpenReader?: (art: LivePtiloArtwork) => void;
  onToggleBookmark?: (id: string) => void;
  onOpenRanking: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const p = useDiscoverSemanticPalette();
  const hero = props.items[0];
  const second = props.items[1];
  const third = props.items[2];
  if (!hero) return null;

  const heroSaved = () => props.bookmarkedIds().includes(hero.id);
  const heroCoverH = Math.max(120, props.height - (props.compact ? 142 : 160));
  const subCoverH = Math.max(68, Math.round((props.height - (props.compact ? 142 : 164)) * 0.48));

  return (
    <View class="relative flex-col" style={{ gap: 8 }}>
      {props.isEditing ? <WidgetEditHeader title={tr("discover.hottest_now")} spanLabel="2×2" /> : null}
      <View class="flex-row" style={{ gap: props.compact ? 8 : 12 }}>
        {/* Left #1 Hero using real `VenireCoverTintedBentoCard` (rankHero + Cookie12 + Connected ButtonGroup) */}
        <View style={{ flex: 6, minWidth: 0 }}>
          <VenireCoverTintedBentoCard
            testID="discover-hot-hero-card"
            variant="rankHero"
            coverSeedColor={theme().isEnergy ? theme().colors.surfaceContainerHigh : theme().colors.primary}
            tintFraction={theme().isEnergy ? 0 : undefined}
            rankBadgeText="#1"
            durationBadgeText={(hero.pageCount ?? 1) > 1 ? `${hero.pageCount}P` : tr("discover.hottest_now")}
            title={hero.title}
            subtitle={hero.artistName}
            metrics={[tr("discover.bookmark_count", { count: hero.bookmarkCount }), hero.isAi ? tr("discover.ai_work") : tr("discover.original_pick")]}
            coverHeight={heroCoverH}
            cover={
              <Image
                src={hero.cover}
                class="w-full h-full"
                style={{ objectFit: "cover" }}
              />
            }
            actions={[
              {
                label: tr("common.details"),
                iconSource: DISCOVER_ICON_SVGS.sparkle,
                onPress: () => props.onOpenDetail?.(hero),
                testID: "discover-hot-hero-open",
              },
              {
                label: heroSaved() ? tr("following.action_bookmarked") : tr("following.action_bookmark"),
                iconSource: DISCOVER_ICON_SVGS.heart,
                selected: heroSaved(),
                onPress: () => props.onToggleBookmark?.(hero.id),
                testID: "discover-hot-hero-bookmark",
              },
            ]}
            onPress={() => (props.onOpenDetail ?? props.onOpenReader)?.(hero)}
          />
        </View>

        {/* Right #2 / #3 `VenireCoverTintedBentoCard` (rankSubCard) + CTA Pill (flex 4) */}
        <View class="flex-col" style={{ flex: 4, gap: props.compact ? 8 : 10, minWidth: 0 }}>
          {second ? (
            <VenireCoverTintedBentoCard
              testID="discover-hot-sub-card-2"
              variant="rankSubCard"
              coverSeedColor={theme().isEnergy ? theme().colors.surfaceContainerHigh : theme().colors.secondary}
              tintFraction={theme().isEnergy ? 0 : undefined}
              rankBadgeText="#2"
              title={second.title}
              subtitle={second.artistName}
              coverHeight={subCoverH}
              cover={
                <Image
                  src={second.cover}
                  class="w-full h-full"
                  style={{ objectFit: "cover" }}
                />
              }
              onPress={() => (props.onOpenDetail ?? props.onOpenReader)?.(second)}
            />
          ) : null}
          {third ? (
            <VenireCoverTintedBentoCard
              testID="discover-hot-sub-card-3"
              variant="rankSubCard"
              coverSeedColor={theme().isEnergy ? theme().colors.surfaceContainerHigh : theme().colors.tertiary}
              tintFraction={theme().isEnergy ? 0 : undefined}
              rankBadgeText="#3"
              title={third.title}
              subtitle={third.artistName}
              coverHeight={subCoverH}
              cover={
                <Image
                  src={third.cover}
                  class="w-full h-full"
                  style={{ objectFit: "cover" }}
                />
              }
              onPress={() => (props.onOpenDetail ?? props.onOpenReader)?.(third)}
            />
          ) : null}
          <View
            role="button"
            testID="discover-open-hot-ranking"
            accessibilityLabel={tr("discover.open_hot_ranking_a11y", { count: Math.max(30, props.items.length) })}
            accessibilityState={{ disabled: false }}
            onPress={props.onOpenRanking}
            class="flex-row items-center justify-center rounded-full"
            style={{
              height: props.compact ? 38 : 44,
              paddingHorizontal: 14,
              flexShrink: 0,
              backgroundColor: p().primaryContainer,
              gap: 5,
            }}
          >
            <Text style={{ fontSize: 13, fontWeight: "800", color: p().onPrimaryContainer }}>
              {tr("discover.hot_ranking_cta", { count: Math.max(30, props.items.length) })}
            </Text>
            <DiscoverIcon name="chevronRight" size={14} color="onPrimaryContainer" />
          </View>
        </View>
      </View>
    </View>
  );
}


// ---------------------------------------------------------------------------
// Bento Section 3: 最新投稿 (`VenireSuperellipseSurface` + guarded teal pulse strip)
// ---------------------------------------------------------------------------

export function DiscoverLatestPulseStrip(props: {
  items: readonly LivePtiloArtwork[];
  isDark: () => boolean;
  compact: boolean;
  isEditing: boolean;
  bookmarkedIds: () => readonly string[];
  onOpenDetail?: (art: LivePtiloArtwork) => void;
  onOpenReader?: (art: LivePtiloArtwork) => void;
  onToggleBookmark?: (id: string) => void;
  onOpenLatest: () => void;
}) {
  const p = useDiscoverSemanticPalette();
  const stripH = props.compact ? 188 : 224;
  const cardW = Math.max(116, Math.min(192, (stripH - (props.compact ? 24 : 32)) * 0.78));

  return (
    <View class="flex-col" style={{ gap: 8 }}>
      {props.isEditing ? <WidgetEditHeader title={tr("discover.channel_latest")} spanLabel="2×1" /> : null}
      <VenireSuperellipseSurface
        radius={VENIRE_SHAPE_TOKENS.extraLargeIncreased}
        fillColor={p().tealCardBg}
        class="flex-row overflow-hidden"
        style={{
          height: stripH,
          padding: props.compact ? 12 : 16,
          gap: props.compact ? 10 : 12,
          overflow: "hidden",
        }}
      >
        {/* Left Pulse Anchor Rail */}
        <View
          role="button"
          testID="discover-open-latest"
          accessibilityLabel={tr("discover.open_latest_a11y", { count: Math.max(30, props.items.length) })}
          accessibilityState={{ disabled: false }}
          onPress={props.onOpenLatest}
          class="flex-col justify-between shrink-0"
          style={{ width: props.compact ? 78 : 94, paddingVertical: props.compact ? 4 : 6, flexShrink: 0 }}
        >
          <DiscoverShapeBadge
            size={props.compact ? 36 : 40}
            shape="verySunny"
            containerColor="tertiary"
            contentColor="onTertiary"
            glyph="sparkle"
          />
          <View class="flex-col" style={{ gap: 2 }}>
            <Text
              style={{
                fontSize: props.compact ? 32 : 36,
                fontWeight: "900",
                lineHeight: props.compact ? 34 : 38,
                color: p().tealCardFg,
              }}
            >
              {`${Math.max(30, props.items.length)}`}
            </Text>
            <Text
              style={{
                fontSize: 12,
                fontWeight: "800",
                color: p().tealCardFg,
              }}
            >
              {tr("discover.latest_posts_cta")}
            </Text>
          </View>
        </View>

        {/* Right Horizontal Artwork Strip */}
        {props.items.length === 0 ? (
          <View
            class="items-center justify-center"
            style={{ minWidth: 180, paddingHorizontal: 14 }}
            accessibilityLabel={tr("discover.latest_empty_a11y")}
          >
            <Text style={{ fontSize: 12, fontWeight: "600", color: p().tealCardFg }}>
              {tr("discover.latest_empty_hint")}
            </Text>
          </View>
        ) : (
          <View class="flex-1" style={{ minWidth: 0 }}>
            <VenireExpressiveCarousel testID="discover-latest-carousel" layout="uncontained" embedded
              count={props.items.length} itemExtent={cardW} radius={16}
              renderPage={i => {
                const art = props.items[i];
                const saved = props.bookmarkedIds().includes(art.id);
                const initial = Array.from(art.artistName)[0] ?? tr("discover.artist_initial_fallback");
                return (
                  <View
                    role="button"
                    accessibilityLabel={`${tr("discover.artwork_a11y", { title: art.title, artist: art.artistName })}${(art.pageCount ?? 1) > 1 ? tr("discover.artwork_pages_suffix", { count: art.pageCount }) : ""}${art.isAi ? tr("discover.artwork_ai_suffix") : ""}${saved ? tr("discover.artwork_saved_suffix") : ""}`}
                    accessibilityState={{ selected: saved }}
                    onPress={() => (props.onOpenDetail ?? props.onOpenReader)?.(art)}
                    onLongPress={() => props.onOpenReader?.(art)}
                    style={{ width: cardW, height: "100%" }}
                  >
                    <VenireSuperellipseSurface
                      radius={VENIRE_SHAPE_TOKENS.large}
                      fillColor={p().tealCardBg}
                      class="relative overflow-hidden h-full w-full"
                      style={{ borderRadius: VENIRE_SHAPE_TOKENS.large, overflow: "hidden" }}
                    >
                      <Image
                        src={art.cover}
                        class="w-full h-full"
                        style={{ objectFit: "cover" }}
                      />
                      <View
                        class="absolute flex-row items-center"
                        style={{ top: 8, left: 8, gap: 4 }}
                      >
                        {(art.pageCount ?? 1) > 1 ? (
                          <View
                            class="rounded-full"
                            style={{
                              paddingHorizontal: 7,
                              paddingVertical: 2.5,
                              backgroundColor: p().surfaceHighest,
                            }}
                          >
                            <Text style={{ fontSize: 10, fontWeight: "800", color: p().onSurface }}>
                              {`${art.pageCount}P`}
                            </Text>
                          </View>
                        ) : null}
                        {art.isAi ? (
                          <View
                            class="rounded-full"
                            style={{
                              paddingHorizontal: 7,
                              paddingVertical: 2.5,
                              backgroundColor: p().tealCardBg,
                            }}
                          >
                            <Text style={{ fontSize: 10, fontWeight: "800", color: p().tealCardFg }}>
                              AI
                            </Text>
                          </View>
                        ) : null}
                      </View>

                      <View
                        class="absolute left-0 right-0 bottom-0 flex-col"
                        style={{
                          paddingLeft: 10,
                          paddingRight: 10,
                          paddingTop: 10,
                          paddingBottom: 9,
                          backgroundColor: p().surfaceHighest,
                          gap: 4,
                        }}
                      >
                        <Text
                          style={{ fontSize: 12, fontWeight: "800", lineHeight: 15, color: p().onSurface }}
                        >
                          {art.title}
                        </Text>
                        <View class="flex-row items-center justify-between" style={{ gap: 6 }}>
                          <View class="flex-row items-center flex-1" style={{ gap: 5, minWidth: 0 }}>
                            <View
                              class="rounded-full items-center justify-center shrink-0"
                              style={{
                                width: 18,
                                height: 18,
                                flexShrink: 0,
                                backgroundColor: p().primaryContainer,
                              }}
                            >
                              <Text style={{ fontSize: 9, fontWeight: "700", color: p().onPrimaryContainer }}>
                                {initial}
                              </Text>
                            </View>
                            <Text
                              style={{
                                fontSize: 10.5,
                                color: p().onSurfaceVariant,
                                fontWeight: "600",
                                minWidth: 0,
                                flexShrink: 1,
                              }}
                            >
                              {art.artistName}
                            </Text>
                          </View>
                          <View
                            role="button"
                            accessibilityLabel={saved ? tr("discover.unbookmark_item_a11y", { title: art.title }) : tr("discover.bookmark_item_a11y", { title: art.title })}
                            accessibilityState={{ selected: saved, disabled: !props.onToggleBookmark }}
                            onPress={() => props.onToggleBookmark?.(art.id)}
                            class="items-center justify-center shrink-0"
                            style={{ width: 24, height: 24, flexShrink: 0 }}
                          >
                            <DiscoverIcon
                              name="heart"
                              size={14}
                              color={saved ? p().error : p().onSurfaceVariant}
                            />
                          </View>
                        </View>
                      </View>
                    </VenireSuperellipseSurface>
                  </View>
                );
              }} />
          </View>
        )}
      </VenireSuperellipseSurface>
    </View>
  );
}


// ---------------------------------------------------------------------------
// Bento Section 4: 本月收藏 (`VenireSuperellipseSurface` + guarded olive curated Bento)
// ---------------------------------------------------------------------------

export function DiscoverMonthlyCuratedBento(props: {
  items: readonly LivePtiloArtwork[];
  isDark: () => boolean;
  height: number;
  isEditing: boolean;
  onOpenDetail?: (art: LivePtiloArtwork) => void;
  onOpenReader?: (art: LivePtiloArtwork) => void;
  onOpenMonthly: () => void;
}) {
  const p = useDiscoverSemanticPalette();
  const first = props.items[0];
  const second = props.items[1];
  const third = props.items[2];
  if (!first) return null;

  return (
    <View class="flex-col" style={{ gap: 8 }}>
      {props.isEditing ? <WidgetEditHeader title={tr("discover.monthly_bookmarks")} spanLabel="2×2" /> : null}
      <VenireSuperellipseSurface
        radius={VENIRE_SHAPE_TOKENS.extraLargeIncreased}
        fillColor={p().monthlyCardBg}
        class="flex-col"
        style={{
          height: props.height,
          padding: 18,
          gap: 14,
        }}
      >
        <View class="flex-row items-center justify-between" style={{ gap: 8 }}>
          <View class="flex-row items-center" style={{ gap: 9, minWidth: 0, flexShrink: 1 }}>
            <View style={{ flexShrink: 0 }}>
              <DiscoverShapeBadge
                size={32}
                shape="cookie7Sided"
                containerColor="secondary"
                contentColor="onSecondary"
                glyph="sparkle"
              />
            </View>
            <Text style={{ fontSize: 19, fontWeight: "900", color: p().monthlyCardFg, minWidth: 0, flexShrink: 1 }}>
              {tr("discover.monthly_bookmarks")}
            </Text>
          </View>
          <View
            role="button"
            accessibilityLabel={tr("discover.open_monthly_a11y", { count: Math.max(30, props.items.length) })}
            accessibilityState={{ disabled: false }}
            onPress={props.onOpenMonthly}
            class="flex-row items-center rounded-full"
            style={{
              paddingHorizontal: 13,
              paddingVertical: 5.5,
              flexShrink: 0,
              backgroundColor: p().surfaceHigh,
              gap: 4,
            }}
          >
            <Text style={{ fontSize: 11.5, fontWeight: "800", color: p().onSurface }}>
              {tr("discover.monthly_count_pill", { count: Math.max(30, props.items.length) })}
            </Text>
            <DiscoverIcon name="chevronRight" size={12} color={p().onSurface} />
          </View>
        </View>

        <View class="flex-row flex-1" style={{ gap: 10 }}>
          <View style={{ flex: 5, minWidth: 0 }}>
            <DiscoverArtworkHeroTile
              artwork={first}
              radius={VENIRE_SHAPE_TOKENS.extraLarge}
              showArtist={true}
              onPress={() => (props.onOpenDetail ?? props.onOpenReader)?.(first)}
              overlayTopLeft={
                <View
                  class="flex-row items-center rounded-full"
                  style={{
                    paddingHorizontal: 9,
                    paddingVertical: 4,
                    backgroundColor: p().monthlyBadgeBg,
                    gap: 4,
                  }}
                >
                  <DiscoverIcon name="heart" size={11} color={p().monthlyBadgeFg} />
                  <Text style={{ fontSize: 11, fontWeight: "800", color: p().monthlyBadgeFg }}>
                    {`${first.bookmarkCount}`}
                  </Text>
                </View>
              }
            />
          </View>
          <View class="flex-col" style={{ flex: 5, gap: 10, minWidth: 0 }}>
            {second ? (
              <DiscoverArtworkHeroTile
                artwork={second}
                radius={VENIRE_SHAPE_TOKENS.large}
                onPress={() => (props.onOpenDetail ?? props.onOpenReader)?.(second)}
                overlayTopLeft={
                  <View
                    class="flex-row items-center rounded-full"
                    style={{
                      paddingHorizontal: 8,
                      paddingVertical: 3,
                      backgroundColor: p().monthlyBadgeBg,
                      gap: 4,
                    }}
                  >
                    <DiscoverIcon name="heart" size={10} color={p().monthlyBadgeFg} />
                    <Text style={{ fontSize: 10.5, fontWeight: "800", color: p().monthlyBadgeFg }}>
                      {`${second.bookmarkCount}`}
                    </Text>
                  </View>
                }
              />
            ) : null}
            {third ? (
              <DiscoverArtworkHeroTile
                artwork={third}
                radius={VENIRE_SHAPE_TOKENS.large}
                onPress={() => (props.onOpenDetail ?? props.onOpenReader)?.(third)}
                overlayTopLeft={
                  <View
                    class="flex-row items-center rounded-full"
                    style={{
                      paddingHorizontal: 8,
                      paddingVertical: 3,
                      backgroundColor: p().monthlyBadgeBg,
                      gap: 4,
                    }}
                  >
                    <DiscoverIcon name="heart" size={10} color={p().monthlyBadgeFg} />
                    <Text style={{ fontSize: 10.5, fontWeight: "800", color: p().monthlyBadgeFg }}>
                      {`${third.bookmarkCount}`}
                    </Text>
                  </View>
                }
              />
            ) : null}
          </View>
        </View>
      </VenireSuperellipseSurface>
    </View>
  );
}

