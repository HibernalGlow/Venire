// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_artist_related_sheet.dart

import { Image, Scroll, Text, View } from "nsh";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";
import { detailHexAlpha } from "./detail_tokens";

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
  const c = () => theme().colors;
  const list = () => (props.facets ?? []).slice(0, 18);
  const activeLower = () => (props.activeTag ?? "").trim().toLowerCase();

  if (list().length === 0) return null;
  return (
    <Scroll horizontal scrollbar={false}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          paddingHorizontal: 12,
          paddingVertical: 4,
        }}
      >
        <View
          accessibilityLabel="全部标签"
          accessibilityState={{ selected: activeLower().length === 0 }}
          onPress={() => props.onSelectTag?.(null)}
          style={{
            paddingHorizontal: 12,
            paddingVertical: 6,
            borderRadius: 999,
            flexShrink: 0,
            backgroundColor:
              activeLower().length === 0
                ? c().primaryContainer
                : c().surfaceContainerHigh,
          }}
        >
          <Text
            style={{
              fontSize: 12,
              fontWeight: activeLower().length === 0 ? "800" : "600",
              color:
                activeLower().length === 0
                  ? c().onPrimaryContainer
                  : c().onSurfaceVariant,
            }}
          >
            全部
          </Text>
        </View>

        {list().map((facet) => {
          const isSelected = activeLower() === facet.name.toLowerCase();
          const label =
            facet.translatedName && facet.translatedName.length > 0
              ? `#${facet.translatedName} (${facet.count})`
              : `#${facet.name} (${facet.count})`;
          return (
            <View
              accessibilityLabel={label}
              accessibilityState={{ selected: isSelected }}
              onPress={() =>
                props.onSelectTag?.(isSelected ? null : facet.name)
              }
              style={{
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 999,
                flexShrink: 0,
                backgroundColor: isSelected
                  ? c().primaryContainer
                  : c().surfaceContainerHigh,
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: isSelected ? "800" : "600",
                  color: isSelected
                    ? c().onPrimaryContainer
                    : c().onSurfaceVariant,
                }}
              >
                {label}
              </Text>
            </View>
          );
        })}
      </View>
    </Scroll>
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
  const c = () => theme().colors;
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
    <View
      style={{
        borderRadius: 16,
        borderCurve: "continuous",
        backgroundColor: c().surfaceContainerLow,
        borderWidth: 1,
        borderColor: detailHexAlpha(c().outlineVariant, 0.35),
        padding: 12,
        gap: 10,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <View
          accessibilityLabel={`打开画师 ${props.user.name}`}
          onPress={() =>
            props.onOpenArtist?.(props.user.artistId, props.user.name)
          }
          style={{
            flex: 1,
            minWidth: 0,
            flexDirection: "row",
            alignItems: "center",
            gap: 10,
          }}
        >
          {props.user.avatarUrl ? (
            <Image
              src={props.user.avatarUrl}
              style={{
                width: 34,
                height: 34,
                borderRadius: 999,
                flexShrink: 0,
                objectFit: "cover",
              }}
            />
          ) : (
            <View
              style={{
                width: 34,
                height: 34,
                borderRadius: 999,
                flexShrink: 0,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: c().secondaryContainer,
              }}
            >
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: "800",
                  color: c().onSecondaryContainer,
                }}
              >
                {(props.user.name || "?").slice(0, 1).toUpperCase()}
              </Text>
            </View>
          )}
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <Text
              style={{
                fontSize: 14,
                fontWeight: "700",
                numberOfLines: 1,
                textOverflow: "ellipsis",
                color: c().onSurface,
              }}
            >
              {props.user.name}
            </Text>
            {subtitle().length > 0 ? (
              <Text
                style={{
                  fontSize: 11,
                  numberOfLines: 1,
                  textOverflow: "ellipsis",
                  color: c().onSurfaceVariant,
                }}
              >
                {subtitle()}
              </Text>
            ) : null}
          </View>
        </View>

        <View
          accessibilityLabel={
            props.user.isFollowed
              ? `已关注 ${props.user.name}`
              : `关注 ${props.user.name}`
          }
          accessibilityState={{ selected: Boolean(props.user.isFollowed) }}
          onPress={() =>
            props.onToggleFollow?.(props.user.artistId, props.user.name)
          }
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 4,
            flexShrink: 0,
            paddingHorizontal: 10,
            paddingVertical: 5,
            borderRadius: 999,
            backgroundColor: props.user.isFollowed
              ? c().primaryContainer
              : c().secondaryContainer,
          }}
        >
          <DetailGlyph
            name={props.user.isFollowed ? "check" : "heart"}
            size={13}
            color={() =>
              props.user.isFollowed
                ? c().onPrimaryContainer
                : c().onSecondaryContainer
            }
          />
          <Text
            style={{
              fontSize: 12,
              fontWeight: "700",
              color: props.user.isFollowed
                ? c().onPrimaryContainer
                : c().onSecondaryContainer,
            }}
          >
            {props.user.isFollowed ? "已关注" : "关注"}
          </Text>
        </View>
      </View>

      {previews().length > 0 ? (
        <View style={{ flexDirection: "row", gap: 6 }}>
          {previews().map((url) => (
            <View
              accessibilityLabel={`预览 ${props.user.name} 的作品并进入主页`}
              onPress={() =>
                props.onOpenArtist?.(props.user.artistId, props.user.name)
              }
              style={{
                flex: 1,
                minWidth: 0,
                borderRadius: 10,
                borderCurve: "continuous",
                overflow: "hidden",
              }}
            >
              <Image
                src={url}
                style={{
                  width: "100%",
                  height: 96,
                  objectFit: "cover",
                }}
              />
            </View>
          ))}
        </View>
      ) : (
        <View
          accessibilityLabel={`浏览画师 ${props.user.name} 的作品`}
          onPress={() =>
            props.onOpenArtist?.(props.user.artistId, props.user.name)
          }
          style={{
            height: 76,
            borderRadius: 12,
            borderCurve: "continuous",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: c().surfaceContainerHigh,
          }}
        >
          <Text
            style={{
              fontSize: 12,
              color: c().onSurfaceVariant,
            }}
          >
            点击进入画师主页浏览作品
          </Text>
        </View>
      )}
    </View>
  );
}

export interface PtiloRelatedArtistsSheetProps {
  readonly artistName?: string;
  readonly items?: readonly RelatedArtistSummary[];
  readonly loading?: boolean;
  readonly onRefresh?: () => void;
  readonly onClose?: () => void;
  readonly onOpenArtist?: (artistId: string, name: string) => void;
  readonly onToggleFollow?: (artistId: string, name: string) => void;
}

export function PtiloRelatedArtistsSheet(props: PtiloRelatedArtistsSheetProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const list = () => props.items ?? [];

  return (
    <View
      style={{
        padding: 16,
        gap: 12,
        maxHeight: 640,
        borderRadius: 24,
        borderCurve: "continuous",
        backgroundColor: c().surfaceContainer,
        borderWidth: 1,
        borderColor: detailHexAlpha(c().outlineVariant, 0.4),
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <View
          style={{
            width: 34,
            height: 34,
            borderRadius: 12,
            borderCurve: "continuous",
            flexShrink: 0,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: c().secondaryContainer,
          }}
        >
          <DetailGlyph
            name="sparkle"
            size={17}
            color={() => c().onSecondaryContainer}
          />
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
              minWidth: 0,
            }}
          >
            <Text
              style={{
                fontSize: 16,
                fontWeight: "800",
                color: c().onSurface,
              }}
            >
              相关画师
            </Text>
            {list().length > 0 ? (
              <View
                style={{
                  paddingHorizontal: 8,
                  paddingVertical: 2,
                  borderRadius: 999,
                  backgroundColor: c().secondaryContainer,
                }}
              >
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: "700",
                    color: c().onSecondaryContainer,
                  }}
                >
                  {String(list().length)}
                </Text>
              </View>
            ) : null}
          </View>
          {props.artistName ? (
            <Text
              style={{
                fontSize: 12,
                color: c().onSurfaceVariant,
              }}
            >
              {props.artistName}
            </Text>
          ) : null}
        </View>
        <View
          accessibilityLabel="刷新相关画师"
          disabled={Boolean(props.loading)}
          onPress={() => props.onRefresh?.()}
          style={{
            width: 34,
            height: 34,
            borderRadius: 999,
            flexShrink: 0,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: c().surfaceContainerHigh,
            opacity: props.loading ? 0.5 : 1,
          }}
        >
          <DetailGlyph
            name="refresh"
            size={17}
            color={() => c().onSurfaceVariant}
          />
        </View>
        {props.onClose ? (
          <View
            accessibilityLabel="关闭相关画师"
            onPress={() => props.onClose?.()}
            style={{
              width: 34,
              height: 34,
              borderRadius: 999,
              flexShrink: 0,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: c().surfaceContainerHigh,
            }}
          >
            <DetailGlyph
              name="close"
              size={17}
              color={() => c().onSurfaceVariant}
            />
          </View>
        ) : null}
      </View>

      {props.loading && list().length === 0 ? (
        <View style={{ paddingVertical: 32, alignItems: "center", gap: 8 }}>
          <Text style={{ fontSize: 13, color: c().onSurfaceVariant }}>
            正在加载相关画师…
          </Text>
        </View>
      ) : list().length > 0 ? (
        <Scroll style={{ maxHeight: 500 }}>
          <View style={{ gap: 10 }}>
            {list().map((user) => (
              <RelatedArtistCard
                user={user}
                onOpenArtist={props.onOpenArtist}
                onToggleFollow={props.onToggleFollow}
              />
            ))}
          </View>
        </Scroll>
      ) : (
        <View style={{ paddingVertical: 28, alignItems: "center" }}>
          <Text style={{ fontSize: 13, color: c().onSurfaceVariant }}>
            暂无相关画师推荐
          </Text>
        </View>
      )}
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
