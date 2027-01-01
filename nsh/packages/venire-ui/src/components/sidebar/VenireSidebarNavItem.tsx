/**
 * Atomic 1:1 port of `_SidebarRowButton` + `_DestinationRowContent` +
 * `_VenireSelectionIndicator` + `VenireNavigationHighlight`.
 * Supports both EnergyUI (`energy`) and Material 3 Expressive (`calm_m3e`).
 */

import { Canvas, Text, View } from "nsh";
import type { VenireThemeMode } from "../../tokens/venire_theme";
import { traceMaterialShapeUnitPath } from "../chrome/navigation_dock_parity_part2";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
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
  testID?: string;
  glyph: VenireGlyphName;
  label: string;
  family: EnergyFamilyName;
  selected: () => boolean;
  progress: () => number;
  isDark: () => boolean;
  themeMode?: () => VenireThemeMode;
  sideInset?: number;
  iconInset?: number;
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

  const selectionWash = () => {
    const dark = props.isDark();
    const start = rgbaColor(fam.topColor, dark ? 0.2 : 0.13);
    const middle = rgbaColor(fam.highlightColor, dark ? 0.09 : 0.06);
    const end = rgbaColor(palette().onSurface, 0.035);
    return `linear-gradient(90deg, ${start} 0%, ${middle} 55%, ${end} 100%)`;
  };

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

  const sideInset = props.sideInset ?? 12;
  const iconInset = props.iconInset ?? 8;

  return (
    <View style={{ paddingLeft: sideInset, paddingRight: sideInset, paddingTop: 2, paddingBottom: 2 }}>
      <View
        role="button"
        testID={props.testID}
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
          <View
            class="absolute inset-0 overflow-hidden"
            style={{
              pointerEvents: "none",
              borderRadius: isCalm() ? 10 : 14,
              backgroundColor: isCalm() ? palette().secondaryContainer : undefined,
              backgroundImage: isCalm() ? undefined : selectionWash(),
            }}
          >
            {/* The silhouettes are anchored to the right and span at most 2.1 × 40 points.
                Keep the canvas size stable while the rest of the rail expands. */}
            {props.layers?.() ? (
              <Canvas
                style={{ position: "absolute", right: 0, top: 0, width: "100%", maxWidth: 84, height: 40 }}
                draw={(ctx, { width: w, height: h }) => {
                  const lyr = props.layers?.();
                  if (!lyr) return;
                  const p = palette();
                  const calm = isCalm();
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
                    traceMaterialShapeUnitPath(ctx, kind);
                    ctx.fillStyle = rgbaColor(color, opacity);
                    ctx.fill();
                    ctx.restore();
                  };

                  const backAlpha = (calm ? 0.21 : 0.25) - overlap * 0.09;
                  const frontAlpha = (calm ? 0.18 : 0.21) * overlap;

                  drawSil(
                    lyr.back,
                    overlap > 0 ? rearTint : faceTint,
                    backAlpha,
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
                      frontAlpha,
                      0.13,
                      0.69,
                      span * 0.54,
                      h * 1.08,
                      0.2,
                    );
                  }
                }}
              />
            ) : null}
            <View
              style={{
                position: "absolute", left: 0, top: 12, height: 16,
                width: isCalm() ? 3 : 3.5,
                borderRadius: isCalm() ? 1.5 : 1.75,
                backgroundColor: isCalm() ? palette().primary : undefined,
                backgroundImage: isCalm() ? undefined : `linear-gradient(180deg, ${fam.highlightColor}, ${fam.topColor})`,
                boxShadow: isCalm() ? "none" : [
                  { x: 0, y: 0, blur: 10, color: rgbaColor(fam.midColor, props.isDark() ? 0.76 : 0.52) },
                ],
              }}
            />
          </View>
        ) : null}

        <View
          class={`flex-1 min-w-0 flex-row items-center ${
            showLabel() ? "" : "justify-center"
          }`}
          style={{
            paddingLeft: showLabel() ? iconInset : 0,
            paddingRight: showLabel() ? 12 : 0,
          }}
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
