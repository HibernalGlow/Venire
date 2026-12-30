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
            accessibilityLabel="今日排行榜分区"
            style={{
              fontSize: 16,
              fontWeight: "800",
              color: props.palette.text,
              flexShrink: 1,
              textOverflow: "ellipsis",
            }}
          >
            {"今日排行榜"}
          </Text>
        </View>
        <View style={{ flexShrink: 0 }}>
          <Button
            variant="text"
            size="extraSmall"
            accessibilityLabel="查看完整今日排行榜"
            label="查看更多 >"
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
              accessibilityLabel={`今日排行榜第 ${idx + 1} 名：${art.title}，作者 ${art.artistName}`}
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
        accessibilityLabel="暂无热门标签数据"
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
          {"暂无热门标签数据"}
        </Text>
        <Text style={{ fontSize: 12, color: palette().textMuted, textAlign: "center" }}>
          {"点击刷新从 Ptilo 后端获取实时热门标签"}
        </Text>
        <Button
          variant="tonal"
          size="small"
          loading={props.isLoading()}
          accessibilityLabel={props.isLoading() ? "正在刷新热门标签" : "刷新热门标签"}
          accessibilityState={{ busy: props.isLoading(), disabled: props.isLoading() }}
          label={props.isLoading() ? "正在加载…" : "刷新标签"}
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
      accessibilityLabel="正在加载推荐作品"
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
        accessibilityLabel={props.activeError() ? "推荐作品加载失败" : "当前没有可展示的推荐作品"}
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
          containerColor={props.activeError() ? "errorContainer" : "surfaceContainerHigh"}
          contentColor={props.activeError() ? "onErrorContainer" : "primary"}
        >
          <Icon
            source={M3_ICONS.sparkle}
            size={22}
            color={props.activeError() ? palette().heartCoral : palette().primary}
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
            ? "正在同步推荐作品…"
            : props.activeError()
              ? "推荐作品加载失败"
              : "当前没有可展示的推荐作品"}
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
                ? "正在刷新推荐作品"
                : props.activeError()
                  ? "重试加载推荐作品"
                  : "刷新推荐作品"
            }
            accessibilityState={{ busy: props.isLoading(), disabled: props.isLoading() }}
            label={
              props.isLoading() ? "正在加载…" : props.activeError() ? "重试加载" : "刷新推荐"
            }
            onPress={props.onRefresh}
          />
          {props.onOpenSearch ? (
            <Button
              variant="outlined"
              size="small"
              accessibilityLabel="前往搜索探索作品"
              label="前往搜索"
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
          accessibilityLabel={props.isLoading() ? "正在加载更多推荐作品" : "加载更多推荐作品"}
          accessibilityState={{ busy: props.isLoading(), disabled: props.isLoading() }}
          label={props.isLoading() ? "正在加载…" : "加载更多推荐作品"}
          onPress={props.onLoadMore}
        />
      ) : null}

      <Button
        variant="outlined"
        size="small"
        shape="round"
        accessibilityLabel={`查看推荐批次历史，当前批次 #${props.activeBatchId().slice(0, 8)}`}
        label={`批次 #${props.activeBatchId().slice(0, 8)}`}
        onPress={props.onToggleHistoryDrawer}
      />
    </View>
  );
}
