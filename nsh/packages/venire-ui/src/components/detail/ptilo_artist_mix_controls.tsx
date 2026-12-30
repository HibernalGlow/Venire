// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_artist_mix_controls.dart

import { Input, Show, Text, View } from "nsh";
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

const SORT_OPTIONS: readonly {
  readonly value: string;
  readonly label: string;
  readonly accessibilityLabel: string;
}[] = [
  { value: "date_desc", label: "最新", accessibilityLabel: "按最新发布排序" },
  { value: "date_asc", label: "最早", accessibilityLabel: "按最早发布排序" },
  { value: "popular", label: "热门", accessibilityLabel: "按热度排序" },
  { value: "score", label: "评分", accessibilityLabel: "按评分排序" },
  { value: "title", label: "标题", accessibilityLabel: "按标题排序" },
];

export function PtiloArtistMixToolbar(props: PtiloArtistMixToolbarProps) {
  const theme = useVenireExpressiveTheme();
  const activeSort = () => props.sort ?? "date_desc";

  return (
    <View style={{ flexDirection: "column", gap: 8 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {SORT_OPTIONS.map((opt) => {
            const isSelected = () => activeSort() === opt.value;
            return (
              <View
                accessibilityLabel={opt.accessibilityLabel}
                accessibilityState={{ selected: activeSort() === opt.value }}
                onClick={() => props.onChangeSort?.(opt.value)}
                style={() => ({
                  cursor: "pointer",
                  paddingHorizontal: 12,
                  paddingVertical: 7,
                  borderRadius: 999,
                  borderWidth: 1,
                  borderColor: isSelected()
                    ? theme().scheme.primary
                    : theme().scheme.outlineVariant,
                  backgroundColor: isSelected()
                    ? theme().scheme.primaryContainer
                    : theme().scheme.surfaceContainerHigh,
                })}
              >
                <Text
                  style={() => ({
                    fontSize: 13,
                    lineHeight: 18,
                    fontWeight: isSelected() ? "700" : "500",
                    color: isSelected()
                      ? theme().scheme.onPrimaryContainer
                      : theme().scheme.onSurface,
                  })}
                >
                  {opt.label}
                </Text>
              </View>
            );
          })}
      </View>

      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <View
          style={() => ({
            flex: 1,
            paddingHorizontal: 14,
            paddingVertical: 8,
            borderRadius: 999,
            borderWidth: 1,
            borderColor: theme().scheme.outlineVariant,
            backgroundColor: theme().scheme.surfaceContainerHigh,
          })}
        >
          <Input
            value={props.query ?? ""}
            placeholder="筛选标题或标签"
            onChange={(next) => props.onSubmitQuery?.(next)}
          />
        </View>
        <View
          accessibilityLabel={
            props.favoritesOnly ? "取消仅看收藏" : "仅看收藏"
          }
          accessibilityState={{ selected: Boolean(props.favoritesOnly) }}
          onClick={() => props.onToggleFavoritesOnly?.()}
          style={() => ({
            cursor: "pointer",
            flexDirection: "row",
            alignItems: "center",
            gap: 5,
            paddingHorizontal: 13,
            paddingVertical: 8,
            borderRadius: 999,
            borderWidth: 1,
            borderColor: props.favoritesOnly
              ? theme().scheme.primary
              : theme().scheme.outlineVariant,
            backgroundColor: props.favoritesOnly
              ? theme().scheme.primaryContainer
              : theme().scheme.surfaceContainerHigh,
          })}
        >
          <DetailGlyph
            name={props.favoritesOnly ? "heartFilled" : "heart"}
            size={15}
            color={() =>
              props.favoritesOnly
                ? theme().scheme.onPrimaryContainer
                : theme().scheme.onSurfaceVariant
            }
          />
          <Text
            style={() => ({
              fontSize: 13,
              lineHeight: 18,
              fontWeight: props.favoritesOnly ? "700" : "600",
              color: props.favoritesOnly
                ? theme().scheme.onPrimaryContainer
                : theme().scheme.onSurface,
            })}
          >
            仅收藏
          </Text>
        </View>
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
  const canGoPrev = () => page() > 1;
  const canGoNext = () => page() < total() || Boolean(props.hasMore);

  return (
    <Show
      when={() => Boolean(props.focused)}
      fallback={
        <Show when={() => Boolean(props.hasMore)}>
          <View style={{ alignItems: "center", paddingVertical: 8 }}>
            <View
              accessibilityLabel={
                props.loading ? "正在加载更多作品" : "加载更多作品"
              }
              accessibilityState={{
                disabled: Boolean(props.loading),
                busy: Boolean(props.loading),
              }}
              onClick={() => { if (!props.loading) props.onLoadMore?.(); }}
              style={() => ({
                cursor: props.loading ? "default" : "pointer",
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
                paddingHorizontal: 16,
                paddingVertical: 9,
                borderRadius: 999,
                borderWidth: 1,
                borderColor: theme().scheme.outlineVariant,
                backgroundColor: props.loading
                  ? theme().scheme.surfaceContainerHigh
                  : theme().scheme.secondaryContainer,
                opacity: props.loading ? 0.72 : 1,
              })}
            >
              <DetailGlyph
                name="chevronDown"
                size={15}
                color={() =>
                  props.loading
                    ? theme().scheme.onSurfaceVariant
                    : theme().scheme.onSecondaryContainer
                }
              />
              <Text
                style={() => ({
                  fontSize: 13,
                  lineHeight: 18,
                  fontWeight: "600",
                  color: props.loading
                    ? theme().scheme.onSurfaceVariant
                    : theme().scheme.onSecondaryContainer,
                })}
              >
                {props.loading ? "正在加载…" : "加载更多"}
              </Text>
            </View>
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
        <View
          accessibilityLabel="上一页"
          accessibilityState={{ disabled: !canGoPrev() }}
          onClick={() => { if (canGoPrev()) props.onPrevPage?.(); }}
          style={() => ({
            cursor: canGoPrev() ? "pointer" : "default",
            width: 36,
            height: 36,
            borderRadius: 999,
            borderWidth: 1,
            borderColor: canGoPrev()
              ? theme().scheme.secondaryContainer
              : theme().scheme.outlineVariant,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: canGoPrev()
              ? theme().scheme.secondaryContainer
              : theme().scheme.surfaceContainerHigh,
            opacity: canGoPrev() ? 1 : 0.55,
          })}
        >
          <DetailGlyph
            name="back"
            size={15}
            color={() =>
              canGoPrev()
                ? theme().scheme.onSecondaryContainer
                : theme().scheme.onSurfaceVariant
            }
          />
        </View>
        <Text
          accessibilityLabel={`当前第 ${page()} 页，共 ${total()} 页`}
          style={() => ({
            fontSize: 13,
            lineHeight: 18,
            fontWeight: "600",
            color: theme().scheme.onSurface,
          })}
        >
          {`第 ${page()} / ${total()} 页`}
        </Text>
        <View
          accessibilityLabel="下一页"
          accessibilityState={{ disabled: !canGoNext() }}
          onClick={() => { if (canGoNext()) props.onNextPage?.(); }}
          style={() => ({
            cursor: canGoNext() ? "pointer" : "default",
            width: 36,
            height: 36,
            borderRadius: 999,
            borderWidth: 1,
            borderColor: canGoNext()
              ? theme().scheme.secondaryContainer
              : theme().scheme.outlineVariant,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: canGoNext()
              ? theme().scheme.secondaryContainer
              : theme().scheme.surfaceContainerHigh,
            opacity: canGoNext() ? 1 : 0.55,
          })}
        >
          <DetailGlyph
            name="chevronRight"
            size={15}
            color={() =>
              canGoNext()
                ? theme().scheme.onSecondaryContainer
                : theme().scheme.onSurfaceVariant
            }
          />
        </View>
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
