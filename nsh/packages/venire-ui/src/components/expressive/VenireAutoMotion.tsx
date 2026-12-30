/**
 * Venire Material 3 Expressive Auto-Motion & Cross-Pane Shared Origin Flight
 * (`motion.shared_origin`, `motion.auto_layout`).
 *
 * Flutter sources of truth:
 * - `flutter/packages/venire_design_system/lib/src/motion/venire_shared_origin.dart`
 * - `flutter/packages/venire_design_system/lib/src/motion/venire_auto_layout.dart`
 *
 * Reuses Batch 1 (`expressive_motion`):
 * - `useVenireMotion` / `resolveVenireMotionSpec` (4-tier gating + 12 semantic roles)
 * - `buildVenireLayoutSpring` (critically-damped zero-overshoot `LayoutAnimationConfig`)
 * - `VENIRE_CRITICAL_SPRINGS` / `evaluateVenireSpringCurve`
 */

import {
  cleanup,
  computed,
  effect,
  LayoutAnimation,
  Overlay,
  signal,
  View,
  type Accessor,
  type JSX,
  type LayoutAnimationAnimation,
  type ViewRef,
} from "nsh";
import {
  buildVenireLayoutSpring,
  evaluateVenireSpringCurve,
  resolveVenireMotionSpec,
  useVenireMotion,
  VENIRE_CRITICAL_SPRINGS,
  type VenireMotionRole,
  type VenireSpringSpec,
} from "./expressive_motion";
import { useVenireExpressiveTheme } from "./expressive_theme";
import {
  clamp01,
  hexToRgba,
  resolveSharedFlightFrame,
  shouldLaunchSharedFlight,
  useVenireSharedOriginRegistry,
  VENIRE_AUTO_MOTION_CONSTANTS,
  type SharedFlightFrame,
  type SharedOriginEntry,
  type VenireRect,
  type VenireSharedOriginSnapshot,
} from "./VenireAutoMotionParts";

export {
  resolveSharedFlightFrame,
  shouldLaunchSharedFlight,
  useVenireSharedOriginRegistry,
  VENIRE_AUTO_MOTION_CONSTANTS,
  VenireSharedOriginContext,
  VenireSharedOriginRegistry,
  VenireSharedOriginScope,
} from "./VenireAutoMotionParts";
export type {
  SharedFlightFrame,
  SharedFlightFrameParams,
  SharedOriginEntry,
  VenireRect,
  VenireSharedOriginScopeProps,
  VenireSharedOriginSnapshot,
} from "./VenireAutoMotionParts";

// ---------------------------------------------------------------------------
// Shared Origin Anchor
// ---------------------------------------------------------------------------

export interface VenireSharedOriginAnchorProps {
  readonly tag: string;
  readonly borderRadius?: number;
  readonly aspectRatio?: number;
  /** Also bind NSH native `sharedElement` key when motion allows spatial transforms. */
  readonly enableNativeSharedElement?: boolean;
  readonly role?: VenireMotionRole;
  readonly children?: JSX.Element;
}

/**
 * Wraps any feed card or thumbnail so its screen geometry is registered with the
 * nearest `VenireSharedOriginScope` at zero idle animation cost.
 */
export function VenireSharedOriginAnchor(props: VenireSharedOriginAnchorProps) {
  const registry = useVenireSharedOriginRegistry();
  const motion = useVenireMotion();
  let viewRef: ViewRef | null = null;
  let lastSnapshot: VenireSharedOriginSnapshot | null = null;

  const entry: SharedOriginEntry = {
    getSnapshot: () => lastSnapshot,
    measure: async () => {
      if (!viewRef) return lastSnapshot;
      const measured = await viewRef.measure();
      if (!measured) return null;
      const snap: VenireSharedOriginSnapshot = {
        globalRect: {
          left: measured.pagePosition.x,
          top: measured.pagePosition.y,
          width: measured.bounds.size.width,
          height: measured.bounds.size.height,
        },
        borderRadius:
          props.borderRadius ?? VENIRE_AUTO_MOTION_CONSTANTS.defaultAnchorRadiusDp,
        aspectRatio: props.aspectRatio,
      };
      lastSnapshot = snap;
      return snap;
    },
  };

  effect(() => {
    const tag = props.tag;
    if (!registry) return;
    registry.register(tag, entry);
    cleanup(() => {
      registry.unregister(tag, entry);
    });
  });

  const sharedTransition = computed<LayoutAnimationAnimation | null>(() => {
    const current = motion();
    const cfg = buildVenireLayoutSpring(
      props.role ?? "mediaStage",
      current.tier,
      current.systemReducedMotion,
    );
    return cfg?.update ?? null;
  });

  const nativeKey = computed<string | undefined>(() => {
    if (!props.enableNativeSharedElement) return undefined;
    const current = motion();
    const spec = resolveVenireMotionSpec(
      props.role ?? "mediaStage",
      current.tier,
      current.systemReducedMotion,
    );
    return spec.enableSharedFlight && !spec.isInstant ? props.tag : undefined;
  });

  return (
    <View
      ref={(node) => {
        viewRef = node;
      }}
      sharedElement={nativeKey()}
      sharedTransition={sharedTransition()}
      onLayout={(e) => {
        if (
          e.bounds.size.width >= VENIRE_AUTO_MOTION_CONSTANTS.minAnchorSizeDp &&
          e.bounds.size.height >= VENIRE_AUTO_MOTION_CONSTANTS.minAnchorSizeDp
        ) {
          lastSnapshot = {
            globalRect: {
              left: e.bounds.origin.x,
              top: e.bounds.origin.y,
              width: e.bounds.size.width,
              height: e.bounds.size.height,
            },
            borderRadius:
              props.borderRadius ??
              VENIRE_AUTO_MOTION_CONSTANTS.defaultAnchorRadiusDp,
            aspectRatio: props.aspectRatio,
          };
        }
      }}
    >
      {props.children}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Shared Flight Overlay
// ---------------------------------------------------------------------------

export interface VenireSharedFlightRequest {
  readonly sourceRect: VenireRect;
  readonly targetRect: VenireRect;
  readonly sourceRadius?: number;
  readonly targetRadius?: number;
  readonly spring?: VenireSpringSpec;
  readonly durationMs?: number;
  readonly onArrived?: () => void;
  readonly shuttle: JSX.Element;
}

export interface VenireSharedFlightOverlayProps {
  readonly flight: VenireSharedFlightRequest | null;
  readonly onCancel?: () => void;
}

/**
 * Renders an arc-lifted cross-pane shared flight shuttle inside an NSH `<Overlay>`.
 * Automatically suppressed outside the `rich` motion tier or when endpoints overlap.
 */
export function VenireSharedFlightOverlay(props: VenireSharedFlightOverlayProps) {
  const motion = useVenireMotion();
  const theme = useVenireExpressiveTheme();
  const progress = signal(0);
  const active = signal(false);

  let timer: ReturnType<typeof setInterval> | null = null;
  const stopTimer = () => {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  };

  effect(() => {
    const req = props.flight;
    stopTimer();
    if (!req) {
      active.set(false);
      progress.set(0);
      return;
    }

    const current = motion();
    const spec = resolveVenireMotionSpec(
      "mediaStage",
      current.tier,
      current.systemReducedMotion,
    );
    if (
      !spec.enableSharedFlight ||
      spec.isInstant ||
      !shouldLaunchSharedFlight(req.sourceRect, req.targetRect)
    ) {
      active.set(false);
      progress.set(1);
      req.onArrived?.();
      return;
    }

    const spring = req.spring ?? VENIRE_CRITICAL_SPRINGS.sharedFlight;
    const rawDuration = req.durationMs ?? VENIRE_AUTO_MOTION_CONSTANTS.flightDurationMs;
    const durationMs = Math.max(
      1,
      Number.isFinite(rawDuration) ? rawDuration : VENIRE_AUTO_MOTION_CONSTANTS.flightDurationMs,
    );
    const startTs = Date.now();
    progress.set(0);
    active.set(true);

    timer = setInterval(() => {
      const elapsed = Date.now() - startTs;
      const linearT = clamp01(elapsed / durationMs);
      const curved = evaluateVenireSpringCurve(
        spring,
        linearT,
        durationMs / 1000,
      );
      progress.set(curved);
      if (linearT >= 1) {
        stopTimer();
        active.set(false);
        req.onArrived?.();
      }
    }, 16);

    cleanup(stopTimer);
  });

  const frame = computed<SharedFlightFrame | null>(() => {
    const req = props.flight;
    if (!req || !active()) return null;
    return resolveSharedFlightFrame(
      {
        sourceRect: req.sourceRect,
        targetRect: req.targetRect,
        sourceRadius:
          req.sourceRadius ?? VENIRE_AUTO_MOTION_CONSTANTS.defaultAnchorRadiusDp,
        targetRadius:
          req.targetRadius ?? VENIRE_AUTO_MOTION_CONSTANTS.defaultAnchorRadiusDp,
      },
      progress(),
    );
  });

  const currentFrame = () => frame();
  const currentReq = () => props.flight;

  if (!active() || !currentFrame() || !currentReq()) {
    return null;
  }

  return (
    <Overlay
      onCancel={props.onCancel}
      style={{
        pointerEvents: "none",
        position: "fixed",
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
      }}
    >
      <View
        accessibilityElementsHidden
        style={{
          position: "absolute",
          left: currentFrame()!.left,
          top: currentFrame()!.top,
          width: currentFrame()!.width,
          height: currentFrame()!.height,
          borderRadius: currentFrame()!.borderRadius,
          opacity: currentFrame()!.opacity,
          overflow: "hidden",
          boxShadow: [
            {
              x: 0,
              y: currentFrame()!.shadowOffsetY,
              blur: currentFrame()!.shadowBlur,
              color: hexToRgba(theme().colors.scrim, currentFrame()!.shadowAlpha),
            },
          ],
        }}
      >
        {currentReq()!.shuttle}
      </View>
    </Overlay>
  );
}

// ---------------------------------------------------------------------------
// Auto Layout (FLIP Spring Container)
// ---------------------------------------------------------------------------

export type VenireAutoLayoutDirection = "vertical" | "horizontal";
export type VenireAutoLayoutCrossAxis = "stretch" | "start" | "center" | "end";

export interface VenireAutoLayoutProps {
  readonly direction?: VenireAutoLayoutDirection;
  readonly spacing?: number;
  readonly crossAxisAlignment?: VenireAutoLayoutCrossAxis;
  readonly role?: VenireMotionRole;
  readonly testID?: string;
  readonly children?: JSX.Element;
}

function mapCrossAxis(
  align: VenireAutoLayoutCrossAxis,
): "stretch" | "flex-start" | "center" | "flex-end" {
  switch (align) {
    case "start":
      return "flex-start";
    case "center":
      return "center";
    case "end":
      return "flex-end";
    case "stretch":
    default:
      return "stretch";
  }
}

/**
 * Critically-damped FLIP auto-layout container aligned with Flutter `VenireAutoLayout`.
 *
 * Reuses `buildVenireLayoutSpring` from `expressive_motion`. When motion is `off`
 * or `reduced`, renders a plain flex `<View>` with zero layout animation overhead.
 */
export function VenireAutoLayout(props: VenireAutoLayoutProps) {
  const motion = useVenireMotion();
  let containerRef: ViewRef | null = null;
  let lastSize: { width: number; height: number } | null = null;

  const direction = () => props.direction ?? "vertical";
  const spacing = () => props.spacing ?? 0;
  const crossAlign = () => mapCrossAxis(props.crossAxisAlignment ?? "stretch");
  const role = () => props.role ?? "surfaceBento";

  const triggerSpring = () => {
    const current = motion();
    const config = buildVenireLayoutSpring(
      role(),
      current.tier,
      current.systemReducedMotion,
    );
    if (!config || !config.update) return;
    if (containerRef) {
      containerRef.animateLayout(config.update);
    } else {
      LayoutAnimation.configureNext(config);
    }
  };

  return (
    <View
      testID={props.testID}
      ref={(node) => {
        containerRef = node;
      }}
      style={{
        display: "flex",
        flexDirection: direction() === "vertical" ? "column" : "row",
        alignItems: crossAlign(),
        gap: spacing(),
        minWidth: 0,
      }}
      onLayout={(e) => {
        const w = e.bounds.size.width;
        const h = e.bounds.size.height;
        if (lastSize && (Math.abs(w - lastSize.width) >= 0.75 || Math.abs(h - lastSize.height) >= 0.75)) {
          triggerSpring();
        }
        lastSize = { width: w, height: h };
      }}
    >
      {props.children}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Auto Size (Smooth Size Morphing Container)
// ---------------------------------------------------------------------------

export interface VenireAutoSizeProps {
  readonly role?: VenireMotionRole;
  readonly clip?: boolean;
  readonly testID?: string;
  readonly children?: JSX.Element;
}

/**
 * Semantic-role-driven size morphing container aligned with Flutter `VenireAutoSize`.
 * Zero overhead pass-through in `off` / `reduced` motion tiers.
 */
export function VenireAutoSize(props: VenireAutoSizeProps) {
  const motion = useVenireMotion();
  let ref: ViewRef | null = null;
  let lastSize: { width: number; height: number } | null = null;

  const isEnabled = (): Accessor<boolean> =>
    computed(() => {
      const current = motion();
      const spec = resolveVenireMotionSpec(
        props.role ?? "surfaceBento",
        current.tier,
        current.systemReducedMotion,
      );
      return spec.enableSpatialTransform && !spec.isInstant;
    });

  const enabled = isEnabled();

  if (!enabled()) {
    return <>{props.children}</>;
  }

  return (
    <View
      testID={props.testID}
      ref={(node) => {
        ref = node;
      }}
      style={{
        overflow: props.clip === false ? "visible" : "hidden",
        minWidth: 0,
      }}
      onLayout={(e) => {
        const w = e.bounds.size.width;
        const h = e.bounds.size.height;
        if (
          lastSize &&
          (Math.abs(w - lastSize.width) >= 0.75 || Math.abs(h - lastSize.height) >= 0.75)
        ) {
          const current = motion();
          const cfg = buildVenireLayoutSpring(
            props.role ?? "surfaceBento",
            current.tier,
            current.systemReducedMotion,
          );
          if (cfg?.update && ref) {
            ref.animateLayout(cfg.update);
          }
        }
        lastSize = { width: w, height: h };
      }}
    >
      {props.children}
    </View>
  );
}
