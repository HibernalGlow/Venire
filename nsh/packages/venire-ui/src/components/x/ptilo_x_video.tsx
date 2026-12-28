// Rewrite of vendor/ptilo/flutter/lib/features/x/ptilo_x_video.dart
import { signal, Text, View, type VNode } from "nsh";
import { Badge, Button, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface XVideoSurfaceProps {
  readonly playbackUrl?: string;
  readonly postId?: string;
  readonly pageIndex?: number;
  readonly compactControls?: boolean;
  readonly buffering?: boolean;
  readonly errorMessage?: string | null;
  readonly onPlayToggle?: (playing: boolean) => void;
  readonly onRetry?: () => void;
  readonly onFullscreenToggle?: () => void;
}

/**
 * Isolated X video playback surface (keeps playback progress/history private to X).
 */
export function Tree__buildXVideoSurface(
  props: XVideoSurfaceProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const playing = signal(false);
  const postId = props.postId ?? "unknown";
  const pageIndex = props.pageIndex ?? 0;

  return (
    <Card
      testID={`x_detail_video_${postId}_${pageIndex}`}
      variant="filled"
      shape="large"
      containerColor="surfaceContainerHigh"
      accessibilityLabel={`X 视频播放区，帖子 ${postId}`}
      style={{
        width: "100%",
        padding: props.compactControls ? 12 : 16,
        rowGap: 10,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 8,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
          <Badge
            inline
            accessibilityLabel={props.buffering ? "视频缓冲中" : playing() ? "正在播放" : "已暂停"}
            label={props.errorMessage ? "播放失败" : props.buffering ? "缓冲中" : playing() ? "播放中" : "已暂停"}
            containerColor={props.errorMessage ? "errorContainer" : "primaryContainer"}
            contentColor={props.errorMessage ? "onErrorContainer" : "onPrimaryContainer"}
          />
          <Text style={{ fontSize: 12, color: scheme().onSurfaceVariant }}>
            {`X · #${postId} · P${pageIndex + 1}`}
          </Text>
        </View>
        {props.onFullscreenToggle ? (
          <Button
            testID={`x_video_fullscreen_${postId}`}
            variant="text"
            size="extraSmall"
            label="全屏"
            accessibilityLabel="切换视频全屏"
            onPress={props.onFullscreenToggle}
          />
        ) : null}
      </View>

      {props.errorMessage ? (
        <View style={{ rowGap: 6 }}>
          <Text style={{ fontSize: 12.5, color: scheme().error }}>
            {props.errorMessage}
          </Text>
          {props.onRetry ? (
            <Button
              testID={`x_video_retry_${postId}`}
              variant="tonal"
              size="extraSmall"
              label="重试播放"
              accessibilityLabel="重试播放 X 视频"
              onPress={props.onRetry}
            />
          ) : null}
        </View>
      ) : (
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
          <Button
            testID={`x_video_play_toggle_${postId}`}
            variant="filled"
            size="small"
            label={playing() ? "暂停" : "播放"}
            accessibilityLabel={playing() ? "暂停视频" : "播放视频"}
            onPress={() => {
              const next = !playing();
              playing.set(next);
              props.onPlayToggle?.(next);
            }}
          />
          <Text
            style={{
              fontSize: 11.5,
              color: scheme().onSurfaceVariant,
              flexShrink: 1,
              minWidth: 0,
            }}
          >
            {props.playbackUrl ? "独立隐私会话 · 不写入全局播放历史" : "等待媒体播放地址"}
          </Text>
        </View>
      )}
    </Card>
  );
}
