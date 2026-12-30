// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_detail_ugoira_player.dart
// 从 ptilo_detail_ugoira_player.tsx 拆出的帧状态辅助函数、类型常量与独立控制栏组件。

import { Text, View } from "nsh";
import { Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";

export const UGOIRA_SPEED_OPTIONS = [0.5, 1, 1.5, 2] as const;
export const UGOIRA_DEFAULT_FRAME_DELAY_MS = 100;
export const UGOIRA_TIMETABLE_FALLBACK_DELAY_MS = 60;
export const UGOIRA_MIN_DELAY_MS = 10;
export const UGOIRA_MAX_DELAY_MS = 5000;

export interface UgoiraFrameMeta {
  readonly file?: string;
  readonly delayMs?: number;
  readonly delay?: number;
}

export interface UgoiraTimetableEntry {
  readonly index: number;
  readonly file: string;
  readonly delayMs: number;
  readonly startMs: number;
}

export interface UgoiraTimetable {
  readonly frameCount: number;
  readonly totalDurationMs: number;
  readonly frames: readonly UgoiraTimetableEntry[];
}

export interface UgoiraResolvedGif {
  readonly gifPath: string;
  readonly frameCount?: number;
  readonly frames?: readonly UgoiraFrameMeta[];
}

export interface UgoiraRetryState {
  readonly failed: false;
  readonly playing: true;
  readonly speed: 1;
  readonly frame: 0;
}

export interface UgoiraControlsBarProps {
  readonly playing: () => boolean;
  readonly frame: () => number;
  readonly totalFrames: () => number;
  readonly speed: () => number;
  readonly onTogglePlay: () => void;
  readonly onStepFrame: (delta: number) => void;
  readonly onCycleSpeed: () => void;
  readonly onSelectSpeed: (nextSpeed: number) => void;
}

export function clampUgoiraFrame(index: number, frameCount: number): number {
  if (!Number.isFinite(frameCount) || frameCount <= 0) {
    return 0;
  }
  const safeTotal = Math.floor(frameCount);
  if (safeTotal <= 0 || !Number.isFinite(index)) {
    return 0;
  }
  return Math.max(0, Math.min(safeTotal - 1, Math.floor(index)));
}

export function stepUgoiraFrame(
  currentFrame: number,
  delta: number,
  frameCount: number,
): number {
  const current = clampUgoiraFrame(currentFrame, frameCount);
  const safeDelta = Number.isFinite(delta) ? Math.trunc(delta) : 0;
  return clampUgoiraFrame(current + safeDelta, frameCount);
}

export function nextUgoiraLoopFrame(
  currentFrame: number,
  frameCount: number,
): number {
  if (!Number.isFinite(frameCount) || frameCount <= 0) {
    return 0;
  }
  const safeTotal = Math.floor(frameCount);
  if (safeTotal <= 0) {
    return 0;
  }
  const current = clampUgoiraFrame(currentFrame, safeTotal);
  return (current + 1) % safeTotal;
}

export function computeUgoiraFrameDelayMs(
  rawDelayMs: number,
  speed: number,
): number {
  const baseMs =
    Number.isFinite(rawDelayMs) && rawDelayMs > 0
      ? rawDelayMs
      : UGOIRA_DEFAULT_FRAME_DELAY_MS;
  const safeSpeed = Number.isFinite(speed) && speed > 0 ? speed : 1;
  return Math.max(1, Math.round(baseMs / safeSpeed));
}

export function cycleUgoiraSpeed(currentSpeed: number): number {
  if (!Number.isFinite(currentSpeed)) {
    return UGOIRA_SPEED_OPTIONS[1];
  }
  const matchedIndex = UGOIRA_SPEED_OPTIONS.findIndex(
    (option) => Math.abs(option - currentSpeed) < 0.05,
  );
  if (matchedIndex >= 0) {
    return UGOIRA_SPEED_OPTIONS[(matchedIndex + 1) % UGOIRA_SPEED_OPTIONS.length];
  }
  if (currentSpeed >= UGOIRA_SPEED_OPTIONS[UGOIRA_SPEED_OPTIONS.length - 1]) {
    return UGOIRA_SPEED_OPTIONS[0];
  }
  return (
    UGOIRA_SPEED_OPTIONS.find((option) => option > currentSpeed) ??
    UGOIRA_SPEED_OPTIONS[0]
  );
}

export function buildUgoiraTimetable(
  frames: readonly UgoiraFrameMeta[],
): UgoiraTimetable {
  if (!frames || frames.length === 0) {
    return { frameCount: 0, totalDurationMs: 0, frames: [] };
  }
  let cursorMs = 0;
  const entries: UgoiraTimetableEntry[] = frames.map((item, index) => {
    const rawDelay = item.delay ?? item.delayMs ?? UGOIRA_TIMETABLE_FALLBACK_DELAY_MS;
    const normalizedDelay = Number.isFinite(rawDelay)
      ? Math.max(UGOIRA_MIN_DELAY_MS, Math.min(UGOIRA_MAX_DELAY_MS, Math.round(rawDelay)))
      : UGOIRA_TIMETABLE_FALLBACK_DELAY_MS;
    const entry: UgoiraTimetableEntry = {
      index,
      file: item.file ?? `frame_${index}`,
      delayMs: normalizedDelay,
      startMs: cursorMs,
    };
    cursorMs += normalizedDelay;
    return entry;
  });
  return {
    frameCount: entries.length,
    totalDurationMs: cursorMs,
    frames: entries,
  };
}

export function resolveUgoiraPlaybackTick(params: {
  readonly visible: boolean;
  readonly playing: boolean;
  readonly frameCount: number;
  readonly failed?: boolean;
  readonly loading?: boolean;
}): boolean {
  if (!params.visible || !params.playing || params.failed || params.loading) {
    return false;
  }
  return Number.isFinite(params.frameCount) && Math.floor(params.frameCount) > 0;
}

export function createUgoiraRetryState(): UgoiraRetryState {
  return {
    failed: false,
    playing: true,
    speed: 1,
    frame: 0,
  };
}

export function UgoiraControlsBar(props: UgoiraControlsBarProps) {
  const theme = useVenireExpressiveTheme();
  const { playing, frame, totalFrames, speed } = props;

  return (
    <Card
      variant="filled"
      radius={18}
      containerColor={theme().scheme.surfaceContainerHighest}
    >
      <View
        testID="ugoira_controls_bar"
        role="toolbar"
        accessibilityLabel="动图播放控制栏"
        style={{
          paddingHorizontal: 10,
          paddingVertical: 8,
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
        }}
      >
        <View
          testID="ugoira_play_toggle"
          role="button"
          accessibilityLabel={playing() ? "暂停动图播放" : "开始动图播放"}
          accessibilityState={{ pressed: playing() }}
          onClick={props.onTogglePlay}
          style={() => ({
            cursor: "pointer",
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderRadius: 999,
            backgroundColor: theme().scheme.primaryContainer,
          })}
        >
          <Text
            style={() => ({
              fontSize: 11,
              fontWeight: "700",
              color: theme().scheme.onPrimaryContainer,
            })}
          >
            {playing() ? "暂停" : "播放"}
          </Text>
        </View>

        <View
          testID="ugoira_prev_frame"
          role="button"
          accessibilityLabel="上一帧"
          accessibilityState={{ disabled: frame() <= 0 }}
          onClick={() => { if (!(frame() <= 0)) { props.onStepFrame(-1); } }}
          style={() => ({
            cursor: (frame() <= 0) ? "default" : "pointer",
            width: 28,
            height: 28,
            borderRadius: 999,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: theme().scheme.surfaceContainerHigh,
            opacity: frame() <= 0 ? 0.45 : 1,
          })}
        >
          <DetailGlyph
            name="back"
            size={14}
            color={() => theme().scheme.onSurfaceVariant}
          />
        </View>

        <Text
          testID="ugoira_frame_counter"
          role="status"
          accessibilityLabel={`当前第 ${frame() + 1} 帧，共 ${totalFrames()} 帧`}
          style={() => ({
            flex: 1,
            fontSize: 11,
            fontWeight: "600",
            textAlign: "center",
            color: theme().scheme.onSurfaceVariant,
          })}
        >
          {`帧 ${frame() + 1} / ${totalFrames()}`}
        </Text>

        <View
          testID="ugoira_next_frame"
          role="button"
          accessibilityLabel="下一帧"
          accessibilityState={{ disabled: frame() >= totalFrames() - 1 }}
          onClick={() => { if (!(frame() >= totalFrames() - 1)) { props.onStepFrame(1); } }}
          style={() => ({
            cursor: (frame() >= totalFrames() - 1) ? "default" : "pointer",
            width: 28,
            height: 28,
            borderRadius: 999,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: theme().scheme.surfaceContainerHigh,
            opacity: frame() >= totalFrames() - 1 ? 0.45 : 1,
          })}
        >
          <DetailGlyph
            name="chevronRight"
            size={14}
            color={() => theme().scheme.onSurfaceVariant}
          />
        </View>

        <View
          testID="ugoira_speed_cycle"
          role="button"
          accessibilityLabel={`切换倍速，当前 ${speed()} 倍速`}
          onClick={props.onCycleSpeed}
          style={() => ({
            cursor: "pointer",
            paddingHorizontal: 8,
            paddingVertical: 5,
            borderRadius: 999,
            backgroundColor: theme().scheme.tertiaryContainer,
          })}
        >
          <Text
            style={() => ({
              fontSize: 10,
              fontWeight: "700",
              color: theme().scheme.onTertiaryContainer,
            })}
          >
            {`${speed()}×`}
          </Text>
        </View>

        <View
          role="radiogroup"
          accessibilityLabel="播放倍速选项"
          style={{ flexDirection: "row", gap: 4 }}
        >
          {UGOIRA_SPEED_OPTIONS.map((s) => {
              const active = () => Math.abs(speed() - s) < 0.05;
              return (
                <View
                  testID={`ugoira_speed_${String(s).replace(".", "_")}`}
                  role="radio"
                  accessibilityLabel={`设置播放倍速为 ${s} 倍`}
                  accessibilityState={{ selected: active(), checked: active() }}
                  onClick={() => props.onSelectSpeed(s)}
                  style={() => ({
            cursor: "pointer",
                    paddingHorizontal: 7,
                    paddingVertical: 4,
                    borderRadius: 999,
                    backgroundColor: active()
                      ? theme().scheme.secondaryContainer
                      : theme().scheme.surfaceContainerHigh,
                  })}
                >
                  <Text
                    style={() => ({
                      fontSize: 10,
                      fontWeight: active() ? "700" : "500",
                      color: active()
                        ? theme().scheme.onSecondaryContainer
                        : theme().scheme.onSurfaceVariant,
                    })}
                  >
                    {`${s}x`}
                  </Text>
                </View>
              );
            })}
        </View>
      </View>
    </Card>
  );
}
