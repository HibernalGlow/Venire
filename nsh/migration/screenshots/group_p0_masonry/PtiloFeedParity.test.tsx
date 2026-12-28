import { expect, open, test } from "nsh/test";
import {
  distributePtiloMasonryColumns,
  PTILO_MASONRY_MIN_CARD_HEIGHT,
} from "../../../packages/venire-ui/src/components/discover/PtiloMasonryGrid";

test("PtiloMasonryGrid enforces minHeight 144 when height is unbounded", () => {
  expect(PTILO_MASONRY_MIN_CARD_HEIGHT).toBe(144);
  const wideItems = [{ w: 2400, h: 900 }]; // clamped aspectRatio = 1.25

  const unbounded = distributePtiloMasonryColumns(wideItems, {
    columnCount: 1,
    columnWidth: 120, // rawHeight = 120 / 1.25 = 96 < 144
    spacing: 12,
    getItemSize: (x) => ({ width: x.w, height: x.h }),
  });
  expect(unbounded[0].cells[0].geometry.height).toBe(144);

  const bounded = distributePtiloMasonryColumns(wideItems, {
    columnCount: 1,
    columnWidth: 120,
    spacing: 12,
    boundedHeight: true,
    getItemSize: (x) => ({ width: x.w, height: x.h }),
  });
  expect(bounded[0].cells[0].geometry.height).toBeCloseTo(96);
});

test("PtiloOverlayArtworkCard renders [8,2] peek carousel badges, GIF badge, and hides bookmark count on narrow cards", async () => {
  const win = await open("./PtiloFeedParityHarness.tsx", {
    platform: "macos",
    width: 560,
    height: 300,
  });
  const texts = win.texts();

  // Multi-page peek cards pass useCarousel + activePage to PtiloArtworkBadgeRow
  expect(texts).toContain("1/3P");
  expect(texts).toContain("2/3P");
  expect(texts).toContain("GIF");

  // Single-image card with no pagePreviewUrls keeps plain NP badge (zero carousel overhead)
  expect(texts).toContain("3P");

  // Wide card (186px) shows bookmark count (1.3w); narrow card (130px, identityRowWidth < 96) hides 9.9k
  expect(texts).toContain("1.3w");
  expect(texts).not.toContain("9.9k");

  // Tight card (150px) and normal card titles remain visible under maxOverlayHeight constraint
  expect(texts).toContain("多图轮播预览");
  expect(texts).toContain("窄卡收藏隐藏");
});
