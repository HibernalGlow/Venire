import { expect, test } from "nsh/test";
import { AppGlyphs, type VenireGlyphName } from "../icons/VenireGlyph";
import { resolveVenireGlyph } from "../icons/drawVenireGlyph";
import { DetailGlyph, type DetailGlyphName } from "./DetailGlyph";

const DETAIL_GLYPH_NAMES = [
  "back",
  "check",
  "chevronUp",
  "chevronDown",
  "chevronRight",
  "download",
  "maximize",
  "heart",
  "heartFilled",
  "layers",
  "sparkle",
  "translate",
  "openExternal",
  "book",
  "openBook",
  "clock",
  "bookmark",
  "bookmarkFilled",
  "refresh",
  "close",
] as const satisfies readonly DetailGlyphName[];

// Compile-time guard: every DetailGlyphName must be listed and assignable to VenireGlyphName.
type _MissingDetailGlyphNames = Exclude<
  DetailGlyphName,
  (typeof DETAIL_GLYPH_NAMES)[number]
>;
const _allNamesCovered: _MissingDetailGlyphNames extends never ? true : never =
  true;
const _allAssignableToVenireGlyph: readonly VenireGlyphName[] =
  DETAIL_GLYPH_NAMES;

const FILLED_DETAIL_GLYPHS = new Set<DetailGlyphName>([
  "heartFilled",
  "bookmarkFilled",
]);

test("DETAIL_GLYPH_NAMES enumerates all 20 unique DetailGlyphName values", () => {
  expect(_allNamesCovered).toBe(true);
  expect(_allAssignableToVenireGlyph.length).toBe(20);
  expect(DETAIL_GLYPH_NAMES.length).toBe(20);
  expect(new Set(DETAIL_GLYPH_NAMES).size).toBe(20);
});

test("every DetailGlyphName resolves to a valid non-dot AppGlyphs entry", () => {
  for (const name of DETAIL_GLYPH_NAMES) {
    const resolved = resolveVenireGlyph(name);
    expect(resolved.glyph).not.toBe(AppGlyphs.dot);
    expect(Array.isArray(resolved.glyph.shapes)).toBe(true);
    expect(resolved.glyph.shapes.length).toBeGreaterThan(0);
    expect(resolved.defaultFill).toBe(FILLED_DETAIL_GLYPHS.has(name) ? 1 : 0);
  }
});

test("DetailGlyphName aliases map to their canonical AppGlyphs geometry", () => {
  expect(resolveVenireGlyph("back").glyph).toBe(AppGlyphs.chevronBack);
  expect(resolveVenireGlyph("chevronRight").glyph).toBe(
    AppGlyphs.chevronForward,
  );
  expect(resolveVenireGlyph("maximize").glyph).toBe(AppGlyphs.openInFull);
  expect(resolveVenireGlyph("heartFilled").glyph).toBe(AppGlyphs.heart);
  expect(resolveVenireGlyph("heartFilled").defaultFill).toBe(1);
  expect(resolveVenireGlyph("bookmarkFilled").glyph).toBe(AppGlyphs.bookmark);
  expect(resolveVenireGlyph("bookmarkFilled").defaultFill).toBe(1);
  expect(resolveVenireGlyph("clock").glyph).toBe(AppGlyphs.clock);
});

test("DetailGlyph defaults size to 16 and forwards color getter to VenireGlyph", () => {
  expect(typeof DetailGlyph).toBe("function");
  const src = DetailGlyph.toString();
  expect(src).toContain("VenireGlyph");
  expect(src).toContain("props.size");
  expect(src).toContain("16");
  expect(src).toContain("props.color");
  expect(src).not.toContain("props.color()");
});
