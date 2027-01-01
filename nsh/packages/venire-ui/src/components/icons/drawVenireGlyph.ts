/**
 * Shared 24×24 vector glyph renderer for `@venire/ui` components (`chrome/`,
 * `search_workspace/`, `icons/`).
 *
 * Powered 1:1 by Flutter's `Glyph` / `GlyphPainter` / `AppGlyphs` port.
 * All legacy `SharedGlyphName` aliases resolve directly to exact Flutter
 * `AppGlyphs` geometry with zero hand-coded path approximations.
 */

import type { CanvasRenderingContext2D } from "nsh";
import { AppGlyphs, type AppGlyphKey } from "./app_glyphs";
import type { Glyph } from "./glyph";
import { paintGlyph, type PaintGlyphOptions } from "./glyph_painter";

export type SharedGlyphName =
  | AppGlyphKey
  | "user"
  | "person"
  | "plus"
  | "list"
  | "tag"
  | "tune"
  | "hub"
  | "dedupe"
  | "sidebar"
  | "back"
  | "chevronRight"
  | "maximize"
  | "heartFilled"
  | "bookmarkFilled";

/** Resolve any `VenireGlyph` / `SharedGlyphName` / `AppGlyphKey` to its exact Flutter `Glyph`. */
export function resolveVenireGlyph(
  name: SharedGlyphName | Glyph,
): { glyph: Glyph; defaultFill: number } {
  if (typeof name !== "string") {
    if (name && typeof name === "object" && "shapes" in name) {
      return { glyph: name, defaultFill: 0 };
    }
    return { glyph: AppGlyphs.dot, defaultFill: 0 };
  }
  switch (name) {
    case "user":
    case "person":
      return { glyph: AppGlyphs.account, defaultFill: 0 };
    case "plus":
      return { glyph: AppGlyphs.add, defaultFill: 0 };
    case "list":
      return { glyph: AppGlyphs.menu, defaultFill: 0 };
    case "tag":
      return { glyph: AppGlyphs.sell, defaultFill: 0 };
    case "tune":
      return { glyph: AppGlyphs.sliders, defaultFill: 0 };
    case "hub":
      return { glyph: AppGlyphs.connections, defaultFill: 0 };
    case "dedupe":
      return { glyph: AppGlyphs.copy, defaultFill: 0 };
    case "sidebar":
      return { glyph: AppGlyphs.sidebar(0), defaultFill: 0 };
    case "back":
      return { glyph: AppGlyphs.chevronBack, defaultFill: 0 };
    case "chevronRight":
      return { glyph: AppGlyphs.chevronForward, defaultFill: 0 };
    case "maximize":
      return { glyph: AppGlyphs.openInFull, defaultFill: 0 };
    case "heartFilled":
      return { glyph: AppGlyphs.heart, defaultFill: 1 };
    case "bookmarkFilled":
      return { glyph: AppGlyphs.bookmark, defaultFill: 1 };
    default: {
      const glyph = (AppGlyphs as Record<string, unknown>)[name];
      if (glyph && typeof glyph === "object" && "shapes" in glyph) {
        return { glyph: glyph as Glyph, defaultFill: 0 };
      }
      return { glyph: AppGlyphs.dot, defaultFill: 0 };
    }
  }
}

/** Draw exact Flutter `AppGlyphs` vector glyph centered at `(cxCenter, cyCenter)`. */
export function drawVenireGlyph(
  cx: CanvasRenderingContext2D,
  name: SharedGlyphName | Glyph,
  cxCenter: number,
  cyCenter: number,
  iconSize: number,
  color: string,
  filled = false,
  options?: Pick<PaintGlyphOptions, "isolated" | "cutoutColor" | "fill">,
): void {
  const { glyph, defaultFill } = resolveVenireGlyph(name);
  const fill = options?.fill ?? (filled ? 1 : defaultFill);
  paintGlyph(cx, glyph, iconSize, color, {
    cx: cxCenter,
    cy: cyCenter,
    fill,
    isolated: options?.isolated ?? false,
    cutoutColor: options?.cutoutColor,
  });
}
