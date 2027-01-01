/**
 * Shelf sections for `PtiloDiscoverPage`:
 * Hot tags shelf, Pixivision spotlight shelf, and Shaft rankings entry strip.
 */

import { Image, Scroll, Text, View } from "nsh";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import { Badge, Chip } from "nsh-m3";
import { VenireExpressiveCarousel } from "../../packages/venire-ui/src/components/carousel/VenireExpressiveCarousel";
import {
  deriveCoverTintedSurface,
  useVenireExpressiveTheme,
  VENIRE_SHAPE_TOKENS,
  VenireSuperellipseSurface,
} from "../../packages/venire-ui/src/components/expressive";
import type { LiveTrendingTag } from "../src/ptiloBackend";
import {
  DiscoverIcon,
  DiscoverShapeBadge,
  PTILO_SHAFT_RANK_CHANNELS,
  useDiscoverSemanticPalette,
  WidgetEditHeader,
  type PtiloDiscoverSpotlightArticle,
  type PtiloShaftRankChannelId,
} from "./ptilo_discover_page_shared";

// ---------------------------------------------------------------------------
// Bento Section 2: 热度标签 (`VenireSuperellipseSurface` 3-image collage cards)
// ---------------------------------------------------------------------------

export function DiscoverHotTagsShelf(props: {
  tags: readonly LiveTrendingTag[];
  isDark: () => boolean;
  height?: number;
  compact: boolean;
  isEditing: boolean;
  onOpenTag?: (tag: string) => void;
  onOpenAll?: () => void;
}) {
  const p = useDiscoverSemanticPalette();
  const cardSize = 116;
  const slotH = props.height ?? (props.compact ? 168 : 188);
  const carouselH = Math.max(118, slotH - 36);
  const collageH = Math.max(74, carouselH - 42);

  return (
    <View class="flex-col" style={{ height: slotH, gap: 8 }}>
      {props.isEditing ? <WidgetEditHeader title={tr("discover.trending_tags")} spanLabel="2×1" /> : null}
      <View class="flex-row items-center justify-between" style={{ gap: 8 }}>
        <View class="flex-row items-center" style={{ gap: 8, minWidth: 0, flexShrink: 1 }}>
          <View style={{ flexShrink: 0 }}>
            <DiscoverShapeBadge
              size={28}
              shape="cookie6Sided"
              containerColor="tertiary"
              contentColor="onTertiary"
              glyph="bookmark"
            />
          </View>
          <Text style={{ fontSize: 16, fontWeight: "900", color: p().onSurface, minWidth: 0, flexShrink: 1 }}>
            {tr("discover.trending_tags")}
          </Text>
        </View>
        <View
          role="button"
          testID="discover-hot-tags-open-all"
          accessibilityLabel={tr("discover.hot_tags_more_a11y", { count: Math.max(40, props.tags.length) })}
          accessibilityState={{ disabled: !props.onOpenAll }}
          onPress={props.onOpenAll}
          class="flex-row items-center"
          style={{ gap: 4, flexShrink: 0 }}
        >
          <Text style={{ fontSize: 12.5, fontWeight: "800", color: p().tealBadgeBg }}>
            {tr("discover.hot_tags_explore_cta", { count: Math.max(40, props.tags.length) })}
          </Text>
        </View>
      </View>

      {props.tags.length === 0 ? (
        <View
          class="items-center justify-center"
          style={{ paddingVertical: 14, paddingHorizontal: 12 }}
          accessibilityLabel={tr("discover.hot_tags_empty")}
        >
          <Text style={{ fontSize: 12, color: p().onSurfaceVariant }}>
            {tr("discover.hot_tags_empty")}
          </Text>
        </View>
      ) : (
        <View style={{ height: carouselH }}>
          <VenireExpressiveCarousel testID="discover-tags-carousel" layout="uncontained" embedded
            count={props.tags.length} itemExtent={cardSize} radius={16}
            renderPage={i => {
              const tag = props.tags[i];
              const [p0, p1, p2] = tag.previews;
              const multi = Boolean(p0 && p1 && p2);
              return (
                <View
                  role="button"
                  accessibilityLabel={tr("discover.hot_tag_a11y", { zh: tag.zh, jp: tag.jp })}
                  accessibilityState={{ disabled: !props.onOpenTag }}
                  onPress={() => props.onOpenTag?.(tag.jp.replace(/^#/, ""))}
                  class="flex-col"
                  style={{ width: cardSize, gap: 3 }}
                >
                  <VenireSuperellipseSurface
                    radius={VENIRE_SHAPE_TOKENS.large}
                    fillColor={p().surfaceHigh}
                    class="overflow-hidden flex-row"
                    style={{
                      width: cardSize,
                      height: collageH,
                      borderRadius: VENIRE_SHAPE_TOKENS.large,
                      gap: 2,
                      overflow: "hidden",
                    }}
                  >
                    {multi ? (
                      <>
                        <Image src={p0} style={{ flex: 2, height: "100%", objectFit: "cover" }} />
                        <View class="flex-col" style={{ flex: 1, gap: 2 }}>
                          <Image src={p1} style={{ flex: 1, width: "100%", objectFit: "cover" }} />
                          <Image src={p2} style={{ flex: 1, width: "100%", objectFit: "cover" }} />
                        </View>
                      </>
                    ) : p0 ? (
                      <Image src={p0} class="w-full h-full" style={{ objectFit: "cover" }} />
                    ) : null}
                  </VenireSuperellipseSurface>
                  <Text
                    class="line-clamp-1"
                    style={{
                      fontSize: 12.5,
                      fontWeight: "800",
                      color: p().onSurface,
                      lineHeight: 16,
                    }}
                  >
                    {tag.zh}
                  </Text>
                  <Text
                    class="line-clamp-1"
                    style={{
                      fontSize: 10.5,
                      fontWeight: "500",
                      color: p().onSurfaceVariant,
                      lineHeight: 15,
                    }}
                  >
                    {tag.jp}
                  </Text>
                </View>
              );
            }} />
        </View>
      )}
    </View>
  );
}


// ---------------------------------------------------------------------------
// Bento Section 5: 精选专题 / Pixivision 特辑 (`VenireSuperellipseSurface` + `deriveCoverTintedSurface`)
// ---------------------------------------------------------------------------

export function DiscoverPixivisionShelf(props: {
  articles: readonly PtiloDiscoverSpotlightArticle[];
  isDark: () => boolean;
  height: number;
  isEditing: boolean;
  onOpenArticle?: (article: PtiloDiscoverSpotlightArticle) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const p = useDiscoverSemanticPalette();
  if (props.articles.length === 0) return null;

  return (
    <View class="flex-col" style={{ gap: 6 }}>
      {props.isEditing ? <WidgetEditHeader title={tr("discover.spotlight_title")} spanLabel="2×2" /> : null}
      <View class="relative" style={{ height: props.height }}>
        <VenireExpressiveCarousel testID="discover-spotlight-carousel" layout="multiBrowse"
          count={props.articles.length}
          disabled={!props.onOpenArticle}
          onItemPress={i => props.onOpenArticle?.(props.articles[i])}
          label={i => {
            const article = props.articles[i];
            return tr("discover.spotlight_item_a11y", {
              kind: tr("discover.spotlight_title"), title: article.title,
              category: article.categoryLabel, date: article.publishDate.split("T")[0],
            });
          }}
          renderPage={i => (
            <Image src={props.articles[i].thumbnail} class="w-full h-full" style={{ objectFit: "cover" }} />
          )}
          renderOverlay={(i, size) => {
            const article = props.articles[i];
            const tint = deriveCoverTintedSurface({
              baseScheme: theme().colors,
              coverSeed: theme().isEnergy ? theme().colors.surfaceContainerHigh : theme().colors.primary,
              isDark: props.isDark(),
              washFraction: theme().isEnergy ? 0 : 0.30,
            });
            return (
              <View class="absolute inset-0 justify-between" style={{ pointerEvents: "none" }}>
                <View class="flex-row justify-end" style={{ padding: 10 }}>
                  {size() === "large" && article.categoryLabel ? (
                    <View
                      class="rounded-full"
                      style={{
                        paddingHorizontal: 9,
                        paddingVertical: 3.5,
                        backgroundColor: p().scrimPillBg,
                      }}
                    >
                      <Text style={{ fontSize: 10.5, fontWeight: "800", color: p().onScrim }}>
                        {article.categoryLabel}
                      </Text>
                    </View>
                  ) : null}
                </View>
                {size() !== "small" ? (
                  <View class="gap-[4px]" style={{ padding: size() === "large" ? 14 : 8, backgroundColor: tint.surface }}>
                    <Text
                      class={size() === "large" ? "line-clamp-2" : "line-clamp-1"}
                      style={{
                        fontSize: size() === "large" ? 15 : 13,
                        lineHeight: size() === "large" ? 20 : 17,
                        fontWeight: "800",
                        color: tint.onSurface,
                      }}
                    >
                      {article.title}
                    </Text>
                    {size() === "large" ? (
                      <Text
                        class="line-clamp-1"
                        style={{ fontSize: 11.5, lineHeight: 15, color: tint.onSurfaceVariant }}
                      >
                        {article.categoryLabel + " · " + article.publishDate.split("T")[0]}
                      </Text>
                    ) : null}
                  </View>
                ) : null}
              </View>
            );
          }} />
        {/* Floating Pixivision header badge matching Flutter `ptilo_discover_view.dart` */}
        <View
          class="absolute flex-row items-center"
          style={{ top: 10, left: 10, gap: 6, pointerEvents: "none" }}
        >
          <DiscoverShapeBadge
            size={28}
            shape="arch"
            containerColor="tertiary"
            contentColor="onTertiary"
            glyph="sparkle"
          />
          <View
            class="rounded-full"
            style={{
              paddingHorizontal: 10,
              paddingVertical: 4.5,
              backgroundColor: p().scrimPillBg,
            }}
          >
            <Text style={{ fontSize: 11, fontWeight: "800", color: p().onScrim }}>
              {tr("discover.spotlight_title")}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}


// ---------------------------------------------------------------------------
// Bento Section 6: 精选榜单入口 (`VenireSuperellipseSurface` + `deriveCoverTintedSurface`)
// ---------------------------------------------------------------------------

export function DiscoverShaftRanksBento(props: {
  isDark: () => boolean;
  height?: number;
  isEditing: boolean;
  onOpenChannel: (channel: PtiloShaftRankChannelId) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const p = useDiscoverSemanticPalette();
  const slotH = props.height ?? 188;
  const cardH = Math.max(88, Math.min(114, slotH - 72));

  return (
    <View
      class="flex-col justify-between"
      style={{
        height: slotH,
        paddingHorizontal: 14,
        paddingVertical: 14,
        gap: 10,
      }}
    >
      {props.isEditing ? <WidgetEditHeader title={tr("discover.shaft_short_title")} spanLabel="4×1" /> : null}
      <View class="flex-row items-center justify-between" style={{ gap: 8 }}>
        <View class="flex-row items-center" style={{ gap: 8, minWidth: 0, flexShrink: 1 }}>
          <View style={{ flexShrink: 0 }}>
            <DiscoverShapeBadge
              size={28}
              shape="clover8Leaf"
              containerColor="primary"
              contentColor="onPrimary"
              glyph="leaderboard"
            />
          </View>
          <Text class="line-clamp-1" style={{ fontSize: 14.5, fontWeight: "900", color: p().onSurface, minWidth: 0, flexShrink: 1 }}>
            {tr("discover.shaft_section_title")}
          </Text>
        </View>
        <View style={{ flexShrink: 0 }}>
          <Chip
            variant="assist"
            testID="discover-shaft-open-all"
            accessibilityLabel={tr("discover.shaft_open_all_a11y", { count: PTILO_SHAFT_RANK_CHANNELS.length })}
            accessibilityState={{ disabled: false }}
            label={tr("discover.shaft_all_cta", { count: PTILO_SHAFT_RANK_CHANNELS.length })}
            onPress={() => props.onOpenChannel("artistTotal")}
          />
        </View>
      </View>

      <Scroll horizontal={true}>
        <View class="flex-row" style={{ gap: 8, paddingRight: 10 }}>
          {PTILO_SHAFT_RANK_CHANNELS.map((ch) => {
            const highlight = Boolean(ch.isArtistRank);
            const tint = deriveCoverTintedSurface({
              baseScheme: theme().colors,
              coverSeed: theme().isEnergy
                ? theme().colors.surfaceContainerHigh
                : (highlight ? theme().colors.primary : theme().colors.secondary),
              isDark: props.isDark(),
              washFraction: theme().isEnergy ? 0 : (highlight ? 0.30 : 0.14),
            });
            return (
              <View
                role="button"
                accessibilityLabel={`${tr("discover.shaft_channel_a11y", { label: ch.shortLabel, subtitle: ch.subtitle })}${highlight ? tr("discover.shaft_artist_badge_suffix") : ""}`}
                accessibilityState={{ disabled: false }}
                onPress={() => props.onOpenChannel(ch.id)}
                style={{ width: 136, height: cardH }}
              >
                <VenireSuperellipseSurface
                  radius={VENIRE_SHAPE_TOKENS.large}
                  fillColor={tint.surface}
                  borderColor={tint.borderColor}
                  borderWidth={highlight ? 1.2 : 0.8}
                  class="flex-col justify-between h-full w-full"
                  style={{ paddingHorizontal: 12, paddingVertical: 10 }}
                >
                  <View class="flex-row items-center justify-between">
                    <DiscoverIcon name={ch.glyph} size={17} color={tint.onSurface} />
                    {highlight ? (
                      <Badge
                        inline={true}
                        label={tr("search.input_artist")}
                        containerColor="primary"
                        contentColor="onPrimary"
                      />
                    ) : null}
                  </View>
                  <View class="flex-col" style={{ gap: 1 }}>
                    <Text style={{ fontSize: 13, fontWeight: "800", color: tint.onSurface }}>
                      {ch.shortLabel}
                    </Text>
                    <Text style={{ fontSize: 10.5, color: tint.onSurfaceVariant }}>
                      {ch.subtitle}
                    </Text>
                  </View>
                </VenireSuperellipseSurface>
              </View>
            );
          })}
        </View>
      </Scroll>
    </View>
  );
}
