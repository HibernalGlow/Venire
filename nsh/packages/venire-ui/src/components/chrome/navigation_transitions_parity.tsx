/**
 * 1:1 Flutter -> NSH parity port of `flutter/packages/venire_design_system/lib/src/navigation/`:
 * - `venire_page_transitions.dart`: `VenirePageTransitionsBuilder`, `VenireSharedAxisPageTransitionsBuilder`
 * - `venire_predictive_back.dart`: `VenirePredictiveBackPageTransitionsBuilder`, `VenirePredictiveBackContainer`
 *
 * Reuses `expressive_motion` (`useVenireMotion`, `VENIRE_MOTION_DURATIONS`,
 * `VENIRE_CRITICAL_SPRINGS`, `evaluateVenireSpringCurve`) and
 * `expressive_theme` (`useVenireExpressiveTheme` over `nsh-m3@0.3.3`).
 */

import { cleanup, signal, View, type JSX } from "nsh";
import { hexToRgba } from "../energy/energy_math";
import {
  evaluateVenireSpringCurve,
  useVenireMotion,
  VENIRE_CRITICAL_SPRINGS,
  VENIRE_MOTION_DURATIONS,
  type VenireMotionTier,
} from "../expressive/expressive_motion";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export type AnimationStatus = "dismissed" | "forward" | "reverse" | "completed";
export type SwipeEdge = "left" | "right";

export interface PredictiveBackEvent {
  readonly progress: number;
  readonly swipeEdge: SwipeEdge;
  readonly isButtonEvent?: boolean;
  readonly touchOffset?: { readonly dx: number; readonly dy: number };
}

export interface PageRouteHandle {
  readonly isCurrent: boolean;
  readonly popGestureEnabled: boolean;
  readonly navigator?: {
    readonly mounted: boolean;
    readonly userGestureInProgress: boolean;
    didStartUserGesture?(): void;
    didStopUserGesture(): void;
  } | null;
  handleStartBackGesture?(args: { readonly progress: number }): void;
  handleUpdateBackGestureProgress?(args: { readonly progress: number }): void;
  handleCommitBackGesture?(): void;
  handleCancelBackGesture?(): void;
}

export interface TransitionAnimationState {
  readonly value: number;
  readonly status: AnimationStatus;
}

export interface TransitionBuildContext {
  readonly motionTier?: VenireMotionTier;
  readonly disableAnimations?: boolean;
  readonly enableSpatial?: boolean;
  readonly viewportWidth?: number;
  readonly onSurfaceColor?: string;
}

export interface ComputedTransitionStyle {
  readonly translateX: number;
  readonly scale: number;
  readonly opacity: number;
  readonly secondaryTranslateX: number;
  readonly secondaryScale: number;
}

export type DelegatedTransitionBuilder = (
  context: TransitionBuildContext,
  animation: TransitionAnimationState,
  secondaryAnimation: TransitionAnimationState,
  allowSnapshotting: boolean,
  child: JSX.Element,
) => JSX.Element;

/** Base class mirroring Flutter `PageTransitionsBuilder`. */
export abstract class PageTransitionsBuilder {
  abstract readonly transitionDuration: number;
  readonly reverseTransitionDuration?: number;
  readonly delegatedTransition?: DelegatedTransitionBuilder | null;

  abstract buildTransitions<T = unknown>(
    route: PageRouteHandle | null,
    context: TransitionBuildContext,
    animation: TransitionAnimationState,
    secondaryAnimation: TransitionAnimationState,
    child: JSX.Element,
    _typeHint?: T,
  ): JSX.Element;
}

const clamp01 = (v: number): number =>
  !Number.isFinite(v) || v <= 0 ? 0 : v >= 1 ? 1 : v;
const easeOut = (t: number): number => {
  const x = clamp01(t);
  return 1 - (1 - x) * (1 - x);
};
const easeIn = (t: number): number => {
  const x = clamp01(t);
  return x * x;
};
const easeOutCubic = (t: number): number => {
  const x = 1 - clamp01(t);
  return 1 - x * x * x;
};
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const intervalCurve = (
  t: number,
  begin: number,
  end: number,
  curve: (v: number) => number,
): number => {
  const x = clamp01(t);
  if (x <= begin) return 0;
  if (x >= end) return 1;
  return curve((x - begin) / (end - begin));
};
const resolveViewportW = (ctx: TransitionBuildContext): number =>
  typeof ctx.viewportWidth === "number" && ctx.viewportWidth > 0
    ? ctx.viewportWidth
    : 100;
const resolveSpatialCurve = (enableSpatial: boolean): ((t: number) => number) =>
  enableSpatial
    ? (t: number) =>
        evaluateVenireSpringCurve(VENIRE_CRITICAL_SPRINGS.defaultSpatial, clamp01(t))
    : easeOutCubic;

/** Evaluates exact shared-axis + depth-scale transform values for one frame. */
export function evaluateSharedAxisTransition(
  animation: TransitionAnimationState,
  secondaryAnimation: TransitionAnimationState,
  context: TransitionBuildContext = {},
): ComputedTransitionStyle {
  if (context.motionTier === "off" || Boolean(context.disableAnimations)) {
    return { translateX: 0, scale: 1, opacity: 1, secondaryTranslateX: 0, secondaryScale: 1 };
  }
  const isReversing = animation.status === "reverse";
  const enableSpatial = context.enableSpatial ?? context.motionTier !== "reduced";
  const spatialCurve = resolveSpatialCurve(enableSpatial);
  const primarySpatial = spatialCurve(animation.value);
  const secondarySpatial = spatialCurve(secondaryAnimation.value);
  const primaryFade = isReversing
    ? intervalCurve(animation.value, 0.28, 1.0, easeIn)
    : intervalCurve(animation.value, 0.0, 0.72, easeOut);
  const vw = resolveViewportW(context);

  return {
    translateX: lerp(0.16, 0.0, primarySpatial) * vw,
    scale: lerp(isReversing ? 0.955 : 0.965, 1.0, primarySpatial),
    opacity: clamp01(primaryFade),
    secondaryTranslateX: lerp(0.0, -0.06, secondarySpatial) * vw,
    secondaryScale: lerp(1.0, 0.965, secondarySpatial),
  };
}

/**
 * Global shared-axis + depth-scale page transition matching Flutter
 * `VenireSharedAxisPageTransitionsBuilder`:
 * - Forward: enters right 16%, scale `0.965 -> 1.0` + fade; previous exits `-6%` / `0.965`.
 * - Reverse: top exits right 16%, scale `0.955`; underlying recovers from `-6%`.
 * - Zero-frame cut when `motionTier === "off"` or `disableAnimations === true`.
 */
export class VenireSharedAxisPageTransitionsBuilder extends PageTransitionsBuilder {
  readonly transitionDuration = VENIRE_MOTION_DURATIONS.sidebarTransition;
  override readonly reverseTransitionDuration = VENIRE_MOTION_DURATIONS.defaultEffects;

  override buildTransitions<T = unknown>(
    _route: PageRouteHandle | null,
    context: TransitionBuildContext,
    animation: TransitionAnimationState,
    secondaryAnimation: TransitionAnimationState,
    child: JSX.Element,
    _typeHint?: T,
  ): JSX.Element {
    if (context.motionTier === "off" || Boolean(context.disableAnimations)) {
      return child;
    }
    const f = evaluateSharedAxisTransition(animation, secondaryAnimation, context);
    return (
      <View
        style={{
          flex: 1,
          transform: [{ translateX: f.secondaryTranslateX }, { scale: f.secondaryScale }],
        }}
      >
        <View
          style={{
            flex: 1,
            opacity: f.opacity,
            transform: [{ translateX: f.translateX }, { scale: f.scale }],
          }}
        >
          {child}
        </View>
      </View>
    );
  }
}

/** Theme-level default page transition alias (`typedef VenirePageTransitionsBuilder`). */
export type VenirePageTransitionsBuilder = VenireSharedAxisPageTransitionsBuilder;

/**
 * Explicit `_holdsGesture` pairing state machine preventing the three Flutter
 * global gesture counter mismatches:
 * 1. OEM duplicate `startBackGesture` (+2 vs -1);
 * 2. Route programmatically popped/disposed mid-gesture;
 * 3. `cancelBackGesture` re-emitted after `commitBackGesture` (negative count).
 */
export class PredictiveBackRouteGestureStateMachine {
  private _holdsGesture = false;
  private _gestureNavigator: PageRouteHandle["navigator"] = null;
  private _lastProgress = 0;

  constructor(private readonly getRoute: () => PageRouteHandle | null) {}

  get holdsGesture(): boolean {
    return this._holdsGesture;
  }

  get lastProgress(): number {
    return this._lastProgress;
  }

  get canStartGesture(): boolean {
    const route = this.getRoute();
    return Boolean(route && route.isCurrent && route.popGestureEnabled);
  }

  private releaseNavigatorGesture(): void {
    const navigator = this._gestureNavigator;
    this._gestureNavigator = null;
    if (!navigator) return;
    queueMicrotask(() => {
      if (!navigator.mounted || !navigator.userGestureInProgress) return;
      navigator.didStopUserGesture();
    });
  }

  handleStartBackGesture(backEvent: PredictiveBackEvent): boolean {
    const route = this.getRoute();
    const progress = 1 - clamp01(backEvent.progress);
    if (this._holdsGesture) {
      this._lastProgress = progress;
      route?.handleUpdateBackGestureProgress?.({ progress });
      return true;
    }
    if (backEvent.isButtonEvent || !this.canStartGesture || !route) return false;
    this._holdsGesture = true;
    this._lastProgress = progress;
    this._gestureNavigator = route.navigator ?? null;
    route.handleStartBackGesture?.({ progress });
    return true;
  }

  handleUpdateBackGestureProgress(backEvent: PredictiveBackEvent): void {
    if (!this._holdsGesture) return;
    const progress = 1 - clamp01(backEvent.progress);
    this._lastProgress = progress;
    this.getRoute()?.handleUpdateBackGestureProgress?.({ progress });
  }

  handleCommitBackGesture(): void {
    if (!this._holdsGesture) return;
    this._holdsGesture = false;
    this._gestureNavigator = null;
    this._lastProgress = 0;
    this.getRoute()?.handleCommitBackGesture?.();
  }

  handleCancelBackGesture(): void {
    if (!this._holdsGesture) return;
    this._holdsGesture = false;
    this._gestureNavigator = null;
    this._lastProgress = 0;
    this.getRoute()?.handleCancelBackGesture?.();
  }

  dispose(): void {
    if (this._holdsGesture) {
      this._holdsGesture = false;
      this.releaseNavigatorGesture();
    }
  }
}

function evaluateFadeForwardsFrame(
  animation: TransitionAnimationState,
  secondaryAnimation: TransitionAnimationState,
  context: TransitionBuildContext,
): ComputedTransitionStyle {
  if (context.motionTier === "off" || context.disableAnimations) {
    return { translateX: 0, scale: 1, opacity: 1, secondaryTranslateX: 0, secondaryScale: 1 };
  }
  const vw = resolveViewportW(context);
  const p = easeOutCubic(animation.value);
  const s = easeOutCubic(secondaryAnimation.value);
  const rev = animation.status === "reverse";
  return {
    translateX: lerp(0.12, 0.0, p) * vw,
    scale: lerp(rev ? 0.94 : 0.96, 1.0, p),
    opacity: rev
      ? intervalCurve(animation.value, 0.25, 1.0, easeIn)
      : intervalCurve(animation.value, 0.0, 0.65, easeOut),
    secondaryTranslateX: lerp(0.0, -0.05, s) * vw,
    secondaryScale: lerp(1.0, 0.97, s),
  };
}

export interface VenirePredictiveBackPageTransitionsBuilderOptions {
  readonly backgroundColor?: string;
}

/**
 * Android predictive back page transition builder + idempotent gesture state
 * machine (`_holdsGesture` pairing protection) using FadeForwards visuals.
 */
export class VenirePredictiveBackPageTransitionsBuilder extends PageTransitionsBuilder {
  readonly backgroundColor?: string;
  readonly transitionDuration = VENIRE_MOTION_DURATIONS.sidebarTransition;
  override readonly reverseTransitionDuration = VENIRE_MOTION_DURATIONS.defaultEffects;

  constructor(options: VenirePredictiveBackPageTransitionsBuilderOptions = {}) {
    super();
    this.backgroundColor = options.backgroundColor;
  }

  override readonly delegatedTransition: DelegatedTransitionBuilder = (
    context,
    _animation,
    secondaryAnimation,
    _allowSnapshotting,
    child,
  ) => {
    if (context.motionTier === "off" || Boolean(context.disableAnimations)) {
      return child;
    }
    const s = easeOutCubic(secondaryAnimation.value);
    const vw = resolveViewportW(context);
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: this.backgroundColor,
          transform: [{ translateX: lerp(0, -0.05, s) * vw }, { scale: lerp(1, 0.97, s) }],
        }}
      >
        {child}
      </View>
    );
  };

  override buildTransitions<T = unknown>(
    route: PageRouteHandle | null,
    context: TransitionBuildContext,
    animation: TransitionAnimationState,
    secondaryAnimation: TransitionAnimationState,
    child: JSX.Element,
    _typeHint?: T,
  ): JSX.Element {
    const machine = new PredictiveBackRouteGestureStateMachine(() => route);
    cleanup(() => machine.dispose());
    const f = evaluateFadeForwardsFrame(animation, secondaryAnimation, context);
    return (
      <View
        testID="venire-predictive-back-route"
        style={{
          flex: 1,
          backgroundColor: this.backgroundColor,
          transform: [{ translateX: f.secondaryTranslateX }, { scale: f.secondaryScale }],
        }}
      >
        <View
          style={{
            flex: 1,
            opacity: f.opacity,
            transform: [{ translateX: f.translateX }, { scale: f.scale }],
          }}
        >
          {child}
        </View>
      </View>
    );
  }
}

export interface PredictiveBackContainerController {
  handleStartBackGesture(backEvent: PredictiveBackEvent): boolean;
  handleUpdateBackGestureProgress(backEvent: PredictiveBackEvent): void;
  handleCommitBackGesture(): void;
  handleCancelBackGesture(): void;
  handlePopInvoked(didPop: boolean): void;
  readonly progress: () => number;
  readonly isActive: () => boolean;
  readonly isHolding: () => boolean;
}

export interface VenirePredictiveBackContainerProps {
  readonly enabled: boolean;
  readonly onBack: () => void;
  readonly child?: JSX.Element;
  readonly children?: JSX.Element;
  readonly predictiveEnabled?: boolean;
  readonly showDestinationScrim?: boolean;
  readonly interceptPopScope?: boolean;
  readonly background?: JSX.Element;
  readonly route?: PageRouteHandle | null;
  readonly onControllerReady?: (controller: PredictiveBackContainerController) => void;
  readonly onSurfaceColor?: string;
}

/**
 * Predictive back container for non-Navigator overlays & stateful panels.
 * Physics match Ptilo CMP `PtiloPredictiveBackContainer`:
 * scale `1.0 -> 0.90`, edge offset `±12dp * ap`, border radius `32dp * ap`,
 * scrim `onSurface * 0.18 * (1 - 0.5 * ap)`, `easeOutCubic` rebound (160ms).
 */
export function VenirePredictiveBackContainer(
  props: VenirePredictiveBackContainerProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const motion = useVenireMotion();
  const gestureProgress = signal(0);
  const isEdgeLeft = signal(true);
  const setGestureProgress = (v: number) => gestureProgress.set(v);
  const setIsEdgeLeft = (v: boolean) => isEdgeLeft.set(v);

  let holdsGesture = false;
  let isCancelling = false;
  let cancelTimer: ReturnType<typeof setInterval> | null = null;

  const stopCancelAnimation = () => {
    if (cancelTimer !== null) {
      clearInterval(cancelTimer);
      cancelTimer = null;
    }
  };
  const resetGesture = () => {
    stopCancelAnimation();
    holdsGesture = false;
    isCancelling = false;
    setGestureProgress(0);
  };
  const canHandlePredictiveGesture = (): boolean =>
    props.enabled &&
    props.predictiveEnabled !== false &&
    (!props.route || props.route.isCurrent);

  const handleStartBackGesture = (backEvent: PredictiveBackEvent): boolean => {
    if (backEvent.isButtonEvent || !canHandlePredictiveGesture()) return false;
    const clamped = clamp01(backEvent.progress);
    if (holdsGesture) {
      setGestureProgress(clamped);
      return true;
    }
    stopCancelAnimation();
    holdsGesture = true;
    isCancelling = false;
    setIsEdgeLeft(backEvent.swipeEdge === "left");
    setGestureProgress(clamped);
    return true;
  };
  const handleUpdateBackGestureProgress = (backEvent: PredictiveBackEvent) => {
    if (!holdsGesture) return;
    setIsEdgeLeft(backEvent.swipeEdge === "left");
    setGestureProgress(clamp01(backEvent.progress));
  };
  const handleCommitBackGesture = () => {
    if (!holdsGesture) return;
    resetGesture();
    props.onBack();
  };
  const handleCancelBackGesture = () => {
    if (!holdsGesture) return;
    holdsGesture = false;
    const start = gestureProgress();
    if (start <= 0.001 || motion().isOff) {
      resetGesture();
      return;
    }
    isCancelling = true;
    const durationMs = VENIRE_MOTION_DURATIONS.fastEffects;
    const startedAt = Date.now();
    stopCancelAnimation();
    cancelTimer = setInterval(() => {
      const t = clamp01((Date.now() - startedAt) / durationMs);
      const progress = evaluateVenireSpringCurve(VENIRE_CRITICAL_SPRINGS.fastSpatial, t);
      setGestureProgress(start * (1 - progress));
      if (t >= 1) resetGesture();
    }, 16);
  };
  const handlePopInvoked = (didPop: boolean) => {
    if (didPop || !props.interceptPopScope || !props.enabled) return;
    if (holdsGesture || isCancelling) resetGesture();
    props.onBack();
  };

  const p = clamp01(gestureProgress());
  const active =
    props.enabled && props.predictiveEnabled !== false && !motion().isOff && p > 0.001;
  const ap = active ? p : 0;
  const direction = isEdgeLeft() ? 1 : -1;
  const scrimColor = hexToRgba(
    props.onSurfaceColor ?? theme().colors.onSurface,
    0.18 * (1 - ap * 0.5),
  );

  props.onControllerReady?.({
    handleStartBackGesture,
    handleUpdateBackGestureProgress,
    handleCommitBackGesture,
    handleCancelBackGesture,
    handlePopInvoked,
    progress: gestureProgress,
    isActive: () => active,
    isHolding: () => holdsGesture,
  });
  cleanup(stopCancelAnimation);

  return (
    <View testID="venire-predictive-back-container" style={{ flex: 1 }}>
      {props.background ? (
        <View
          pointerEvents={active ? "auto" : "none"}
          style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }}
        >
          {props.background}
        </View>
      ) : null}
      {active && props.showDestinationScrim !== false ? (
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            backgroundColor: scrimColor,
          }}
        />
      ) : null}
      <View
        style={{
          flex: 1,
          borderRadius: 32 * ap,
          overflow: active ? "hidden" : "visible",
          transform: [{ translateX: direction * 12 * ap }, { scale: 1 - 0.1 * ap }],
        }}
      >
        {props.children ?? props.child ?? null}
      </View>
    </View>
  );
}
