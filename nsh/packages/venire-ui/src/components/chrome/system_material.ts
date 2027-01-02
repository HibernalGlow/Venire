import { computed, context } from "nsh";
import { rgbaColor } from "../sidebar/sidebar_theme";

export const MATERIAL_ZONES = ["window", "sidebar", "content", "canvas", "inspector", "overlay"] as const;
export type MaterialZone = typeof MATERIAL_ZONES[number];

// A single window backdrop sits behind the page. Only the owner of a region
// paints its tint. Nested hosts must let that color through.
export function materialSurfaces(read: (zone: MaterialZone) => number | null, fused = () => false) {
  const values = Object.fromEntries(MATERIAL_ZONES.map(zone =>
    [zone, computed(() => read(zone))])) as Record<MaterialZone, () => number | null>;
  const active = (zone: MaterialZone) => values[zone]() !== null;
  // A configured zone at 100% still needs an opaque backing at clipped edges.
  const opacity = (zone: MaterialZone) => values[zone]() ?? 100;
  const translucent = (zone: MaterialZone) => opacity(zone) < 100;
  const splitDetail = () => translucent("canvas") || translucent("inspector");
  const splitHeader = () => fused() && (translucent("window") || translucent("content"));
  return {
    active, translucent, splitDetail, splitHeader,
    // The native split handle occupies its own pixel outside both panels.
    // Window and sidebar materials must not punch through that pixel.
    divider(color: string) {
      const alpha = Math.max(opacity("content"), opacity("canvas"), opacity("inspector"));
      return alpha >= 100 ? color : rgbaColor(color, alpha / 100);
    },
    opacity,
    paint(zone: MaterialZone, color: string) {
      return translucent(zone) ? rgbaColor(color, opacity(zone) / 100) : color;
    },
    content: (color: string) => translucent("content") || splitHeader() ? "transparent" : color,
    detail: (color: string) => splitDetail() ? "transparent" : color,
  };
}

export const SystemMaterial = context(materialSurfaces(() => null));
