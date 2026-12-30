/**
 * Global Material 3 Expressive 35-Shape Registry, Entity Semantic Mapping,
 * and Periodic/Launch Shape Scope built directly on `nsh-m3@0.3.3` `MaterialShape`.
 *
 * Flutter source of truth:
 * - `flutter/packages/venire_design_system/lib/src/expressive_shapes.dart`
 * - `flutter/packages/venire_shapes/lib/src/venire_shape_config.dart`
 */

import { computed, context, effect, signal, type Accessor, type JSX } from "nsh";
import type { MaterialShape } from "nsh-m3";
import { useVenireMotion } from "./expressive_motion";

export const VENIRE_RANDOM_SHAPE_TOKEN = "random";

export interface VenireExpressiveShapeEntry {
  readonly shape: MaterialShape;
  readonly label: string;
  readonly widgetFriendly: boolean;
}

/** All 35 official M3E shapes matching `nsh-m3::MaterialShape::ALL` 1:1. */
export const VENIRE_EXPRESSIVE_SHAPES: readonly VenireExpressiveShapeEntry[] = [
  { shape: "circle", label: "正圆", widgetFriendly: true },
  { shape: "square", label: "圆方", widgetFriendly: true },
  { shape: "slanted", label: "斜方", widgetFriendly: true },
  { shape: "arch", label: "拱门", widgetFriendly: true },
  { shape: "semiCircle", label: "半圆", widgetFriendly: false },
  { shape: "oval", label: "椭圆", widgetFriendly: true },
  { shape: "pill", label: "胶囊", widgetFriendly: true },
  { shape: "triangle", label: "三角", widgetFriendly: false },
  { shape: "arrow", label: "箭头", widgetFriendly: false },
  { shape: "fan", label: "折扇", widgetFriendly: true },
  { shape: "diamond", label: "菱形", widgetFriendly: true },
  { shape: "clamShell", label: "贝壳", widgetFriendly: true },
  { shape: "pentagon", label: "五边形", widgetFriendly: true },
  { shape: "gem", label: "宝石", widgetFriendly: true },
  { shape: "sunny", label: "太阳", widgetFriendly: true },
  { shape: "verySunny", label: "烈日", widgetFriendly: true },
  { shape: "cookie4Sided", label: "四边饼干", widgetFriendly: true },
  { shape: "cookie6Sided", label: "六边饼干", widgetFriendly: true },
  { shape: "cookie7Sided", label: "七边饼干", widgetFriendly: true },
  { shape: "cookie9Sided", label: "九边饼干", widgetFriendly: true },
  { shape: "cookie12Sided", label: "十二边饼干", widgetFriendly: true },
  { shape: "clover4Leaf", label: "四叶草", widgetFriendly: true },
  { shape: "clover8Leaf", label: "八叶草", widgetFriendly: true },
  { shape: "burst", label: "星爆", widgetFriendly: true },
  { shape: "softBurst", label: "柔星", widgetFriendly: true },
  { shape: "boom", label: "礼花", widgetFriendly: true },
  { shape: "softBoom", label: "柔花", widgetFriendly: true },
  { shape: "flower", label: "花瓣", widgetFriendly: true },
  { shape: "puffy", label: "云朵", widgetFriendly: true },
  { shape: "puffyDiamond", label: "蓬松菱", widgetFriendly: true },
  { shape: "ghostish", label: "幽灵", widgetFriendly: true },
  { shape: "pixelCircle", label: "像素圆", widgetFriendly: true },
  { shape: "pixelTriangle", label: "像素三角", widgetFriendly: false },
  { shape: "bun", label: "面包", widgetFriendly: true },
  { shape: "heart", label: "爱心", widgetFriendly: true },
];

export const VENIRE_WIDGET_CONTAINER_POOL: readonly MaterialShape[] =
  VENIRE_EXPRESSIVE_SHAPES.filter((e) => e.widgetFriendly).map((e) => e.shape);

const SHAPE_BY_TOKEN: ReadonlyMap<string, MaterialShape> = new Map(
  VENIRE_EXPRESSIVE_SHAPES.map((e) => [e.shape, e.shape]),
);

const LABEL_BY_SHAPE: ReadonlyMap<MaterialShape, string> = new Map(
  VENIRE_EXPRESSIVE_SHAPES.map((e) => [e.shape, e.label]),
);

export function isRandomShapeToken(token: string | null | undefined): boolean {
  return token === VENIRE_RANDOM_SHAPE_TOKEN;
}

export function labelForExpressiveShape(shape: MaterialShape): string {
  return LABEL_BY_SHAPE.get(shape) ?? "默认形状";
}

export function labelForShapeToken(token: string | null | undefined): string {
  if (!token) return "默认";
  if (token === VENIRE_RANDOM_SHAPE_TOKEN) return "随机形状";
  const shape = SHAPE_BY_TOKEN.get(token);
  return shape ? labelForExpressiveShape(shape) : "默认";
}

/** Deterministic FNV-style hash matching Flutter `VenireExpressiveShapes.pickRandom`. */
export function pickRandomExpressiveShape(options: {
  readonly seedKey?: string;
  readonly shuffleSeed?: number;
} = {}): MaterialShape {
  const seedKey = options.seedKey ?? "";
  const shuffleSeed = options.shuffleSeed ?? 0;
  let hash = (0x811c9dc5 ^ Math.imul(shuffleSeed, 0x01000193)) >>> 0;
  for (let i = 0; i < seedKey.length; i++) {
    hash ^= seedKey.charCodeAt(i);
    hash = (Math.imul(hash, 0x01000193) & 0x7fffffff) >>> 0;
  }
  hash = ((hash ^ Math.imul(shuffleSeed, 2654435761)) & 0x7fffffff) >>> 0;
  return VENIRE_WIDGET_CONTAINER_POOL[hash % VENIRE_WIDGET_CONTAINER_POOL.length];
}

export function resolveExpressiveShape(
  token: string | null | undefined,
  options: { readonly seedKey?: string; readonly shuffleSeed?: number } = {},
): MaterialShape | null {
  if (!token) return null;
  if (token === VENIRE_RANDOM_SHAPE_TOKEN) {
    return pickRandomExpressiveShape(options);
  }
  return SHAPE_BY_TOKEN.get(token) ?? null;
}

/** Assigns non-repeating random shape tokens across sibling widgets. */
export function assignUniqueRandomShapeTokens(
  ids: readonly string[],
  shuffleSeed: number,
): Record<string, MaterialShape> {
  const pool = [...VENIRE_WIDGET_CONTAINER_POOL];
  let state = (Math.imul(shuffleSeed, 0x9e3779b9) + 0x243f6a88) & 0x7fffffff;
  for (let i = pool.length - 1; i > 0; i--) {
    state = (Math.imul(state, 1103515245) + 12345) & 0x7fffffff;
    const j = state % (i + 1);
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  const result: Record<string, MaterialShape> = {};
  for (let i = 0; i < ids.length; i++) {
    result[ids[i]] = pool[i % pool.length];
  }
  return result;
}

/** Canonical semantic entity-to-shape vocabulary (`venire.DESIGN` `tokens.entity_shapes`). */
export type VenireEntityShape =
  | "album"
  | "itemOrCreator"
  | "activeOrPlaying"
  | "collectionOrPool"
  | "honorScoreSelected"
  | "destructiveClear";

export const VENIRE_ENTITY_SHAPES: Readonly<Record<VenireEntityShape, MaterialShape>> = {
  album: "bun",
  itemOrCreator: "circle",
  activeOrPlaying: "triangle",
  collectionOrPool: "ghostish",
  honorScoreSelected: "cookie12Sided",
  destructiveClear: "cookie9Sided",
};

export type VenireShapeSurface = "avatar" | "hero" | "emptyState" | "badge" | "mediaAccent";

export type VenireShapeRandomTrigger = "ON_LAUNCH" | "PERIODIC" | "FIXED";

export function parseShapeRandomTrigger(raw: string | null | undefined): VenireShapeRandomTrigger {
  const normalized = (raw ?? "").trim().toUpperCase();
  if (normalized === "PERIODIC") return "PERIODIC";
  if (normalized === "FIXED") return "FIXED";
  return "ON_LAUNCH";
}

export type VenireShapePresetId =
  | "COOKIE_12_SIDED"
  | "COOKIE_9_SIDED"
  | "CLOVER_4_LEAF"
  | "SUNNY"
  | "FLOWER"
  | "SOFT_BURST";

export interface VenireShapePreset {
  readonly id: VenireShapePresetId;
  readonly zhLabel: string;
  readonly enLabel: string;
  readonly shape: MaterialShape;
}

export const VENIRE_SHAPE_PRESETS: readonly VenireShapePreset[] = [
  { id: "COOKIE_12_SIDED", zhLabel: "十二瓣饼干", enLabel: "12-Sided", shape: "cookie12Sided" },
  { id: "COOKIE_9_SIDED", zhLabel: "九瓣饼干", enLabel: "9-Sided", shape: "cookie9Sided" },
  { id: "CLOVER_4_LEAF", zhLabel: "四叶草", enLabel: "Clover", shape: "clover4Leaf" },
  { id: "SUNNY", zhLabel: "暖阳", enLabel: "Sunny", shape: "sunny" },
  { id: "FLOWER", zhLabel: "花簇", enLabel: "Flower", shape: "flower" },
  { id: "SOFT_BURST", zhLabel: "柔星", enLabel: "Soft Burst", shape: "softBurst" },
];

export function parseShapePreset(raw: string | null | undefined): VenireShapePresetId {
  const normalized = (raw ?? "").trim().toUpperCase();
  const match = VENIRE_SHAPE_PRESETS.find((p) => p.id === normalized);
  return match ? match.id : "COOKIE_12_SIDED";
}

export function getShapePresetIndex(id: VenireShapePresetId): number {
  const idx = VENIRE_SHAPE_PRESETS.findIndex((p) => p.id === id);
  return idx >= 0 ? idx : 0;
}

export interface VenireShapeConfig {
  readonly morphEnabled: boolean;
  readonly randomTrigger: VenireShapeRandomTrigger;
  readonly randomIntervalSeconds: number;
  readonly fixedHeroPreset: VenireShapePresetId;
  readonly applyAvatars: boolean;
  readonly applyHero: boolean;
  readonly applyEmptyStates: boolean;
  readonly applyBadges: boolean;
  readonly applyMediaAccents: boolean;
  readonly launchSeed: number;
  readonly periodicTick: number;
}

export const DEFAULT_VENIRE_SHAPE_CONFIG: VenireShapeConfig = {
  morphEnabled: true,
  randomTrigger: "ON_LAUNCH",
  randomIntervalSeconds: 30,
  fixedHeroPreset: "COOKIE_12_SIDED",
  applyAvatars: true,
  applyHero: true,
  applyEmptyStates: true,
  applyBadges: true,
  applyMediaAccents: true,
  launchSeed: 0,
  periodicTick: 0,
};

export function createVenireShapeConfigFromKeyValues(input: {
  readonly readBool: (key: string, fallback: boolean) => boolean;
  readonly readString: (key: string, fallback: string) => string;
  readonly readInt: (key: string, fallback: number) => number;
  readonly launchSeed?: number;
  readonly periodicTick?: number;
}): VenireShapeConfig {
  const interval = Math.min(
    300,
    Math.max(5, Math.round(input.readInt("appearance.shapeRandomIntervalSeconds", 30))),
  );
  return {
    morphEnabled: input.readBool("appearance.shapeMorphEnabled", true),
    randomTrigger: parseShapeRandomTrigger(
      input.readString("appearance.shapeRandomTrigger", "ON_LAUNCH"),
    ),
    randomIntervalSeconds: interval,
    fixedHeroPreset: parseShapePreset(
      input.readString("appearance.shapeFixedHeroPreset", "COOKIE_12_SIDED"),
    ),
    applyAvatars: input.readBool("appearance.shapeApplyAvatars", true),
    applyHero: input.readBool("appearance.shapeApplyHero", true),
    applyEmptyStates: input.readBool("appearance.shapeApplyEmptyStates", true),
    applyBadges: input.readBool("appearance.shapeApplyBadges", true),
    applyMediaAccents: input.readBool("appearance.shapeApplyMediaAccents", true),
    launchSeed: input.launchSeed ?? 0,
    periodicTick: input.periodicTick ?? 0,
  };
}

export function isShapeSurfaceEnabled(
  config: VenireShapeConfig,
  surface: VenireShapeSurface,
): boolean {
  if (!config.morphEnabled) return false;
  switch (surface) {
    case "avatar":
      return config.applyAvatars;
    case "hero":
      return config.applyHero;
    case "emptyState":
      return config.applyEmptyStates;
    case "badge":
      return config.applyBadges;
    case "mediaAccent":
      return config.applyMediaAccents;
  }
}

export function resolveSurfaceShapeKind(
  config: VenireShapeConfig,
  surface: VenireShapeSurface,
  options: { readonly salt?: number; readonly overrideKind?: MaterialShape | null } = {},
): MaterialShape | null {
  if (!isShapeSurfaceEnabled(config, surface)) return null;
  if (options.overrideKind) return options.overrideKind;
  const baseIndex = getShapePresetIndex(config.fixedHeroPreset);
  const salt = options.salt ?? 0;
  let index = baseIndex + salt;
  if (config.randomTrigger === "ON_LAUNCH") {
    index += config.launchSeed;
  } else if (config.randomTrigger === "PERIODIC") {
    index += config.launchSeed + config.periodicTick;
  }
  const len = VENIRE_SHAPE_PRESETS.length;
  return VENIRE_SHAPE_PRESETS[Math.abs(index) % len].shape;
}

export const VenireShapeContext = context<Accessor<VenireShapeConfig>>(
  () => DEFAULT_VENIRE_SHAPE_CONFIG,
);

export interface VenireShapeScopeProps {
  readonly config?: VenireShapeConfig;
  readonly children?: JSX.Element;
}

/**
 * Broadcasts global `VenireShapeConfig` and hosts the `PERIODIC` shape-rotation timer
 * (automatically paused when motion tier is `off` or morphing is disabled).
 */
export function VenireShapeScope(props: VenireShapeScopeProps) {
  const motion = useVenireMotion();
  const tick = signal(0);

  effect(() => {
    const cfg = props.config ?? DEFAULT_VENIRE_SHAPE_CONFIG;
    if (!cfg.morphEnabled || cfg.randomTrigger !== "PERIODIC" || motion().isOff) {
      return;
    }
    const ms = Math.min(300, Math.max(5, cfg.randomIntervalSeconds)) * 1000;
    const handle = setInterval(() => {
      tick.update((n) => n + 1);
    }, ms);
    return () => clearInterval(handle);
  });

  const effective = computed<VenireShapeConfig>(() => {
    const base = props.config ?? DEFAULT_VENIRE_SHAPE_CONFIG;
    const extra = tick();
    if (extra === 0 || base.randomTrigger !== "PERIODIC") return base;
    return { ...base, periodicTick: base.periodicTick + extra };
  });

  return (
    <VenireShapeContext.Provider value={effective}>
      {props.children}
    </VenireShapeContext.Provider>
  );
}

/** Read the active global shape config accessor. Call once in a component body. */
export function useVenireShapeConfig(): Accessor<VenireShapeConfig> {
  return VenireShapeContext();
}
