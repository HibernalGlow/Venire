import { expect, test } from "nsh/test";
import {
  getPreloadNeighborIndices,
  resolveCarouselIndicatorText,
  resolveCarouselKeyAction,
  stepCarouselIndex,
} from "../carousel/VenireGlobalCarousel";
import {
  VENIRE_DETAIL_SCHEME_DARK,
  VENIRE_DETAIL_SCHEME_LIGHT,
  detailSchemeFromExpressiveColors,
  getDetailThumbnailFallbackTints,
  type PtiloArtworkDetailData,
} from "./detail_tokens";
import {
  PtiloDetailMediaStage,
  formatCompactCount,
  toCarouselItems,
} from "./PtiloDetailMediaModules";

const multiPageArtwork: PtiloArtworkDetailData = {
  id: "art_9527",
  title: "星海远航",
  artistName: "TestArtist",
  artistInitial: "T",
  pageCount: 4,
  bookmarks: 1200,
  views: 25400,
  resolution: "2400×3200",
  publishDate: "2026-12-28",
  tags: [{ label: "风景" }],
  pageImages: [
    "https://example.com/p1.jpg",
    "https://example.com/p2.jpg",
    undefined,
    { uri: "asset://p4" } as unknown as string,
  ],
};

test("toCarouselItems maps multi-page artwork to VenireCarouselItem entries with a11y labels", () => {
  const items = toCarouselItems(multiPageArtwork);
  expect(items.length).toBe(4);
  expect(items[0]).toEqual({
    id: "art_9527_p1",
    imageUrl: "https://example.com/p1.jpg",
    thumbnailUrl: "https://example.com/p1.jpg",
    title: "星海远航 · P1",
    accessibilityLabel: "星海远航，第 1 页，共 4 页",
  });
  expect(items[1].id).toBe("art_9527_p2");
  expect(items[2].imageUrl).toBeUndefined();
  expect(items[2].thumbnailUrl).toBeUndefined();
  expect(items[3].id).toBe("art_9527_p4");
});

test("toCarouselItems handles non-string ImageAsset and zero/negative pageCount", () => {
  const withAsset: PtiloArtworkDetailData = {
    ...multiPageArtwork,
    pageCount: 2,
    pageImages: [
      { __asset: true } as unknown as import("nsh").ImageAsset,
      "https://example.com/p2.jpg",
    ],
  };
  const assetItems = toCarouselItems(withAsset);
  expect(assetItems.length).toBe(2);
  expect(assetItems[0].imageUrl).toBeUndefined();
  expect(assetItems[0].thumbnailUrl).toBeUndefined();
  expect(assetItems[1].imageUrl).toBe("https://example.com/p2.jpg");

  expect(toCarouselItems({ ...multiPageArtwork, pageCount: 0 }).length).toBe(0);
  expect(toCarouselItems({ ...multiPageArtwork, pageCount: -3 }).length).toBe(0);
});

test("carousel reuse helpers cover keyboard navigation, stepping, counter, and preload neighbors", () => {
  expect(resolveCarouselKeyAction("ArrowLeft")).toBe("prev");
  expect(resolveCarouselKeyAction("ArrowRight")).toBe("next");
  expect(resolveCarouselKeyAction("Home")).toBe("first");
  expect(resolveCarouselKeyAction("End")).toBe("last");
  expect(resolveCarouselKeyAction("Enter")).toBe("activate");

  expect(stepCarouselIndex(0, -1, 4, false)).toBe(0);
  expect(stepCarouselIndex(1, 1, 4, false)).toBe(2);
  expect(stepCarouselIndex(3, 1, 4, true)).toBe(0);

  expect(resolveCarouselIndicatorText(0, 4)).toBe("1 / 4");
  expect(resolveCarouselIndicatorText(3, 4)).toBe("4 / 4");
  expect(getPreloadNeighborIndices(1, 4, 1, false)).toEqual([2, 0]);
});

test("thumbnail fallback tints derive dynamically from active semantic scheme without pure black or old green", () => {
  const darkTints = getDetailThumbnailFallbackTints(VENIRE_DETAIL_SCHEME_DARK);
  const lightTints = getDetailThumbnailFallbackTints(VENIRE_DETAIL_SCHEME_LIGHT);

  expect(darkTints.length).toBe(4);
  expect(lightTints.length).toBe(4);
  expect(darkTints).not.toEqual(lightTints);

  const customScheme = detailSchemeFromExpressiveColors(
    {
      ...VENIRE_DETAIL_SCHEME_DARK,
      primary: "#AA66CC",
      onPrimary: "#FFFFFF",
      primaryContainer: "#3D1F4F",
      onPrimaryContainer: "#F0D6FF",
      secondaryContainer: "#2F2238",
      tertiaryContainer: "#262E44",
      surfaceContainerHigh: "#1E1924",
      onError: "#FFFFFF",
    },
    true,
  );
  const customTints = getDetailThumbnailFallbackTints(customScheme);
  expect(customTints).toEqual(["#1E1924", "#3D1F4F", "#2F2238", "#262E44"]);
});

test("formatCompactCount and PtiloDetailMediaStage export contracts", () => {
  expect(formatCompactCount(999)).toBe("999");
  expect(formatCompactCount(1200)).toBe("1.2k");
  expect(formatCompactCount(25400)).toBe("2.5w");
  expect(typeof PtiloDetailMediaStage).toBe("function");
});
