// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_detail_ugoira_player.dart

import {
  cleanup,
  Each,
  effect,
  Image,
  Pressable,
  Show,
  signal,
  Text,
  View,
} from "nsh";
import { Button, Card } from "nsh-m3";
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

export interface PtiloDetailUgoiraPlayerProps {
  readonly illustId?: number;
  readonly gifPath?: string | null;
  readonly frames?: readonly UgoiraFrameMeta[];
  readonly frameCount?: number;
  readonly initialFrame?: number;
  readonly initialPlaying?: boolean;
  readonly initialSpeed?: number;
  readonly overlay?: boolean;
  readonly visible?: () => boolean;
  readonly loading?: boolean;
  readonly failed?: boolean;
  readonly fallback?: unknown;
  readonly onResolveGif?: (illustId: number) => Promise<UgoiraResolvedGif | null>;
  readonly onPlayingChanged?: (playing: boolean) => void;
  readonly onFrameChanged?: (frame: number) => void;
  readonly onSpeedChanged?: (speed: number) => void;
  readonly onRetry?: () => void;
  readonly onDispose?: () => void;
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

export function PtiloDetailUgoiraPlayerLayout(props: PtiloDetailUgoiraPlayerProps) {
  const theme = useVenireExpressiveTheme();
  const initialTotal = Math.max(
    1,
    props.frames?.length ?? props.frameCount ?? 12,
  );
  const playing = signal<boolean>(props.initialPlaying ?? true);
  const frame = signal<number>(clampUgoiraFrame(props.initialFrame ?? 0, initialTotal));
  const speed = signal<number>(
    Number.isFinite(props.initialSpeed) && (props.initialSpeed ?? 0) > 0
      ? (props.initialSpeed as number)
      : 1,
  );
  const resolvedGifPath = signal<string | null>(props.gifPath ?? null);
  const resolvedFrames = signal<readonly UgoiraFrameMeta[]>(props.frames ?? []);
  const localLoading = signal<boolean>(false);
  const localFailed = signal<boolean>(false);
  const resolveEpoch = signal<number>(0);

  const overlay = Boolean(props.overlay);
  const timetable = () => buildUgoiraTimetable(resolvedFrames());
  const totalFrames = () =>
    Math.max(1, timetable().frameCount || (props.frameCount ?? 12));
  const isLoading = () => Boolean(props.loading) || localLoading();
  const isFailed = () => Boolean(props.failed) || localFailed();
  const isVisible = () => (props.visible ? Boolean(props.visible()) : true);

  effect(() => {
    const _epoch = resolveEpoch();
    if (props.gifPath) {
      resolvedGifPath.set(props.gifPath);
      return;
    }
    if (!props.onResolveGif || !props.illustId || props.illustId <= 0) {
      return;
    }
    let cancelled = false;
    localLoading.set(true);
    localFailed.set(false);
    props
      .onResolveGif(props.illustId)
      .then((res) => {
        if (cancelled) return;
        if (res && res.gifPath) {
          resolvedGifPath.set(res.gifPath);
          if (res.frames && res.frames.length > 0) {
            resolvedFrames.set(res.frames);
          }
          localFailed.set(false);
        } else {
          localFailed.set(true);
        }
      })
      .catch(() => {
        if (!cancelled) {
          localFailed.set(true);
        }
      })
      .finally(() => {
        if (!cancelled) {
          localLoading.set(false);
        }
      });
    cleanup(() => {
      cancelled = true;
    });
  });

  effect(() => {
    const shouldTick = resolveUgoiraPlaybackTick({
      visible: isVisible(),
      playing: playing(),
      frameCount: totalFrames(),
      failed: isFailed(),
      loading: isLoading(),
    });
    if (!shouldTick) {
      return;
    }
    const currentIdx = clampUgoiraFrame(frame(), totalFrames());
    const frameDelay =
      timetable().frames[currentIdx]?.delayMs ?? UGOIRA_DEFAULT_FRAME_DELAY_MS;
    const delayMs = computeUgoiraFrameDelayMs(frameDelay, speed());
    const timer = setTimeout(() => {
      const next = nextUgoiraLoopFrame(frame(), totalFrames());
      frame.set(next);
      props.onFrameChanged?.(next);
    }, delayMs);
    cleanup(() => {
      clearTimeout(timer);
    });
  });

  cleanup(() => {
    props.onDispose?.();
  });

  const handleTogglePlay = () => {
    const next = !playing();
    playing.set(next);
    props.onPlayingChanged?.(next);
  };

  const handleStepFrame = (delta: number) => {
    if (playing()) {
      playing.set(false);
      props.onPlayingChanged?.(false);
    }
    const next = stepUgoiraFrame(frame(), delta, totalFrames());
    frame.set(next);
    props.onFrameChanged?.(next);
  };

  const handleSelectSpeed = (nextSpeed: number) => {
    speed.set(nextSpeed);
    props.onSpeedChanged?.(nextSpeed);
  };

  const handleCycleSpeed = () => {
    const nextSpeed = cycleUgoiraSpeed(speed());
    handleSelectSpeed(nextSpeed);
  };

  const handleRetry = () => {
    const reset = createUgoiraRetryState();
    localFailed.set(reset.failed);
    playing.set(reset.playing);
    speed.set(reset.speed);
    frame.set(reset.frame);
    resolveEpoch.set(resolveEpoch() + 1);
    props.onPlayingChanged?.(reset.playing);
    props.onSpeedChanged?.(reset.speed);
    props.onFrameChanged?.(reset.frame);
    props.onRetry?.();
  };

  const controls = (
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
        <Pressable
          testID="ugoira_play_toggle"
          role="button"
          accessibilityLabel={playing() ? "暂停动图播放" : "开始动图播放"}
          accessibilityState={{ pressed: playing() }}
          onPress={handleTogglePlay}
          style={() => ({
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
        </Pressable>

        <Pressable
          testID="ugoira_prev_frame"
          role="button"
          accessibilityLabel="上一帧"
          accessibilityState={{ disabled: frame() <= 0 }}
          disabled={frame() <= 0}
          onPress={() => handleStepFrame(-1)}
          style={() => ({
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
        </Pressable>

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

        <Pressable
          testID="ugoira_next_frame"
          role="button"
          accessibilityLabel="下一帧"
          accessibilityState={{ disabled: frame() >= totalFrames() - 1 }}
          disabled={frame() >= totalFrames() - 1}
          onPress={() => handleStepFrame(1)}
          style={() => ({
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
        </Pressable>

        <Pressable
          testID="ugoira_speed_cycle"
          role="button"
          accessibilityLabel={`切换倍速，当前 ${speed()} 倍速`}
          onPress={handleCycleSpeed}
          style={() => ({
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
        </Pressable>

        <View
          role="radiogroup"
          accessibilityLabel="播放倍速选项"
          style={{ flexDirection: "row", gap: 4 }}
        >
          <Each of={UGOIRA_SPEED_OPTIONS} key={(s) => String(s)}>
            {(s) => {
              const active = () => Math.abs(speed() - s) < 0.05;
              return (
                <Pressable
                  testID={`ugoira_speed_${String(s).replace(".", "_")}`}
                  role="radio"
                  accessibilityLabel={`设置播放倍速为 ${s} 倍`}
                  accessibilityState={{ selected: active(), checked: active() }}
                  onPress={() => handleSelectSpeed(s)}
                  style={() => ({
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
                </Pressable>
              );
            }}
          </Each>
        </View>
      </View>
    </Card>
  );

  const stageLabel = props.illustId
    ? `动图预览 #${props.illustId}`
    : "动图预览";

  return (
    <View
      testID="ugoira_player_root"
      role="region"
      accessibilityLabel={stageLabel}
      style={{
        position: "relative",
        flexDirection: "column",
        gap: overlay ? 0 : 8,
      }}
    >
      <View
        testID="ugoira_player_stage"
        style={() => ({
          minHeight: 180,
          borderRadius: 16,
          overflow: "hidden",
          padding: resolvedGifPath() ? 0 : 12,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: theme().scheme.surfaceContainerLow,
          borderWidth: 1,
          borderColor: theme().scheme.outlineVariant,
        })}
      >
        <Show
          when={() => Boolean(resolvedGifPath())}
          fallback={
            <Show
              when={() => Boolean(props.fallback)}
              fallback={
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                  <DetailGlyph
                    name="layers"
                    size={18}
                    color={() => theme().scheme.primary}
                  />
                  <Text
                    style={() => ({
                      fontSize: 12,
                      color: theme().scheme.onSurfaceVariant,
                    })}
                  >
                    {stageLabel}
                  </Text>
                </View>
              }
            >
              {props.fallback}
            </Show>
          }
        >
          <Image
            testID="ugoira_gif_image"
            src={resolvedGifPath() ?? ""}
            accessible
            accessibilityLabel={stageLabel}
            style={{
              width: "100%",
              height: 220,
              objectFit: "contain",
            }}
          />
        </Show>

        <Show when={() => overlay && !isFailed() && !isLoading()}>
          <View
            style={{
              position: "absolute",
              left: 10,
              right: 10,
              bottom: 10,
            }}
          >
            {controls}
          </View>
        </Show>
      </View>

      <Show
        when={() => isFailed()}
        fallback={
          <Show
            when={() => isLoading()}
            fallback={<Show when={() => !overlay}>{controls}</Show>}
          >
            <View
              testID="ugoira_loading_indicator"
              role="status"
              accessibilityLabel="正在解码动图帧"
              style={{ alignItems: "center", paddingVertical: 8 }}
            >
              <Text
                style={() => ({
                  fontSize: 12,
                  color: theme().scheme.onSurfaceVariant,
                })}
              >
                正在解码动图帧…
              </Text>
            </View>
          </Show>
        }
      >
        <View
          testID="ugoira_error_container"
          role="alert"
          accessibilityLabel="动图加载失败"
          style={() => ({
            padding: 10,
            borderRadius: 14,
            backgroundColor: theme().scheme.errorContainer,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
          })}
        >
          <Text
            style={() => ({
              fontSize: 12,
              fontWeight: "600",
              color: theme().scheme.onErrorContainer,
            })}
          >
            动图解码失败，请重试
          </Text>
          <Button
            testID="ugoira_retry_button"
            variant="tonal"
            accessibilityLabel="重试加载动图"
            onPress={handleRetry}
          >
            重试加载动图
          </Button>
        </View>
      </Show>
    </View>
  );
}

export function Tree_ptiloDetailPreview(props: PtiloDetailUgoiraPlayerProps) {
  return <PtiloDetailUgoiraPlayerLayout {...props} />;
}

export function Tree__PtiloDetailUgoiraPlayerState_build(
  props: PtiloDetailUgoiraPlayerProps,
) {
  return <PtiloDetailUgoiraPlayerLayout {...props} />;
}

export function Tree__PtiloDetailUgoiraPlayerState__layout(
  props: PtiloDetailUgoiraPlayerProps,
) {
  return <PtiloDetailUgoiraPlayerLayout {...props} />;
}
