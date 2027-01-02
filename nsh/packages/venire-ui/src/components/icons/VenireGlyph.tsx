/**
 * Atomic `<Canvas>` vector icon renderer matching Flutter `AppGlyphs` &
 * `GlyphPainter` (`24×24` grid, strokeWidth `1.8`, full fill/cutout support).
 */

import { Canvas } from "nsh";
import { AppGlyphs, type AppGlyphKey } from "./app_glyphs";
import { resolveVenireGlyph, type SharedGlyphName } from "./drawVenireGlyph";
import type { Glyph } from "./glyph";
import { paintGlyph } from "./glyph_painter";

export { AppGlyphs, type AppGlyphKey };
export type VenireGlyphName = SharedGlyphName;

export function VenireGlyph(props: {
  name: VenireGlyphName | Glyph;
  color: string | (() => string);
  size?: number;
  /** Fill progress in `[0, 1]` (0 = outline, 1 = filled with detail cutout). */
  fill?: number | (() => number);
  /** Convenience boolean shorthand for `fill = 1` / `0`. */
  filled?: boolean | (() => boolean);
}) {
  const dim = props.size ?? 24;
  return (
    <Canvas
      class={`w-[${dim}px] h-[${dim}px]`}
      draw={(cx, size) => {
        const s = Math.min(size.width, size.height);
        const col = typeof props.color === "function" ? props.color() : props.color;
        const { glyph, defaultFill } = resolveVenireGlyph(props.name);
        let fill = defaultFill;
        if (props.fill !== undefined) {
          fill = typeof props.fill === "function" ? props.fill() : props.fill;
        } else if (props.filled !== undefined) {
          const isFilled =
            typeof props.filled === "function" ? props.filled() : props.filled;
          fill = isFilled ? 1 : 0;
        }
        paintGlyph(cx, glyph, s, col, {
          cx: size.width / 2,
          cy: size.height / 2,
          fill,
          isolated: true,
        });
      }}
    />
  );
}
