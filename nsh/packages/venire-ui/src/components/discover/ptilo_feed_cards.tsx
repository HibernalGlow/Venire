/**
 * Real NSH TSX port of `ptilo_feed_cards.dart`.
 * Provides `PtiloOverlayArtworkCard`, corner badges, preview anchor slots, and `PtiloDiscoverSectionCard`.
 */

import { Image, Text, View, type Child } from "nsh";
import { Button, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  Tree__PtiloArtworkCardMetadata__buildCardBadges,
  Tree__PtiloArtworkCardMetadata__buildMetaContent,
  type CardMetadataArtwork,
  type CardMetadataDisplayOptions,
} from "./ptilo_feed_card_metadata";
import type { PtiloCardInfoStyle } from "./ptilo_masonry_grid";

export interface OverlayArtworkCardData extends CardMetadataArtwork {
  readonly thumbnailUrl?: string;
  readonly width?: number;
  readonly height?: number;
}

export interface CornerBadgeProps {
  readonly label: string;
  readonly backgroundColor: string;
  readonly foregroundColor: string;
  readonly testID?: string;
}

export function Tree__CornerBadge_build(props: CornerBadgeProps) {
  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.label}
      style={{
        paddingHorizontal: 7,
        paddingVertical: 2.5,
        borderRadius: 8,
        backgroundColor: props.backgroundColor,
        flexDirection: "row",
        alignItems: "center",
      }}
    >
      <Text style={{ fontSize: 10.5, fontWeight: "700", color: props.foregroundColor }}>
        {props.label}
      </Text>
    </View>
  );
}

export interface PreviewHiddenAnchorSlotProps {
  readonly label?: string;
  readonly showDownloadIcon?: boolean;
  readonly onDark?: boolean;
}

export function Tree__PreviewHiddenAnchorSlot_build(
  props: PreviewHiddenAnchorSlotProps,
) {
  const theme = useVenireExpressiveTheme();
  const label = props.label ?? (props.showDownloadIcon ? "下载已隐藏" : "已隐藏");
  return (
    <View
      accessibilityLabel={label}
      style={{
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 6,
        borderWidth: 1,
        borderColor: props.onDark
          ? theme().colors.inverseOnSurface
          : theme().colors.outlineVariant,
        backgroundColor: props.onDark
          ? theme().colors.inverseSurface
          : theme().colors.surfaceContainerHighest,
      }}
    >
      <Text
        style={{
          fontSize: 9.5,
          fontWeight: "600",
          color: props.onDark
            ? theme().colors.inverseOnSurface
            : theme().colors.onSurfaceVariant,
          textDecorationLine: "line-through",
        }}
      >
        {label}
      </Text>
    </View>
  );
}

export interface OverlayArtworkCardProps {
  readonly artwork: OverlayArtworkCardData;
  readonly infoStyle?: PtiloCardInfoStyle;
  readonly bookmarked: boolean;
  readonly isKept?: boolean;
  readonly rankBadge?: number;
  readonly metaBadge?: string;
  readonly aspectRatio?: number;
  readonly metadataOptions?: CardMetadataDisplayOptions;
  readonly favoriteTags?: readonly string[];
  readonly blockedTags?: readonly string[];
  readonly onOpenDetail: () => void;
  readonly onToggleBookmark: () => void;
  readonly onOpenArtist: () => void;
  readonly onQuickDownload?: () => void;
  readonly onSelectTag?: (tag: string) => void;
  readonly testID?: string;
}

export function Tree__PtiloOverlayArtworkCardState__buildCard_buildImageArea(
  props: OverlayArtworkCardProps,
) {
  const theme = useVenireExpressiveTheme();
  const art = props.artwork;
  const displayTitle = art.title?.trim() || "无标题作品";
  const infoStyle = props.infoStyle ?? "overlay";
  const ratio =
    props.aspectRatio ??
    (art.width && art.height && art.width > 0 && art.height > 0
      ? Math.max(0.65, Math.min(1.6, art.width / art.height))
      : 0.85);

  return (
    <View
      style={{
        width: "100%",
        aspectRatio: ratio,
        minHeight: 144,
        backgroundColor: theme().colors.surfaceContainerHighest,
        overflow: "hidden",
      }}
    >
      {art.thumbnailUrl ? (
        <Image
          source={art.thumbnailUrl}
          accessibilityLabel={displayTitle}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      ) : (
        <View
          accessibilityLabel={`${displayTitle} 暂无预览图`}
          style={{
            width: "100%",
            height: "100%",
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: 12,
          }}
        >
          <Text
            style={{
              fontSize: 12,
              fontWeight: "600",
              color: theme().colors.onSurfaceVariant,
            }}
          >
            暂无预览
          </Text>
        </View>
      )}

      <View style={{ position: "absolute", top: 8, left: 8, right: props.isKept ? 48 : 8 }}>
        <Tree__PtiloArtworkCardMetadata__buildCardBadges
          artwork={art}
          options={props.metadataOptions}
          rankBadge={props.rankBadge}
          metaBadge={props.metaBadge}
          compact={ratio > 1.05}
        />
      </View>

      {props.isKept ? (
        <View style={{ position: "absolute", top: 8, right: 8 }}>
          <Tree__CornerBadge_build
            label="留存"
            backgroundColor={theme().colors.secondaryContainer}
            foregroundColor={theme().colors.onSecondaryContainer}
          />
        </View>
      ) : null}

      {infoStyle === "overlay" ? (
        <View
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            paddingHorizontal: 10,
            paddingVertical: 8,
            // Preserve high-contrast scrim over arbitrary artwork imagery.
            backgroundColor: "rgba(0,0,0,0.52)",
          }}
        >
          <Tree__PtiloArtworkCardMetadata__buildMetaContent
            artwork={art}
            options={props.metadataOptions}
            onDarkOverlay={true}
            compact={ratio > 1.05}
            bookmarked={props.bookmarked}
            favoriteTags={props.favoriteTags}
            blockedTags={props.blockedTags}
            onToggleBookmark={props.onToggleBookmark}
            onOpenArtist={props.onOpenArtist}
            onQuickDownload={props.onQuickDownload}
            onSelectTag={props.onSelectTag}
          />
        </View>
      ) : infoStyle === "minimal" ? (
        <View style={{ position: "absolute", right: 8, bottom: 8 }}>
          <Button
            variant={props.bookmarked ? "filled" : "tonal"}
            size="extraSmall"
            label={props.bookmarked ? "已收藏" : "收藏"}
            accessibilityLabel={
              props.bookmarked
                ? `取消收藏 ${displayTitle}`
                : `收藏作品 ${displayTitle}`
            }
            onPress={props.onToggleBookmark}
          />
        </View>
      ) : null}
    </View>
  );
}

export function Tree__PtiloOverlayArtworkCardState__buildCard(
  props: OverlayArtworkCardProps,
) {
  const theme = useVenireExpressiveTheme();
  const displayTitle = props.artwork.title?.trim() || "无标题作品";
  const infoStyle = props.infoStyle ?? "overlay";

  return (
    <Card
      variant="filled"
      testID={props.testID ?? `ptilo-artwork-card-${props.artwork.id}`}
      accessibilityLabel={`打开作品 ${displayTitle}`}
      onPress={props.onOpenDetail}
      style={{
        borderRadius: 18,
        borderCurve: "continuous",
        overflow: "hidden",
        backgroundColor: theme().colors.surfaceContainerLow,
        padding: 0,
      }}
    >
      <Tree__PtiloOverlayArtworkCardState__buildCard_buildImageArea {...props} />
      {infoStyle === "below" ? (
        <View style={{ paddingHorizontal: 10, paddingVertical: 8 }}>
          <Tree__PtiloArtworkCardMetadata__buildMetaContent
            artwork={props.artwork}
            options={props.metadataOptions}
            onDarkOverlay={false}
            bookmarked={props.bookmarked}
            favoriteTags={props.favoriteTags}
            blockedTags={props.blockedTags}
            onToggleBookmark={props.onToggleBookmark}
            onOpenArtist={props.onOpenArtist}
            onQuickDownload={props.onQuickDownload}
            onSelectTag={props.onSelectTag}
          />
        </View>
      ) : null}
    </Card>
  );
}

export function Tree__PtiloOverlayArtworkCardState_build(
  props: OverlayArtworkCardProps,
) {
  return <Tree__PtiloOverlayArtworkCardState__buildCard {...props} />;
}

export interface PtiloDiscoverSectionCardProps {
  readonly title: string;
  readonly subtitle: string;
  readonly actionLabel?: string;
  readonly onActionTap?: () => void;
  readonly children?: Child;
  readonly testID?: string;
}

export function Tree_PtiloDiscoverSectionCard_build(
  props: PtiloDiscoverSectionCardProps,
) {
  const theme = useVenireExpressiveTheme();
  const hasSubtitle = props.subtitle.trim().length > 0;

  return (
    <Card
      variant="filled"
      testID={props.testID}
      style={{
        borderRadius: 24,
        borderCurve: "continuous",
        padding: 14,
        backgroundColor: theme().colors.surfaceContainer,
        rowGap: 12,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 10,
        }}
      >
        <View style={{ flex: 1, minWidth: 0, rowGap: 2 }}>
          <Text
            style={{
              fontSize: 14.5,
              fontWeight: "700",
              color: theme().colors.onSurface,
              textOverflow: "ellipsis",
            }}
          >
            {props.title}
          </Text>
          {hasSubtitle ? (
            <Text
              style={{
                fontSize: 11.5,
                color: theme().colors.onSurfaceVariant,
                textOverflow: "ellipsis",
              }}
            >
              {props.subtitle}
            </Text>
          ) : null}
        </View>
        {props.onActionTap ? (
          <Button
            variant="tonal"
            size="extraSmall"
            label={props.actionLabel ?? "更多"}
            accessibilityLabel={
              props.actionLabel
                ? `${props.actionLabel} ${props.title}`
                : `查看全部 ${props.title}`
            }
            onPress={props.onActionTap}
          />
        ) : null}
      </View>
      {props.children}
    </Card>
  );
}
