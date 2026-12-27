/**
 * Atomic 1:1 port of `BookmarkArtistAnchor` heart toggle button
 * (`bookmark_artist_cue_widget.dart`):
 * - Compact `32×32` target (`16×16` icon) on overlay cards; `40×40` (`18×18`) otherwise.
 * - Unbookmarked: white70 (`rgba(255,255,255,0.70)`) outline heart.
 * - Bookmarked: `#81D4C2` filled heart + critically-damped Spring scale pulse
 *   (`1.0 -> 0.80 -> 1.24 -> 1.0` over `240ms`, `VenireMotion.defaultSpatial`).
 */

import { Canvas, signal, View } from "nsh";
import { evalBookmarkHeartScale, PTILO_CARD_NSH_SPRINGS } from "./PtiloCardMotion";

export interface PtiloBookmarkHeartButtonProps {
  readonly bookmarked: () => boolean;
  readonly onToggle: () => void;
  readonly compact?: boolean;
  readonly testID?: string;
  readonly accessibilityLabel?: string;
  /** Optional deterministic scale override for keyframe filmstrip capture. */
  readonly scaleOverride?: () => number;
}

export function PtiloBookmarkHeartButton(props: PtiloBookmarkHeartButtonProps) {
  const pulseScale = signal(1.0);
  let animTimer: ReturnType<typeof setInterval> | undefined;

  const triggerSpringPulse = () => {
    if (animTimer !== undefined) {
      clearInterval(animTimer);
      animTimer = undefined;
    }
    const start = Date.now();
    pulseScale.set(evalBookmarkHeartScale(0));
    animTimer = setInterval(() => {
      const elapsed = Date.now() - start;
      pulseScale.set(evalBookmarkHeartScale(elapsed));
      if (elapsed >= 240 && animTimer !== undefined) {
        clearInterval(animTimer);
        animTimer = undefined;
        pulseScale.set(1.0);
      }
    }, 16);
  };

  const handlePress = () => {
    const next = !props.bookmarked();
    props.onToggle();
    if (next) {
      triggerSpringPulse();
    } else {
      pulseScale.set(1.0);
    }
  };

  const buttonSize = props.compact ? 32 : 40;
  const iconSize = props.compact ? 16 : 18;
  const currentScale = () =>
    props.scaleOverride ? props.scaleOverride() : pulseScale();

  return (
    <View
      role="button"
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel ?? "收藏"}
      accessibilityState={{ pressed: props.bookmarked() }}
      onPress={handlePress}
      style={{
        width: buttonSize,
        height: buttonSize,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 999,
        cursor: "pointer",
        transform: [{ scale: currentScale() }],
        transitionProperty: "transform",
        transitionTimingFunction: PTILO_CARD_NSH_SPRINGS.defaultSpatial,
      }}
    >
      <Canvas
        style={{ width: iconSize, height: iconSize }}
        draw={(ctx, size) => {
          const s = Math.min(size.width, size.height);
          const u = s / 24;
          const active = props.bookmarked();

          ctx.save();
          ctx.beginPath();
          ctx.moveTo(12 * u, 20.4 * u);
          ctx.bezierCurveTo(4.6 * u, 14.8 * u, 3.2 * u, 9.2 * u, 6.8 * u, 6.0 * u);
          ctx.bezierCurveTo(9.1 * u, 4.0 * u, 11.3 * u, 5.6 * u, 12 * u, 7.5 * u);
          ctx.bezierCurveTo(12.7 * u, 5.6 * u, 14.9 * u, 4.0 * u, 17.2 * u, 6.0 * u);
          ctx.bezierCurveTo(20.8 * u, 9.2 * u, 19.4 * u, 14.8 * u, 12 * u, 20.4 * u);
          ctx.closePath();

          if (active) {
            ctx.fillStyle = "#81D4C2";
            ctx.fill();
          } else {
            ctx.strokeStyle = "rgba(255, 255, 255, 0.70)";
            ctx.lineWidth = 2.0 * u;
            ctx.lineCap = "round";
            ctx.lineJoin = "round";
            ctx.stroke();
          }
          ctx.restore();
        }}
      />
    </View>
  );
}
