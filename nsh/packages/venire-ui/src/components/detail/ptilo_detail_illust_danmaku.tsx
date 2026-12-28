// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_detail_illust_danmaku.dart

import { Each, Show, Text, View } from "nsh";
import { useVenireExpressiveTheme } from "../expressive";

export type DetailDanmakuSource = "comments" | "tags";

export interface DetailDanmakuItem {
  readonly id?: string;
  readonly text: string;
  readonly source: DetailDanmakuSource;
}

export interface PtiloDetailIllustDanmakuProps {
  readonly enabled?: boolean;
  readonly showInDetail?: boolean;
  readonly items?: readonly DetailDanmakuItem[];
  readonly enabledSources?: readonly DetailDanmakuSource[];
  readonly bandTopFraction?: number;
  readonly opacity?: number;
  readonly children?: unknown;
}

export function PtiloDetailIllustDanmaku(props: PtiloDetailIllustDanmakuProps) {
  const theme = useVenireExpressiveTheme();
  const allowedSources = new Set<DetailDanmakuSource>(
    props.enabledSources ?? ["comments", "tags"],
  );
  const visibleItems = (props.items ?? []).filter((item) =>
    allowedSources.has(item.source),
  );
  const shouldRenderOverlay =
    (props.enabled ?? false) &&
    (props.showInDetail ?? true) &&
    visibleItems.length > 0;
  const topPercent = Math.max(0, Math.min(80, Math.round((props.bandTopFraction ?? 0.08) * 100)));
  const alpha = Math.max(0.2, Math.min(1, props.opacity ?? 0.88));

  return (
    <View style={{ position: "relative", flex: 1 }}>
      {props.children as any}
      <Show when={() => shouldRenderOverlay}>
        <View
          style={{
            position: "absolute",
            left: 12,
            right: 12,
            top: `${topPercent}%`,
            flexDirection: "row",
            flexWrap: "wrap",
            gap: 6,
            opacity: alpha,
          }}
        >
          <Each
            of={visibleItems.slice(0, 12)}
            key={(item, idx) => item.id ?? `${item.source}_${idx}_${item.text}`}
          >
            {(item) => (
              <View
                style={() => ({
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                  borderRadius: 999,
                  backgroundColor:
                    item.source === "tags"
                      ? theme().scheme.secondaryContainer
                      : theme().scheme.surfaceContainerHighest,
                })}
              >
                <Text
                  style={() => ({
                    fontSize: 11,
                    fontWeight: "600",
                    color:
                      item.source === "tags"
                        ? theme().scheme.onSecondaryContainer
                        : theme().scheme.onSurface,
                  })}
                >
                  {item.source === "tags" && !item.text.startsWith("#")
                    ? `#${item.text}`
                    : item.text}
                </Text>
              </View>
            )}
          </Each>
        </View>
      </Show>
    </View>
  );
}

export function Tree__InspectorDanmaku__wrapDetailDanmaku(
  props: PtiloDetailIllustDanmakuProps,
) {
  return <PtiloDetailIllustDanmaku {...props} />;
}
