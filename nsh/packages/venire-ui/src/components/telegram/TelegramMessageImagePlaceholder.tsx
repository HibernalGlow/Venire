// Adapter for `_MessageImage` placeholder states (`telegram_image.dart`).
// Reuses `nsh-m3@0.3.3` `Button` & `LoadingIndicator` with dynamic semantic theme tokens.
import { Text, View } from "nsh";
import { Button, LoadingIndicator } from "nsh-m3";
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

  const readyLabel = () => props.label ?? "图片";

  return (
    <View
      testID={props.testID ?? "tg_image_placeholder"}
      accessibilityLabel={`Telegram 图片占位：${readyLabel()}`}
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
        <Button
          testID="tg_image_spoiler_btn"
          variant="tonal"
          size="small"
          label="查看剧透内容"
          accessibilityLabel="查看剧透内容"
          onPress={() => props.onOpen?.()}
        />
      </If>
      <If when={props.state() === "error"}>
        <Button
          testID="tg_image_retry_btn"
          variant="tonal"
          size="small"
          label="图片加载失败 · 重试"
          accessibilityLabel="图片加载失败，点击重试"
          onPress={() => props.onRetry?.()}
        />
      </If>
      <If when={props.state() === "loading"}>
        <View style={{ alignItems: "center", rowGap: 6 }}>
          <LoadingIndicator size={28} accessibilityLabel="图片加载中" />
          <Text style={{ fontSize: 11.5, color: props.scheme().onSurfaceVariant }}>
            {"加载中…"}
          </Text>
        </View>
      </If>
      <If when={props.state() === "ready"}>
        <View
          role={props.onOpen ? "button" : undefined}
          accessibilityLabel={props.onOpen ? `打开图片：${readyLabel()}` : readyLabel()}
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
            {readyLabel()}
          </Text>
        </View>
      </If>
    </View>
  );
}
