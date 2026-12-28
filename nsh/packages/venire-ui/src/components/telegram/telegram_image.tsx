// Rewritten NSH TSX implementation of vendor/ptilo/flutter/lib/features/telegram/telegram_image.dart
import { Image, signal, Text, View, type ImageAsset } from "nsh";
import { Button, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface TelegramMessageImageProps {
  readonly src?: string | ImageAsset | null;
  readonly alt?: string;
  readonly spoiler?: boolean;
  readonly full?: boolean;
  readonly width?: number;
  readonly height?: number;
  readonly failed?: boolean;
  readonly onRetry?: () => void;
  readonly onPress?: () => void;
}

export function Tree__MessageImageState__retry(props: TelegramMessageImageProps = {}) {
  const themeState = useVenireExpressiveTheme();
  return (
    <Card
      testID="telegram-image-retry"
      variant="outlined"
      shape="large"
      containerColor="surfaceContainerHigh"
    >
      <View
        class="flex-col items-center justify-center"
        style={{
          padding: 16,
          gap: 8,
          minHeight: props.height ? Math.min(props.height, 140) : 110,
        }}
      >
        <Text style={{ fontSize: 12, color: themeState().colors.onSurfaceVariant }}>
          图片加载失败
        </Text>
        <Button
          variant="tonal"
          size="extraSmall"
          accessibilityLabel="重试加载图片"
          label="重试"
          onPress={props.onRetry}
        />
      </View>
    </Card>
  );
}

export function Tree__MessageImageState__content(props: TelegramMessageImageProps = {}) {
  const themeState = useVenireExpressiveTheme();
  const revealed = signal(false);
  const hidden = () => Boolean(props.spoiler) && !props.full && !revealed();

  if (hidden()) {
    return (
      <Card
        testID="telegram-image-spoiler"
        variant="filled"
        shape="large"
        containerColor="surfaceContainerHighest"
      >
        <View
          role="button"
          accessibilityLabel="剧透遮罩，点击显示图片"
          onPress={() => revealed.set(true)}
          class="items-center justify-center"
          style={{
            padding: 20,
            minHeight: props.height ? Math.min(props.height, 160) : 120,
            cursor: "pointer",
          }}
        >
          <Text style={{ fontSize: 12, fontWeight: "700", color: themeState().colors.onSurface }}>
            剧透图片 · 点击查看
          </Text>
        </View>
      </Card>
    );
  }

  if (!props.src) {
    return <Tree__MessageImageState__retry {...props} />;
  }

  return (
    <View
      testID="telegram-image-content"
      role={props.onPress ? "button" : undefined}
      accessibilityLabel={props.alt ?? "Telegram 图片"}
      onPress={props.onPress}
      style={{
        width: props.width,
        height: props.height,
        borderRadius: 12,
        overflow: "hidden",
        backgroundColor: themeState().colors.surfaceContainerHigh,
        cursor: props.onPress ? "pointer" : "default",
      }}
    >
      <Image
        src={props.src}
        style={{ width: "100%", height: "100%", objectFit: props.full ? "contain" : "cover" }}
      />
    </View>
  );
}

export function Tree__MessageImageState_build(props: TelegramMessageImageProps = {}) {
  if (props.failed) {
    return <Tree__MessageImageState__retry {...props} />;
  }
  return <Tree__MessageImageState__content {...props} />;
}
