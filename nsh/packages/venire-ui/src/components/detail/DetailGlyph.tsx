/**
 * Bento detail icon helper backed 1:1 by `VenireGlyph` & Flutter `AppGlyphs`.
 */

import { VenireGlyph, type VenireGlyphName } from "../icons/VenireGlyph";

export type DetailGlyphName =
  | "back"
  | "check"
  | "chevronUp"
  | "chevronDown"
  | "chevronRight"
  | "download"
  | "maximize"
  | "heart"
  | "heartFilled"
  | "layers"
  | "sparkle"
  | "translate"
  | "openExternal"
  | "book"
  | "openBook"
  | "clock"
  | "bookmark"
  | "bookmarkFilled"
  | "refresh"
  | "close";

export function DetailGlyph(props: {
  name: DetailGlyphName;
  size?: number;
  color: () => string;
}) {
  return (
    <VenireGlyph
      name={props.name as VenireGlyphName}
      size={props.size ?? 16}
      color={props.color}
    />
  );
}
