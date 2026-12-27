/**
 * Atomic 1:1 port of `_SidebarRowButton` + `_DestinationRowContent` +
 * `_VenireSelectionIndicator` + `VenireNavigationHighlight`
 * (`venire_sidebar_rows.dart` & `venire_navigation_highlight.dart`).
 */

import { Canvas, Text, View } from "nsh";
import { traceM3EShapePath } from "../icons/M3EShapes";
import { VenireGlyph, type VenireGlyphName } from "../icons/VenireGlyph";
import {
  VenireNavigationMark,
  type EnergyFamilyColors,
  type VenireNavigationLayersSpec,
} from "./VenireNavigationMark";

export const ENERGY_FAMILIES = {
  blue: {
    basePlane: "#081C3E",
    midColor: "#1A73E8",
    topColor: "#4285F4",
    highlightColor: "#8AB4F8",
  },
  violet: {
    basePlane: "#20123A",
    midColor: "#7C4DFF",
    topColor: "#9C6CFF",
    highlightColor: "#D1B3FF",
  },
  teal: {
    basePlane: "#0B2926",
    midColor: "#00A896",
    topColor: "#26C6B2",
    highlightColor: "#80E5D9",
  },
  amber: {
    basePlane: "#2E2105",
    midColor: "#F29900",
    topColor: "#FBBC04",
    highlightColor: "#FDE293",
  },
  red: {
    basePlane: "#331014",
    midColor: "#D93025",
    topColor: "#EA4335",
    highlightColor: "#F6AEA9",
  },
  cyan: {
    basePlane: "#082530",
    midColor: "#00ACC1",
    topColor: "#24C1E0",
    highlightColor: "#84E2F2",
  },
} as const satisfies Record<string, EnergyFamilyColors>;

export type EnergyFamilyName = keyof typeof ENERGY_FAMILIES;

function parseHex(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

function rgba(hex: string, alpha: number): string {
  const [r, g, b] = parseHex(hex);
  return `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
}

function lerpHex(a: string, b: string, t: number): string {
  const [ar, ag, ab] = parseHex(a);
  const [br, bg, bb] = parseHex(b);
  const r = Math.round(ar + (br - ar) * t);
  const g = Math.round(ag + (bg - ag) * t);
  const bl = Math.round(ab + (bb - ab) * t);
  return `rgb(${r},${g},${bl})`;
}

function rgbaRgb(rgbOrHex: string, alpha: number): string {
  if (rgbOrHex.startsWith("#")) return rgba(rgbOrHex, alpha);
  const m = rgbOrHex.match(/\d+/g);
  if (!m) return `rgba(66,133,244,${alpha.toFixed(3)})`;
  return `rgba(${m[0]},${m[1]},${m[2]},${alpha.toFixed(3)})`;
}

export function VenireSidebarNavItem(props: {
  glyph: VenireGlyphName;
  label: string;
  family: EnergyFamilyName;
  selected: () => boolean;
  progress: () => number;
  isDark: () => boolean;
  layers?: () => VenireNavigationLayersSpec | undefined;
  layeredIcon?: () => boolean;
  onPress: () => void;
}) {
  const fam = ENERGY_FAMILIES[props.family];
  const labelOpacity = () => Math.max(0, Math.min(1, (props.progress() - 0.4) / 0.6));
  const showLabel = () => labelOpacity() > 0.01;
  const rowWidth = () => Math.round(40 + (196 - 40) * props.progress());

  const iconColor = () => {
    if (!props.selected()) return props.isDark() ? "#9A9EA6" : "#5B606B";
    const fg = props.isDark() ? "#F2F3F5" : "#131518";
    const base = props.isDark() ? fam.midColor : fam.topColor;
    return lerpHex(base, fg, props.isDark() ? 0.22 : 0.34);
  };

  return (
    <View class="px-[12px] py-[2px]">
      <View
        role="button"
        onPress={props.onPress}
        class="relative h-[40px] rounded-[14px] flex-row items-center overflow-hidden"
      >
        {/* Energy selectionWash + optional VenireNavigationHighlight clipped to rounded-[14px] */}
        {props.selected() ? (
          <Canvas
            class="absolute inset-0"
            draw={(ctx: any, sz: { width: number; height: number }) => {
              const w = sz.width;
              const h = sz.height;
              const dark = props.isDark();
              const fg = dark ? "#F2F3F5" : "#131518";
              const r = 14;

              ctx.save();
              ctx.beginPath();
              ctx.roundRect(0, 0, w, h, r);
              ctx.clip();

              // 1. Energy 3-stop selectionWash gradient
              const grad = ctx.createLinearGradient(0, 0, w, 0);
              grad.addColorStop(0, rgba(fam.topColor, dark ? 0.2 : 0.13));
              grad.addColorStop(0.55, rgba(fam.highlightColor, dark ? 0.09 : 0.06));
              grad.addColorStop(1, rgba(fg, 0.035));
              ctx.fillStyle = grad;
              ctx.fillRect(0, 0, w, h);

              // 2. VenireNavigationHighlight (Background shapes + Overlap)
              const lyr = props.layers?.();
              if (lyr) {
                const span = Math.min(w, h * 2.1);
                const overlap = lyr.overlap ? 1.0 : 0.0;
                const tint = fam.midColor;
                const rearTint = lerpHex(tint, "#FFFFFF", 0.26);
                const faceTint = tint;

                const drawSil = (
                  kind: typeof lyr.back,
                  color: string,
                  opacity: number,
                  xFrac: number,
                  yFrac: number,
                  sw: number,
                  sh: number,
                  rot: number,
                ) => {
                  ctx.save();
                  ctx.translate(w - span * xFrac, h * yFrac);
                  ctx.rotate(rot);
                  ctx.scale(sw, sh);
                  ctx.translate(-0.5, -0.5);
                  traceM3EShapePath(ctx, kind);
                  ctx.fillStyle = rgbaRgb(color, opacity);
                  ctx.fill();
                  ctx.restore();
                };

                // Back silhouette
                const backColor = overlap > 0 ? rearTint : faceTint;
                drawSil(
                  lyr.back,
                  backColor,
                  0.25 - overlap * 0.09,
                  0.24 + overlap * 0.14,
                  0.73,
                  span * 0.62,
                  h * 1.06,
                  -0.17,
                );

                // Front overlapping silhouette when overlap == true
                if (overlap > 0) {
                  drawSil(
                    lyr.front,
                    faceTint,
                    0.21 * overlap,
                    0.13,
                    0.69,
                    span * 0.54,
                    h * 1.08,
                    0.2,
                  );
                }
              }

              // 3. Left 3x16 Energy selection indicator pill
              ctx.fillStyle = fam.topColor;
              ctx.beginPath();
              ctx.roundRect(0, (h - 16) / 2, 3, 16, 1.5);
              ctx.fill();

              ctx.restore();
            }}
          />
        ) : null}

        {/* Foreground row content: iconInset=8px, icon=24px, labelGap=12px */}
        <View class="flex-row items-center pl-[8px] pr-[12px]">
          {props.layeredIcon?.() && props.layers?.() ? (
            <VenireNavigationMark
              layers={props.layers()!}
              family={fam}
              glyph={props.glyph}
              selected={props.selected}
              isDark={props.isDark}
              size={24}
            />
          ) : (
            <VenireGlyph name={props.glyph} size={24} color={iconColor} />
          )}

          {showLabel() ? (
            <View style={{ opacity: labelOpacity() }}>
              <Text
                class={`pl-[12px] text-[14px] ${
                  props.selected() ? "font-bold" : "font-medium"
                } ${props.isDark() ? "text-[#F2F3F5]" : "text-[#131518]"}`}
              >
                {props.label}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}
