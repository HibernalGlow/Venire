/**
 * Real NSH TSX port of `ptilo_artwork_magnifier_lens.dart`.
 * Hover magnetic lens preview card displaying expanded artwork metadata and quick actions.
 */

import { Image, Text, View } from "nsh";
import { Button, Card, Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface MagnifierLensArtwork {
  readonly id: string;
  readonly title: string;
  readonly artistName: string;
  readonly thumbnailUrl?: string;
  readonly width: number;
  readonly height: number;
  readonly pageCount?: number;
  readonly mediaTypeLabel?: string;
  readonly seriesTitle?: string;
  readonly createDate?: string;
  readonly caption?: string;
  readonly bookmarkCount: number;
  readonly totalViews?: number;
  readonly tags?: readonly string[];
  readonly isAi?: boolean;
  readonly isR18?: boolean;
  readonly isAnimatedGif?: boolean;
}

export interface LensBadgeProps {
  readonly label: string;
  readonly backgroundColor: string;
  readonly foregroundColor: string;
}

export function Tree__LensBadge_build(props: LensBadgeProps) {
  return (
    <View
      style={{
        paddingHorizontal: 7,
        paddingVertical: 2.5,
        borderRadius: 8,
        backgroundColor: props.backgroundColor,
        flexDirection: "row",
        alignItems: "center",
      }}
    >
      <Text
        style={{
          fontSize: 10.5,
          fontWeight: "700",
          color: props.foregroundColor,
        }}
      >
        {props.label}
      </Text>
    </View>
  );
}

export interface LensMetricChipProps {
  readonly label: string;
  readonly testID?: string;
}

export function Tree__LensMetricChip_build(props: LensMetricChipProps) {
  const theme = useVenireExpressiveTheme();
  return (
    <View
      testID={props.testID}
      style={{
        paddingHorizontal: 6.5,
        paddingVertical: 2.5,
        borderRadius: 7,
        backgroundColor: theme().colors.surfaceContainerHighest,
        flexDirection: "row",
        alignItems: "center",
      }}
    >
      <Text
        style={{
          fontSize: 10.5,
          fontWeight: "600",
          color: theme().colors.onSurfaceVariant,
        }}
      >
        {props.label}
      </Text>
    </View>
  );
}

function formatShortCount(count: number): string {
  if (count < 1000) return String(count);
  const trim = (v: number) =>
    v >= 10 ? String(Math.round(v)) : v.toFixed(1).replace(/\.0$/, "");
  return count >= 1_000_000
    ? `${trim(count / 1_000_000)}M`
    : `${trim(count / 1000)}k`;
}

function formatDate(raw?: string): string {
  const trimmed = (raw ?? "").trim();
  if (trimmed.length >= 10 && trimmed[4] === "-" && trimmed[7] === "-") {
    return trimmed.slice(0, 10);
  }
  return trimmed;
}

function cleanCaption(raw?: string): string {
  return (raw ?? "")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export interface PtiloArtworkMagnifierLensCardProps {
  readonly artwork: MagnifierLensArtwork;
  readonly lensWidth?: number;
  readonly bookmarked: boolean;
  readonly isKept?: boolean;
  readonly rankBadge?: number;
  readonly metaBadge?: string;
  readonly favoriteTags?: readonly string[];
  readonly blockedTags?: readonly string[];
  readonly onOpenDetail: () => void;
  readonly onToggleBookmark: () => void;
  readonly onOpenArtist: () => void;
  readonly onToggleKeep?: () => void;
  readonly onQuickDownload?: () => void;
  readonly onSelectTag?: (tag: string) => void;
  readonly testID?: string;
}

export function Tree_PtiloArtworkMagnifierLensCard_build(
  props: PtiloArtworkMagnifierLensCardProps,
) {
  const theme = useVenireExpressiveTheme();
  const art = props.artwork;
  const lensWidth = props.lensWidth ?? 280;
  const rawRatio = art.width > 0 && art.height > 0 ? art.width / art.height : 0.85;
  const clampedRatio = Math.max(0.72, Math.min(1.55, rawRatio));
  const imageHeight = Math.max(176, Math.min(320, Math.round(lensWidth / clampedRatio)));
  const totalPages = art.pageCount ?? 1;
  const tags = (art.tags ?? []).slice(0, 7);
  const extraTagCount = Math.max(0, (art.tags ?? []).length - tags.length);
  const dateText = formatDate(art.createDate);
  const captionText = cleanCaption(art.caption);

  return (
    <Card
      variant="elevated"
      testID={props.testID ?? `ptilo_magnifier_lens_${art.id}`}
      style={{
        width: lensWidth,
        borderRadius: 18,
        borderCurve: "continuous",
        overflow: "hidden",
        backgroundColor: theme().colors.surfaceContainer,
        padding: 0,
      }}
    >
      <View
        role="button"
        accessibilityLabel={`打开作品详情 ${art.title}`}
        onPress={props.onOpenDetail}
        style={{
          width: "100%",
          height: imageHeight,
          backgroundColor: theme().colors.surfaceContainerHighest,
          overflow: "hidden",
        }}
      >
        {art.thumbnailUrl ? (
          <Image
            source={art.thumbnailUrl}
            accessibilityLabel={art.title}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        ) : null}
        <View
          style={{
            position: "absolute",
            top: 8,
            left: 8,
            right: 8,
            flexDirection: "row",
            flexWrap: "wrap",
            gap: 4,
          }}
        >
          {props.rankBadge !== undefined ? (
            <Tree__LensBadge_build
              label={`#${props.rankBadge}`}
              backgroundColor={theme().colors.primary}
              foregroundColor={theme().colors.onPrimary}
            />
          ) : null}
          {totalPages > 1 ? (
            <Tree__LensBadge_build
              label={`${totalPages}P`}
              backgroundColor={theme().colors.inverseSurface}
              foregroundColor={theme().colors.inverseOnSurface}
            />
          ) : null}
          {art.isAnimatedGif ? (
            <Tree__LensBadge_build
              label="GIF"
              backgroundColor={theme().colors.inverseSurface}
              foregroundColor={theme().colors.inverseOnSurface}
            />
          ) : art.mediaTypeLabel ? (
            <Tree__LensBadge_build
              label={art.mediaTypeLabel}
              backgroundColor={theme().colors.secondaryContainer}
              foregroundColor={theme().colors.onSecondaryContainer}
            />
          ) : null}
          {art.isAi ? (
            <Tree__LensBadge_build
              label="AI"
              backgroundColor={theme().colors.tertiaryContainer}
              foregroundColor={theme().colors.onTertiaryContainer}
            />
          ) : null}
          {art.isR18 ? (
            <Tree__LensBadge_build
              label="R-18"
              backgroundColor={theme().colors.error}
              foregroundColor={theme().colors.onError}
            />
          ) : null}
          {props.metaBadge ? (
            <Tree__LensBadge_build
              label={props.metaBadge}
              backgroundColor={theme().colors.secondaryContainer}
              foregroundColor={theme().colors.onSecondaryContainer}
            />
          ) : null}
        </View>
      </View>

      <View style={{ padding: 12, rowGap: 8 }}>
        <View style={{ rowGap: 2 }}>
          <Text
            style={{
              fontSize: 13.5,
              fontWeight: "800",
              color: theme().colors.onSurface,
              textOverflow: "ellipsis",
            }}
          >
            {art.title}
          </Text>
          {art.seriesTitle ? (
            <Text
              style={{
                fontSize: 11,
                fontWeight: "600",
                color: theme().colors.primary,
                textOverflow: "ellipsis",
              }}
            >
              {art.seriesTitle}
            </Text>
          ) : null}
        </View>

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            columnGap: 6,
          }}
        >
          <View
            role="button"
            accessibilityLabel={`查看画师 ${art.artistName}`}
            onPress={props.onOpenArtist}
            style={{ flex: 1, minWidth: 0 }}
          >
            <Text
              style={{
                fontSize: 12,
                fontWeight: "600",
                color: theme().colors.onSurfaceVariant,
                textOverflow: "ellipsis",
              }}
            >
              {art.artistName}
            </Text>
          </View>
          <View style={{ flexDirection: "row", columnGap: 4 }}>
            {props.onToggleKeep ? (
              <Button
                variant={props.isKept ? "filled" : "text"}
                size="extraSmall"
                label={props.isKept ? "已留存" : "留存"}
                accessibilityLabel={props.isKept ? "取消本地留存" : "本地留存"}
                onPress={props.onToggleKeep}
              />
            ) : null}
            {props.onQuickDownload ? (
              <Button
                variant="text"
                size="extraSmall"
                label="下载"
                accessibilityLabel="快速下载作品"
                onPress={props.onQuickDownload}
              />
            ) : null}
            <Button
              variant={props.bookmarked ? "filled" : "tonal"}
              size="extraSmall"
              label={props.bookmarked ? "已收藏" : "收藏"}
              accessibilityLabel={props.bookmarked ? "取消收藏" : "收藏作品"}
              onPress={props.onToggleBookmark}
            />
          </View>
        </View>

        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          <Tree__LensMetricChip_build label={`♥ ${formatShortCount(art.bookmarkCount)}`} />
          {art.totalViews && art.totalViews > 0 ? (
            <Tree__LensMetricChip_build label={`浏览 ${formatShortCount(art.totalViews)}`} />
          ) : null}
          {art.width > 0 && art.height > 0 ? (
            <Tree__LensMetricChip_build label={`${art.width}×${art.height}`} />
          ) : null}
          {dateText ? <Tree__LensMetricChip_build label={dateText} /> : null}
        </View>

        {tags.length > 0 ? (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4 }}>
            {tags.map((tag) => {
              const isFav = props.favoriteTags?.includes(tag) ?? false;
              const isBlocked = props.blockedTags?.includes(tag) ?? false;
              return (
                <Chip
                  key={tag}
                  variant="assist"
                  selected={isFav}
                  label={`#${tag}`}
                  accessibilityLabel={
                    isBlocked ? `已屏蔽标签 ${tag}` : `搜索标签 ${tag}`
                  }
                  onPress={() => props.onSelectTag?.(tag)}
                />
              );
            })}
            {extraTagCount > 0 ? (
              <Tree__LensMetricChip_build label={`+${extraTagCount}`} />
            ) : null}
          </View>
        ) : null}

        {captionText ? (
          <Text
            style={{
              fontSize: 11.5,
              lineHeight: 16,
              color: theme().colors.onSurfaceVariant,
              textOverflow: "ellipsis",
            }}
          >
            {captionText}
          </Text>
        ) : null}
      </View>
    </Card>
  );
}
