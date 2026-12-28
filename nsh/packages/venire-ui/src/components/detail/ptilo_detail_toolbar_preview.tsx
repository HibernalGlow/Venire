// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_detail_toolbar_preview.dart

import { Show, Text, View } from "nsh";
import { Card, Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";

export interface LiveDetailToolbarPreviewProps {
  readonly isCentered?: boolean;
  readonly danmakuEnabled?: boolean;
  readonly loadFrameEnabled?: boolean;
  readonly showPercentage?: boolean;
  readonly progress?: number;
}

export function LiveDetailToolbarPreview(props: LiveDetailToolbarPreviewProps) {
  const theme = useVenireExpressiveTheme();
  const isCentered = Boolean(props.isCentered);
  const danmakuOn = Boolean(props.danmakuEnabled);
  const progressPct = Math.round((props.progress ?? 0.68) * 100);

  return (
    <View style={{ flexDirection: "column", gap: 6 }}>
      <View
        style={() => ({
          height: 100,
          borderRadius: 14,
          padding: 8,
          justifyContent: "space-between",
          backgroundColor: theme().scheme.surfaceContainerHighest,
        })}
      >
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Show when={() => isCentered}>
            <View
              style={() => ({
                paddingHorizontal: 8,
                paddingVertical: 3,
                borderRadius: 999,
                flexDirection: "row",
                alignItems: "center",
                gap: 4,
                backgroundColor: theme().scheme.surfaceContainerHigh,
              })}
            >
              <DetailGlyph name="back" size={11} color={() => theme().scheme.onSurface} />
              <Text style={() => ({ fontSize: 10, fontWeight: "700", color: theme().scheme.onSurface })}>
                返回
              </Text>
            </View>
          </Show>
          <Show when={() => Boolean(props.showPercentage)}>
            <Chip variant="assist" label={`${progressPct}%`} />
          </Show>
        </View>

        <Show when={() => danmakuOn}>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Chip variant="assist" label="#白面鸮" />
            <Chip variant="assist" label="构图好棒" />
          </View>
        </Show>
      </View>

      <Card
        variant="filled"
        radius={14}
        containerColor={theme().scheme.surfaceContainerLow}
      >
        <View
          style={{
            paddingHorizontal: 8,
            paddingVertical: 6,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 6,
          }}
        >
          <Chip variant="assist" label="作者·推荐" />
          <View style={{ flexDirection: "row", gap: 6 }}>
            <Chip variant="assist" label="阅读" />
            <Chip variant="assist" label="更多" />
          </View>
        </View>
      </Card>
    </View>
  );
}

export function Tree__LiveDetailToolbarPreview_build(
  props: LiveDetailToolbarPreviewProps,
) {
  return <LiveDetailToolbarPreview {...props} />;
}
