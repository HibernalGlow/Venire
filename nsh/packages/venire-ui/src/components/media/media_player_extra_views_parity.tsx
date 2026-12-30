/**
 * 1:1 NSH TSX parity entry for remaining `flutter/packages/venire_media_player/lib/src/view/`:
 * - `media_history_sheet.dart` (`MediaHistoryView`, `showMediaHistorySheet`)
 * - `media_playlist_sheet.dart` (`MediaPlaylistView`, `showMediaPlaylistSheet`)
 * - `reader_video_controls_scope.dart` (`ReaderVideoControls`, `ReaderVideoControlsSlot`,
 *   `ReaderVideoControlsHost`, `ReaderVideoControlsScope`)
 * - `video_info_sheet.dart` (`showVideoInfoSheet`)
 * - `video_surface_portal.dart` (`VideoSurfacePortalController`, `VideoSurfacePortal`,
 *   `VideoSurfacePortalSlot`, `VideoSurfacePortalActivity`)
 * - `webview_video_surface.dart` (`WebViewVideoSurface`)
 * - `video_control_overlay.dart` (`VideoControlIcons`, `kPlaybackRatePresets`,
 *   `VideoPanelController`, `VideoControlOverlay`)
 * - `venire_media_player_shell.dart` (`VenireMediaPlayerShell`)
 * - `video_page_surface.dart` (`VideoPageSurface`)
 *
 * Excludes `active_video_scope.dart` and `animation_progress_bar.dart` as scoped.
 */

import { Text, View, cleanup, signal, type JSX } from "nsh";
import { Icon, IconButton } from "nsh-m3";
import { CLOSE } from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import type {
  MediaPlayerBackendKind,
  MediaPlaylistItem,
  VideoFilterState,
  VideoMediaTrack,
  VideoSubtitleStyle,
} from "./media_player_contracts_parity";
import type { ReaderVideoController } from "./media_player_reader_controller_parity";
import type { SubtitleCandidate } from "./media_player_subtitle_parity";
import {
  DEFAULT_VIDEO_LABELS,
  VideoPanelController,
  showMediaHistorySheet,
  showVideoInfoSheet,
  type MediaPlaybackHistoryEntry,
  type VideoControlIcons,
  type VideoLabels,
} from "./media_player_extra_views_parts";
import { VideoControlOverlay } from "./media_player_extra_views_overlay_parts";

export {
  DEFAULT_VIDEO_LABELS,
  MediaHistoryView,
  MediaPlaylistView,
  VideoPanelController,
  kPlaybackRatePresets,
  showMediaHistorySheet,
  showMediaPlaylistSheet,
  showVideoInfoSheet,
  type MediaHistorySheetOptions,
  type MediaHistoryViewProps,
  type MediaPlaybackHistoryEntry,
  type MediaPlaylistSheetOptions,
  type MediaPlaylistViewProps,
  type VideoControlIcons,
  type VideoInfoSheetOptions,
  type VideoLabels,
} from "./media_player_extra_views_parts";

export {
  ReaderVideoControlsHost,
  ReaderVideoControlsScope,
  ReaderVideoControlsSlot,
  VideoSurfacePortal,
  VideoSurfacePortalActivity,
  VideoSurfacePortalController,
  VideoSurfacePortalSlot,
  WebViewVideoSurface,
  useReaderVideoControlsScope,
  useVideoSurfacePortalActivity,
  type ReaderVideoControls,
  type ReaderVideoControlsHostProps,
  type ReaderVideoControlsScopeValue,
  type WebViewVideoSurfaceProps,
} from "./media_player_extra_views_portal_parts";

export {
  VideoControlOverlay,
  type VideoControlOverlayProps,
} from "./media_player_extra_views_overlay_parts";

export {
  VenireMediaPlayerShell,
  type VenireMediaPlayerShellProps,
} from "./media_player_extra_views_shell_parts";

export interface VideoPageTarget {
  readonly entryName: string;
  readonly sourcePath: string;
  readonly progressKey: string;
  readonly mimeType?: string | null;
  readonly headers?: Readonly<Record<string, string>>;
}

export interface VideoPageSettings {
  readonly autoplay?: boolean;
  readonly controlsPinned?: boolean;
  readonly autoHideMilliseconds?: number;
  readonly playerBackend?: MediaPlayerBackendKind;
  readonly subtitleStyle?: VideoSubtitleStyle;
}

export interface VideoPageSurfaceProps {
  readonly target: VideoPageTarget;
  readonly controller: ReaderVideoController;
  readonly stageContent: JSX.Element;
  readonly labels?: Partial<VideoLabels>;
  readonly settings?: VideoPageSettings;
  readonly icons?: VideoControlIcons;
  readonly historyEntries?: readonly MediaPlaybackHistoryEntry[];
  readonly sidecarSubtitles?: readonly SubtitleCandidate[];
  readonly extraSubtitleTracks?: readonly VideoMediaTrack[];
  readonly playlist?: readonly MediaPlaylistItem[];
  readonly currentPlaylistIndex?: number;
  readonly active?: boolean;
  readonly reduceMotion?: boolean;
  readonly animateWave?: boolean;
  readonly compactControls?: boolean;
  readonly activeBackendId?: string | null;
  readonly onSwitchBackend?: () => void;
  readonly onFullscreen?: () => void;
  readonly onScreenshot?: () => void | Promise<void>;
  readonly onOpenPlaylist?: () => void;
  readonly onResumeHistory?: (entry: MediaPlaybackHistoryEntry) => void;
  readonly onRemoveHistory?: (entry: MediaPlaybackHistoryEntry) => void;
  readonly onClearHistory?: () => void;
  readonly onFilterChanged?: (next: VideoFilterState) => void;
  readonly onSubtitleStyleChanged?: (next: VideoSubtitleStyle) => void;
  readonly onControlsPinnedChanged?: (pinned: boolean) => void;
}

export function VideoPageSurface(props: VideoPageSurfaceProps): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const colors = theme().colors;
  const labels: VideoLabels = { ...DEFAULT_VIDEO_LABELS, ...props.labels };
  const controlsVisible = signal(true);
  const pinned = signal(props.settings?.controlsPinned ?? false);
  const pip = signal(false);
  const infoOpen = signal(false);
  const historyOpen = signal(false);
  const revision = signal(0);
  const panelsOpen = new VideoPanelController();
  let hideTimer: ReturnType<typeof setTimeout> | null = null;

  const clearHideTimer = () => {
    if (hideTimer !== null) {
      clearTimeout(hideTimer);
      hideTimer = null;
    }
  };

  const armHideTimer = () => {
    clearHideTimer();
    if (
      !controlsVisible() ||
      pinned() ||
      panelsOpen.value ||
      !props.controller.snapshot.playing
    ) {
      return;
    }
    const ms = props.settings?.autoHideMilliseconds ?? 3500;
    hideTimer = setTimeout(() => {
      if (props.controller.snapshot.playing && !pinned() && !panelsOpen.value) {
        controlsVisible.set(false);
      }
    }, ms);
  };

  const revealControls = () => {
    controlsVisible.set(true);
    armHideTimer();
  };

  const unsubController = props.controller.addListener(() => {
    revision.update((n) => n + 1);
    armHideTimer();
  });
  const unsubPanels = panelsOpen.addListener(() => revealControls());

  cleanup(() => {
    clearHideTimer();
    unsubController();
    unsubPanels();
    panelsOpen.dispose();
  });

  void revision();
  const snapshot = props.controller.snapshot;

  const tapZones = (
    <View style={{ position: "relative", flex: 1 }}>
      {props.stageContent}
      <View
        role="button"
        accessibilityLabel="快退 10 秒"
        onPress={() => {
          void props.controller.seekBackward();
          revealControls();
        }}
        style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: "25%" }}
      />
      <View
        role="button"
        accessibilityLabel={snapshot.playing ? "暂停播放" : "继续播放"}
        onPress={() => {
          void props.controller.togglePlay();
          revealControls();
        }}
        style={{ position: "absolute", left: "25%", right: "25%", top: 0, bottom: 0 }}
      />
      <View
        role="button"
        accessibilityLabel="快进 10 秒"
        onPress={() => {
          void props.controller.seekForward();
          revealControls();
        }}
        style={{ position: "absolute", right: 0, top: 0, bottom: 0, width: "25%" }}
      />
    </View>
  );

  if (pip()) {
    return (
      <View testID="video-page-surface-pip" style={{ flex: 1, justifyContent: "flex-end", alignItems: "flex-end", padding: 16 }}>
        <View
          style={{
            width: 320,
            height: 180,
            borderRadius: 16,
            overflow: "hidden",
            borderWidth: 1,
            borderColor: colors.outlineVariant,
            backgroundColor: colors.surfaceContainerHighest,
            position: "relative",
          }}
        >
          {props.stageContent}
          <View style={{ position: "absolute", top: 4, right: 4 }}>
            <IconButton
              variant="tonal"
              size="small"
              accessibilityLabel={labels.close}
              onPress={() => pip.set(false)}
            >
              <Icon source={CLOSE} size={16} color="onSecondaryContainer" />
            </IconButton>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View testID="video-page-surface" style={{ flex: 1, position: "relative", backgroundColor: colors.surface }}>
      {tapZones}
      {infoOpen() ? (
        <View style={{ position: "absolute", left: 16, right: 16, bottom: 96 }}>
          {showVideoInfoSheet({
            controller: props.controller,
            labels,
            sidecars: props.sidecarSubtitles,
            onClose: () => {
              infoOpen.set(false);
              panelsOpen.setOpen(infoOpen, false);
            },
          })}
        </View>
      ) : null}
      {historyOpen() ? (
        <View style={{ position: "absolute", left: 16, right: 16, bottom: 96 }}>
          {showMediaHistorySheet({
            entries: props.historyEntries ?? [],
            labels,
            onResume: (entry) => props.onResumeHistory?.(entry),
            onRemove: props.onRemoveHistory,
            onClear: props.onClearHistory,
            onClose: () => {
              historyOpen.set(false);
              panelsOpen.setOpen(historyOpen, false);
            },
          })}
        </View>
      ) : null}
      {controlsVisible() ? (
        <View style={{ position: "absolute", left: 12, right: 12, bottom: 12 }}>
          <VideoControlOverlay
            snapshot={snapshot}
            controller={props.controller}
            labels={labels}
            pinned={pinned()}
            panelsOpen={panelsOpen}
            compact={props.compactControls}
            reduceMotion={props.reduceMotion}
            animateWave={props.animateWave}
            icons={props.icons}
            extraSubtitleTracks={props.extraSubtitleTracks}
            activeBackendId={props.activeBackendId}
            onSwitchBackend={props.onSwitchBackend}
            onFullscreen={props.onFullscreen}
            onScreenshot={props.onScreenshot}
            onTogglePip={() => pip.set(true)}
            onOpenPlaylist={props.onOpenPlaylist}
            onOpenHistory={() => {
              historyOpen.set(true);
              panelsOpen.setOpen(historyOpen, true);
            }}
            onOpenInfo={() => {
              infoOpen.set(true);
              panelsOpen.setOpen(infoOpen, true);
            }}
            onFilterChanged={props.onFilterChanged}
            onSubtitleStyleChanged={props.onSubtitleStyleChanged}
            onTogglePin={() => {
              const next = !pinned();
              pinned.set(next);
              props.onControlsPinnedChanged?.(next);
              revealControls();
            }}
          />
        </View>
      ) : (
        <View style={{ position: "absolute", right: 12, bottom: 12 }}>
          <Text style={{ fontSize: 11, color: colors.onSurfaceVariant }}>{props.target.entryName}</Text>
        </View>
      )}
    </View>
  );
}
