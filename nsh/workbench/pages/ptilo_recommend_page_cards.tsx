/**
 * Card and badge components for `PtiloRecommendPage`:
 * - `ExpressiveRankBadge`
 * - `HistoryBatchCard`
 * - `RecommendArtworkCard`
 */

import { artworkPreviewCovers } from "../src/ptiloBackendCodec";
import { ConfiguredArtworkCard } from "../src/ConfiguredArtworkCard";
import { BoardSettings } from "../src/SettingWidgets";
import { Image, Text, View } from "nsh";
import { Badge, Card, Shape } from "nsh-m3";
import type { PtiloCardInfoStyle } from "../../packages/venire-ui/src/components/discover/PtiloMasonryGrid";
import { PtiloOverlayArtworkCard } from "../../packages/venire-ui/src/components/cards";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import { resolveCachedImageUrl, type LivePtiloArtwork } from "../src/ptiloBackend";
import {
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

/** Recommendation batch history preview card (`VenireRecommendationHistoryBatchCard` + `VenireRecommendationHistoryCollage` in Dart). */
export function HistoryBatchCard(props: {
  batch: PtiloRecommendBatchInfo;
  palette: SagePalette;
  compact: boolean;
  selected?: boolean;
  onSelect: () => void;
}) {
  const { batch, palette } = props;
  const isSelected = Boolean(props.selected);
  const shown = batch.previews.slice(0, 4);
  const overflow = Math.max(0, batch.count - shown.length);
  const batchStatusLabel = batch.complete
    ? tr("recommend.batch_status_done")
    : tr("recommend.batch_status_pages", { count: batch.pageCount });

  const renderTile = (
    src: PtiloRecommendBatchInfo["previews"][number],
    radii: {
      topLeft: number;
      topRight: number;
      bottomLeft: number;
      bottomRight: number;
    },
    isLast: boolean,
  ) => (
    <View
      style={{
        flex: 1,
        borderTopLeftRadius: radii.topLeft,
        borderTopRightRadius: radii.topRight,
        borderBottomLeftRadius: radii.bottomLeft,
        borderBottomRightRadius: radii.bottomRight,
        borderCurve: "continuous",
        overflow: "hidden",
        backgroundColor: palette.surfaceContainerHigh,
        position: "relative",
      }}
    >
      <Image src={src} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      {isLast && overflow > 0 ? (
        <View
          style={{
            position: "absolute",
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            backgroundColor: "rgba(0, 0, 0, 0.54)",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ fontSize: 13, fontWeight: "600", color: "#FFFFFF" }}>
            {`+${overflow}`}
          </Text>
        </View>
      ) : null}
    </View>
  );

  const preview = (
    <View
      class="flex-row"
      style={{
        width: props.compact ? "100%" : 220,
        height: props.compact ? 92 : 94,
        gap: 4,
        flexShrink: 0,
      }}
    >
      {shown.length === 0 ? (
        <View
          style={{
            flex: 1,
            borderRadius: 18,
            borderCurve: "continuous",
            backgroundColor: palette.surfaceContainerHighest,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ fontSize: 12, color: palette.textMuted }}>
            {tr("recommend.batch_count_short", { count: batch.count })}
          </Text>
        </View>
      ) : (
        <>
          <View style={{ flex: 135 }}>
            {renderTile(
              shown[0],
              shown.length === 1
                ? { topLeft: 18, topRight: 18, bottomLeft: 18, bottomRight: 18 }
                : { topLeft: 18, topRight: 6, bottomLeft: 18, bottomRight: 6 },
              shown.length === 1,
            )}
          </View>
          {shown.length > 1 ? (
            <View style={{ flex: 100, gap: 4 }}>
              <View style={{ flex: 1 }}>
                {renderTile(
                  shown[1],
                  { topLeft: 6, topRight: 18, bottomLeft: 6, bottomRight: 6 },
                  shown.length === 2,
                )}
              </View>
              {shown.length > 2 ? (
                <View class="flex-row" style={{ flex: 1, gap: 4 }}>
                  <View style={{ flex: 1 }}>
                    {renderTile(
                      shown[2],
                      { topLeft: 6, topRight: 6, bottomLeft: 6, bottomRight: 6 },
                      shown.length === 3,
                    )}
                  </View>
                  {shown.length > 3 ? (
                    <View style={{ flex: 1 }}>
                      {renderTile(
                        shown[3],
                        { topLeft: 6, topRight: 6, bottomLeft: 6, bottomRight: 18 },
                        true,
                      )}
                    </View>
                  ) : null}
                </View>
              ) : null}
            </View>
          ) : null}
        </>
      )}
    </View>
  );

  const info = (
    <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
      <View class="flex-row flex-wrap items-center" style={{ gap: 6, minWidth: 0 }}>
        <View
          class="flex-row items-center"
          style={{
            paddingHorizontal: 10,
            paddingVertical: 4,
            borderRadius: 999,
            backgroundColor: palette.primaryContainer,
            gap: 4,
          }}
        >
          <Text
            style={{
              fontSize: 12,
              fontWeight: "600",
              color: palette.onPrimaryContainer,
            }}
          >
            {tr("recommend.batch_count_short", { count: batch.count })}
          </Text>
        </View>
        <Text
          style={{
            fontSize: 11,
            fontWeight: isSelected ? "600" : "400",
            color: batch.complete ? palette.primary : palette.textMuted,
            flexShrink: 0,
          }}
        >
          {batch.complete
            ? tr("recommend.batch_status_done")
            : tr("recommend.batch_pages_short", { count: batch.pageCount })}
        </Text>
      </View>
      <Text
        style={{
          fontSize: 15,
          fontWeight: "600",
          color: palette.text,
          textOverflow: "ellipsis",
        }}
      >
        {batch.label}
      </Text>
      <Text
        style={{
          fontSize: 11,
          color: palette.textMuted,
          textOverflow: "ellipsis",
        }}
      >
        {`${batch.createdAt} · #${batch.id.slice(0, 8)}`}
      </Text>
    </View>
  );

  return (
    <Card
      variant="filled"
      shape="extraLarge"
      containerColor="surfaceContainer"
      style={{
        width: "100%",
        borderRadius: 32,
        borderCurve: "continuous",
        borderWidth: isSelected ? 1 : 0,
        borderColor: isSelected ? palette.outlineVariant : "transparent",
      }}
    >
      <View
        role="button"
        accessibilityLabel={tr("recommend.batch_open_a11y", {
          label: batch.label,
          count: batch.count,
          status: batchStatusLabel,
          current: isSelected ? tr("recommend.batch_current_suffix") : "",
        })}
        accessibilityState={{ selected: isSelected }}
        onPress={props.onSelect}
        style={{
          padding: props.compact ? 12 : 14,
          flexDirection: props.compact ? "column" : "row",
          alignItems: props.compact ? "stretch" : "center",
          gap: props.compact ? 12 : 16,
          cursor: "pointer",
        }}
      >
        {preview}
        {info}
        {props.compact ? null : (
          <View
            style={{
              width: 34,
              height: 34,
              borderRadius: 17,
              backgroundColor: palette.surfaceContainerHigh,
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <Text
              style={{
                fontSize: 18,
                fontWeight: "500",
                color: palette.textMuted,
                lineHeight: 20,
              }}
            >
              {"›"}
            </Text>
          </View>
        )}
      </View>
    </Card>
  );
}

/** Standalone and live feeds share the same gallery, badges and page actions. */
export function RecommendArtworkCard(props: {
  testID?: string;
  artwork: LivePtiloArtwork;
  width: number;
  imageHeight: number;
  cornerRadius: number;
  infoStyle: PtiloCardInfoStyle;
  showTags?: boolean;
  showAiBadge?: boolean;
  enableMultiCarousel?: boolean;
  isDark: () => boolean;
  bookmarked: () => boolean;
  onOpenDetail: (page?: number) => void;
  onOpenReader?: (index?: number) => void | Promise<void>;
  showHoverReaderButton?: boolean;
  onToggleBookmark: () => void;
  onOpenArtist: () => void;
  onTagPress: (tag: string) => void;
}) {
  const store = BoardSettings();
  const artwork = { ...props.artwork, pagePreviewUrls: artworkPreviewCovers(props.artwork) };
  const actions = {
    testID: props.testID,
    onOpenDetail: props.onOpenDetail, onOpenReader: props.onOpenReader,
    showHoverReaderButton: props.showHoverReaderButton,
    onTagPress: props.onTagPress, onOpenArtist: props.onOpenArtist,
    bookmarked: props.bookmarked, onToggleBookmark: props.onToggleBookmark,
    resolvePreview: resolveCachedImageUrl, previewSource: artwork.sourceLabel,
  };
  return store ? (
    <ConfiguredArtworkCard {...actions} store={store} artwork={artwork}
      width={props.width} height={props.imageHeight} infoStyle={props.infoStyle} cornerRadius={props.cornerRadius} />
  ) : (
    <PtiloOverlayArtworkCard {...actions} artwork={artwork} isDark={props.isDark}
      width={props.width} height={props.imageHeight} infoStyle={props.infoStyle} cornerRadius={props.cornerRadius}
      showTags={props.showTags} tagDisplayMode="ALL" showAiBadge={props.showAiBadge}
      enableMultiCarousel={props.enableMultiCarousel} />
  );
}
