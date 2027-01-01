/**
 * Yoin-refined Material 3 Expressive single-capsule composite toggle
 * (`components.swipe_toggle_capsule`).
 *
 * Flutter source of truth:
 * - `flutter/packages/venire_design_system/lib/src/ui/venire_swipe_toggle_capsule.dart`
 *
 * Reuses Batch 1/2 foundations:
 * - `useVenireExpressiveTheme` (surface/accent/outline tokens)
 * - `useVenireMotion` / `configureVenireLayoutSpring` (4-tier critically-damped motion)
 * - `VenireSuperellipseSurface` / `VENIRE_SHAPE_TOKENS` / `traceSuperellipsePath`
 */

import { Canvas, cleanup, signal, View, type JSX } from "nsh";
import { Tooltip } from "nsh-m3";
import {
  configureVenireLayoutSpring,
  useVenireMotion,
} from "./expressive_motion";
import { useVenireExpressiveTheme } from "./expressive_theme";
import { useVenireActionGlow } from "./VenireActionGlowLayer";
import {
  traceSuperellipsePath,
  VENIRE_SHAPE_TOKENS,
} from "./VenireSuperellipse";
import { lerpHexColor, withHexAlpha } from "./VenireSurfaceTint";

export type VenireSwipeAxis = "horizontal" | "vertical";

/** Canonical gesture commit & edge indicator constants matching Flutter source. */
export const VENIRE_SWIPE_TOGGLE_CONSTANTS = {
  horizontalCommitDp: 22.0,
  verticalCommitDp: 20.0,
  horizontalVelocityThreshold: 240.0,
  verticalVelocityThreshold: 220.0,
  velocityMinDragDp: 6.0,
  fillLowCommit: 0.38,
  fillHighCommit: 0.62,
  edgeIndicatorStroke: 2.5,
  edgeIndicatorInset: 7.0,
} as const;

export function resolveSwipeToggleTravel(
  width: number,
  height: number,
  axis: VenireSwipeAxis,
): number {
  return axis === "horizontal"
    ? Math.max(width * 0.72, 48.0)
    : Math.max(height * 1.1, 44.0);
}

export interface ResolveSwipeToggleCommitInput {
  readonly currentActive: boolean;
  readonly dragAccum: number;
  readonly fill: number;
  readonly signedVelocity: number;
  readonly axis: VenireSwipeAxis;
}

/**
 * Pure swipe commit resolver aligned 1:1 with Dart `_resolveSwipeCommit`.
 * Returns `true` to activate, `false` to deactivate, or `null` to snap back.
 */
export function resolveSwipeToggleCommit(
  input: ResolveSwipeToggleCommitInput,
): boolean | null {
  const dist =
    input.axis === "horizontal"
      ? VENIRE_SWIPE_TOGGLE_CONSTANTS.horizontalCommitDp
      : VENIRE_SWIPE_TOGGLE_CONSTANTS.verticalCommitDp;
  const vel =
    input.axis === "horizontal"
      ? VENIRE_SWIPE_TOGGLE_CONSTANTS.horizontalVelocityThreshold
      : VENIRE_SWIPE_TOGGLE_CONSTANTS.verticalVelocityThreshold;

  if (
    !input.currentActive &&
    (input.dragAccum >= dist ||
      input.fill >= VENIRE_SWIPE_TOGGLE_CONSTANTS.fillLowCommit ||
      (input.signedVelocity >= vel &&
        input.dragAccum > VENIRE_SWIPE_TOGGLE_CONSTANTS.velocityMinDragDp))
  ) {
    return true;
  }

  if (
    input.currentActive &&
    (input.dragAccum <= -dist ||
      input.fill <= VENIRE_SWIPE_TOGGLE_CONSTANTS.fillHighCommit ||
      (input.signedVelocity <= -vel &&
        input.dragAccum < -VENIRE_SWIPE_TOGGLE_CONSTANTS.velocityMinDragDp))
  ) {
    return false;
  }

  return null;
}

export interface VenireSwipeToggleCapsuleProps {
  readonly active: boolean;
  readonly onTap?: () => void;
  readonly onToggle?: (next: boolean) => void;
  readonly onLongPressStart?: () => void;
  readonly onLongPressEnd?: () => void;
  readonly swipeAxis?: VenireSwipeAxis;
  readonly height?: number;
  readonly minWidth?: number;
  readonly paddingHorizontal?: number;
  readonly trackColor?: string;
  readonly fillColor?: string;
  readonly inactiveForegroundColor?: string;
  readonly activeForegroundColor?: string;
  readonly outlineColor?: string;
  readonly tooltip?: string | null;
  readonly accessibilityLabel?: string | null;
  readonly enabled?: boolean;
  readonly testID?: string;
  readonly children?: JSX.Element;
}

const LONG_PRESS_DELAY_MS = 500;

export function VenireSwipeToggleCapsule(props: VenireSwipeToggleCapsuleProps) {
  const theme = useVenireExpressiveTheme();
  const motion = useVenireMotion();
  const glowController = useVenireActionGlow();

  const pressed = signal(false);
  const dragging = signal(false);
  const dragFill = signal<number | null>(null);
  const measuredW = signal(props.minWidth ?? 44.0);
  const measuredH = signal(props.height ?? 44.0);
  const layoutOriginX = signal(0);
  const layoutOriginY = signal(0);

  let pointerDown = false;
  let movedPastTap = false;
  let longPressActive = false;
  let longPressTimer: ReturnType<typeof setTimeout> | null = null;
  let startX = 0;
  let startY = 0;
  let lastPos = 0;
  let lastTs = 0;
  let velocity = 0;
  let dragAccum = 0;
  let dragStartFill = 0;

  const clearLongPressTimer = () => {
    if (longPressTimer !== null) {
      clearTimeout(longPressTimer);
      longPressTimer = null;
    }
  };

  const fireCapsuleGlow = (next: boolean, lean = 0) => {
    const ctrl = glowController();
    if (!ctrl) return;
    const anchor = {
      left: layoutOriginX(),
      top: layoutOriginY(),
      width: measuredW(),
      height: measuredH(),
    };
    ctrl.fireGlow(next ? "shuffleOn" : "shuffleOff", anchor);
    ctrl.recordTapDots(anchor, lean);
  };

  cleanup(() => {
    clearLongPressTimer();
    if (longPressActive) {
      longPressActive = false;
      props.onLongPressEnd?.();
    }
  });

  const axis = () => props.swipeAxis ?? "horizontal";
  const enabled = () => props.enabled !== false;
  const clampFinite = (val: number | undefined, fallback: number, min: number, max: number) => {
    if (val === undefined || !Number.isFinite(val)) return fallback;
    return Math.min(max, Math.max(min, val));
  };
  const height = () => clampFinite(props.height, 44.0, 28.0, 120.0);
  const minWidth = () => clampFinite(props.minWidth, 44.0, 28.0, 480.0);
  const paddingH = () => clampFinite(props.paddingHorizontal, 14.0, 0.0, 64.0);

  const palette = () => {
    const { colors: c, isDark, isEnergy } = theme();
    if (!enabled()) {
      const fg = withHexAlpha(c.onSurface, 0.38);
      return {
        track: withHexAlpha(c.onSurface, isDark ? 0.10 : 0.08),
        fill: withHexAlpha(c.onSurface, isDark ? 0.16 : 0.12),
        inactiveFg: fg,
        activeFg: fg,
        outline: "transparent",
        indicatorAlpha: 0,
        pressAlpha: 0,
        dragAlpha: 0,
      };
    }
    // EnergyUI 中 surfaceContainerHigh 与 secondaryContainer 同值，改用 Low/Highest 保证填充对比度
    const defaultTrack = isEnergy ? c.surfaceContainerLow : c.surfaceContainerHigh;
    const defaultFill = isEnergy ? c.surfaceContainerHighest : c.secondaryContainer;
    const defaultOutline = isDark
      ? lerpHexColor(c.outlineVariant, c.outline, 0.25)
      : c.outlineVariant;
    return {
      track: props.trackColor ?? defaultTrack,
      fill: props.fillColor ?? defaultFill,
      inactiveFg: props.inactiveForegroundColor ?? c.onSurfaceVariant,
      activeFg: props.activeForegroundColor ?? (isEnergy ? c.primary : c.onSecondaryContainer),
      outline: props.outlineColor ?? defaultOutline,
      indicatorAlpha: isDark ? 0.56 : 0.48,
      pressAlpha: isDark ? 0.14 : 0.10,
      dragAlpha: isDark ? 0.08 : 0.06,
    };
  };

  const currentFill = () => {
    const raw = dragFill() ?? (props.active ? 1.0 : 0.0);
    return Math.min(1, Math.max(0, raw));
  };

  const resolvedRadius = () => {
    const rest = height() * 0.5;
    const minR = Math.min(VENIRE_SHAPE_TOKENS.small, rest);
    const activeR = Math.min(VENIRE_SHAPE_TOKENS.medium, rest);
    return pressed() || dragging()
      ? Math.max(minR, Math.min(rest, activeR))
      : rest;
  };

  const handlePressDown = (x: number, y: number) => {
    if (!enabled()) return;
    pointerDown = true;
    movedPastTap = false;
    longPressActive = false;
    startX = x;
    startY = y;
    lastPos = axis() === "horizontal" ? x : y;
    lastTs = Date.now();
    velocity = 0;
    dragAccum = 0;
    dragStartFill = props.active ? 1.0 : 0.0;
    pressed.set(true);
    clearLongPressTimer();
    if (props.onLongPressStart) {
      longPressTimer = setTimeout(() => {
        longPressTimer = null;
        if (!pointerDown || movedPastTap) return;
        longPressActive = true;
        props.onLongPressStart?.();
      }, LONG_PRESS_DELAY_MS);
    }
  };

  const handlePointerMove = (x: number, y: number) => {
    if (!pointerDown || !enabled()) return;
    const dx = x - startX;
    const dy = y - startY;
    const signedDelta = axis() === "horizontal" ? dx : -dy;

    if (!movedPastTap && (Math.abs(dx) >= 6 || Math.abs(dy) >= 6)) {
      clearLongPressTimer();
      if (longPressActive) return;
      if (!props.onToggle) return;
      movedPastTap = true;
      dragging.set(true);
    }
    if (!movedPastTap || !props.onToggle) return;

    const now = Date.now();
    const pos = axis() === "horizontal" ? x : y;
    const dt = Math.max(1, now - lastTs) / 1000;
    const rawVel = (pos - lastPos) / dt;
    velocity = axis() === "horizontal" ? rawVel : -rawVel;
    lastPos = pos;
    lastTs = now;

    dragAccum = signedDelta;
    const travel = resolveSwipeToggleTravel(measuredW(), measuredH(), axis());
    if (Number.isFinite(travel) && travel > 0 && Number.isFinite(dragAccum)) {
      dragFill.set(Math.min(1, Math.max(0, dragStartFill + dragAccum / travel)));
    }
  };

  const handlePointerUp = () => {
    if (!pointerDown) return;
    clearLongPressTimer();
    const wasLongPress = longPressActive;
    const wasDragging = dragging();
    const fill = currentFill();
    const accum = dragAccum;
    const vel = velocity;
    pointerDown = false;
    longPressActive = false;
    dragging.set(false);
    pressed.set(false);
    dragFill.set(null);

    if (wasLongPress) {
      props.onLongPressEnd?.();
      return;
    }

    if (wasDragging && props.onToggle) {
      const commit = resolveSwipeToggleCommit({
        currentActive: props.active,
        dragAccum: accum,
        fill,
        signedVelocity: vel,
        axis: axis(),
      });
      if (commit !== null) {
        configureVenireLayoutSpring("microEffect", motion().tier, motion().systemReducedMotion);
        fireCapsuleGlow(commit, commit ? 1 : -1);
        props.onToggle(commit);
      }
      return;
    }

    if (enabled() && props.onTap) {
      configureVenireLayoutSpring("microEffect", motion().tier, motion().systemReducedMotion);
      props.onTap();
    } else if (enabled() && props.onToggle) {
      const next = !props.active;
      configureVenireLayoutSpring("microEffect", motion().tier, motion().systemReducedMotion);
      fireCapsuleGlow(next, next ? 1 : -1);
      props.onToggle(next);
    }
  };

  const handlePointerCancel = () => {
    clearLongPressTimer();
    const wasLongPress = longPressActive;
    pointerDown = false;
    movedPastTap = false;
    longPressActive = false;
    dragging.set(false);
    pressed.set(false);
    dragFill.set(null);
    if (wasLongPress) {
      props.onLongPressEnd?.();
    }
  };

  const drawCapsule = (ctx: any, sz: { width: number; height: number }) => {
    const w = sz.width;
    const h = sz.height;
    if (w <= 0 || h <= 0) return;

    const p = palette();
    const fill = currentFill();
    const radius = resolvedRadius();
    const isHoriz = axis() === "horizontal";

    ctx.save();
    traceSuperellipsePath(ctx, 0, 0, w, h, radius);
    ctx.clip();

    // Base track
    ctx.fillStyle = p.track;
    ctx.fillRect(0, 0, w, h);

    // Liquid fill rect
    if (fill > 0.001) {
      const fx = 0;
      const fy = isHoriz ? 0 : h * (1 - fill);
      const fw = isHoriz ? w * fill : w;
      const fh = isHoriz ? h : h * fill;
      const edgeR = Math.min(radius, Math.min(fw, fh) * 0.5);
      ctx.fillStyle = p.fill;
      traceSuperellipsePath(ctx, fx, fy, fw, fh, edgeR);
      ctx.fill();
    }

    // Drag edge indicator line while actively swiping
    if (dragging() && fill > 0.02 && fill < 0.98) {
      ctx.strokeStyle = withHexAlpha(p.activeFg, p.indicatorAlpha);
      ctx.lineWidth = VENIRE_SWIPE_TOGGLE_CONSTANTS.edgeIndicatorStroke;
      ctx.lineCap = "round";
      ctx.beginPath();
      if (isHoriz) {
        const x = w * fill;
        const inset = Math.min(VENIRE_SWIPE_TOGGLE_CONSTANTS.edgeIndicatorInset, h * 0.25);
        ctx.moveTo(x, inset);
        ctx.lineTo(x, h - inset);
      } else {
        const y = h * (1 - fill);
        const inset = Math.min(VENIRE_SWIPE_TOGGLE_CONSTANTS.edgeIndicatorInset, w * 0.25);
        ctx.moveTo(inset, y);
        ctx.lineTo(w - inset, y);
      }
      ctx.stroke();
    }

    // State layer overlay (desktop zero-ripple feel; light/dark adaptive contrast)
    const stateAlpha = !enabled()
      ? 0
      : pressed()
        ? p.pressAlpha
        : dragging()
          ? p.dragAlpha
          : 0;
    if (stateAlpha > 0) {
      const fg = lerpHexColor(p.inactiveFg, p.activeFg, fill);
      ctx.fillStyle = withHexAlpha(fg, stateAlpha);
      ctx.fillRect(0, 0, w, h);
    }

    ctx.restore();

    // Outline recedes as fill approaches 1.0
    if (p.outline !== "transparent" && fill < 0.999) {
      traceSuperellipsePath(ctx, 0.5, 0.5, Math.max(0, w - 1), Math.max(0, h - 1), Math.max(0, radius - 0.5));
      ctx.strokeStyle = withHexAlpha(p.outline, 1 - fill);
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  };

  const resolvedAccessibilityLabel = () => {
    const base = props.accessibilityLabel?.trim() || props.tooltip?.trim();
    if (!base) return undefined;
    const status = props.active ? "已开启" : "已关闭";
    if (!enabled()) return `${base}（${status}，已禁用）`;
    const axisHint = axis() === "vertical" ? "上下滑动切换" : "左右滑动切换";
    return `${base}（${status}，${axisHint}）`;
  };

  const isStaticMotion = () => motion().tier === "off";
  const staticPalette = () => palette();

  const capsuleBody = (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={resolvedAccessibilityLabel()}
      accessibilityState={{
        checked: props.active,
        selected: props.active,
        disabled: !enabled(),
      }}
      class="relative items-center justify-center"
      style={{
        minWidth: minWidth(),
        height: height(),
        paddingHorizontal: paddingH(),
        ...(isStaticMotion()
          ? {
              borderRadius: height() * 0.5,
              backgroundColor: props.active ? staticPalette().fill : staticPalette().track,
              borderWidth: !props.active && staticPalette().outline !== "transparent" ? 1 : 0,
              borderColor: staticPalette().outline,
            }
          : {}),
      }}
      onLayout={(e) => {
        if (e.bounds.origin) {
          layoutOriginX.set(e.bounds.origin.x);
          layoutOriginY.set(e.bounds.origin.y);
        }
        if (e.bounds.size.width > 0) measuredW.set(e.bounds.size.width);
        if (Number.isFinite(e.bounds.size.height) && e.bounds.size.height > 0) {
          measuredH.set(e.bounds.size.height);
        }
      }}
      onTouchStart={(e) => handlePressDown(e.locationX, e.locationY)}
      onTouchMove={(e) => handlePointerMove(e.locationX, e.locationY)}
      onTouchEnd={handlePointerUp}
      onTouchCancel={handlePointerCancel}
      onContextMenu={() => {
        if (!enabled() || !props.onToggle) return;
        const next = !props.active;
        configureVenireLayoutSpring("microEffect", motion().tier, motion().systemReducedMotion);
        fireCapsuleGlow(next, next ? 1 : -1);
        props.onToggle(next);
      }}
    >
      {isStaticMotion() ? null : <Canvas class="absolute inset-0" draw={drawCapsule} />}
      <View class="flex-row items-center justify-center" style={{ gap: 6 }}>
        {props.children}
      </View>
    </View>
  );

  if (props.tooltip && props.tooltip.length > 0) {
    return <Tooltip text={props.tooltip}>{capsuleBody}</Tooltip>;
  }
  return capsuleBody;
}
