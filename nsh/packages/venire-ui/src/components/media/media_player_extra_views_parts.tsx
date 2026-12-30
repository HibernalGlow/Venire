/**
 * 1:1 NSH TSX parity parts for `flutter/packages/venire_media_player/lib/src/view/`:
 * - `media_history_sheet.dart`: `showMediaHistorySheet`, `MediaHistoryView`
 * - `media_playlist_sheet.dart`: `showMediaPlaylistSheet`, `MediaPlaylistView`
 * - `reader_video_controls_scope.dart`: `ReaderVideoControls`, `ReaderVideoControlsSlot`,
 *   `ReaderVideoControlsHost`, `ReaderVideoControlsScope`
 * - `video_info_sheet.dart`: `showVideoInfoSheet`
 * - `video_surface_portal.dart`: `VideoSurfacePortalController`, `VideoSurfacePortal`,
 *   `VideoSurfacePortalSlot`, `VideoSurfacePortalActivity`
 * - `webview_video_surface.dart`: `WebViewVideoSurface`
 * - `video_control_overlay.dart` helpers: `VideoControlIcons`, `kPlaybackRatePresets`,
 *   `VideoPanelController`
 */

import { ScrollView, Text, View, cleanup, context, signal, type JSX } from "nsh";
import { CircularProgressIndicator, Icon, IconButton, List, ListItem } from "nsh-m3";
import {
  CLOSE,
  DELETE,
  HISTORY,
  MOVIE,
  PLAY_CIRCLE,
} from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import type {
  MediaPlaylistItem,
  VideoMediaTrack,
  VideoMetadata,
} from "./media_player_contracts_parity";
import {
  formatVideoTime,
  type ReaderVideoController,
} from "./media_player_reader_controller_parity";
import type { SubtitleCandidate } from "./media_player_subtitle_parity";

export interface VideoLabels {
  readonly play: string;
  readonly pause: string;
  readonly previousItem: string;
  readonly nextItem: string;
  readonly playerTab: string;
  readonly playlist: string;
  readonly emptyPlaylist: string;
  readonly history: string;
  readonly emptyHistory: string;
  readonly clearHistory: string;
  readonly removeEntry: string;
  readonly completedTag: string;
  readonly speed: string;
  readonly playbackRate: string;
  readonly volume: string;
  readonly muted: string;
  readonly subtitles: string;
  readonly subtitleOff: string;
  readonly audio: string;
  readonly audioOff: string;
  readonly filters: string;
  readonly fullscreen: string;
  readonly pin: string;
  readonly unpin: string;
  readonly more: string;
  readonly loop: string;
  readonly loopSingle: string;
  readonly loopOff: string;
  readonly abLoop: string;
  readonly abClear: string;
  readonly frameStepBackward: string;
  readonly frameStepForward: string;
  readonly screenshot: string;
  readonly seekMode: string;
  readonly audioOnly: string;
  readonly pip: string;
  readonly info: string;
  readonly duration: string;
  readonly position: string;
  readonly size: string;
  readonly rotation: string;
  readonly dar: string;
  readonly fps: string;
  readonly bitrate: string;
  readonly videoCodec: string;
  readonly audioCodec: string;
  readonly avDrift: string;
  readonly loopMode: string;
  readonly abRange: string;
  readonly sidecarSubtitles: string;
  readonly notAvailable: string;
  readonly cannotPlay: string;
  readonly close: string;
}

export const DEFAULT_VIDEO_LABELS: VideoLabels = {
  play: "播放",
  pause: "暂停",
  previousItem: "上一项",
  nextItem: "下一项",
  playerTab: "播放",
  playlist: "播放列表",
  emptyPlaylist: "播放列表为空",
  history: "播放历史",
  emptyHistory: "暂无播放历史",
  clearHistory: "清空历史",
  removeEntry: "移除记录",
  completedTag: "已看完",
  speed: "倍速",
  playbackRate: "播放速度",
  volume: "音量",
  muted: "静音",
  subtitles: "字幕",
  subtitleOff: "关闭字幕",
  audio: "音轨",
  audioOff: "静音轨",
  filters: "画面调节",
  fullscreen: "全屏",
  pin: "固定控制栏",
  unpin: "取消固定",
  more: "更多",
  loop: "列表循环",
  loopSingle: "单集循环",
  loopOff: "关闭循环",
  abLoop: "A-B 循环",
  abClear: "清除 A-B 循环",
  frameStepBackward: "上一帧",
  frameStepForward: "下一帧",
  screenshot: "截图",
  seekMode: "寻址模式",
  audioOnly: "仅音频",
  pip: "画中画",
  info: "视频信息",
  duration: "时长",
  position: "当前位置",
  size: "分辨率",
  rotation: "旋转",
  dar: "像素比",
  fps: "帧率",
  bitrate: "码率",
  videoCodec: "视频编码",
  audioCodec: "音频编码",
  avDrift: "音画偏移",
  loopMode: "循环模式",
  abRange: "A-B 区间",
  sidecarSubtitles: "外挂字幕",
  notAvailable: "—",
  cannotPlay: "无法播放此视频",
  close: "关闭",
};

export interface MediaPlaybackHistoryEntry {
  readonly key: string;
  readonly title: string;
  readonly subtitle?: string | null;
  readonly source: string;
  readonly positionMs: number;
  readonly durationMs: number;
  readonly completed: boolean;
  readonly updatedAtMs: number;
  readonly resumeAtMs?: number | null;
}

export interface VideoControlIcons {
  readonly playPauseBuilder?: (playing: boolean) => JSX.Element;
  readonly skipPrevious?: JSX.Element;
  readonly skipNext?: JSX.Element;
  readonly fullscreen?: JSX.Element;
  readonly pinBuilder?: (pinned: boolean) => JSX.Element;
  readonly more?: JSX.Element;
}

export const kPlaybackRatePresets: readonly number[] = Object.freeze([0.5, 1.0, 1.5, 2.0]);

export class VideoPanelController {
  private readonly owners = new Set<object>();
  private readonly listeners = new Set<(open: boolean) => void>();
  private disposed = false;

  get value(): boolean {
    return this.owners.size > 0;
  }

  addListener(listener: (open: boolean) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  setOpen(owner: object, open: boolean): void {
    if (this.disposed) return;
    if (open) this.owners.add(owner);
    else this.owners.delete(owner);
    const next = this.value;
    for (const fn of [...this.listeners]) fn(next);
  }

  dispose(): void {
    this.disposed = true;
    this.owners.clear();
    this.listeners.clear();
  }
}

export interface MediaHistoryViewProps {
  readonly entries: readonly MediaPlaybackHistoryEntry[];
  readonly onResume: (entry: MediaPlaybackHistoryEntry) => void;
  readonly onRemove?: (entry: MediaPlaybackHistoryEntry) => void;
  readonly onClear?: () => void;
  readonly labels?: Partial<VideoLabels>;
}

export function MediaHistoryView(props: MediaHistoryViewProps): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const labels: VideoLabels = { ...DEFAULT_VIDEO_LABELS, ...props.labels };
  const colors = theme().colors;

  if (props.entries.length === 0) {
    return (
      <View style={{ alignItems: "center", justifyContent: "center", padding: 24 }}>
        <Text style={{ fontSize: 14, color: colors.onSurfaceVariant }}>{labels.emptyHistory}</Text>
      </View>
    );
  }

  return (
    <View style={{ flexShrink: 1, minHeight: 0 }}>
      {props.onClear ? (
        <View style={{ alignItems: "flex-end", paddingBottom: 4 }}>
          <View
            role="button"
            accessibilityLabel={labels.clearHistory}
            onPress={props.onClear}
            style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 }}
          >
            <Text style={{ fontSize: 12, fontWeight: "600", color: colors.primary }}>
              {labels.clearHistory}
            </Text>
          </View>
        </View>
      ) : null}
      <ScrollView testID="venire-media-history" style={{ flexShrink: 1 }}>
        <List variant="standard">
          <>
            {props.entries.map((entry) => {
              const progressText = `${formatVideoTime(entry.positionMs)} / ${formatVideoTime(entry.durationMs)}`;
              const supportingText = entry.completed
                ? `${progressText} · ${labels.completedTag}`
                : progressText;
              return (
                <ListItem
                  headline={entry.title}
                  supportingText={supportingText}
                  overline={entry.subtitle ?? undefined}
                  onPress={() => props.onResume(entry)}
                  leading={<Icon source={HISTORY} size={20} color="onSurfaceVariant" />}
                  trailing={
                    props.onRemove ? (
                      <IconButton
                        variant="standard"
                        size="small"
                        accessibilityLabel={`${labels.removeEntry} ${entry.title}`}
                        onPress={() => props.onRemove?.(entry)}
                      >
                        <Icon source={DELETE} size={18} color="onSurfaceVariant" />
                      </IconButton>
                    ) : undefined
                  }
                />
              );
            })}
          </>
        </List>
      </ScrollView>
    </View>
  );
}

export interface MediaHistorySheetOptions extends MediaHistoryViewProps {
  readonly onClose?: () => void;
}

export function showMediaHistorySheet(options: MediaHistorySheetOptions): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const labels: VideoLabels = { ...DEFAULT_VIDEO_LABELS, ...options.labels };
  const colors = theme().colors;
  return (
    <View
      testID="venire-media-history-sheet"
      style={{
        backgroundColor: colors.surfaceContainerHigh,
        borderRadius: 24,
        borderWidth: 1,
        borderColor: colors.outlineVariant,
        padding: 16,
        gap: 8,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Text style={{ flex: 1, fontSize: 18, fontWeight: "600", color: colors.onSurface }}>
          {labels.history}
        </Text>
        {options.onClear && options.entries.length > 0 ? (
          <View
            role="button"
            accessibilityLabel={labels.clearHistory}
            onPress={() => {
              options.onClose?.();
              options.onClear?.();
            }}
            style={{ paddingHorizontal: 10, paddingVertical: 6 }}
          >
            <Text style={{ fontSize: 12, fontWeight: "600", color: colors.primary }}>
              {labels.clearHistory}
            </Text>
          </View>
        ) : null}
        <IconButton
          variant="standard"
          size="small"
          accessibilityLabel={labels.close}
          onPress={options.onClose}
        >
          <Icon source={CLOSE} size={18} color="onSurfaceVariant" />
        </IconButton>
      </View>
      <MediaHistoryView
        entries={options.entries}
        labels={labels}
        onResume={(entry) => {
          options.onClose?.();
          options.onResume(entry);
        }}
        onRemove={options.onRemove}
      />
    </View>
  );
}

export interface MediaPlaylistViewProps {
  readonly items: readonly MediaPlaylistItem[];
  readonly currentIndex: number;
  readonly onSelected: (index: number) => void;
  readonly labels?: Partial<VideoLabels>;
}

export function MediaPlaylistView(props: MediaPlaylistViewProps): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const labels: VideoLabels = { ...DEFAULT_VIDEO_LABELS, ...props.labels };
  const colors = theme().colors;

  if (props.items.length === 0) {
    return (
      <View style={{ alignItems: "center", justifyContent: "center", padding: 24 }}>
        <Text style={{ fontSize: 14, color: colors.onSurfaceVariant }}>{labels.emptyPlaylist}</Text>
      </View>
    );
  }

  return (
    <ScrollView testID="venire-media-playlist" style={{ flexShrink: 1 }}>
      <List variant="standard">
        <>
          {props.items.map((item, index) => {
            const selected = index === props.currentIndex;
            const trailingText = item.duration != null ? formatVideoTime(item.duration) : undefined;
            return (
              <ListItem
                headline={item.title}
                supportingText={item.subtitle ?? undefined}
                trailingText={trailingText}
                selected={selected}
                onPress={() => props.onSelected(index)}
                leading={
                  <Icon
                    source={selected ? PLAY_CIRCLE : MOVIE}
                    size={20}
                    color={selected ? "primary" : "onSurfaceVariant"}
                  />
                }
              />
            );
          })}
        </>
      </List>
    </ScrollView>
  );
}

export interface MediaPlaylistSheetOptions extends MediaPlaylistViewProps {
  readonly onClose?: () => void;
}

export function showMediaPlaylistSheet(options: MediaPlaylistSheetOptions): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const labels: VideoLabels = { ...DEFAULT_VIDEO_LABELS, ...options.labels };
  const colors = theme().colors;
  return (
    <View
      testID="venire-media-playlist-sheet"
      style={{
        backgroundColor: colors.surfaceContainerHigh,
        borderRadius: 24,
        borderWidth: 1,
        borderColor: colors.outlineVariant,
        padding: 16,
        gap: 8,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Text style={{ flex: 1, fontSize: 18, fontWeight: "600", color: colors.onSurface }}>
          {labels.playlist}
        </Text>
        <IconButton
          variant="standard"
          size="small"
          accessibilityLabel={labels.close}
          onPress={options.onClose}
        >
          <Icon source={CLOSE} size={18} color="onSurfaceVariant" />
        </IconButton>
      </View>
      <MediaPlaylistView
        items={options.items}
        currentIndex={options.currentIndex}
        labels={labels}
        onSelected={(index) => {
          options.onClose?.();
          options.onSelected(index);
        }}
      />
    </View>
  );
}

export interface VideoInfoSheetOptions {
  readonly controller: ReaderVideoController;
  readonly labels?: Partial<VideoLabels>;
  readonly sidecars?: readonly SubtitleCandidate[];
  readonly driftMs?: number | null;
  readonly onClose?: () => void;
}

export function showVideoInfoSheet(options: VideoInfoSheetOptions): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const labels: VideoLabels = { ...DEFAULT_VIDEO_LABELS, ...options.labels };
  const colors = theme().colors;
  const snapshot = options.controller.snapshot;
  const metadata: VideoMetadata | undefined = options.controller.transport?.metadata;
  const orDash = (v?: string | null) => (v && v.length > 0 ? v : labels.notAvailable);
  const rows: Array<readonly [string, string]> = [
    [labels.duration, formatVideoTime(snapshot.durationMs)],
    [labels.position, formatVideoTime(snapshot.currentTimeMs)],
    [
      labels.size,
      metadata && metadata.width > 0 ? `${metadata.width}×${metadata.height}` : labels.notAvailable,
    ],
    ...(metadata?.rotate ? ([[labels.rotation, `${metadata.rotate}°`]] as Array<readonly [string, string]>) : []),
    [
      labels.dar,
      metadata ? `${metadata.normalizedSar[0]}:${metadata.normalizedSar[1]}` : labels.notAvailable,
    ],
    [labels.fps, metadata?.frameRate != null ? metadata.frameRate.toFixed(3) : labels.notAvailable],
    [labels.bitrate, metadata?.bitrateKbps != null ? `${metadata.bitrateKbps} kbps` : labels.notAvailable],
    [labels.videoCodec, orDash(metadata?.videoCodec)],
    [labels.audioCodec, orDash(metadata?.audioCodec)],
    [labels.avDrift, options.driftMs != null ? `${options.driftMs.toFixed(1)} ms` : labels.notAvailable],
    [labels.loopMode, snapshot.loopMode],
    [labels.playbackRate, `${snapshot.playbackRate}x`],
    ...(snapshot.abLoop
      ? ([[labels.abRange, `${formatVideoTime(snapshot.abLoop.aMs)} – ${formatVideoTime(snapshot.abLoop.bMs)}`]] as Array<readonly [string, string]>)
      : []),
  ];
  const sidecars = options.sidecars ?? [];
  return (
    <View
      testID="venire-video-info-sheet"
      style={{
        backgroundColor: colors.surfaceContainerHigh,
        borderRadius: 24,
        borderWidth: 1,
        borderColor: colors.outlineVariant,
        padding: 16,
        gap: 8,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Text style={{ flex: 1, fontSize: 18, fontWeight: "600", color: colors.onSurface }}>
          {labels.info}
        </Text>
        <IconButton variant="standard" size="small" accessibilityLabel={labels.close} onPress={options.onClose}>
          <Icon source={CLOSE} size={18} color="onSurfaceVariant" />
        </IconButton>
      </View>
      <ScrollView style={{ flexShrink: 1 }}>
        <List variant="standard">
          <>
            {rows.map(([label, value]) => (
              <ListItem headline={value} overline={label} />
            ))}
          </>
        </List>
        {sidecars.length > 0 ? (
          <View style={{ marginTop: 12, gap: 6 }}>
            <Text style={{ fontSize: 13, fontWeight: "600", color: colors.onSurface }}>
              {labels.sidecarSubtitles}
            </Text>
            <List variant="standard">
              <>
                {sidecars.map((sc) => (
                  <ListItem headline={sc.label} trailingText={sc.format.toUpperCase()} />
                ))}
              </>
            </List>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

