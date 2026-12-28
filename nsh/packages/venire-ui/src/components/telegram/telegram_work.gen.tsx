// Rewritten NSH TSX implementation of vendor/ptilo/flutter/lib/features/telegram/telegram_work.dart
import { Scroll, Text, View, type ImageAsset } from "nsh";
import { Badge, Button, Card, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { Tree__MessageImageState_build } from "./telegram_image.gen";
import { Tree__MessageVideoState_build } from "./telegram_video.gen";

export interface TelegramWorkItem {
  readonly id: string;
  readonly chatId: string;
  readonly title: string;
  readonly author?: string;
  readonly timestamp?: string;
  readonly caption?: string;
  readonly mediaType: "image" | "video" | "text";
  readonly src?: string | ImageAsset | null;
  readonly thumbnail?: string | ImageAsset | null;
  readonly spoiler?: boolean;
  readonly durationLabel?: string;
  readonly tags?: readonly string[];
}

export interface TelegramWorkDetailProps {
  readonly work?: TelegramWorkItem | null;
  readonly onOpenInReader?: (work: TelegramWorkItem) => void;
  readonly onDownload?: (work: TelegramWorkItem) => void;
  readonly onClose?: () => void;
}

export function Tree__buildTelegramLiveMedia(props: {
  readonly work?: TelegramWorkItem | null;
  readonly full?: boolean;
  readonly onRetry?: () => void;
  readonly onPlay?: () => void;
} = {}) {
  const work = props.work;
  if (!work) return null;
  if (work.mediaType === "video") {
    return (
      <Tree__MessageVideoState_build
        thumbnail={work.thumbnail ?? work.src}
        durationLabel={work.durationLabel}
        onPlay={props.onPlay}
        onRetry={props.onRetry}
      />
    );
  }
  if (work.mediaType === "image") {
    return (
      <Tree__MessageImageState_build
        src={work.src}
        alt={work.title}
        spoiler={work.spoiler}
        full={props.full}
        onRetry={props.onRetry}
      />
    );
  }
  return null;
}

export function Tree__WorkDetailPaneState__metadata(props: {
  readonly work?: TelegramWorkItem | null;
} = {}) {
  const themeState = useVenireExpressiveTheme();
  const work = props.work;
  if (!work) return null;

  return (
    <Card variant="outlined" shape="large" containerColor="surfaceContainerLow">
      <View class="flex-col" style={{ padding: 12, gap: 8 }}>
        <Text style={{ fontSize: 15, fontWeight: "800", color: themeState().colors.onSurface }}>
          {work.title}
        </Text>
        <View class="flex-row flex-wrap items-center" style={{ gap: 6 }}>
          {work.author ? (
            <Badge
              inline={true}
              label={work.author}
              containerColor="secondaryContainer"
              contentColor="onSecondaryContainer"
            />
          ) : null}
          {work.timestamp ? (
            <Text style={{ fontSize: 11, color: themeState().colors.onSurfaceVariant }}>
              {work.timestamp}
            </Text>
          ) : null}
        </View>
        {work.caption ? (
          <>
            <Divider />
            <Text style={{ fontSize: 12.5, color: themeState().colors.onSurface }}>
              {work.caption}
            </Text>
          </>
        ) : null}
        {(work.tags?.length ?? 0) > 0 ? (
          <View class="flex-row flex-wrap" style={{ gap: 4 }}>
            {work.tags!.map((tag) => (
              <Badge
                inline={true}
                label={`#${tag}`}
                containerColor="surfaceContainerHighest"
                contentColor="onSurfaceVariant"
              />
            ))}
          </View>
        ) : null}
      </View>
    </Card>
  );
}

export function Tree__WorkDetailPaneState_build(props: TelegramWorkDetailProps = {}) {
  const themeState = useVenireExpressiveTheme();
  const work = props.work;

  if (!work) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24 }}>
        <Text style={{ fontSize: 13, color: themeState().colors.onSurfaceVariant }}>
          未选择 Telegram 作品
        </Text>
      </View>
    );
  }

  return (
    <Scroll style={{ flex: 1, backgroundColor: themeState().colors.surface }}>
      <View testID="telegram-work-detail-pane" class="flex-col" style={{ padding: 14, gap: 12 }}>
        <Tree__buildTelegramLiveMedia work={work} full={true} />
        <Tree__WorkDetailPaneState__metadata work={work} />
        <View class="flex-row flex-wrap items-center justify-end" style={{ gap: 8 }}>
          {props.onDownload ? (
            <Button
              variant="outlined"
              size="small"
              accessibilityLabel="下载媒体"
              label="下载"
              onPress={() => props.onDownload?.(work)}
            />
          ) : null}
          {props.onOpenInReader ? (
            <Button
              variant="tonal"
              size="small"
              accessibilityLabel="在阅读器中打开"
              label="在阅读器打开"
              onPress={() => props.onOpenInReader?.(work)}
            />
          ) : null}
          {props.onClose ? (
            <Button
              variant="text"
              size="small"
              accessibilityLabel="关闭详情"
              label="关闭"
              onPress={props.onClose}
            />
          ) : null}
        </View>
      </View>
    </Scroll>
  );
}
