/**
 * Atomic 1:1 mobile floating bottom dock (`VenireEnergyFloatingDock` + `VenireMobileWorkspaceDockButton`).
 * Grounded in:
 * - `flutter/packages/venire_design_system/lib/src/navigation/venire_energy_dock.dart`
 * - `flutter/packages/venire_design_system/lib/src/navigation/venire_dock_renderers.dart`
 * - `vendor/ptilo/flutter/lib/shell/ptilo_floating_bottom_dock.dart`
 *
 * Geometry:
 * - 64px outer pill capsule (dark obsidian hairline / light surface via `VENIRE_ENERGY_SURFACES`)
 * - 6px inner inset -> 52px full-pill active indicator with EnergyUI family aura
 * - Floating circular 56x56 workspace switcher orb (`PT` / `BF` / `UN`) beside the dock (`8px` gap)
 * - Default bottom footprint: `64 + 14 = 78px <= 104px` clearance budget
 */

import { Canvas, Text, View } from "nsh";
import { VENIRE_ENERGY_SURFACES } from "../../tokens/venire_theme";
import {
  hexToRgba,
  resolveChromePalette,
  VENIRE_ENERGY_FAMILIES,
} from "../chrome/chrome_tokens";
import { VenireGlyph, type VenireGlyphName } from "../icons/VenireGlyph";

export const MOBILE_DOCK_OUTER_HEIGHT_PX = 64;
export const MOBILE_DOCK_ACTIVE_PILL_HEIGHT_PX = 52;
export const MOBILE_DOCK_ORB_SIZE_PX = 56;
export const MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX = 14;
export const MOBILE_DOCK_MAX_CLEARANCE_PX = 104;

export type SafeAreaBottomInput = number | (() => number) | undefined;

export interface ResolveMobileBottomPaddingOptions {
  readonly base?: number;
  readonly fallback?: number;
}

/** Normalizes a static or reactive bottom safe-area inset into a non-negative integer pixel value. */
export function normalizeSafeAreaBottom(safeAreaBottom?: SafeAreaBottomInput): number {
  const raw = typeof safeAreaBottom === "function" ? safeAreaBottom() : (safeAreaBottom ?? 0);
  if (!Number.isFinite(raw) || raw <= 0) return 0;
  return Math.round(raw);
}

/** Resolves the bottom offset for floating mobile docks above the system gesture bar / home indicator. */
export function resolveMobileDockBottomOffset(
  safeAreaBottom?: SafeAreaBottomInput,
  fallbackBottomInset = MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX,
): number {
  const sa = normalizeSafeAreaBottom(safeAreaBottom);
  return sa > 0 ? sa + 8 : fallbackBottomInset;
}

/** Resolves mobile scroll content bottom padding using native safe-area inset when available. */
export function resolveMobileBottomPadding(
  safeAreaBottom?: SafeAreaBottomInput,
  options?: ResolveMobileBottomPaddingOptions,
): number {
  const sa = normalizeSafeAreaBottom(safeAreaBottom);
  const base = options?.base ?? MOBILE_DOCK_OUTER_HEIGHT_PX + 20;
  const fallback = options?.fallback ?? MOBILE_DOCK_MAX_CLEARANCE_PX;
  return sa > 0 ? base + sa : fallback;
}

export type MobileDockFamily = "blue" | "yellow" | "green" | "violet" | "red";

export interface VenireMobileDockDestination {
  readonly id: string;
  readonly label: string;
  readonly glyph: VenireGlyphName;
  readonly family: MobileDockFamily;
}

export interface VenireEnergyFloatingDockProps {
  readonly destinations: readonly VenireMobileDockDestination[];
  readonly activeId: () => string;
  readonly onSelect: (id: string) => void;
  readonly isDark: () => boolean;
  /** Optional workspace switcher orb shown beside the floating pill dock. */
  readonly workspaceShort?: () => string;
  readonly workspaceAccent?: () => string;
  readonly onPressWorkspace?: () => void;
  readonly bottomInset?: number;
  /** Optional native bottom safe-area inset (px or reactive getter). When > 0, overrides fixed `bottomInset`. */
  readonly safeAreaBottom?: number | (() => number);
}

const FAMILY_ACCENT: Record<
  MobileDockFamily,
  { dark: string; light: string; glowDark: string; glowLight: string }
> = {
  blue: {
    dark: VENIRE_ENERGY_FAMILIES.blue.highlightColor,
    light: VENIRE_ENERGY_FAMILIES.blue.topColor,
    glowDark: hexToRgba(VENIRE_ENERGY_FAMILIES.blue.ambientGlow, 0.24),
    glowLight: hexToRgba(VENIRE_ENERGY_FAMILIES.blue.ambientGlow, 0.14),
  },
  yellow: {
    dark: VENIRE_ENERGY_FAMILIES.yellow.midColor,
    light: VENIRE_ENERGY_FAMILIES.yellow.pillStartColor,
    glowDark: hexToRgba(VENIRE_ENERGY_FAMILIES.yellow.ambientGlow, 0.22),
    glowLight: hexToRgba(VENIRE_ENERGY_FAMILIES.yellow.ambientGlow, 0.16),
  },
  green: {
    dark: VENIRE_ENERGY_FAMILIES.green.highlightColor,
    light: VENIRE_ENERGY_FAMILIES.green.topColor,
    glowDark: hexToRgba(VENIRE_ENERGY_FAMILIES.green.ambientGlow, 0.24),
    glowLight: hexToRgba(VENIRE_ENERGY_FAMILIES.green.ambientGlow, 0.14),
  },
  violet: {
    dark: VENIRE_ENERGY_FAMILIES.violet.highlightColor,
    light: VENIRE_ENERGY_FAMILIES.violet.topColor,
    glowDark: hexToRgba(VENIRE_ENERGY_FAMILIES.violet.ambientGlow, 0.24),
    glowLight: hexToRgba(VENIRE_ENERGY_FAMILIES.violet.ambientGlow, 0.14),
  },
  red: {
    dark: VENIRE_ENERGY_FAMILIES.red.highlightColor,
    light: VENIRE_ENERGY_FAMILIES.red.topColor,
    glowDark: hexToRgba(VENIRE_ENERGY_FAMILIES.red.ambientGlow, 0.24),
    glowLight: hexToRgba(VENIRE_ENERGY_FAMILIES.red.ambientGlow, 0.14),
  },
};

export function VenireEnergyFloatingDock(props: VenireEnergyFloatingDockProps) {
  const dockBg = () =>
    props.isDark()
      ? VENIRE_ENERGY_SURFACES.dark.surfaceLow
      : VENIRE_ENERGY_SURFACES.light.canvas;
  const dockBorder = () =>
    props.isDark()
      ? hexToRgba(VENIRE_ENERGY_SURFACES.dark.neutralInk, 0.12)
      : hexToRgba(VENIRE_ENERGY_SURFACES.light.neutralInk, 0.1);
  const inactiveFg = () => resolveChromePalette(props.isDark(), "energy").onSurfaceVariant;
  const defaultOrbAccent = VENIRE_ENERGY_FAMILIES.blue.topColor;
  const bottomPad = () =>
    resolveMobileDockBottomOffset(
      props.safeAreaBottom,
      props.bottomInset ?? MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX,
    );

  return (
    <View
      class="absolute left-0 right-0 flex-row items-center justify-center px-[14px] gap-[8px]"
      style={{ bottom: bottomPad() }}
    >
      {/* Main 64px Floating Pill Navigation Dock */}
      <View
        class="flex-1 flex-row items-center h-[64px] rounded-full px-[6px]"
        style={{
          maxWidth: 340,
          backgroundColor: dockBg(),
          borderWidth: 1,
          borderColor: dockBorder(),
        }}
      >
        {props.destinations.map((dest) => {
          const active = () => props.activeId() === dest.id;
          const fam = FAMILY_ACCENT[dest.family];
          const fg = () => (active() ? (props.isDark() ? fam.dark : fam.light) : inactiveFg());
          const pillBg = () =>
            active() ? (props.isDark() ? fam.glowDark : fam.glowLight) : "transparent";
          const pillBorder = () =>
            active()
              ? props.isDark()
                ? hexToRgba(VENIRE_ENERGY_SURFACES.dark.neutralInk, 0.12)
                : hexToRgba(VENIRE_ENERGY_SURFACES.light.neutralInk, 0.06)
              : "transparent";

          return (
            <View
              role="button"
              accessibilityLabel={dest.label}
              onPress={() => props.onSelect(dest.id)}
              class="h-[52px] rounded-full flex-row items-center justify-center gap-[5px]"
              style={{
                flex: active() ? 1.55 : 1,
                paddingLeft: active() ? 12 : 6,
                paddingRight: active() ? 12 : 6,
                backgroundColor: pillBg(),
                borderWidth: active() ? 1 : 0,
                borderColor: pillBorder(),
              }}
            >
              <VenireGlyph name={dest.glyph} size={20} color={fg} />
              {active() ? (
                <Text
                  class="text-[12px] leading-[16px] font-bold truncate"
                  style={{ color: fg() }}
                >
                  {dest.label}
                </Text>
              ) : null}
            </View>
          );
        })}
      </View>

      {/* Arc-style x M3E Floating Workspace Switcher Orb (VenireMobileWorkspaceDockButton) */}
      {props.onPressWorkspace ? (
        <View
          role="button"
          accessibilityLabel="切换工作区"
          onPress={props.onPressWorkspace}
          class="w-[56px] h-[56px] rounded-full items-center justify-center relative overflow-hidden"
          style={{
            backgroundColor: dockBg(),
            borderWidth: 1,
            borderColor: dockBorder(),
          }}
        >
          <Canvas
            class="absolute inset-0"
            draw={(cx, sz) => {
              const accent = props.workspaceAccent ? props.workspaceAccent() : defaultOrbAccent;
              const r = Math.min(sz.width, sz.height) / 2;
              cx.beginPath();
              cx.arc(r, r, r - 6, 0, Math.PI * 2);
              cx.fillStyle = hexToRgba(accent, props.isDark() ? 0.2 : 0.12);
              cx.fill();
              cx.lineWidth = 1.6;
              cx.strokeStyle = accent;
              cx.stroke();
            }}
          />
          <Text
            class="text-[13px] leading-[16px] font-extrabold"
            style={{
              color: props.workspaceAccent ? props.workspaceAccent() : defaultOrbAccent,
            }}
          >
            {props.workspaceShort ? props.workspaceShort() : "PT"}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
