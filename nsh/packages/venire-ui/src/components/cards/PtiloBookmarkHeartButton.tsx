/**
 * Atomic 1:1 port of `BookmarkArtistAnchor` heart toggle button
 * (`bookmark_artist_cue_widget.dart`):
 * - Compact `32×32` target (`16×16` icon) on overlay cards; `40×40` (`18×18`) otherwise.
 * - Unbookmarked: white70 (`rgba(255,255,255,0.70)`) outline heart.
 * - Bookmarked: `props.color ?? theme().colors.tertiary` filled heart + critically-damped Spring scale pulse
 *   (`1.0 -> 0.80 -> 1.24 -> 1.0` over `240ms`, unified `surfaceCard` / `defaultSpatial`).
 * - Honors `reducedMotion` / `VenireMotionScope` (skips pulse animation when reduced/off).
 */

import { Canvas, cleanup, signal, View } from "nsh";
import {
  VENIRE_MOTION_DURATIONS,
  configureVenireLayoutSpring,
  useVenireMotion,
  type VenireMotionTier,
} from "../expressive/expressive_motion";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  evalBookmarkHeartScale,
  PTILO_CARD_NSH_SPRINGS,
  resolvePtiloCardMotionSpec,
} from "./PtiloCardMotion";

export interface PtiloBookmarkHeartButtonProps {
  readonly bookmarked: () => boolean;
  readonly onToggle: () => void;
  readonly compact?: boolean;
  readonly testID?: string;
  readonly accessibilityLabel?: string;
  /** Optional deterministic scale override for keyframe filmstrip capture. */
  readonly scaleOverride?: () => number;
  /** Optional explicit motion tier override. */
  readonly motionTier?: () => VenireMotionTier;
  /** Optional explicit reducedMotion override for tests & a11y preview. */
  readonly reducedMotion?: () => boolean;
  /** Optional bookmarked heart fill color override (defaults to theme().colors.tertiary). */
  readonly color?: string;
}

export function PtiloBookmarkHeartButton(props: PtiloBookmarkHeartButtonProps) {
  const motion = useVenireMotion();
  const theme = useVenireExpressiveTheme();
  const activeColor = () => props.color ?? theme().colors.tertiary;
  const pulseScale = signal(1.0);
  let animTimer: ReturnType<typeof setInterval> | undefined;

  cleanup(() => {
    if (animTimer !== undefined) {
      clearInterval(animTimer);
      animTimer = undefined;
    }
  });

  const activeSpec = () => {
    const scope = motion();
    return resolvePtiloCardMotionSpec(
      "bookmarkPulse",
      props.motionTier ? props.motionTier() : scope.tier,
      scope.systemReducedMotion,
      props.reducedMotion ? props.reducedMotion() : false,
    );
  };

  const triggerSpringPulse = () => {
    if (animTimer !== undefined) {
      clearInterval(animTimer);
      animTimer = undefined;
    }
    const spec = activeSpec();
    if (spec.isInstant || !spec.enableSpatialTransform) {
      pulseScale.set(1.0);
      return;
    }
    configureVenireLayoutSpring("surfaceCard", spec.tier, spec.isInstant);
    const start = Date.now();
    const duration = spec.durationMs > 0 ? spec.durationMs : VENIRE_MOTION_DURATIONS.defaultEffects;
    pulseScale.set(evalBookmarkHeartScale(0, spec));
    animTimer = setInterval(() => {
      const elapsed = Date.now() - start;
      pulseScale.set(evalBookmarkHeartScale(elapsed, spec));
      if (elapsed >= duration && animTimer !== undefined) {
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
  const currentScale = () => {
    const spec = activeSpec();
    if (spec.isInstant || !spec.enableSpatialTransform) return 1.0;
    return props.scaleOverride ? props.scaleOverride() : pulseScale();
  };

  return (
    <View
      role="button"
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel ?? (props.bookmarked() ? "取消收藏" : "收藏")}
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
        transitionProperty: "none",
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
            ctx.fillStyle = activeColor();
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
