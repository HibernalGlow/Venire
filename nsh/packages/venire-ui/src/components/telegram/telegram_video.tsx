// Rewritten NSH TSX implementation of vendor/ptilo/flutter/lib/features/telegram/telegram_video.dart
import { Image, Text, View, type ImageAsset } from "nsh";
import { Badge, Button, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface TelegramVideoPreviewProps {
  readonly thumbnail?: string | ImageAsset | null;
  readonly durationLabel?: string;
  readonly resolutionLabel?: string;
  readonly failed?: boolean;
  readonly onPlay?: () => void;
  readonly onRetry?: () => void;
}

export function Tree__VideoPreview_build(props: TelegramVideoPreviewProps = {}) {
  const themeState = useVenireExpressiveTheme();

  return (
    <Card
      testID="telegram-video-preview"
      variant="filled"
      shape="large"
      containerColor="surfaceContainerHigh"
    >
      <View
        role="button"
        accessibilityLabel={props.durationLabel ? `播放视频 ${props.durationLabel}` : "播放视频"}
        onPress={props.onPlay}
        style={{
          position: "relative",
          minHeight: 140,
          overflow: "hidden",
          alignItems: "center",
          justifyContent: "center",
          cursor: props.onPlay ? "pointer" : "default",
        }}
      >
        {props.thumbnail ? (
          <Image
            src={props.thumbnail}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
            }}
          />
        ) : null}
        <View
          style={{
            paddingHorizontal: 14,
            paddingVertical: 8,
            borderRadius: 999,
            backgroundColor: themeState().colors.primaryContainer,
          }}
        >
          <Text
            style={{
              fontSize: 12,
              fontWeight: "800",
              color: themeState().colors.onPrimaryContainer,
            }}
          >
            播放
          </Text>
        </View>
        {props.durationLabel || props.resolutionLabel ? (
          <View
            class="flex-row items-center"
            style={{ position: "absolute", left: 8, bottom: 8, gap: 4 }}
          >
            {props.durationLabel ? (
              <Badge
                inline={true}
                label={props.durationLabel}
                containerColor="inverseSurface"
                contentColor="inverseOnSurface"
              />
            ) : null}
            {props.resolutionLabel ? (
              <Badge
                inline={true}
                label={props.resolutionLabel}
                containerColor="secondaryContainer"
                contentColor="onSecondaryContainer"
              />
            ) : null}
          </View>
        ) : null}
      </View>
    </Card>
  );
}

export function Tree__MessageVideoState_build(props: TelegramVideoPreviewProps = {}) {
  const themeState = useVenireExpressiveTheme();
  if (props.failed) {
    return (
      <Card
        testID="telegram-video-error"
        variant="outlined"
        shape="large"
        containerColor="surfaceContainerHigh"
      >
        <View class="flex-col items-center justify-center" style={{ padding: 16, gap: 8 }}>
          <Text style={{ fontSize: 12, color: themeState().colors.onSurfaceVariant }}>
            视频加载失败
          </Text>
          <Button
            variant="tonal"
            size="extraSmall"
            accessibilityLabel="重试加载视频"
            label="重试"
            onPress={props.onRetry}
          />
        </View>
      </Card>
    );
  }
  return <Tree__VideoPreview_build {...props} />;
}
