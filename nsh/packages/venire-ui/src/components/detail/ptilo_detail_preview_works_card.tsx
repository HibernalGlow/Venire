// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_detail_preview_works_card.dart

import { Each, Pressable, Show, signal, Text, View } from "nsh";
import { Button, Card, Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";

export interface PreviewWorkItem {
  readonly id: string;
  readonly title: string;
  readonly pageCount?: number;
  readonly previewUrl?: string;
}

export interface RelatedArtistItem {
  readonly artistId: string;
  readonly name: string;
  readonly account?: string;
  readonly followed?: boolean;
  readonly sharedTags?: readonly string[];
}

export function MiniWorkTile(props: {
  readonly item?: PreviewWorkItem;
  readonly sizeDp?: number;
  readonly onTap?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const item = props.item;
  if (!item) return null;
  const size = props.sizeDp ?? 96;

  return (
    <Pressable
      onPress={() => props.onTap?.()}
      style={() => ({
        width: size,
        height: Math.round(size * 1.12),
        borderRadius: 14,
        padding: 8,
        justifyContent: "space-between",
        backgroundColor: theme().scheme.surfaceContainerHigh,
      })}
    >
      <View style={{ alignItems: "flex-end" }}>
        <Show when={() => (item.pageCount ?? 1) > 1}>
          <View
            style={() => ({
              paddingHorizontal: 6,
              paddingVertical: 2,
              borderRadius: 999,
              backgroundColor: theme().scheme.inverseSurface,
            })}
          >
            <Text style={() => ({ fontSize: 10, fontWeight: "700", color: theme().scheme.inverseOnSurface })}>
              {`${item.pageCount}P`}
            </Text>
          </View>
        </Show>
      </View>
      <Text style={() => ({ fontSize: 11, fontWeight: "600", color: theme().scheme.onSurface })}>
        {item.title}
      </Text>
    </Pressable>
  );
}

const SIZE_PRESETS = [
  { dp: 64, label: "小" },
  { dp: 96, label: "中" },
  { dp: 136, label: "大" },
  { dp: 176, label: "超大" },
] as const;

export function PtiloDetailPreviewWorksCard(props: {
  readonly title?: string;
  readonly items?: readonly PreviewWorkItem[];
  readonly trailingAction?: string;
  readonly showExpandControls?: boolean;
  readonly initialExpanded?: boolean;
  readonly onSelectArtwork?: (item: PreviewWorkItem) => void;
  readonly onOpenTrailing?: () => void;
  readonly onOpenFocusStage?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const expanded = signal(props.initialExpanded ?? true);
  const showSizes = signal(false);
  const tileSize = signal<number | null>(null);
  const items = props.items ?? [];

  return (
    <Card
      variant="filled"
      radius={20}
      containerColor={theme().scheme.surfaceContainerLow}
    >
      <View style={{ padding: 12, flexDirection: "column", gap: 10 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Text style={() => ({ fontSize: 13, fontWeight: "700", color: theme().scheme.onSurface })}>
              {props.title ?? "相关作品"}
            </Text>
            <Text style={() => ({ fontSize: 11, color: theme().scheme.onSurfaceVariant })}>
              {String(items.length)}
            </Text>
          </View>

          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Show when={() => Boolean(props.onOpenFocusStage) && items.length > 0}>
              <Chip variant="assist" label="放大" onPress={() => props.onOpenFocusStage?.()} />
            </Show>
            <Chip
              variant="filter"
              selected={showSizes() || tileSize() !== null}
              label={tileSize() == null ? "自动" : `${tileSize()}dp`}
              onPress={() => showSizes.set(!showSizes())}
            />
            <Show
              when={() => Boolean(props.showExpandControls)}
              fallback={
                <Pressable
                  onPress={() => props.onOpenTrailing?.()}
                  style={{ flexDirection: "row", alignItems: "center", gap: 2 }}
                >
                  <Text style={() => ({ fontSize: 11, fontWeight: "700", color: theme().scheme.primary })}>
                    {props.trailingAction ?? "主页"}
                  </Text>
                  <DetailGlyph name="chevronRight" size={14} color={() => theme().scheme.primary} />
                </Pressable>
              }
            >
              <Chip
                variant="assist"
                label={expanded() ? "收起" : "展开"}
                onPress={() => expanded.set(!expanded())}
              />
            </Show>
          </View>
        </View>

        <Show when={() => showSizes()}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            <Chip
              variant="filter"
              selected={tileSize() === null}
              label="自动"
              onPress={() => tileSize.set(null)}
            />
            <Each of={SIZE_PRESETS} key={(p) => String(p.dp)}>
              {(preset) => (
                <Chip
                  variant="filter"
                  selected={tileSize() === preset.dp}
                  label={`${preset.label} ${preset.dp}`}
                  onPress={() => tileSize.set(preset.dp)}
                />
              )}
            </Each>
          </View>
        </Show>

        <Show
          when={() => items.length > 0}
          fallback={
            <Text style={() => ({ fontSize: 12, color: theme().scheme.onSurfaceVariant })}>
              暂无更多作品
            </Text>
          }
        >
          <View style={{ flexDirection: "row", flexWrap: expanded() ? "wrap" : "nowrap", gap: 8 }}>
            <Each of={items.slice(0, 12)} key={(item, idx) => `${item.id}_${idx}`}>
              {(item) => (
                <MiniWorkTile
                  item={item}
                  sizeDp={tileSize() ?? 96}
                  onTap={() => props.onSelectArtwork?.(item)}
                />
              )}
            </Each>
          </View>
        </Show>
      </View>
    </Card>
  );
}

export function PtiloDetailRelatedArtistsCarouselCard(props: {
  readonly artists?: readonly RelatedArtistItem[];
  readonly onOpenArtist?: (artistId: string, name: string) => void;
  readonly onToggleFollow?: (artistId: string) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const artists = (props.artists ?? []).slice(0, 12);
  if (artists.length === 0) return null;

  return (
    <Card
      variant="filled"
      radius={20}
      containerColor={theme().scheme.surfaceContainerLow}
    >
      <View style={{ padding: 12, flexDirection: "column", gap: 10 }}>
        <Text style={() => ({ fontSize: 13, fontWeight: "700", color: theme().scheme.onSurface })}>
          {`推荐画师 · ${artists.length}`}
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          <Each of={artists} key={(a, idx) => `${a.artistId}_${idx}`}>
            {(artist) => {
              const subline = artist.account
                ? `@${artist.account}`
                : (artist.sharedTags ?? []).slice(0, 3).map((t) => `#${t}`).join(" · ");
              return (
                <Card
                  variant="filled"
                  radius={16}
                  containerColor={theme().scheme.surfaceContainerHigh}
                >
                  <View style={{ width: 210, padding: 10, gap: 6 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                      <Pressable
                        onPress={() => props.onOpenArtist?.(artist.artistId, artist.name)}
                        style={{ flex: 1, gap: 2 }}
                      >
                        <Text style={() => ({ fontSize: 13, fontWeight: "700", color: theme().scheme.onSurface })}>
                          {artist.name}
                        </Text>
                        <Show when={() => subline.length > 0}>
                          <Text style={() => ({ fontSize: 11, color: theme().scheme.onSurfaceVariant })}>
                            {subline}
                          </Text>
                        </Show>
                      </Pressable>
                      <Button
                        variant={artist.followed ? "tonal" : "filled"}
                        onPress={() => props.onToggleFollow?.(artist.artistId)}
                      >
                        {artist.followed ? "已关注" : "关注"}
                      </Button>
                    </View>
                  </View>
                </Card>
              );
            }}
          </Each>
        </View>
      </View>
    </Card>
  );
}

export function Tree__PtiloDetailPreviewWorksCardState_build(props: {
  readonly title?: string;
  readonly items?: readonly PreviewWorkItem[];
  readonly trailingAction?: string;
  readonly showExpandControls?: boolean;
  readonly initialExpanded?: boolean;
  readonly onSelectArtwork?: (item: PreviewWorkItem) => void;
  readonly onOpenTrailing?: () => void;
  readonly onOpenFocusStage?: () => void;
}) {
  return <PtiloDetailPreviewWorksCard {...props} />;
}

export function Tree__MiniWorkTile_build(props: {
  readonly item?: PreviewWorkItem;
  readonly sizeDp?: number;
  readonly onTap?: () => void;
}) {
  return <MiniWorkTile {...props} />;
}

export function Tree_PtiloDetailRelatedArtistsCarouselCard_build(props: {
  readonly artists?: readonly RelatedArtistItem[];
  readonly onOpenArtist?: (artistId: string, name: string) => void;
  readonly onToggleFollow?: (artistId: string) => void;
}) {
  return <PtiloDetailRelatedArtistsCarouselCard {...props} />;
}
