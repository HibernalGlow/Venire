// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_context_menu_and_ugoira.dart

import { Show, Text, View, signal } from "nsh";
import { Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";

export interface SceneContextMenuAction {
  readonly id: string;
  readonly label: string;
  readonly onPress?: () => void;
}

export interface PtiloSceneContextMenuRegionProps {
  readonly title?: string;
  readonly bookmarked?: boolean;
  readonly isKept?: boolean;
  readonly isWatchLater?: boolean;
  readonly menuOpen?: boolean;
  readonly onToggleBookmark?: () => void;
  readonly onToggleKeep?: () => void;
  readonly onToggleWatchLater?: () => void;
  readonly onOpenDetail?: () => void;
  readonly onOpenArtist?: () => void;
  readonly onQuickDownload?: () => void;
  readonly onCopyLink?: () => void;
  readonly onMuteWork?: () => void;
  readonly onShowMenu?: () => void;
  readonly onCloseMenu?: () => void;
  readonly children?: unknown;
}

export function PtiloSceneContextMenuSheet(
  props: PtiloSceneContextMenuRegionProps,
) {
  const theme = useVenireExpressiveTheme();
  const actions = (): SceneContextMenuAction[] => {
    const list: SceneContextMenuAction[] = [];
    if (props.onOpenDetail) {
      list.push({ id: "detail", label: "查看详情", onPress: props.onOpenDetail });
    }
    if (props.onToggleBookmark) {
      list.push({
        id: "bookmark",
        label: props.bookmarked ? "取消收藏" : "加入收藏",
        onPress: props.onToggleBookmark,
      });
    }
    if (props.onToggleKeep) {
      list.push({
        id: "keep",
        label: props.isKept ? "移出本地 Keep" : "加入本地 Keep",
        onPress: props.onToggleKeep,
      });
    }
    if (props.onToggleWatchLater) {
      list.push({
        id: "watch_later",
        label: props.isWatchLater ? "已加入稍后看" : "稍后观看",
        onPress: props.onToggleWatchLater,
      });
    }
    if (props.onOpenArtist) {
      list.push({
        id: "artist",
        label: "打开画师工作区",
        onPress: props.onOpenArtist,
      });
    }
    if (props.onQuickDownload) {
      list.push({
        id: "download",
        label: "下载原图",
        onPress: props.onQuickDownload,
      });
    }
    if (props.onCopyLink) {
      list.push({
        id: "copy_link",
        label: "复制作品链接",
        onPress: props.onCopyLink,
      });
    }
    if (props.onMuteWork) {
      list.push({
        id: "mute",
        label: "屏蔽该作品",
        onPress: props.onMuteWork,
      });
    }
    return list;
  };

  return (
    <Card variant="elevated">
      <View style={{ padding: 8, minWidth: 180, gap: 2 }}>
        {actions().map((action) => (
            <View
              onClick={() => {
                action.onPress?.();
                props.onCloseMenu?.();
              }}
              style={{
                cursor: "pointer",
                paddingHorizontal: 12,
                paddingVertical: 8,
                borderRadius: 10,
              }}
            >
              <Text
                style={() => ({
                  fontSize: 13,
                  fontWeight: "600",
                  color: theme().scheme.onSurface,
                })}
              >
                {action.label}
              </Text>
            </View>
        ))}
      </View>
    </Card>
  );
}

export function PtiloSceneContextMenuRegion(
  props: PtiloSceneContextMenuRegionProps,
) {
  return (
    <View style={{ position: "relative" }}>
      <View
        onLongPress={() => props.onShowMenu?.()}
        style={{ cursor: "pointer", width: "100%" }}
      >
        {props.children as any}
      </View>
      <Show when={() => Boolean(props.menuOpen)}>
        <View style={{ position: "absolute", right: 8, top: 8 }}>
          <PtiloSceneContextMenuSheet {...props} />
        </View>
      </Show>
    </View>
  );
}

export interface PtiloUgoiraControlsOverlayProps {
  readonly frameCount: number;
  readonly currentFrame?: number;
  readonly playing?: boolean;
  readonly speed?: number;
  readonly overlay?: boolean;
  readonly onFrameChanged?: (frame: number) => void;
  readonly onPlayingChanged?: (playing: boolean) => void;
  readonly onSpeedChanged?: (speed: number) => void;
}

export function PtiloUgoiraControlsOverlay(
  props: PtiloUgoiraControlsOverlayProps,
) {
  const theme = useVenireExpressiveTheme();
  const localPlaying = signal(props.playing ?? true);
  const localSpeed = signal(props.speed ?? 1.0);
  const localFrame = signal(props.currentFrame ?? 0);

  const isPlaying = () =>
    props.onPlayingChanged ? Boolean(props.playing) : localPlaying();
  const speed = () => props.speed ?? localSpeed();
  const frame = () => props.currentFrame ?? localFrame();
  const safeTotal = () => Math.max(1, props.frameCount);

  const togglePlay = () => {
    const next = !isPlaying();
    if (!props.onPlayingChanged) localPlaying.set(next);
    props.onPlayingChanged?.(next);
  };

  const cycleSpeed = () => {
    const next = speed() >= 2 ? 0.5 : speed() + 0.5;
    if (props.speed === undefined) localSpeed.set(next);
    props.onSpeedChanged?.(next);
  };

  const stepFrame = (delta: number) => {
    const next = Math.max(0, Math.min(safeTotal() - 1, frame() + delta));
    if (props.currentFrame === undefined) localFrame.set(next);
    props.onFrameChanged?.(next);
  };

  return (
    <View
      style={() => ({
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderRadius: 999,
        backgroundColor: theme().scheme.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: theme().scheme.outlineVariant,
      })}
    >
      <View
        onClick={togglePlay}
        style={() => ({
          cursor: "pointer",
          paddingHorizontal: 10,
          paddingVertical: 4,
          borderRadius: 999,
          backgroundColor: theme().scheme.primaryContainer,
        })}
      >
        <Text
          style={() => ({
            fontSize: 12,
            fontWeight: "700",
            color: theme().scheme.onPrimaryContainer,
          })}
        >
          {isPlaying() ? "暂停" : "播放"}
        </Text>
      </View>

      <View onClick={() => stepFrame(-1)} style={{ cursor: "pointer", padding: 4 }}>
        <DetailGlyph
          name="back"
          size={14}
          color={() => theme().scheme.onSurfaceVariant}
        />
      </View>

      <Text
        style={() => ({
          fontSize: 12,
          fontWeight: "700",
          color: theme().scheme.onSurface,
        })}
      >
        {`${frame() + 1} / ${safeTotal()}`}
      </Text>

      <View onClick={() => stepFrame(1)} style={{ cursor: "pointer", padding: 4 }}>
        <DetailGlyph
          name="chevronRight"
          size={14}
          color={() => theme().scheme.onSurfaceVariant}
        />
      </View>

      <View
        onClick={cycleSpeed}
        style={() => ({
          cursor: "pointer",
          paddingHorizontal: 9,
          paddingVertical: 4,
          borderRadius: 999,
          backgroundColor: theme().scheme.secondaryContainer,
        })}
      >
        <Text
          style={() => ({
            fontSize: 12,
            fontWeight: "700",
            color: theme().scheme.onSecondaryContainer,
          })}
        >
          {`${speed().toFixed(1)}×`}
        </Text>
      </View>
    </View>
  );
}

export function Tree__PtiloSceneContextMenuRegionState__showMenu(
  props: PtiloSceneContextMenuRegionProps,
) {
  return <PtiloSceneContextMenuSheet {...props} />;
}

export function Tree__PtiloSceneContextMenuRegionState_build(
  props: PtiloSceneContextMenuRegionProps,
) {
  return <PtiloSceneContextMenuRegion {...props} />;
}

export function Tree__PtiloUgoiraControlsOverlayState_build(
  props: PtiloUgoiraControlsOverlayProps,
) {
  return <PtiloUgoiraControlsOverlay {...props} />;
}
