// Standalone adapter for `_VideoPreview` (`telegram_video.dart:29-95`).
import { Text, View } from "nsh";
import { clampTelegramAspectRatio, formatTelegramDuration } from "./telegram_formatters";
import type { TelegramUiScheme } from "./telegram_tokens";

export interface TelegramVideoPreviewPlaceholderProps {
  readonly testID?: string;
  readonly width?: number;
  readonly height?: number;
  readonly maxDisplayWidth?: number;
  readonly maxDisplayHeight?: number;
  readonly durationMs?: number | null;
  readonly spoiler?: boolean;
  readonly hasCover?: boolean;
  readonly scheme: () => TelegramUiScheme;
  readonly onOpen?: () => void;
}

export function TelegramVideoPreviewPlaceholder(props: TelegramVideoPreviewPlaceholderProps) {
  const box = () => {
    const maxW = props.maxDisplayWidth ?? 480;
    const maxH = props.maxDisplayHeight ?? 380;
    const ratio = clampTelegramAspectRatio(props.width, props.height, 16 / 9);
    let w = maxW;
    let h = w / ratio;
    if (h > maxH) {
      h = maxH;
      w = h * ratio;
    }
    return { w: Math.round(w), h: Math.round(h) };
  };

  const label = () => {
    if (props.spoiler) return "查看剧透内容";
    return `播放视频${formatTelegramDuration(props.durationMs)}`;
  };

  const alignBottom = () => !!props.hasCover && !props.spoiler;

  return (
    <View
      testID={props.testID ?? "tg_video_preview"}
      style={{
        width: box().w,
        height: box().h,
        borderRadius: 12,
        overflow: "hidden",
        backgroundColor: props.scheme().surfaceHighest,
        padding: 8,
        alignItems: "center",
        justifyContent: alignBottom() ? "flex-end" : "center",
      }}
    >
      <View
        testID="tg_video_play_btn"
        role="button"
        accessibilityLabel={label()}
        onPress={() => props.onOpen?.()}
        style={{
          paddingHorizontal: 14,
          paddingVertical: 7,
          borderRadius: 999,
          backgroundColor: props.scheme().secondaryContainer,
        }}
      >
        <Text
          style={{
            fontSize: 12,
            fontWeight: "600",
            color: props.scheme().onSecondaryContainer,
          }}
        >
          {label()}
        </Text>
      </View>
    </View>
  );
}
