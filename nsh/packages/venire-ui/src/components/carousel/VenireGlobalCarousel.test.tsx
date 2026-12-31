import {
  clampCarouselIndex,
  getPreloadNeighborIndices,
  resolveCarouselIndicatorText,
  resolveCarouselKeyAction,
  resolveVenireCarouselSlots,
  resolveVenireCarouselWeights,
  stepCarouselIndex,
} from "./VenireGlobalCarousel";

function assertEqual<T>(actual: T, expected: T, message: string): void {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

export function runVenireGlobalCarouselTests(): { passed: number; total: number } {
  const cases: Array<[string, () => void]> = [
    [
      "clampCarouselIndex clamps out-of-range and empty lists",
      () => {
        assertEqual(clampCarouselIndex(-2, 4), 0, "negative index");
        assertEqual(clampCarouselIndex(9, 4), 3, "overflow index");
        assertEqual(clampCarouselIndex(2, 0), 0, "empty list");
        assertEqual(clampCarouselIndex(Number.NaN, 4), 0, "NaN index");
      },
    ],
    [
      "stepCarouselIndex handles bounded and loop modes",
      () => {
        assertEqual(stepCarouselIndex(0, -1, 4, false), 0, "bounded start");
        assertEqual(stepCarouselIndex(3, 1, 4, false), 3, "bounded end");
        assertEqual(stepCarouselIndex(0, -1, 4, true), 3, "loop wrap backward");
        assertEqual(stepCarouselIndex(3, 1, 4, true), 0, "loop wrap forward");
      },
    ],
    [
      "getPreloadNeighborIndices returns adjacent pages without duplicates",
      () => {
        assertEqual(getPreloadNeighborIndices(1, 4, 1, false), [2, 0], "middle radius 1");
        assertEqual(getPreloadNeighborIndices(0, 4, 1, false), [1], "edge bounded");
        assertEqual(getPreloadNeighborIndices(0, 4, 1, true), [1, 3], "edge looped");
        assertEqual(getPreloadNeighborIndices(0, 1, 2, true), [], "single item");
      },
    ],
    [
      "resolveCarouselIndicatorText formats human-readable 1-based counter",
      () => {
        assertEqual(resolveCarouselIndicatorText(0, 4), "1 / 4", "first item");
        assertEqual(resolveCarouselIndicatorText(3, 4), "4 / 4", "last item");
        assertEqual(resolveCarouselIndicatorText(0, 0), "0 / 0", "empty");
      },
    ],
    [
      "resolveCarouselKeyAction maps keyboard navigation keys",
      () => {
        assertEqual(resolveCarouselKeyAction("ArrowLeft"), "prev", "ArrowLeft");
        assertEqual(resolveCarouselKeyAction("ArrowRight"), "next", "ArrowRight");
        assertEqual(resolveCarouselKeyAction("Home"), "first", "Home");
        assertEqual(resolveCarouselKeyAction("End"), "last", "End");
        assertEqual(resolveCarouselKeyAction("Enter"), "activate", "Enter");
        assertEqual(resolveCarouselKeyAction(" "), "activate", "Space");
        assertEqual(resolveCarouselKeyAction("Escape"), null, "unmapped key");
      },
    ],
    [
      "resolveVenireCarouselWeights & Slots match Flutter MD3E centered/hero/multiBrowse curves",
      () => {
        assertEqual(resolveVenireCarouselWeights("centered", 800, 4, 1), [1, 8, 1], "centered interior");
        assertEqual(resolveVenireCarouselWeights("centered", 800, 4, 0), [8, 1], "centered start");
        assertEqual(resolveVenireCarouselWeights("hero", 900, 4, 0), [7, 2, 1], "hero wide");
        assertEqual(resolveVenireCarouselWeights("multiBrowse", 900, 4, 0), [5, 3, 2], "multiBrowse wide");
        assertEqual(
          resolveVenireCarouselSlots("centered", 800, 4, 1, false),
          [
            { index: 0, weight: 1, isFocused: false },
            { index: 1, weight: 8, isFocused: true },
            { index: 2, weight: 1, isFocused: false },
          ],
          "centered interior slots",
        );
      },
    ],
  ];

  let passed = 0;
  for (const [name, fn] of cases) {
    fn();
    passed++;
    void name;
  }
  return { passed, total: cases.length };
}
