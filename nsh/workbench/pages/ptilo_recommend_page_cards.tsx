/**
 * Card and badge components for `PtiloRecommendPage`:
 * - `ExpressiveRankBadge`
 * - `HistoryBatchCard`
 * - `RecommendArtworkCard`
 */

import { ConfiguredArtworkCard } from "../src/ConfiguredArtworkCard";
import { BoardSettings } from "../src/SettingWidgets";
import { Canvas, Image, Text, View } from "nsh";
import { Badge, Card, Icon, Shape } from "nsh-m3";
import type { PtiloCardInfoStyle } from "../../packages/venire-ui/src/components/discover/PtiloMasonryGrid";
import { PtiloBookmarkHeartButton } from "../../packages/venire-ui/src/components/cards";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import type { LivePtiloArtwork } from "../src/ptiloBackend";
import {
  M3_ICONS,
  formatCompactCount,
  toRgba,
  type PtiloRecommendBatchInfo,
  type SagePalette,
} from "./ptilo_recommend_page_shared";

/** M3E `#1` cookie7Sided / `#2` flower / `#3` softBurst / `#4+` Badge via `nsh-m3`. */
export function ExpressiveRankBadge(props: { rank: number; palette: SagePalette }) {
  const { rank, palette } = props;
  const rankA11yLabel = tr("recommend.rank_a11y", { rank });
  if (rank === 1) {
    return (
      <View accessibilityLabel={rankA11yLabel}>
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
      </View>
    );
  }
  if (rank === 2) {
    return (
      <View accessibilityLabel={rankA11yLabel}>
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
      </View>
    );
  }
  if (rank === 3) {
    return (
      <View accessibilityLabel={rankA11yLabel}>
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
      </View>
    );
  }
  return (
    <View accessibilityLabel={rankA11yLabel}>
      <Badge
        inline={true}
        label={`#${rank}`}
        containerColor="surfaceContainerHighest"
        contentColor="onSurface"
      />
    </View>
  );
}

/** Recommendation batch history preview card (`_HistoryBatchCard` in Dart) using `nsh-m3` `Card` & `Badge`. */
export function HistoryBatchCard(props: {
  batch: PtiloRecommendBatchInfo;
  palette: SagePalette;
  compact: boolean;
  selected?: boolean;
  onSelect: () => void;
}) {
  const { batch, palette } = props;
  const isSelected = Boolean(props.selected);
  const shown = batch.previews.slice(0, 3);
  const batchStatusLabel = batch.complete ? tr("recommend.batch_status_done") : tr("recommend.batch_status_pages", { count: batch.pageCount });
  return (
    <Card
      variant="outlined"
      shape="large"
      containerColor={isSelected ? "primaryContainer" : "surfaceContainer"}
      style={{
        width: props.compact ? 250 : 280,
        flexShrink: 0,
      }}
    >
      <View
        role="button"
        accessibilityLabel={tr("recommend.batch_open_a11y", { label: batch.label, count: batch.count, status: batchStatusLabel, current: isSelected ? tr("recommend.batch_current_suffix") : "" })}
        accessibilityState={{ selected: isSelected }}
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
                  borderTopLeftRadius: 4,
                  borderBottomLeftRadius: 4,
                  borderTopRightRadius: 12,
                  borderBottomRightRadius: shown[2] ? 4 : 12,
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
                    borderTopLeftRadius: 4,
                    borderTopRightRadius: 4,
                    borderBottomLeftRadius: 4,
                    borderBottomRightRadius: 12,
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
          <View class="flex-row flex-wrap items-center" style={{ gap: 5, minWidth: 0 }}>
            <Badge
              inline={true}
              label={tr("recommend.batch_count_short", { count: batch.count })}
              containerColor={isSelected ? "surfaceContainerLowest" : "primaryContainer"}
              contentColor={isSelected ? "onSurface" : "onPrimaryContainer"}
            />
            <Text
              style={{
                fontSize: 10,
                color: isSelected ? palette.onPrimaryContainer : palette.textMuted,
                flexShrink: 0,
              }}
            >
              {batch.complete ? tr("recommend.batch_status_done") : tr("recommend.batch_pages_short", { count: batch.pageCount })}
            </Text>
          </View>
          <Text
            style={{
              fontSize: 12,
              fontWeight: "700",
              color: isSelected ? palette.onPrimaryContainer : palette.text,
              textOverflow: "ellipsis",
            }}
          >
            {batch.label}
          </Text>
          <Text
            style={{
              fontSize: 10,
              color: isSelected ? palette.onPrimaryContainer : palette.textMuted,
              textOverflow: "ellipsis",
            }}
          >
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
export function RecommendArtworkCard(props: {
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
  onOpenReader?: (index?: number) => void;
  onToggleBookmark: () => void;
  onOpenArtist: () => void;
  onTagPress: (tag: string) => void;
}) {
  const store = BoardSettings();
  if (store) return <ConfiguredArtworkCard store={store} artwork={props.artwork}
    width={props.width} height={props.imageHeight} infoStyle={props.infoStyle} cornerRadius={props.cornerRadius}
    bookmarked={props.bookmarked} onToggleBookmark={props.onToggleBookmark}
    onOpenDetail={props.onOpenDetail} onOpenReader={props.onOpenReader}
    onTagPress={props.onTagPress} onOpenArtist={props.onOpenArtist} />;
  const { artwork: art, width, imageHeight, cornerRadius, infoStyle, palette } = props;
  const isMultiPage = (art.pageCount ?? 1) > 1 && props.enableMultiCarousel !== false;
  const peekWidth = isMultiPage && width >= 170 ? Math.min(40, Math.round(width * 0.16)) : 0;
  const artistInitial = art.artistName.length > 0 ? art.artistName.slice(0, 1) : "?";
  const topTag = art.tags && art.tags.length > 0 ? art.tags[0] : null;
  const hasSecondaryCover = art.pagePreviewUrls && art.pagePreviewUrls.length > 1;
  const bookmarkA11yLabel = props.bookmarked()
    ? tr("recommend.unbookmark_a11y", { title: art.title })
    : tr("recommend.bookmark_a11y", { title: art.title });
  const artistA11yLabel = tr("recommend.artist_a11y", { name: art.artistName || tr("recommend.unknown_artist") });
  const badgeParts = [
    isMultiPage ? tr("recommend.badge_pages_a11y", { count: art.pageCount }) : "",
    art.isAi && props.showAiBadge !== false ? tr("recommend.badge_ai_a11y") : "",
    art.isR18 ? "R-18" : "",
  ].filter(Boolean);
  const detailA11yLabel = [
    tr("recommend.detail_open_a11y", { title: art.title }),
    art.artistName ? tr("recommend.detail_artist_part", { name: art.artistName }) : "",
    ...badgeParts,
    art.bookmarkCount > 0 ? tr("recommend.detail_bookmarks_part", { count: formatCompactCount(art.bookmarkCount) }) : "",
  ]
    .filter(Boolean)
    .join(", ");

  const coverFrame = (
    <View
      accessibilityLabel={art.title}
      onPress={props.onOpenDetail}
      onLongPress={props.onOpenReader ? () => props.onOpenReader?.() : undefined}
      style={{
        width,
        height: imageHeight,
        flexDirection: "row",
        columnGap: peekWidth > 0 ? 6 : 0,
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
              const scrim = props.scrimColor ?? palette.scrim;
              const grad = ctx.createLinearGradient(0, 0, 0, sz.height);
              grad.addColorStop(0.42, toRgba(scrim, 0));
              grad.addColorStop(0.76, toRgba(scrim, 0.48));
              grad.addColorStop(1.0, toRgba(scrim, 0.8));
              ctx.fillStyle = grad;
              ctx.fillRect(0, 0, sz.width, sz.height);
            }}
          />
        ) : null}

        {/* Top-left badges via `nsh-m3` Badge */}
        <View
          class="flex-row items-center"
          accessibilityLabel={badgeParts.length > 0 ? badgeParts.join(", ") : undefined}
          style={{
            position: "absolute",
            top: 8,
            left: 8,
            right: 8,
            flexWrap: "wrap",
            gap: 4,
            rowGap: 4,
            pointerEvents: "none",
          }}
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
              containerColor="surfaceContainerHighest"
              contentColor="error"
            />
          ) : null}
        </View>

        {/* Bottom Overlay Metadata (overlay mode) */}
        {infoStyle === "overlay" ? (
          <View
            style={{
              position: "absolute",
              left: 10,
              right: 10,
              bottom: 10,
              flexDirection: "row",
              alignItems: "flex-end",
            }}
          >
            <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
              <Text
                style={{
                  color: palette.overlayText,
                  fontSize: 12.5,
                  fontWeight: "700",
                  lineHeight: 15,
                  textOverflow: "ellipsis",
                }}
              >
                {art.title}
              </Text>

              {topTag && props.showTags !== false ? (
                <View class="flex-row" style={{ minWidth: 0 }}>
                  <View
                    role="button"
                    accessibilityLabel={tr("recommend.filter_by_tag_a11y", { tag: topTag.name })}
                    onPress={() => props.onTagPress(topTag.name)}
                    style={{
                      maxWidth: "100%",
                      flexShrink: 1,
                      paddingHorizontal: 6,
                      paddingVertical: 2,
                      borderRadius: 6,
                      backgroundColor: toRgba(palette.primaryContainer, 0.9),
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

              <View class="flex-row items-center" style={{ gap: 5, minWidth: 0 }}>
                <View
                  role="button"
                  accessibilityLabel={artistA11yLabel}
                  onPress={props.onOpenArtist}
                  class="flex-row items-center"
                  style={{ gap: 4, flexShrink: 1, minWidth: 0 }}
                >
                  <View
                    style={{
                      width: 18,
                      height: 18,
                      borderRadius: 999,
                      backgroundColor: toRgba(palette.surfaceContainerHighest, 0.92),
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    <Text style={{ fontSize: 8.5, fontWeight: "700", color: palette.text }}>
                      {artistInitial}
                    </Text>
                  </View>
                  <Text
                    style={{
                      color: palette.overlayTextMuted,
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
                accessibilityLabel={bookmarkA11yLabel}
                color={palette.heartCoral}
                compact
              />
            </View>
          </View>
        ) : null}
      </View>

      {/* Multi-page peeking second page strip */}
      {peekWidth > 0 ? (
        <View
          role={props.onOpenReader && hasSecondaryCover ? "button" : undefined}
          accessibilityLabel={
            props.onOpenReader && hasSecondaryCover
              ? tr("recommend.preview_page2_a11y", { title: art.title })
              : undefined
          }
          onPress={props.onOpenReader && hasSecondaryCover ? () => props.onOpenReader?.(1) : undefined}
          style={{
            width: peekWidth,
            height: imageHeight,
            borderRadius: cornerRadius,
            borderWidth: 0.5,
            borderColor: palette.outlineVariant,
            overflow: "hidden",
            backgroundColor: palette.surfaceContainer,
            position: "relative",
          }}
        >
          {hasSecondaryCover ? (
            <Image
              src={art.pagePreviewUrls[1]}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          ) : art.cover ? (
            <Image
              src={art.cover}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          ) : null}
          <View
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: toRgba(props.scrimColor ?? palette.scrim, 0.22),
            }}
          />
        </View>
      ) : null}
    </View>
  );

  return (
    <View
      role="button"
      accessibilityLabel={detailA11yLabel}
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
            <View class="flex-row items-center" style={{ gap: 5, minWidth: 0 }}>
              <View
                role="button"
                accessibilityLabel={artistA11yLabel}
                onPress={props.onOpenArtist}
                style={{ flexShrink: 1, minWidth: 0, cursor: "pointer" }}
              >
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
              </View>
              <View class="flex-row items-center" style={{ gap: 2, flexShrink: 0 }}>
                <Icon source={M3_ICONS.heart} size={10} color={palette.heartCoral} />
                <Text style={{ color: palette.heartCoral, fontSize: 10, fontWeight: "700" }}>
                  {formatCompactCount(art.bookmarkCount)}
                </Text>
              </View>
            </View>
          </View>
          <View
            style={{
              borderRadius: 999,
              borderWidth: 0.5,
              borderColor: palette.outlineVariant,
              backgroundColor: props.bookmarked()
                ? palette.surfaceContainerHigh
                : toRgba(props.scrimColor ?? palette.scrim, 0.34),
              flexShrink: 0,
            }}
          >
            <PtiloBookmarkHeartButton
              bookmarked={props.bookmarked}
              onToggle={props.onToggleBookmark}
              accessibilityLabel={bookmarkA11yLabel}
              color={palette.heartCoral}
              compact
            />
          </View>
        </View>
      ) : null}
    </View>
  );
}
