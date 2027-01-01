/**
 * Thin TSX adapter mirroring Rust Core `ShapeConfigSnapshot`
 * (`core/venire_state_core/src/domain/shape_config.rs`).
 *
 * Keeps global shape registry, entity shape semantics, and surface gating
 * aligned between pure Rust Core and NSH's `<Shape>` rendering layer.
 */

import type { MaterialShape } from "nsh-m3";
import {
  resolveSurfaceShapeKind,
  VENIRE_ENTITY_SHAPES,
  VENIRE_EXPRESSIVE_SHAPES,
  VENIRE_WIDGET_CONTAINER_POOL,
  type VenireEntityShape,
  type VenireShapeConfig,
  type VenireShapeSurface,
} from "./expressive_shapes";

export const SHAPE_CONFIG_SCHEMA_VERSION = 1;

export interface ShapeCoreSnapshot {
  readonly schemaVersion: number;
  readonly totalShapes: number;
  readonly widgetPoolCount: number;
  readonly config: VenireShapeConfig;
  readonly resolvedSurfaces: Readonly<Record<VenireShapeSurface, MaterialShape | null>>;
  readonly entityShapes: Readonly<Record<VenireEntityShape, MaterialShape>>;
}

const ALL_SURFACES: readonly VenireShapeSurface[] = [
  "avatar",
  "hero",
  "emptyState",
  "badge",
  "mediaAccent",
] as const;

const ALL_ENTITY_SHAPES: readonly VenireEntityShape[] = [
  "album",
  "itemOrCreator",
  "activeOrPlaying",
  "collectionOrPool",
  "honorScoreSelected",
  "destructiveClear",
] as const;

/** Exports a deterministic `ShapeCoreSnapshot` matching Rust Core's JSON schema. */
export function exportShapeConfigSnapshot(config: VenireShapeConfig): ShapeCoreSnapshot {
  const clampedInterval = Math.min(300, Math.max(5, Math.round(config.randomIntervalSeconds)));
  const normalized: VenireShapeConfig = {
    ...config,
    randomIntervalSeconds: clampedInterval,
  };

  const resolvedSurfaces: Record<VenireShapeSurface, MaterialShape | null> = {
    avatar: resolveSurfaceShapeKind(normalized, "avatar"),
    hero: resolveSurfaceShapeKind(normalized, "hero"),
    emptyState: resolveSurfaceShapeKind(normalized, "emptyState"),
    badge: resolveSurfaceShapeKind(normalized, "badge"),
    mediaAccent: resolveSurfaceShapeKind(normalized, "mediaAccent"),
  };

  return {
    schemaVersion: SHAPE_CONFIG_SCHEMA_VERSION,
    totalShapes: VENIRE_EXPRESSIVE_SHAPES.length,
    widgetPoolCount: VENIRE_WIDGET_CONTAINER_POOL.length,
    config: normalized,
    resolvedSurfaces,
    entityShapes: { ...VENIRE_ENTITY_SHAPES },
  };
}

/** Parses and validates a JSON string produced by Rust Core `ShapeConfigSnapshot::to_json()`. */
export function parseShapeConfigSnapshot(rawJson: string): ShapeCoreSnapshot | null {
  try {
    const parsed = JSON.parse(rawJson) as Partial<ShapeCoreSnapshot>;
    if (
      !parsed ||
      parsed.schemaVersion !== SHAPE_CONFIG_SCHEMA_VERSION ||
      parsed.totalShapes !== 35 ||
      parsed.widgetPoolCount !== 31 ||
      !parsed.config ||
      !parsed.resolvedSurfaces ||
      !parsed.entityShapes
    ) {
      return null;
    }
    return parsed as ShapeCoreSnapshot;
  } catch {
    return null;
  }
}

/** Returns mismatch descriptions between a Rust Core snapshot and current TSX shape snapshot. */
export function diffShapeSnapshots(
  rustSnapshot: ShapeCoreSnapshot,
  tsxSnapshot: ShapeCoreSnapshot,
): string[] {
  const diffs: string[] = [];
  if (rustSnapshot.totalShapes !== tsxSnapshot.totalShapes) {
    diffs.push(`totalShapes: ${rustSnapshot.totalShapes} vs ${tsxSnapshot.totalShapes}`);
  }
  if (rustSnapshot.widgetPoolCount !== tsxSnapshot.widgetPoolCount) {
    diffs.push(`widgetPoolCount: ${rustSnapshot.widgetPoolCount} vs ${tsxSnapshot.widgetPoolCount}`);
  }
  if (rustSnapshot.config.randomIntervalSeconds !== tsxSnapshot.config.randomIntervalSeconds) {
    diffs.push(
      `randomIntervalSeconds: ${rustSnapshot.config.randomIntervalSeconds} vs ${tsxSnapshot.config.randomIntervalSeconds}`,
    );
  }
  for (const surface of ALL_SURFACES) {
    if (rustSnapshot.resolvedSurfaces[surface] !== tsxSnapshot.resolvedSurfaces[surface]) {
      diffs.push(
        `surface.${surface}: ${String(rustSnapshot.resolvedSurfaces[surface])} vs ${String(tsxSnapshot.resolvedSurfaces[surface])}`,
      );
    }
  }
  for (const role of ALL_ENTITY_SHAPES) {
    if (rustSnapshot.entityShapes[role] !== tsxSnapshot.entityShapes[role]) {
      diffs.push(
        `entity.${role}: ${rustSnapshot.entityShapes[role]} vs ${tsxSnapshot.entityShapes[role]}`,
      );
    }
  }
  return diffs;
}
