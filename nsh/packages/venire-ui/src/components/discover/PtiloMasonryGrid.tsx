/**
 * Reusable multi-column masonry layout — 1:1 port of
 * `vendor/ptilo/flutter/lib/features/discover/ptilo_masonry_grid.dart`,
 * `ptilo_social_feed_layout.dart` (`resolvePtiloWaterfallColumns` /
 * `resolvePtiloGridSpacing`), and
 * `flutter/packages/venire_design_system/lib/src/ui/venire_masonry_grid.dart`
 * (`computeVenireMasonryAspectRatio` / `computeVenireAdaptiveColumnCount`).
 *
 * Independent adapter: does not modify shared barrels, generated stubs, or
 * generators. Uses shortest-column greedy bucketing equivalent to
 * `SliverMasonryGrid` / `MasonryGridView.count`.
 */

import { computed, List, View, type JSX, type ViewRef } from "nsh";
import {
  buildWeightedMasonryBands,
  computeWeightedWallScore,
  resolveArtworkWeightedWallScore,
  resolveWeightedMasonrySpans,
  WEIGHTED_WALL_DEFAULT_EMPHASIS,
  WEIGHTED_WALL_DEFAULT_WEIGHTS,
  WEIGHTED_WALL_MAX_FEATURED_RATIO,
  WEIGHTED_WALL_SPAN_THRESHOLD,
  type WeightedArtworkLike,
  type WeightedMasonryBand,
  type WeightedWallSignals,
} from "./ptilo_weighted_masonry";

export {
  buildWeightedMasonryBands,
  computeWeightedWallScore,
  resolveArtworkWeightedWallScore,
  resolveWeightedMasonrySpans,
  WEIGHTED_WALL_DEFAULT_EMPHASIS,
  WEIGHTED_WALL_DEFAULT_WEIGHTS,
  WEIGHTED_WALL_MAX_FEATURED_RATIO,
  WEIGHTED_WALL_SPAN_THRESHOLD,
  type WeightedArtworkLike,
  type WeightedMasonryBand,
  type WeightedWallSignals,
};

export type PtiloCardAspectMode = "masonry" | "square" | "portrait" | "landscape";
export type PtiloCardInfoStyle = "overlay" | "below" | "classic" | "pure" | "minimal";
export type PtiloFeedLayoutMode = "masonry" | "grid" | "stream";

export const PTILO_WATERFALL_MIN_WIDTH_MIN = 140;
export const PTILO_WATERFALL_MIN_WIDTH_MAX = 320;
export const PTILO_WATERFALL_MIN_WIDTH_DEFAULT = 210;
export const PTILO_WATERFALL_SPACING_MIN = 4;
export const PTILO_WATERFALL_SPACING_MAX = 24;
export const PTILO_WATERFALL_SPACING_DEFAULT = 12;
/** Matches Flutter `VenireMasonryGrid` / `VenireSliverMasonryGrid` `.clamp(1, 7)` render cap. */
export const PTILO_MASONRY_MAX_COLUMNS = 7;

const K_MASONRY_MIN_ASPECT_RATIO = 0.60;
const K_MASONRY_MAX_ASPECT_RATIO = 1.25;
const K_MASONRY_LANDSCAPE_DAMPING = 0.32;
const K_MASONRY_FALLBACK_ASPECT_RATIO = 0.85;
/** Matches Flutter `ptilo_feed_cards.dart` `ConstrainedBox(minHeight: 144)` for unbounded masonry slots. */
export const PTILO_MASONRY_MIN_CARD_HEIGHT = 144;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** `PtiloCardAspectMode` / `PtiloFeedLayoutMode` selectable & normalization rules. */
export function nextPtiloFeedLayoutMode(mode: PtiloFeedLayoutMode): PtiloFeedLayoutMode {
  return mode === "masonry" ? "stream" : "masonry";
}

export function normalizePtiloFeedLayoutMode(mode: PtiloFeedLayoutMode): PtiloFeedLayoutMode {
  return mode === "grid" ? "masonry" : mode;
}

/** `computeVenireMasonryAspectRatio` / `computePtiloAspectRatio`. */
export function computePtiloAspectRatio(options: {
  readonly width: number;
  readonly height: number;
  readonly mode: PtiloCardAspectMode;
}): number {
  const { width, height, mode } = options;
  if (mode === "square") return 1.0;
  if (mode === "portrait") return 0.75;
  if (mode === "landscape") return 1.33;
  if (width <= 0 || height <= 0) return K_MASONRY_FALLBACK_ASPECT_RATIO;
  const raw = width / height;
  if (raw <= 1.0) return clamp(raw, K_MASONRY_MIN_ASPECT_RATIO, 1.0);
  return clamp(
    1.0 + (raw - 1.0) * K_MASONRY_LANDSCAPE_DAMPING,
    1.0,
    K_MASONRY_MAX_ASPECT_RATIO,
  );
}

/** Unknown intrinsic size in masonry mode returns null (decode-then-fill). */
export function computePtiloAspectRatioOrNull(options: {
  readonly width: number;
  readonly height: number;
  readonly mode: PtiloCardAspectMode;
}): number | null {
  const { width, height, mode } = options;
  if (mode === "masonry" && (width <= 0 || height <= 0)) return null;
  return computePtiloAspectRatio({ width, height, mode });
}

/** `computeVenireAdaptiveColumnCount` — single source of truth aligned with Flutter. */
export function computeAdaptiveColumnCount(options: {
  readonly viewportWidth: number;
  readonly layoutMode: PtiloFeedLayoutMode;
  readonly densityOffset?: number;
}): number {
  const { viewportWidth, layoutMode, densityOffset = 0 } = options;
  if (layoutMode === "stream") return 1;
  const base =
    viewportWidth < 520 ? 2 :
    viewportWidth < 840 ? 3 :
    viewportWidth < 1180 ? 4 :
    viewportWidth < 1520 ? 5 : 6;
  return clamp(base + densityOffset, 1, 7);
}

/** `resolvePtiloGridSpacing` clamped to `cards.cardGridSpacingDp` bounds. */
export function resolvePtiloGridSpacing(spacing: number): number {
  return clamp(spacing, PTILO_WATERFALL_SPACING_MIN, PTILO_WATERFALL_SPACING_MAX);
}

/**
 * `resolvePtiloWaterfallColumns` — unified with Flutter `computeVenireAdaptiveColumnCount`
 * (`<520:2, <840:3, <1180:4, <1520:5, >=1520:6`, clamped to `[1, 7]`).
 * When `cardMinWidthDp` is explicitly passed, preserves min-width bucketing capped at `8`.
 */
export function resolvePtiloWaterfallColumns(options: {
  readonly width: number;
  readonly layoutMode: PtiloFeedLayoutMode;
  readonly densityOffset?: number;
  readonly cardMinWidthDp?: number;
  readonly spacing?: number;
}): number {
  const {
    width,
    layoutMode,
    densityOffset = 0,
    cardMinWidthDp,
    spacing = PTILO_WATERFALL_SPACING_DEFAULT,
  } = options;
  if (layoutMode === "stream") return 1;
  if (cardMinWidthDp === undefined) {
    return computeAdaptiveColumnCount({
      viewportWidth: width,
      layoutMode,
      densityOffset,
    });
  }
  const minWidth = clamp(
    cardMinWidthDp,
    PTILO_WATERFALL_MIN_WIDTH_MIN,
    PTILO_WATERFALL_MIN_WIDTH_MAX,
  );
  const gap = resolvePtiloGridSpacing(spacing);
  const raw = Math.floor((width + gap) / (minWidth + gap)) + densityOffset;
  const minCols = width >= 300 ? 2 : 1;
  // Matches Flutter `ptilo_social_feed_layout.dart:88` (`raw.clamp(minCols, 8)`).
  return clamp(raw, minCols, 8);
}

export interface PtiloMasonryCellGeometry {
  readonly index: number;
  readonly column: number;
  /** Number of masonry columns spanned by this cell (`1` normal, `2` weighted wall hero). */
  readonly span?: 1 | 2;
  readonly width: number;
  /** Estimated layout height used for shortest-column bucketing. */
  readonly height: number;
  readonly aspectRatio: number;
}

export interface PtiloMasonryColumn<T> {
  readonly column: number;
  readonly cells: readonly { readonly item: T; readonly geometry: PtiloMasonryCellGeometry }[];
  readonly height: number;
}

export interface PtiloMasonryItemSize {
  readonly width: number;
  readonly height: number;
}

/**
 * Shortest-column greedy bucketing, matching `SliverMasonryGrid` layout order.
 * Unknown dimensions use the Flutter masonry fallback (`0.85`) for bucketing.
 * When `boundedHeight` is false (default for unbounded masonry), enforces
 * `PTILO_MASONRY_MIN_CARD_HEIGHT` (`144`) matching Flutter `ptilo_feed_cards.dart`.
 */
export function distributePtiloMasonryColumns<T>(
  items: readonly T[],
  options: {
    readonly columnCount: number;
    readonly columnWidth: number;
    readonly spacing: number;
    readonly aspectMode?: PtiloCardAspectMode;
    readonly boundedHeight?: boolean;
    readonly getItemSize?: (item: T, index: number) => PtiloMasonryItemSize;
  },
): readonly PtiloMasonryColumn<T>[] {
  const cols = Math.max(1, Math.floor(options.columnCount));
  const {
    columnWidth,
    spacing,
    aspectMode = "masonry",
    boundedHeight = false,
    getItemSize,
  } = options;
  const columns: { cells: { item: T; geometry: PtiloMasonryCellGeometry }[]; height: number }[] =
    Array.from({ length: cols }, () => ({ cells: [], height: 0 }));

  items.forEach((item, index) => {
    const size = getItemSize?.(item, index);
    const aspectRatio = computePtiloAspectRatioOrNull({
      width: size?.width ?? 0,
      height: size?.height ?? 0,
      mode: aspectMode,
    }) ?? K_MASONRY_FALLBACK_ASPECT_RATIO;
    const rawHeight = columnWidth / aspectRatio;
    const height = boundedHeight
      ? rawHeight
      : Math.max(PTILO_MASONRY_MIN_CARD_HEIGHT, rawHeight);
    let shortest = 0;
    for (let c = 1; c < cols; c += 1) {
      if (columns[c].height < columns[shortest].height) shortest = c;
    }
    columns[shortest].cells.push({
      item,
      geometry: { index, column: shortest, width: columnWidth, height, aspectRatio },
    });
    columns[shortest].height += height + (columns[shortest].cells.length > 1 ? spacing : 0);
  });

  return columns.map((col, column) => ({ column, cells: col.cells, height: col.height }));
}

/** Optional tracking for an outer scroll owner. Only mounted cells have refs. */
export interface MasonryAnchorTracker {
  cell: (key: () => string) => (ref: ViewRef) => void;
  firstVisible: (key?: string) => void;
}

export interface PtiloMasonryGridProps<T> {
  readonly anchorTracker?: MasonryAnchorTracker;
  readonly items: readonly T[];
  /** Explicit column count; when omitted uses `resolvePtiloWaterfallColumns`. */
  readonly columnCount?: number;
  readonly viewportWidth: number;
  readonly layoutMode?: PtiloFeedLayoutMode;
  readonly densityOffset?: number;
  readonly cardMinWidthDp?: number;
  /** `cards.cardGridSpacingDp` from the live shared config store. */
  readonly spacing?: number;
  readonly mainAxisSpacing?: number;
  readonly crossAxisSpacing?: number;
  readonly aspectMode?: PtiloCardAspectMode;
  /** Set true only inside fixed-height grid slots; defaults to false (`minHeight: 144`). */
  readonly boundedHeight?: boolean;
  readonly getItemSize?: (item: T, index: number) => PtiloMasonryItemSize;
  /** Opt-in exhibition-wall weighting (`false` by default keeps ordinary masonry untouched). */
  readonly weightedSpan?: boolean;
  /** Normalized `[0, 1]` item weight used only when `weightedSpan` is true. */
  readonly getItemWeight?: (item: T, index: number) => number;
  /** Emphasis multiplier for weighted span promotion (default `0.65`). */
  readonly weightedEmphasis?: number;
  /** In a Scroll, supply a stable unique key to virtualize each column in that viewport.
   * Leave unset for small, standalone previews without a scrolling ancestor. */
  readonly itemKey?: (item: T) => string;
  readonly renderItem: (item: T, geometry: PtiloMasonryCellGeometry) => JSX.Element;
  readonly testID?: string;
}

/**
 * Reusable NSH masonry grid. Renders one flex column per bucket so variable
 * aspect-ratio cards pack without row gaps, matching Flutter's masonry sliver.
 * When `weightedSpan` is explicitly enabled, high-weight items promote to
 * 2-column exhibition-wall spans in banded rows; when off, ordinary masonry runs.
 */
export function PtiloMasonryGrid<T>(props: PtiloMasonryGridProps<T>) {
  if (!props.itemKey && props.items.length === 0) return null;
  const layout = computed(() => {
    const layoutMode = props.layoutMode ?? "masonry";
    const spacing = resolvePtiloGridSpacing(props.spacing ?? PTILO_WATERFALL_SPACING_DEFAULT);
    const crossAxisSpacing = props.crossAxisSpacing ?? spacing;
    const mainAxisSpacing = props.mainAxisSpacing ?? spacing;
    const rawColumnCount = props.columnCount ?? resolvePtiloWaterfallColumns({
      width: props.viewportWidth,
      layoutMode,
      densityOffset: props.densityOffset,
      cardMinWidthDp: props.cardMinWidthDp,
      spacing,
    });
    const columnCount = clamp(Math.floor(rawColumnCount), 1, PTILO_MASONRY_MAX_COLUMNS);
    const columnWidth = Math.max(
      1,
      (props.viewportWidth - crossAxisSpacing * (columnCount - 1)) / columnCount,
    );
    const weightedRequested = Boolean(props.weightedSpan && layoutMode !== "stream" && columnCount >= 2 && props.getItemWeight);
    if (weightedRequested) {
      const spans = resolveWeightedMasonrySpans(props.items, {
        enabled: true,
        columnCount,
        getItemWeight: props.getItemWeight,
        emphasis: props.weightedEmphasis,
      });
      if (spans.some((span) => span === 2)) {
        const bands = buildWeightedMasonryBands(props.items, {
          columnCount,
          columnWidth,
          crossAxisSpacing,
          mainAxisSpacing,
          spans,
          aspectMode: props.aspectMode,
          boundedHeight: props.boundedHeight,
          getItemSize: props.getItemSize,
        });
        return { mode: "weighted" as const, bands, columns: [] as readonly PtiloMasonryColumn<T>[], columnWidth, crossAxisSpacing, mainAxisSpacing };
      }
    }
    const columns = distributePtiloMasonryColumns(props.items, {
      columnCount,
      columnWidth,
      spacing: mainAxisSpacing,
      aspectMode: props.aspectMode,
      boundedHeight: props.boundedHeight,
      getItemSize: props.getItemSize,
    });
    return { mode: "standard" as const, bands: [] as readonly WeightedMasonryBand<T>[], columns, columnWidth, crossAxisSpacing, mainAxisSpacing };
  });
  const key = props.itemKey;
  return (
    <View testID={props.testID}>
      {layout().mode === "weighted" ? (
        <View style={{ flexDirection: "column", rowGap: layout().mainAxisSpacing }}>
          {layout().bands.map((band) => {
            if (band.kind === "masonry") {
              return (
                <View
                  style={{ flexDirection: "row", alignItems: "flex-start", columnGap: layout().crossAxisSpacing }}
                >
                  {band.columns.map((col) => (
                    <View style={{ width: layout().columnWidth, flexShrink: 0, rowGap: layout().mainAxisSpacing }}>
                      {col.cells.map((cell) => props.renderItem(cell.item, cell.geometry))}
                    </View>
                  ))}
                </View>
              );
            }
            const featuredEl = (
              <View style={{ width: band.featured.geometry.width, flexShrink: 0 }}>
                {props.renderItem(band.featured.item, band.featured.geometry)}
              </View>
            );
            const sideEls = band.sideColumns.map((col) => (
              <View style={{ width: layout().columnWidth, flexShrink: 0, rowGap: layout().mainAxisSpacing }}>
                {col.cells.map((cell) => props.renderItem(cell.item, cell.geometry))}
              </View>
            ));
            return (
              <View
                style={{ flexDirection: "row", alignItems: "flex-start", columnGap: layout().crossAxisSpacing }}
              >
                {band.featuredSide === "left" ? (
                  <>
                    {featuredEl}
                    {sideEls}
                  </>
                ) : (
                  <>
                    {sideEls}
                    {featuredEl}
                  </>
                )}
              </View>
            );
          })}
        </View>
      ) : (
        <View style={{ flexDirection: "row", alignItems: "flex-start", columnGap: layout().crossAxisSpacing }}>
          <Each of={layout().columns} key={(col) => col.column}>
            {(col) => key ? (
              <List
                viewport="parent"
                style={{ width: layout().columnWidth, flexShrink: 0 }}
                contentStyle={{ gap: layout().mainAxisSpacing }}
                each={col().cells}
                keyExtractor={(cell) => key(cell.item)}
                onViewableItemsChange={props.anchorTracker && col().column === 0 ? ({viewableItems}) => {
                  const first = viewableItems.reduce((a, b) => !a || b.index < a.index ? b : a, viewableItems[0]);
                  props.anchorTracker?.firstVisible(first ? key(first.item.item) : undefined);
                } : undefined}
                estimatedItemSize={estimateCellHeight(col(), layout().mainAxisSpacing)}
              >
                {(row) => {
                  // A page append repacks the columns. Keep unchanged mounted cards alive,
                  // while replacing their content and handlers when a row is recycled.
                  const cell = computed(() => row(), { equals: sameMasonryCell });
                  const ref = props.anchorTracker?.cell(() => key(cell().item));
                  return <View ref={(node) => ref?.(node)}>{props.renderItem(cell().item, cell().geometry)}</View>;
                }}
              </List>
            ) : (
              <View style={{ width: layout().columnWidth, flexShrink: 0, rowGap: layout().mainAxisSpacing }}>
                {col().cells.map((cell) => props.renderItem(cell.item, cell.geometry))}
              </View>
            )}
          </Each>
        </View>
      )}
    </View>
  );
}

function sameMasonryCell<T>(
  a: PtiloMasonryColumn<T>["cells"][number],
  b: PtiloMasonryColumn<T>["cells"][number],
) {
  if (a === b) return true;
  if (!a || !b || a.item !== b.item) return false;
  const x = a.geometry;
  const y = b.geometry;
  return x.index === y.index && x.column === y.column && x.width === y.width
    && x.height === y.height && x.aspectRatio === y.aspectRatio;
}

// NSH adds the gap itself and refines this estimate as variable-height rows are measured.
function estimateCellHeight<T>(column: PtiloMasonryColumn<T>, gap: number) {
  const n = column.cells.length;
  return n ? Math.max(1, Math.round((column.height - gap * (n - 1)) / n)) : PTILO_MASONRY_MIN_CARD_HEIGHT;
}
