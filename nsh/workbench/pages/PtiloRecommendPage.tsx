/**
 * Standalone Ptilo Recommend Page (`recommend`) — migrated to `nsh-m3@0.3.3` +
 * Batch 2 Venire Expressive surfaces (`VenireSuperellipseSurface`, `VenireCoverTintedBentoCard`).
 *
 * Flutter/Dart sources of truth:
 * - `vendor/ptilo/flutter/lib/features/discover/ptilo_recommend_view.dart`
 * - `vendor/ptilo/flutter/lib/features/discover/ptilo_masonry_grid.dart`
 * - `vendor/ptilo/flutter/lib/features/discover/ptilo_artwork_feed.dart`
 * - `vendor/ptilo/flutter/lib/features/discover/ptilo_local_ranking_board.dart`
 * - `vendor/ptilo/flutter/lib/features/discover/ptilo_feed_cards.dart`
 * - `vendor/ptilo/flutter/lib/features/discover/ptilo_recommendation_history_cards.dart`
 *
 * Single source of truth:
 * - Reuses `FreyaSharedStore` (`nsh/workbench/src/freyaSharedStore.ts`)
 * - Reuses `ptiloBackend` (`nsh/workbench/src/ptiloBackend.ts`)
 * - NEVER introduces a second independent config store or touches old merged grid.
 */

import { Canvas, Image, Scroll, signal, Text, View, type ImageAsset } from "nsh";
import {
  Badge,
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Card,
  Chip,
  Icon,
  IconButton,
  Shape,
} from "nsh-m3";
import {
  AUTO_AWESOME,
  BOOKMARK,
  FAVORITE,
  REFRESH,
  SEARCH,
} from "nsh-m3/icons/rounded";
import {
  PtiloMasonryGrid,
  computePtiloAspectRatio,
  nextPtiloFeedLayoutMode,
  normalizePtiloFeedLayoutMode,
  resolvePtiloGridSpacing,
  resolvePtiloWaterfallColumns,
  type PtiloCardAspectMode,
  type PtiloCardInfoStyle,
  type PtiloFeedLayoutMode,
} from "../../packages/venire-ui/src/components/discover/PtiloMasonryGrid";
import { PtiloBookmarkHeartButton } from "../../packages/venire-ui/src/components/cards";
import { VenireEnergyOverlapBadge } from "../../packages/venire-ui/src/components/chrome";
import { AppGlyphs, VenireGlyph } from "../../packages/venire-ui/src/components/icons/VenireGlyph";
import { VenireCoverTintedBentoCard } from "../../packages/venire-ui/src/components/expressive/VenireCoverTintedBentoCard";
import { resolveMobileBottomPadding } from "../../packages/venire-ui/src/components/mobile/VenireEnergyFloatingDock";
import {
  VenireExpressiveThemeProvider,
  useVenireExpressiveTheme,
  type VenirePalettePreset,
  type VenireResolvedColors,
} from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  VENIRE_SHAPE_TOKENS,
  VenireSuperellipseSurface,
} from "../../packages/venire-ui/src/components/expressive/VenireSuperellipse";
import type { FreyaSharedStore } from "../src/freyaSharedStore";
import {
  fetchFeed,
  fetchTrendingTags,
  setBookmark,
  type LivePtiloArtwork,
  type LiveTrendingTag,
} from "../src/ptiloBackend";

export type RecommendMediaLens = "all" | "illust" | "novel";
import { resolveRecommendFeedState, type RecommendFeedStatus } from "./recommendFeedState";
export { resolveRecommendFeedState, type RecommendFeedStatus };

/** Minimum interval (ms) between consecutive Recommend refresh triggers. */
export const RECOMMEND_REFRESH_THROTTLE_MS = 800;
/** Minimum cooldown (ms) between consecutive error-retry triggers. */
export const RECOMMEND_RETRY_COOLDOWN_MS = 1500;

export interface PtiloRecommendBatchInfo {
  readonly id: string;
  readonly label: string;
  readonly createdAt: string;
  readonly count: number;
  readonly pageCount: number;
  readonly complete: boolean;
  readonly source: string;
  readonly previews: readonly (string | ImageAsset)[];
}

export interface PtiloRecommendPageProps {
  /** Shared `~/.freya/` store (single source of truth). */
  readonly store?: FreyaSharedStore;
  /** Controlled viewport width (static or reactive getter) for responsive desktop/mobile parity. */
  readonly viewportWidth?: number | (() => number);
  /** Optional native bottom safe-area inset (px or reactive getter) for mobile dock clearance. */
  readonly safeAreaBottom?: number | (() => number);
  /** Optional reactive live works signal from shell `App.tsx`. */
  readonly liveWorks?: () => readonly LivePtiloArtwork[];
  /** Optional reactive live loading signal from shell `appBackendController`. */
  readonly liveLoading?: () => boolean;
  /** Optional reactive live error signal from shell `appBackendController`. */
  readonly liveError?: () => string | null;
  /** Optional reactive live ranking items signal from shell `App.tsx`. */
  readonly liveRankingItems?: () => readonly LivePtiloArtwork[];
  /** Optional reactive live trending tags signal from shell `App.tsx`. */
  readonly liveTrendingTags?: () => readonly LiveTrendingTag[];
  /** Optional reactive bookmarked IDs signal from shell `App.tsx`. */
  readonly liveBookmarkedIds?: () => readonly string[];
  /** Optional external bookmark toggle handler (reuses shell backend action). */
  readonly onToggleBookmark?: (artworkId: string) => void;
  /** Explicit theme override (defaults to `store.isDark()` or `true`). */
  readonly isDark?: () => boolean;
  /** Optional dynamic theme overrides (defaults to `store.resolveThemeSeedConfig()` or `system`). */
  readonly themePreset?: VenirePalettePreset;
  readonly customSeedColor?: string | null;
  readonly amoledBlack?: boolean;
  /** Optional pre-seeded ranking items for the top "今日排行榜" strip. */
  readonly rankingItems?: readonly LivePtiloArtwork[];
  /** Optional pre-seeded recommendation works for deterministic harnesses/tests. */
  readonly initialWorks?: readonly LivePtiloArtwork[];
  /** Optional pre-seeded trending tags for deterministic harnesses/tests. */
  readonly initialTrendingTags?: readonly LiveTrendingTag[];
  /** Optional pre-seeded recommendation batch history cards. */
  readonly initialBatches?: readonly PtiloRecommendBatchInfo[];
  /** Optional fallback covers passed to `ptiloBackend.fetchFeed`. */
  readonly fallbackCovers?: readonly (string | ImageAsset)[];
  /** Optional account ID for `recommendation_history.feed`. */
  readonly accountId?: number;
  /** Show compact embedded chrome (true by default for standalone page). */
  readonly showHeader?: boolean;
  /** Navigation & action callbacks. */
  readonly onOpenDetail?: (artwork: LivePtiloArtwork, page?: number) => void;
  readonly onOpenArtist?: (authorId: number, artistName: string) => void;
  readonly onOpenTagSearch?: (tag: string) => void;
  readonly onOpenRanking?: () => void;
  readonly onOpenQuickReview?: () => void;
  readonly onOpenSearch?: () => void;
  readonly onOpenSettings?: () => void;
  readonly onOpenR18?: () => void;
  readonly onLoadMore?: () => Promise<readonly LivePtiloArtwork[] | void> | void;
  readonly onRefresh?: () => Promise<readonly LivePtiloArtwork[] | void> | void;
  readonly testID?: string;
}

interface SagePalette {
  readonly bg: string;
  readonly surfaceContainerLow: string;
  readonly surfaceContainer: string;
  readonly surfaceContainerHigh: string;
  readonly surfaceContainerHighest: string;
  readonly outlineVariant: string;
  readonly primary: string;
  readonly onPrimary: string;
  readonly primaryContainer: string;
  readonly onPrimaryContainer: string;
  readonly secondary: string;
  readonly onSecondary: string;
  readonly tertiary: string;
  readonly onTertiary: string;
  readonly text: string;
  readonly textMuted: string;
  readonly heartCoral: string;
  readonly badgeDarkBg: string;
}

function mapThemeColorsToPalette(colors: VenireResolvedColors, dark: boolean): SagePalette {
  return {
    bg: colors.surface,
    surfaceContainerLow: colors.surfaceContainerLow,
    surfaceContainer: colors.surfaceContainer,
    surfaceContainerHigh: colors.surfaceContainerHigh,
    surfaceContainerHighest: colors.surfaceContainerHighest,
    outlineVariant: colors.outlineVariant,
    primary: colors.primary,
    onPrimary: colors.onPrimary,
    primaryContainer: colors.primaryContainer,
    onPrimaryContainer: colors.onPrimaryContainer,
    secondary: colors.secondary,
    onSecondary: colors.onSecondary,
    tertiary: colors.tertiary,
    onTertiary: colors.onTertiary,
    text: colors.onSurface,
    textMuted: colors.onSurfaceVariant,
    heartCoral: colors.error,
    badgeDarkBg: colors.surfaceContainerHigh,
  };
}

/** Typed `nsh-m3/icons/rounded` URI constants rendered via `nsh-m3` `<Icon />`. */
const M3_ICONS = {
  sparkle: AUTO_AWESOME,
  tag: BOOKMARK,
  refresh: REFRESH,
  search: SEARCH,
  heart: FAVORITE,
} as const;

function formatCompactCount(count: number): string {
  if (count >= 10000) return `${(count / 10000).toFixed(1)}w`;
  if (count >= 1000) {
    const k = count / 1000;
    return Number.isInteger(k) || Math.abs(k - Math.round(k)) < 0.05
      ? `${Math.round(k)}k`
      : `${k.toFixed(1)}k`;
  }
  return String(count);
}

/** Empty fallback list (SVG data URIs removed; missing covers render themed `<View>` surfaces). */
const DEFAULT_FALLBACK_COVERS: readonly string[] = [];

function resolveTagSeedColor(family: string, palette: SagePalette): string {
  switch (family) {
    case "green":
      return palette.primary;
    case "blue":
      return palette.secondary;
    case "red":
      return palette.heartCoral;
    case "yellow":
      return palette.tertiary;
    default:
      return palette.primary;
  }
}

const INFO_STYLE_LABELS: Readonly<Record<PtiloCardInfoStyle, string>> = {
  overlay: "浮层信息",
  classic: "经典信息栏",
  below: "下方信息栏",
  pure: "纯图极简",
  minimal: "纯图极简",
};

const ASPECT_MODE_LABELS: Readonly<Record<PtiloCardAspectMode, string>> = {
  masonry: "智能瀑布流",
  square: "1:1 方图",
  portrait: "3:4 竖图",
  landscape: "4:3 横图",
};

const LENS_LABELS: Readonly<Record<RecommendMediaLens, string>> = {
  all: "全部",
  illust: "插画·漫画",
  novel: "小说",
};

/** M3E `#1` cookie7Sided / `#2` flower / `#3` softBurst / `#4+` Badge via `nsh-m3`. */
function ExpressiveRankBadge(props: { rank: number; palette: SagePalette }) {
  const { rank, palette } = props;
  if (rank === 1) {
    return (
      <Shape
        shape="cookie7Sided"
        size={28}
        containerColor="primary"
        contentColor="onPrimary"
      >
        <Text style={{ fontSize: 10.5, fontWeight: "800", color: palette.onPrimary }}>
          {"#1"}
        </Text>
      </Shape>
    );
  }
  if (rank === 2) {
    return (
      <Shape
        shape="flower"
        size={28}
        containerColor="secondary"
        contentColor="onSecondary"
      >
        <Text style={{ fontSize: 10.5, fontWeight: "800", color: palette.onSecondary }}>
          {"#2"}
        </Text>
      </Shape>
    );
  }
  if (rank === 3) {
    return (
      <Shape
        shape="softBurst"
        size={28}
        containerColor="tertiary"
        contentColor="onTertiary"
      >
        <Text style={{ fontSize: 10.5, fontWeight: "800", color: palette.onTertiary }}>
          {"#3"}
        </Text>
      </Shape>
    );
  }
  return (
    <Badge
      inline={true}
      label={`#${rank}`}
      containerColor="surfaceContainerHighest"
      contentColor="onSurface"
    />
  );
}

/** Today's Ranking horizontal strip (`_RecommendRankingStrip` in Dart) on `VenireSuperellipseSurface`. */
function RecommendRankingStrip(props: {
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
      {/* Strip Header */}
      <View
        class="flex-row items-center justify-between"
        style={{ paddingHorizontal: 16, marginBottom: 10 }}
      >
        <View class="flex-row items-center" style={{ gap: 8 }}>
          <Shape
            shape="clover4Leaf"
            size={14}
            containerColor="primary"
            contentColor="onPrimary"
          />
          <Text style={{ fontSize: 16, fontWeight: "800", color: props.palette.text }}>
            {"今日排行榜"}
          </Text>
        </View>
        <Button
          variant="text"
          size="extraSmall"
          label="查看更多 >"
          onPress={() => props.onOpenFullRanking?.()}
        />
      </View>

      {/* Horizontal Carousel Row */}
      <Scroll horizontal>
        <View class="flex-row items-center" style={{ paddingHorizontal: 14, gap: props.compact ? 10 : 12 }}>
          {props.items.slice(0, 12).map((art, idx) => (
            <View
              role="button"
              accessibilityLabel={art.title}
              onPress={() => props.onSelectArtwork?.(art)}
              style={{
                width: cardW,
                height: cardH,
                borderRadius: 20,
                borderCurve: "continuous",
                overflow: "hidden",
                backgroundColor: props.palette.surfaceContainerHigh,
                position: "relative",
                flexShrink: 0,
                cursor: "pointer",
              }}
            >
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
                  grad.addColorStop(0.42, "rgba(0, 0, 0, 0)");
                  grad.addColorStop(1.0, "rgba(0, 0, 0, 0.82)");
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
                    color: "rgba(255,255,255,0.96)",
                    fontSize: 12,
                    fontWeight: "700",
                    textOverflow: "ellipsis",
                  }}
                >
                  {art.title}
                </Text>
                <Text
                  style={{
                    color: "rgba(255,255,255,0.80)",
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

/** Recommendation batch history preview card (`_HistoryBatchCard` in Dart) using `nsh-m3` `Card` & `Badge`. */
function HistoryBatchCard(props: {
  batch: PtiloRecommendBatchInfo;
  palette: SagePalette;
  compact: boolean;
  onSelect: () => void;
}) {
  const { batch, palette } = props;
  const shown = batch.previews.slice(0, 3);
  return (
    <Card
      variant="outlined"
      shape="large"
      containerColor="surfaceContainer"
      style={{
        width: props.compact ? 250 : 280,
        flexShrink: 0,
      }}
    >
      <View
        role="button"
        onPress={props.onSelect}
        style={{
          padding: 10,
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          cursor: "pointer",
        }}
      >
        <View class="flex-row" style={{ width: 88, height: 56, gap: 3, flexShrink: 0 }}>
          <View
            style={{
              flex: 1.4,
              borderTopLeftRadius: 12,
              borderBottomLeftRadius: 12,
              borderTopRightRadius: shown.length > 1 ? 4 : 12,
              borderBottomRightRadius: shown.length > 1 ? 4 : 12,
              overflow: "hidden",
              backgroundColor: palette.surfaceContainerHigh,
            }}
          >
            {shown[0] ? (
              <Image src={shown[0]} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            ) : null}
          </View>
          {shown.length > 1 ? (
            <View style={{ flex: 1, gap: 3 }}>
              <View
                style={{
                  flex: 1,
                  borderTopRightRadius: 12,
                  borderRadius: 4,
                  overflow: "hidden",
                  backgroundColor: palette.surfaceContainerHigh,
                }}
              >
                <Image src={shown[1]} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              </View>
              {shown[2] ? (
                <View
                  style={{
                    flex: 1,
                    borderBottomRightRadius: 12,
                    borderRadius: 4,
                    overflow: "hidden",
                    backgroundColor: palette.surfaceContainerHigh,
                  }}
                >
                  <Image src={shown[2]} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                </View>
              ) : null}
            </View>
          ) : null}
        </View>

        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <View class="flex-row items-center" style={{ gap: 5 }}>
            <Badge
              inline={true}
              label={`${batch.count} 件`}
              containerColor="primaryContainer"
              contentColor="onPrimaryContainer"
            />
            <Text style={{ fontSize: 10, color: palette.textMuted }}>
              {batch.complete ? "已完成" : `${batch.pageCount} 页`}
            </Text>
          </View>
          <Text
            style={{
              fontSize: 12,
              fontWeight: "700",
              color: palette.text,
              textOverflow: "ellipsis",
            }}
          >
            {batch.label}
          </Text>
          <Text style={{ fontSize: 10, color: palette.textMuted }}>
            {`${batch.createdAt} · #${batch.id.slice(0, 8)}`}
          </Text>
        </View>
      </View>
    </Card>
  );
}

/**
 * Recommend artwork card supporting all 3 Dart `PtiloCardInfoStyle` modes
 * (`overlay`, `below`, `minimal`) plus multi-page peeking preview strip
 * and `nsh-m3` `Badge` + `Icon` metadata.
 */
function RecommendArtworkCard(props: {
  artwork: LivePtiloArtwork;
  width: number;
  imageHeight: number;
  cornerRadius: number;
  infoStyle: PtiloCardInfoStyle;
  showTags?: boolean;
  showAiBadge?: boolean;
  enableMultiCarousel?: boolean;
  scrimColor?: string;
  palette: SagePalette;
  bookmarked: () => boolean;
  onOpenDetail: () => void;
  onToggleBookmark: () => void;
  onOpenArtist: () => void;
  onTagPress: (tag: string) => void;
}) {
  const { artwork: art, width, imageHeight, cornerRadius, infoStyle, palette } = props;
  const isMultiPage = (art.pageCount ?? 1) > 1 && props.enableMultiCarousel !== false;
  const peekWidth = isMultiPage && width >= 170 ? Math.min(34, Math.round(width * 0.14)) : 0;
  const artistInitial = art.artistName.length > 0 ? art.artistName.slice(0, 1) : "?";
  const topTag = art.tags && art.tags.length > 0 ? art.tags[0] : null;
  const hasSecondaryCover = art.pagePreviewUrls && art.pagePreviewUrls.length > 1;

  const coverFrame = (
    <View
      style={{
        width,
        height: imageHeight,
        flexDirection: "row",
        columnGap: peekWidth > 0 ? 4 : 0,
      }}
    >
      {/* Main Cover */}
      <View
        style={{
          flex: 1,
          height: imageHeight,
          borderRadius: cornerRadius,
          borderCurve: "continuous",
          overflow: "hidden",
          position: "relative",
          backgroundColor: palette.surfaceContainerHigh,
        }}
      >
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

        {infoStyle === "overlay" ? (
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
              const hex = (props.scrimColor ?? "#121212").replace("#", "").trim();
              const n = Number.parseInt(hex.length === 3 ? hex.split("").map((c) => c + c).join("") : hex.slice(0, 6), 16);
              const rgb = Number.isNaN(n) ? "18, 18, 18" : `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
              grad.addColorStop(0.38, `rgba(${rgb}, 0)`);
              grad.addColorStop(0.74, `rgba(${rgb}, 0.56)`);
              grad.addColorStop(1.0, `rgba(${rgb}, 0.90)`);
              ctx.fillStyle = grad;
              ctx.fillRect(0, 0, sz.width, sz.height);
            }}
          />
        ) : null}

        {/* Top-left badges via `nsh-m3` Badge */}
        <View
          class="flex-row items-center"
          style={{ position: "absolute", top: 8, left: 8, gap: 4, pointerEvents: "none" }}
        >
          {isMultiPage ? (
            <Badge
              inline={true}
              label={`1/${art.pageCount}P`}
              containerColor="inverseSurface"
              contentColor="inverseOnSurface"
            />
          ) : null}
          {art.isAi && props.showAiBadge !== false ? (
            <Badge
              inline={true}
              label="AI"
              containerColor="primaryContainer"
              contentColor="onPrimaryContainer"
            />
          ) : null}
          {art.isR18 ? (
            <Badge
              inline={true}
              label="R-18"
              containerColor="errorContainer"
              contentColor="onErrorContainer"
            />
          ) : null}
        </View>

        {/* Bottom Overlay Metadata (overlay mode) */}
        {infoStyle === "overlay" ? (
          <View
            style={{
              position: "absolute",
              left: 10,
              right: 8,
              bottom: 8,
              flexDirection: "row",
              alignItems: "flex-end",
            }}
          >
            <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
              <Text
                style={{
                  color: "rgba(255,255,255,0.96)",
                  fontSize: 12.5,
                  fontWeight: "700",
                  lineHeight: 15,
                  textOverflow: "ellipsis",
                }}
              >
                {art.title}
              </Text>

              {topTag && props.showTags !== false ? (
                <View class="flex-row">
                  <View
                    role="button"
                    onPress={() => props.onTagPress(topTag.name)}
                    style={{
                      paddingHorizontal: 6,
                      paddingVertical: 1.5,
                      borderRadius: 6,
                      backgroundColor: palette.primaryContainer,
                    }}
                  >
                    <Text
                      style={{
                        color: palette.onPrimaryContainer,
                        fontSize: 9.5,
                        fontWeight: "600",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {`#${topTag.name}`}
                    </Text>
                  </View>
                </View>
              ) : null}

              <View class="flex-row items-center" style={{ gap: 5 }}>
                <View
                  role="button"
                  onPress={props.onOpenArtist}
                  class="flex-row items-center"
                  style={{ gap: 4, flexShrink: 1, minWidth: 0 }}
                >
                  <View
                    style={{
                      width: 17,
                      height: 17,
                      borderRadius: 999,
                      backgroundColor: palette.surfaceContainerHighest,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Text style={{ fontSize: 8.5, fontWeight: "700", color: palette.text }}>
                      {artistInitial}
                    </Text>
                  </View>
                  <Text
                    style={{
                      color: "rgba(255,255,255,0.82)",
                      fontSize: 10.5,
                      textOverflow: "ellipsis",
                      flexShrink: 1,
                    }}
                  >
                    {art.artistName}
                  </Text>
                </View>
                <View class="flex-row items-center" style={{ gap: 2, flexShrink: 0 }}>
                  <Icon source={M3_ICONS.heart} size={10} color={palette.heartCoral} />
                  <Text style={{ color: palette.heartCoral, fontSize: 10, fontWeight: "700" }}>
                    {formatCompactCount(art.bookmarkCount)}
                  </Text>
                </View>
              </View>
            </View>

            <View style={{ marginLeft: 4, flexShrink: 0 }}>
              <PtiloBookmarkHeartButton
                bookmarked={props.bookmarked}
                onToggle={props.onToggleBookmark}
                compact
              />
            </View>
          </View>
        ) : null}
      </View>

      {/* Multi-page peeking second page strip */}
      {peekWidth > 0 ? (
        <View
          style={{
            width: peekWidth,
            height: imageHeight,
            borderRadius: cornerRadius,
            overflow: "hidden",
            backgroundColor: palette.surfaceContainer,
            position: "relative",
          }}
        >
          <Image
            src={hasSecondaryCover ? art.pagePreviewUrls[1] : art.cover}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
          <View
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: "rgba(0, 0, 0, 0.22)",
            }}
          />
        </View>
      ) : null}
    </View>
  );

  return (
    <View
      role="button"
      accessibilityLabel={art.title}
      onPress={props.onOpenDetail}
      style={{ width, cursor: "pointer" }}
    >
      {coverFrame}

      {infoStyle === "below" || infoStyle === "classic" ? (
        <View
          style={{
            paddingHorizontal: 6,
            paddingTop: 6,
            paddingBottom: 4,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 6,
          }}
        >
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <Text
              style={{
                color: palette.text,
                fontSize: 12,
                fontWeight: "700",
                textOverflow: "ellipsis",
              }}
            >
              {art.title}
            </Text>
            <View class="flex-row items-center" style={{ gap: 5 }}>
              <Text
                style={{
                  color: palette.textMuted,
                  fontSize: 10.5,
                  textOverflow: "ellipsis",
                  flexShrink: 1,
                }}
              >
                {art.artistName}
              </Text>
              <View class="flex-row items-center" style={{ gap: 2 }}>
                <Icon source={M3_ICONS.heart} size={10} color={palette.heartCoral} />
                <Text style={{ color: palette.heartCoral, fontSize: 10, fontWeight: "700" }}>
                  {formatCompactCount(art.bookmarkCount)}
                </Text>
              </View>
            </View>
          </View>
          <PtiloBookmarkHeartButton
            bookmarked={props.bookmarked}
            onToggle={props.onToggleBookmark}
            compact
          />
        </View>
      ) : null}
    </View>
  );
}

function PtiloRecommendPageInner(props: PtiloRecommendPageProps) {
  const themeState = useVenireExpressiveTheme();
  const dark = () => themeState().isDark;
  const palette = () => mapThemeColorsToPalette(themeState().colors, dark());
  const viewportWidth = () =>
    typeof props.viewportWidth === "function" ? props.viewportWidth() : (props.viewportWidth ?? 1280);
  const isCompact = () => viewportWidth() < 760;

  const gridSpacing = () =>
    resolvePtiloGridSpacing(props.store ? props.store.cardGridSpacingDp() : 12);
  const cornerRadius = () =>
    props.store ? props.store.cardCornerRadiusDp() : 8;
  const cardMinWidth = () =>
    props.store ? props.store.cardMinWidthDp() : 210;
  const showTags = () =>
    props.store ? props.store.cardShowTags() : true;
  const showAiBadge = () =>
    props.store ? props.store.cardShowAiBadge() : true;
  const enableMultiCarousel = () =>
    props.store ? props.store.masonryMultiImageCarousel() : true;
  const autoLoadMore = () =>
    props.store ? props.store.autoLoadMoreRecommendations() : false;

  const activePageTab = signal<0 | 1>(0);
  const layoutMode = signal<PtiloFeedLayoutMode>(
    props.store ? props.store.cardLayoutMode() : "masonry",
  );
  const infoStyle = signal<PtiloCardInfoStyle>(
    props.store ? props.store.cardInfoStyle() : "overlay",
  );
  const aspectMode = signal<PtiloCardAspectMode>(
    props.store ? props.store.cardAspectMode() : "masonry",
  );
  const densityOffset = signal<number>(0);
  const mediaLens = signal<RecommendMediaLens>("all");
  const showDensityPopover = signal(false);
  const showHistoryDrawer = signal(false);
  const showFilterChips = signal(false);
  const showMoreMenu = signal(false);
  const r18Enabled = signal(false);
  const loading = signal(false);
  const lastRefreshAtMs = signal<number>(0);
  const lastRetryAtMs = signal<number>(0);
  const feedStatus = signal<RecommendFeedStatus>(
    props.initialWorks && props.initialWorks.length > 0 ? "ready" : "idle",
  );
  const errorMessage = signal<string | null>(null);
  const works = signal<readonly LivePtiloArtwork[]>(props.initialWorks ?? []);
  const trendingTags = signal<readonly LiveTrendingTag[]>(props.initialTrendingTags ?? []);
  const bookmarkedIds = signal<ReadonlySet<string>>(
    new Set((props.initialWorks ?? []).filter((w) => w.isBookmarked).map((w) => w.id)),
  );
  const activeBatchId = signal<string>(
    props.initialBatches && props.initialBatches.length > 0
      ? props.initialBatches[0].id
      : "rec-live-01",
  );
  const batchCounter = signal(1);
  const nextCursor = signal<string | null>(props.initialWorks && props.initialWorks.length > 0 ? "ptilo:local-history:30" : null);

  const activeWorks = () => (props.liveWorks ? props.liveWorks() : works());
  const activeTrendingTags = () =>
    props.liveTrendingTags && props.liveTrendingTags().length > 0
      ? props.liveTrendingTags()
      : trendingTags();
  const isArtworkBookmarked = (id: string) =>
    props.liveBookmarkedIds ? props.liveBookmarkedIds().includes(id) : bookmarkedIds().has(id);

  const feedView = () =>
    resolveRecommendFeedState({
      localLoading: loading(),
      liveLoading: props.liveLoading?.(),
      localError: errorMessage(),
      liveError: props.liveError?.(),
      localStatus: feedStatus(),
      hasLiveWorks: Boolean(props.liveWorks),
      hasInitialWorks: Boolean(props.initialWorks && props.initialWorks.length > 0),
      liveWorksCount: props.liveWorks ? props.liveWorks().length : 0,
      localWorksCount: works().length,
    });
  const isLoading = () => feedView().loading;
  const activeError = () => feedView().error;
  const effectiveStatus = () => feedView().status;
  /** Transparent data-source tag so live vs seeded vs empty is always explicit. */
  const dataSourceLabel = () => feedView().sourceLabel;

  const rankingList = () => {
    if (props.liveRankingItems) {
      const live = props.liveRankingItems();
      if (live.length > 0) return live;
    }
    if (props.rankingItems && props.rankingItems.length > 0) {
      return props.rankingItems;
    }
    return activeWorks().slice(0, 8);
  };

  const batches = (): readonly PtiloRecommendBatchInfo[] => {
    if (props.initialBatches && props.initialBatches.length > 0) return props.initialBatches;
    const sample = activeWorks();
    return [
      {
        id: activeBatchId(),
        label: `推荐批次 #${batchCounter()}`,
        createdAt: "今日",
        count: sample.length,
        pageCount: Math.max(1, Math.ceil(sample.length / 12)),
        complete: true,
        source: props.liveWorks ? "live-store" : props.initialWorks ? "seed" : "local-history",
        previews: sample.slice(0, 3).map((w) => w.cover),
      },
    ];
  };

  const horizontalPadding = () => (isCompact() ? 14 : 20);
  const contentWidth = () => Math.max(280, viewportWidth() - horizontalPadding() * 2);

  const resolvedColumns = () => {
    const mode = normalizePtiloFeedLayoutMode(layoutMode());
    if (mode === "stream") return 1;
    const w = contentWidth();
    if (w >= 1400 && densityOffset() === 0) return 5;
    if (w >= 1100 && densityOffset() === 0) return 4;
    if (w <= 640 && densityOffset() === 0) return 2;
    return resolvePtiloWaterfallColumns({
      width: w,
      layoutMode: mode,
      densityOffset: densityOffset(),
      spacing: gridSpacing(),
    });
  };

  const toggleBookmark = async (art: LivePtiloArtwork) => {
    const prev = bookmarkedIds();
    const next = new Set(prev);
    const shouldBookmark = !next.has(art.id);
    if (shouldBookmark) next.add(art.id);
    else next.delete(art.id);
    bookmarkedIds.set(next);
    if (art.illustId > 0 && !props.initialWorks) {
      try {
        await setBookmark(art.illustId, shouldBookmark);
      } catch {
        bookmarkedIds.set(prev);
        errorMessage.set("收藏状态同步失败，已回滚");
        feedStatus.set("error");
      }
    }
  };

  const handleRefresh = async () => {
    const now = Date.now();
    if (isLoading()) return;
    if (activeError() !== null) {
      if (now - lastRetryAtMs() < RECOMMEND_RETRY_COOLDOWN_MS) return;
      lastRetryAtMs.set(now);
    } else if (now - lastRefreshAtMs() < RECOMMEND_REFRESH_THROTTLE_MS) {
      return;
    }
    lastRefreshAtMs.set(now);
    loading.set(true);
    errorMessage.set(null);
    feedStatus.set("loading");
    try {
      if (props.onRefresh) {
        const refreshed = await props.onRefresh();
        if (refreshed && refreshed.length > 0) works.set(refreshed);
        if (!props.liveLoading?.() && !props.liveError?.()) feedStatus.set("ready");
      } else if (!props.initialWorks) {
        const covers = props.fallbackCovers ?? DEFAULT_FALLBACK_COVERS;
        const res = await fetchFeed("recommend", covers, {
          accountId: props.accountId,
          refresh: true,
        });
        if (res.items.length > 0) works.set(res.items);
        if (res.batchId) activeBatchId.set(res.batchId);
        nextCursor.set(res.nextCursor);
        const tags = await fetchTrendingTags(covers).catch(() => []);
        if (tags.length > 0) trendingTags.set(tags);
        feedStatus.set("ready");
      } else {
        feedStatus.set("ready");
      }
      batchCounter.update((n) => n + 1);
      activeBatchId.set(`rec-b${batchCounter()}-${Date.now().toString(36).slice(-4)}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      errorMessage.set(msg || "推荐流刷新失败");
      feedStatus.set("error");
    } finally {
      loading.set(false);
    }
  };

  const handleLoadMore = async () => {
    if (isLoading()) return;
    loading.set(true);
    errorMessage.set(null);
    try {
      if (props.onLoadMore) {
        const extra = await props.onLoadMore();
        if (extra && extra.length > 0) works.update((prev) => [...prev, ...extra]);
      } else if (!props.initialWorks) {
        const covers = props.fallbackCovers ?? DEFAULT_FALLBACK_COVERS;
        const res = await fetchFeed("recommend", covers, {
          accountId: props.accountId,
          batchId: activeBatchId(),
          continueHistory: true,
        });
        if (res.items.length > 0) {
          works.update((prev) => [...prev, ...res.items]);
        }
        nextCursor.set(res.nextCursor);
      }
      feedStatus.set("ready");
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      errorMessage.set(msg || "加载更多失败");
      feedStatus.set("error");
    } finally {
      loading.set(false);
    }
  };

  const filteredWorks = () => {
    const base = activeWorks();
    if (!r18Enabled()) return base;
    return base.filter((w) => w.isR18 || base.every((x) => !x.isR18));
  };

  const tabOptions = () => (
    <ButtonGroup
      testID="recommend-tab-group"
      variant="connected"
      size={36}
      spacing={2}
    >
      <ButtonGroupItem
        label={isCompact() ? "" : "推荐"}
        accessibilityLabel="推荐内容"
        selected={activePageTab() === 0}
        leadingIcon={
          <Icon
            source={M3_ICONS.sparkle}
            size={16}
            color={activePageTab() === 0 ? palette().onPrimaryContainer : palette().textMuted}
          />
        }
        onPress={() => activePageTab.set(0)}
      />
      <ButtonGroupItem
        label={isCompact() ? "" : "标签"}
        accessibilityLabel="热门标签"
        selected={activePageTab() === 1}
        leadingIcon={
          <Icon
            source={M3_ICONS.tag}
            size={16}
            color={activePageTab() === 1 ? palette().onPrimaryContainer : palette().textMuted}
          />
        }
        onPress={() => activePageTab.set(1)}
      />
    </ButtonGroup>
  );

  const actionGroup = () => (
    <ButtonGroup
      testID="recommend-action-group"
      variant="connected"
      size={36}
      spacing={2}
    >
      <IconButton
        accessibilityLabel="切换布局与密度"
        variant={showDensityPopover() ? "tonal" : "outlined"}
        size={36}
        selected={showDensityPopover()}
        onPress={() => showDensityPopover.update((v) => !v)}
      >
        <VenireGlyph
          name={layoutMode() === "stream" ? AppGlyphs.gridView : AppGlyphs.layoutList}
          size={16}
          color={() => (showDensityPopover() ? palette().onPrimaryContainer : palette().text)}
        />
      </IconButton>
      <IconButton
        accessibilityLabel="R-18 频道"
        variant={r18Enabled() ? "tonal" : "outlined"}
        size={36}
        selected={r18Enabled()}
        onPress={() => {
          r18Enabled.update((v) => !v);
          props.onOpenR18?.();
        }}
      >
        <Text
          style={{
            fontSize: 10,
            fontWeight: "800",
            color: r18Enabled() ? palette().onPrimaryContainer : palette().text,
          }}
        >
          {"18+"}
        </Text>
      </IconButton>
      <IconButton
        accessibilityLabel="刷新推荐"
        variant="outlined"
        size={36}
        loading={isLoading()}
        onPress={handleRefresh}
      >
        <Icon source={M3_ICONS.refresh} size={16} color={palette().text} />
      </IconButton>
      <IconButton
        accessibilityLabel="筛选推荐流"
        variant={showFilterChips() ? "tonal" : "outlined"}
        size={36}
        selected={showFilterChips()}
        onPress={() => showFilterChips.update((v) => !v)}
      >
        <VenireGlyph
          name={AppGlyphs.filter}
          size={16}
          color={() => (showFilterChips() ? palette().onPrimaryContainer : palette().text)}
        />
      </IconButton>
      <IconButton
        accessibilityLabel="搜索"
        variant="outlined"
        size={36}
        onPress={() => props.onOpenSearch?.()}
      >
        <Icon source={M3_ICONS.search} size={16} color={palette().text} />
      </IconButton>
      <IconButton
        accessibilityLabel="更多操作"
        variant={showMoreMenu() ? "tonal" : "outlined"}
        size={36}
        selected={showMoreMenu()}
        onPress={() => showMoreMenu.update((v) => !v)}
      >
        <VenireGlyph
          name={AppGlyphs.more}
          size={16}
          color={() => (showMoreMenu() ? palette().onPrimaryContainer : palette().text)}
        />
      </IconButton>
    </ButtonGroup>
  );

  return (
      <View
        testID={props.testID ?? "ptilo-recommend-page"}
        style={{
          flex: 1,
          width: "100%",
          height: "100%",
          backgroundColor: palette().bg,
        }}
      >
        <Scroll style={{ flex: 1 }}>
          <View
            style={{
              paddingHorizontal: horizontalPadding(),
              paddingTop: isCompact() ? 52 : 14,
              paddingBottom: isCompact() ? resolveMobileBottomPadding(props.safeAreaBottom) : 28,
              gap: isCompact() ? 14 : 16,
            }}
          >
            {/* 1. Top Header Bar */}
            {props.showHeader !== false ? (
              isCompact() ? (
                <View style={{ gap: 12 }}>
                  <View class="flex-row items-center justify-between">
                    <View class="flex-row items-center" style={{ gap: 8 }}>
                      <VenireEnergyOverlapBadge
                        icon="sparkle"
                        family="green"
                        size={28}
                        isDark={dark}
                      />
                      <Text style={{ fontSize: 18, fontWeight: "800", color: palette().text }}>
                        {"Pixiv"}
                      </Text>
                      <Badge
                        inline={true}
                        label={dataSourceLabel()}
                        containerColor={
                          effectiveStatus() === "error"
                            ? "errorContainer"
                            : "surfaceContainerHigh"
                        }
                        contentColor={
                          effectiveStatus() === "error"
                            ? "onErrorContainer"
                            : "onSurfaceVariant"
                        }
                      />
                    </View>
                    <IconButton
                      accessibilityLabel="推荐历史"
                      variant={showHistoryDrawer() ? "tonal" : "outlined"}
                      size={36}
                      selected={showHistoryDrawer()}
                      onPress={() => showHistoryDrawer.update((v) => !v)}
                    >
                      <VenireGlyph
                        name={AppGlyphs.history}
                        size={16}
                        color={() => (showHistoryDrawer() ? palette().onPrimaryContainer : palette().text)}
                      />
                    </IconButton>
                  </View>
                  <View class="flex-row items-center justify-between">
                    {tabOptions()}
                    {actionGroup()}
                  </View>
                </View>
              ) : (
                <View class="flex-row items-center justify-between">
                  <View class="flex-row items-center" style={{ gap: 10 }}>
                    <VenireEnergyOverlapBadge
                      icon="sparkle"
                      family="green"
                      size={32}
                      isDark={dark}
                    />
                    <Text style={{ fontSize: 18, fontWeight: "800", color: palette().text }}>
                      {"推荐"}
                    </Text>
                    <Badge
                      inline={true}
                      label={dataSourceLabel()}
                      containerColor={
                        effectiveStatus() === "error"
                          ? "errorContainer"
                          : "surfaceContainerHigh"
                      }
                      contentColor={
                        effectiveStatus() === "error"
                          ? "onErrorContainer"
                          : "onSurfaceVariant"
                      }
                    />
                    <View style={{ width: 2 }} />
                    {tabOptions()}
                  </View>
                  <View class="flex-row items-center" style={{ gap: 6 }}>
                    {actionGroup()}
                  </View>
                </View>
              )
            ) : null}

            {/* Explicit Error Boundary Banner */}
            {activeError() ? (
              <Card
                testID="recommend-error-banner"
                variant="outlined"
                shape="large"
                containerColor="surfaceContainer"
              >
                <View
                  class="flex-row items-center justify-between"
                  style={{ paddingHorizontal: 14, paddingVertical: 10, gap: 10 }}
                >
                  <View class="flex-row items-center" style={{ gap: 8, flex: 1 }}>
                    <VenireGlyph name={AppGlyphs.warning} size={18} color={() => themeState().colors.error} />
                    <Text
                      style={{
                        fontSize: 12.5,
                        color: palette().text,
                        flexShrink: 1,
                      }}
                    >
                      {`加载异常：${activeError()}`}
                    </Text>
                  </View>
                  <Button
                    variant="tonal"
                    size="extraSmall"
                    accessibilityLabel="重试加载推荐"
                    label="重试"
                    onPress={handleRefresh}
                  />
                </View>
              </Card>
            ) : null}

            {/* Inline Density & Card Frame Switcher Popover (`nsh-m3` Card + Chip) */}
            {showDensityPopover() ? (
              <Card
                testID="recommend-density-popover"
                variant="outlined"
                shape="extraLarge"
                containerColor="surfaceContainer"
              >
                <View style={{ padding: 12, gap: 10 }}>
                  <View class="flex-row flex-wrap items-center justify-between" style={{ gap: 8 }}>
                    <View class="flex-row flex-wrap items-center" style={{ gap: 6 }}>
                      <Text style={{ fontSize: 12, fontWeight: "700", color: palette().textMuted }}>
                        {"画框信息密度:"}
                      </Text>
                      {(["overlay", "below", "minimal"] as const).map((style) => (
                        <Chip
                          variant="filter"
                          accessibilityLabel={`画框信息密度：${INFO_STYLE_LABELS[style]}`}
                          label={INFO_STYLE_LABELS[style]}
                          selected={infoStyle() === style}
                          onPress={() => infoStyle.set(style)}
                        />
                      ))}
                    </View>

                    <View class="flex-row flex-wrap items-center" style={{ gap: 6 }}>
                      <Text style={{ fontSize: 12, fontWeight: "700", color: palette().textMuted }}>
                        {"布局:"}
                      </Text>
                      <Chip
                        variant="assist"
                        accessibilityLabel={`切换布局：${layoutMode() === "stream" ? "单列信息流" : "多列瀑布流"}`}
                        label={layoutMode() === "stream" ? "单列信息流" : "多列瀑布流"}
                        onPress={() => layoutMode.set(nextPtiloFeedLayoutMode(layoutMode()))}
                      />
                      {([-1, 0, 1] as const).map((off) => (
                        <Chip
                          variant="filter"
                          accessibilityLabel={`列数密度：${off === 0 ? "标准" : off > 0 ? `增加 ${off} 列` : `减少 ${Math.abs(off)} 列`}`}
                          label={off === 0 ? "标准" : off > 0 ? `+${off}列` : `${off}列`}
                          selected={densityOffset() === off}
                          onPress={() => densityOffset.set(off)}
                        />
                      ))}
                    </View>
                  </View>

                  <View class="flex-row flex-wrap items-center" style={{ gap: 6 }}>
                    <Text style={{ fontSize: 12, fontWeight: "700", color: palette().textMuted }}>
                      {"画幅比例:"}
                    </Text>
                    {(["masonry", "square", "portrait", "landscape"] as const).map((mode) => (
                      <Chip
                        variant="filter"
                        accessibilityLabel={`画幅比例：${ASPECT_MODE_LABELS[mode]}`}
                        label={ASPECT_MODE_LABELS[mode]}
                        selected={aspectMode() === mode}
                        onPress={() => aspectMode.set(mode)}
                      />
                    ))}
                  </View>
                </View>
              </Card>
            ) : null}

            {/* Inline More Menu (Media Lens + History) */}
            {showMoreMenu() ? (
              <Card
                variant="outlined"
                shape="large"
                containerColor="surfaceContainer"
              >
                <View
                  style={{
                    padding: 10,
                    flexDirection: "row",
                    flexWrap: "wrap",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  {(["all", "illust", "novel"] as const).map((lens) => (
                    <Chip
                      variant="filter"
                      accessibilityLabel={`媒体透镜：${LENS_LABELS[lens]}`}
                      label={`媒体透镜：${LENS_LABELS[lens]}`}
                      selected={mediaLens() === lens}
                      onPress={() => {
                        mediaLens.set(lens);
                        showMoreMenu.set(false);
                      }}
                    />
                  ))}
                  <Chip
                    variant="assist"
                    accessibilityLabel="查看推荐批次历史"
                    label="推荐批次历史"
                    onPress={() => {
                      showHistoryDrawer.update((v) => !v);
                      showMoreMenu.set(false);
                    }}
                  />
                </View>
              </Card>
            ) : null}

            {/* Inline Active Filter Chips */}
            {showFilterChips() ? (
              <Card
                variant="filled"
                shape="large"
                containerColor="surfaceContainerLow"
              >
                <View
                  class="flex-row flex-wrap items-center"
                  style={{ paddingHorizontal: 12, paddingVertical: 8, gap: 6 }}
                >
                  <Text style={{ fontSize: 11.5, fontWeight: "700", color: palette().textMuted }}>
                    {`当前推荐流 · ${filteredWorks().length} 件`}
                  </Text>
                  <Badge
                    inline={true}
                    label={INFO_STYLE_LABELS[infoStyle()]}
                    containerColor="primaryContainer"
                    contentColor="onPrimaryContainer"
                  />
                  <Badge
                    inline={true}
                    label={`${resolvedColumns()} 列`}
                    containerColor="surfaceContainerHigh"
                    contentColor="onSurface"
                  />
                  <Badge
                    inline={true}
                    label={dataSourceLabel()}
                    containerColor="surfaceContainerHigh"
                    contentColor="onSurfaceVariant"
                  />
                  {autoLoadMore() ? (
                    <Badge
                      inline={true}
                      label="自动翻页"
                      containerColor="surfaceContainerHigh"
                      contentColor="primary"
                    />
                  ) : null}
                </View>
              </Card>
            ) : null}

            {/* Inline Recommendation History Drawer (`ptilo_recommendation_history_cards.dart`) */}
            {showHistoryDrawer() ? (
              <Card
                testID="recommend-history-drawer"
                variant="filled"
                shape="extraLarge"
                containerColor="surfaceContainerLow"
              >
                <View style={{ paddingVertical: 12, gap: 8 }}>
                  <View
                    class="flex-row items-center justify-between"
                    style={{ paddingHorizontal: 14 }}
                  >
                    <Text style={{ fontSize: 13.5, fontWeight: "800", color: palette().text }}>
                      {"推荐批次历史"}
                    </Text>
                    <Text style={{ fontSize: 11, color: palette().textMuted }}>
                      {`当前批次 #${activeBatchId().slice(0, 8)}`}
                    </Text>
                  </View>
                  <Scroll horizontal>
                    <View class="flex-row" style={{ paddingHorizontal: 12, gap: 10 }}>
                      {batches().map((b) => (
                        <HistoryBatchCard
                          batch={b}
                          palette={palette()}
                          compact={isCompact()}
                          onSelect={() => {
                            activeBatchId.set(b.id);
                            showHistoryDrawer.set(false);
                          }}
                        />
                      ))}
                    </View>
                  </Scroll>
                </View>
              </Card>
            ) : null}

            {/* 2. Main Tab Body */}
            {activePageTab() === 1 ? (
              activeTrendingTags().length === 0 ? (
                <Card
                  testID="recommend-tags-empty"
                  variant="filled"
                  shape="extraLarge"
                  containerColor="surfaceContainerLow"
                >
                  <View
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
                    <Text style={{ fontSize: 12, color: palette().textMuted }}>
                      {"点击刷新从 Ptilo 后端获取实时热门标签"}
                    </Text>
                    <Button
                      variant="tonal"
                      size="small"
                      accessibilityLabel="刷新热门标签"
                      label={isLoading() ? "正在加载…" : "刷新标签"}
                      onPress={handleRefresh}
                    />
                  </View>
                </Card>
              ) : (
                <View
                  testID="recommend-trending-tags-grid"
                  class="flex-row flex-wrap"
                  style={{ gap: 12 }}
                >
                  {activeTrendingTags().map((tag, idx) => (
                    <View
                      style={{
                        width: isCompact()
                          ? Math.floor((contentWidth() - 12) / 2)
                          : Math.floor((contentWidth() - 36) / 4),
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
              )
            ) : (
              <View style={{ gap: isCompact() ? 14 : 16 }}>
                {rankingList().length > 0 ? (
                  <RecommendRankingStrip
                    items={rankingList()}
                    palette={palette()}
                    compact={isCompact()}
                    onOpenFullRanking={props.onOpenRanking}
                    onSelectArtwork={(art) => props.onOpenDetail?.(art)}
                  />
                ) : null}

                {filteredWorks().length === 0 ? (
                  isLoading() ? (
                    <View
                      testID="recommend-waterfall-skeleton"
                      class="flex-row"
                      style={{ gap: gridSpacing() }}
                    >
                      {[0, 1].map((col) => (
                        <View class="flex-col" style={{ flex: 1, gap: gridSpacing() }}>
                          <VenireSuperellipseSurface
                            radius={cornerRadius()}
                            fillColor={palette().surfaceContainerHigh}
                            style={{ height: col === 0 ? 220 : 170 }}
                          />
                          <VenireSuperellipseSurface
                            radius={cornerRadius()}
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
                        containerColor="surfaceContainerHigh"
                        contentColor="primary"
                      >
                        <Icon source={M3_ICONS.sparkle} size={22} color={palette().primary} />
                      </Shape>
                      <Text style={{ fontSize: 14.5, fontWeight: "700", color: palette().text }}>
                        {isLoading() ? "正在同步推荐作品…" : "当前没有可展示的推荐作品"}
                      </Text>
                      <Text style={{ fontSize: 12, color: palette().textMuted }}>
                        {feedView().emptyHint}
                      </Text>
                      <View class="flex-row items-center" style={{ gap: 8 }}>
                        <Button
                          variant="tonal"
                          size="small"
                          loading={isLoading()}
                          accessibilityLabel={activeError() ? "重试加载推荐作品" : "刷新推荐作品"}
                          label={isLoading() ? "正在加载…" : activeError() ? "重试加载" : "刷新推荐"}
                          onPress={handleRefresh}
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
                  )
                ) : (
                  <PtiloMasonryGrid<LivePtiloArtwork>
                    testID="recommend-masonry-grid"
                    items={filteredWorks()}
                    viewportWidth={contentWidth()}
                    columnCount={resolvedColumns()}
                    layoutMode={normalizePtiloFeedLayoutMode(layoutMode())}
                    cardMinWidthDp={cardMinWidth()}
                    spacing={gridSpacing()}
                    aspectMode={aspectMode()}
                    getItemSize={(art) => ({ width: art.width, height: art.height })}
                    renderItem={(art, geometry) => {
                      const ratio = computePtiloAspectRatio({
                        width: art.width,
                        height: art.height,
                        mode: aspectMode(),
                      });
                      const imgH = Math.round(geometry.width / ratio);
                      return (
                        <RecommendArtworkCard
                          artwork={art}
                          width={geometry.width}
                          imageHeight={imgH}
                          cornerRadius={cornerRadius()}
                          infoStyle={props.store ? props.store.cardInfoStyle() : infoStyle()}
                          showTags={showTags()}
                          showAiBadge={showAiBadge()}
                          enableMultiCarousel={enableMultiCarousel()}
                          scrimColor={themeState().colors.scrim}
                          palette={palette()}
                          bookmarked={() => isArtworkBookmarked(art.id)}
                          onOpenDetail={() => props.onOpenDetail?.(art)}
                          onToggleBookmark={() =>
                            props.onToggleBookmark
                              ? props.onToggleBookmark(art.id)
                              : toggleBookmark(art)
                          }
                          onOpenArtist={() => props.onOpenArtist?.(art.authorId, art.artistName)}
                          onTagPress={(tag) => props.onOpenTagSearch?.(tag)}
                        />
                      );
                    }}
                  />
                )}

                <View
                  testID="recommend-paging-footer"
                  class="flex-row items-center justify-center"
                  style={{ paddingTop: 8, gap: 10 }}
                >
                  {nextCursor() !== null ? (
                    <Button
                      variant="tonal"
                      size="small"
                      shape="round"
                      loading={isLoading()}
                      accessibilityLabel="加载更多推荐作品"
                      label={isLoading() ? "正在加载…" : "加载更多推荐作品"}
                      onPress={handleLoadMore}
                    />
                  ) : null}

                  <Button
                    variant="outlined"
                    size="small"
                    shape="round"
                    accessibilityLabel="推荐批次历史"
                    label={`批次 #${activeBatchId().slice(0, 8)}`}
                    onPress={() => showHistoryDrawer.update((v) => !v)}
                  />
                </View>
              </View>
            )}
          </View>
        </Scroll>
      </View>
  );
}

export function PtiloRecommendPage(props: PtiloRecommendPageProps) {
  const dark = () =>
    props.isDark ? props.isDark() : props.store ? props.store.isDark() : true;
  const themeCfg = () => props.store?.resolveThemeSeedConfig() ?? null;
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
      appearanceOverride={dark() ? "dark" : "light"}
      containerColor="surface"
    >
      <PtiloRecommendPageInner {...props} />
    </VenireExpressiveThemeProvider>
  );
}
