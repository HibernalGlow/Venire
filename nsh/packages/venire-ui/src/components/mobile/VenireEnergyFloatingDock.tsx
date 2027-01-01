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

import { Canvas, effect, signal, Text, untracked, View } from "nsh";
import type { ColorRole } from "nsh-m3";
import { VenireNavigationHighlightLayer } from "../expressive/VenireNavigationHighlightLayer";
import { VenireNavigationLayers } from "../chrome/navigation_dock_parity_part2";
import { VENIRE_ENERGY_SURFACES } from "../../tokens/venire_theme";
import {
  hexToRgba,
  resolveChromePalette,
  VENIRE_ENERGY_FAMILIES,
} from "../chrome/chrome_tokens";
import {
  buildVenireTransitionStyle,
  configureVenireLayoutSpring,
  resolveM3MotionToken,
  resolveVenireMotionSpec,
  useVenireMotion,
  type VenireMotionRole,
  type VenireMotionSpec,
  type VenireMotionTier,
  type VenireTransitionStyle,
} from "../expressive/expressive_motion";
import { VenireGlyph, type VenireGlyphName } from "../icons/VenireGlyph";
import { ENERGY_FAMILIES } from "../sidebar/VenireSidebarNavItem";
import { VenireNavigationMark, type VenireNavigationLayersSpec } from "../sidebar/VenireNavigationMark";

export type MobileDockMotionTarget = "tab" | "workspaceOrb";

export function resolveMobileDockMotionRole(target: MobileDockMotionTarget): VenireMotionRole {
  return target === "workspaceOrb" ? "navWorkspace" : "navTab";
}

export function resolveMobileDockM3Token(target: MobileDockMotionTarget) {
  return resolveM3MotionToken(resolveMobileDockMotionRole(target));
}

export function resolveMobileDockMotionSpec(
  target: MobileDockMotionTarget,
  tier: VenireMotionTier,
  systemReducedMotion = false,
  explicitReducedMotion = false,
): VenireMotionSpec {
  return resolveVenireMotionSpec(
    resolveMobileDockMotionRole(target),
    tier,
    systemReducedMotion || explicitReducedMotion,
  );
}

export function resolveMobileDockIndicatorStyle(spec: VenireMotionSpec): VenireTransitionStyle {
  return buildVenireTransitionStyle(spec, "background-color, opacity", "opacity");
}

import {
  MOBILE_DOCK_ACTIVE_PILL_HEIGHT_PX,
  MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX,
  MOBILE_DOCK_MAX_CLEARANCE_PX,
  MOBILE_DOCK_ORB_SIZE_PX,
  MOBILE_DOCK_OUTER_HEIGHT_PX,
  normalizeSafeAreaBottom,
  resolveMobileBottomPadding,
  resolveMobileDockBottomOffset,
  type ResolveMobileBottomPaddingOptions,
  type SafeAreaBottomInput,
} from "./mobileDockLayout";

export {
  MOBILE_DOCK_ACTIVE_PILL_HEIGHT_PX,
  MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX,
  MOBILE_DOCK_MAX_CLEARANCE_PX,
  MOBILE_DOCK_ORB_SIZE_PX,
  MOBILE_DOCK_OUTER_HEIGHT_PX,
  normalizeSafeAreaBottom,
  resolveMobileBottomPadding,
  resolveMobileDockBottomOffset,
  type ResolveMobileBottomPaddingOptions,
  type SafeAreaBottomInput,
};

export type MobileDockFamily = "blue" | "yellow" | "green" | "violet" | "red";

export interface VenireMobileDockDestination {
  readonly id: string;
  readonly label: string;
  readonly glyph: VenireGlyphName;
  readonly family: MobileDockFamily;
  readonly layers?: VenireNavigationLayersSpec;
}

export interface VenireEnergyFloatingDockProps {
  readonly destinations: readonly VenireMobileDockDestination[];
  readonly activeId: () => string;
  readonly onSelect: (id: string) => void;
  readonly isDark: () => boolean;
  readonly layeredIcons?: () => boolean;
  readonly backgroundShapes?: () => boolean;
  readonly overlapShapes?: () => boolean;
  readonly randomShapes?: () => boolean;
  /** Optional workspace switcher orb shown beside the floating pill dock. */
  readonly bubbleSlot?: () => import("nsh").JSX.Element;
  readonly workspaceShort?: () => string;
  readonly workspaceAccent?: () => string;
  readonly onPressWorkspace?: () => void;
  readonly bottomInset?: number;
  readonly hidden?: () => boolean;
  /** Optional native bottom safe-area inset (px or reactive getter). When > 0, overrides fixed `bottomInset`. */
  readonly safeAreaBottom?: number | (() => number);
  /** Optional explicit motion tier override (defaults to `VenireMotionScope`). */
  readonly motionTier?: () => VenireMotionTier;
  /** Optional explicit accessibility `reducedMotion` override. */
  readonly reducedMotion?: () => boolean;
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
  const motion = useVenireMotion();
  const effectiveTier = (): VenireMotionTier =>
    props.motionTier ? props.motionTier() : motion().tier;
  const isReduced = (): boolean =>
    motion().systemReducedMotion || Boolean(props.reducedMotion?.());
  const tabMotionSpec = () => resolveMobileDockMotionSpec("tab", effectiveTier(), isReduced());
  const dockBg = () =>
    props.isDark()
      ? VENIRE_ENERGY_SURFACES.dark.surfaceLow
      : VENIRE_ENERGY_SURFACES.light.canvas;
  const dockBorder = () =>
    props.isDark()
      ? hexToRgba(VENIRE_ENERGY_SURFACES.dark.neutralInk, 0.12)
      : hexToRgba(VENIRE_ENERGY_SURFACES.light.neutralInk, 0.1);
  const inactiveFg = () => resolveChromePalette(props.isDark(), "energy").onSurfaceVariant;
  const defaultOrbAccent = () =>
    props.isDark() ? FAMILY_ACCENT.blue.dark : FAMILY_ACCENT.blue.light;
  const orbShort = () => (props.workspaceShort ? props.workspaceShort() : "PT");
  const orbAccent = () => (props.workspaceAccent ? props.workspaceAccent() : defaultOrbAccent());
  const hidden = () => props.hidden?.() ?? false;
  const bottomPad = () =>
    resolveMobileDockBottomOffset(
      props.safeAreaBottom,
      props.bottomInset ?? MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX,
    );

  // 1:1 VenireNavigationLayerBuilder semantics for Energy mobile dock.
  const drawnLayers = signal<Record<string, VenireNavigationLayersSpec>>({});
  let prevDrawnId = "";
  effect(() => {
    const activeId = props.activeId();
    const list = props.destinations;
    if (activeId && activeId !== prevDrawnId) {
      prevDrawnId = activeId;
      const item = list.find((d) => d.id === activeId);
      const lyr = item?.layers;
      if (lyr && (props.randomShapes?.() || lyr.randomOnSelect)) {
        const base = { ...untracked(drawnLayers) };
        const prev = base[activeId] ?? lyr;
        const overlap = props.overlapShapes?.() ?? lyr.overlap ?? false;
        const next = new VenireNavigationLayers(prev.back, prev.front, {
          overlap,
          randomOnSelect: true,
        }).shuffled(activeId);
        base[activeId] = {
          back: next.back,
          front: next.front,
          overlap: next.overlap,
          randomOnSelect: next.randomOnSelect,
        };
        drawnLayers.set(base);
      }
    }
  });

  return (
    <View
      class="absolute left-0 right-0 flex-row items-center justify-center px-[14px] gap-[8px]"
      accessibilityElementsHidden={hidden()}
      style={{
        bottom: bottomPad(), opacity: hidden() ? 0 : 1,
        pointerEvents: hidden() ? "none" : "box-none",
        transform: [{ translateY: hidden() ? bottomPad() + MOBILE_DOCK_OUTER_HEIGHT_PX : 0 }],
        ...buildVenireTransitionStyle(tabMotionSpec(), "transform, opacity"),
      }}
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
              accessibilityState={{ selected: active(), disabled: false }}
              onPress={() => {
                if (!tabMotionSpec().isInstant) {
                  configureVenireLayoutSpring("navTab", effectiveTier(), isReduced());
                }
                props.onSelect(dest.id);
              }}
              class="h-[52px] rounded-full flex-row items-center justify-center gap-[5px] relative overflow-hidden"
              style={{
                flex: active() ? 1.55 : 1,
                paddingLeft: active() ? 12 : 6,
                paddingRight: active() ? 12 : 6,
                backgroundColor: pillBg(),
                borderWidth: active() ? 1 : 0,
                borderColor: pillBorder(),
                ...resolveMobileDockIndicatorStyle(tabMotionSpec()),
              }}
            >
              {(props.backgroundShapes?.() ?? true) && dest.layers ? (
                <VenireNavigationHighlightLayer
                  layers={() => {
                    const base = drawnLayers()[dest.id] ?? dest.layers!;
                    return { ...base, overlap: props.overlapShapes?.() ?? base.overlap ?? false };
                  }}
                  selected={active}
                  isEnergy={() => true}
                  role={
                    (dest.family === "blue"
                      ? "primary"
                      : dest.family === "red" || dest.family === "violet"
                        ? "tertiary"
                        : "secondary") as ColorRole
                  }
                  height={52}
                  borderRadius={999}
                />
              ) : null}
              {props.layeredIcons?.() && dest.layers ? (
                <VenireNavigationMark
                  layers={drawnLayers()[dest.id] ?? dest.layers}
                  family={ENERGY_FAMILIES[dest.family]}
                  glyph={dest.glyph}
                  selected={active}
                  isDark={props.isDark}
                  size={22}
                />
              ) : (
                <VenireGlyph name={dest.glyph} size={20} color={fg} filled={active} />
              )}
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

      {props.bubbleSlot?.()}
      {/* Arc-style x M3E Floating Workspace Switcher Orb (VenireMobileWorkspaceDockButton) */}
      {props.onPressWorkspace ? (
        <View
          role="button"
          accessibilityLabel={`切换工作区（当前 ${orbShort()}）`}
          accessibilityState={{ selected: false, disabled: false }}
          onPress={() => {
            if (!resolveMobileDockMotionSpec("workspaceOrb", effectiveTier(), isReduced()).isInstant) {
              configureVenireLayoutSpring("navWorkspace", effectiveTier(), isReduced());
            }
            props.onPressWorkspace?.();
          }}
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
              const accent = orbAccent();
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
              color: orbAccent(),
            }}
          >
            {orbShort()}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
