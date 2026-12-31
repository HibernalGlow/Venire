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
  onOpenReader?: (index?: number) => void;
  onToggleBookmark: () => void;
  onOpenArtist: () => void;
  onTagPress: (tag: string) => void;
}) {
  const store = BoardSettings();
  const artwork = { ...props.artwork, pagePreviewUrls: artworkPreviewCovers(props.artwork) };
  const actions = {
    testID: props.testID,
    onOpenDetail: props.onOpenDetail, onOpenReader: props.onOpenReader,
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
