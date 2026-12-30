import { describe, expect, test } from "nsh/test";
import {
  chunkMeIntoColumns,
  resolveMeFallbackGradients,
  resolveMeGridColumns,
  resolveMeSafeAreaTop,
  truncateMeLabel,
  type MeGradientPalette,
} from "./me_card_helpers.ts";

const SAMPLE_PALETTE: MeGradientPalette = {
  primaryContainer: "primaryContainerToken",
  secondaryContainer: "secondaryContainerToken",
  tertiaryContainer: "tertiaryContainerToken",
  surfaceContainerLow: "surfaceContainerLowToken",
  surfaceContainer: "surfaceContainerToken",
  surfaceContainerHigh: "surfaceContainerHighToken",
  surfaceContainerHighest: "surfaceContainerHighestToken",
};

describe("resolveMeFallbackGradients", () => {
  test("returns 6 semantic gradient pairs in stable order", () => {
    const result = resolveMeFallbackGradients(SAMPLE_PALETTE);
    expect(result).toEqual([
      ["primaryContainerToken", "surfaceContainerLowToken"],
      ["secondaryContainerToken", "surfaceContainerToken"],
      ["tertiaryContainerToken", "surfaceContainerLowToken"],
      ["surfaceContainerHighestToken", "surfaceContainerToken"],
      ["surfaceContainerHighToken", "surfaceContainerLowToken"],
      ["primaryContainerToken", "surfaceContainerHighToken"],
    ]);
  });

  test("preserves empty strings without substituting hardcoded colors", () => {
    const emptyPalette: MeGradientPalette = {
      primaryContainer: "",
      secondaryContainer: "",
      tertiaryContainer: "",
      surfaceContainerLow: "",
      surfaceContainer: "",
      surfaceContainerHigh: "",
      surfaceContainerHighest: "",
    };
    const result = resolveMeFallbackGradients(emptyPalette);
    expect(result.length).toBe(6);
    expect(result).toEqual([
      ["", ""],
      ["", ""],
      ["", ""],
      ["", ""],
      ["", ""],
      ["", ""],
    ]);
  });

  test("returns a fresh array on each call", () => {
    const first = resolveMeFallbackGradients(SAMPLE_PALETTE);
    const second = resolveMeFallbackGradients(SAMPLE_PALETTE);
    expect(first).toEqual(second);
    expect(first === second).toBe(false);
  });
});

describe("truncateMeLabel", () => {
  test("returns string unchanged when within or equal to maxChars", () => {
    expect(truncateMeLabel("tags", 10)).toBe("tags");
    expect(truncateMeLabel("hello", 5)).toBe("hello");
    expect(truncateMeLabel("", 5)).toBe("");
    expect(truncateMeLabel("", 0)).toBe("");
  });

  test("truncates long ASCII strings with trailing ellipsis", () => {
    expect(truncateMeLabel("abcdef", 4)).toBe("abc…");
    expect(truncateMeLabel("favorites", 5)).toBe("favo…");
  });

  test("handles Unicode surrogate pairs and CJK characters safely", () => {
    expect(truncateMeLabel("😀😃😄😁", 3)).toBe("😀😃…");
    expect(truncateMeLabel("😀😃😄", 3)).toBe("😀😃😄");
    expect(truncateMeLabel("你好世界测试", 4)).toBe("你好世…");
  });

  test("guards maxChars <= 1 by keeping at least one code point before ellipsis", () => {
    expect(truncateMeLabel("abc", 1)).toBe("a…");
    expect(truncateMeLabel("abc", 0)).toBe("a…");
    expect(truncateMeLabel("abc", -5)).toBe("a…");
    expect(truncateMeLabel("a", 1)).toBe("a");
    expect(truncateMeLabel("a", 0)).toBe("a…");
    expect(truncateMeLabel("😀😃", 1)).toBe("😀…");
  });
});

describe("resolveMeSafeAreaTop", () => {
  test("computes top padding from numeric safe area values", () => {
    expect(resolveMeSafeAreaTop(44, 16, 8)).toBe(52);
    expect(resolveMeSafeAreaTop(8, 24, 8)).toBe(24);
  });

  test("supports lazy getter function", () => {
    expect(resolveMeSafeAreaTop(() => 47, 20, 4)).toBe(51);
    expect(resolveMeSafeAreaTop(() => 0, 20, 4)).toBe(20);
  });

  test("clamps undefined, zero, negative, and non-finite values to 0", () => {
    expect(resolveMeSafeAreaTop(undefined, 16, 6)).toBe(16);
    expect(resolveMeSafeAreaTop(0, 12, 16)).toBe(16);
    expect(resolveMeSafeAreaTop(-20, 12, 6)).toBe(12);
    expect(resolveMeSafeAreaTop(Number.NaN, 12, 6)).toBe(12);
    expect(resolveMeSafeAreaTop(Number.POSITIVE_INFINITY, 12, 6)).toBe(12);
    expect(resolveMeSafeAreaTop(Number.NEGATIVE_INFINITY, 12, 6)).toBe(12);
    expect(resolveMeSafeAreaTop(() => Number.NaN, 10, 14)).toBe(14);
    expect(resolveMeSafeAreaTop(() => -10, 10, 14)).toBe(14);
  });
});

describe("resolveMeGridColumns", () => {
  test("always returns 2 columns when isCompact is true", () => {
    expect(resolveMeGridColumns(390, true)).toBe(2);
    expect(resolveMeGridColumns(660, true)).toBe(2);
    expect(resolveMeGridColumns(820, true)).toBe(2);
    expect(resolveMeGridColumns(1440, true)).toBe(2);
  });

  test("scales columns across breakpoint boundaries when not compact", () => {
    expect(resolveMeGridColumns(320, false)).toBe(2);
    expect(resolveMeGridColumns(479, false)).toBe(2);
    expect(resolveMeGridColumns(480, false)).toBe(3);
    expect(resolveMeGridColumns(659, false)).toBe(3);
    expect(resolveMeGridColumns(660, false)).toBe(4);
    expect(resolveMeGridColumns(819, false)).toBe(4);
    expect(resolveMeGridColumns(820, false)).toBe(5);
    expect(resolveMeGridColumns(1440, false)).toBe(5);
  });

  test("falls back to 390px (2 columns) for invalid or non-positive widths", () => {
    expect(resolveMeGridColumns(0, false)).toBe(2);
    expect(resolveMeGridColumns(-120, false)).toBe(2);
    expect(resolveMeGridColumns(Number.NaN, false)).toBe(2);
    expect(resolveMeGridColumns(Number.POSITIVE_INFINITY, false)).toBe(2);
    expect(resolveMeGridColumns(Number.NEGATIVE_INFINITY, false)).toBe(2);
  });
});

describe("chunkMeIntoColumns", () => {
  test("distributes items round-robin across requested columns", () => {
    expect(chunkMeIntoColumns(["a", "b", "c", "d", "e"], 3)).toEqual([
      ["a", "d"],
      ["b", "e"],
      ["c"],
    ]);
  });

  test("returns empty column arrays when input is empty", () => {
    expect(chunkMeIntoColumns([], 3)).toEqual([[], [], []]);
    expect(chunkMeIntoColumns([], 1)).toEqual([[]]);
  });

  test("clamps column count into [1, 6] and floors decimals", () => {
    expect(chunkMeIntoColumns([1, 2, 3], 0)).toEqual([[1, 2, 3]]);
    expect(chunkMeIntoColumns([1, 2, 3], -4)).toEqual([[1, 2, 3]]);
    expect(chunkMeIntoColumns([1, 2, 3], Number.NaN)).toEqual([[1, 2, 3]]);
    expect(chunkMeIntoColumns([1, 2, 3], Number.POSITIVE_INFINITY)).toEqual([[1, 2, 3]]);
    expect(chunkMeIntoColumns([1, 2, 3], Number.NEGATIVE_INFINITY)).toEqual([[1, 2, 3]]);
    expect(chunkMeIntoColumns([1, 2, 3, 4], 2.9)).toEqual([
      [1, 3],
      [2, 4],
    ]);
    expect(chunkMeIntoColumns([1, 2, 3], 0.9)).toEqual([[1, 2, 3]]);
    expect(chunkMeIntoColumns([1, 2, 3, 4, 5, 6, 7], 10)).toEqual([
      [1, 7],
      [2],
      [3],
      [4],
      [5],
      [6],
    ]);
  });

  test("preserves item values including null and undefined", () => {
    expect(chunkMeIntoColumns([null, undefined, 0, ""], 2)).toEqual([
      [null, 0],
      [undefined, ""],
    ]);
  });
});
