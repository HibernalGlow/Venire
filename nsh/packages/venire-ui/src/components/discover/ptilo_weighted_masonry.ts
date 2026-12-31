/**
 * Exhibition-wall ("展墙模式") weight-based masonry span & banded waterfall layout.
 *
 * Ported from original Rossi:
 * - `vendor/rossi/lib/page/comic_list/view/discover_library_entries.dart`
 *   (`favoriteTag: 3`, `favoriteArtist: 2`, `translated: 1`)
 * - `vendor/rossi/lib/workspace/widgets/library_view/editorial/library_presentation.dart`
 *   (`librarySignalScore`, `0.42` threshold at `emphasis = 0.65`, `28%` max large-card cap)
 *
 * Pure zero-dependency TypeScript so layout math and weight scoring can be
 * unit-tested directly under Bun without requiring the `nsh` runtime.
 */

export type WeightedMasonryAspectMode = "masonry" | "square" | "portrait" | "landscape";

export interface WeightedWallSignals {
  readonly favoriteTag?: number;
  readonly favoriteArtist?: number;
  readonly translated?: number;
  readonly [key: string]: number | undefined;
}

export interface WeightedArtworkLike {
  readonly tags?: readonly { readonly kind?: string }[];
  readonly artistRelation?: string;
  readonly authorFollowed?: boolean;
  readonly sourceLabel?: string;
  readonly isBookmarked?: boolean;
}

export interface WeightedMasonryItemSize {
  readonly width: number;
  readonly height: number;
}

export interface WeightedMasonryCellGeometry {
  readonly index: number;
  readonly column: number;
  readonly span: 1 | 2;
  readonly width: number;
  readonly height: number;
  readonly aspectRatio: number;
}

export interface WeightedMasonryCell<T> {
  readonly item: T;
  readonly geometry: WeightedMasonryCellGeometry;
}

export interface WeightedMasonryColumn<T> {
  readonly column: number;
  readonly cells: readonly WeightedMasonryCell<T>[];
  readonly height: number;
}

export interface WeightedMasonryNormalBand<T> {
  readonly kind: "masonry";
  readonly bandIndex: number;
  readonly columns: readonly WeightedMasonryColumn<T>[];
}

export interface WeightedMasonryFeaturedBand<T> {
  readonly kind: "featured";
  readonly bandIndex: number;
  readonly featuredSide: "left" | "right";
  readonly featured: WeightedMasonryCell<T>;
  readonly sideColumns: readonly WeightedMasonryColumn<T>[];
}

export type WeightedMasonryBand<T> =
  | WeightedMasonryNormalBand<T>
  | WeightedMasonryFeaturedBand<T>;

export const WEIGHTED_WALL_DEFAULT_WEIGHTS: Readonly<Record<string, number>> = {
  favoriteTag: 3,
  favoriteArtist: 2,
  translated: 1,
};

export const WEIGHTED_WALL_DEFAULT_EMPHASIS = 0.65;
export const WEIGHTED_WALL_SPAN_THRESHOLD = 0.42;
export const WEIGHTED_WALL_MAX_FEATURED_RATIO = 0.28;

const K_MASONRY_MIN_ASPECT_RATIO = 0.60;
const K_MASONRY_MAX_ASPECT_RATIO = 1.25;
const K_MASONRY_LANDSCAPE_DAMPING = 0.32;
const K_MASONRY_FALLBACK_ASPECT_RATIO = 0.85;
const K_MASONRY_MIN_CARD_HEIGHT = 144;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function resolveAspectRatio(
  width: number,
  height: number,
  mode: WeightedMasonryAspectMode,
): number {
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

/**
 * Exact port of Rossi `librarySignalScore`:
 * takes the strongest matched signal (`clamp(match, 0, 1) * weight / maxWeight`)
 * so lower-priority signals never stack to outrank higher-priority ones.
 */
export function computeWeightedWallScore(
  signals: WeightedWallSignals,
  weights: Readonly<Record<string, number>> = WEIGHTED_WALL_DEFAULT_WEIGHTS,
): number {
  let maximum = 0;
  for (const weight of Object.values(weights)) {
    if (weight > maximum) maximum = weight;
  }
  if (maximum <= 0) return 0;

  let strongest = 0;
  for (const [id, rawWeight] of Object.entries(weights)) {
    const weight = Math.max(0, rawWeight);
    if (weight <= 0) continue;
    const match = clamp(signals[id] ?? 0, 0, 1);
    const score = (match * weight) / maximum;
    if (score > strongest) strongest = score;
  }
  return clamp(strongest, 0, 1);
}

/**
 * Computes the normalized `[0, 1]` exhibition-wall weight for a Ptilo or Rossi artwork
 * using favorite tags (`3`), favorite/followed artist (`2`), and translated/bookmarked (`1`).
 */
export function resolveArtworkWeightedWallScore(
  artwork: WeightedArtworkLike,
  options: { readonly isBookmarked?: boolean } = {},
): number {
  const favoriteTag = artwork.tags?.some((tag) => tag.kind === "favorite") ? 1 : 0;
  const favoriteArtist =
    artwork.artistRelation === "bookmarked" ||
    artwork.artistRelation === "followed" ||
    artwork.authorFollowed === true
      ? 1
      : 0;
  const sourceLabel = artwork.sourceLabel ?? "";
  const translated =
    sourceLabel.includes("汉化") ||
    sourceLabel.includes("中文") ||
    artwork.isBookmarked === true ||
    options.isBookmarked === true
      ? 1
      : 0;
  return computeWeightedWallScore({ favoriteTag, favoriteArtist, translated });
}

/**
 * Exact port of Rossi `libraryCanvasRows` span selection:
 * - When disabled or `columnCount < 2`, every item stays `span = 1`.
 * - Items with `weight * emphasis >= 0.42` qualify as featured candidates.
 * - Candidates are sorted by descending weight (tie-broken by original index)
 *   and capped to `Math.max(1, Math.ceil(items.length * 0.28))`.
 */
export function resolveWeightedMasonrySpans<T>(
  items: readonly T[],
  options: {
    readonly enabled: boolean;
    readonly columnCount: number;
    readonly getItemWeight?: (item: T, index: number) => number;
    readonly emphasis?: number;
    readonly threshold?: number;
    readonly maxFeaturedRatio?: number;
  },
): readonly (1 | 2)[] {
  const spans: (1 | 2)[] = new Array(items.length).fill(1);
  if (!options.enabled || options.columnCount < 2 || items.length === 0 || !options.getItemWeight) {
    return spans;
  }

  const emphasis = clamp(options.emphasis ?? WEIGHTED_WALL_DEFAULT_EMPHASIS, 0, 1);
  const threshold = options.threshold ?? WEIGHTED_WALL_SPAN_THRESHOLD;
  const maxFeaturedRatio = clamp(options.maxFeaturedRatio ?? WEIGHTED_WALL_MAX_FEATURED_RATIO, 0, 1);
  if (maxFeaturedRatio <= 0) return spans;

  const candidates: { index: number; weight: number }[] = [];
  for (let i = 0; i < items.length; i += 1) {
    const weight = clamp(options.getItemWeight(items[i], i), 0, 1);
    if (weight * emphasis >= threshold) {
      candidates.push({ index: i, weight });
    }
  }
  if (candidates.length === 0) return spans;

  candidates.sort((a, b) => (b.weight !== a.weight ? b.weight - a.weight : a.index - b.index));
  const maxLargeCount = Math.max(1, Math.ceil(items.length * maxFeaturedRatio));
  for (let i = 0; i < Math.min(candidates.length, maxLargeCount); i += 1) {
    spans[candidates[i].index] = 2;
  }
  return spans;
}

function packColumns<T>(
  entries: readonly {
    readonly item: T;
    readonly index: number;
    readonly height: number;
    readonly aspectRatio: number;
  }[],
  columnCount: number,
  columnOffset: number,
  columnWidth: number,
  spacing: number,
): readonly WeightedMasonryColumn<T>[] {
  const cols = Math.max(1, Math.floor(columnCount));
  const buckets: { cells: WeightedMasonryCell<T>[]; height: number }[] = Array.from(
    { length: cols },
    () => ({ cells: [], height: 0 }),
  );

  for (const entry of entries) {
    let shortest = 0;
    for (let c = 1; c < cols; c += 1) {
      if (buckets[c].height < buckets[shortest].height) shortest = c;
    }
    buckets[shortest].cells.push({
      item: entry.item,
      geometry: {
        index: entry.index,
        column: columnOffset + shortest,
        span: 1,
        width: columnWidth,
        height: entry.height,
        aspectRatio: entry.aspectRatio,
      },
    });
    buckets[shortest].height +=
      entry.height + (buckets[shortest].cells.length > 1 ? spacing : 0);
  }

  return buckets.map((bucket, idx) => ({
    column: columnOffset + idx,
    cells: bucket.cells,
    height: bucket.height,
  }));
}

/**
 * Partitions items into alternating standard masonry bands and featured 2-column bands.
 * Each featured card spans `2 * columnWidth + crossAxisSpacing`, alternating left/right,
 * while adjacent `span = 1` items fill the remaining `columnCount - 2` side columns
 * until their height balances the featured card.
 */
export function buildWeightedMasonryBands<T>(
  items: readonly T[],
  options: {
    readonly columnCount: number;
    readonly columnWidth: number;
    readonly crossAxisSpacing: number;
    readonly mainAxisSpacing: number;
    readonly spans: readonly (1 | 2)[];
    readonly aspectMode?: WeightedMasonryAspectMode;
    readonly boundedHeight?: boolean;
    readonly getItemSize?: (item: T, index: number) => WeightedMasonryItemSize;
  },
): readonly WeightedMasonryBand<T>[] {
  const cols = Math.max(1, Math.floor(options.columnCount));
  const {
    columnWidth,
    crossAxisSpacing,
    mainAxisSpacing,
    spans,
    aspectMode = "masonry",
    boundedHeight = false,
    getItemSize,
  } = options;

  const measure = (item: T, index: number, width: number) => {
    const size = getItemSize?.(item, index);
    const aspectRatio = resolveAspectRatio(size?.width ?? 0, size?.height ?? 0, aspectMode);
    const rawHeight = width / aspectRatio;
    const height = boundedHeight ? rawHeight : Math.max(K_MASONRY_MIN_CARD_HEIGHT, rawHeight);
    return { aspectRatio, height };
  };

  const bands: WeightedMasonryBand<T>[] = [];
  let pendingNormal: { item: T; index: number; height: number; aspectRatio: number }[] = [];
  let featuredCount = 0;

  const flushNormal = () => {
    if (pendingNormal.length === 0) return;
    bands.push({
      kind: "masonry",
      bandIndex: bands.length,
      columns: packColumns(pendingNormal, cols, 0, columnWidth, mainAxisSpacing),
    });
    pendingNormal = [];
  };

  const featuredWidth = cols >= 2 ? columnWidth * 2 + crossAxisSpacing : columnWidth;
  const sideColCount = Math.max(0, cols - 2);

  let i = 0;
  while (i < items.length) {
    const span = cols >= 2 ? (spans[i] ?? 1) : 1;
    if (span !== 2) {
      const m = measure(items[i], i, columnWidth);
      pendingNormal.push({ item: items[i], index: i, height: m.height, aspectRatio: m.aspectRatio });
      i += 1;
      continue;
    }

    flushNormal();
    const featuredSide: "left" | "right" = featuredCount % 2 === 0 ? "left" : "right";
    featuredCount += 1;
    const featuredMeasure = measure(items[i], i, featuredWidth);
    const featuredCol = featuredSide === "left" ? 0 : Math.max(0, cols - 2);
    const featuredCell: WeightedMasonryCell<T> = {
      item: items[i],
      geometry: {
        index: i,
        column: featuredCol,
        span: 2,
        width: featuredWidth,
        height: featuredMeasure.height,
        aspectRatio: featuredMeasure.aspectRatio,
      },
    };
    i += 1;

    const sideBuckets: { cells: WeightedMasonryCell<T>[]; height: number }[] = Array.from(
      { length: sideColCount },
      () => ({ cells: [], height: 0 }),
    );
    const sideColOffset = featuredSide === "left" ? 2 : 0;

    if (sideColCount > 0) {
      const targetHeight = featuredMeasure.height * 0.78;
      const maxColumnHeight = featuredMeasure.height * 1.38;

      while (i < items.length && (spans[i] ?? 1) === 1) {
        let shortest = 0;
        for (let c = 1; c < sideColCount; c += 1) {
          if (sideBuckets[c].height < sideBuckets[shortest].height) shortest = c;
        }
        if (sideBuckets[shortest].height >= targetHeight) break;

        const nextMeasure = measure(items[i], i, columnWidth);
        const addedHeight =
          nextMeasure.height + (sideBuckets[shortest].cells.length > 0 ? mainAxisSpacing : 0);
        if (
          sideBuckets[shortest].cells.length > 0 &&
          sideBuckets[shortest].height + addedHeight > maxColumnHeight
        ) {
          break;
        }

        sideBuckets[shortest].cells.push({
          item: items[i],
          geometry: {
            index: i,
            column: sideColOffset + shortest,
            span: 1,
            width: columnWidth,
            height: nextMeasure.height,
            aspectRatio: nextMeasure.aspectRatio,
          },
        });
        sideBuckets[shortest].height += addedHeight;
        i += 1;
      }
    }

    bands.push({
      kind: "featured",
      bandIndex: bands.length,
      featuredSide,
      featured: featuredCell,
      sideColumns: sideBuckets.map((bucket, idx) => ({
        column: sideColOffset + idx,
        cells: bucket.cells,
        height: bucket.height,
      })),
    });
  }

  flushNormal();
  return bands;
}
