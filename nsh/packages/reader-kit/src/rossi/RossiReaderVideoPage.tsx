/**
 * NSH-100: Independent Rossi Reader Video Page M3E Component.
 *
 * Parity target: `flutter/packages/venire_media_player/lib/src/view/video_control_overlay.dart`
 * - Floating scrub island stacked above the M3E adaptive transport toolbar.
 * - Reuses `nsh-m3 0.3.3` controls (`Button`, `ButtonGroup`, `ButtonGroupItem`,
 *   `Card`, `Chip`, `CircularProgressIndicator`, `Icon`, `IconButton`, `Slider`).
 * - Binds all surfaces/inks strictly to `useVenireExpressiveTheme()` semantic roles
 *   (no hardcoded color literals, single-line semantics via layout, vector icons via nsh-m3).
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
  PAUSE,
  PLAY_ARROW,
  REPEAT,
  REPEAT_ONE,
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
  /** Optional gesture feedback banner projected from Rust Core (`2.0×`, brightness/volume). */
  readonly gestureHint?: string | null;
  /** Optional native video host slot (L1 native video or future `venire-media-nshm`). */
  readonly renderNativeVideoHost?: (ctx: {
    readonly page: RossiVideoPageDescriptor;
    readonly session: RossiVideoSessionState;
  }) => unknown;
}

export function RossiReaderVideoPage(props: RossiReaderVideoPageProps) {
  const theme = useVenireExpressiveTheme();
  const scrub = () => getRossiVideoScrubProps(props.session);
  const route = () => props.session.route;
  const routeLabel = () => formatRossiVideoRouteLabel(route());
  const isFallback = () => route()?.reason === "libmpv_unavailable_fallback";
  const canPrev = () => props.session.currentPageIndex > 0;
  const canNext = () => props.session.currentPageIndex < props.session.totalPages - 1;
  const controls = () => props.session.controls;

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

      {/* Video surface slot */}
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
          <View style={{ flex: 1 }}>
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
          </View>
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
        <View class="flex-row items-center justify-between gap-[8px] px-[12px] py-[8px]">
          <View class="flex-row items-center gap-[4px]">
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
          </View>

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
        </View>
      </Card>
    </View>
  );
}
