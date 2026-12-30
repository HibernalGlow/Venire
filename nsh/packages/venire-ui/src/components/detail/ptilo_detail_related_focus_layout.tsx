// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_detail_related_focus_layout.dart

import { Show, Text, View } from "nsh";
import { Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";

export interface RelatedFocusArtworkItem {
  readonly id: string;
  readonly title: string;
  readonly previewUrl?: string;
}

export interface RelatedFocusStageOverlayProps {
  readonly sourceTitle?: string;
  readonly items?: readonly RelatedFocusArtworkItem[];
  readonly onClose?: () => void;
  readonly onOpenArtwork?: (item: RelatedFocusArtworkItem) => void;
}

export function RelatedFocusStageOverlay(props: RelatedFocusStageOverlayProps) {
  const theme = useVenireExpressiveTheme();
  const items = props.items ?? [];

  return (
    <Card
      variant="filled"
      radius={24}
      containerColor={theme().scheme.surfaceContainerLow}
    >
      <View style={{ padding: 14, flexDirection: "column", gap: 10 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <View
            onClick={() => props.onClose?.()}
            style={() => ({
            cursor: "pointer",
              flex: 1,
              flexDirection: "row",
              alignItems: "center",
              gap: 10,
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: 999,
              backgroundColor: theme().scheme.surfaceContainerHigh,
            })}
          >
            <View
              style={() => ({
                width: 32,
                height: 32,
                borderRadius: 10,
                backgroundColor: theme().scheme.primaryContainer,
              })}
            />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={() => ({ fontSize: 13, fontWeight: "700", color: theme().scheme.onSurface })}>
                {`相关作品 · ${items.length}`}
              </Text>
              <Text style={() => ({ fontSize: 11, color: theme().scheme.onSurfaceVariant })}>
                {`源自《${props.sourceTitle?.trim() || "未命名作品"}》 · 点此返回原图`}
              </Text>
            </View>
          </View>

          <View
            onClick={() => props.onClose?.()}
            style={() => ({
            cursor: "pointer",
              width: 36,
              height: 36,
              borderRadius: 999,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: theme().scheme.surfaceContainerHigh,
            })}
          >
            <DetailGlyph name="close" size={18} color={() => theme().scheme.onSurface} />
          </View>
        </View>

        <Show
          when={() => items.length > 0}
          fallback={
            <Text style={() => ({ padding: 20, fontSize: 12, color: theme().scheme.onSurfaceVariant })}>
              暂无相关作品
            </Text>
          }
        >
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
            {items.map((item) => (
                <View
                  onClick={() => {
                    props.onClose?.();
                    props.onOpenArtwork?.(item);
                  }}
                  style={() => ({
            cursor: "pointer",
                    width: 140,
                    height: 164,
                    borderRadius: 16,
                    padding: 10,
                    justifyContent: "flex-end",
                    backgroundColor: theme().scheme.surfaceContainerHigh,
                  })}
                >
                  <Text style={() => ({ fontSize: 11, fontWeight: "600", color: theme().scheme.onSurface })}>
                    {item.title}
                  </Text>
                </View>
              ))}
          </View>
        </Show>
      </View>
    </Card>
  );
}

export function Tree__PtiloDetailRelatedFocusLayout__buildRelatedFocusStageOverlay(
  props: RelatedFocusStageOverlayProps,
) {
  return <RelatedFocusStageOverlay {...props} />;
}
