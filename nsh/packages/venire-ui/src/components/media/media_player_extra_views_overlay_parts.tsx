/**
 * 1:1 NSH TSX parity parts for `video_control_overlay.dart` and `venire_media_player_shell.dart`.
 * Re-exported completely from `./media_player_extra_views_parity`.
 */

import { ScrollView, Text, View, cleanup, signal, type JSX } from "nsh";
import { Icon, IconButton, List, ListItem, Slider } from "nsh-m3";
import {
  CLOSE,
  FAST_FORWARD,
  FULLSCREEN,
  FULLSCREEN_EXIT,
  HEADPHONES,
  HISTORY,
  INFO,
  MORE_HORIZ,
  MUSIC_NOTE,
  PAUSE,
  PHOTO_CAMERA,
  PICTURE_IN_PICTURE_ALT,
  PLAY_ARROW,
  PLAY_CIRCLE,
  PUSH_PIN,
  REPEAT,
  REPEAT_ONE,
  SETTINGS,
  SKIP_NEXT,
  SKIP_PREVIOUS,
  SWAP_HORIZ,
} from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { VenireFloatingDock, type VenireDockDestination } from "../expressive/VenireFloatingDock";
import { VenireNonModalSideDrawer } from "../expressive/VenireNonModalSideDrawer";
import type {
  VideoFilterState,
  VideoMediaTrack,
  VideoSubtitleStyle,
} from "./media_player_contracts_parity";
import {
  ReaderVideoLoopMode,
  formatVideoTime,
  type ReaderVideoController,
  type ReaderVideoSnapshot,
} from "./media_player_reader_controller_parity";
import {
  DEFAULT_VIDEO_LABELS,
  MediaHistoryView,
  MediaPlaylistView,
  kPlaybackRatePresets,
  showVideoInfoSheet,
  type MediaPlaybackHistoryEntry,
  type VideoControlIcons,
  type VideoLabels,
  type VideoPanelController,
} from "./media_player_extra_views_parts";

function formatRateText(rate: number): string {
  return rate === Math.round(rate) ? rate.toFixed(0) : rate.toFixed(2);
}

function formatBackendLabel(backendId: string): string {
  if (backendId.startsWith("rossi.")) return "Rossi";
  if (backendId.startsWith("fushi.")) return "Fushi";
  if (backendId.startsWith("webview.")) return "WebView";
  return backendId;
}

import { renderVideoOverlayPanel, type OverlayPopoverId } from "./media_player_extra_views_overlay_panels_parts";

export interface VideoControlOverlayProps {
  readonly snapshot: ReaderVideoSnapshot;
  readonly controller: ReaderVideoController;
  readonly labels?: Partial<VideoLabels>;
  readonly onTogglePin: () => void;
  readonly pinned: boolean;
  readonly panelsOpen: VideoPanelController;
  readonly filter?: VideoFilterState;
  readonly onFilterChanged?: (next: VideoFilterState) => void;
  readonly subtitleStyle?: VideoSubtitleStyle;
  readonly onSubtitleStyleChanged?: (next: VideoSubtitleStyle) => void;
  readonly onScreenshot?: () => void | Promise<void>;
  readonly onFullscreen?: () => void;
  readonly onTogglePip?: () => void;
  readonly onOpenInfo?: () => void;
  readonly onOpenPlaylist?: () => void;
  readonly onOpenHistory?: () => void;
  readonly onSubtitleSelected?: (id: string | null) => void;
  readonly extraSubtitleTracks?: readonly VideoMediaTrack[];
  readonly audioOnlyAvailable?: boolean;
  readonly embedded?: boolean;
  readonly compact?: boolean;
  readonly onScrubChanged?: (scrubbing: boolean) => void;
  readonly reduceMotion?: boolean;
  readonly animateWave?: boolean;
  readonly icons?: VideoControlIcons;
  readonly activeBackendId?: string | null;
  readonly onSwitchBackend?: () => void;
  readonly switchBackendTooltip?: string;
  readonly actionItems?: readonly JSX.Element[];
}

export function VideoControlOverlay(props: VideoControlOverlayProps): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const colors = theme().colors;
  const labels: VideoLabels = { ...DEFAULT_VIDEO_LABELS, ...props.labels };
  const activePanel = signal<OverlayPopoverId>(null);
  const panelOwner = {};

  const setPanel = (next: OverlayPopoverId) => {
    const resolved = activePanel() === next ? null : next;
    activePanel.set(resolved);
    props.panelsOpen.setOpen(panelOwner, resolved !== null);
  };

  cleanup(() => {
    props.panelsOpen.setOpen(panelOwner, false);
  });

  const snapshot = props.snapshot;
  const progress = snapshot.durationMs > 0
    ? Math.max(0, Math.min(1, snapshot.currentTimeMs / snapshot.durationMs))
    : 0;
  const clockText = `${formatVideoTime(snapshot.currentTimeMs)} / ${formatVideoTime(snapshot.durationMs)}`;
  const transport = props.controller.transport;
  const subtitleTracks: VideoMediaTrack[] = [
    ...(transport?.subtitleTracks ?? []),
    ...(props.extraSubtitleTracks ?? []),
  ];
  const audioTracks: readonly VideoMediaTrack[] = transport?.audioTracks ?? [];
  const backendLabel = props.activeBackendId ? formatBackendLabel(props.activeBackendId) : null;
  const speedLabel = `${formatRateText(snapshot.playbackRate)}×`;
  const volumeLabel = snapshot.muted ? labels.muted : `${Math.round(snapshot.volume * 100)}%`;

  const scrubSlider = (
    <Slider
      min={0}
      max={1}
      value={progress}
      disabled={snapshot.durationMs <= 0}
      accessibilityLabel={labels.position}
      onChange={(next) => {
        props.onScrubChanged?.(true);
        void props.controller.seekFraction(next);
        props.onScrubChanged?.(false);
      }}
    />
  );

  if (props.compact) {
    return (
      <View
        testID="video-compact-controls"
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          paddingHorizontal: 8,
          paddingVertical: 4,
          borderRadius: 20,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          backgroundColor: colors.surfaceContainerHigh,
        }}
      >
        <IconButton
          variant="filled"
          size="small"
          accessibilityLabel={snapshot.playing ? labels.pause : labels.play}
          onPress={() => void props.controller.togglePlay()}
        >
          {props.icons?.playPauseBuilder ? (
            props.icons.playPauseBuilder(snapshot.playing)
          ) : (
            <Icon source={snapshot.playing ? PAUSE : PLAY_ARROW} size={18} color="onPrimary" />
          )}
        </IconButton>
        <View style={{ flex: 1, minWidth: 0 }}>{scrubSlider}</View>
        <Text testID="video-progress-time" style={{ fontSize: 12, color: colors.onSurfaceVariant }}>
          {clockText}
        </Text>
        {props.onFullscreen ? (
          <IconButton
            testID="video-compact-fullscreen"
            variant="tonal"
            size="small"
            accessibilityLabel={labels.fullscreen}
            onPress={props.onFullscreen}
          >
            {props.icons?.fullscreen ?? <Icon source={FULLSCREEN} size={18} color="onSecondaryContainer" />}
          </IconButton>
        ) : null}
      </View>
    );
  }

  const loopLabel =
    snapshot.loopMode === ReaderVideoLoopMode.list
      ? labels.loop
      : snapshot.loopMode === ReaderVideoLoopMode.single
        ? labels.loopSingle
        : labels.loopOff;
  const loopIcon = snapshot.loopMode === ReaderVideoLoopMode.single ? REPEAT_ONE : REPEAT;
  const currentPanel = activePanel();

  const renderPanel = (): JSX.Element | null =>
    renderVideoOverlayPanel({
      currentPanel,
      snapshot,
      controller: props.controller,
      labels,
      volumeLabel,
      subtitleTracks,
      audioTracks,
      loopLabel,
      loopIcon,
      colors,
      audioOnlyAvailable: props.audioOnlyAvailable,
      onClose: () => setPanel(null),
      onSubtitleSelected: props.onSubtitleSelected,
      onOpenPlaylist: props.onOpenPlaylist,
      onOpenHistory: props.onOpenHistory,
      onScreenshot: props.onScreenshot,
      onTogglePip: props.onTogglePip,
      onOpenInfo: props.onOpenInfo,
    });

  const scrubIsland = (
    <View
      style={{
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: colors.outlineVariant,
        backgroundColor: colors.surfaceContainerLow,
      }}
    >
      {scrubSlider}
    </View>
  );

  return (
    <View testID="video-controls-surface" style={{ gap: 6 }}>
      {renderPanel()}
      {!props.embedded ? scrubIsland : null}
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <IconButton
            variant="standard"
            size="small"
            accessibilityLabel={labels.previousItem}
            disabled={!snapshot.hasPreviousItem}
            onPress={() => void props.controller.previousPlaylistItem()}
          >
            {props.icons?.skipPrevious ?? <Icon source={SKIP_PREVIOUS} size={18} color="onSurface" />}
          </IconButton>
          <IconButton
            variant="filled"
            size="small"
            accessibilityLabel={snapshot.playing ? labels.pause : labels.play}
            onPress={() => void props.controller.togglePlay()}
          >
            {props.icons?.playPauseBuilder ? (
              props.icons.playPauseBuilder(snapshot.playing)
            ) : (
              <Icon source={snapshot.playing ? PAUSE : PLAY_ARROW} size={18} color="onPrimary" />
            )}
          </IconButton>
          <IconButton
            variant="standard"
            size="small"
            accessibilityLabel={labels.nextItem}
            disabled={!snapshot.hasNextItem}
            onPress={() => void props.controller.nextPlaylistItem()}
          >
            {props.icons?.skipNext ?? <Icon source={SKIP_NEXT} size={18} color="onSurface" />}
          </IconButton>
          <Text style={{ fontSize: 12, color: colors.onSurfaceVariant, paddingHorizontal: 4 }}>
            {clockText}
          </Text>
        </View>

        <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          {backendLabel ? (
            <View
              testID="video-active-backend"
              role="button"
              accessibilityLabel={props.switchBackendTooltip ?? `切换播放器后端 ${backendLabel}`}
              onPress={props.onSwitchBackend}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 4,
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: 999,
                backgroundColor: colors.secondaryContainer,
              }}
            >
              <Icon source={PLAY_CIRCLE} size={14} color="onSecondaryContainer" />
              <Text style={{ fontSize: 12, fontWeight: "600", color: colors.onSecondaryContainer }}>
                {backendLabel}
              </Text>
              {props.onSwitchBackend ? (
                <Icon source={SWAP_HORIZ} size={14} color="onSecondaryContainer" />
              ) : null}
            </View>
          ) : null}
          {(props.actionItems ?? []).map((item) => item)}
          <View
            role="button"
            accessibilityLabel={labels.speed}
            onPress={() => setPanel("speed")}
            style={{
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: 999,
              backgroundColor: colors.surfaceContainerHigh,
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: "600", color: colors.onSurface }}>{speedLabel}</Text>
          </View>
          <View
            role="button"
            accessibilityLabel={labels.volume}
            onPress={() => setPanel("volume")}
            style={{
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: 999,
              backgroundColor: colors.surfaceContainerHigh,
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: "600", color: colors.onSurface }}>{volumeLabel}</Text>
          </View>
          <View
            role="button"
            accessibilityLabel={labels.subtitles}
            onPress={() => setPanel("subtitles")}
            style={{
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: 999,
              backgroundColor: colors.surfaceContainerHigh,
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: "600", color: colors.onSurface }}>{labels.subtitles}</Text>
          </View>
          {audioTracks.length > 1 ? (
            <View
              role="button"
              accessibilityLabel={labels.audio}
              onPress={() => setPanel("audio")}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: 999,
                backgroundColor: colors.surfaceContainerHigh,
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: "600", color: colors.onSurface }}>{labels.audio}</Text>
            </View>
          ) : null}
          <IconButton
            variant="standard"
            size="small"
            accessibilityLabel={labels.fullscreen}
            onPress={props.onFullscreen}
          >
            {props.icons?.fullscreen ?? (
              <Icon source={snapshot.isFullscreen ? FULLSCREEN_EXIT : FULLSCREEN} size={18} color="onSurface" />
            )}
          </IconButton>
          <IconButton
            testID="video-pin-controls"
            variant={props.pinned ? "filled" : "standard"}
            size="small"
            accessibilityLabel={props.pinned ? labels.unpin : labels.pin}
            onPress={props.onTogglePin}
          >
            {props.icons?.pinBuilder ? (
              props.icons.pinBuilder(props.pinned)
            ) : (
              <Icon source={PUSH_PIN} size={18} color={props.pinned ? "onPrimary" : "onSurface"} />
            )}
          </IconButton>
          <IconButton
            variant="standard"
            size="small"
            accessibilityLabel={labels.more}
            onPress={() => setPanel("more")}
          >
            {props.icons?.more ?? <Icon source={MORE_HORIZ} size={18} color="onSurface" />}
          </IconButton>
        </View>
      </View>
      {props.embedded ? scrubIsland : null}
    </View>
  );
}

