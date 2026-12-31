import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  buildWeightedMasonryBands,
  computeWeightedWallScore,
  resolveArtworkWeightedWallScore,
  resolveWeightedMasonrySpans,
  WEIGHTED_WALL_DEFAULT_EMPHASIS,
  WEIGHTED_WALL_SPAN_THRESHOLD,
} from "../../packages/venire-ui/src/components/discover/ptilo_weighted_masonry";

const WORKBENCH_ROOT = join(import.meta.dir, "..");
const VENIRE_UI_ROOT = join(WORKBENCH_ROOT, "..", "packages", "venire-ui", "src");

describe("weighted exhibition-wall masonry algorithm", () => {
  test("computeWeightedWallScore matches Rossi librarySignalScore priority without stacking", () => {
    expect(computeWeightedWallScore({})).toBe(0);
    expect(computeWeightedWallScore({ translated: 1 })).toBeCloseTo(1 / 3, 5);
    expect(computeWeightedWallScore({ favoriteArtist: 1 })).toBeCloseTo(2 / 3, 5);
    expect(computeWeightedWallScore({ favoriteTag: 1 })).toBe(1);
    // Lower-priority translated signal must not stack above favoriteArtist.
    expect(computeWeightedWallScore({ favoriteArtist: 1, translated: 1 })).toBeCloseTo(2 / 3, 5);
    expect(computeWeightedWallScore({ favoriteTag: 1, favoriteArtist: 1, translated: 1 })).toBe(1);
  });

  test("resolveArtworkWeightedWallScore scores favorite tags, favorite artists, and translated/bookmarked", () => {
    expect(resolveArtworkWeightedWallScore({})).toBe(0);
    expect(
      resolveArtworkWeightedWallScore({ tags: [{ kind: "favorite" }] }),
    ).toBe(1);
    expect(
      resolveArtworkWeightedWallScore({ artistRelation: "bookmarked" }),
    ).toBeCloseTo(2 / 3, 5);
    expect(
      resolveArtworkWeightedWallScore({ authorFollowed: true }),
    ).toBeCloseTo(2 / 3, 5);
    expect(
      resolveArtworkWeightedWallScore({ sourceLabel: "Rossi · 汉化" }),
    ).toBeCloseTo(1 / 3, 5);
    expect(
      resolveArtworkWeightedWallScore({}, { isBookmarked: true }),
    ).toBeCloseTo(1 / 3, 5);
  });

  test("resolveWeightedMasonrySpans keeps all items at span=1 when OFF or single-column", () => {
    const items = Array.from({ length: 8 }, (_, idx) => ({ id: `art-${idx}`, score: 1 }));
    expect(
      resolveWeightedMasonrySpans(items, {
        enabled: false,
        columnCount: 4,
        getItemWeight: (item) => item.score,
      }),
    ).toEqual([1, 1, 1, 1, 1, 1, 1, 1]);

    expect(
      resolveWeightedMasonrySpans(items, {
        enabled: true,
        columnCount: 1,
        getItemWeight: (item) => item.score,
      }),
    ).toEqual([1, 1, 1, 1, 1, 1, 1, 1]);
  });

  test("resolveWeightedMasonrySpans enforces 0.42 threshold and 28% featured cap", () => {
    const items = [
      { id: "translated-only", score: 1 / 3 }, // 0.333 * 0.65 = 0.217 < 0.42 -> span 1
      { id: "artist-1", score: 2 / 3 }, // 0.667 * 0.65 = 0.433 >= 0.42
      { id: "tag-1", score: 1 }, // 1.0 * 0.65 = 0.65 >= 0.42
      { id: "artist-2", score: 2 / 3 },
      { id: "tag-2", score: 1 },
      { id: "artist-3", score: 2 / 3 },
      { id: "plain-1", score: 0 },
      { id: "plain-2", score: 0 },
      { id: "plain-3", score: 0 },
      { id: "plain-4", score: 0 },
    ];
    // 10 items -> Math.ceil(10 * 0.28) = 3 large cards max: tag-1 (idx 2), tag-2 (idx 4), artist-1 (idx 1).
    const spans = resolveWeightedMasonrySpans(items, {
      enabled: true,
      columnCount: 4,
      emphasis: WEIGHTED_WALL_DEFAULT_EMPHASIS,
      threshold: WEIGHTED_WALL_SPAN_THRESHOLD,
      getItemWeight: (item) => item.score,
    });
    expect(spans).toEqual([1, 2, 2, 1, 2, 1, 1, 1, 1, 1]);
  });

  test("buildWeightedMasonryBands preserves every item, alternates featured side, and packs side columns", () => {
    const items = Array.from({ length: 12 }, (_, i) => ({
      id: `item-${i}`,
      width: 600,
      height: 800,
    }));
    const spans: readonly (1 | 2)[] = [1, 2, 1, 1, 1, 1, 2, 1, 1, 1, 1, 1];
    const columnWidth = 200;
    const crossAxisSpacing = 12;
    const bands = buildWeightedMasonryBands(items, {
      columnCount: 4,
      columnWidth,
      crossAxisSpacing,
      mainAxisSpacing: 12,
      spans,
      getItemSize: (item) => ({ width: item.width, height: item.height }),
    });

    const featuredBands = bands.filter((band) => band.kind === "featured");
    expect(featuredBands.length).toBe(2);
    expect(featuredBands[0].featuredSide).toBe("left");
    expect(featuredBands[1].featuredSide).toBe("right");
    expect(featuredBands[0].featured.geometry.span).toBe(2);
    expect(featuredBands[0].featured.geometry.width).toBe(columnWidth * 2 + crossAxisSpacing);
    expect(featuredBands[0].sideColumns.length).toBe(2);
    expect(
      featuredBands[0].sideColumns.reduce((sum, col) => sum + col.cells.length, 0),
    ).toBeGreaterThan(0);

    const seenIds: string[] = [];
    for (const band of bands) {
      if (band.kind === "masonry") {
        for (const col of band.columns) {
          for (const cell of col.cells) seenIds.push(cell.item.id);
        }
      } else {
        seenIds.push(band.featured.item.id);
        for (const col of band.sideColumns) {
          for (const cell of col.cells) seenIds.push(cell.item.id);
        }
      }
    }
    expect(seenIds.length).toBe(items.length);
    expect(new Set(seenIds).size).toBe(items.length);
  });

  test("buildWeightedMasonryBands renders full-width featured card with 0 side columns in 2-column mode", () => {
    const items = [
      { id: "a", width: 800, height: 800 },
      { id: "b", width: 800, height: 800 },
      { id: "c", width: 800, height: 800 },
    ];
    const bands = buildWeightedMasonryBands(items, {
      columnCount: 2,
      columnWidth: 180,
      crossAxisSpacing: 10,
      mainAxisSpacing: 10,
      spans: [2, 1, 1],
      getItemSize: (item) => ({ width: item.width, height: item.height }),
    });

    expect(bands.length).toBe(2);
    expect(bands[0].kind).toBe("featured");
    if (bands[0].kind === "featured") {
      expect(bands[0].sideColumns.length).toBe(0);
      expect(bands[0].featured.geometry.width).toBe(370);
    }
    expect(bands[1].kind).toBe("masonry");
  });
});

describe("weighted exhibition-wall independent toggle wiring", () => {
  test("persists independent cards.masonryWeightedWall toggle (default false) across Ptilo, Rossi, and Settings", () => {
    const masonrySrc = readFileSync(
      join(VENIRE_UI_ROOT, "components", "discover", "PtiloMasonryGrid.tsx"),
      "utf8",
    );
    const recommendSrc = readFileSync(
      join(WORKBENCH_ROOT, "pages", "PtiloRecommendPage.tsx"),
      "utf8",
    );
    const sectionsSrc = readFileSync(
      join(WORKBENCH_ROOT, "pages", "ptilo_recommend_page_sections.tsx"),
      "utf8",
    );
    const rossiDiscoverSrc = readFileSync(
      join(WORKBENCH_ROOT, "pages", "rossi", "RossiDiscoverPage.tsx"),
      "utf8",
    );
    const rossiFeedSrc = readFileSync(
      join(WORKBENCH_ROOT, "pages", "rossi", "RossiFeed.tsx"),
      "utf8",
    );
    const settingsSrc = readFileSync(
      join(WORKBENCH_ROOT, "pages", "ptilo_settings_page_visuals.tsx"),
      "utf8",
    );

    expect(masonrySrc).toContain("weightedSpan?: boolean");
    expect(masonrySrc).toContain("buildWeightedMasonryBands");
    expect(recommendSrc).toContain('store.boolValue("cards.masonryWeightedWall", false)');
    expect(recommendSrc).toContain("weightedSpan={weightedWall()}");
    expect(sectionsSrc).toContain('testID="recommend-weighted-wall-toggle"');
    expect(rossiDiscoverSrc).toContain('testID="rossi-weighted-wall-toggle"');
    expect(rossiFeedSrc).toContain("if (!layout.weightedWall()) return;");
    expect(rossiFeedSrc).toContain("getItemWeight={getItemWeight}");
    expect(settingsSrc).toContain('testID: "toggle-masonry-weighted-wall"');
    expect(settingsSrc).toContain('toggleBool("cards.masonryWeightedWall", false)');
  });
});
