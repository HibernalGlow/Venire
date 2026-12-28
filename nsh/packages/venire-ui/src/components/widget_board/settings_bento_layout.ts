/**
 * Settings Bento weighted packing engine + canonical Ptilo board default catalogs.
 *
 * Flutter sources of truth:
 * - `flutter/packages/venire_settings_kit/lib/src/venire_settings_bento_layout.dart`
 * - `vendor/ptilo/flutter/lib/features/settings/ptilo_widget_board_defaults.dart`
 */

import type { MaterialShape } from "nsh-m3";
import {
  assignUniqueRandomShapeTokens,
  pickRandomExpressiveShape,
  resolveExpressiveShape,
  type VenireSuperellipseCorners,
} from "../expressive";
import {
  resolveCrossAxisCellCount,
  type WorkspaceGridBand,
} from "./grid_layout";
import {
  WIDGET_SPANS,
  type VenireWidgetPlacement,
  type WidgetSpan,
} from "./widget_contract";

export type VenireLivePreviewLayoutTier = "narrow" | "singleCallout" | "dualCallout";

export type VenireLivePreviewPlacement = "side" | "callout" | "below";

export interface VenireSettingPreviewItem {
  readonly id: string;
  readonly entryId?: string;
  readonly label: string;
  readonly description?: string;
  readonly importance?: number;
  readonly bentoWeight?: number;
  readonly placement?: VenireLivePreviewPlacement;
  readonly hasEditor?: boolean;
  /** True when the setting item exposes a master visibility/toggle switch. */
  readonly hasToggle?: boolean;
}

export interface VenireBentoTileMetrics {
  readonly weight: number;
  readonly emblemShape: MaterialShape;
  readonly borderRadius: VenireSuperellipseCorners;
  readonly highlightRadius: VenireSuperellipseCorners;
  readonly isCompactPill: boolean;
}

export interface VenireBentoPackedCell {
  readonly item: VenireSettingPreviewItem;
  readonly metrics: VenireBentoTileMetrics;
  readonly flex: number;
}

export interface VenireStageBentoPartition {
  readonly leftWing: readonly VenireSettingPreviewItem[];
  readonly rightWing: readonly VenireSettingPreviewItem[];
  readonly bottomItems: readonly VenireSettingPreviewItem[];
}

export const VENIRE_PREVIEW_STAGE_WIDGET_ID = "__venire_preview_stage__";
export const VENIRE_PREVIEW_SPACER_WIDGET_ID = "__venire_preview_spacer__";

function uniformCorners(r: number): VenireSuperellipseCorners {
  return { topLeft: r, topRight: r, bottomRight: r, bottomLeft: r };
}

function stableHash(key: string, seed: number): number {
  let h = (0x811c9dc5 ^ Math.imul(seed, 0x01000193)) >>> 0;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = (Math.imul(h, 0x01000193) & 0x7fffffff) >>> 0;
  }
  return Math.abs(h);
}

/** Automatically estimates Bento area weight from item complexity & label length. */
export function venireEstimateBentoWeight(item: VenireSettingPreviewItem): number {
  if (item.bentoWeight !== undefined) {
    return Math.min(3.6, Math.max(0.75, item.bentoWeight));
  }
  const labelLen = Array.from(item.label).length;
  const hasDesc = Boolean(item.description && item.description.trim().length > 0);

  if (!item.hasToggle) {
    const raw = 2.25 + (hasDesc ? 0.35 : 0) + (labelLen > 12 ? 0.2 : 0);
    return Math.min(3.0, Math.max(2.0, raw));
  }
  if (hasDesc) return 1.95;
  if (item.placement === "callout" && !item.hasEditor) {
    const lenBonus = Math.min(12, Math.max(0, labelLen - 6)) * 0.02;
    return Math.min(1.12, Math.max(0.85, 0.85 + lenBonus));
  }
  return Math.min(1.95, Math.max(1.5, 1.58 + (labelLen > 10 ? 0.15 : 0)));
}

/** Solves expressive weights, unique M3E polygon emblems, and organic corner radii. */
export function venireBuildBentoMetrics(
  items: readonly VenireSettingPreviewItem[],
  shuffleSeed = 0,
): Record<string, VenireBentoTileMetrics> {
  const uniqueTokens = assignUniqueRandomShapeTokens(
    items.map((item) => item.id),
    shuffleSeed,
  );
  const result: Record<string, VenireBentoTileMetrics> = {};

  for (const item of items) {
    const weight = venireEstimateBentoWeight(item);
    const isCompactPill = weight <= 1.32 && Boolean(item.hasToggle);
    const token = uniqueTokens[item.id];
    const emblemShape =
      resolveExpressiveShape(token, { seedKey: item.id, shuffleSeed }) ??
      pickRandomExpressiveShape({ seedKey: item.id, shuffleSeed });
    const variant = stableHash(item.id, shuffleSeed) % 4;

    let borderRadius: VenireSuperellipseCorners;
    let highlightRadius: VenireSuperellipseCorners;
    if (isCompactPill) {
      if (variant === 0) {
        borderRadius = uniformCorners(999);
        highlightRadius = uniformCorners(24);
      } else if (variant === 1) {
        borderRadius = { topLeft: 28, topRight: 12, bottomLeft: 12, bottomRight: 28 };
        highlightRadius = uniformCorners(24);
      } else if (variant === 2) {
        borderRadius = { topLeft: 14, topRight: 28, bottomLeft: 28, bottomRight: 14 };
        highlightRadius = uniformCorners(24);
      } else {
        borderRadius = { topLeft: 26, topRight: 26, bottomLeft: 12, bottomRight: 26 };
        highlightRadius = uniformCorners(28);
      }
    } else if (weight < 2.1) {
      if (variant === 0) {
        borderRadius = { topLeft: 26, topRight: 14, bottomLeft: 14, bottomRight: 26 };
      } else if (variant === 1) {
        borderRadius = { topLeft: 14, topRight: 26, bottomLeft: 26, bottomRight: 14 };
      } else if (variant === 2) {
        borderRadius = { topLeft: 26, topRight: 26, bottomLeft: 14, bottomRight: 14 };
      } else {
        borderRadius = uniformCorners(22);
      }
      highlightRadius = uniformCorners(28);
    } else {
      borderRadius =
        variant % 2 === 0
          ? uniformCorners(26)
          : { topLeft: 28, topRight: 18, bottomLeft: 18, bottomRight: 28 };
      highlightRadius = uniformCorners(30);
    }

    result[item.id] = { weight, emblemShape, borderRadius, highlightRadius, isCompactPill };
  }

  return result;
}

/** Sorts setting items by importance descending, favoring anchored items on ties. */
export function venireSortLivePreviewItems(
  items: readonly VenireSettingPreviewItem[],
  knownTargets: ReadonlySet<string>,
): VenireSettingPreviewItem[] {
  return items
    .map((item, idx) => ({ item, idx }))
    .sort((a, b) => {
      const impCmp = (b.item.importance ?? 0) - (a.item.importance ?? 0);
      if (impCmp !== 0) return impCmp;
      const aAnchored = knownTargets.has(a.item.id) ? 1 : 0;
      const bAnchored = knownTargets.has(b.item.id) ? 1 : 0;
      if (aAnchored !== bAnchored) return bAnchored - aAnchored;
      return a.idx - b.idx;
    })
    .map((entry) => entry.item);
}

/** Partitions live-preview setting items into left wing, right wing, and bottom Bento grid. */
export function venirePartitionStageAroundBento(options: {
  readonly items: readonly VenireSettingPreviewItem[];
  readonly metricsById: Readonly<Record<string, VenireBentoTileMetrics>>;
  readonly leftSideHint: Readonly<Record<string, boolean>>;
  readonly knownTargets: ReadonlySet<string>;
  readonly tier: VenireLivePreviewLayoutTier;
}): VenireStageBentoPartition {
  const { items, metricsById, leftSideHint, knownTargets, tier } = options;
  if (items.length === 0) return { leftWing: [], rightWing: [], bottomItems: [] };
  const prioritized = venireSortLivePreviewItems(items, knownTargets);
  if (tier === "narrow") {
    return { leftWing: [], rightWing: [], bottomItems: prioritized };
  }

  const leftWing: VenireSettingPreviewItem[] = [];
  const rightWing: VenireSettingPreviewItem[] = [];
  const bottomItems: VenireSettingPreviewItem[] = [];
  const maxWingWeight = tier === "dualCallout" ? 3.7 : 3.4;
  let leftWeight = 0;
  let rightWeight = 0;

  const placeInWingOrBottom = (item: VenireSettingPreviewItem, preferLeft: boolean) => {
    const w = metricsById[item.id]?.weight ?? 1.5;
    if (tier === "singleCallout") {
      if (rightWeight + w <= maxWingWeight || rightWing.length === 0) {
        rightWing.push(item);
        rightWeight += w;
      } else {
        bottomItems.push(item);
      }
      return;
    }
    const canLeft = leftWeight + w <= maxWingWeight || leftWing.length === 0;
    const canRight = rightWeight + w <= maxWingWeight || rightWing.length === 0;
    if (preferLeft && canLeft) {
      leftWing.push(item);
      leftWeight += w;
    } else if (!preferLeft && canRight) {
      rightWing.push(item);
      rightWeight += w;
    } else if (canLeft && leftWeight <= rightWeight) {
      leftWing.push(item);
      leftWeight += w;
    } else if (canRight) {
      rightWing.push(item);
      rightWeight += w;
    } else {
      bottomItems.push(item);
    }
  };

  for (let idx = 0; idx < prioritized.length; idx++) {
    const item = prioritized[idx];
    if (knownTargets.has(item.id)) {
      placeInWingOrBottom(item, leftSideHint[item.id] ?? idx % 2 === 0);
    } else {
      const w = metricsById[item.id]?.weight ?? 1.0;
      const leftNeedsBalance = tier === "dualCallout" && leftWing.length === 0 && rightWing.length > 0;
      const rightNeedsBalance = rightWing.length === 0 && leftWing.length > 0;
      if (leftNeedsBalance && leftWeight + w <= maxWingWeight) {
        leftWing.push(item);
        leftWeight += w;
      } else if (rightNeedsBalance && rightWeight + w <= maxWingWeight) {
        rightWing.push(item);
        rightWeight += w;
      } else {
        bottomItems.push(item);
      }
    }
  }
  return { leftWing, rightWing, bottomItems };
}

const FALLBACK_TILE_METRICS: VenireBentoTileMetrics = {
  weight: 1.5,
  emblemShape: "square",
  borderRadius: uniformCorners(20),
  highlightRadius: uniformCorners(26),
  isCompactPill: false,
};

/** Justified weighted Bento row packer with anti-orphan last-row balancing. */
export function venirePackBentoRows(
  items: readonly VenireSettingPreviewItem[],
  metricsById: Readonly<Record<string, VenireBentoTileMetrics>>,
  targetRowWeight: number,
): VenireBentoPackedCell[][] {
  if (items.length === 0) return [];
  const rawRows: VenireSettingPreviewItem[][] = [];
  let currentRow: VenireSettingPreviewItem[] = [];
  let currentWeight = 0;

  for (const item of items) {
    const w = metricsById[item.id]?.weight ?? 1.5;
    if (currentRow.length > 0 && currentWeight + w > targetRowWeight * 1.18) {
      rawRows.push(currentRow);
      currentRow = [item];
      currentWeight = w;
    } else {
      currentRow.push(item);
      currentWeight += w;
    }
  }
  if (currentRow.length > 0) rawRows.push(currentRow);

  if (rawRows.length >= 2) {
    const last = rawRows[rawRows.length - 1];
    const prev = rawRows[rawRows.length - 2];
    if (last.length === 1 && prev.length >= 3) {
      const lastW = metricsById[last[0].id]?.weight ?? 1.5;
      if (lastW < targetRowWeight * 0.65) {
        const borrowed = prev.pop();
        if (borrowed) last.unshift(borrowed);
      }
    }
  }

  return rawRows.map((row) =>
    row.map((item) => {
      const metrics = metricsById[item.id] ?? FALLBACK_TILE_METRICS;
      const flex = Math.min(400, Math.max(80, Math.round(metrics.weight * 100)));
      return { item, metrics, flex };
    }),
  );
}

export function venireResolvePreviewWidgetCells(options: {
  readonly metrics: VenireBentoTileMetrics;
  readonly band: WorkspaceGridBand;
  readonly availableWidth: number;
  readonly spacing?: number;
}): number {
  const { metrics, band, availableWidth, spacing = 10 } = options;
  let widthSpan = 2;
  let minimumWidth = 310;
  if (metrics.isCompactPill) {
    widthSpan = 1;
    minimumWidth = 152;
  } else if (metrics.weight < 2.05) {
    widthSpan = 1;
    minimumWidth = 236;
  }
  return resolveCrossAxisCellCount({ widthSpan, band, availableWidth, minimumWidth, spacing });
}

export function venireResolveStageGridCells(options: {
  readonly band: WorkspaceGridBand;
  readonly availableWidth: number;
  readonly minStageWidth: number;
  readonly spacing?: number;
  readonly forceFullWidth?: boolean;
}): number {
  const { band, availableWidth, minStageWidth, spacing = 10, forceFullWidth = false } = options;
  if (forceFullWidth || band === "compact") {
    return band === "compact" ? 4 : band === "medium" ? 8 : 12;
  }
  const targetMin = Math.min(380, Math.max(240, minStageWidth * 0.78));
  return resolveCrossAxisCellCount({
    widthSpan: 1,
    band,
    availableWidth,
    minimumWidth: targetMin,
    spacing,
  });
}

/** 48dp vertical quantum defaults matching Flutter `venireDefaultPreviewPlacement`. */
export function venireDefaultPreviewPlacement(
  item: VenireSettingPreviewItem,
  metrics: VenireBentoTileMetrics,
): VenireWidgetPlacement {
  let span: WidgetSpan;
  if (metrics.isCompactPill || metrics.weight <= 1.25) {
    span = { cols: 1, rows: 2 };
  } else if (metrics.weight < 2.05) {
    span = { cols: 2, rows: 2 };
  } else if (metrics.weight < 2.25) {
    span = { cols: 2, rows: 3 };
  } else {
    span = { cols: 2, rows: 4 };
  }
  return {
    id: item.id,
    span,
    visible: true,
    surfaceStyle: "card",
    chromeMode: "ambient",
    presentation: "widget",
  };
}

/** Reconciles persisted settings preview placements with current items & stage slots. */
export function venireSyncPreviewBoardPlacements(options: {
  readonly orderedItems: readonly VenireSettingPreviewItem[];
  readonly metricsById: Readonly<Record<string, VenireBentoTileMetrics>>;
  readonly includeStage: boolean;
  readonly stageCols?: number;
  readonly stageRows?: number;
  readonly stageSpacerCells?: number;
  readonly existing?: readonly VenireWidgetPlacement[];
}): VenireWidgetPlacement[] {
  const {
    orderedItems,
    metricsById,
    includeStage,
    stageCols = 2,
    stageRows = 6,
    stageSpacerCells = 0,
    existing,
  } = options;
  const validIds = new Set<string>(orderedItems.map((item) => item.id));
  if (includeStage) validIds.add(VENIRE_PREVIEW_STAGE_WIDGET_ID);
  if (includeStage && stageSpacerCells > 0) validIds.add(VENIRE_PREVIEW_SPACER_WIDGET_ID);

  const defaults = new Map<string, VenireWidgetPlacement>();
  if (includeStage) {
    defaults.set(VENIRE_PREVIEW_STAGE_WIDGET_ID, {
      id: VENIRE_PREVIEW_STAGE_WIDGET_ID,
      span: { cols: stageCols, rows: stageRows },
      visible: true,
      surfaceStyle: "transparent",
      chromeMode: "ambient",
      presentation: "widget",
    });
    if (stageSpacerCells > 0) {
      defaults.set(VENIRE_PREVIEW_SPACER_WIDGET_ID, {
        id: VENIRE_PREVIEW_SPACER_WIDGET_ID,
        span: { cols: Math.min(4, Math.max(1, stageSpacerCells)), rows: 1 },
        visible: true,
        surfaceStyle: "transparent",
        chromeMode: "ambient",
        presentation: "widget",
      });
    }
  }
  for (const item of orderedItems) {
    defaults.set(
      item.id,
      venireDefaultPreviewPlacement(item, metricsById[item.id] ?? FALLBACK_TILE_METRICS),
    );
  }

  if (!existing || existing.length === 0) {
    const fresh: VenireWidgetPlacement[] = [];
    if (includeStage) fresh.push(defaults.get(VENIRE_PREVIEW_STAGE_WIDGET_ID)!);
    if (includeStage && stageSpacerCells > 0) {
      fresh.push(defaults.get(VENIRE_PREVIEW_SPACER_WIDGET_ID)!);
    }
    for (const item of orderedItems) fresh.push(defaults.get(item.id)!);
    return fresh;
  }

  const next: VenireWidgetPlacement[] = [];
  const seen = new Set<string>();
  for (const p of existing) {
    if (validIds.has(p.id) && !seen.has(p.id)) {
      seen.add(p.id);
      next.push(p);
    }
  }
  if (includeStage && !seen.has(VENIRE_PREVIEW_STAGE_WIDGET_ID)) {
    seen.add(VENIRE_PREVIEW_STAGE_WIDGET_ID);
    next.unshift(defaults.get(VENIRE_PREVIEW_STAGE_WIDGET_ID)!);
  }
  if (includeStage && stageSpacerCells > 0 && !seen.has(VENIRE_PREVIEW_SPACER_WIDGET_ID)) {
    seen.add(VENIRE_PREVIEW_SPACER_WIDGET_ID);
    const stageIdx = next.findIndex((p) => p.id === VENIRE_PREVIEW_STAGE_WIDGET_ID);
    next.splice(stageIdx + 1, 0, defaults.get(VENIRE_PREVIEW_SPACER_WIDGET_ID)!);
  }
  for (const item of orderedItems) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      next.push(defaults.get(item.id)!);
    }
  }
  return next;
}

// ---------------------------------------------------------------------------
// Canonical Ptilo default catalogs (`ptilo_widget_board_defaults.dart`)
// ---------------------------------------------------------------------------

export const PTILO_ME_WIDGET_IDS = {
  library: "me_library",
  downloads: "me_downloads",
  cardStyle: "me_card_style",
  appearance: "me_appearance",
  dockNav: "me_dock_nav",
  systemQuick: "me_system_quick",
  quickReview: "me_quick_review",
  statistics: "me_statistics",
  followingArtists: "me_following_artists",
} as const;

export const PTILO_DISCOVER_WIDGET_IDS = {
  hotTags: "hot_tags",
  hottest: "hottest",
  monthly: "monthly",
  latest: "latest",
  pixivision: "pixivision",
  shaftRanks: "shaft_ranks",
} as const;

export const PTILO_FOLLOWING_WIDGET_IDS = {
  recommendedArtists: "following_recommended_artists",
} as const;

export const PTILO_STATS_WIDGET_IDS = {
  views: "stats_views",
  bookmarks: "stats_bookmarks",
  authors: "stats_authors",
  downloads: "stats_downloads",
  trend: "stats_trend",
  heatmap: "stats_heatmap",
  tags: "stats_tags",
  conversion: "stats_conversion",
  streak: "stats_streak",
  persona: "stats_persona",
  luckyPick: "stats_lucky_pick",
  sourceMix: "stats_source_mix",
} as const;

export const PTILO_SEARCH_WIDGET_IDS = {
  searchBar: "search_bar",
  presetBar: "search_preset_bar",
  historyPinned: "search_history_pinned",
  favoriteTags: "search_favorite_tags",
  trendingTags: "search_trending_tags",
} as const;

function def(
  id: string,
  span: WidgetSpan,
  surfaceStyle: VenireWidgetPlacement["surfaceStyle"],
  chromeMode: VenireWidgetPlacement["chromeMode"],
  shapeToken?: string,
): VenireWidgetPlacement {
  return {
    id,
    span,
    visible: true,
    surfaceStyle,
    chromeMode,
    presentation: "widget",
    ...(shapeToken ? { shapeToken } : {}),
  };
}

export const DEFAULT_DISCOVER_WIDGET_PLACEMENTS: readonly VenireWidgetPlacement[] = [
  def(PTILO_DISCOVER_WIDGET_IDS.hottest, WIDGET_SPANS.medium2x2, "borderless", "ambient", "sunny"),
  def(PTILO_DISCOVER_WIDGET_IDS.hotTags, WIDGET_SPANS.wide2x1, "tinted", "ambient", "gem"),
  def(PTILO_DISCOVER_WIDGET_IDS.latest, WIDGET_SPANS.wide2x1, "tinted", "ambient", "softBurst"),
  def(PTILO_DISCOVER_WIDGET_IDS.monthly, WIDGET_SPANS.medium2x2, "tinted", "ambient", "flower"),
  def(PTILO_DISCOVER_WIDGET_IDS.pixivision, WIDGET_SPANS.medium2x2, "borderless", "ambient", "arch"),
  def(PTILO_DISCOVER_WIDGET_IDS.shaftRanks, WIDGET_SPANS.full4x1, "tinted", "ambient", "clover8Leaf"),
];

export const DEFAULT_ME_WIDGET_PLACEMENTS: readonly VenireWidgetPlacement[] = [
  def(PTILO_ME_WIDGET_IDS.library, WIDGET_SPANS.medium2x2, "borderless", "ambient", "heart"),
  def(PTILO_ME_WIDGET_IDS.downloads, WIDGET_SPANS.wide2x1, "tinted", "ambient", "pill"),
  def(PTILO_ME_WIDGET_IDS.statistics, WIDGET_SPANS.compact1x1, "expressiveShape", "ambient", "cookie9Sided"),
  def(PTILO_ME_WIDGET_IDS.followingArtists, WIDGET_SPANS.compact1x1, "expressiveShape", "ambient", "clover4Leaf"),
  def(PTILO_ME_WIDGET_IDS.appearance, WIDGET_SPANS.medium2x2, "tinted", "ambient", "puffy"),
  def(PTILO_ME_WIDGET_IDS.cardStyle, WIDGET_SPANS.wide2x1, "tinted", "ambient", "slanted"),
  def(PTILO_ME_WIDGET_IDS.dockNav, WIDGET_SPANS.wide2x1, "card", "ambient", "clamShell"),
  def(PTILO_ME_WIDGET_IDS.systemQuick, WIDGET_SPANS.wide2x1, "borderless", "ambient", "pentagon"),
  def(PTILO_ME_WIDGET_IDS.quickReview, WIDGET_SPANS.wide2x1, "tinted", "ambient", "fan"),
];

export const DEFAULT_STATS_WIDGET_PLACEMENTS: readonly VenireWidgetPlacement[] = [
  def(PTILO_STATS_WIDGET_IDS.views, WIDGET_SPANS.compact1x1, "expressiveShape", "ambient", "cookie7Sided"),
  def(PTILO_STATS_WIDGET_IDS.bookmarks, WIDGET_SPANS.compact1x1, "expressiveShape", "ambient", "cookie12Sided"),
  def(PTILO_STATS_WIDGET_IDS.authors, WIDGET_SPANS.compact1x1, "expressiveShape", "ambient", "clover8Leaf"),
  def(PTILO_STATS_WIDGET_IDS.downloads, WIDGET_SPANS.compact1x1, "expressiveShape", "ambient", "verySunny"),
  def(PTILO_STATS_WIDGET_IDS.trend, WIDGET_SPANS.medium2x2, "tinted", "minimal", "burst"),
  def(PTILO_STATS_WIDGET_IDS.heatmap, WIDGET_SPANS.medium2x2, "borderless", "minimal", "cookie6Sided"),
  def(PTILO_STATS_WIDGET_IDS.streak, WIDGET_SPANS.wide2x1, "tinted", "ambient", "boom"),
  def(PTILO_STATS_WIDGET_IDS.persona, WIDGET_SPANS.wide2x1, "tinted", "ambient", "softBoom"),
  def(PTILO_STATS_WIDGET_IDS.tags, WIDGET_SPANS.medium2x2, "borderless", "minimal", "puffyDiamond"),
  def(PTILO_STATS_WIDGET_IDS.conversion, WIDGET_SPANS.medium2x2, "tinted", "minimal", "oval"),
  def(PTILO_STATS_WIDGET_IDS.luckyPick, WIDGET_SPANS.wide2x1, "tinted", "ambient", "bun"),
  def(PTILO_STATS_WIDGET_IDS.sourceMix, WIDGET_SPANS.wide2x1, "borderless", "minimal", "cookie4Sided"),
];

export const DEFAULT_FOLLOWING_WIDGET_PLACEMENTS: readonly VenireWidgetPlacement[] = [
  def(PTILO_FOLLOWING_WIDGET_IDS.recommendedArtists, WIDGET_SPANS.full4x1, "borderless", "minimal", "clover4Leaf"),
];

export const DEFAULT_SEARCH_WIDGET_PLACEMENTS: readonly VenireWidgetPlacement[] = [
  def(PTILO_SEARCH_WIDGET_IDS.searchBar, WIDGET_SPANS.expanded4x2, "tinted", "ambient"),
  def(PTILO_SEARCH_WIDGET_IDS.presetBar, WIDGET_SPANS.wide2x1, "transparent", "ambient"),
  def(PTILO_SEARCH_WIDGET_IDS.historyPinned, WIDGET_SPANS.wide2x1, "tinted", "minimal"),
  def(PTILO_SEARCH_WIDGET_IDS.favoriteTags, WIDGET_SPANS.full4x1, "borderless", "minimal"),
  def(PTILO_SEARCH_WIDGET_IDS.trendingTags, WIDGET_SPANS.expanded4x2, "borderless", "minimal"),
];
