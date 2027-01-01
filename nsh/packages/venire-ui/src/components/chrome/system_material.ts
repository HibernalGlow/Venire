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
  const splitDetail = () => active("canvas") || active("inspector");
  const splitHeader = () => fused() && (active("window") || active("content"));
  return {
    active, splitDetail, splitHeader,
    opacity: (zone: MaterialZone) => values[zone]() ?? 100,
    paint(zone: MaterialZone, color: string) {
      const opacity = values[zone]();
      return opacity === null || opacity >= 100 ? color : rgbaColor(color, opacity / 100);
    },
    content: (color: string) => active("content") || splitHeader() ? "transparent" : color,
    detail: (color: string) => splitDetail() ? "transparent" : color,
  };
}

export const SystemMaterial = context(materialSurfaces(() => null));
