// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_artist_workspace_grid.dart

import { Image, Text, View } from "nsh";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";
import { detailHexAlpha } from "./detail_tokens";
import type { ArtistLayoutMode } from "./ptilo_artist_workspace_header";

export interface ArtistGridWorkItem {
  readonly id: string;
  readonly title: string;
  readonly thumbnailUrl?: string;
  readonly artistName?: string;
  readonly bookmarked?: boolean;
  readonly kept?: boolean;
  readonly pageCount?: number;
  readonly width?: number;
  readonly height?: number;
  readonly totalBookmarks?: number;
  readonly tags?: readonly string[];
}

export interface ArtistGridSectionItem {
  readonly id?: string;
  readonly title: string;
  readonly subtitle?: string;
  readonly url?: string;
}

export interface ArtistWorkCardProps {
  readonly artwork: ArtistGridWorkItem;
  readonly layoutMode?: ArtistLayoutMode;
  readonly selected?: boolean;
  readonly selecting?: boolean;
  readonly onOpenDetail?: (artwork: ArtistGridWorkItem) => void;
  readonly onToggleSelect?: (artworkId: string) => void;
  readonly onToggleBookmark?: (artwork: ArtistGridWorkItem) => void;
  readonly onQuickDownload?: (artwork: ArtistGridWorkItem) => void;
}

export function ArtistWorkCard(props: ArtistWorkCardProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const handlePress = () => {
    if (props.selecting) {
      props.onToggleSelect?.(props.artwork.id);
    } else {
      props.onOpenDetail?.(props.artwork);
    }
  };

  const mediaHeight = () => {
    const mode = props.layoutMode ?? "masonry";
    if (mode === "grid") return 180;
    if (mode === "stream") return 260;
    const w = props.artwork.width ?? 1200;
    const h = props.artwork.height ?? 1500;
    const ratio = Math.max(0.65, Math.min(1.65, h / Math.max(1, w)));
    return Math.round(180 * ratio);
  };

  return (
    <View
      accessibilityLabel={
        props.selecting
          ? `${props.selected ? "取消选择" : "选择"}作品 ${props.artwork.title}`
          : `打开作品 ${props.artwork.title}`
      }
      accessibilityState={{
        selected: props.selecting ? Boolean(props.selected) : false,
      }}
      onPress={handlePress}
      style={{
        borderRadius: 16,
        borderCurve: "continuous",
        overflow: "hidden",
        borderWidth: props.selected ? 2 : 1,
        borderColor: props.selected
          ? c().primary
          : detailHexAlpha(c().outlineVariant, 0.28),
        backgroundColor: c().surfaceContainer,
      }}
    >
      <View style={{ position: "relative", width: "100%", height: mediaHeight() }}>
        {props.artwork.thumbnailUrl ? (
          <Image
            src={props.artwork.thumbnailUrl}
            class="w-full h-full"
            style={{ objectFit: "cover" }}
          />
        ) : (
          <View
            style={{
              width: "100%",
              height: "100%",
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: c().surfaceContainerHigh,
            }}
          >
            <DetailGlyph
              name="layers"
              size={24}
              color={() => c().onSurfaceVariant}
            />
          </View>
        )}

        {props.artwork.pageCount && props.artwork.pageCount > 1 ? (
          <View
            style={{
              position: "absolute",
              top: 8,
              right: 8,
              paddingHorizontal: 7,
              paddingVertical: 2,
              borderRadius: 999,
              backgroundColor: detailHexAlpha(c().scrim, 0.62),
            }}
          >
            <Text
              style={{
                fontSize: 10,
                fontWeight: "700",
                color: c().onPrimary,
              }}
            >
              {`${props.artwork.pageCount}P`}
            </Text>
          </View>
        ) : null}

        {props.selecting ? (
          <View
            style={{
              position: "absolute",
              top: 8,
              left: 8,
              width: 24,
              height: 24,
              borderRadius: 999,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: props.selected
                ? c().primary
                : detailHexAlpha(c().surface, 0.8),
              borderWidth: 1.5,
              borderColor: props.selected ? c().primary : c().outline,
            }}
          >
            {props.selected ? (
              <DetailGlyph name="check" size={14} color={() => c().onPrimary} />
            ) : null}
          </View>
        ) : null}
      </View>

      <View
        style={{ paddingHorizontal: 10, paddingVertical: 8, gap: 4, minWidth: 0 }}
      >
        <Text
          style={{
            numberOfLines: 1,
            textOverflow: "ellipsis",
            fontSize: 12,
            fontWeight: "700",
            color: c().onSurface,
          }}
        >
          {props.artwork.title}
        </Text>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            minWidth: 0,
            gap: 6,
          }}
        >
          <Text
            style={{
              numberOfLines: 1,
              textOverflow: "ellipsis",
              fontSize: 11,
              color: c().onSurfaceVariant,
              flexShrink: 1,
            }}
          >
            {props.artwork.totalBookmarks
              ? `♥ ${props.artwork.totalBookmarks}`
              : (props.artwork.artistName ?? "")}
          </Text>
          {!props.selecting ? (
            <View style={{ flexDirection: "row", gap: 6, flexShrink: 0 }}>
              <View
                accessibilityLabel={
                  props.artwork.bookmarked
                    ? `取消收藏 ${props.artwork.title}`
                    : `收藏 ${props.artwork.title}`
                }
                accessibilityState={{
                  selected: Boolean(props.artwork.bookmarked),
                }}
                onPress={() => props.onToggleBookmark?.(props.artwork)}
                style={{ padding: 2, borderRadius: 999 }}
              >
                <DetailGlyph
                  name={props.artwork.bookmarked ? "heartFilled" : "heart"}
                  size={14}
                  color={() =>
                    props.artwork.bookmarked
                      ? c().primary
                      : c().onSurfaceVariant
                  }
                />
              </View>
              {props.onQuickDownload ? (
                <View
                  accessibilityLabel={`快速下载 ${props.artwork.title}`}
                  onPress={() => props.onQuickDownload?.(props.artwork)}
                  style={{ padding: 2, borderRadius: 999 }}
                >
                  <DetailGlyph
                    name="download"
                    size={14}
                    color={() => c().onSurfaceVariant}
                  />
                </View>
              ) : null}
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}

export interface ArtistWorkGridProps {
  readonly works?: readonly ArtistGridWorkItem[];
  readonly layoutMode?: ArtistLayoutMode;
  readonly columns?: number;
  readonly selectedIds?: readonly string[];
  readonly selecting?: boolean;
  readonly onOpenDetail?: (artwork: ArtistGridWorkItem) => void;
  readonly onToggleSelect?: (artworkId: string) => void;
  readonly onToggleBookmark?: (artwork: ArtistGridWorkItem) => void;
  readonly onQuickDownload?: (artwork: ArtistGridWorkItem) => void;
}

export function ArtistWorkGrid(props: ArtistWorkGridProps) {
  const list = () => props.works ?? [];
  const isSelected = (id: string) => (props.selectedIds ?? []).includes(id);
  const mode = () => props.layoutMode ?? "masonry";
  const colCount = () => {
    if (mode() === "stream") return 1;
    return Math.max(2, props.columns ?? 4);
  };

  const buckets = () => {
    const n = colCount();
    const cols: ArtistGridWorkItem[][] = Array.from({ length: n }, () => []);
    list().forEach((item, idx) => {
      cols[idx % n]!.push(item);
    });
    return cols;
  };

  return (
    <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 10 }}>
      {buckets().map((colItems) => (
        <View style={{ flex: 1, minWidth: 0, flexDirection: "column", gap: 10 }}>
          {colItems.map((artwork) => (
            <ArtistWorkCard
              artwork={artwork}
              layoutMode={mode()}
              selecting={props.selecting}
              selected={isSelected(artwork.id)}
              onOpenDetail={props.onOpenDetail}
              onToggleSelect={props.onToggleSelect}
              onToggleBookmark={props.onToggleBookmark}
              onQuickDownload={props.onQuickDownload}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

export interface ArtistSectionTileProps {
  readonly item: ArtistGridSectionItem;
  readonly onPress?: (item: ArtistGridSectionItem) => void;
}

export function ArtistSectionTile(props: ArtistSectionTileProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;

  return (
    <View
      accessibilityLabel={props.item.title}
      onPress={() => props.onPress?.(props.item)}
      style={{
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderRadius: 14,
        borderCurve: "continuous",
        backgroundColor: c().surfaceContainerLow,
        borderWidth: 1,
        borderColor: detailHexAlpha(c().outlineVariant, 0.3),
        gap: 2,
        minWidth: 0,
      }}
    >
      <Text
        style={{
          numberOfLines: 3,
          textOverflow: "ellipsis",
          fontSize: 13,
          fontWeight: "600",
          color: c().onSurface,
        }}
      >
        {props.item.title}
      </Text>
      {props.item.subtitle && props.item.subtitle !== props.item.title ? (
        <Text
          style={{
            numberOfLines: 1,
            textOverflow: "ellipsis",
            fontSize: 11,
            color: c().onSurfaceVariant,
          }}
        >
          {props.item.subtitle}
        </Text>
      ) : null}
    </View>
  );
}

export interface ArtistSelectableTileProps {
  readonly selected?: boolean;
  readonly selecting?: boolean;
  readonly onToggle?: () => void;
  readonly children?: unknown;
}

export function ArtistSelectableTile(props: ArtistSelectableTileProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;

  if (!props.selecting) {
    return <View>{props.children as any}</View>;
  }

  return (
    <View
      accessibilityLabel={
        props.selected ? "已选中项目，点击取消" : "未选中项目，点击选择"
      }
      accessibilityState={{ selected: Boolean(props.selected) }}
      onPress={() => props.onToggle?.()}
      style={{
        padding: 3,
        borderRadius: 16,
        borderCurve: "continuous",
        borderWidth: props.selected ? 2 : 1,
        borderColor: props.selected ? c().primary : c().outlineVariant,
      }}
    >
      {props.children as any}
    </View>
  );
}

export function Tree__PtiloArtistWorkspaceGridExt__workGrid_buildCard(
  props: ArtistWorkCardProps,
) {
  return <ArtistWorkCard {...props} />;
}

export function Tree__PtiloArtistWorkspaceGridExt__workGrid_buildFlatSliver(
  props: ArtistWorkGridProps,
) {
  return <ArtistWorkGrid {...props} />;
}

export function Tree__PtiloArtistWorkspaceGridExt__workGrid(
  props: ArtistWorkGridProps,
) {
  return <ArtistWorkGrid {...props} />;
}

export function Tree__PtiloArtistWorkspaceGridExt__sectionTile(
  props: ArtistSectionTileProps,
) {
  return <ArtistSectionTile {...props} />;
}

export function Tree__PtiloArtistWorkspaceGridExt__selectableTile(
  props: ArtistSelectableTileProps,
) {
  return <ArtistSelectableTile {...props} />;
}

export function Tree__PtiloArtistWorkspaceGridExt__novelTile(
  props: ArtistSectionTileProps,
) {
  return <ArtistSectionTile {...props} />;
}
