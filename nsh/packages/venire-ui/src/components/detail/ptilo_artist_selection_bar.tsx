// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_artist_selection_bar.dart

import { Each, Pressable, ScrollView, Show, Text, View } from "nsh";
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
  const selected = () => props.selectedCount ?? 0;
  const total = () => props.totalCount ?? 0;
  const hasSelection = () => selected() > 0;
  const allSelected = () => total() > 0 && selected() >= total();

  return (
    <View
      style={() => ({
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        gap: 8,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: theme().scheme.outlineVariant,
        backgroundColor: theme().scheme.surfaceContainerHigh,
      })}
    >
      <Text
        style={() => ({
          fontSize: 13,
          fontWeight: "800",
          color: theme().scheme.onSurface,
        })}
      >
        {`已选 ${selected()} / ${total()}`}
      </Text>

      <Pressable
        onPress={() => props.onSelectAll?.()}
        style={{ paddingHorizontal: 8, paddingVertical: 5, borderRadius: 999 }}
      >
        <Text
          style={() => ({
            fontSize: 12,
            fontWeight: "700",
            color: theme().scheme.primary,
          })}
        >
          {allSelected() ? "取消全选" : "全选"}
        </Text>
      </Pressable>

      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
        <Pressable
          disabled={() => !hasSelection()}
          onPress={() => props.onBatchBookmark?.()}
          style={() => ({
            flexDirection: "row",
            alignItems: "center",
            gap: 4,
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderRadius: 999,
            backgroundColor: theme().scheme.secondaryContainer,
            opacity: hasSelection() ? 1 : 0.45,
          })}
        >
          <DetailGlyph
            name="heartFilled"
            size={14}
            color={() => theme().scheme.onSecondaryContainer}
          />
          <Text
            style={() => ({
              fontSize: 12,
              fontWeight: "700",
              color: theme().scheme.onSecondaryContainer,
            })}
          >
            收藏
          </Text>
        </Pressable>

        <Pressable
          disabled={() => !hasSelection()}
          onPress={() => props.onBatchKeep?.()}
          style={() => ({
            flexDirection: "row",
            alignItems: "center",
            gap: 4,
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderRadius: 999,
            backgroundColor: theme().scheme.secondaryContainer,
            opacity: hasSelection() ? 1 : 0.45,
          })}
        >
          <DetailGlyph
            name="bookmarkFilled"
            size={14}
            color={() => theme().scheme.onSecondaryContainer}
          />
          <Text
            style={() => ({
              fontSize: 12,
              fontWeight: "700",
              color: theme().scheme.onSecondaryContainer,
            })}
          >
            Keep
          </Text>
        </Pressable>

        <Pressable
          disabled={() => !hasSelection()}
          onPress={() => props.onBatchDownload?.()}
          style={() => ({
            flexDirection: "row",
            alignItems: "center",
            gap: 4,
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderRadius: 999,
            backgroundColor: theme().scheme.secondaryContainer,
            opacity: hasSelection() ? 1 : 0.45,
          })}
        >
          <DetailGlyph
            name="download"
            size={14}
            color={() => theme().scheme.onSecondaryContainer}
          />
          <Text
            style={() => ({
              fontSize: 12,
              fontWeight: "700",
              color: theme().scheme.onSecondaryContainer,
            })}
          >
            下载
          </Text>
        </Pressable>
      </View>

      <Show
        when={() =>
          Boolean(props.onBatchAddReactions || props.onBatchRemoveReactions)
        }
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <Show when={() => Boolean(props.onBatchAddReactions)}>
            <Pressable
              disabled={() => !hasSelection()}
              onPress={() => props.onBatchAddReactions?.()}
              style={() => ({
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: 999,
                backgroundColor: theme().scheme.surfaceContainerHighest,
                opacity: hasSelection() ? 1 : 0.45,
              })}
            >
              <Text
                style={() => ({
                  fontSize: 12,
                  fontWeight: "600",
                  color: theme().scheme.onSurface,
                })}
              >
                批量表态
              </Text>
            </Pressable>
          </Show>
          <Show when={() => Boolean(props.onBatchRemoveReactions)}>
            <Pressable
              disabled={() => !hasSelection()}
              onPress={() => props.onBatchRemoveReactions?.()}
              style={() => ({
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: 999,
                backgroundColor: theme().scheme.surfaceContainerHighest,
                opacity: hasSelection() ? 1 : 0.45,
              })}
            >
              <Text
                style={() => ({
                  fontSize: 12,
                  fontWeight: "600",
                  color: theme().scheme.onSurface,
                })}
              >
                移除表态
              </Text>
            </Pressable>
          </Show>
        </View>
      </Show>

      <Pressable
        onPress={() => props.onExitSelection?.()}
        style={() => ({
          width: 34,
          height: 34,
          borderRadius: 999,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: theme().scheme.errorContainer,
        })}
      >
        <DetailGlyph
          name="close"
          size={16}
          color={() => theme().scheme.onErrorContainer}
        />
      </Pressable>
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

  return (
    <Show when={() => list().length > 0}>
      <ScrollView direction="horizontal">
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Pressable
            onPress={() => props.onBackToGrid?.()}
            style={() => ({
              flexDirection: "row",
              alignItems: "center",
              gap: 5,
              paddingHorizontal: 11,
              paddingVertical: 6,
              borderRadius: 999,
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
          </Pressable>

          <Each of={list} key={(art, idx) => `${art.id}:${idx}`}>
            {(art) => {
              const active = () => props.activeArtworkId === art.id;
              return (
                <Pressable
                  onPress={() => props.onSelectArtwork?.(art.id)}
                  style={() => ({
                    maxWidth: 180,
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 999,
                    backgroundColor: active()
                      ? theme().scheme.primaryContainer
                      : theme().scheme.surfaceContainerHigh,
                  })}
                >
                  <Text
                    numberOfLines={1}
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
                </Pressable>
              );
            }}
          </Each>
        </View>
      </ScrollView>
    </Show>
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
