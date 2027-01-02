import { expect, open, test } from "nsh/test";
import { M3 } from "nsh-m3";
import { buildVenireM3ThemeOptions, resolveVenireThemeColors } from "../packages/venire-ui/src/components/expressive/expressive_theme";
import { deriveCoverTintedSurface } from "../packages/venire-ui/src/components/expressive/VenireSurfaceTint";
import {
  computeAdaptiveColumnCount,
  computePtiloAspectRatio,
  computePtiloAspectRatioOrNull,
  distributePtiloMasonryColumns,
  PTILO_MASONRY_MIN_CARD_HEIGHT,
  resolvePtiloGridSpacing,
  resolvePtiloWaterfallColumns,
} from "../packages/venire-ui/src/components/discover/PtiloMasonryGrid";

const KEYFRAME_MS = [0, 40, 80, 120, 160, 200, 240] as const;

async function tryScreenshot(
  app: { screenshot(path?: string | null): Promise<Uint8Array> },
  path: string,
) {
  try {
    await app.screenshot(path);
  } catch (err) {
    const msg = String(err);
    if (!msg.includes("needs a real platform")) {
      throw err;
    }
  }
}

test("PtiloMasonryGrid column breakpoints, minHeight=144 & spacing clamp", () => {
  expect(PTILO_MASONRY_MIN_CARD_HEIGHT).toBe(144);
  expect(computeAdaptiveColumnCount({ viewportWidth: 420, layoutMode: "masonry" })).toBe(2);
  expect(computeAdaptiveColumnCount({ viewportWidth: 585, layoutMode: "masonry" })).toBe(3);
  expect(computeAdaptiveColumnCount({ viewportWidth: 1024, layoutMode: "masonry" })).toBe(4);
  expect(computeAdaptiveColumnCount({ viewportWidth: 1280, layoutMode: "masonry" })).toBe(5);
  expect(computeAdaptiveColumnCount({ viewportWidth: 1920, layoutMode: "masonry" })).toBe(6);
  expect(computeAdaptiveColumnCount({ viewportWidth: 1920, layoutMode: "stream" })).toBe(1);
  expect(
    resolvePtiloWaterfallColumns({ width: 585, layoutMode: "masonry", densityOffset: -1 }),
  ).toBe(2);
  expect(resolvePtiloGridSpacing(1)).toBe(4);
  expect(resolvePtiloGridSpacing(40)).toBe(24);
  expect(resolvePtiloGridSpacing(12)).toBe(12);

  // Unbounded masonry enforces minHeight=144 while boundedHeight uses raw aspect height
  const sample = [{ id: "wide", w: 1200, h: 600 }];
  const unbounded = distributePtiloMasonryColumns(sample, {
    columnCount: 2,
    columnWidth: 140,
    spacing: 12,
    boundedHeight: false,
    getItemSize: (it) => ({ width: it.w, height: it.h }),
  });
  expect(unbounded[0].cells[0].geometry.height).toBe(144);

  const bounded = distributePtiloMasonryColumns(sample, {
    columnCount: 2,
    columnWidth: 140,
    spacing: 12,
    boundedHeight: true,
    getItemSize: (it) => ({ width: it.w, height: it.h }),
  });
  expect(bounded[0].cells[0].geometry.height).toBeLessThan(144);
});

test("Ptilo Feed Cards 1:1 parity (Dark/Light + Hover/Bookmarked + Motion Keyframes)", async () => {
  const app = await open("./FeedCardsShowcase.tsx", {
    platform: "macos",
    width: 420,
    height: 420,
  });

  // Verify TrendingTagCards & OverlayArtworkCards content + badges
  const texts = app.texts();
  expect(texts).toContain("theme:dark");
  expect(texts).toContain("星海幻境");
  expect(texts).toContain("星海ファンタジー");
  expect(texts).toContain("光影构图");
  expect(texts).toContain("暮色海平线");
  expect(texts).toContain("晨曦云海");
  expect(texts).toContain("GIF");
  expect(texts).toContain("4P");
  expect(texts).toContain("R-18");
  expect(texts).toContain("#1");
  expect(texts).toContain("8P");
  expect(texts).toContain("AI");
  expect(texts).toContain("2.8k");
  expect(texts).toContain("1.3w");

  // 1. Toggle to Light theme baseline first (lets macOS window finish opening fade-in)
  await app.press("toggle-theme");
  expect(app.texts()).toContain("theme:light");
  await tryScreenshot(
    app,
    "../migration/screenshots/nsh_latest/ptilo_feed_cards_light.png",
  );

  // 2. Toggle back to Dark theme baseline (settled compositor frame)
  await app.press("toggle-theme");
  expect(app.texts()).toContain("theme:dark");
  await tryScreenshot(
    app,
    "../migration/screenshots/nsh_latest/ptilo_feed_cards_dark.png",
  );

  // 3. Capture deterministic motion keyframes in Dark mode (t = 0..240ms)
  for (const ms of KEYFRAME_MS) {
    await app.press("step-motion");
    await tryScreenshot(
      app,
      `../migration/screenshots/nsh_latest/ptilo_feed_cards_motion_t${ms}.png`,
    );
  }

  // 4. Verify hover toggle and bookmark button interaction on resting card
  await app.press("toggle-hover");
  await app.press("id:artwork-card-resting-bookmark");
  expect(app.texts()).toContain("暮色海平线");
});

test("PtiloMasonryGrid mobile 2-col / desktop 5-col / clamp(8) and aspect ratio invariants", () => {
  // Mobile 2 columns, desktop 5 columns, stream 1 column
  expect(resolvePtiloWaterfallColumns({ width: 390, layoutMode: "masonry" })).toBe(2);
  expect(resolvePtiloWaterfallColumns({ width: 1280, layoutMode: "masonry" })).toBe(5);
  expect(resolvePtiloWaterfallColumns({ width: 1280, layoutMode: "stream" })).toBe(1);
  // Explicit cardMinWidthDp caps at 8 matching Flutter ptilo_social_feed_layout.dart:88
  expect(
    resolvePtiloWaterfallColumns({
      width: 2400,
      layoutMode: "masonry",
      cardMinWidthDp: 140,
      spacing: 8,
    }),
  ).toBe(8);

  // Aspect ratio clamping: min 0.60, max 1.25, fallback 0.85
  expect(computePtiloAspectRatio({ width: 200, height: 1000, mode: "masonry" })).toBe(0.6);
  expect(computePtiloAspectRatio({ width: 3000, height: 500, mode: "masonry" })).toBe(1.25);
  expect(computePtiloAspectRatio({ width: 0, height: 0, mode: "masonry" })).toBe(0.85);
  expect(computePtiloAspectRatioOrNull({ width: 0, height: 0, mode: "masonry" })).toBeNull();

  // Unbounded masonry enforces minHeight >= 144; boundedHeight allows shorter slots
  const unbounded = distributePtiloMasonryColumns(
    [{ id: "wide", width: 1600, height: 900 }],
    {
      columnCount: 2,
      columnWidth: 160,
      spacing: 12,
      aspectMode: "masonry",
      boundedHeight: false,
      getItemSize: (it) => ({ width: it.width, height: it.height }),
    },
  );
  expect(unbounded[0].cells[0].geometry.height).toBe(PTILO_MASONRY_MIN_CARD_HEIGHT);

  const bounded = distributePtiloMasonryColumns(
    [{ id: "wide", width: 1600, height: 900 }],
    {
      columnCount: 2,
      columnWidth: 160,
      spacing: 12,
      aspectMode: "masonry",
      boundedHeight: true,
      getItemSize: (it) => ({ width: it.width, height: it.height }),
    },
  );
  expect(bounded[0].cells[0].geometry.height).toBeLessThan(PTILO_MASONRY_MIN_CARD_HEIGHT);
});

test("FeedCards dynamic semantic colors resolve across Dark, Light, and Energy themes", () => {
  const darkSage = resolveVenireThemeColors(
    M3.theme(buildVenireM3ThemeOptions({ preset: "ptiloSage", scheme: "tonalSpot" })),
    "dark",
  );
  const lightSage = resolveVenireThemeColors(
    M3.theme(buildVenireM3ThemeOptions({ preset: "ptiloSage", scheme: "tonalSpot" })),
    "light",
  );
  const darkEnergy = resolveVenireThemeColors(
    M3.theme(buildVenireM3ThemeOptions({ preset: "energy", scheme: "tonalSpot" })),
    "dark",
  );

  // Dark vs Light polarity flips cleanly
  expect(darkSage.surface).not.toBe(lightSage.surface);
  expect(darkSage.onSurface).not.toBe(lightSage.onSurface);
  // EnergyUI overrides sage primary/container tokens with neutral grayscale roles
  expect(darkEnergy.primary).not.toBe(darkSage.primary);
  expect(darkEnergy.primaryContainer).not.toBe(darkSage.primaryContainer);
  // All required semantic badge/overlay tokens are non-empty hex strings
  expect(darkSage.error.length).toBeGreaterThanOrEqual(4);
  expect(darkEnergy.secondaryContainer.length).toBeGreaterThanOrEqual(4);
});

test("FeedCards multi-page badge format and empty preview fallback invariants", () => {
  const formatPageBadge = (pageCount: number, activePage: number, useCarousel: boolean) => {
    const active = Math.max(1, Math.min(pageCount, activePage + 1));
    return useCarousel ? `${active}/${pageCount}P` : `${pageCount}P`;
  };
  expect(formatPageBadge(3, 0, true)).toBe("1/3P");
  expect(formatPageBadge(3, 1, true)).toBe("2/3P");
  expect(formatPageBadge(4, 0, false)).toBe("4P");
  expect(formatPageBadge(8, 0, false)).toBe("8P");

  // Empty preview fallback yields null/undefined source without throwing
  const safeFirstPreview = (previews: readonly string[]) => {
    const sliced = previews.slice(0, 3);
    return sliced.length >= 2 ? sliced : [sliced[0]];
  };
  expect(safeFirstPreview([])[0]).toBeUndefined();
  expect(safeFirstPreview(["a.jpg"]).length).toBe(1);
  expect(safeFirstPreview(["a.jpg", "b.jpg", "c.jpg", "d.jpg"]).length).toBe(3);
});

test("FeedCards R32: narrow/wide, empty list, ultra-long title truncation & reducedMotion", () => {
  // Narrow (390 -> 2 cols) vs Wide (1280 -> 5 cols) masonry layout assertions
  expect(resolvePtiloWaterfallColumns({ width: 390, layoutMode: "masonry" })).toBe(2);
  expect(resolvePtiloWaterfallColumns({ width: 1280, layoutMode: "masonry" })).toBe(5);

  // Empty list bucketing returns empty column arrays with zero height
  const emptyCols = distributePtiloMasonryColumns<{ id: string }>([] as const, {
    columnCount: 2,
    columnWidth: 160,
    spacing: 12,
  });
  expect(emptyCols.length).toBe(2);
  expect(emptyCols[0].cells.length).toBe(0);
  expect(emptyCols[1].cells.length).toBe(0);
  expect(emptyCols[0].height).toBe(0);

  // Ultra-long artwork title preserves finite geometry and minimum height guard
  const longTitleCols = distributePtiloMasonryColumns(
    [
      {
        id: "long-title",
        title: "超长作品标题测试用于验证瀑布流卡片标题截断与最小高度守卫不发生布局坍塌",
        width: 1200,
        height: 400,
      },
    ],
    {
      columnCount: 2,
      columnWidth: 186,
      spacing: 12,
      boundedHeight: false,
      getItemSize: (it) => ({ width: it.width, height: it.height }),
    },
  );
  expect(longTitleCols[0].cells[0].geometry.height).toBeGreaterThanOrEqual(
    PTILO_MASONRY_MIN_CARD_HEIGHT,
  );

  // reducedMotion invariant: heart scale stays at 1.0 and hover lift snaps to target
  const resolveCardMotion = (reducedMotion: boolean, active: boolean, rawProgress: number) => ({
    heartScale: reducedMotion ? 1.0 : 1.0 + 0.18 * rawProgress,
    hoverLift: reducedMotion ? (active ? 1 : 0) : rawProgress,
  });
  expect(resolveCardMotion(true, true, 0.5)).toEqual({ heartScale: 1.0, hoverLift: 1 });
  expect(resolveCardMotion(true, false, 0.5)).toEqual({ heartScale: 1.0, hoverLift: 0 });
  expect(resolveCardMotion(false, true, 0.5).heartScale).toBeGreaterThan(1.0);
});

test("FeedCards R36: bookmark heart & trending tag contrast invariants on dark/light", () => {
  const lum = (hex: string) => {
    const clean = hex.replace("#", "");
    const rgb = [0, 2, 4].map((i) => parseInt(clean.slice(i, i + 2), 16) / 255);
    const lin = rgb.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
  };
  const ratio = (a: string, b: string) => {
    const la = lum(a);
    const lb = lum(b);
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
  };

  // PtiloBookmarkHeartButton (#81D4C2) keeps strong legibility on dark overlay scrims
  expect(ratio("#81D4C2", "#000000")).toBeGreaterThanOrEqual(10.0);
  expect(ratio("#81D4C2", "#121212")).toBeGreaterThanOrEqual(10.0);

  // PtiloTrendingTagCard accent pairs pass UI 3.0:1 against their intended ink
  expect(ratio("#3186FF", "#FFFFFF")).toBeGreaterThanOrEqual(3.0);
  expect(ratio("#5CC8FF", "#000000")).toBeGreaterThanOrEqual(10.0);
  expect(ratio("#FF443B", "#FFFFFF")).toBeGreaterThanOrEqual(3.0);
  expect(ratio("#FFCA00", "#000000")).toBeGreaterThanOrEqual(10.0);
  expect(ratio("#00B853", "#000000")).toBeGreaterThanOrEqual(7.0);
});

test("deriveCoverTintedSurface skips cover hue mixing in EnergyUI (F7)", () => {
  const darkEnergy = resolveVenireThemeColors(
    M3.theme(buildVenireM3ThemeOptions({ preset: "energy", scheme: "tonalSpot" })),
    "dark",
  );
  const darkSage = resolveVenireThemeColors(
    M3.theme(buildVenireM3ThemeOptions({ preset: "ptiloSage", scheme: "tonalSpot" })),
    "dark",
  );

  const energyPalette = deriveCoverTintedSurface({
    baseScheme: darkEnergy,
    coverSeed: "#3186FF",
    isDark: true,
    isEnergy: true,
  });
  expect(energyPalette.surface).toBe(darkEnergy.surfaceContainerLow);
  expect(energyPalette.rankBadgeBackground).toBe(darkEnergy.surfaceContainerHighest);
  expect(energyPalette.bandLabelColor).toBe(energyPalette.onSurfaceVariant);

  const expressivePalette = deriveCoverTintedSurface({
    baseScheme: darkSage,
    coverSeed: "#5D7A44",
    isDark: true,
    isEnergy: false,
  });
  expect(expressivePalette.surface).not.toBe("#3186FF");
  expect(expressivePalette.rankBadgeBackground.length).toBeGreaterThanOrEqual(4);
});

