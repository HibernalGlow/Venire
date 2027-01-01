/**
 * Thin TSX adapter mapping Rust Core `MotionConfigSnapshot`
 * (`core/venire_state_core/src/domain/motion_config.rs`) onto NSH transition styles
 * with strict GPU redline enforcement and invisible-animation pausing.
 */

import type { MotionToken } from "nsh-m3";
import {
  VENIRE_MOTION_CURVES,
  VENIRE_MOTION_DURATIONS,
  buildVenireTransitionStyle,
  getVenireMotionCapabilities,
  resolveM3MotionToken,
  resolveVenireMotionSpec,
  type VenireMotionCapabilities,
  type VenireMotionRole,
  type VenireMotionSpec,
  type VenireMotionTier,
  type VenireSpringSpec,
  type VenireTransitionStyle,
} from "./expressive_motion";

export const MOTION_CONFIG_SCHEMA_VERSION = 1;

export interface MotionGpuBudget {
  readonly allowBackdropBlur: boolean;
  readonly allowOffscreenPass: boolean;
  readonly pauseWhenInvisible: boolean;
  readonly preferCompositorOnly: boolean;
  readonly maxConcurrentSprings: number;
}

export interface MotionCoreRoleSnapshot {
  readonly role: VenireMotionRole;
  readonly tier: VenireMotionTier;
  readonly m3Token: MotionToken;
  readonly spring: VenireSpringSpec;
  readonly durationMs: number;
  readonly easingCurve: string;
  readonly enableSpatialTransform: boolean;
  readonly enableSharedFlight: boolean;
  readonly staggerStepMs: number;
  readonly slideDistancePx: number;
  readonly exitScale: number;
  readonly enterScale: number;
  readonly parallaxExitFactor: number;
  readonly isInstant: boolean;
}

export interface MotionCoreSnapshot {
  readonly schemaVersion: number;
  readonly requestedTier: VenireMotionTier;
  readonly systemDisableAnimations: boolean;
  readonly effectiveTier: VenireMotionTier;
  readonly capabilities: VenireMotionCapabilities;
  readonly durations: {
    readonly snappyPress: number;
    readonly fastEffects: number;
    readonly defaultEffects: number;
    readonly sidebarTransition: number;
    readonly navMorphTransition: number;
    readonly themeSpatial: number;
    readonly themeEffects: number;
  };
  readonly gpuBudget: MotionGpuBudget;
  readonly roles: readonly MotionCoreRoleSnapshot[];
}

export const ALL_VENIRE_MOTION_ROLES: readonly VenireMotionRole[] = [
  "surfaceBento",
  "surfaceCard",
  "navTab",
  "navWorkspace",
  "overlaySheet",
  "overlayDialog",
  "overlayPopover",
  "contentState",
  "listItem",
  "mediaStage",
  "mediaChrome",
  "microEffect",
] as const;

const COMPOSITOR_SAFE_PROPERTIES = new Set(["opacity", "transform", "background-color"]);

/** Returns the GPU redline budget matching Rust Core `MotionGpuBudget::for_tier`. */
export function getMotionGpuBudget(tier: VenireMotionTier): MotionGpuBudget {
  const maxConcurrentSprings =
    tier === "off" || tier === "reduced" ? 0 : tier === "standard" ? 8 : 16;
  return {
    allowBackdropBlur: false,
    allowOffscreenPass: false,
    pauseWhenInvisible: true,
    preferCompositorOnly: true,
    maxConcurrentSprings,
  };
}

/** Validates that a GPU budget strictly honors Venire's GPU redlines. */
export function isMotionGpuBudgetSafe(budget: MotionGpuBudget): boolean {
  return (
    budget.allowBackdropBlur === false &&
    budget.allowOffscreenPass === false &&
    budget.pauseWhenInvisible === true &&
    budget.preferCompositorOnly === true &&
    budget.maxConcurrentSprings >= 0
  );
}

/** Exports a deterministic `MotionCoreSnapshot` matching Rust Core's JSON schema. */
export function exportMotionConfigSnapshot(
  requestedTier: VenireMotionTier,
  systemDisableAnimations = false,
): MotionCoreSnapshot {
  const effectiveTier: VenireMotionTier = systemDisableAnimations ? "off" : requestedTier;
  const roles: MotionCoreRoleSnapshot[] = ALL_VENIRE_MOTION_ROLES.map((role) => {
    const spec = resolveVenireMotionSpec(role, requestedTier, systemDisableAnimations);
    return {
      role: spec.role,
      tier: spec.tier,
      m3Token: resolveM3MotionToken(role),
      spring: spec.spring,
      durationMs: spec.durationMs,
      easingCurve:
        role === "microEffect"
          ? VENIRE_MOTION_CURVES.effectsEaseOut
          : VENIRE_MOTION_CURVES.standardDecelerate,
      enableSpatialTransform: spec.enableSpatialTransform,
      enableSharedFlight: spec.enableSharedFlight,
      staggerStepMs: spec.staggerStepMs,
      slideDistancePx: spec.slideDistance,
      exitScale: spec.exitScale,
      enterScale: spec.enterScale,
      parallaxExitFactor: spec.parallaxExitFactor,
      isInstant: spec.isInstant,
    };
  });

  return {
    schemaVersion: MOTION_CONFIG_SCHEMA_VERSION,
    requestedTier,
    systemDisableAnimations,
    effectiveTier,
    capabilities: getVenireMotionCapabilities(effectiveTier),
    durations: { ...VENIRE_MOTION_DURATIONS },
    gpuBudget: getMotionGpuBudget(effectiveTier),
    roles,
  };
}

/** Parses and validates a JSON string produced by Rust Core `MotionConfigSnapshot::to_json()`. */
export function parseMotionConfigSnapshot(rawJson: string): MotionCoreSnapshot | null {
  try {
    const parsed = JSON.parse(rawJson) as Partial<MotionCoreSnapshot>;
    if (
      !parsed ||
      parsed.schemaVersion !== MOTION_CONFIG_SCHEMA_VERSION ||
      !parsed.gpuBudget ||
      !Array.isArray(parsed.roles) ||
      parsed.roles.length !== ALL_VENIRE_MOTION_ROLES.length
    ) {
      return null;
    }
    if (!isMotionGpuBudgetSafe(parsed.gpuBudget)) {
      return null;
    }
    return parsed as MotionCoreSnapshot;
  } catch {
    return null;
  }
}

/** Filters transition properties to GPU compositor-safe properties only. */
export function sanitizeCompositorProperties(properties: string): string {
  const safe = properties
    .split(",")
    .map((p) => p.trim().toLowerCase())
    .filter((p) => COMPOSITOR_SAFE_PROPERTIES.has(p));
  return safe.length > 0 ? safe.join(", ") : "opacity";
}

export interface VisibilityMotionOptions {
  /** When false and `pauseWhenInvisible` is active, pauses/cancels the transition. */
  readonly visible?: boolean;
  /** Optional GPU budget override (defaults to `getMotionGpuBudget(spec.tier)`). */
  readonly gpuBudget?: MotionGpuBudget;
  /** Fallback property for `reduced` tier. */
  readonly reducedProperty?: string;
}

/**
 * Thin adapter: maps a Rust Core role spec into an NSH transition style object.
 * - Immediately returns `{}` when `visible === false` and `pauseWhenInvisible === true`.
 * - Enforces GPU compositor-only properties when `preferCompositorOnly === true`.
 */
export function mapCoreRoleToTransitionStyle(
  roleSpec: MotionCoreRoleSnapshot,
  spatialProperties: string,
  options: VisibilityMotionOptions = {},
): VenireTransitionStyle {
  const budget = options.gpuBudget ?? getMotionGpuBudget(roleSpec.tier);
  if (budget.pauseWhenInvisible && options.visible === false) {
    return {};
  }
  if (roleSpec.isInstant || roleSpec.durationMs <= 0) {
    return {};
  }
  const safeSpatial = budget.preferCompositorOnly
    ? sanitizeCompositorProperties(spatialProperties)
    : spatialProperties;
  const spec: VenireMotionSpec = {
    role: roleSpec.role,
    tier: roleSpec.tier,
    spring: roleSpec.spring,
    durationMs: roleSpec.durationMs,
    enableSpatialTransform: roleSpec.enableSpatialTransform,
    enableSharedFlight: roleSpec.enableSharedFlight,
    staggerStepMs: roleSpec.staggerStepMs,
    slideDistance: roleSpec.slideDistancePx,
    exitScale: roleSpec.exitScale,
    enterScale: roleSpec.enterScale,
    parallaxExitFactor: roleSpec.parallaxExitFactor,
    isInstant: roleSpec.isInstant,
  };
  return buildVenireTransitionStyle(spec, safeSpatial, options.reducedProperty ?? "opacity");
}

/** Convenience helper for page switches, list items, detail transitions, and bubbles/popovers. */
export function buildVisibilityAwareMotionStyle(
  role: VenireMotionRole,
  tier: VenireMotionTier,
  visible: boolean,
  spatialProperties = "opacity, transform",
  systemDisableAnimations = false,
): VenireTransitionStyle {
  const snapshot = exportMotionConfigSnapshot(tier, systemDisableAnimations);
  const roleSpec = snapshot.roles.find((r) => r.role === role);
  if (!roleSpec) return {};
  return mapCoreRoleToTransitionStyle(roleSpec, spatialProperties, {
    visible,
    gpuBudget: snapshot.gpuBudget,
  });
}

/** Returns mismatch descriptions between a Rust Core snapshot and current TSX specs. */
export function diffMotionSnapshots(
  rustSnapshot: MotionCoreSnapshot,
  tsxSnapshot: MotionCoreSnapshot,
): string[] {
  const diffs: string[] = [];
  if (rustSnapshot.effectiveTier !== tsxSnapshot.effectiveTier) {
    diffs.push(`effectiveTier: ${rustSnapshot.effectiveTier} vs ${tsxSnapshot.effectiveTier}`);
  }
  if (rustSnapshot.gpuBudget.maxConcurrentSprings !== tsxSnapshot.gpuBudget.maxConcurrentSprings) {
    diffs.push(
      `maxConcurrentSprings: ${rustSnapshot.gpuBudget.maxConcurrentSprings} vs ${tsxSnapshot.gpuBudget.maxConcurrentSprings}`,
    );
  }
  for (const role of ALL_VENIRE_MOTION_ROLES) {
    const a = rustSnapshot.roles.find((r) => r.role === role);
    const b = tsxSnapshot.roles.find((r) => r.role === role);
    if (!a || !b) {
      diffs.push(`missing role: ${role}`);
      continue;
    }
    if (a.m3Token !== b.m3Token) {
      diffs.push(`${role}.m3Token: ${a.m3Token} vs ${b.m3Token}`);
    }
    if (a.durationMs !== b.durationMs) {
      diffs.push(`${role}.durationMs: ${a.durationMs} vs ${b.durationMs}`);
    }
    if (a.enableSpatialTransform !== b.enableSpatialTransform) {
      diffs.push(`${role}.enableSpatialTransform: ${a.enableSpatialTransform} vs ${b.enableSpatialTransform}`);
    }
  }
  return diffs;
}
