// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_detail_ugoira_player.dart

import { cleanup, effect, Image, Show, signal, Text, View } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";
import {
  buildUgoiraTimetable,
  clampUgoiraFrame,
  computeUgoiraFrameDelayMs,
  createUgoiraRetryState,
  cycleUgoiraSpeed,
  nextUgoiraLoopFrame,
  resolveUgoiraPlaybackTick,
  stepUgoiraFrame,
  UGOIRA_DEFAULT_FRAME_DELAY_MS,
  UGOIRA_MAX_DELAY_MS,
  UGOIRA_MIN_DELAY_MS,
  UGOIRA_SPEED_OPTIONS,
  UGOIRA_TIMETABLE_FALLBACK_DELAY_MS,
  UgoiraControlsBar,
  type UgoiraFrameMeta,
  type UgoiraResolvedGif,
  type UgoiraRetryState,
  type UgoiraTimetable,
  type UgoiraTimetableEntry,
} from "./ptilo_detail_ugoira_player_parts";

export {
  buildUgoiraTimetable,
  clampUgoiraFrame,
  computeUgoiraFrameDelayMs,
  createUgoiraRetryState,
  cycleUgoiraSpeed,
  nextUgoiraLoopFrame,
  resolveUgoiraPlaybackTick,
  stepUgoiraFrame,
  UGOIRA_DEFAULT_FRAME_DELAY_MS,
  UGOIRA_MAX_DELAY_MS,
  UGOIRA_MIN_DELAY_MS,
  UGOIRA_SPEED_OPTIONS,
  UGOIRA_TIMETABLE_FALLBACK_DELAY_MS,
};

export type {
  UgoiraFrameMeta,
  UgoiraResolvedGif,
  UgoiraRetryState,
  UgoiraTimetable,
  UgoiraTimetableEntry,
};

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
    <UgoiraControlsBar
      playing={playing}
      frame={frame}
      totalFrames={totalFrames}
      speed={speed}
      onTogglePlay={handleTogglePlay}
      onStepFrame={handleStepFrame}
      onCycleSpeed={handleCycleSpeed}
      onSelectSpeed={handleSelectSpeed}
    />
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
