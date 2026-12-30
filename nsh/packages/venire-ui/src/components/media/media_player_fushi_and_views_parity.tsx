/**
 * 1:1 Flutter -> NSH parity port of `flutter/packages/venire_media_player/lib/src/`:
 * - `fushi/fushi_desktop_player.dart` (re-exported from `./media_player_fushi_transport`)
 * - `fushi/fushi_host_transport.dart` (re-exported from `./media_player_fushi_transport`)
 * - `view/active_video_scope.dart` (re-exported from `./media_player_video_scope_parity`)
 * - `view/animation_progress_bar.dart` (`animationStrings`, `AnimationProgressBar`)
 */
import { Text, View, type JSX } from "nsh";
import { VENIRE_EXPRESSIVE_SURFACES } from "../../tokens/venire_theme";
import { clampParityNum } from "./media_player_fushi_transport";

export * from "./media_player_fushi_transport";
export * from "./media_player_video_scope_parity";

export interface AnimationTranslations {
  readonly animationPlay: string;
  readonly animationPause: string;
  readonly animationSpeed: string;
  animationFrame(frame: number, total: number): string;
}

export function animationStrings(locale?: string | null): AnimationTranslations {
  if (locale && locale.toLowerCase().startsWith("zh")) {
    return {
      animationPlay: "播放动图",
      animationPause: "暂停动图",
      animationSpeed: "倍速",
      animationFrame: (f, t) => `第 ${f} / ${t} 帧`,
    };
  }
  return {
    animationPlay: "Play animation",
    animationPause: "Pause animation",
    animationSpeed: "Speed",
    animationFrame: (f, t) => `Frame ${f} of ${t}`,
  };
}

export interface AnimationProgressBarProps {
  readonly frame: number;
  readonly frameCount: number;
  readonly playing: boolean;
  readonly speed: number;
  readonly onToggle: () => void;
  readonly onSeek: (frameIndex: number) => void;
  readonly onChangeSpeed: () => void;
  readonly overlay?: boolean;
  readonly compact?: boolean;
  readonly isDark?: boolean;
  readonly locale?: string;
  readonly toggleKey?: string;
  readonly counterKey?: string;
  readonly sliderKey?: string;
  readonly speedKey?: string;
}

export function AnimationProgressBar(props: AnimationProgressBarProps): JSX.Element {
  const palette = props.isDark !== false ? VENIRE_EXPRESSIVE_SURFACES.dark : VENIRE_EXPRESSIVE_SURFACES.light;
  const strings = animationStrings(props.locale ?? "zh-CN");
  const action = props.playing ? strings.animationPause : strings.animationPlay;
  const total = props.frameCount < 1 ? 1 : props.frameCount;
  const current = clampParityNum(props.frame, 0, total - 1);
  const progress = total === 1 ? 0 : current / (total - 1);
  const counter = `${current + 1}/${total}`;
  const speedText = `${props.speed.toFixed(props.speed % 1 === 0 ? 0 : 1)}×`;
  const frameLabel = strings.animationFrame(current + 1, total);
  const handleStepBack = () => { if (total > 1) props.onSeek(clampParityNum(current - 1, 0, total - 1)); };
  const handleStepNext = () => { if (total > 1) props.onSeek(clampParityNum(current + 1, 0, total - 1)); };

  return (
    <View
      testID={props.sliderKey ?? "animation-progress-bar"}
      style={{
        flexDirection: "row",
        alignItems: "center",
        columnGap: 6,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: props.overlay ? 999 : 0,
        backgroundColor: props.overlay ? palette.surfaceContainerHigh : palette.surfaceContainer,
      }}
    >
      <View
        testID={props.toggleKey ?? "animation-progress-toggle"}
        role="button"
        accessibilityLabel={action}
        onClick={props.onToggle}
        style={{
          width: 36,
          height: 36,
          borderRadius: 18,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: palette.primary,
          cursor: "pointer",
        }}
      >
        <Text style={{ fontSize: 13, fontWeight: "700", color: palette.onPrimary }}>
          {props.playing ? "❚❚" : "▶"}
        </Text>
      </View>
      <View
        role="button"
        accessibilityLabel={`动图进度条，${frameLabel}，点击跳至下一帧`}
        onClick={handleStepNext}
        onLongPress={handleStepBack}
        style={{ flex: 1, height: 24, justifyContent: "center", cursor: "pointer" }}
      >
        <View style={{ height: 6, borderRadius: 3, backgroundColor: palette.surfaceContainerHighest, overflow: "hidden" }}>
          <View style={{ height: 6, width: `${Math.round(progress * 100)}%`, borderRadius: 3, backgroundColor: palette.primary }} />
        </View>
      </View>
      <View style={{ width: props.compact ? 51 : 74, alignItems: "center" }}>
        <Text
          testID={props.counterKey ?? "animation-progress-counter"}
          style={{ fontSize: 12, fontWeight: "600", color: palette.onSurfaceVariant }}
        >
          {counter}
        </Text>
      </View>
      <View
        testID={props.speedKey ?? "animation-progress-speed"}
        role="button"
        accessibilityLabel={`切换动图播放倍速，当前 ${speedText}`}
        onClick={props.onChangeSpeed}
        style={{
          minWidth: 48,
          height: 36,
          paddingHorizontal: 6,
          borderRadius: 18,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: palette.secondaryContainer,
          cursor: "pointer",
        }}
      >
        <Text style={{ fontSize: 12, fontWeight: "600", color: palette.onSecondaryContainer }}>
          {speedText}
        </Text>
      </View>
    </View>
  );
}
