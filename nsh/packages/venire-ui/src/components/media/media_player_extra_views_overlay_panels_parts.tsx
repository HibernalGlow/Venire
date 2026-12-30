/**
 * Popover panel renderer for `VideoControlOverlay` (`video_control_overlay.dart`).
 */

import { Text, View, type JSX } from "nsh";
import { Icon, List, ListItem, Slider } from "nsh-m3";
import {
  FAST_FORWARD,
  HEADPHONES,
  HISTORY,
  INFO,
  MUSIC_NOTE,
  PHOTO_CAMERA,
  PICTURE_IN_PICTURE_ALT,
  SKIP_NEXT,
  SKIP_PREVIOUS,
} from "nsh-m3/icons/rounded";
import type { VideoMediaTrack } from "./media_player_contracts_parity";
import {
  ReaderVideoLoopMode,
  type ReaderVideoController,
  type ReaderVideoSnapshot,
} from "./media_player_reader_controller_parity";
import { kPlaybackRatePresets, type VideoLabels } from "./media_player_extra_views_parts";

export type OverlayPopoverId = "speed" | "volume" | "subtitles" | "audio" | "filters" | "more" | null;

function formatRateText(rate: number): string {
  return rate === Math.round(rate) ? rate.toFixed(0) : rate.toFixed(2);
}

export interface VideoOverlayPanelArgs {
  readonly currentPanel: OverlayPopoverId;
  readonly snapshot: ReaderVideoSnapshot;
  readonly controller: ReaderVideoController;
  readonly labels: VideoLabels;
  readonly volumeLabel: string;
  readonly subtitleTracks: readonly VideoMediaTrack[];
  readonly audioTracks: readonly VideoMediaTrack[];
  readonly loopLabel: string;
  readonly loopIcon: string;
  readonly colors: {
    readonly outlineVariant: string;
    readonly surfaceContainerHigh: string;
    readonly surfaceContainerHighest: string;
    readonly primary: string;
    readonly onPrimary: string;
    readonly onSurface: string;
  };
  readonly audioOnlyAvailable?: boolean;
  readonly onClose: () => void;
  readonly onSubtitleSelected?: (id: string | null) => void;
  readonly onOpenPlaylist?: () => void;
  readonly onOpenHistory?: () => void;
  readonly onScreenshot?: () => void | Promise<void>;
  readonly onTogglePip?: () => void;
  readonly onOpenInfo?: () => void;
}

export function renderVideoOverlayPanel(args: VideoOverlayPanelArgs): JSX.Element | null {
  const {
    currentPanel,
    snapshot,
    controller,
    labels,
    volumeLabel,
    subtitleTracks,
    audioTracks,
    loopLabel,
    loopIcon,
    colors,
    onClose,
  } = args;
  const transport = controller.transport;
    if (currentPanel === "speed") {
      return (
        <View
          style={{
            padding: 10,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: colors.outlineVariant,
            backgroundColor: colors.surfaceContainerHigh,
            flexDirection: "row",
            flexWrap: "wrap",
            gap: 6,
          }}
        >
          {kPlaybackRatePresets.map((rate) => {
            const selected = Math.abs(snapshot.playbackRate - rate) < 0.01;
            return (
              <View
                role="button"
                accessibilityLabel={`切换倍速为 ${formatRateText(rate)} 倍`}
                accessibilityState={{ selected }}
                onPress={() => {
                  void controller.setPlaybackRate(rate);
                  onClose();
                }}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 999,
                  backgroundColor: selected ? colors.primary : colors.surfaceContainerHighest,
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: "600",
                    color: selected ? colors.onPrimary : colors.onSurface,
                  }}
                >
                  {`${formatRateText(rate)}×`}
                </Text>
              </View>
            );
          })}
        </View>
      );
    }
    if (currentPanel === "volume") {
      return (
        <View
          style={{
            padding: 12,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: colors.outlineVariant,
            backgroundColor: colors.surfaceContainerHigh,
            gap: 8,
          }}
        >
          <Text style={{ fontSize: 12, fontWeight: "600", color: colors.onSurface }}>
            {`${labels.volume}: ${volumeLabel}`}
          </Text>
          <Slider
            min={0}
            max={1}
            value={snapshot.muted ? 0 : snapshot.volume}
            accessibilityLabel={labels.volume}
            onChange={(val) => void controller.setVolume(val)}
          />
        </View>
      );
    }
    if (currentPanel === "subtitles") {
      const items: Array<VideoMediaTrack | null> = [null, ...subtitleTracks];
      return (
        <View
          style={{
            padding: 8,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: colors.outlineVariant,
            backgroundColor: colors.surfaceContainerHigh,
          }}
        >
          <List variant="standard">
            <>
              {items.map((track) => (
                <ListItem
                  headline={track ? track.title : labels.subtitleOff}
                  supportingText={track?.language ?? undefined}
                  selected={track ? track.selected : !subtitleTracks.some((t) => t.selected)}
                  onPress={() => {
                    const id = track?.id ?? null;
                    if (args.onSubtitleSelected) args.onSubtitleSelected(id);
                    else void controller.selectSubtitleTrack(id);
                    onClose();
                  }}
                />
              ))}
            </>
          </List>
        </View>
      );
    }
    if (currentPanel === "audio") {
      const items: Array<VideoMediaTrack | null> = [null, ...audioTracks];
      return (
        <View
          style={{
            padding: 8,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: colors.outlineVariant,
            backgroundColor: colors.surfaceContainerHigh,
          }}
        >
          <List variant="standard">
            <>
              {items.map((track) => (
                <ListItem
                  headline={track ? track.title : labels.audioOff}
                  supportingText={track?.language ?? undefined}
                  selected={track ? track.selected : !audioTracks.some((t) => t.selected)}
                  onPress={() => {
                    void transport?.selectAudioTrack(track?.id ?? null);
                    onClose();
                  }}
                />
              ))}
            </>
          </List>
        </View>
      );
    }
    if (currentPanel === "more") {
      return (
        <View
          style={{
            padding: 8,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: colors.outlineVariant,
            backgroundColor: colors.surfaceContainerHigh,
          }}
        >
          <List variant="standard">
            <>
              {snapshot.playlist.length > 1 && args.onOpenPlaylist ? (
                <ListItem
                  headline={labels.playlist}
                  leading={<Icon source={MUSIC_NOTE} size={18} color="onSurfaceVariant" />}
                  onPress={() => {
                    onClose();
                    args.onOpenPlaylist?.();
                  }}
                />
              ) : null}
              {args.onOpenHistory ? (
                <ListItem
                  headline={labels.history}
                  leading={<Icon source={HISTORY} size={18} color="onSurfaceVariant" />}
                  onPress={() => {
                    onClose();
                    args.onOpenHistory?.();
                  }}
                />
              ) : null}
              <ListItem
                headline={labels.frameStepBackward}
                leading={<Icon source={SKIP_PREVIOUS} size={18} color="onSurfaceVariant" />}
                onPress={() => { onClose(); void controller.stepFrame(-1); }}
              />
              <ListItem
                headline={labels.frameStepForward}
                leading={<Icon source={SKIP_NEXT} size={18} color="onSurfaceVariant" />}
                onPress={() => { onClose(); void controller.stepFrame(1); }}
              />
              <ListItem
                headline={loopLabel}
                selected={snapshot.loopMode !== ReaderVideoLoopMode.none}
                leading={<Icon source={loopIcon} size={18} color="onSurfaceVariant" />}
                onPress={() => { onClose(); void controller.cycleLoopMode(); }}
              />
              <ListItem
                headline={labels.abLoop}
                selected={snapshot.abLoop !== null || controller.markedPointAMs !== null}
                onPress={() => { onClose(); controller.tapAbLoop(); }}
              />
              {snapshot.abLoop !== null || controller.markedPointAMs !== null ? (
                <ListItem
                  headline={labels.abClear}
                  onPress={() => { onClose(); controller.clearAbLoop(); }}
                />
              ) : null}
              {args.onScreenshot ? (
                <ListItem
                  headline={labels.screenshot}
                  leading={<Icon source={PHOTO_CAMERA} size={18} color="onSurfaceVariant" />}
                  onPress={() => { onClose(); void args.onScreenshot?.(); }}
                />
              ) : null}
              <ListItem
                headline={labels.seekMode}
                selected={snapshot.seekMode}
                leading={<Icon source={FAST_FORWARD} size={18} color="onSurfaceVariant" />}
                onPress={() => { onClose(); controller.toggleSeekMode(); }}
              />
              {args.audioOnlyAvailable !== false ? (
                <ListItem
                  headline={labels.audioOnly}
                  selected={snapshot.audioOnly}
                  leading={<Icon source={HEADPHONES} size={18} color="onSurfaceVariant" />}
                  onPress={() => { onClose(); void controller.setAudioOnly(!snapshot.audioOnly); }}
                />
              ) : null}
              {args.onTogglePip ? (
                <ListItem
                  headline={labels.pip}
                  leading={<Icon source={PICTURE_IN_PICTURE_ALT} size={18} color="onSurfaceVariant" />}
                  onPress={() => { onClose(); args.onTogglePip?.(); }}
                />
              ) : null}
              {args.onOpenInfo ? (
                <ListItem
                  headline={labels.info}
                  leading={<Icon source={INFO} size={18} color="onSurfaceVariant" />}
                  onPress={() => { onClose(); args.onOpenInfo?.(); }}
                />
              ) : null}
            </>
          </List>
        </View>
      );
    }
    return null;
  };

