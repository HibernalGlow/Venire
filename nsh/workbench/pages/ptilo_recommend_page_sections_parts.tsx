/**
 * Sub-section components extracted from `ptilo_recommend_page_sections.tsx`:
 * - `RecommendRankingStrip`
 * - `RecommendTrendingTagsTab`
 * - `RecommendEmptyOrLoadingFeed`
 * - `RecommendPagingFooter`
 */

import { Canvas, Image, Scroll, Text, View } from "nsh";
import { Button, Card, Icon, Shape } from "nsh-m3";
import { VenireCoverTintedBentoCard } from "../../packages/venire-ui/src/components/expressive/VenireCoverTintedBentoCard";
import {
  VENIRE_SHAPE_TOKENS,
  VenireSuperellipseSurface,
} from "../../packages/venire-ui/src/components/expressive/VenireSuperellipse";
import type { LivePtiloArtwork, LiveTrendingTag } from "../src/ptiloBackend";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import {
  M3_ICONS,
  resolveTagSeedColor,
  toRgba,
  type SagePalette,
} from "./ptilo_recommend_page_shared";
import { ExpressiveRankBadge } from "./ptilo_recommend_page_cards";

/** Today's Ranking horizontal strip (`_RecommendRankingStrip` in Dart) on `VenireSuperellipseSurface`. */
export function RecommendRankingStrip(props: {
  items: readonly LivePtiloArtwork[];
  palette: SagePalette;
  compact: boolean;
  onOpenFullRanking?: () => void;
  onSelectArtwork?: (art: LivePtiloArtwork) => void;
}) {
  const cardW = props.compact ? 162 : 196;
  const cardH = props.compact ? 194 : 238;
  return (
    <VenireSuperellipseSurface
      testID="recommend-ranking-strip"
      radius={VENIRE_SHAPE_TOKENS.extraLarge}
      fillColor={props.palette.surfaceContainerLow}
      style={{ paddingVertical: 14 }}
    >
      <View
        class="flex-row items-center justify-between"
        style={{ paddingHorizontal: 16, marginBottom: 10, gap: 8 }}
      >
        <View class="flex-row items-center" style={{ gap: 8, flex: 1, minWidth: 0 }}>
          <Shape shape="clover4Leaf" size={14} containerColor="primary" contentColor="onPrimary" />
          <Text
            accessibilityLabel={tr("recommend.ranking_section_a11y")}
            style={{
              fontSize: 16,
              fontWeight: "800",
              color: props.palette.text,
              flexShrink: 1,
              textOverflow: "ellipsis",
            }}
          >
            {tr("recommend.today_ranking")}
          </Text>
        </View>
        <View style={{ flexShrink: 0 }}>
          <Button
            variant="text"
            size="extraSmall"
            accessibilityLabel={tr("recommend.ranking_open_full_a11y")}
            label={tr("recommend.view_more")}
            onPress={() => props.onOpenFullRanking?.()}
          />
        </View>
      </View>

      <Scroll horizontal>
        <View
          class="flex-row items-center"
          style={{ paddingHorizontal: 14, gap: props.compact ? 10 : 12 }}
        >
          {props.items.slice(0, 12).map((art, idx) => (
            <View
              role="button"
              accessibilityLabel={tr("recommend.ranking_item_a11y", { rank: idx + 1, title: art.title, artist: art.artistName })}
              onPress={() => props.onSelectArtwork?.(art)}
              style={{
                width: cardW,
                height: cardH,
                borderRadius: 20,
                borderCurve: "continuous",
                borderWidth: 1,
                borderColor: props.palette.outlineVariant,
                overflow: "hidden",
                backgroundColor: props.palette.surfaceContainerHigh,
                position: "relative",
                flexShrink: 0,
                cursor: "pointer",
              }}
            >
              {art.cover ? (
                <Image
                  src={art.cover}
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                  }}
                />
              ) : null}
              <Canvas
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  pointerEvents: "none",
                }}
                draw={(ctx, sz) => {
                  const grad = ctx.createLinearGradient(0, 0, 0, sz.height);
                  grad.addColorStop(0.42, toRgba(props.palette.scrim, 0));
                  grad.addColorStop(1.0, toRgba(props.palette.scrim, 0.82));
                  ctx.fillStyle = grad;
                  ctx.fillRect(0, 0, sz.width, sz.height);
                }}
              />
              <View style={{ position: "absolute", top: 8, left: 8 }}>
                <ExpressiveRankBadge rank={idx + 1} palette={props.palette} />
              </View>
              <View style={{ position: "absolute", left: 10, right: 10, bottom: 9, gap: 1.5 }}>
                <Text
                  style={{
                    color: props.palette.overlayText,
                    fontSize: 12,
                    fontWeight: "700",
                    textOverflow: "ellipsis",
                  }}
                >
                  {art.title}
                </Text>
                <Text
                  style={{
                    color: props.palette.overlayTextMuted,
                    fontSize: 10.5,
                    textOverflow: "ellipsis",
                  }}
                >
                  {art.artistName}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </Scroll>
    </VenireSuperellipseSurface>
  );
}

/** Trending Tags tab body (empty fallback + 2/4-col `VenireCoverTintedBentoCard` grid). */
export function RecommendTrendingTagsTab(props: {
  readonly palette: () => SagePalette;
  readonly isCompact: () => boolean;
  readonly contentWidth: () => number;
  readonly isLoading: () => boolean;
  readonly activeTrendingTags: () => readonly LiveTrendingTag[];
  readonly onRefresh: () => void;
  readonly onOpenTagSearch?: (tag: string) => void;
}) {
  const { palette } = props;
  return props.activeTrendingTags().length === 0 ? (
    <Card
      testID="recommend-tags-empty"
      variant="filled"
      shape="extraLarge"
      containerColor="surfaceContainerLow"
    >
      <View
        accessibilityLabel={tr("recommend.tags_empty_title")}
        accessibilityState={{ busy: props.isLoading() }}
        style={{
          paddingVertical: 32,
          paddingHorizontal: 16,
          alignItems: "center",
          gap: 10,
        }}
      >
        <Shape
          shape="cookie7Sided"
          size={44}
          containerColor="surfaceContainerHigh"
          contentColor="primary"
        >
          <Icon source={M3_ICONS.tag} size={20} color={palette().primary} />
        </Shape>
        <Text style={{ fontSize: 14, fontWeight: "700", color: palette().text }}>
          {tr("recommend.tags_empty_title")}
        </Text>
        <Text style={{ fontSize: 12, color: palette().textMuted, textAlign: "center" }}>
          {tr("recommend.tags_empty_hint")}
        </Text>
        <Button
          variant="tonal"
          size="small"
          loading={props.isLoading()}
          accessibilityLabel={props.isLoading() ? tr("recommend.tags_refreshing_a11y") : tr("recommend.tags_refresh_a11y")}
          accessibilityState={{ busy: props.isLoading(), disabled: props.isLoading() }}
          label={props.isLoading() ? tr("recommend.loading_short") : tr("recommend.tags_refresh")}
          onPress={props.onRefresh}
        />
      </View>
    </Card>
  ) : (
    <View testID="recommend-trending-tags-grid" class="flex-row flex-wrap" style={{ gap: 12 }}>
      {props.activeTrendingTags().map((tag, idx) => (
        <View
          style={{
            width: props.isCompact()
              ? Math.floor((props.contentWidth() - 12) / 2)
              : Math.floor((props.contentWidth() - 36) / 4),
          }}
        >
          <VenireCoverTintedBentoCard
            variant="rankSubCard"
            title={tag.jp}
            subtitle={tag.zh}
            coverSeedColor={resolveTagSeedColor(tag.family, palette())}
            rankBadgeText={`#${idx + 1}`}
            coverHeight={116}
            cover={
              tag.previews[0] ? (
                <Image
                  src={tag.previews[0]}
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              ) : (
                <View
                  style={{
                    width: "100%",
                    height: "100%",
                    backgroundColor: palette().surfaceContainerHigh,
                    overflow: "hidden",
                  }}
                >
                  <Canvas
                    style={{ width: "100%", height: "100%" }}
                    draw={(ctx, sz) => {
                      const seed = resolveTagSeedColor(tag.family, palette());
                      const grad = ctx.createLinearGradient(0, 0, sz.width, sz.height);
                      grad.addColorStop(0, seed);
                      grad.addColorStop(1, palette().surfaceContainerLow);
                      ctx.fillStyle = grad;
                      ctx.fillRect(0, 0, sz.width, sz.height);
                    }}
                  />
                </View>
              )
            }
            onPress={() => props.onOpenTagSearch?.(tag.jp.replace(/^#/, ""))}
          />
        </View>
      ))}
    </View>
  );
}

/** Waterfall loading skeleton and empty-state recovery card for the main recommend feed. */
export function RecommendEmptyOrLoadingFeed(props: {
  readonly palette: () => SagePalette;
  readonly isLoading: () => boolean;
  readonly activeError: () => string | null;
  readonly emptyHint: () => string;
  readonly gridSpacing: () => number;
  readonly cornerRadius: () => number;
  readonly onRefresh: () => void;
  readonly onOpenSearch?: () => void;
}) {
  const { palette } = props;
  return props.isLoading() ? (
    <View
      testID="recommend-waterfall-skeleton"
      accessibilityLabel={tr("recommend.loading_works_a11y")}
      accessibilityState={{ busy: true }}
      class="flex-row"
      style={{ gap: props.gridSpacing() }}
    >
      {[0, 1].map((col) => (
        <View class="flex-col" style={{ flex: 1, gap: props.gridSpacing() }}>
          <VenireSuperellipseSurface
            radius={props.cornerRadius()}
            fillColor={palette().surfaceContainerHigh}
            style={{ height: col === 0 ? 220 : 170 }}
          />
          <VenireSuperellipseSurface
            radius={props.cornerRadius()}
            fillColor={palette().surfaceContainer}
            style={{ height: col === 0 ? 160 : 210 }}
          />
        </View>
      ))}
    </View>
  ) : (
    <Card
      testID="recommend-empty-state"
      variant="filled"
      shape="extraLarge"
      containerColor="surfaceContainerLow"
    >
      <View
        accessibilityLabel={props.activeError() ? tr("recommend.load_failed_title") : tr("recommend.empty_title")}
        accessibilityState={{ busy: props.isLoading() }}
        style={{
          paddingVertical: 36,
          paddingHorizontal: 16,
          alignItems: "center",
          gap: 10,
        }}
      >
        <Shape
          shape="clover4Leaf"
          size={48}
          containerColor={props.activeError() ? "error" : "surfaceContainerHigh"}
          contentColor={props.activeError() ? "onError" : "primary"}
        >
          <Icon
            source={M3_ICONS.sparkle}
            size={22}
            color={props.activeError() ? "onError" : palette().primary}
          />
        </Shape>
        <Text
          style={{
            fontSize: 14.5,
            fontWeight: "700",
            color: props.activeError() ? palette().heartCoral : palette().text,
            textAlign: "center",
          }}
        >
          {props.isLoading()
            ? tr("recommend.syncing_works")
            : props.activeError()
              ? tr("recommend.load_failed_title")
              : tr("recommend.empty_title")}
        </Text>
        <Text style={{ fontSize: 12, color: palette().textMuted, textAlign: "center" }}>
          {props.emptyHint()}
        </Text>
        <View class="flex-row flex-wrap items-center justify-center" style={{ gap: 8 }}>
          <Button
            variant="tonal"
            size="small"
            loading={props.isLoading()}
            accessibilityLabel={
              props.isLoading()
                ? tr("recommend.refreshing_works_a11y")
                : props.activeError()
                  ? tr("recommend.retry_works_a11y")
                  : tr("recommend.refresh_works_a11y")
            }
            accessibilityState={{ busy: props.isLoading(), disabled: props.isLoading() }}
            label={
              props.isLoading() ? tr("recommend.loading_short") : props.activeError() ? tr("recommend.retry_load_short") : tr("recommend.action_refresh_a11y")
            }
            onPress={props.onRefresh}
          />
          {props.onOpenSearch ? (
            <Button
              variant="outlined"
              size="small"
              accessibilityLabel={tr("recommend.go_search_a11y")}
              label={tr("recommend.go_search")}
              onPress={() => props.onOpenSearch?.()}
            />
          ) : null}
        </View>
      </View>
    </Card>
  );
}

/** Bottom paging & batch-history action footer. */
export function RecommendPagingFooter(props: {
  readonly nextCursor: () => string | null;
  readonly isLoading: () => boolean;
  readonly activeBatchId: () => string;
  readonly onLoadMore: () => void;
  readonly onToggleHistoryDrawer: () => void;
}) {
  return (
    <View
      testID="recommend-paging-footer"
      class="flex-row flex-wrap items-center justify-center"
      style={{ paddingTop: 8, gap: 10 }}
    >
      {props.nextCursor() !== null ? (
        <Button
          variant="tonal"
          size="small"
          shape="round"
          loading={props.isLoading()}
          accessibilityLabel={props.isLoading() ? tr("recommend.loading_more_a11y") : tr("recommend.load_more_works")}
          accessibilityState={{ busy: props.isLoading(), disabled: props.isLoading() }}
          label={props.isLoading() ? tr("recommend.loading_short") : tr("recommend.load_more_works")}
          onPress={props.onLoadMore}
        />
      ) : null}

      <Button
        variant="outlined"
        size="small"
        shape="round"
        accessibilityLabel={tr("recommend.batch_history_open_a11y", { id: props.activeBatchId().slice(0, 8) })}
        label={tr("recommend.batch_chip", { id: props.activeBatchId().slice(0, 8) })}
        onPress={props.onToggleHistoryDrawer}
      />
    </View>
  );
}
