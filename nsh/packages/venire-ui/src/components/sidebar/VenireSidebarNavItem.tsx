/**
 * Atomic 1:1 port of `_SidebarRowButton` + `_DestinationRowContent` +
 * `_VenireSelectionIndicator` + `VenireNavigationHighlight`.
 * Supports both EnergyUI (`energy`) and Material 3 Expressive (`calm_m3e`).
 */

import { Canvas, Text, View } from "nsh";
import type { VenireThemeMode } from "../../tokens/venire_theme";
import { traceM3EShapePath } from "../icons/M3EShapes";
import { VenireGlyph, type VenireGlyphName } from "../icons/VenireGlyph";
import {
  VenireNavigationMark,
  type EnergyFamilyColors,
  type VenireNavigationLayersSpec,
} from "./VenireNavigationMark";

export const ENERGY_FAMILIES = {
  blue: {
    basePlane: "#B5DCFF",
    midColor: "#3396FF",
    topColor: "#006AFF",
    highlightColor: "#8EA8FF",
  },
  violet: {
    basePlane: "#C5CEFF",
    midColor: "#7B82FF",
    topColor: "#5A5BFF",
    highlightColor: "#AAB8FF",
  },
  green: {
    basePlane: "#00D676",
    midColor: "#00C968",
    topColor: "#00AD44",
    highlightColor: "#42E6D6",
  },
  teal: {
    basePlane: "#00D676",
    midColor: "#00C968",
    topColor: "#00AD44",
    highlightColor: "#42E6D6",
  },
  amber: {
    basePlane: "#FF9800",
    midColor: "#FFC926",
    topColor: "#FFA800",
    highlightColor: "#FFB8E6",
  },
  yellow: {
    basePlane: "#FF9800",
    midColor: "#FFC926",
    topColor: "#FFA800",
    highlightColor: "#FFB8E6",
  },
  red: {
    basePlane: "#FFB8D8",
    midColor: "#FF3E6C",
    topColor: "#FF1F3A",
    highlightColor: "#FF68A8",
  },
  cyan: {
    basePlane: "#B3F4FF",
    midColor: "#2CC8FF",
    topColor: "#009CEB",
    highlightColor: "#7AF2FF",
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
  themeMode?: () => VenireThemeMode;
  layers?: () => VenireNavigationLayersSpec | undefined;
  layeredIcon?: () => boolean;
  onPress: () => void;
}) {
  const isCalm = () => (props.themeMode ? props.themeMode() === "calm_m3e" : false);
  const fam = ENERGY_FAMILIES[props.family];
  const labelOpacity = () => Math.max(0, Math.min(1, (props.progress() - 0.4) / 0.6));
  const showLabel = () => labelOpacity() > 0.01;
  const opPct = () => Math.round(labelOpacity() * 100);

  const iconColor = () => {
    const dark = props.isDark();
    if (isCalm()) {
      if (!props.selected()) return dark ? "#C4C8BA" : "#44483E";
      return dark ? "#DDEAC9" : "#161E0C";
    }
    if (!props.selected()) return dark ? "#9A9EA6" : "#5B606B";
    const fg = dark ? "#F2F3F5" : "#131518";
    const base = dark ? fam.midColor : fam.topColor;
    return lerpHex(base, fg, dark ? 0.22 : 0.34);
  };

  const labelColorClass = () => {
    const dark = props.isDark();
    if (isCalm()) {
      if (props.selected()) return dark ? "text-[#DDEAC9]" : "text-[#161E0C]";
      return dark ? "text-[#E2E3D8]" : "text-[#191D16]";
    }
    return dark ? "text-[#F2F3F5]" : "text-[#131518]";
  };

  return (
    <View class="px-[12px] py-[2px]">
      <View
        role="button"
        accessibilityLabel={props.label}
        onPress={props.onPress}
        class={`relative h-[40px] flex-row items-center ${isCalm() ? "rounded-full" : "rounded-[14px]"}`}
      >
        {props.selected() ? (
          <Canvas
            class="absolute inset-0"
            draw={(ctx: any, sz: { width: number; height: number }) => {
              const w = sz.width;
              const h = sz.height;
              const dark = props.isDark();
              const calm = isCalm();
              const fg = dark ? "#F2F3F5" : "#131518";

              ctx.save();
              ctx.beginPath();
              ctx.roundRect(0, 0, w, h, calm ? h / 2 : 14);
              ctx.clip();

              if (calm) {
                // M3E Expressive flat tonal secondaryContainer pill indicator (`ptiloSage`)
                ctx.fillStyle = dark ? "#414B35" : "#DDEAC9";
                ctx.fillRect(0, 0, w, h);
              } else {
                // Energy 3-stop selectionWash gradient
                const grad = ctx.createLinearGradient(0, 0, w, 0);
                grad.addColorStop(0, rgba(fam.topColor, dark ? 0.2 : 0.13));
                grad.addColorStop(0.55, rgba(fam.highlightColor, dark ? 0.09 : 0.06));
                grad.addColorStop(1, rgba(fg, 0.035));
                ctx.fillStyle = grad;
                ctx.fillRect(0, 0, w, h);
              }

              // VenireNavigationHighlight (Background shapes + Overlap)
              const lyr = props.layers?.();
              if (lyr) {
                const span = Math.min(w, h * 2.1);
                const overlap = lyr.overlap ? 1.0 : 0.0;
                const tint = calm ? (dark ? "#ACD28B" : "#47672E") : fam.midColor;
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

                drawSil(
                  lyr.back,
                  overlap > 0 ? rearTint : faceTint,
                  0.25 - overlap * 0.09,
                  0.24 + overlap * 0.14,
                  0.73,
                  span * 0.62,
                  h * 1.06,
                  -0.17,
                );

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

              if (!calm) {
                // Left 3x16 Energy selection indicator pill (Energy mode only)
                ctx.fillStyle = fam.topColor;
                ctx.beginPath();
                ctx.roundRect(0, (h - 16) / 2, 3, 16, 1.5);
                ctx.fill();
              }

              ctx.restore();
            }}
          />
        ) : null}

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
            <View class={`opacity-[${opPct()}%]`}>
              <Text
                class={`pl-[12px] text-[14px] ${
                  props.selected() ? "font-bold" : "font-medium"
                } ${labelColorClass()}`}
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
