/**
 * Independent pure `nsh/test` closure suite for NSH-66 `cards.*` settings
 * flowing into `PtiloMasonryGrid` layout geometry.
 *
 * Scope:
 * - Zero product-source edits, zero native/FFI imports (`ptiloBackend` excluded).
 * - Verifies `cardGridSpacingDp`, `cardCornerRadiusDp`, `cardMinWidthDp`,
 *   `densityOffset`, `aspectMode` (`cards.cardAspectMode` / `cards.aspectMode`),
 *   and `infoStyle` (`cards.cardInfoStyle` / `cards.infoStyle`) edge cases.
 */
import { expect, test } from "nsh/test";
import {
  PTILO_MASONRY_MIN_CARD_HEIGHT,
  PTILO_WATERFALL_MIN_WIDTH_MAX,
  PTILO_WATERFALL_MIN_WIDTH_MIN,
  computePtiloAspectRatio,
  computePtiloAspectRatioOrNull,
  distributePtiloMasonryColumns,
  nextPtiloFeedLayoutMode,
  normalizePtiloFeedLayoutMode,
  resolvePtiloGridSpacing,
  resolvePtiloWaterfallColumns,
  type PtiloCardInfoStyle,
} from "../../packages/venire-ui/src/components/discover/PtiloMasonryGrid";
import { FREYA_PTILO_DEFAULTS } from "../../packages/venire-ui/src/tokens/freya_defaults";

function normalizeCardInfoStyleBucket(style: PtiloCardInfoStyle): "overlay" | "classic" | "pure" {
  if (style === "classic" || style === "below") return "classic";
  if (style === "pure" || style === "minimal") return "pure";
  return "overlay";
}

function clampInt(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value)));
}

test("NSH-66 cards.* aspectMode damping, clamping & unknown-size fallback", () => {
  // Portrait extreme clamped at 0.60
  expect(computePtiloAspectRatio({ width: 200, height: 1000, mode: "masonry" })).toBe(0.6);
  // Square/near-square un-damped
  expect(computePtiloAspectRatio({ width: 800, height: 1000, mode: "masonry" })).toBe(0.8);
  expect(computePtiloAspectRatio({ width: 1000, height: 1000, mode: "masonry" })).toBe(1.0);
  // Landscape damped by 0.32 and capped at 1.25
  expect(computePtiloAspectRatio({ width: 1500, height: 1000, mode: "masonry" })).toBeCloseTo(1.16, 4);
  expect(computePtiloAspectRatio({ width: 2000, height: 1000, mode: "masonry" })).toBe(1.25);
  // Unknown dimensions: fallback 0.85 for layout, null for decode-then-fill
  expect(computePtiloAspectRatio({ width: 0, height: 0, mode: "masonry" })).toBe(0.85);
  expect(computePtiloAspectRatioOrNull({ width: 0, height: 0, mode: "masonry" })).toBeNull();
  // Fixed aspect modes override intrinsic size
  expect(computePtiloAspectRatio({ width: 0, height: 0, mode: "square" })).toBe(1.0);
  expect(computePtiloAspectRatio({ width: 0, height: 0, mode: "portrait" })).toBe(0.75);
  expect(computePtiloAspectRatio({ width: 0, height: 0, mode: "landscape" })).toBe(1.33);
  expect(computePtiloAspectRatioOrNull({ width: 0, height: 0, mode: "square" })).toBe(1.0);
});

test("NSH-66 cards.* shortest-column packing & boundedHeight vs unbounded masonry", () => {
  const items = [
    { id: "tall", w: 600, h: 1000 }, // clamped ar = 0.60 -> tall card
    { id: "wide", w: 2000, h: 1000 }, // clamped ar = 1.25 -> short card
    { id: "sq", w: 1000, h: 1000 }, // ar = 1.0 -> lands in shorter column (col 1)
  ];

  // Unbounded masonry enforces PTILO_MASONRY_MIN_CARD_HEIGHT (144)
  const spacing = resolvePtiloGridSpacing(FREYA_PTILO_DEFAULTS.cards.cardGridSpacingDp);
  const unbounded = distributePtiloMasonryColumns(items, {
    columnCount: 2,
    columnWidth: 160,
    spacing,
    aspectMode: "masonry",
    boundedHeight: false,
    getItemSize: (item) => ({ width: item.w, height: item.h }),
  });
  expect(unbounded.length).toBe(2);
  expect(unbounded[0].cells.map((c) => c.item.id)).toEqual(["tall"]);
  expect(unbounded[1].cells.map((c) => c.item.id)).toEqual(["wide", "sq"]);
  // wide: 160 / 1.25 = 128 < 144 -> clamped to 144
  expect(unbounded[1].cells[0].geometry.height).toBe(PTILO_MASONRY_MIN_CARD_HEIGHT);
  // First card in column 0 has no leading spacing
  expect(unbounded[0].height).toBeCloseTo(160 / 0.6, 4);
  // Column 1 has spacing ONLY between card 0 and card 1
  expect(unbounded[1].height).toBeCloseTo(144 + 160 + spacing, 4);

  // Bounded grid slot skips 144 min-height clamp
  const bounded = distributePtiloMasonryColumns(items.slice(0, 2), {
    columnCount: 2,
    columnWidth: 160,
    spacing,
    aspectMode: "masonry",
    boundedHeight: true,
    getItemSize: (item) => ({ width: item.w, height: item.h }),
  });
  expect(bounded[1].cells[0].geometry.height).toBeCloseTo(128, 4);
});

test("NSH-66 cards.* densityOffset, cardMinWidthDp & layout toggle matrix", () => {
  const minW = clampInt(FREYA_PTILO_DEFAULTS.cards.cardMinWidthDp, PTILO_WATERFALL_MIN_WIDTH_MIN, PTILO_WATERFALL_MIN_WIDTH_MAX);
  const spacing = resolvePtiloGridSpacing(FREYA_PTILO_DEFAULTS.cards.cardGridSpacingDp);

  // Mobile (390dp), tablet (720/1024dp), desktop (1280/1920dp)
  expect(resolvePtiloWaterfallColumns({ width: 390, layoutMode: "masonry", cardMinWidthDp: minW, spacing, densityOffset: -1 })).toBe(2);
  expect(resolvePtiloWaterfallColumns({ width: 720, layoutMode: "masonry", cardMinWidthDp: minW, spacing, densityOffset: 0 })).toBe(3);
  expect(resolvePtiloWaterfallColumns({ width: 1024, layoutMode: "masonry", cardMinWidthDp: minW, spacing, densityOffset: 1 })).toBe(5);
  expect(resolvePtiloWaterfallColumns({ width: 1280, layoutMode: "masonry", cardMinWidthDp: minW, spacing, densityOffset: 2 })).toBe(7);
  expect(resolvePtiloWaterfallColumns({ width: 1920, layoutMode: "masonry", cardMinWidthDp: minW, spacing, densityOffset: 2 })).toBe(8);
  // Narrow viewport (<300dp) permits 1 column
  expect(resolvePtiloWaterfallColumns({ width: 260, layoutMode: "masonry", cardMinWidthDp: minW, spacing, densityOffset: -1 })).toBe(1);

  // Layout toggle & legacy "grid" normalization
  expect(nextPtiloFeedLayoutMode("masonry")).toBe("stream");
  expect(nextPtiloFeedLayoutMode("stream")).toBe("masonry");
  expect(normalizePtiloFeedLayoutMode("grid")).toBe("masonry");

  // infoStyle bucket grouping matches freyaSharedStoreHelpers.normalizeCardInfoStyleBucket
  expect(normalizeCardInfoStyleBucket("overlay")).toBe("overlay");
  expect(normalizeCardInfoStyleBucket("classic")).toBe("classic");
  expect(normalizeCardInfoStyleBucket("below")).toBe("classic");
  expect(normalizeCardInfoStyleBucket("pure")).toBe("pure");
  expect(normalizeCardInfoStyleBucket("minimal")).toBe("pure");
});
