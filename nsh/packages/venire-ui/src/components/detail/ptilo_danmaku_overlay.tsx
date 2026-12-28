// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_danmaku_overlay.dart

import { Each, Pressable, Show, Text, View } from "nsh";
import { useVenireExpressiveTheme } from "../expressive";

export type DanmakuSourceKind =
  | "comments"
  | "tags"
  | "artistWorks"
  | "recommendations";

export type DanmakuStylePreset =
  | "TRANSLUCENT_PILL"
  | "OUTLINED_TEXT"
  | "COMPACT_CARD";

export interface PtiloDanmakuItem {
  readonly text: string;
  readonly source: DanmakuSourceKind;
}

export interface PtiloDanmakuOverlayProps {
  readonly items?: readonly PtiloDanmakuItem[];
  readonly enabledSources?: readonly DanmakuSourceKind[];
  readonly enabled?: boolean;
  readonly stylePreset?: DanmakuStylePreset;
  readonly colorMode?: "SOURCE_ACCENT" | "THEME" | "CUSTOM";
  readonly fontScale?: number;
  readonly opacity?: number;
  readonly maxLanes?: number;
  readonly maxOnScreen?: number;
  readonly allowInteraction?: boolean;
  readonly onTapItem?: (item: PtiloDanmakuItem) => void;
}

export function PtiloDanmakuChip(props: {
  readonly item: PtiloDanmakuItem;
  readonly stylePreset?: DanmakuStylePreset;
  readonly colorMode?: "SOURCE_ACCENT" | "THEME" | "CUSTOM";
  readonly fontScale?: number;
  readonly interactive?: boolean;
  readonly onTapItem?: (item: PtiloDanmakuItem) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const fontSize = () => 12 * (props.fontScale ?? 1.0);
  const accentColor = () => {
    if (props.colorMode === "THEME") return theme().scheme.primary;
    if (props.colorMode === "CUSTOM") return theme().scheme.tertiary;
    switch (props.item.source) {
      case "comments":
        return theme().scheme.primary;
      case "tags":
        return theme().scheme.secondary;
      case "artistWorks":
        return theme().scheme.tertiary;
      case "recommendations":
        return theme().scheme.error;
    }
  };

  const chipBody = () => {
    const preset = props.stylePreset ?? "TRANSLUCENT_PILL";
    if (preset === "OUTLINED_TEXT") {
      return (
        <View style={{ paddingHorizontal: 4, paddingVertical: 2 }}>
          <Text
            style={() => ({
              fontSize: fontSize(),
              fontWeight: "800",
              color: theme().scheme.onSurface,
            })}
          >
            {props.item.text}
          </Text>
        </View>
      );
    }
    if (preset === "COMPACT_CARD") {
      return (
        <View
          style={() => ({
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            paddingHorizontal: 10,
            paddingVertical: 4,
            borderRadius: 10,
            borderWidth: 1,
            borderColor: accentColor(),
            backgroundColor: theme().scheme.surfaceContainerHighest,
          })}
        >
          <View
            style={() => ({
              width: 6,
              height: 6,
              borderRadius: 999,
              backgroundColor: accentColor(),
            })}
          />
          <Text
            style={() => ({
              fontSize: fontSize(),
              fontWeight: "700",
              color: theme().scheme.onSurface,
            })}
          >
            {props.item.text}
          </Text>
        </View>
      );
    }
    return (
      <View
        style={() => ({
          paddingHorizontal: 10,
          paddingVertical: 3,
          borderRadius: 999,
          borderWidth: 1,
          borderColor: accentColor(),
          backgroundColor: theme().scheme.surfaceContainerHigh,
        })}
      >
        <Text
          style={() => ({
            fontSize: fontSize(),
            fontWeight: "600",
            color: theme().scheme.onSurface,
          })}
        >
          {props.item.text}
        </Text>
      </View>
    );
  };

  return (
    <Show
      when={() => Boolean(props.interactive && props.onTapItem)}
      fallback={chipBody()}
    >
      <Pressable onPress={() => props.onTapItem?.(props.item)}>
        {chipBody()}
      </Pressable>
    </Show>
  );
}

export function PtiloDanmakuOverlay(props: PtiloDanmakuOverlayProps) {
  const maxLanes = () => Math.max(1, props.maxLanes ?? 3);
  const maxItems = () => Math.max(1, props.maxOnScreen ?? 18);
  const filtered = () => {
    if (props.enabled === false) return [];
    const allowed = props.enabledSources;
    const out: PtiloDanmakuItem[] = [];
    for (const item of props.items ?? []) {
      if (allowed && !allowed.includes(item.source)) continue;
      if (!item.text.trim()) continue;
      out.push(item);
      if (out.length >= maxItems()) break;
    }
    return out;
  };
  const lanes = () => {
    const items = filtered();
    const count = maxLanes();
    const grouped: PtiloDanmakuItem[][] = [];
    for (let lane = 0; lane < count; lane++) {
      const row: PtiloDanmakuItem[] = [];
      for (let i = lane; i < items.length; i += count) {
        row.push(items[i]);
      }
      if (row.length > 0) grouped.push(row);
    }
    return grouped;
  };
  const alpha = () => Math.max(0.2, Math.min(1.0, props.opacity ?? 0.85));

  return (
    <Show when={() => props.enabled !== false && filtered().length > 0}>
      <View
        style={() => ({
          opacity: alpha(),
          paddingHorizontal: 10,
          paddingVertical: 6,
          gap: 4,
        })}
      >
        <Each of={lanes} key={(_, idx) => `lane-${idx}`}>
          {(row) => (
            <View style={{ flexDirection: "row", gap: 10, overflow: "hidden" }}>
              <Each
                of={() => row}
                key={(item, idx) => `${item.source}:${item.text}:${idx}`}
              >
                {(item) => (
                  <PtiloDanmakuChip
                    item={item}
                    stylePreset={props.stylePreset}
                    colorMode={props.colorMode}
                    fontScale={props.fontScale}
                    interactive={props.allowInteraction !== false}
                    onTapItem={props.onTapItem}
                  />
                )}
              </Each>
            </View>
          )}
        </Each>
      </View>
    </Show>
  );
}

export function Tree_PtiloDanmakuOverlay__buildChip(props: {
  readonly item: PtiloDanmakuItem;
  readonly stylePreset?: DanmakuStylePreset;
  readonly colorMode?: "SOURCE_ACCENT" | "THEME" | "CUSTOM";
  readonly fontScale?: number;
  readonly interactive?: boolean;
  readonly onTapItem?: (item: PtiloDanmakuItem) => void;
}) {
  return <PtiloDanmakuChip {...props} />;
}

export function Tree_PtiloDanmakuOverlay_build(
  props: PtiloDanmakuOverlayProps,
) {
  return <PtiloDanmakuOverlay {...props} />;
}
