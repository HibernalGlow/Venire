// Adapter for `_VideoPreview` (`telegram_video.dart:29-95`).
// Reuses `nsh-m3@0.3.3` `Button` with dynamic semantic theme tokens and full accessibility.
import { View } from "nsh";
import { Button } from "nsh-m3";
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
    if (props.spoiler) return "剧透内容";
    return `播放${formatTelegramDuration(props.durationMs)}`;
  };

  const alignBottom = () => !!props.hasCover && !props.spoiler;

  return (
    <View
      testID={props.testID ?? "tg_video_preview"}
      accessibilityLabel={props.spoiler ? "剧透视频预览" : `视频预览：${label()}`}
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
      <Button
        testID="tg_video_play_btn"
        variant="tonal"
        size="small"
        label={label()}
        accessibilityLabel={props.spoiler ? "查看剧透视频内容" : `播放视频${formatTelegramDuration(props.durationMs)}`}
        onPress={() => props.onOpen?.()}
      />
    </View>
  );
}
