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
import {
  VENIRE_ENERGY_ACCENT_PALETTES,
  type VenireEnergyAccentPalette,
} from "../expressive/VenireEnergyDecorators";
import { VENIRE_ENERGY_HUE_PAIRS } from "../../tokens/venire_theme";
import {
  VenireNavigationMark,
  type EnergyFamilyColors,
  type VenireNavigationLayersSpec,
} from "./VenireNavigationMark";

function fromAccentPalette(
  palette: VenireEnergyAccentPalette,
  midOverride?: string,
): EnergyFamilyColors {
  return {
    basePlane: palette.basePlane,
    midColor: midOverride ?? palette.midColor,
    topColor: palette.topColor,
    highlightColor: palette.highlightColor,
  };
}

const SIDEBAR_ENERGY_BLUE = fromAccentPalette(VENIRE_ENERGY_ACCENT_PALETTES.blue);
const SIDEBAR_ENERGY_VIOLET = fromAccentPalette(VENIRE_ENERGY_ACCENT_PALETTES.violet);
const SIDEBAR_ENERGY_GREEN = fromAccentPalette(VENIRE_ENERGY_ACCENT_PALETTES.green);
const SIDEBAR_ENERGY_AMBER = fromAccentPalette(VENIRE_ENERGY_ACCENT_PALETTES.yellow);
const SIDEBAR_ENERGY_RED = fromAccentPalette(VENIRE_ENERGY_ACCENT_PALETTES.red);
const SIDEBAR_ENERGY_CYAN = fromAccentPalette(
  VENIRE_ENERGY_ACCENT_PALETTES.cyan,
  VENIRE_ENERGY_HUE_PAIRS.blue.shifted,
);

export const ENERGY_FAMILIES = {
  blue: SIDEBAR_ENERGY_BLUE,
  violet: SIDEBAR_ENERGY_VIOLET,
  green: SIDEBAR_ENERGY_GREEN,
  teal: SIDEBAR_ENERGY_GREEN,
  amber: SIDEBAR_ENERGY_AMBER,
  yellow: SIDEBAR_ENERGY_AMBER,
  red: SIDEBAR_ENERGY_RED,
  cyan: SIDEBAR_ENERGY_CYAN,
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
        class={`relative h-[40px] flex-row items-center overflow-hidden min-w-0 ${isCalm() ? "rounded-[10px]" : "rounded-[14px]"}`}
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
              ctx.roundRect(0, 0, w, h, calm ? 10 : 14);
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

              // Left selection indicator pill (_VenireSelectionIndicator)
              const indTop = (h - 16) / 2;
              if (calm) {
                // Non-Energy: 3x16 full-rounded solid primary pill
                ctx.fillStyle = p.primary;
                ctx.beginPath();
                ctx.roundRect(0, indTop, 3, 16, 1.5);
                ctx.fill();
              } else {
                // Energy: 3.5x16 full-rounded vertical gradient [highlight, top] + ambient glow
                ctx.save();
                const pillGrad = ctx.createLinearGradient(0, indTop, 0, indTop + 16);
                pillGrad.addColorStop(0, fam.highlightColor);
                pillGrad.addColorStop(1, fam.topColor);
                ctx.shadowColor = rgbaColor(fam.midColor, dark ? 0.76 : 0.52);
                ctx.shadowBlur = 10;
                ctx.fillStyle = pillGrad;
                ctx.beginPath();
                ctx.roundRect(0, indTop, 3.5, 16, 1.75);
                ctx.fill();
                ctx.restore();
              }

              ctx.restore();
            }}
          />
        ) : null}

        <View
          class={`flex-1 min-w-0 flex-row items-center ${
            showLabel() ? "pl-[8px] pr-[12px]" : "px-[8px] justify-center"
          }`}
        >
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
              <VenireGlyph
                name={props.glyph}
                size={24}
                color={iconColor}
                filled={props.selected}
              />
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
