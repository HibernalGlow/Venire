// Standalone adapter for `_MessageImage` placeholder states (`telegram_image.dart`).
// Covers spoiler, loading, failed+retry (single-shot), and ready surface.
import { Text, View } from "nsh";
import { clampTelegramAspectRatio } from "./telegram_formatters";
import type { TelegramUiScheme } from "./telegram_tokens";

export type TelegramMediaState = "loading" | "ready" | "error" | "spoiler";

export interface TelegramMessageImagePlaceholderProps {
  readonly testID?: string;
  readonly state: () => TelegramMediaState;
  readonly width?: number;
  readonly height?: number;
  readonly maxDisplayWidth?: number;
  readonly maxDisplayHeight?: number;
  readonly label?: string;
  readonly scheme: () => TelegramUiScheme;
  readonly onOpen?: () => void;
  readonly onRetry?: () => void;
}

export function TelegramMessageImagePlaceholder(props: TelegramMessageImagePlaceholderProps) {
  const box = () => {
    const maxW = props.maxDisplayWidth ?? 480;
    const maxH = props.maxDisplayHeight ?? 380;
    const ratio = clampTelegramAspectRatio(props.width, props.height, 1.4);
    let w = maxW;
    let h = w / ratio;
    if (h > maxH) {
      h = maxH;
      w = h * ratio;
    }
    return { w: Math.round(w), h: Math.round(h) };
  };

  return (
    <View
      testID={props.testID ?? "tg_image_placeholder"}
      style={{
        width: box().w,
        height: box().h,
        borderRadius: 12,
        overflow: "hidden",
        backgroundColor: props.scheme().surfaceHigh,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <If when={props.state() === "spoiler"}>
        <View
          testID="tg_image_spoiler_btn"
          role="button"
          accessibilityLabel="查看剧透内容"
          onPress={() => props.onOpen?.()}
          style={{
            paddingHorizontal: 14,
            paddingVertical: 8,
            borderRadius: 999,
            backgroundColor: props.scheme().secondaryContainer,
          }}
        >
          <Text style={{ fontSize: 12, fontWeight: "600", color: props.scheme().onSecondaryContainer }}>
            {"查看剧透内容"}
          </Text>
        </View>
      </If>
      <If when={props.state() === "error"}>
        <View
          testID="tg_image_retry_btn"
          role="button"
          accessibilityLabel="图片加载失败 · 重试"
          onPress={() => props.onRetry?.()}
          style={{
            paddingHorizontal: 14,
            paddingVertical: 8,
            borderRadius: 999,
            backgroundColor: props.scheme().surfaceHighest,
          }}
        >
          <Text style={{ fontSize: 12, fontWeight: "600", color: props.scheme().error }}>
            {"图片加载失败 · 重试"}
          </Text>
        </View>
      </If>
      <If when={props.state() === "loading"}>
        <Text style={{ fontSize: 12, color: props.scheme().onSurfaceVariant }}>{"加载中…"}</Text>
      </If>
      <If when={props.state() === "ready"}>
        <View
          role={props.onOpen ? "button" : undefined}
          onPress={props.onOpen ? () => props.onOpen?.() : undefined}
          style={{
            flex: 1,
            width: "100%",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: props.scheme().surfaceContainer,
          }}
        >
          <Text style={{ fontSize: 12, color: props.scheme().onSurfaceVariant }}>
            {props.label ?? "图片"}
          </Text>
        </View>
      </If>
    </View>
  );
}
