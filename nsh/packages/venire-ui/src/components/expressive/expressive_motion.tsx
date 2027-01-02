/**
 * Venire Material 3 Expressive Motion System (4-tier gating + 12 semantic roles
 * + critically-damped zero-overshoot springs).
 *
 * Flutter source of truth:
 * - `flutter/packages/venire_design_system/lib/src/expressive_motion.dart`
 * - `flutter/packages/venire_design_system/lib/src/venire_motion_tier.dart`
 * - `flutter/packages/venire_design_system/lib/src/motion/venire_motion_role.dart`
 * - `flutter/packages/venire_design_system/lib/src/motion/venire_motion_theme.dart`
 *
 * Verified physics integration with `nsh-m3 0.5.0` (`src/theme/motion.rs`):
 * - Default `nsh-m3` Expressive spatial springs overshoot (`FastSpatial`: 800/0.6,
 *   `DefaultSpatial`: 380/0.8, `SlowSpatial`: 200/0.8).
 * - `nsh-m3 0.5.0` `ThemeProvider` `motion` (`MotionConfig`) now lets Venire inject
 *   critically-damped spatial spring overrides (`VENIRE_M3_MOTION_SPRINGS`) and scoped
 *   `reduceMotion` natively into every `nsh-m3` component via `buildVenireM3MotionConfig`.
 * - Venire contract (`venire.DESIGN`): ALL spatial springs are critically damped
 *   (`damping >= 2 * sqrt(stiffness * mass)`, zero overshoot) to prevent negative corner radii.
 */

import {
  computed,
  context,
  LayoutAnimation,
  reduceMotion,
  type Accessor,
  type JSX,
  type LayoutAnimationConfig,
} from "nsh";
import { M3, type LayoutSpringConfig, type MotionToken } from "nsh-m3";
export {
  VENIRE_M3_MOTION_SPRINGS,
  buildVenireM3MotionConfig,
} from "../theme/theme_base";

export type VenireMotionTier = "off" | "reduced" | "standard" | "rich";

export const VENIRE_MOTION_TIER_ORDER: readonly VenireMotionTier[] = [
  "rich",
  "standard",
  "reduced",
  "off",
];

export interface VenireMotionCapabilities {
  readonly isOff: boolean;
  readonly isReducedOrOff: boolean;
  readonly enableTransitions: boolean;
  readonly enableSpringPhysics: boolean;
  readonly enableDraggableControls: boolean;
  readonly enableListDiffMotion: boolean;
  readonly enableElasticPress: boolean;
  readonly enableGooSurface: boolean;
  readonly enableSparkleShader: boolean;
  readonly enableThemeCrossFade: boolean;
  readonly enableAnimatedGlyphs: boolean;
  readonly enableActionGlow: boolean;
  readonly enableActionGlowParticles: boolean;
  readonly enableActionGlowAmbient: boolean;
}

export function getVenireMotionCapabilities(tier: VenireMotionTier): VenireMotionCapabilities {
  const isOff = tier === "off";
  const isReducedOrOff = tier === "off" || tier === "reduced";
  const enableSpring = tier === "standard" || tier === "rich";
  const isRich = tier === "rich";
  return {
    isOff,
    isReducedOrOff,
    enableTransitions: !isOff,
    enableSpringPhysics: enableSpring,
    enableDraggableControls: enableSpring,
    enableListDiffMotion: enableSpring,
    enableElasticPress: isRich,
    enableGooSurface: isRich,
    enableSparkleShader: isRich,
    enableThemeCrossFade: isRich,
    enableAnimatedGlyphs: isRich,
    enableActionGlow: enableSpring,
    enableActionGlowParticles: isRich,
    enableActionGlowAmbient: isRich,
  };
}

function tryParseMotionTier(raw: string | null | undefined): VenireMotionTier | null {
  const normalized = (raw ?? "").trim().toLowerCase();
  if (!normalized) return null;
  if (normalized === "off" || normalized === "none" || normalized === "disabled") return "off";
  if (normalized === "reduced" || normalized === "low" || normalized === "minimal") return "reduced";
  if (normalized === "standard" || normalized === "balanced" || normalized === "medium") return "standard";
  if (normalized === "rich" || normalized === "full" || normalized === "high") return "rich";
  return null;
}

export function parseVenireMotionTier(
  raw: string | null | undefined,
  fallback: VenireMotionTier = "rich",
): VenireMotionTier {
  return tryParseMotionTier(raw) ?? fallback;
}

/** Resolves tier from `appearance.motionTier` with legacy `appearance.reducedMotion` fallback. */
export function resolveVenireMotionTierFromSettings(input: {
  readonly rawTier?: string | null;
  readonly legacyReducedMotion?: boolean | null;
  readonly fallback?: VenireMotionTier;
}): VenireMotionTier {
  const parsed = tryParseMotionTier(input.rawTier);
  if (parsed) return parsed;
  if (input.legacyReducedMotion === true) return "reduced";
  return input.fallback ?? "rich";
}

export function resolveVenireMotionDuration(
  tier: VenireMotionTier,
  fullMs: number,
  reducedMs?: number,
): number {
  if (tier === "off") return 0;
  if (tier === "reduced") {
    if (reducedMs !== undefined) return reducedMs;
    return Math.min(150, Math.max(0, Math.round(fullMs * 0.5)));
  }
  return fullMs;
}

export interface VenireSpringSpec {
  readonly mass: number;
  readonly stiffness: number;
  readonly damping: number;
}

/** All 7 canonical critically-damped zero-overshoot springs from `venire.DESIGN`. */
export const VENIRE_CRITICAL_SPRINGS = {
  defaultSpatial: { mass: 1.0, stiffness: 380.0, damping: 39.0 },
  fastSpatial: { mass: 1.0, stiffness: 620.0, damping: 49.85 },
  snappyPress: { mass: 1.0, stiffness: 780.0, damping: 55.9 },
  sheetSettle: { mass: 1.0, stiffness: 420.0, damping: 41.0 },
  mediaStage: { mass: 1.0, stiffness: 340.0, damping: 36.9 },
  autoLayout: { mass: 1.0, stiffness: 420.0, damping: 41.0 },
  sharedFlight: { mass: 1.0, stiffness: 360.0, damping: 38.0 },
} as const satisfies Record<string, VenireSpringSpec>;

export const VENIRE_MOTION_DURATIONS = {
  snappyPress: 140,
  fastEffects: 160,
  defaultEffects: 240,
  sidebarTransition: 300,
  navMorphTransition: 260,
  themeSpatial: 280,
  themeEffects: 180,
} as const;

export const VENIRE_MOTION_CURVES = {
  standardDecelerate: "cubic-bezier(0.2, 0, 0, 1)" as const,
  effectsEaseOut: "ease-out" as const,
} as const;

/** Formats a canonical `VenireSpringSpec` into NSH's `spring(stiffness, damping, mass)` string. */
export function formatVenireNshSpring(spec: VenireSpringSpec): `spring(${string})` {
  return `spring(${spec.stiffness}, ${spec.damping}, ${spec.mass})`;
}

export function isCriticallyDamped(spec: VenireSpringSpec): boolean {
  const critical = 2.0 * Math.sqrt(spec.stiffness * spec.mass);
  return spec.damping >= critical - 1e-3;
}

export function dampingRatioOf(spec: VenireSpringSpec): number {
  return spec.damping / (2.0 * Math.sqrt(spec.stiffness * spec.mass));
}

/**
 * Analytic evaluator for a critically-damped / overdamped unit-step spring curve
 * matching Flutter `VenireSpringCurve`. Strictly clamped to `[0, 1]`.
 */
export function evaluateVenireSpringCurve(
  spring: VenireSpringSpec,
  t: number,
  seconds = 0.55,
): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const k = spring.stiffness / spring.mass;
  const c = spring.damping / spring.mass;
  const disc = c * c - 4 * k;
  const evalX = (s: number): number => {
    if (disc > 1e-6) {
      const sq = Math.sqrt(disc);
      const r1 = (-c + sq) / 2;
      const r2 = (-c - sq) / 2;
      return 1 - (r2 * Math.exp(r1 * s) - r1 * Math.exp(r2 * s)) / (r2 - r1);
    }
    const r = -c / 2;
    return 1 - (1 - r * s) * Math.exp(r * s);
  };
  const residual = 1 - evalX(seconds);
  const value = evalX(t * seconds) + residual * t;
  return Math.min(1, Math.max(0, value));
}

export type VenireMotionRole =
  | "surfaceBento"
  | "surfaceCard"
  | "navTab"
  | "navWorkspace"
  | "overlaySheet"
  | "overlayDialog"
  | "overlayPopover"
  | "contentState"
  | "listItem"
  | "mediaStage"
  | "mediaChrome"
  | "microEffect";

export interface VenireMotionSpec {
  readonly role: VenireMotionRole;
  readonly tier: VenireMotionTier;
  readonly spring: VenireSpringSpec;
  readonly durationMs: number;
  readonly enableSpatialTransform: boolean;
  readonly enableSharedFlight: boolean;
  readonly staggerStepMs: number;
  readonly slideDistance: number;
  readonly exitScale: number;
  readonly enterScale: number;
  readonly parallaxExitFactor: number;
  readonly isInstant: boolean;
}

/** 1:1 port of `VenireMotionRegistry.resolve(context, role)`. */
export function resolveVenireMotionSpec(
  role: VenireMotionRole,
  tier: VenireMotionTier,
  systemDisableAnimations = false,
): VenireMotionSpec {
  if (tier === "off" || systemDisableAnimations) {
    return {
      role,
      tier: "off",
      spring: VENIRE_CRITICAL_SPRINGS.defaultSpatial,
      durationMs: 0,
      enableSpatialTransform: false,
      enableSharedFlight: false,
      staggerStepMs: 0,
      slideDistance: 0,
      exitScale: 1,
      enterScale: 1,
      parallaxExitFactor: 0.35,
      isInstant: true,
    };
  }

  const isReduced = tier === "reduced";
  const isRich = tier === "rich";
  const dur = (full: number, reduced?: number) => resolveVenireMotionDuration(tier, full, reduced);
  const stagger = (ms: number) => (isReduced ? 0 : ms);

  const base = (
    spring: VenireSpringSpec,
    durationMs: number,
    overrides: Partial<VenireMotionSpec> = {},
  ): VenireMotionSpec => ({
    role,
    tier,
    spring,
    durationMs,
    enableSpatialTransform: !isReduced,
    enableSharedFlight: false,
    staggerStepMs: 0,
    slideDistance: 0,
    exitScale: 1,
    enterScale: 1,
    parallaxExitFactor: 0.35,
    isInstant: durationMs === 0,
    ...overrides,
  });

  switch (role) {
    case "surfaceBento":
      return base(VENIRE_CRITICAL_SPRINGS.autoLayout, dur(VENIRE_MOTION_DURATIONS.defaultEffects), {
        staggerStepMs: stagger(24),
        slideDistance: 10,
        exitScale: 0.985,
        enterScale: 0.985,
      });
    case "surfaceCard":
      return base(VENIRE_CRITICAL_SPRINGS.defaultSpatial, dur(VENIRE_MOTION_DURATIONS.defaultEffects), {
        staggerStepMs: stagger(28),
        slideDistance: 12,
        exitScale: 0.98,
        enterScale: 0.98,
      });
    case "navTab":
      return base(VENIRE_CRITICAL_SPRINGS.defaultSpatial, dur(VENIRE_MOTION_DURATIONS.defaultEffects), {
        slideDistance: 18,
        parallaxExitFactor: 0.65,
      });
    case "navWorkspace":
      return base(VENIRE_CRITICAL_SPRINGS.defaultSpatial, dur(VENIRE_MOTION_DURATIONS.sidebarTransition), {
        slideDistance: 24,
        exitScale: 0.97,
        enterScale: 0.985,
      });
    case "overlaySheet":
      return base(VENIRE_CRITICAL_SPRINGS.sheetSettle, dur(VENIRE_MOTION_DURATIONS.sidebarTransition), {
        slideDistance: 32,
      });
    case "overlayDialog":
      return base(VENIRE_CRITICAL_SPRINGS.fastSpatial, dur(VENIRE_MOTION_DURATIONS.defaultEffects), {
        exitScale: 0.94,
        enterScale: 0.94,
      });
    case "overlayPopover":
      return base(VENIRE_CRITICAL_SPRINGS.fastSpatial, dur(VENIRE_MOTION_DURATIONS.fastEffects), {
        slideDistance: 6,
        exitScale: 0.96,
        enterScale: 0.96,
      });
    case "contentState":
      return base(VENIRE_CRITICAL_SPRINGS.defaultSpatial, dur(VENIRE_MOTION_DURATIONS.defaultEffects), {
        exitScale: 0.985,
        enterScale: 0.985,
      });
    case "listItem":
      return base(VENIRE_CRITICAL_SPRINGS.autoLayout, dur(VENIRE_MOTION_DURATIONS.defaultEffects), {
        staggerStepMs: stagger(24),
        slideDistance: 12,
      });
    case "mediaStage":
      return base(VENIRE_CRITICAL_SPRINGS.mediaStage, dur(300, 120), {
        enableSharedFlight: isRich,
        slideDistance: 40,
        exitScale: 0.94,
        enterScale: 0.97,
        parallaxExitFactor: 0.35,
      });
    case "mediaChrome":
      return base(VENIRE_CRITICAL_SPRINGS.fastSpatial, dur(190, 110), {
        staggerStepMs: stagger(24),
        slideDistance: 8,
        parallaxExitFactor: 0.4,
      });
    case "microEffect":
      return base(VENIRE_CRITICAL_SPRINGS.snappyPress, dur(VENIRE_MOTION_DURATIONS.fastEffects), {
        enableSpatialTransform: false,
      });
  }
}

/** All 6 canonical `nsh-m3@0.3.3` `MotionToken` keys exposed by `M3.motion` / `M3.layoutSpring`. */
export const NSH_M3_MOTION_TOKENS: readonly MotionToken[] = [
  "fastSpatial",
  "defaultSpatial",
  "slowSpatial",
  "fastEffects",
  "defaultEffects",
  "slowEffects",
] as const;

/** Canonical bridge from Venire's 12 semantic motion roles to `nsh-m3@0.3.3` `MotionToken`. */
export const VENIRE_ROLE_TO_M3_MOTION_TOKEN: Readonly<Record<VenireMotionRole, MotionToken>> = {
  surfaceBento: "defaultSpatial",
  surfaceCard: "defaultSpatial",
  navTab: "defaultSpatial",
  navWorkspace: "slowSpatial",
  overlaySheet: "defaultSpatial",
  overlayDialog: "fastSpatial",
  overlayPopover: "fastSpatial",
  contentState: "defaultEffects",
  listItem: "defaultSpatial",
  mediaStage: "slowSpatial",
  mediaChrome: "fastSpatial",
  microEffect: "fastEffects",
};

/** Returns the paired `nsh-m3@0.3.3` `MotionToken` for a Venire semantic motion role. */
export function resolveM3MotionToken(role: VenireMotionRole): MotionToken {
  return VENIRE_ROLE_TO_M3_MOTION_TOKEN[role];
}

/**
 * Resolves a `LayoutAnimationConfig` bridged with `nsh-m3 0.5.0`.
 * - Returns `null` when motion is `off` or system `reduceMotion` is active.
 * - For non-overshooting effects roles (`fastEffects`/`defaultEffects`/`slowEffects`)
 *   reuses `M3.layoutSpring(token)` directly.
 * - For spatial roles, preserves Venire's critically-damped zero-overshoot contract
 *   via `buildVenireLayoutSpring` (since `M3.layoutSpring` returns static Expressive
 *   presets without reading the scoped `ThemeProvider` `motion` override).
 */
export function resolveBridgedM3LayoutSpring(
  role: VenireMotionRole,
  tier: VenireMotionTier,
  systemDisableAnimations = false,
): LayoutAnimationConfig | LayoutSpringConfig | null {
  const spec = resolveVenireMotionSpec(role, tier, systemDisableAnimations);
  if (spec.isInstant) return null;
  const token = resolveM3MotionToken(role);
  const isEffectsToken = token.endsWith("Effects");
  if (isEffectsToken && tier !== "reduced") {
    try {
      const spring = M3.layoutSpring(token);
      if (spring) return spring;
    } catch {
      // Fallback when native module 'nsh-m3' is unavailable (e.g. --target unit tests).
    }
  }
  return buildVenireLayoutSpring(role, tier, systemDisableAnimations);
}

/**
 * Builds a critically-damped NSH `LayoutAnimationConfig` for a Venire motion role.
 * Returns `null` when motion is off or disabled by the system.
 */
export function buildVenireLayoutSpring(
  role: VenireMotionRole,
  tier: VenireMotionTier,
  systemDisableAnimations = false,
): LayoutAnimationConfig | null {
  const spec = resolveVenireMotionSpec(role, tier, systemDisableAnimations);
  if (spec.isInstant) return null;
  const fadeDuration = Math.max(80, Math.round(spec.durationMs * 0.5));
  return {
    duration: spec.durationMs,
    create: {
      type: "easeOut",
      property: "opacity",
      duration: fadeDuration,
    },
    update: spec.enableSpatialTransform
      ? {
          type: "spring",
          stiffness: spec.spring.stiffness,
          damping: spec.spring.damping,
          mass: spec.spring.mass,
        }
      : {
          type: "easeOut",
          property: "opacity",
          duration: fadeDuration,
        },
    delete: {
      type: "easeOut",
      property: "opacity",
      duration: fadeDuration,
    },
  };
}

/**
 * NSH `Style`-compatible transition subset returned by Venire motion helpers.
 * Uses template literal `${number}ms` so `nsh check` accepts spreading into `style={{ ... }}`.
 */
export interface VenireTransitionStyle {
  readonly transitionProperty?: string;
  readonly transitionDuration?: `${number}ms`;
  readonly transitionTimingFunction?:
    | "linear"
    | "ease"
    | "ease-in"
    | "ease-out"
    | "ease-in-out"
    | `cubic-bezier(${string})`
    | `spring(${string})`;
}

/**
 * Builds a unified NSH transition style object for a resolved `VenireMotionSpec`.
 * - `isInstant` (`off` / `reducedMotion`): returns `{}` (zero transition).
 * - `reduced` tier (`!enableSpatialTransform`): transitions `reducedProperty` only (default `"opacity"`).
 * - `standard` / `rich`: transitions `spatialProperties` with M3 Expressive standard deceleration curve.
 */
export function buildVenireTransitionStyle(
  spec: VenireMotionSpec,
  spatialProperties: string,
  reducedProperty = "opacity",
): VenireTransitionStyle {
  if (spec.isInstant || spec.durationMs <= 0) return {};
  return {
    transitionProperty: spec.enableSpatialTransform ? spatialProperties : reducedProperty,
    transitionDuration: `${spec.durationMs}ms`,
    transitionTimingFunction: VENIRE_MOTION_CURVES.standardDecelerate,
  };
}

/** Triggers a unified bridged layout spring if the active tier permits motion. */
export function configureVenireLayoutSpring(
  role: VenireMotionRole,
  tier: VenireMotionTier,
  systemDisableAnimations = false,
): boolean {
  const config = resolveBridgedM3LayoutSpring(role, tier, systemDisableAnimations);
  if (!config) return false;
  LayoutAnimation.configureNext(config as LayoutAnimationConfig);
  return true;
}

export interface VenireMotionScopeValue {
  readonly tier: VenireMotionTier;
  readonly capabilities: VenireMotionCapabilities;
  readonly systemReducedMotion: boolean;
  readonly isOff: boolean;
}

const DEFAULT_MOTION_SCOPE: VenireMotionScopeValue = {
  tier: "rich",
  capabilities: getVenireMotionCapabilities("rich"),
  systemReducedMotion: false,
  isOff: false,
};

export const VenireMotionContext = context<Accessor<VenireMotionScopeValue>>(
  () => DEFAULT_MOTION_SCOPE,
);

export interface VenireMotionScopeProps {
  readonly tier?: VenireMotionTier;
  readonly respectSystemDisableAnimations?: boolean;
  readonly children?: JSX.Element;
}

/**
 * Propagates the effective 4-tier `VenireMotionTier` down the tree, combining explicit
 * preference with NSH's reactive `reduceMotion()` accessibility signal.
 */
export function VenireMotionScope(props: VenireMotionScopeProps) {
  const value = computed<VenireMotionScopeValue>(() => {
    const requested = props.tier ?? "rich";
    const respectSystem = props.respectSystemDisableAnimations !== false;
    const sysReduced = reduceMotion();
    const effective: VenireMotionTier = respectSystem && sysReduced ? "off" : requested;
    return {
      tier: effective,
      capabilities: getVenireMotionCapabilities(effective),
      systemReducedMotion: sysReduced,
      isOff: effective === "off",
    };
  });

  return (
    <VenireMotionContext.Provider value={value}>
      {props.children}
    </VenireMotionContext.Provider>
  );
}

/** Read the active Venire motion scope accessor. Call once in a component body. */
export function useVenireMotion(): Accessor<VenireMotionScopeValue> {
  return VenireMotionContext();
}

/** Read a reactive `VenireMotionSpec` accessor for a semantic role. Call once in a component body. */
export function useVenireMotionRole(role: VenireMotionRole): Accessor<VenireMotionSpec> {
  const scope = VenireMotionContext();
  return computed(() => {
    const current = scope();
    return resolveVenireMotionSpec(role, current.tier, current.systemReducedMotion);
  });
}
