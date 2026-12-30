/**
 * Atomic 1:1 port of `_SidebarRowButton` + `_DestinationRowContent` +
 * `_VenireSelectionIndicator` + `VenireNavigationHighlight`.
 * Supports both EnergyUI (`energy`) and Material 3 Expressive (`calm_m3e`).
 */

import { Canvas, Text, View } from "nsh";
import type { VenireThemeMode } from "../../tokens/venire_theme";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { traceM3EShapePath } from "../icons/M3EShapes";
import { VenireGlyph, type VenireGlyphName } from "../icons/VenireGlyph";
import {
  lerpColorCss,
  resolveSidebarPalette,
  rgbaColor,
} from "./sidebar_theme";
import { VENIRE_ENERGY_HUE_PAIRS } from "../../tokens/venire_theme";
import {
  VenireNavigationMark,
  type EnergyFamilyColors,
  type VenireNavigationLayersSpec,
} from "./VenireNavigationMark";

export const ENERGY_FAMILIES = {
  blue: {
    basePlane: "#B5DCFF",
    midColor: VENIRE_ENERGY_HUE_PAIRS.blue.core,
    topColor: "#006AFF",
    highlightColor: VENIRE_ENERGY_HUE_PAIRS.blue.soft,
  },
  violet: {
    basePlane: "#C5CEFF",
    midColor: "#7B82FF",
    topColor: "#5A5BFF",
    highlightColor: "#AAB8FF",
  },
  green: {
    basePlane: "#00D676",
    midColor: VENIRE_ENERGY_HUE_PAIRS.green.core,
    topColor: "#00AD44",
    highlightColor: VENIRE_ENERGY_HUE_PAIRS.green.shifted,
  },
  teal: {
    basePlane: "#00D676",
    midColor: VENIRE_ENERGY_HUE_PAIRS.green.core,
    topColor: "#00AD44",
    highlightColor: VENIRE_ENERGY_HUE_PAIRS.green.shifted,
  },
  amber: {
    basePlane: "#FF9800",
    midColor: VENIRE_ENERGY_HUE_PAIRS.yellow.core,
    topColor: "#FFA800",
    highlightColor: VENIRE_ENERGY_HUE_PAIRS.yellow.shifted,
  },
  yellow: {
    basePlane: "#FF9800",
    midColor: VENIRE_ENERGY_HUE_PAIRS.yellow.core,
    topColor: "#FFA800",
    highlightColor: VENIRE_ENERGY_HUE_PAIRS.yellow.shifted,
  },
  red: {
    basePlane: "#FFB8D8",
    midColor: VENIRE_ENERGY_HUE_PAIRS.red.core,
    topColor: "#FF1F3A",
    highlightColor: VENIRE_ENERGY_HUE_PAIRS.red.shifted,
  },
  cyan: {
    basePlane: "#B3F4FF",
    midColor: VENIRE_ENERGY_HUE_PAIRS.blue.shifted,
    topColor: "#009CEB",
    highlightColor: "#7AF2FF",
  },
} as const satisfies Record<string, EnergyFamilyColors>;

export type EnergyFamilyName = keyof typeof ENERGY_FAMILIES;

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
  const theme = useVenireExpressiveTheme();
  const isCalm = () => (props.themeMode ? props.themeMode() === "calm_m3e" : false);
  const palette = () => resolveSidebarPalette(isCalm(), props.isDark(), theme());
  const fam = ENERGY_FAMILIES[props.family];
  const labelOpacity = () => Math.max(0, Math.min(1, (props.progress() - 0.4) / 0.6));
  const showLabel = () => labelOpacity() > 0.01;

  const iconColor = () => {
    const p = palette();
    const dark = props.isDark();
    if (isCalm()) {
      return props.selected() ? p.onSecondaryContainer : p.onSurfaceVariant;
    }
    if (!props.selected()) return p.onSurfaceVariant;
    const base = dark ? fam.midColor : fam.topColor;
    return lerpColorCss(base, p.onSurface, dark ? 0.22 : 0.34);
  };

  const labelColor = () => {
    const p = palette();
    if (isCalm()) {
      return props.selected() ? p.onSecondaryContainer : p.onSurface;
    }
    return p.onSurface;
  };

  return (
    <View class="px-[12px] py-[2px]">
      <View
        role="button"
        accessibilityLabel={props.label}
        accessibilityState={{ selected: props.selected() }}
        onPress={props.onPress}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            props.onPress();
          }
        }}
        class={`relative h-[40px] flex-row items-center overflow-hidden min-w-0 ${isCalm() ? "rounded-full" : "rounded-[14px]"}`}
      >
        {props.selected() ? (
          <Canvas
            class="absolute inset-0"
            draw={(ctx: any, sz: { width: number; height: number }) => {
              const w = sz.width;
              const h = sz.height;
              const dark = props.isDark();
              const calm = isCalm();
              const p = palette();

              ctx.save();
              ctx.beginPath();
              ctx.roundRect(0, 0, w, h, calm ? h / 2 : 14);
              ctx.clip();

              if (calm) {
                // M3E Expressive flat tonal secondaryContainer pill indicator
                ctx.fillStyle = p.secondaryContainer;
                ctx.fillRect(0, 0, w, h);
              } else {
                // Energy 3-stop selectionWash gradient
                const grad = ctx.createLinearGradient(0, 0, w, 0);
                grad.addColorStop(0, rgbaColor(fam.topColor, dark ? 0.2 : 0.13));
                grad.addColorStop(0.55, rgbaColor(fam.highlightColor, dark ? 0.09 : 0.06));
                grad.addColorStop(1, rgbaColor(p.onSurface, 0.035));
                ctx.fillStyle = grad;
                ctx.fillRect(0, 0, w, h);
              }

              // VenireNavigationHighlight (Background shapes + Overlap)
              const lyr = props.layers?.();
              if (lyr) {
                const span = Math.min(w, h * 2.1);
                const overlap = lyr.overlap ? 1.0 : 0.0;
                const tint = calm ? p.primary : fam.midColor;
                const rearTint = lerpColorCss(tint, p.onPrimary, 0.26);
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
                  ctx.fillStyle = rgbaColor(color, opacity);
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

        <View class="flex-1 min-w-0 flex-row items-center pl-[8px] pr-[12px]">
          <View style={{ flexShrink: 0 }}>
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
          </View>

          {showLabel() ? (
            <View
              class="flex-1 min-w-0"
              style={{ opacity: labelOpacity(), flexShrink: 1 }}
            >
              <Text
                class={`pl-[12px] text-[14px] truncate ${
                  props.selected() ? "font-bold" : "font-medium"
                }`}
                style={{ color: labelColor(), flexShrink: 1 }}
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
