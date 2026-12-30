// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_detail_artwork_transition.dart

import { Show, Text, View } from "nsh";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";

export interface PtiloDetailArtworkTransitionCanvasProps {
  readonly artworkKey: string;
  readonly direction?: number;
  readonly canSwipePrevious?: boolean;
  readonly canSwipeNext?: boolean;
  readonly onSwipePrevious?: () => void;
  readonly onSwipeNext?: () => void;
  readonly children?: unknown;
}

export function PtiloDetailArtworkTransitionCanvas(
  props: PtiloDetailArtworkTransitionCanvasProps,
) {
  const theme = useVenireExpressiveTheme();
  const hasPrev = () =>
    Boolean(props.canSwipePrevious && props.onSwipePrevious);
  const hasNext = () => Boolean(props.canSwipeNext && props.onSwipeNext);

  return (
    <View
      style={() => ({
        flex: 1,
        position: "relative",
        borderRadius: 24,
        overflow: "hidden",
        backgroundColor: theme().scheme.surfaceContainer,
      })}
    >
      <View style={{ flex: 1 }}>{props.children as any}</View>

      <Show when={hasPrev}>
        <View
          onClick={() => props.onSwipePrevious?.()}
          style={() => ({
            cursor: "pointer",
            position: "absolute",
            left: 10,
            top: "50%",
            width: 34,
            height: 34,
            borderRadius: 999,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: theme().scheme.surfaceContainerHigh,
            borderWidth: 1,
            borderColor: theme().scheme.outlineVariant,
          })}
        >
          <DetailGlyph
            name="back"
            size={16}
            color={() => theme().scheme.onSurface}
          />
        </View>
      </Show>

      <Show when={hasNext}>
        <View
          onClick={() => props.onSwipeNext?.()}
          style={() => ({
            cursor: "pointer",
            position: "absolute",
            right: 10,
            top: "50%",
            width: 34,
            height: 34,
            borderRadius: 999,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: theme().scheme.surfaceContainerHigh,
            borderWidth: 1,
            borderColor: theme().scheme.outlineVariant,
          })}
        >
          <DetailGlyph
            name="chevronRight"
            size={16}
            color={() => theme().scheme.onSurface}
          />
        </View>
      </Show>
    </View>
  );
}

export interface PtiloDetailBentoCardTransitionProps {
  readonly artworkKey: string;
  readonly direction?: number;
  readonly staggerIndex?: number;
  readonly children?: unknown;
}

export function PtiloDetailBentoCardTransition(
  props: PtiloDetailBentoCardTransitionProps,
) {
  return <View style={{ width: "100%" }}>{props.children as any}</View>;
}

export function Tree__PtiloDetailArtworkTransitionCanvasState_didUpdateWidget(
  props: PtiloDetailArtworkTransitionCanvasProps,
) {
  return (
    <Show when={() => Boolean(props.artworkKey)}>
      <Text style={{ fontSize: 11 }}>{props.artworkKey}</Text>
    </Show>
  );
}

export function Tree__PtiloDetailArtworkTransitionCanvasState_build(
  props: PtiloDetailArtworkTransitionCanvasProps,
) {
  return <PtiloDetailArtworkTransitionCanvas {...props} />;
}

export function Tree_PtiloDetailBentoCardTransition_build(
  props: PtiloDetailBentoCardTransitionProps,
) {
  return <PtiloDetailBentoCardTransition {...props} />;
}
