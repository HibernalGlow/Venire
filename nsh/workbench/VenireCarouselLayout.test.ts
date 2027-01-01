import { expect, test } from "nsh/test";
import {
  carouselBoundary,
  carouselPageWindow,
  centeredExtent,
  centeredFraction,
  clampCarouselDistanceFraction,
  createHorizontalListMouseDrag,
  detailCarouselGap,
  fitDetailMediaFrame,
  imageRatio,
  resolveCarouselMouseDragOffset,
  resolveCarouselMouseSnap,
} from "../packages/venire-ui/src/components/carousel/venire_carousel_layout";
import { artworkPreviewCovers, type LivePtiloArtwork } from "./src/ptiloBackendCodec";

test("The inspector fits the current photo into its large slot, excluding the carousel gaps", () => {
  for (const [width, height] of [[445, 310], [350, 650], [1060, 440]]) {
    for (const count of [1, 2, 3, 200]) {
      for (const aspect of [0.1, 0.75, 1, 16 / 9, 5]) {
        for (const rotation of [0, 90, 180, 270]) {
          const frame = fitDetailMediaFrame(width, height, count, aspect, rotation);
          const slot = centeredExtent(frame.width, count, frame.gap, frame.imageWidth) - frame.gap;
          expect(frame.width <= width && frame.height <= height + 1e-8).toBe(true);
          expect(Math.abs(slot / frame.height - (rotation % 180 ? 1 / aspect : aspect))).toBeLessThan(1e-8);
          expect(Math.abs(slot - frame.imageWidth)).toBeLessThan(1e-8);
          if (count > 1) {
            expect(frame.gap <= detailCarouselGap && slot / 8 > frame.gap).toBe(true);
          }
        }
      }
    }
  }
});

test("A landscape preview followed by a portrait resizes the frame at the same dock width", () => {
  const fit = (width: number, height: number) =>
    fitDetailMediaFrame(445, 310, 3, imageRatio({ width, height }));
  const landscape = fit(240, 160);
  const portrait = fit(120, 160);
  expect(landscape.width).toBe(445);
  expect(landscape.height < portrait.height).toBe(true);
  expect(portrait.width).toBe(240.5 / 0.6);
  expect(portrait.height).toBe(310);
  expect(portrait.imageWidth).toBe(232.5);
  expect(imageRatio({width: 120, height: 0})).toBe(0);
});

test("A 465px detail dock gives spare space to the previews at the beginning, middle and end", () => {
  for (const maxHeight of [368, 564]) {
    const frame = fitDetailMediaFrame(465, maxHeight, 13, 0.75);
    expect(frame.width).toBe(465);
    const extent = centeredExtent(465, 13, frame.gap, frame.imageWidth);
    for (const focus of [0, 6, 12]) {
      const edge = (i: number) => carouselBoundary(i, 13, 465, extent, focus, true);
      expect(edge(focus + 1) - edge(focus) - frame.gap).toBe(frame.imageWidth);
      expect(frame.imageWidth / frame.height).toBe(0.75);
      expect(edge(Math.max(0, focus - 1))).toBe(0);
      expect(edge(Math.min(13, focus + 2))).toBe(465);
    }
  }
});

test("Long galleries keep every transitioning mask mounted with a bounded number of pages", () => {
  for (const count of [2, 3, 200, 100000]) {
    for (const start of [0, Math.floor(count / 2), count - 2]) {
      for (let step = 0; step <= 10; step++) {
        const position = start + step / 10;
        const pages = carouselPageWindow(count, Math.round(position));
        expect(pages.length <= 5 && pages[0] >= 0 && pages[pages.length - 1] < count).toBe(true);
        for (let i = Math.max(0, start - 1); i <= Math.min(count - 1, start + 2); i++) {
          const edge = (j: number) => carouselBoundary(j, count, 500, 400, position, true);
          if (edge(i + 1) > edge(i)) expect(pages.includes(i)).toBe(true);
        }
      }
    }
  }
});

test("Weighted masks trade widths continuously and never expose the edge of a photo", () => {
  for (const centered of [false, true]) {
    for (const count of [2, 3, 5]) {
      const w = 445;
      const extent = w * (centered ? centeredFraction(count) : 0.8);
      for (let step = 0; step <= (count - 1) * 20; step++) {
        const edge = (i: number) => carouselBoundary(i, count, w, extent, step / 20, centered);
        expect(edge(0)).toBe(0);
        expect(edge(count)).toBe(w);
        for (let i = 0; i < count; i++) {
          const mask = edge(i + 1) - edge(i);
          expect(mask >= -1e-8 && mask <= extent + 1e-8).toBe(true);
          if (step === i * 20) expect(Math.abs(mask - extent)).toBeLessThan(1e-8);
        }
      }
    }
  }
  const middle = (i: number) => carouselBoundary(i, 3, 500, 400, 1, true);
  expect([middle(0), middle(1), middle(2), middle(3)]).toEqual([0, 50, 450, 500]);
  expect(carouselBoundary(1, 3, 500, 400, 0.5, false)).toBe(200);
});

test("Use preview images in source order without opening a video as an image", () => {
  const item = {
    cover: "cached-0", pagePreviewUrls: ["thumb-0", "thumb-1", ""],
    pageUrls: ["large-0", "large-1", "large-2"],
  } as unknown as LivePtiloArtwork;
  expect(artworkPreviewCovers(item)).toEqual(["cached-0", "thumb-1", "large-2"]);
  expect(artworkPreviewCovers({ ...item, mediaKind: "video" })).toEqual(["cached-0"]);
});

test("Mouse drag mirrors Flutter VenireCarouselScrollPhysics single-page and distance-paging modes", () => {
  const width = 500;
  const ext = 400;
  // Default mode (distancePaging = false): dragging 1 full viewport moves 1 page (extent),
  // and release is clamped to at most ±1 page from startPage.
  expect(resolveCarouselMouseDragOffset(0, -width, width, ext, 5)).toBe(ext);
  expect(resolveCarouselMouseSnap(0, 100, -60, ext, 5)).toBe(1);
  expect(resolveCarouselMouseSnap(0, 100, 200, ext, 5)).toBe(0);
  expect(resolveCarouselMouseSnap(ext, ext + 30, -20, ext, 5)).toBe(1);
  expect(resolveCarouselMouseSnap(ext, ext + 40, -500, ext, 5)).toBe(2);
  expect(resolveCarouselMouseSnap(ext, ext - 40, 500, ext, 5)).toBe(0);
  // Even a huge drag in default mode is capped to ±1 page (Flutter parity)
  expect(resolveCarouselMouseSnap(0, ext * 2.6, -40, ext, 5)).toBe(1);
  expect(resolveCarouselMouseSnap(ext * 4, ext * 1.1, 40, ext, 5)).toBe(3);
  // Boundary clamping
  expect(resolveCarouselMouseSnap(0, 0, 600, ext, 5)).toBe(0);
  expect(resolveCarouselMouseSnap(ext * 4, ext * 4, -600, ext, 5)).toBe(4);

  // Distance paging mode (distancePaging = true): dragging threshold% of viewport advances 1 page
  const distCfg = { distancePaging: true, distanceThresholdPercent: 35 };
  expect(clampCarouselDistanceFraction(5)).toBe(0.1);
  expect(clampCarouselDistanceFraction(150)).toBe(1.0);
  expect(Math.abs(resolveCarouselMouseDragOffset(0, -(width * 0.35), width, ext, 5, distCfg) - ext)).toBeLessThan(1e-8);
  expect(Math.abs(resolveCarouselMouseDragOffset(0, -(width * 0.70), width, ext, 5, distCfg) - ext * 2)).toBeLessThan(1e-8);
  // No ±1 clamp in distance paging mode
  expect(resolveCarouselMouseSnap(0, ext * 2.1, -40, ext, 5, distCfg)).toBe(2);
  expect(resolveCarouselMouseSnap(ext * 4, ext * 1.2, 40, ext, 5, distCfg)).toBe(1);
});

test("Horizontal list mouse drag scrolls shelves and thumbnail strips without hijacking clicks", () => {
  const calls: number[] = [];
  const bindings = createHorizontalListMouseDrag(() => ({
    scrollTo: ({ x }) => calls.push(x),
  }));
  bindings.onScroll({ offset: { x: 20 }, contentSize: { width: 800 }, size: { width: 300 } });
  // Touch events are ignored so native touch scroll owns them
  bindings.onTouchStart({ identifier: 1, pageX: 100, pageY: 50, pointerType: "touch", touches: [{}] });
  expect(bindings.onMoveShouldSetResponderCapture({ identifier: 1, pageX: 60, pageY: 50, pointerType: "touch", touches: [{}] })).toBe(false);
  // Mouse drag past horizontal slop claims responder and scrolls
  bindings.onTouchStart({ identifier: 2, pageX: 200, pageY: 50, pointerType: "mouse", touches: [{}] });
  expect(bindings.onMoveShouldSetResponderCapture({ identifier: 2, pageX: 197, pageY: 50, pointerType: "mouse", touches: [{}] })).toBe(false);
  expect(bindings.onMoveShouldSetResponderCapture({ identifier: 2, pageX: 140, pageY: 52, pointerType: "mouse", touches: [{}] })).toBe(true);
  bindings.onResponderMove({ identifier: 2, pageX: 100, pageY: 52, pointerType: "mouse", touches: [{}] });
  bindings.onResponderRelease();
  expect(calls).toEqual([80, 120]);
  // Vertical mouse drag is rejected so parent vertical scroll keeps control
  bindings.onTouchStart({ identifier: 3, pageX: 200, pageY: 50, pointerType: "mouse", touches: [{}] });
  expect(bindings.onMoveShouldSetResponderCapture({ identifier: 3, pageX: 202, pageY: 80, pointerType: "mouse", touches: [{}] })).toBe(false);
});
