// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_artist_workspace_grid.dart

import { Each, Image, Pressable, Show, Text, View } from "nsh";
import { Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";

export interface ArtistGridWorkItem {
  readonly id: string;
  readonly title: string;
  readonly thumbnailUrl?: string;
  readonly artistName?: string;
  readonly bookmarked?: boolean;
  readonly kept?: boolean;
  readonly pageCount?: number;
}

export interface ArtistGridSectionItem {
  readonly id?: string;
  readonly title: string;
  readonly subtitle?: string;
  readonly url?: string;
}

export interface ArtistWorkCardProps {
  readonly artwork: ArtistGridWorkItem;
  readonly selected?: boolean;
  readonly selecting?: boolean;
  readonly onOpenDetail?: (artwork: ArtistGridWorkItem) => void;
  readonly onToggleSelect?: (artworkId: string) => void;
  readonly onToggleBookmark?: (artwork: ArtistGridWorkItem) => void;
  readonly onQuickDownload?: (artwork: ArtistGridWorkItem) => void;
}

export function ArtistWorkCard(props: ArtistWorkCardProps) {
  const theme = useVenireExpressiveTheme();
  const handlePress = () => {
    if (props.selecting) {
      props.onToggleSelect?.(props.artwork.id);
    } else {
      props.onOpenDetail?.(props.artwork);
    }
  };

  return (
    <Pressable
      accessibilityLabel={
        props.selecting
          ? `${props.selected ? "取消选择" : "选择"}作品 ${props.artwork.title}`
          : `打开作品 ${props.artwork.title}`
      }
      accessibilityState={() => ({
        selected: props.selecting ? Boolean(props.selected) : false,
      })}
      onPress={handlePress}
      style={() => ({
        borderRadius: 14,
        overflow: "hidden",
        borderWidth: props.selected ? 2 : 1,
        borderColor: props.selected
          ? theme().scheme.primary
          : theme().scheme.outlineVariant,
        backgroundColor: theme().scheme.surfaceContainer,
      })}
    >
      <Show
        when={() => Boolean(props.artwork.thumbnailUrl)}
        fallback={
          <View
            style={() => ({
              height: 140,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: theme().scheme.surfaceContainerHigh,
            })}
          >
            <DetailGlyph
              name="layers"
              size={22}
              color={() => theme().scheme.onSurfaceVariant}
            />
          </View>
        }
      >
        <Image
          source={{ uri: props.artwork.thumbnailUrl ?? "" }}
          style={{ width: "100%", height: 140 }}
        />
      </Show>

      <View style={{ padding: 8, gap: 4, minWidth: 0 }}>
        <Text
          numberOfLines={1}
          style={() => ({
            fontSize: 12,
            fontWeight: "700",
            flexShrink: 1,
            color: theme().scheme.onSurface,
          })}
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
          <Show when={() => Boolean(props.artwork.pageCount && props.artwork.pageCount > 1)}>
            <Text
              numberOfLines={1}
              style={() => ({
                fontSize: 11,
                flexShrink: 0,
                color: theme().scheme.onSurfaceVariant,
              })}
            >
              {`${props.artwork.pageCount ?? 0}P`}
            </Text>
          </Show>
          <Show when={() => !props.selecting}>
            <View style={{ flexDirection: "row", gap: 4, flexShrink: 0 }}>
              <Pressable
                accessibilityLabel={
                  props.artwork.bookmarked
                    ? `取消收藏 ${props.artwork.title}`
                    : `收藏 ${props.artwork.title}`
                }
                accessibilityState={() => ({
                  selected: Boolean(props.artwork.bookmarked),
                })}
                onPress={() => props.onToggleBookmark?.(props.artwork)}
                style={{ padding: 2, borderRadius: 999 }}
              >
                <DetailGlyph
                  name={props.artwork.bookmarked ? "heartFilled" : "heart"}
                  size={14}
                  color={() =>
                    props.artwork.bookmarked
                      ? theme().scheme.primary
                      : theme().scheme.onSurfaceVariant
                  }
                />
              </Pressable>
              <Pressable
                accessibilityLabel={`快速下载 ${props.artwork.title}`}
                onPress={() => props.onQuickDownload?.(props.artwork)}
                style={{ padding: 2, borderRadius: 999 }}
              >
                <DetailGlyph
                  name="download"
                  size={14}
                  color={() => theme().scheme.onSurfaceVariant}
                />
              </Pressable>
            </View>
          </Show>
        </View>
      </View>
    </Pressable>
  );
}

export interface ArtistWorkGridProps {
  readonly works?: readonly ArtistGridWorkItem[];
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

  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
      <Each of={list} key={(art, idx) => `${art.id}:${idx}`}>
        {(artwork) => (
          <View style={{ width: "48%", minWidth: 136, flexGrow: 1, flexShrink: 1 }}>
            <ArtistWorkCard
              artwork={artwork}
              selecting={props.selecting}
              selected={isSelected(artwork.id)}
              onOpenDetail={props.onOpenDetail}
              onToggleSelect={props.onToggleSelect}
              onToggleBookmark={props.onToggleBookmark}
              onQuickDownload={props.onQuickDownload}
            />
          </View>
        )}
      </Each>
    </View>
  );
}

export interface ArtistSectionTileProps {
  readonly item: ArtistGridSectionItem;
  readonly onPress?: (item: ArtistGridSectionItem) => void;
}

export function ArtistSectionTile(props: ArtistSectionTileProps) {
  const theme = useVenireExpressiveTheme();

  return (
    <Card variant="outlined">
      <Pressable
        accessibilityLabel={props.item.title}
        onPress={() => props.onPress?.(props.item)}
        style={{ paddingHorizontal: 12, paddingVertical: 10, gap: 2, minWidth: 0 }}
      >
        <Text
          numberOfLines={3}
          style={() => ({
            fontSize: 13,
            fontWeight: "600",
            flexShrink: 1,
            color: theme().scheme.onSurface,
          })}
        >
          {props.item.title}
        </Text>
        <Show
          when={() =>
            Boolean(props.item.subtitle && props.item.subtitle !== props.item.title)
          }
        >
          <Text
            numberOfLines={1}
            style={() => ({
              fontSize: 11,
              flexShrink: 1,
              color: theme().scheme.onSurfaceVariant,
            })}
          >
            {props.item.subtitle ?? ""}
          </Text>
        </Show>
      </Pressable>
    </Card>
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

  return (
    <Show
      when={() => Boolean(props.selecting)}
      fallback={<View>{props.children as any}</View>}
    >
      <Pressable
        accessibilityLabel={props.selected ? "已选中项目，点击取消" : "未选中项目，点击选择"}
        accessibilityState={() => ({ selected: Boolean(props.selected) })}
        onPress={() => props.onToggle?.()}
        style={() => ({
          padding: 3,
          borderRadius: 16,
          borderWidth: props.selected ? 2 : 1,
          borderColor: props.selected
            ? theme().scheme.primary
            : theme().scheme.outlineVariant,
        })}
      >
        {props.children as any}
      </Pressable>
    </Show>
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
