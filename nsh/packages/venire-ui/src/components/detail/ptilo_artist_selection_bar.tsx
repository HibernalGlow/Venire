// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_artist_selection_bar.dart

import { Scroll, Text, View } from "nsh";
import { ButtonGroup, ButtonGroupItem } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";

export interface PtiloArtistSelectionBarProps {
  readonly selectedCount?: number;
  readonly totalCount?: number;
  readonly onSelectAll?: () => void;
  readonly onBatchBookmark?: () => void;
  readonly onBatchKeep?: () => void;
  readonly onBatchDownload?: () => void;
  readonly onExitSelection?: () => void;
  readonly onBatchAddReactions?: () => void;
  readonly onBatchRemoveReactions?: () => void;
}

export function PtiloArtistSelectionBar(props: PtiloArtistSelectionBarProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const selected = () => Math.max(0, props.selectedCount ?? 0);
  const total = () => Math.max(0, props.totalCount ?? 0);
  const hasSelection = () => selected() > 0;
  const allSelected = () => total() > 0 && selected() >= total();

  const countLabel = () => {
    if (total() > 0) {
      return `已选 ${selected()} / ${total()}`;
    }
    return hasSelection() ? `已选 ${selected()} 项` : "未选择作品";
  };

  const countSummaryA11y = () => {
    if (total() > 0) {
      return `画师多选操作栏，已选 ${selected()} 项，共 ${total()} 项`;
    }
    return hasSelection()
      ? `画师多选操作栏，已选 ${selected()} 项`
      : "画师多选操作栏，当前未选择作品";
  };

  return (
    <View
      accessibilityLabel={countSummaryA11y()}
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        gap: 8,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: hasSelection() ? c().primary : c().outlineVariant,
        backgroundColor: c().surfaceContainerHigh,
      }}
    >
      <View
        accessibilityLabel={countLabel()}
        style={{
          paddingHorizontal: 10,
          paddingVertical: 4,
          borderRadius: 999,
          borderWidth: 1,
          borderColor: hasSelection() ? c().primary : c().outlineVariant,
          backgroundColor: hasSelection()
            ? c().primaryContainer
            : c().surfaceContainerHighest,
        }}
      >
        <Text
          style={{
            fontSize: 12,
            fontWeight: "800",
            color: hasSelection()
              ? c().onPrimaryContainer
              : c().onSurfaceVariant,
          }}
        >
          {countLabel()}
        </Text>
      </View>

      <View
        accessibilityLabel={
          allSelected()
            ? "取消全选"
            : total() > 0
              ? `全选共 ${total()} 项作品`
              : "全选"
        }
        accessibilityState={{ selected: allSelected() }}
        onPress={() => props.onSelectAll?.()}
        style={{
          paddingHorizontal: 10,
          paddingVertical: 5,
          borderRadius: 999,
          borderWidth: 1,
          borderColor: allSelected() ? c().primary : c().outlineVariant,
          backgroundColor: allSelected()
            ? c().primaryContainer
            : c().surfaceContainer,
        }}
      >
        <Text
          style={{
            fontSize: 12,
            fontWeight: "700",
            color: allSelected() ? c().onPrimaryContainer : c().primary,
          }}
        >
          {allSelected() ? "取消全选" : "全选"}
        </Text>
      </View>

      <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
        <ButtonGroupItem
          disabled={!hasSelection()}
          accessibilityLabel={
            hasSelection()
              ? `批量收藏已选 ${selected()} 项`
              : "批量收藏（请先选择作品）"
          }
          onPress={() => props.onBatchBookmark?.()}
        >
          收藏
        </ButtonGroupItem>
        <ButtonGroupItem
          disabled={!hasSelection()}
          accessibilityLabel={
            hasSelection()
              ? `批量加入 Keep 已选 ${selected()} 项`
              : "批量加入 Keep（请先选择作品）"
          }
          onPress={() => props.onBatchKeep?.()}
        >
          Keep
        </ButtonGroupItem>
        <ButtonGroupItem
          disabled={!hasSelection()}
          accessibilityLabel={
            hasSelection()
              ? `批量下载已选 ${selected()} 项`
              : "批量下载（请先选择作品）"
          }
          onPress={() => props.onBatchDownload?.()}
        >
          下载
        </ButtonGroupItem>
      </ButtonGroup>

      {props.onBatchAddReactions || props.onBatchRemoveReactions ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          {props.onBatchAddReactions ? (
            <View
              accessibilityLabel={
                hasSelection()
                  ? `批量表态已选 ${selected()} 项`
                  : "批量表态（请先选择作品）"
              }
              disabled={!hasSelection()}
              onPress={() => props.onBatchAddReactions?.()}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: 999,
                borderWidth: 1,
                borderColor: c().outlineVariant,
                backgroundColor: c().surfaceContainerHighest,
                opacity: hasSelection() ? 1 : 0.6,
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "600",
                  color: hasSelection() ? c().onSurface : c().onSurfaceVariant,
                }}
              >
                批量表态
              </Text>
            </View>
          ) : null}
          {props.onBatchRemoveReactions ? (
            <View
              accessibilityLabel={
                hasSelection()
                  ? `移除表态已选 ${selected()} 项`
                  : "移除表态（请先选择作品）"
              }
              disabled={!hasSelection()}
              onPress={() => props.onBatchRemoveReactions?.()}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: 999,
                borderWidth: 1,
                borderColor: c().outlineVariant,
                backgroundColor: c().surfaceContainerHighest,
                opacity: hasSelection() ? 1 : 0.6,
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "600",
                  color: hasSelection() ? c().onSurface : c().onSurfaceVariant,
                }}
              >
                移除表态
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}

      <View
        accessibilityLabel={
          hasSelection()
            ? `取消多选并退出（已选 ${selected()} 项）`
            : "退出多选模式"
        }
        onPress={() => props.onExitSelection?.()}
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 4,
          paddingHorizontal: 10,
          paddingVertical: 6,
          minHeight: 34,
          borderRadius: 999,
          borderWidth: 1,
          borderColor: c().error,
          backgroundColor: c().error,
        }}
      >
        <DetailGlyph name="close" size={15} color={() => c().onError} />
        <Text
          style={{
            fontSize: 12,
            fontWeight: "700",
            color: c().onError,
          }}
        >
          取消
        </Text>
      </View>
    </View>
  );
}

export interface PtiloArtistArtworkTabItem {
  readonly id: string;
  readonly title: string;
}

export interface PtiloArtistArtworkTabStripProps {
  readonly openArtworks?: readonly PtiloArtistArtworkTabItem[];
  readonly activeArtworkId?: string | null;
  readonly onSelectArtwork?: (id: string) => void;
  readonly onBackToGrid?: () => void;
}

export function PtiloArtistArtworkTabStrip(
  props: PtiloArtistArtworkTabStripProps,
) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const list = () => props.openArtworks ?? [];

  if (list().length === 0) return null;
  return (
    <Scroll horizontal scrollbar={false}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <View
          accessibilityLabel="返回作品墙"
          onPress={() => props.onBackToGrid?.()}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 5,
            paddingHorizontal: 11,
            paddingVertical: 6,
            borderRadius: 999,
            borderWidth: 1,
            borderColor: c().outlineVariant,
            backgroundColor: c().surfaceContainerHigh,
          }}
        >
          <DetailGlyph
            name="layers"
            size={14}
            color={() => c().onSurfaceVariant}
          />
          <Text
            style={{
              fontSize: 12,
              fontWeight: "700",
              color: c().onSurfaceVariant,
            }}
          >
            作品墙
          </Text>
        </View>

        {list().map((art) => {
          const active = props.activeArtworkId === art.id;
          return (
            <View
              accessibilityLabel={`切换到作品 ${art.title}`}
              accessibilityState={{ selected: active }}
              onPress={() => props.onSelectArtwork?.(art.id)}
              style={{
                maxWidth: 180,
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 999,
                borderWidth: 1,
                borderColor: active ? c().primary : c().outlineVariant,
                backgroundColor: active
                  ? c().primaryContainer
                  : c().surfaceContainerHigh,
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: active ? "800" : "600",
                  maxLines: 1,
                  textOverflow: "ellipsis",
                  color: active ? c().onPrimaryContainer : c().onSurfaceVariant,
                }}
              >
                {art.title}
              </Text>
            </View>
          );
        })}
      </View>
    </Scroll>
  );
}

export function Tree_PtiloArtistSelectionBar_build(
  props: PtiloArtistSelectionBarProps,
) {
  return <PtiloArtistSelectionBar {...props} />;
}

export function Tree_PtiloArtistArtworkTabStrip_build(
  props: PtiloArtistArtworkTabStripProps,
) {
  return <PtiloArtistArtworkTabStrip {...props} />;
}
