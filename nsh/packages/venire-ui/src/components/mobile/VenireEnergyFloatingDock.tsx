/**
 * Atomic 1:1 mobile floating bottom dock (`VenireEnergyFloatingDock` + `VenireMobileWorkspaceDockButton`).
 * Grounded in:
 * - `flutter/packages/venire_design_system/lib/src/navigation/venire_energy_dock.dart`
 * - `flutter/packages/venire_design_system/lib/src/navigation/venire_dock_renderers.dart`
 * - `vendor/ptilo/flutter/lib/shell/ptilo_floating_bottom_dock.dart`
 *
 * Geometry:
 * - 64px outer pill capsule (dark `#0E1015` obsidian hairline / light `#FFFFFF`)
 * - 6px inner inset -> 52px full-pill active indicator with EnergyUI family aura
 * - Floating circular 56x56 workspace switcher orb (`PT` / `BF` / `UN`) beside the dock (`8px` gap)
 */

import { Canvas, Text, View } from "nsh";
import { VenireGlyph, type VenireGlyphName } from "../icons/VenireGlyph";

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
}

const FAMILY_ACCENT: Record<MobileDockFamily, { dark: string; light: string; glowDark: string; glowLight: string }> = {
  blue: {
    dark: "#8AAEFF",
    light: "#2B6BE6",
    glowDark: "rgba(49, 134, 255, 0.24)",
    glowLight: "rgba(49, 134, 255, 0.14)",
  },
  yellow: {
    dark: "#FFD859",
    light: "#B38600",
    glowDark: "rgba(255, 202, 0, 0.22)",
    glowLight: "rgba(255, 202, 0, 0.16)",
  },
  green: {
    dark: "#5EE29E",
    light: "#008A3E",
    glowDark: "rgba(0, 184, 83, 0.24)",
    glowLight: "rgba(0, 184, 83, 0.14)",
  },
  violet: {
    dark: "#B79EFF",
    light: "#6941C6",
    glowDark: "rgba(139, 92, 246, 0.24)",
    glowLight: "rgba(139, 92, 246, 0.14)",
  },
  red: {
    dark: "#FF7893",
    light: "#C91E46",
    glowDark: "rgba(255, 68, 104, 0.24)",
    glowLight: "rgba(255, 68, 104, 0.14)",
  },
};

export function VenireEnergyFloatingDock(props: VenireEnergyFloatingDockProps) {
  const dockBg = () => (props.isDark() ? "#0E1015" : "#FFFFFF");
  const dockBorder = () =>
    props.isDark() ? "rgba(255, 255, 255, 0.12)" : "rgba(24, 26, 31, 0.10)";
  const inactiveFg = () => (props.isDark() ? "#8E939D" : "#5B606B");
  const bottomPad = props.bottomInset ?? 14;

  return (
    <View
      class="absolute left-0 right-0 flex-row items-center justify-center px-[14px] gap-[8px]"
      style={{ bottom: bottomPad }}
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
                ? "rgba(255,255,255,0.12)"
                : "rgba(24,26,31,0.06)"
              : "transparent";

          return (
            <View
              role="button"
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
              const accent = props.workspaceAccent ? props.workspaceAccent() : "#3186FF";
              const r = Math.min(sz.width, sz.height) / 2;
              cx.beginPath();
              cx.arc(r, r, r - 6, 0, Math.PI * 2);
              cx.fillStyle = props.isDark() ? "rgba(49,134,255,0.20)" : "rgba(49,134,255,0.12)";
              cx.fill();
              cx.lineWidth = 1.6;
              cx.strokeStyle = accent;
              cx.stroke();
            }}
          />
          <Text
            class="text-[13px] leading-[16px] font-extrabold"
            style={{
              color: props.workspaceAccent ? props.workspaceAccent() : "#3186FF",
            }}
          >
            {props.workspaceShort ? props.workspaceShort() : "PT"}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
