/**
 * NSH-100: Independent Rossi Reader Video Page M3E Component.
 *
 * Parity target: `flutter/packages/venire_media_player/lib/src/view/video_control_overlay.dart`
 * - Floating scrub island stacked above the M3E adaptive transport toolbar.
 * - Supports `compact` single-row capsule mode matching Flutter's `compact` branch.
 * - Supports active backend Pill (`Rossi` / `Fushi` / `WebView` / route label),
 *   pin/unpin toggle (`rossi-video-pin-controls`), frame step (`-1`/`+1`),
 *   A-B loop toggle, audio-only toggle, and optional fullscreen trigger.
 * - Reuses `nsh-m3 0.3.3` controls (`Button`, `ButtonGroup`, `ButtonGroupItem`,
 *   `Card`, `Chip`, `CircularProgressIndicator`, `Icon`, `IconButton`, `Slider`).
 * - Binds all surfaces/inks strictly to `useVenireExpressiveTheme()` semantic roles
 *   (no hardcoded color literals, vector icons via nsh-m3).
 * - Playback & gesture state machine sunk into pure Rust Core
 *   (`core/venire_state_core/src/domain/rossi_video_page.rs`).
 */

import { Text, View } from "nsh";
import {
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Card,
  Chip,
  CircularProgressIndicator,
  Icon,
  IconButton,
  Slider,
} from "nsh-m3";
import {
  CHEVRON_LEFT,
  CHEVRON_RIGHT,
  CLOSE,
  FAST_FORWARD,
  FAST_REWIND,
  FULLSCREEN,
  HEADPHONES,
  PAUSE,
  PLAY_ARROW,
  PLAY_CIRCLE,
  PUSH_PIN,
  REPEAT,
  REPEAT_ONE,
  SKIP_NEXT,
  SKIP_PREVIOUS,
  SWAP_HORIZ,
  VOLUME_OFF,
  VOLUME_UP,
  WARNING,
} from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";
import {
  DEFAULT_SEEK_STEP_MS,
  PLAYBACK_RATE_PRESETS,
  formatPlaybackRate,
  formatRossiVideoRouteLabel,
  getRossiVideoScrubProps,
  type RossiVideoPageDescriptor,
  type RossiVideoSessionState,
} from "./rossi_video_page_contract";

export interface RossiReaderVideoPageProps {
  readonly session: RossiVideoSessionState;
  readonly page: RossiVideoPageDescriptor;
  readonly onTogglePlayPause: () => void;
  readonly onSeekRelative: (deltaMs: number) => void;
  readonly onScrubChange: (fraction: number) => void;
  readonly onScrubCommit: () => void;
  readonly onSetRate: (rate: number) => void;
  readonly onToggleMute: () => void;
  readonly onCycleLoopMode: () => void;
  readonly onPrevPage: () => void;
  readonly onNextPage: () => void;
  readonly onCloseSession: () => void;
  /** Compact single-row floating capsule mode (aligned with Flutter `compact` branch). */
  readonly compact?: boolean;
  /** Optional pin controls state & handler (aligned with `video-pin-controls`). */
  readonly pinned?: boolean;
  readonly onTogglePin?: () => void;
  /** Optional frame step handler (`-1` / `+1` frame). */
  readonly onStepFrame?: (delta: number) => void;
  /** Optional audio-only toggle state & handler. */
  readonly audioOnly?: boolean;
  readonly onToggleAudioOnly?: () => void;
  /** Optional fullscreen handler. */
  readonly onFullscreen?: () => void;
  /** Optional active backend label/id & switch callback (aligned with `_BackendPillButton`). */
  readonly activeBackendId?: string | null;
  readonly onSwitchBackend?: () => void;
  /** Optional gesture feedback banner projected from Rust Core (`2.0×`, brightness/volume). */
  readonly gestureHint?: string | null;
  /** Optional native video host slot (`dev.venire/media` / `NativePlaybackSurface` or L1 video). */
  readonly renderNativeVideoHost?: (ctx: {
    readonly page: RossiVideoPageDescriptor;
    readonly session: RossiVideoSessionState;
  }) => unknown;
}

function formatBackendPillLabel(backendId: string | null | undefined, routeLabel: string): string {
  if (!backendId) return routeLabel;
  if (backendId.startsWith("rossi.")) return "Rossi";
  if (backendId.startsWith("fushi.")) return "Fushi";
  if (backendId.startsWith("webview.")) return "WebView";
  return backendId;
}

export function RossiReaderVideoPage(props: RossiReaderVideoPageProps) {
  const theme = useVenireExpressiveTheme();
  const scrub = () => getRossiVideoScrubProps(props.session);
  const route = () => props.session.route;
  const routeLabel = () => formatRossiVideoRouteLabel(route());
  const backendLabel = () => formatBackendPillLabel(props.activeBackendId, routeLabel());
  const isFallback = () => route()?.reason === "libmpv_unavailable_fallback";
  const canPrev = () => props.session.currentPageIndex > 0;
  const canNext = () => props.session.currentPageIndex < props.session.totalPages - 1;
  const controls = () => props.session.controls;

  const scrubSlider = (
    <Slider
      testID="rossi-video-scrub-slider"
      size={scrub().size}
      min={scrub().min}
      max={scrub().max}
      step={scrub().step}
      value={scrub().value}
      valueIndicator={false}
      disabled={scrub().disabled || isFallback()}
      onValueChange={props.onScrubChange}
      onChangeEnd={props.onScrubCommit}
    />
  );

  if (props.compact) {
    return (
      <View
        testID="rossi-video-compact-controls"
        class="w-full flex-row items-center gap-[6px] px-[8px] py-[4px]"
        style={{
          borderRadius: 20,
          borderWidth: 1,
          borderColor: theme().colors.outlineVariant,
          backgroundColor: theme().colors.surfaceContainerHigh,
        }}
      >
        <IconButton
          testID="rossi-video-play-btn"
          size="small"
          variant="filled"
          disabled={isFallback()}
          accessibilityLabel={controls().playing ? "暂停" : "播放"}
          onPress={props.onTogglePlayPause}
        >
          <Icon
            source={controls().playing ? PAUSE : PLAY_ARROW}
            size={18}
            color="onPrimary"
          />
        </IconButton>
        <View style={{ flex: 1, minWidth: 0 }}>{scrubSlider}</View>
        <Text
          testID="rossi-video-clock"
          class="text-[12px]"
          style={{ color: theme().colors.onSurfaceVariant }}
        >
          {scrub().clockText}
        </Text>
        {props.onFullscreen ? (
          <IconButton
            testID="rossi-video-compact-fullscreen"
            size="small"
            variant="tonal"
            accessibilityLabel="全屏"
            onPress={props.onFullscreen}
          >
            <Icon source={FULLSCREEN} size={18} color="onSecondaryContainer" />
          </IconButton>
        ) : null}
      </View>
    );
  }

  return (
    <View
      testID="rossi-reader-video-page"
      class="w-full flex-col gap-[10px] p-[12px]"
      style={{
        flex: 1,
        minHeight: 0,
        backgroundColor: theme().colors.surfaceContainerLowest,
      }}
    >
      {/* Top status & chapter navigation bar */}
      <Card variant="filled" radius={16} containerColor="surfaceContainerLow">
        <View class="flex-row items-center justify-between gap-[8px] px-[12px] py-[8px]">
          <View class="flex-row items-center gap-[8px]">
            <IconButton
              testID="rossi-video-prev-page"
              size="small"
              variant="tonal"
              disabled={!canPrev()}
              accessibilityLabel="上一页"
              onPress={props.onPrevPage}
            >
              <Icon source={CHEVRON_LEFT} size={18} color="onSecondaryContainer" />
            </IconButton>
            <IconButton
              testID="rossi-video-next-page"
              size="small"
              variant="tonal"
              disabled={!canNext()}
              accessibilityLabel="下一页"
              onPress={props.onNextPage}
            >
              <Icon source={CHEVRON_RIGHT} size={18} color="onSecondaryContainer" />
            </IconButton>
            <Text class="text-[14px] font-semibold" style={{ color: theme().colors.onSurface }}>
              {props.page.title ?? `视频页 ${props.session.currentPageIndex + 1} / ${props.session.totalPages}`}
            </Text>
          </View>
          <View class="flex-row items-center gap-[8px]">
            <View
              testID="rossi-video-backend-pill"
              role="button"
              accessibilityLabel={props.onSwitchBackend ? `切换播放器后端 ${backendLabel()}` : backendLabel()}
              onPress={props.onSwitchBackend}
              class="flex-row items-center gap-[4px] px-[10px] py-[6px]"
              style={{
                borderRadius: 999,
                backgroundColor: props.onSwitchBackend
                  ? theme().colors.secondaryContainer
                  : theme().colors.surfaceContainerHigh,
              }}
            >
              <Icon
                source={PLAY_CIRCLE}
                size={14}
                color={props.onSwitchBackend ? "onSecondaryContainer" : "onSurfaceVariant"}
              />
              <Text
                class="text-[12px] font-semibold"
                style={{
                  color: props.onSwitchBackend
                    ? theme().colors.onSecondaryContainer
                    : theme().colors.onSurfaceVariant,
                }}
              >
                {backendLabel()}
              </Text>
              {props.onSwitchBackend ? (
                <Icon source={SWAP_HORIZ} size={14} color="onSecondaryContainer" />
              ) : null}
            </View>
            <Chip
              testID="rossi-video-route-chip"
              variant="assist"
              label={routeLabel()}
            />
            <IconButton
              testID="rossi-video-close-session"
              size="small"
              variant="standard"
              accessibilityLabel="关闭阅读会话"
              onPress={props.onCloseSession}
            >
              <Icon source={CLOSE} size={18} color="onSurfaceVariant" />
            </IconButton>
          </View>
        </View>
      </Card>

      {/* Video surface slot (`dev.venire/media` native host or clean fallback) */}
      <View
        testID="rossi-video-surface-slot"
        class="w-full items-center justify-center"
        style={{
          flex: 1,
          minHeight: 180,
          borderRadius: 16,
          overflow: "hidden",
          backgroundColor: theme().colors.surfaceContainer,
          borderWidth: 1,
          borderColor: theme().colors.outlineVariant,
        }}
      >
        {props.renderNativeVideoHost ? (
          props.renderNativeVideoHost({ page: props.page, session: props.session }) as any
        ) : isFallback() ? (
          <View class="p-[20px] items-center gap-[8px]">
            <Icon source={WARNING} size={28} color="error" />
            <Text class="text-[14px] font-semibold" style={{ color: theme().colors.onSurface }}>
              libmpv 不可用，已切换降级模式
            </Text>
            <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
              仍可正常使用上下页导航与会话关闭控制。
            </Text>
            <View class="flex-row items-center gap-[8px]">
              <Button
                variant="tonal"
                size="small"
                label="上一页"
                disabled={!canPrev()}
                onPress={props.onPrevPage}
              />
              <Button
                variant="tonal"
                size="small"
                label="下一页"
                disabled={!canNext()}
                onPress={props.onNextPage}
              />
            </View>
          </View>
        ) : (
          <View class="p-[20px] items-center gap-[10px]">
            {controls().buffering || controls().phase === "opening" ? (
              <CircularProgressIndicator size={28} wavy />
            ) : (
              <Icon
                source={controls().playing ? PAUSE : PLAY_ARROW}
                size={32}
                color="primary"
              />
            )}
            <Text class="text-[13px]" style={{ color: theme().colors.onSurfaceVariant }}>
              {`${routeLabel()} · ${scrub().clockText}`}
            </Text>
            {props.gestureHint ? (
              <Chip
                testID="rossi-video-gesture-hint"
                variant="assist"
                label={props.gestureHint}
              />
            ) : null}
          </View>
        )}
      </View>

      {/* Floating scrub island (aligned with Flutter video_control_overlay.dart) */}
      <Card variant="filled" radius={20} containerColor="surfaceContainerHigh">
        <View class="flex-row items-center justify-between gap-[10px] px-[12px] py-[4px]">
          <View style={{ flex: 1 }}>{scrubSlider}</View>
          <Text
            testID="rossi-video-clock"
            class="text-[12px]"
            style={{ color: theme().colors.onSurfaceVariant }}
          >
            {scrub().clockText}
          </Text>
        </View>
      </Card>

      {/* Bottom M3E adaptive transport & tuning toolbar */}
      <Card variant="filled" radius={20} containerColor="surfaceContainerLow">
        <View class="flex-row items-center justify-between gap-[8px] px-[12px] py-[8px]" style={{ flexWrap: "wrap" }}>
          <View class="flex-row items-center gap-[4px]">
            {props.onStepFrame ? (
              <IconButton
                testID="rossi-video-step-back-btn"
                size="small"
                variant="standard"
                disabled={isFallback()}
                accessibilityLabel="上一帧"
                onPress={() => props.onStepFrame?.(-1)}
              >
                <Icon source={SKIP_PREVIOUS} size={18} color="onSurface" />
              </IconButton>
            ) : null}
            <IconButton
              testID="rossi-video-rewind-btn"
              size="small"
              variant="tonal"
              disabled={isFallback()}
              accessibilityLabel="快退 10 秒"
              onPress={() => props.onSeekRelative(-DEFAULT_SEEK_STEP_MS)}
            >
              <Icon source={FAST_REWIND} size={18} color="onSecondaryContainer" />
            </IconButton>
            <IconButton
              testID="rossi-video-play-btn"
              size="medium"
              variant="filled"
              disabled={isFallback()}
              accessibilityLabel={controls().playing ? "暂停" : "播放"}
              onPress={props.onTogglePlayPause}
            >
              <Icon
                source={controls().playing ? PAUSE : PLAY_ARROW}
                size={20}
                color="onPrimary"
              />
            </IconButton>
            <IconButton
              testID="rossi-video-forward-btn"
              size="small"
              variant="tonal"
              disabled={isFallback()}
              accessibilityLabel="快进 10 秒"
              onPress={() => props.onSeekRelative(DEFAULT_SEEK_STEP_MS)}
            >
              <Icon source={FAST_FORWARD} size={18} color="onSecondaryContainer" />
            </IconButton>
            {props.onStepFrame ? (
              <IconButton
                testID="rossi-video-step-forward-btn"
                size="small"
                variant="standard"
                disabled={isFallback()}
                accessibilityLabel="下一帧"
                onPress={() => props.onStepFrame?.(1)}
              >
                <Icon source={SKIP_NEXT} size={18} color="onSurface" />
              </IconButton>
            ) : null}
            <IconButton
              testID="rossi-video-mute-btn"
              size="small"
              variant="standard"
              accessibilityLabel={controls().muted ? "取消静音" : "静音"}
              onPress={props.onToggleMute}
            >
              <Icon
                source={controls().muted ? VOLUME_OFF : VOLUME_UP}
                size={18}
                color="onSurface"
              />
            </IconButton>
            <IconButton
              testID="rossi-video-loop-btn"
              size="small"
              variant="standard"
              accessibilityLabel={`循环模式：${controls().loopMode}`}
              onPress={props.onCycleLoopMode}
            >
              <Icon
                source={controls().loopMode === "single" ? REPEAT_ONE : REPEAT}
                size={18}
                color={controls().loopMode === "none" ? "onSurfaceVariant" : "primary"}
              />
            </IconButton>
            {props.onToggleAudioOnly ? (
              <IconButton
                testID="rossi-video-audio-only-btn"
                size="small"
                variant={props.audioOnly ? "filled" : "standard"}
                accessibilityLabel="纯音频模式"
                onPress={props.onToggleAudioOnly}
              >
                <Icon
                  source={HEADPHONES}
                  size={18}
                  color={props.audioOnly ? "onPrimary" : "onSurface"}
                />
              </IconButton>
            ) : null}
          </View>

          <View class="flex-row items-center gap-[6px]">
            <ButtonGroup
              variant="connected"
              size="extraSmall"
              accessibilityLabel="播放倍速"
            >
              {PLAYBACK_RATE_PRESETS.map((rate) => (
                <ButtonGroupItem
                  label={formatPlaybackRate(rate)}
                  selected={Math.abs(controls().playbackRate - rate) < 0.001}
                  disabled={isFallback()}
                  onPress={() => props.onSetRate(rate)}
                />
              ))}
            </ButtonGroup>
            {props.onTogglePin ? (
              <IconButton
                testID="rossi-video-pin-controls"
                size="small"
                variant={props.pinned ? "filled" : "standard"}
                accessibilityLabel={props.pinned ? "取消固定控制栏" : "固定控制栏"}
                onPress={props.onTogglePin}
              >
                <Icon
                  source={PUSH_PIN}
                  size={18}
                  color={props.pinned ? "onPrimary" : "onSurface"}
                />
              </IconButton>
            ) : null}
            {props.onFullscreen ? (
              <IconButton
                testID="rossi-video-fullscreen-btn"
                size="small"
                variant="standard"
                accessibilityLabel="全屏"
                onPress={props.onFullscreen}
              >
                <Icon source={FULLSCREEN} size={18} color="onSurface" />
              </IconButton>
            ) : null}
          </View>
        </View>
      </Card>
    </View>
  );
}
