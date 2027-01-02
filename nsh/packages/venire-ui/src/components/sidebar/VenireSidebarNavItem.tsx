/**
 * Atomic 1:1 port of `_SidebarRowButton` + `_DestinationRowContent` +
 * `_VenireSelectionIndicator` + `VenireNavigationHighlight`.
 * Supports both EnergyUI (`energy`) and Material 3 Expressive (`calm_m3e`).
 */

import { Text, View } from "nsh";
import { VenireNavigationHighlightLayer } from "../expressive/VenireNavigationHighlightLayer";
import type { VenireThemeMode } from "../../tokens/venire_theme";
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
  hideLocalIndicator?: boolean;
  layers?: () => VenireNavigationLayersSpec | undefined;
  layeredIcon?: () => boolean;
  onPress: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const isCalm = () => (props.themeMode ? props.themeMode() !== "energy" : false);
  const navRadius = () => (isCalm() ? theme().tokens.navItemRadius : 14);
  const palette = () => resolveSidebarPalette(isCalm(), props.isDark(), theme(), props.themeMode?.());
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
        class="relative h-[40px] flex-row items-center overflow-hidden min-w-0"
        style={{ borderRadius: navRadius() }}
      >
        {props.selected() ? (
          <View
            class="absolute inset-0 overflow-hidden"
            style={{
              pointerEvents: "none",
              borderRadius: navRadius(),
              backgroundColor: isCalm() ? palette().secondaryContainer : undefined,
              backgroundImage: isCalm() ? undefined : selectionWash(),
            }}
          >

            {props.hideLocalIndicator || (isCalm() && navRadius() >= 999) ? null : (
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
            )}
          </View>
        ) : null}

        {/* 1:1 Flutter VenireNavigationHighlight + VenireNavigationSelection pulse layer
            kept outside props.selected() so exit fade-out + rotation pulse run smoothly. */}
        <VenireNavigationHighlightLayer
          layers={() => props.layers?.()}
          selected={props.selected}
          isEnergy={() => !isCalm()}
          tintHex={() => (isCalm() ? palette().primary : fam.midColor)}
          role={
            isCalm() || props.family === "blue" || props.family === "cyan"
              ? "primary"
              : props.family === "red" || props.family === "violet"
                ? "tertiary"
                : "secondary"
          }
          height={40}
          maxWidth={84}
          borderRadius={navRadius()}
        />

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
                familyName={props.family}
                glyph={props.glyph}
                selected={props.selected}
                isDark={props.isDark}
                isCalm={isCalm}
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
