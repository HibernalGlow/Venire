// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_artist_mix_controls.dart

import { Each, Input, Pressable, Show, Text, View } from "nsh";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";

export interface PtiloArtistMixToolbarProps {
  readonly sort?: string;
  readonly query?: string;
  readonly favoritesOnly?: boolean;
  readonly onChangeSort?: (sort: string) => void;
  readonly onSubmitQuery?: (query: string) => void;
  readonly onToggleFavoritesOnly?: () => void;
}

const SORT_OPTIONS: readonly { readonly value: string; readonly label: string }[] = [
  { value: "date_desc", label: "最新" },
  { value: "date_asc", label: "最早" },
  { value: "popular", label: "热门" },
  { value: "score", label: "评分" },
  { value: "title", label: "标题" },
];

export function PtiloArtistMixToolbar(props: PtiloArtistMixToolbarProps) {
  const theme = useVenireExpressiveTheme();
  const activeSort = () => props.sort ?? "date_desc";

  return (
    <View style={{ flexDirection: "column", gap: 6 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        <Each of={SORT_OPTIONS} key={(opt) => opt.value}>
          {(opt) => (
            <Pressable
              onPress={() => props.onChangeSort?.(opt.value)}
              style={() => ({
                paddingHorizontal: 11,
                paddingVertical: 6,
                borderRadius: 999,
                backgroundColor:
                  activeSort() === opt.value
                    ? theme().scheme.primaryContainer
                    : theme().scheme.surfaceContainerHigh,
              })}
            >
              <Text
                style={() => ({
                  fontSize: 12,
                  fontWeight: activeSort() === opt.value ? "800" : "600",
                  color:
                    activeSort() === opt.value
                      ? theme().scheme.onPrimaryContainer
                      : theme().scheme.onSurfaceVariant,
                })}
              >
                {opt.label}
              </Text>
            </Pressable>
          )}
        </Each>
      </View>

      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <View
          style={() => ({
            flex: 1,
            paddingHorizontal: 12,
            paddingVertical: 7,
            borderRadius: 999,
            backgroundColor: theme().scheme.surfaceContainerHigh,
          })}
        >
          <Input
            value={props.query ?? ""}
            placeholder="筛选标题或标签"
            onChange={(next) => props.onSubmitQuery?.(next)}
          />
        </View>
        <Pressable
          onPress={() => props.onToggleFavoritesOnly?.()}
          style={() => ({
            flexDirection: "row",
            alignItems: "center",
            gap: 4,
            paddingHorizontal: 12,
            paddingVertical: 7,
            borderRadius: 999,
            backgroundColor: props.favoritesOnly
              ? theme().scheme.primaryContainer
              : theme().scheme.surfaceContainerHigh,
          })}
        >
          <DetailGlyph
            name={props.favoritesOnly ? "heartFilled" : "heart"}
            size={14}
            color={() =>
              props.favoritesOnly
                ? theme().scheme.onPrimaryContainer
                : theme().scheme.onSurfaceVariant
            }
          />
          <Text
            style={() => ({
              fontSize: 12,
              fontWeight: "700",
              color: props.favoritesOnly
                ? theme().scheme.onPrimaryContainer
                : theme().scheme.onSurfaceVariant,
            })}
          >
            仅收藏
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

export interface PtiloArtistMixFooterProps {
  readonly focused?: boolean;
  readonly page?: number;
  readonly totalPages?: number;
  readonly hasMore?: boolean;
  readonly loading?: boolean;
  readonly onPrevPage?: () => void;
  readonly onNextPage?: () => void;
  readonly onLoadMore?: () => void;
}

export function PtiloArtistMixFooter(props: PtiloArtistMixFooterProps) {
  const theme = useVenireExpressiveTheme();
  const page = () => props.page ?? 1;
  const total = () => props.totalPages ?? 1;

  return (
    <Show
      when={() => Boolean(props.focused)}
      fallback={
        <Show when={() => Boolean(props.hasMore)}>
          <View style={{ alignItems: "center", paddingVertical: 8 }}>
            <Pressable
              disabled={() => Boolean(props.loading)}
              onPress={() => props.onLoadMore?.()}
              style={() => ({
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
                paddingHorizontal: 16,
                paddingVertical: 8,
                borderRadius: 999,
                backgroundColor: theme().scheme.secondaryContainer,
                opacity: props.loading ? 0.6 : 1,
              })}
            >
              <DetailGlyph
                name="chevronDown"
                size={15}
                color={() => theme().scheme.onSecondaryContainer}
              />
              <Text
                style={() => ({
                  fontSize: 13,
                  fontWeight: "700",
                  color: theme().scheme.onSecondaryContainer,
                })}
              >
                {props.loading ? "加载中…" : "加载更多"}
              </Text>
            </Pressable>
          </View>
        </Show>
      }
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 12,
          paddingVertical: 6,
        }}
      >
        <Pressable
          disabled={() => page() <= 1}
          onPress={() => props.onPrevPage?.()}
          style={() => ({
            width: 34,
            height: 34,
            borderRadius: 999,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: theme().scheme.secondaryContainer,
            opacity: page() <= 1 ? 0.45 : 1,
          })}
        >
          <DetailGlyph
            name="back"
            size={15}
            color={() => theme().scheme.onSecondaryContainer}
          />
        </Pressable>
        <Text
          style={() => ({
            fontSize: 13,
            fontWeight: "700",
            color: theme().scheme.onSurface,
          })}
        >
          {`第 ${page()} / ${total()} 页`}
        </Text>
        <Pressable
          disabled={() => page() >= total() && !props.hasMore}
          onPress={() => props.onNextPage?.()}
          style={() => ({
            width: 34,
            height: 34,
            borderRadius: 999,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: theme().scheme.secondaryContainer,
            opacity: page() >= total() && !props.hasMore ? 0.45 : 1,
          })}
        >
          <DetailGlyph
            name="chevronRight"
            size={15}
            color={() => theme().scheme.onSecondaryContainer}
          />
        </Pressable>
      </View>
    </Show>
  );
}

export function Tree__PtiloArtistMixToolbarState_build(
  props: PtiloArtistMixToolbarProps,
) {
  return <PtiloArtistMixToolbar {...props} />;
}

export function Tree__PtiloArtistMixFooter_build(
  props: PtiloArtistMixFooterProps,
) {
  return <PtiloArtistMixFooter {...props} />;
}
