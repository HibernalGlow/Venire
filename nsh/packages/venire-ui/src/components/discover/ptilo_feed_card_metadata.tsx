/**
 * Real NSH TSX port of `ptilo_feed_card_metadata.dart`.
 * Renders artwork card title, author row, bookmark count, quick download, tag pills, and corner badges.
 */

import { Text, View } from "nsh";
import { Button, Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface CardMetadataArtwork {
  readonly id: string;
  readonly title: string;
  readonly artistName: string;
  readonly bookmarkCount: number;
  readonly pageCount?: number;
  readonly seriesId?: string | null;
  readonly isAi?: boolean;
  readonly isR18?: boolean;
  readonly isAnimatedGif?: boolean;
  readonly isFollowed?: boolean;
  readonly tags?: readonly string[];
}

export interface CardMetadataDisplayOptions {
  readonly showTitle?: boolean;
  readonly showAuthor?: boolean;
  readonly showBookmarks?: boolean;
  readonly showQuickDownload?: boolean;
  readonly showTags?: boolean;
  readonly showBadges?: boolean;
  readonly showRankBadge?: boolean;
  readonly showPageBadge?: boolean;
  readonly showAiBadge?: boolean;
  readonly showR18Badge?: boolean;
  readonly maxVisibleTags?: number;
}

export interface CardBadgeItemProps {
  readonly artwork: CardMetadataArtwork;
  readonly options?: CardMetadataDisplayOptions;
  readonly rankBadge?: number;
  readonly metaBadge?: string;
  readonly compact?: boolean;
  readonly activeCarouselPage?: number;
}

export function Tree__PtiloArtworkCardMetadata__buildCardTitle(props: {
  readonly title: string;
  readonly onDarkOverlay?: boolean;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <Text
      style={{
        fontSize: 12.5,
        fontWeight: "700",
        lineHeight: 16,
        color: props.onDarkOverlay
          ? theme().colors.inverseOnSurface
          : theme().colors.onSurface,
        textOverflow: "ellipsis",
      }}
    >
      {props.title}
    </Text>
  );
}

export function Tree__PtiloArtworkCardMetadata__buildCardAuthor(props: {
  readonly authorName: string;
  readonly isFollowed?: boolean;
  readonly onDarkOverlay?: boolean;
  readonly onOpenArtist?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <View
      role="button"
      accessibilityLabel={`查看画师 ${props.authorName}`}
      onPress={() => props.onOpenArtist?.()}
      style={{ flexDirection: "row", alignItems: "center", columnGap: 4, minWidth: 0 }}
    >
      <Text
        style={{
          fontSize: 11,
          fontWeight: "600",
          color: props.onDarkOverlay
            ? theme().colors.inverseOnSurface
            : theme().colors.onSurfaceVariant,
          textOverflow: "ellipsis",
        }}
      >
        {props.authorName}
      </Text>
      {props.isFollowed ? (
        <Text
          style={{
            fontSize: 10,
            fontWeight: "700",
            color: theme().colors.primary,
          }}
        >
          ✓
        </Text>
      ) : null}
    </View>
  );
}

export function Tree__PtiloArtworkCardMetadata__buildCardBookmarkCount(props: {
  readonly count: number;
  readonly formattedCount?: string;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", columnGap: 2 }}>
      <Text style={{ fontSize: 10, fontWeight: "700", color: theme().colors.error }}>
        ♥
      </Text>
      <Text
        style={{
          fontSize: 10,
          fontWeight: "600",
          color: theme().colors.error,
          textOverflow: "ellipsis",
        }}
      >
        {props.formattedCount ?? String(props.count)}
      </Text>
    </View>
  );
}

export function Tree__PtiloArtworkCardMetadata__buildCardQuickDownload(props: {
  readonly onQuickDownload?: () => void;
}) {
  return (
    <Button
      variant="text"
      size="extraSmall"
      label="下载"
      accessibilityLabel="快速下载作品"
      onPress={() => props.onQuickDownload?.()}
    />
  );
}

export function Tree__PtiloArtworkCardMetadata__buildCardTags(props: {
  readonly tags: readonly string[];
  readonly favoriteTags?: readonly string[];
  readonly blockedTags?: readonly string[];
  readonly maxVisible?: number;
  readonly onSelectTag?: (tag: string) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const limit = props.maxVisible ?? 3;
  const visible = props.tags.slice(0, limit);
  const extra = Math.max(0, props.tags.length - visible.length);

  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4 }}>
      {visible.map((tag) => {
        const isFav = props.favoriteTags?.includes(tag) ?? false;
        const isBlocked = props.blockedTags?.includes(tag) ?? false;
        return (
          <Chip
            key={tag}
            variant="assist"
            selected={isFav}
            label={`#${tag}`}
            accessibilityLabel={isBlocked ? `屏蔽标签 ${tag}` : `标签 ${tag}`}
            onPress={() => props.onSelectTag?.(tag)}
          />
        );
      })}
      {extra > 0 ? (
        <View
          style={{
            paddingHorizontal: 5,
            paddingVertical: 1.5,
            borderRadius: 999,
            backgroundColor: theme().colors.surfaceContainerHigh,
          }}
        >
          <Text style={{ fontSize: 9.5, color: theme().colors.onSurfaceVariant }}>
            +{extra}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

export function Tree__PtiloArtworkCardMetadata__buildCardBadges(
  props: CardBadgeItemProps,
) {
  const theme = useVenireExpressiveTheme();
  const opts = props.options ?? {};
  const art = props.artwork;
  const pageCount = art.pageCount ?? 1;

  const badge = (label: string, bg: string, fg: string) => (
    <View
      key={label}
      style={{
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 8,
        backgroundColor: bg,
      }}
    >
      <Text style={{ fontSize: 10, fontWeight: "700", color: fg }}>{label}</Text>
    </View>
  );

  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: props.compact ? 3 : 4 }}>
      {props.rankBadge !== undefined && (opts.showRankBadge ?? true)
        ? badge(`#${props.rankBadge}`, theme().colors.primary, theme().colors.onPrimary)
        : null}
      {art.isAnimatedGif
        ? badge("GIF", theme().colors.inverseSurface, theme().colors.inverseOnSurface)
        : null}
      {pageCount > 1 && (opts.showPageBadge ?? true)
        ? badge(
            props.activeCarouselPage !== undefined
              ? `${props.activeCarouselPage + 1}/${pageCount}P`
              : `${pageCount}P`,
            theme().colors.inverseSurface,
            theme().colors.inverseOnSurface,
          )
        : null}
      {art.seriesId
        ? badge("系列", theme().colors.secondaryContainer, theme().colors.onSecondaryContainer)
        : null}
      {art.isAi && (opts.showAiBadge ?? true)
        ? badge("AI", theme().colors.tertiaryContainer, theme().colors.onTertiaryContainer)
        : null}
      {art.isR18 && (opts.showR18Badge ?? true)
        ? badge("R-18", theme().colors.error, theme().colors.onError)
        : null}
      {props.metaBadge
        ? badge(props.metaBadge, theme().colors.secondaryContainer, theme().colors.onSecondaryContainer)
        : null}
    </View>
  );
}

export interface PtiloArtworkCardMetadataProps {
  readonly artwork: CardMetadataArtwork;
  readonly options?: CardMetadataDisplayOptions;
  readonly onDarkOverlay?: boolean;
  readonly compact?: boolean;
  readonly bookmarked?: boolean;
  readonly favoriteTags?: readonly string[];
  readonly blockedTags?: readonly string[];
  readonly onToggleBookmark?: () => void;
  readonly onOpenArtist?: () => void;
  readonly onQuickDownload?: () => void;
  readonly onSelectTag?: (tag: string) => void;
}

export function Tree__PtiloArtworkCardMetadata__buildMetaContent(
  props: PtiloArtworkCardMetadataProps,
) {
  const opts = props.options ?? {};
  const art = props.artwork;
  const showTitle = opts.showTitle ?? true;
  const showAuthor = opts.showAuthor ?? true;
  const showBookmarks = opts.showBookmarks ?? true;
  const showQuickDl = (opts.showQuickDownload ?? false) && Boolean(props.onQuickDownload);
  const showTags = (opts.showTags ?? false) && (art.tags?.length ?? 0) > 0;

  return (
    <View style={{ flexDirection: "column", rowGap: props.compact ? 3 : 5, width: "100%" }}>
      {showTitle ? (
        <Tree__PtiloArtworkCardMetadata__buildCardTitle
          title={art.title}
          onDarkOverlay={props.onDarkOverlay}
        />
      ) : null}
      {showTags ? (
        <Tree__PtiloArtworkCardMetadata__buildCardTags
          tags={art.tags ?? []}
          favoriteTags={props.favoriteTags}
          blockedTags={props.blockedTags}
          maxVisible={props.compact ? 1 : (opts.maxVisibleTags ?? 3)}
          onSelectTag={props.onSelectTag}
        />
      ) : null}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 6,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 6, flex: 1, minWidth: 0 }}>
          {showAuthor ? (
            <Tree__PtiloArtworkCardMetadata__buildCardAuthor
              authorName={art.artistName}
              isFollowed={art.isFollowed}
              onDarkOverlay={props.onDarkOverlay}
              onOpenArtist={props.onOpenArtist}
            />
          ) : null}
          {showBookmarks ? (
            <Tree__PtiloArtworkCardMetadata__buildCardBookmarkCount count={art.bookmarkCount} />
          ) : null}
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 4 }}>
          {showQuickDl ? (
            <Tree__PtiloArtworkCardMetadata__buildCardQuickDownload
              onQuickDownload={props.onQuickDownload}
            />
          ) : null}
          <Button
            variant={props.bookmarked ? "filled" : "tonal"}
            size="extraSmall"
            label={props.bookmarked ? "已收藏" : "收藏"}
            accessibilityLabel={props.bookmarked ? "取消收藏" : "收藏作品"}
            onPress={() => props.onToggleBookmark?.()}
          />
        </View>
      </View>
    </View>
  );
}
