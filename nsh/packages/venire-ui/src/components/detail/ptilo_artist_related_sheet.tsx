// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_artist_related_sheet.dart

import { Each, Image, Pressable, ScrollView, Show, Text, View } from "nsh";
import { Badge, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";

export interface PtiloArtistTagFacet {
  readonly name: string;
  readonly translatedName?: string;
  readonly count: number;
}

export interface PtiloArtistTagFilterBarProps {
  readonly facets?: readonly PtiloArtistTagFacet[];
  readonly activeTag?: string | null;
  readonly onSelectTag?: (tag: string | null) => void;
}

export function PtiloArtistTagFilterBar(props: PtiloArtistTagFilterBarProps) {
  const theme = useVenireExpressiveTheme();
  const list = () => (props.facets ?? []).slice(0, 18);
  const activeLower = () => (props.activeTag ?? "").trim().toLowerCase();

  return (
    <Show when={() => list().length > 0}>
      <ScrollView direction="horizontal">
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Pressable
            accessibilityLabel="全部标签"
            accessibilityState={() => ({
              selected: activeLower().length === 0,
            })}
            onPress={() => props.onSelectTag?.(null)}
            style={() => ({
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 999,
              flexShrink: 0,
              backgroundColor:
                activeLower().length === 0
                  ? theme().scheme.primaryContainer
                  : theme().scheme.surfaceContainerHigh,
            })}
          >
            <Text
              numberOfLines={1}
              style={() => ({
                fontSize: 12,
                fontWeight: activeLower().length === 0 ? "800" : "600",
                color:
                  activeLower().length === 0
                    ? theme().scheme.onPrimaryContainer
                    : theme().scheme.onSurfaceVariant,
              })}
            >
              全部
            </Text>
          </Pressable>

          <Each of={list} key={(facet, idx) => `${facet.name}:${idx}`}>
            {(facet) => {
              const isSelected = () =>
                activeLower() === facet.name.toLowerCase();
              const label = () =>
                facet.translatedName && facet.translatedName.length > 0
                  ? `#${facet.translatedName} (${facet.count})`
                  : `#${facet.name} (${facet.count})`;
              return (
                <Pressable
                  accessibilityLabel={() => label()}
                  accessibilityState={() => ({ selected: isSelected() })}
                  onPress={() =>
                    props.onSelectTag?.(isSelected() ? null : facet.name)
                  }
                  style={() => ({
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 999,
                    flexShrink: 0,
                    backgroundColor: isSelected()
                      ? theme().scheme.primaryContainer
                      : theme().scheme.surfaceContainerHigh,
                  })}
                >
                  <Text
                    numberOfLines={1}
                    style={() => ({
                      fontSize: 12,
                      fontWeight: isSelected() ? "800" : "600",
                      color: isSelected()
                        ? theme().scheme.onPrimaryContainer
                        : theme().scheme.onSurfaceVariant,
                    })}
                  >
                    {label()}
                  </Text>
                </Pressable>
              );
            }}
          </Each>
        </View>
      </ScrollView>
    </Show>
  );
}

export interface RelatedArtistSummary {
  readonly artistId: string;
  readonly name: string;
  readonly account?: string;
  readonly avatarUrl?: string;
  readonly isFollowed?: boolean;
  readonly sharedTags?: readonly string[];
  readonly sampleUrls?: readonly string[];
}

export interface RelatedArtistCardProps {
  readonly user: RelatedArtistSummary;
  readonly onOpenArtist?: (artistId: string, name: string) => void;
  readonly onToggleFollow?: (artistId: string, name: string) => void;
}

export function RelatedArtistCard(props: RelatedArtistCardProps) {
  const theme = useVenireExpressiveTheme();
  const subtitle = () => {
    if (props.user.account && props.user.account.length > 0) {
      return `@${props.user.account}`;
    }
    if (props.user.sharedTags && props.user.sharedTags.length > 0) {
      return props.user.sharedTags
        .slice(0, 4)
        .map((t) => `#${t}`)
        .join(" · ");
    }
    return "";
  };
  const previews = () => (props.user.sampleUrls ?? []).slice(0, 3);

  return (
    <Card variant="outlined">
      <View style={{ padding: 12, gap: 10 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <Pressable
            accessibilityLabel={`打开画师 ${props.user.name}`}
            onPress={() =>
              props.onOpenArtist?.(props.user.artistId, props.user.name)
            }
            style={{
              flex: 1,
              minWidth: 0,
              flexShrink: 1,
              flexDirection: "row",
              alignItems: "center",
              gap: 10,
            }}
          >
            <Show
              when={() => Boolean(props.user.avatarUrl)}
              fallback={
                <View
                  style={() => ({
                    width: 34,
                    height: 34,
                    borderRadius: 999,
                    flexShrink: 0,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: theme().scheme.secondaryContainer,
                  })}
                >
                  <Text
                    style={() => ({
                      fontSize: 13,
                      fontWeight: "800",
                      color: theme().scheme.onSecondaryContainer,
                    })}
                  >
                    {(props.user.name || "?").slice(0, 1).toUpperCase()}
                  </Text>
                </View>
              }
            >
              <Image
                source={{ uri: props.user.avatarUrl ?? "" }}
                style={{ width: 34, height: 34, borderRadius: 999, flexShrink: 0 }}
              />
            </Show>
            <View style={{ flex: 1, minWidth: 0, flexShrink: 1, gap: 2 }}>
              <Text
                numberOfLines={1}
                style={() => ({
                  fontSize: 14,
                  fontWeight: "700",
                  flexShrink: 1,
                  color: theme().scheme.onSurface,
                })}
              >
                {props.user.name}
              </Text>
              <Show when={() => subtitle().length > 0}>
                <Text
                  numberOfLines={1}
                  style={() => ({
                    fontSize: 11,
                    flexShrink: 1,
                    color: theme().scheme.onSurfaceVariant,
                  })}
                >
                  {subtitle()}
                </Text>
              </Show>
            </View>
          </Pressable>

          <Pressable
            accessibilityLabel={
              props.user.isFollowed
                ? `已关注 ${props.user.name}`
                : `关注 ${props.user.name}`
            }
            accessibilityState={() => ({
              selected: Boolean(props.user.isFollowed),
            })}
            onPress={() =>
              props.onToggleFollow?.(props.user.artistId, props.user.name)
            }
            style={() => ({
              flexDirection: "row",
              alignItems: "center",
              gap: 4,
              flexShrink: 0,
              paddingHorizontal: 10,
              paddingVertical: 5,
              borderRadius: 999,
              backgroundColor: props.user.isFollowed
                ? theme().scheme.primaryContainer
                : theme().scheme.secondaryContainer,
            })}
          >
            <DetailGlyph
              name={props.user.isFollowed ? "check" : "heart"}
              size={13}
              color={() =>
                props.user.isFollowed
                  ? theme().scheme.onPrimaryContainer
                  : theme().scheme.onSecondaryContainer
              }
            />
            <Text
              numberOfLines={1}
              style={() => ({
                fontSize: 12,
                fontWeight: "700",
                color: props.user.isFollowed
                  ? theme().scheme.onPrimaryContainer
                  : theme().scheme.onSecondaryContainer,
              })}
            >
              {props.user.isFollowed ? "已关注" : "关注"}
            </Text>
          </Pressable>
        </View>

        <Show
          when={() => previews().length > 0}
          fallback={
            <Pressable
              accessibilityLabel={`浏览画师 ${props.user.name} 的作品`}
              onPress={() =>
                props.onOpenArtist?.(props.user.artistId, props.user.name)
              }
              style={() => ({
                height: 92,
                borderRadius: 12,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: theme().scheme.surfaceContainerHigh,
              })}
            >
              <Text
                style={() => ({
                  fontSize: 12,
                  color: theme().scheme.onSurfaceVariant,
                })}
              >
                点击进入画师主页浏览作品
              </Text>
            </Pressable>
          }
        >
          <View style={{ flexDirection: "row", gap: 6 }}>
            <Each of={previews} key={(url, idx) => `${url}:${idx}`}>
              {(url) => (
                <Pressable
                  accessibilityLabel={`预览 ${props.user.name} 的作品并进入主页`}
                  onPress={() =>
                    props.onOpenArtist?.(props.user.artistId, props.user.name)
                  }
                  style={{ flex: 1, minWidth: 0, borderRadius: 10, overflow: "hidden" }}
                >
                  <Image
                    source={{ uri: url }}
                    style={{ width: "100%", height: 96 }}
                  />
                </Pressable>
              )}
            </Each>
          </View>
        </Show>
      </View>
    </Card>
  );
}

export interface PtiloRelatedArtistsSheetProps {
  readonly artistName?: string;
  readonly items?: readonly RelatedArtistSummary[];
  readonly loading?: boolean;
  readonly onRefresh?: () => void;
  readonly onOpenArtist?: (artistId: string, name: string) => void;
  readonly onToggleFollow?: (artistId: string, name: string) => void;
}

export function PtiloRelatedArtistsSheet(props: PtiloRelatedArtistsSheetProps) {
  const theme = useVenireExpressiveTheme();
  const list = () => props.items ?? [];

  return (
    <View style={{ padding: 16, gap: 12, maxHeight: 640 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <View
          style={() => ({
            width: 34,
            height: 34,
            borderRadius: 12,
            flexShrink: 0,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: theme().scheme.secondaryContainer,
          })}
        >
          <DetailGlyph
            name="sparkle"
            size={17}
            color={() => theme().scheme.onSecondaryContainer}
          />
        </View>
        <View style={{ flex: 1, minWidth: 0, flexShrink: 1, gap: 2 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, minWidth: 0 }}>
            <Text
              numberOfLines={1}
              style={() => ({
                fontSize: 16,
                fontWeight: "800",
                flexShrink: 1,
                color: theme().scheme.onSurface,
              })}
            >
              相关画师
            </Text>
            <Show when={() => list().length > 0}>
              <Badge count={String(list().length)} />
            </Show>
          </View>
          <Show when={() => Boolean(props.artistName)}>
            <Text
              numberOfLines={1}
              style={() => ({
                fontSize: 12,
                flexShrink: 1,
                color: theme().scheme.onSurfaceVariant,
              })}
            >
              {props.artistName ?? ""}
            </Text>
          </Show>
        </View>
        <Pressable
          accessibilityLabel="刷新相关画师"
          accessibilityState={() => ({ disabled: Boolean(props.loading) })}
          disabled={() => Boolean(props.loading)}
          onPress={() => props.onRefresh?.()}
          style={() => ({
            width: 36,
            height: 36,
            borderRadius: 999,
            flexShrink: 0,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: theme().scheme.surfaceContainerHigh,
            opacity: props.loading ? 0.5 : 1,
          })}
        >
          <DetailGlyph
            name="refresh"
            size={18}
            color={() => theme().scheme.onSurfaceVariant}
          />
        </Pressable>
      </View>

      <Show
        when={() => !props.loading || list().length > 0}
        fallback={
          <View style={{ paddingVertical: 32, alignItems: "center", gap: 8 }}>
            <Text
              style={() => ({
                fontSize: 13,
                color: theme().scheme.onSurfaceVariant,
              })}
            >
              正在加载相关画师…
            </Text>
          </View>
        }
      >
        <Show
          when={() => list().length > 0}
          fallback={
            <View style={{ paddingVertical: 28, alignItems: "center" }}>
              <Text
                style={() => ({
                  fontSize: 13,
                  color: theme().scheme.onSurfaceVariant,
                })}
              >
                暂无相关画师推荐
              </Text>
            </View>
          }
        >
          <ScrollView direction="vertical">
            <View style={{ gap: 10 }}>
              <Each of={list} key={(u, idx) => `${u.artistId}:${idx}`}>
                {(user) => (
                  <RelatedArtistCard
                    user={user}
                    onOpenArtist={props.onOpenArtist}
                    onToggleFollow={props.onToggleFollow}
                  />
                )}
              </Each>
            </View>
          </ScrollView>
        </Show>
      </Show>
    </View>
  );
}

export function Tree_PtiloArtistTagFilterBar_build(
  props: PtiloArtistTagFilterBarProps,
) {
  return <PtiloArtistTagFilterBar {...props} />;
}

export function Tree_showPtiloRelatedArtistsSheet(
  props: PtiloRelatedArtistsSheetProps,
) {
  return <PtiloRelatedArtistsSheet {...props} />;
}

export function Tree__buildRelatedArtistCard(props: RelatedArtistCardProps) {
  return <RelatedArtistCard {...props} />;
}
