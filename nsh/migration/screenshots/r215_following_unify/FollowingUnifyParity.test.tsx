import { expect, test } from "nsh/test";
import {
  computePtiloAspectRatio,
  resolvePtiloWaterfallColumns,
} from "../../../packages/venire-ui/src/components/discover/PtiloMasonryGrid";
import { createFixtureStore, FIXTURE_ARTWORKS } from "./fixtures";

test("cardDensityConfig propagates all 9 cards.* fields for PtiloFollowingPage", () => {
  const { store: defaultStore } = createFixtureStore();
  const def = defaultStore.cardDensityConfig();
  expect(def.gridSpacingDp).toBe(12);
  expect(def.cornerRadiusDp).toBe(12);
  expect(def.cardMinWidthDp).toBe(210);
  expect(def.densityOffset).toBe(0);
  expect(def.aspectMode).toBe("masonry");
  expect(def.infoStyle).toBe("overlay");
  expect(def.cardShowTags).toBe(true);
  expect(def.cardShowAiBadge).toBe(true);
  expect(def.masonryMultiImageCarousel).toBe(true);

  const { store: customStore } = createFixtureStore({
    "cards.cardGridSpacingDp": "22",
    "cards.cardCornerRadiusDp": "22",
    "cards.cardMinWidthDp": "290",
    "cards.densityOffset": "-1",
    "cards.cardAspectMode": "square",
    "cards.cardInfoStyle": "below",
    "cards.cardShowTags": "false",
    "cards.cardShowAiBadge": "false",
    "cards.masonryMultiImageCarousel": "false",
  });
  const cust = customStore.cardDensityConfig();
  expect(cust.gridSpacingDp).toBe(22);
  expect(cust.cornerRadiusDp).toBe(22);
  expect(cust.cardMinWidthDp).toBe(290);
  expect(cust.densityOffset).toBe(-1);
  expect(cust.aspectMode).toBe("square");
  expect(cust.infoStyle).toBe("below");
  expect(cust.cardShowTags).toBe(false);
  expect(cust.cardShowAiBadge).toBe(false);
  expect(cust.masonryMultiImageCarousel).toBe(false);

  // Verify column count reacts to cardMinWidthDp / densityOffset / spacing
  const defaultCols = resolvePtiloWaterfallColumns({
    width: 1232,
    layoutMode: "masonry",
    densityOffset: def.densityOffset,
    cardMinWidthDp: def.cardMinWidthDp,
    spacing: def.gridSpacingDp,
  });
  const customCols = resolvePtiloWaterfallColumns({
    width: 1232,
    layoutMode: "masonry",
    densityOffset: cust.densityOffset,
    cardMinWidthDp: cust.cardMinWidthDp,
    spacing: cust.gridSpacingDp,
  });
  expect(defaultCols).toBeGreaterThan(customCols);

  // Verify aspect ratio reacts to aspectMode for portrait artwork
  const portrait = FIXTURE_ARTWORKS[0];
  const masonryRatio = computePtiloAspectRatio({
    width: portrait.width,
    height: portrait.height,
    mode: "masonry",
  });
  const squareRatio = computePtiloAspectRatio({
    width: portrait.width,
    height: portrait.height,
    mode: "square",
  });
  expect(masonryRatio).toBeLessThan(squareRatio);
  expect(squareRatio).toBe(1);
});
