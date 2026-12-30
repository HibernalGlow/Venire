// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_artist_selection_bar.dart

import { Scroll, Text, View } from "nsh";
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

  const actionButtonStyle = () => ({
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: hasSelection()
      ? theme().scheme.secondaryContainer
      : theme().scheme.outlineVariant,
    backgroundColor: hasSelection()
      ? theme().scheme.secondaryContainer
      : theme().scheme.surfaceContainerHighest,
    opacity: hasSelection() ? 1 : 0.6,
  });

  const actionFgColor = () =>
    hasSelection()
      ? theme().scheme.onSecondaryContainer
      : theme().scheme.onSurfaceVariant;

  const reactionButtonStyle = () => ({
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme().scheme.outlineVariant,
    backgroundColor: theme().scheme.surfaceContainerHighest,
    opacity: hasSelection() ? 1 : 0.6,
  });

  const reactionFgColor = () =>
    hasSelection()
      ? theme().scheme.onSurface
      : theme().scheme.onSurfaceVariant;

  return (
    <View
      accessibilityLabel={countSummaryA11y()}
      style={() => ({
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        gap: 8,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: hasSelection()
          ? theme().scheme.primary
          : theme().scheme.outlineVariant,
        backgroundColor: theme().scheme.surfaceContainerHigh,
      })}
    >
      <View
        accessibilityLabel={countLabel()}
        style={() => ({
          paddingHorizontal: 10,
          paddingVertical: 4,
          borderRadius: 999,
          borderWidth: 1,
          borderColor: hasSelection()
            ? theme().scheme.primary
            : theme().scheme.outlineVariant,
          backgroundColor: hasSelection()
            ? theme().scheme.primaryContainer
            : theme().scheme.surfaceContainerHighest,
        })}
      >
        <Text
          style={() => ({
            fontSize: 12,
            fontWeight: "800",
            color: hasSelection()
              ? theme().scheme.onPrimaryContainer
              : theme().scheme.onSurfaceVariant,
          })}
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
        accessibilityState={() => ({ selected: allSelected() })}
        onClick={() => props.onSelectAll?.()}
        style={() => ({ cursor: "pointer",
          paddingHorizontal: 10,
          paddingVertical: 5,
          borderRadius: 999,
          borderWidth: 1,
          borderColor: allSelected()
            ? theme().scheme.primary
            : theme().scheme.outlineVariant,
          backgroundColor: allSelected()
            ? theme().scheme.primaryContainer
            : theme().scheme.surfaceContainer,
        })}
      >
        <Text
          style={() => ({
            fontSize: 12,
            fontWeight: "700",
            color: allSelected()
              ? theme().scheme.onPrimaryContainer
              : theme().scheme.primary,
          })}
        >
          {allSelected() ? "取消全选" : "全选"}
        </Text>
      </View>

      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
        <View
          accessibilityLabel={
            hasSelection()
              ? `批量收藏已选 ${selected()} 项`
              : "批量收藏（请先选择作品）"
          }
          accessibilityState={() => ({ disabled: !hasSelection() })}
          disabled={() => !hasSelection()}
          onClick={() => props.onBatchBookmark?.()}
          style={actionButtonStyle}
        >
          <DetailGlyph name="heartFilled" size={14} color={actionFgColor} />
          <Text
            style={() => ({
              fontSize: 12,
              fontWeight: "700",
              color: actionFgColor(),
            })}
          >
            收藏
          </Text>
        </View>

        <View
          accessibilityLabel={
            hasSelection()
              ? `批量加入 Keep 已选 ${selected()} 项`
              : "批量加入 Keep（请先选择作品）"
          }
          accessibilityState={() => ({ disabled: !hasSelection() })}
          disabled={() => !hasSelection()}
          onClick={() => props.onBatchKeep?.()}
          style={actionButtonStyle}
        >
          <DetailGlyph name="bookmarkFilled" size={14} color={actionFgColor} />
          <Text
            style={() => ({
              fontSize: 12,
              fontWeight: "700",
              color: actionFgColor(),
            })}
          >
            Keep
          </Text>
        </View>

        <View
          accessibilityLabel={
            hasSelection()
              ? `批量下载已选 ${selected()} 项`
              : "批量下载（请先选择作品）"
          }
          accessibilityState={() => ({ disabled: !hasSelection() })}
          disabled={() => !hasSelection()}
          onClick={() => props.onBatchDownload?.()}
          style={actionButtonStyle}
        >
          <DetailGlyph name="download" size={14} color={actionFgColor} />
          <Text
            style={() => ({
              fontSize: 12,
              fontWeight: "700",
              color: actionFgColor(),
            })}
          >
            下载
          </Text>
        </View>
      </View>

      {() =>
        props.onBatchAddReactions || props.onBatchRemoveReactions ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            {() =>
              props.onBatchAddReactions ? (
                <View
                  accessibilityLabel={
                    hasSelection()
                      ? `批量表态已选 ${selected()} 项`
                      : "批量表态（请先选择作品）"
                  }
                  accessibilityState={() => ({ disabled: !hasSelection() })}
                  disabled={() => !hasSelection()}
                  onClick={() => props.onBatchAddReactions?.()}
                  style={reactionButtonStyle}
                >
                  <Text
                    style={() => ({
                      fontSize: 12,
                      fontWeight: "600",
                      color: reactionFgColor(),
                    })}
                  >
                    批量表态
                  </Text>
                </View>
              ) : null
            }
            {() =>
              props.onBatchRemoveReactions ? (
                <View
                  accessibilityLabel={
                    hasSelection()
                      ? `移除表态已选 ${selected()} 项`
                      : "移除表态（请先选择作品）"
                  }
                  accessibilityState={() => ({ disabled: !hasSelection() })}
                  disabled={() => !hasSelection()}
                  onClick={() => props.onBatchRemoveReactions?.()}
                  style={reactionButtonStyle}
                >
                  <Text
                    style={() => ({
                      fontSize: 12,
                      fontWeight: "600",
                      color: reactionFgColor(),
                    })}
                  >
                    移除表态
                  </Text>
                </View>
              ) : null
            }
          </View>
        ) : null
      }

      <View
        accessibilityLabel={
          hasSelection()
            ? `取消多选并退出（已选 ${selected()} 项）`
            : "退出多选模式"
        }
        accessibilityState={{ disabled: false }}
        onClick={() => props.onExitSelection?.()}
        style={() => ({ cursor: "pointer",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 4,
          paddingHorizontal: 10,
          paddingVertical: 6,
          minHeight: 34,
          borderRadius: 999,
          borderWidth: 1,
          borderColor: theme().scheme.error,
          backgroundColor: theme().scheme.error,
        })}
      >
        <DetailGlyph
          name="close"
          size={15}
          color={() => theme().scheme.onError}
        />
        <Text
          style={() => ({
            fontSize: 12,
            fontWeight: "700",
            color: theme().scheme.onError,
          })}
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
  const list = () => props.openArtworks ?? [];

  return () =>
    list().length > 0 ? (
      <Scroll horizontal={true}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <View
            accessibilityLabel="返回作品墙"
            onClick={() => props.onBackToGrid?.()}
            style={() => ({ cursor: "pointer",
              flexDirection: "row",
              alignItems: "center",
              gap: 5,
              paddingHorizontal: 11,
              paddingVertical: 6,
              borderRadius: 999,
              borderWidth: 1,
              borderColor: theme().scheme.outlineVariant,
              backgroundColor: theme().scheme.surfaceContainerHigh,
            })}
          >
            <DetailGlyph
              name="layers"
              size={14}
              color={() => theme().scheme.onSurfaceVariant}
            />
            <Text
              style={() => ({
                fontSize: 12,
                fontWeight: "700",
                color: theme().scheme.onSurfaceVariant,
              })}
            >
              作品墙
            </Text>
          </View>

          {() =>
            list().map((art) => {
              const active = () => props.activeArtworkId === art.id;
              return (
                <View
                  accessibilityLabel={`切换到作品 ${art.title}`}
                  accessibilityState={() => ({ selected: active() })}
                  onClick={() => props.onSelectArtwork?.(art.id)}
                  style={() => ({ cursor: "pointer",
                    maxWidth: 180,
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 999,
                    borderWidth: 1,
                    borderColor: active()
                      ? theme().scheme.primary
                      : theme().scheme.outlineVariant,
                    backgroundColor: active()
                      ? theme().scheme.primaryContainer
                      : theme().scheme.surfaceContainerHigh,
                  })}
                >
                  <Text
                    style={() => ({
                      fontSize: 12,
                      fontWeight: active() ? "800" : "600",
                      color: active()
                        ? theme().scheme.onPrimaryContainer
                        : theme().scheme.onSurfaceVariant,
                    })}
                  >
                    {art.title}
                  </Text>
                </View>
              );
            })
          }
        </View>
      </Scroll>
    ) : null;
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
