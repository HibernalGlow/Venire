/**
 * Primary Bento sections for `PtiloDiscoverPage`:
 * Hottest hero bento, Latest pulse strip, and Monthly curated bento.
 */

import { Image, Scroll, Text, View } from "nsh";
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
  const heroCoverH = Math.max(120, props.height - (props.compact ? 140 : 158));
  const subCoverH = Math.max(66, Math.round((props.height - (props.compact ? 140 : 162)) * 0.48));

  return (
    <View class="relative flex-col" style={{ gap: 6 }}>
      {props.isEditing ? <WidgetEditHeader title="当前最热" spanLabel="2×2" /> : null}
      <View class="flex-row" style={{ gap: 10 }}>
        {/* Left #1 Hero using real `VenireCoverTintedBentoCard` (rankHero + Cookie12 + Connected ButtonGroup) */}
        <View style={{ flex: 6 }}>
          <VenireCoverTintedBentoCard
            testID="discover-hot-hero-card"
            variant="rankHero"
            coverSeedColor={theme().isEnergy ? theme().colors.surfaceContainerHigh : theme().colors.primary}
            rankBadgeText="#1"
            durationBadgeText={(hero.pageCount ?? 1) > 1 ? `${hero.pageCount}P` : "当前最热"}
            title={hero.title}
            subtitle={hero.artistName}
            metrics={[`收藏 ${hero.bookmarkCount}`, hero.isAi ? "AI 作品" : "原画精选"]}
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
                label: "详情",
                iconSource: DISCOVER_ICON_SVGS.sparkle,
                onPress: () => props.onOpenDetail?.(hero),
                testID: "discover-hot-hero-open",
              },
              {
                label: heroSaved() ? "已收藏" : "收藏",
                iconSource: DISCOVER_ICON_SVGS.heart,
                selected: heroSaved(),
                onPress: () => props.onToggleBookmark?.(hero.id),
                testID: "discover-hot-hero-bookmark",
              },
            ]}
            onPress={() => (props.onOpenReader ?? props.onOpenDetail)?.(hero)}
          />
        </View>

        {/* Right #2 / #3 `VenireCoverTintedBentoCard` (rankSubCard) + CTA Pill (flex 4) */}
        <View class="flex-col" style={{ flex: 4, gap: 8 }}>
          {second ? (
            <VenireCoverTintedBentoCard
              testID="discover-hot-sub-card-2"
              variant="rankSubCard"
              coverSeedColor={theme().isEnergy ? theme().colors.surfaceContainerHigh : theme().colors.secondary}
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
              onPress={() => (props.onOpenReader ?? props.onOpenDetail)?.(second)}
            />
          ) : null}
          {third ? (
            <VenireCoverTintedBentoCard
              testID="discover-hot-sub-card-3"
              variant="rankSubCard"
              coverSeedColor={theme().isEnergy ? theme().colors.surfaceContainerHigh : theme().colors.tertiary}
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
              onPress={() => (props.onOpenReader ?? props.onOpenDetail)?.(third)}
            />
          ) : null}
          <View
            role="button"
            testID="discover-open-hot-ranking"
            onPress={props.onOpenRanking}
            class="flex-row items-center justify-center rounded-full"
            style={{
              height: props.compact ? 38 : 42,
              backgroundColor: p().primaryContainer,
              gap: 5,
            }}
          >
            <Text style={{ fontSize: 13, fontWeight: "800", color: p().onPrimaryContainer }}>
              {`热榜 ${Math.max(30, props.items.length)}+`}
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
  const stripH = props.compact ? 186 : 216;
  const cardW = props.compact ? 132 : 148;

  return (
    <View class="flex-col" style={{ gap: 6 }}>
      {props.isEditing ? <WidgetEditHeader title="最新作品" spanLabel="2×1" /> : null}
      <VenireSuperellipseSurface
        radius={VENIRE_SHAPE_TOKENS.extraLargeIncreased}
        fillColor={p().tealCardBg}
        class="flex-row overflow-hidden"
        style={{
          height: stripH,
          padding: 14,
          gap: 10,
          overflow: "hidden",
        }}
      >
        {/* Left Pulse Anchor Rail */}
        <View
          role="button"
          testID="discover-open-latest"
          onPress={props.onOpenLatest}
          class="flex-col justify-between shrink-0"
          style={{ width: props.compact ? 82 : 90, paddingVertical: 4 }}
        >
          <DiscoverShapeBadge
            size={38}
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
              最新投稿 →
            </Text>
          </View>
        </View>

        {/* Right Horizontal Artwork Strip */}
        <Scroll horizontal={true} class="flex-1">
          <View class="flex-row h-full" style={{ gap: 10, paddingRight: 8 }}>
            {props.items.map((art) => {
              const saved = props.bookmarkedIds().includes(art.id);
              const initial = Array.from(art.artistName)[0] ?? "画";
              return (
                <View
                  role="button"
                  onPress={() => (props.onOpenReader ?? props.onOpenDetail)?.(art)}
                  onLongPress={() => props.onOpenDetail?.(art)}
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
                            backgroundColor: "rgba(0,0,0,0.62)",
                          }}
                        >
                          <Text class="text-white font-extrabold" style={{ fontSize: 10 }}>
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
                        paddingLeft: 9,
                        paddingRight: 9,
                        paddingTop: 18,
                        paddingBottom: 8,
                        backgroundColor: "rgba(0,0,0,0.52)",
                        gap: 4,
                      }}
                    >
                      <Text
                        class="text-white font-extrabold"
                        style={{ fontSize: 12, lineHeight: 15 }}
                      >
                        {art.title}
                      </Text>
                      <View class="flex-row items-center justify-between" style={{ gap: 6 }}>
                        <View class="flex-row items-center flex-1" style={{ gap: 5 }}>
                          <View
                            class="rounded-full items-center justify-center shrink-0"
                            style={{
                              width: 18,
                              height: 18,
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
                              color: "rgba(255,255,255,0.85)",
                              fontWeight: "600",
                            }}
                          >
                            {art.artistName}
                          </Text>
                        </View>
                        <View
                          role="button"
                          onPress={() => props.onToggleBookmark?.(art.id)}
                          class="items-center justify-center shrink-0"
                          style={{ width: 20, height: 20 }}
                        >
                          <DiscoverIcon
                            name="heart"
                            size={14}
                            color={saved ? p().error : "rgba(255,255,255,0.82)"}
                          />
                        </View>
                      </View>
                    </View>
                  </VenireSuperellipseSurface>
                </View>
              );
            })}
          </View>
        </Scroll>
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
    <View class="flex-col" style={{ gap: 6 }}>
      {props.isEditing ? <WidgetEditHeader title="本月收藏" spanLabel="2×2" /> : null}
      <VenireSuperellipseSurface
        radius={VENIRE_SHAPE_TOKENS.extraLargeIncreased}
        fillColor={p().monthlyCardBg}
        class="flex-col"
        style={{
          height: props.height,
          padding: 16,
          gap: 12,
        }}
      >
        <View class="flex-row items-center justify-between">
          <View class="flex-row items-center" style={{ gap: 8 }}>
            <DiscoverShapeBadge
              size={30}
              shape="cookie7Sided"
              containerColor="secondary"
              contentColor="onSecondary"
              glyph="sparkle"
            />
            <Text style={{ fontSize: 18, fontWeight: "900", color: p().monthlyCardFg }}>
              本月收藏
            </Text>
          </View>
          <View
            role="button"
            onPress={props.onOpenMonthly}
            class="flex-row items-center rounded-full"
            style={{
              paddingHorizontal: 12,
              paddingVertical: 5,
              backgroundColor: p().surfaceHigh,
              gap: 4,
            }}
          >
            <Text style={{ fontSize: 11.5, fontWeight: "800", color: p().onSurface }}>
              {`${Math.max(30, props.items.length)} 佳作`}
            </Text>
            <DiscoverIcon name="chevronRight" size={12} color={p().onSurface} />
          </View>
        </View>

        <View class="flex-row flex-1" style={{ gap: 10 }}>
          <View style={{ flex: 5 }}>
            <DiscoverArtworkHeroTile
              artwork={first}
              radius={VENIRE_SHAPE_TOKENS.extraLarge}
              showArtist={true}
              onPress={() => (props.onOpenReader ?? props.onOpenDetail)?.(first)}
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
          <View class="flex-col" style={{ flex: 5, gap: 10 }}>
            {second ? (
              <DiscoverArtworkHeroTile
                artwork={second}
                radius={VENIRE_SHAPE_TOKENS.large}
                onPress={() => (props.onOpenReader ?? props.onOpenDetail)?.(second)}
                overlayTopLeft={
                  <View
                    class="flex-row items-center rounded-full"
                    style={{
                      paddingHorizontal: 8,
                      paddingVertical: 3,
                      backgroundColor: "rgba(0,0,0,0.62)",
                      gap: 4,
                    }}
                  >
                    <DiscoverIcon name="heart" size={10} color="rgba(255,255,255,0.95)" />
                    <Text class="text-white font-extrabold" style={{ fontSize: 10.5 }}>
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
                onPress={() => (props.onOpenReader ?? props.onOpenDetail)?.(third)}
                overlayTopLeft={
                  <View
                    class="flex-row items-center rounded-full"
                    style={{
                      paddingHorizontal: 8,
                      paddingVertical: 3,
                      backgroundColor: "rgba(0,0,0,0.62)",
                      gap: 4,
                    }}
                  >
                    <DiscoverIcon name="heart" size={10} color="rgba(255,255,255,0.95)" />
                    <Text class="text-white font-extrabold" style={{ fontSize: 10.5 }}>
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

