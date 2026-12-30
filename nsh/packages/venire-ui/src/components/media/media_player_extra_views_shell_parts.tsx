/**
 * 1:1 NSH TSX parity part for `venire_media_player_shell.dart`.
 */

import { ScrollView, Text, View, cleanup, signal, type JSX } from "nsh";
import { Icon, IconButton } from "nsh-m3";
import {
  CLOSE,
  HISTORY,
  MUSIC_NOTE,
  PLAY_CIRCLE,
  SETTINGS,
  SKIP_NEXT,
  SKIP_PREVIOUS,
} from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { VenireFloatingDock, type VenireDockDestination } from "../expressive/VenireFloatingDock";
import { VenireNonModalSideDrawer } from "../expressive/VenireNonModalSideDrawer";
import type { VideoFilterState, VideoSubtitleStyle } from "./media_player_contracts_parity";
import type { ReaderVideoController } from "./media_player_reader_controller_parity";
import {
  DEFAULT_VIDEO_LABELS,
  MediaHistoryView,
  MediaPlaylistView,
  showVideoInfoSheet,
  type MediaPlaybackHistoryEntry,
  type VideoLabels,
  type VideoPanelController,
} from "./media_player_extra_views_parts";
import { VideoControlOverlay } from "./media_player_extra_views_overlay_parts";

export interface VenireMediaPlayerShellProps {
  readonly controller: ReaderVideoController;
  readonly stageBuilder: () => JSX.Element;
  readonly labels?: Partial<VideoLabels>;
  readonly historyEntries?: readonly MediaPlaybackHistoryEntry[];
  readonly onResumeHistory?: (entry: MediaPlaybackHistoryEntry) => void;
  readonly onRemoveHistory?: (entry: MediaPlaybackHistoryEntry) => void;
  readonly onClearHistory?: () => void;
  readonly onScreenshot?: () => void | Promise<void>;
  readonly onToggleFullscreen?: () => void;
  readonly onTogglePip?: () => void;
  readonly filter?: VideoFilterState;
  readonly onFilterChanged?: (next: VideoFilterState) => void;
  readonly subtitleStyle?: VideoSubtitleStyle;
  readonly onSubtitleStyleChanged?: (next: VideoSubtitleStyle) => void;
  readonly reduceMotion?: boolean;
  readonly animateWave?: boolean;
  readonly initialPinned?: boolean;
  readonly initialQuickTuningOpen?: boolean;
}

const SHELL_RATE_STOPS: readonly number[] = [0.5, 1.0, 1.25, 1.5, 2.0, 3.0];
const SHELL_VOLUME_STOPS: readonly number[] = [0, 25, 50, 75, 100];

export function VenireMediaPlayerShell(props: VenireMediaPlayerShellProps): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const colors = theme().colors;
  const labels: VideoLabels = { ...DEFAULT_VIDEO_LABELS, ...props.labels };
  const selectedTab = signal<"player" | "playlist" | "history">("player");
  const pinned = signal(props.initialPinned ?? false);
  const quickTuningOpen = signal(props.initialQuickTuningOpen ?? false);
  const infoOpen = signal(false);
  const revision = signal(0);
  const panelsOpen = new (class {
    private owners = new Set<object>();
    get value() { return this.owners.size > 0; }
    addListener(_fn: (open: boolean) => void) { return () => {}; }
    setOpen(owner: object, open: boolean) { if (open) this.owners.add(owner); else this.owners.delete(owner); }
    dispose() { this.owners.clear(); }
  })() as unknown as VideoPanelController;

  const unsub = props.controller.addListener(() => revision.update((n) => n + 1));
  cleanup(() => {
    unsub();
    panelsOpen.dispose();
  });
  void revision();

  const snapshot = props.controller.snapshot;
  const currentTitle = snapshot.currentItem?.title ?? "";
  const destinations: readonly VenireDockDestination[] = [
    { id: "player", label: labels.playerTab, iconSource: PLAY_CIRCLE },
    { id: "playlist", label: labels.playlist, iconSource: MUSIC_NOTE },
    { id: "history", label: labels.history, iconSource: HISTORY },
  ];

  const drawerContent = (
    <ScrollView style={{ flex: 1 }}>
      <View style={{ gap: 12 }}>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Text style={{ flex: 1, fontSize: 16, fontWeight: "700", color: colors.onSurface }}>
            {labels.playbackRate}
          </Text>
          <IconButton
            testID="venire_media_quick_tuning_close"
            variant="standard"
            size="small"
            accessibilityLabel={labels.close}
            onPress={() => quickTuningOpen.set(false)}
          >
            <Icon source={CLOSE} size={18} color="onSurfaceVariant" />
          </IconButton>
        </View>
        <Text style={{ fontSize: 12, fontWeight: "600", color: colors.onSurfaceVariant }}>
          {labels.speed}
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {SHELL_RATE_STOPS.map((rate) => {
            const active = Math.abs(snapshot.playbackRate - rate) < 0.05;
            return (
              <View
                role="button"
                accessibilityLabel={`设置播放速度为 ${rate} 倍`}
                accessibilityState={{ selected: active }}
                onPress={() => void props.controller.setPlaybackRate(rate)}
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  borderRadius: 999,
                  backgroundColor: active ? colors.primary : colors.surfaceContainerHighest,
                }}
              >
                <Text style={{ fontSize: 12, color: active ? colors.onPrimary : colors.onSurface }}>
                  {`${rate}x`}
                </Text>
              </View>
            );
          })}
        </View>
        <Text style={{ fontSize: 12, fontWeight: "600", color: colors.onSurfaceVariant }}>
          {labels.volume}
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {SHELL_VOLUME_STOPS.map((vol) => {
            const currentVol = Math.round(snapshot.volume * 100);
            const active = Math.abs(currentVol - vol) <= 12;
            return (
              <View
                role="button"
                accessibilityLabel={`设置音量为 ${vol}%`}
                accessibilityState={{ selected: active }}
                onPress={() => void props.controller.setVolume(vol / 100)}
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  borderRadius: 999,
                  backgroundColor: active ? colors.primary : colors.surfaceContainerHighest,
                }}
              >
                <Text style={{ fontSize: 12, color: active ? colors.onPrimary : colors.onSurface }}>
                  {`${vol}%`}
                </Text>
              </View>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );

  return (
    <View testID="venire-media-player-shell" style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={{ flex: 1, minHeight: 0 }}>
        {selectedTab() === "playlist" ? (
          <MediaPlaylistView
            items={snapshot.playlist}
            currentIndex={snapshot.currentPlaylistIndex}
            labels={labels}
            onSelected={(index) => {
              void props.controller.selectPlaylistIndex(index);
              selectedTab.set("player");
            }}
          />
        ) : selectedTab() === "history" ? (
          <MediaHistoryView
            entries={props.historyEntries ?? []}
            labels={labels}
            onResume={(entry) => {
              props.onResumeHistory?.(entry);
              selectedTab.set("player");
            }}
            onRemove={props.onRemoveHistory}
            onClear={props.onClearHistory}
          />
        ) : (
          <View style={{ flex: 1, minHeight: 0 }}>
            <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 8, gap: 8 }}>
              {snapshot.playlist.length > 1 ? (
                <IconButton
                  variant="standard"
                  size="small"
                  accessibilityLabel={labels.previousItem}
                  disabled={!snapshot.hasPreviousItem}
                  onPress={() => void props.controller.previousPlaylistItem()}
                >
                  <Icon source={SKIP_PREVIOUS} size={18} color="onSurface" />
                </IconButton>
              ) : null}
              <Text style={{ flex: 1, fontSize: 16, fontWeight: "600", color: colors.onSurface }}>
                {currentTitle}
              </Text>
              {snapshot.playlist.length > 1 ? (
                <IconButton
                  variant="standard"
                  size="small"
                  accessibilityLabel={labels.nextItem}
                  disabled={!snapshot.hasNextItem}
                  onPress={() => void props.controller.nextPlaylistItem()}
                >
                  <Icon source={SKIP_NEXT} size={18} color="onSurface" />
                </IconButton>
              ) : null}
              <IconButton
                testID="venire_media_quick_tuning_toggle"
                variant={quickTuningOpen() ? "filled" : "tonal"}
                size="small"
                accessibilityLabel={labels.playbackRate}
                onPress={() => quickTuningOpen.set(!quickTuningOpen())}
              >
                <Icon source={SETTINGS} size={18} color={quickTuningOpen() ? "onPrimary" : "onSecondaryContainer"} />
              </IconButton>
            </View>
            <View style={{ flex: 1, minHeight: 0 }}>
              <VenireNonModalSideDrawer
                open={quickTuningOpen()}
                variant="landscapeSplit"
                width={320}
                title={labels.playbackRate}
                onDismiss={() => quickTuningOpen.set(false)}
                drawerContent={drawerContent}
              >
                <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
                  {props.stageBuilder()}
                </View>
              </VenireNonModalSideDrawer>
            </View>
            {infoOpen() ? (
              <View style={{ paddingHorizontal: 12, paddingBottom: 6 }}>
                {showVideoInfoSheet({
                  controller: props.controller,
                  labels,
                  onClose: () => infoOpen.set(false),
                })}
              </View>
            ) : null}
            <View style={{ paddingHorizontal: 12, paddingVertical: 6 }}>
              <VideoControlOverlay
                snapshot={snapshot}
                controller={props.controller}
                labels={labels}
                pinned={pinned()}
                panelsOpen={panelsOpen}
                filter={props.filter}
                onFilterChanged={props.onFilterChanged}
                subtitleStyle={props.subtitleStyle}
                onSubtitleStyleChanged={props.onSubtitleStyleChanged}
                onScreenshot={props.onScreenshot}
                onFullscreen={() => {
                  props.controller.toggleFullscreen();
                  props.onToggleFullscreen?.();
                }}
                onTogglePip={props.onTogglePip}
                onOpenInfo={() => infoOpen.set(true)}
                onOpenPlaylist={() => selectedTab.set("playlist")}
                onOpenHistory={() => selectedTab.set("history")}
                onTogglePin={() => pinned.set(!pinned())}
                reduceMotion={props.reduceMotion}
                animateWave={props.animateWave}
              />
            </View>
          </View>
        )}
      </View>
      {!snapshot.isFullscreen ? (
        <View style={{ paddingVertical: 8 }}>
          <VenireFloatingDock
            testID="venire-media-floating-nav"
            destinations={destinations}
            selectedId={selectedTab()}
            accessibilityLabel="媒体播放器导航"
            onSelect={(id) => {
              if (id === "player" || id === "playlist" || id === "history") selectedTab.set(id);
            }}
          />
        </View>
      ) : null}
    </View>
  );
}
