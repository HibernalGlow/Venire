/**
 * Expressive Floating Capsule Dock reusing `nsh-m3@0.3.3` `<Toolbar variant="floating">`.
 *
 * Flutter source of truth:
 * - `flutter/packages/venire_design_system/lib/src/venire_floating_navigation.dart`
 * - `flutter/packages/venire_design_system/lib/src/navigation/venire_dock_renderers.dart`
 *
 * Reuses `nsh-m3` `<Toolbar>` for the 64dp floating pill container, Elevation Level3,
 * `primaryContainer`/`onPrimaryContainer` vibrant coloring, and spring scroll-collapse.
 * Adds Venire's `labelMode` (`selectedOnly` | `always` | `iconOnly`), full-pill active
 * destination capsule, and optional `hub` slot.
 */

import { effect, signal, Text, untracked, View, type JSX } from "nsh";
import { Button } from "nsh/base";
import { Icon, Toolbar } from "nsh-m3";
import { VenireNavigationHighlightLayer } from "./VenireNavigationHighlightLayer";
import { VenireNavigationLayers } from "../chrome/navigation_dock_parity_part2";
import { VenireGlyph, type VenireGlyphName } from "../icons/VenireGlyph";
import { normalizeSafeAreaBottom } from "../mobile/VenireEnergyFloatingDock";
import { ENERGY_FAMILIES, type EnergyFamilyName } from "../sidebar/VenireSidebarNavItem";
import { VenireNavigationMark, type VenireNavigationLayersSpec } from "../sidebar/VenireNavigationMark";
import { configureVenireLayoutSpring, useVenireMotion, useVenireMotionRole } from "./expressive_motion";
import { useVenireExpressiveTheme } from "./expressive_theme";

export type VenireDockLabelMode = "selectedOnly" | "always" | "iconOnly";

export const VENIRE_DOCK_LABEL_MODES: readonly VenireDockLabelMode[] = [
  "selectedOnly",
  "always",
  "iconOnly",
];

export interface VenireDockDestination {
  readonly id: string;
  readonly label: string;
  readonly iconSource?: string;
  readonly selectedIconSource?: string;
  readonly glyph?: VenireGlyphName;
  readonly family?: EnergyFamilyName;
  readonly layers?: VenireNavigationLayersSpec;
  readonly disabled?: boolean;
}

export function shouldShowDockLabel(mode: VenireDockLabelMode, selected: boolean): boolean {
  if (mode === "always") return true;
  if (mode === "iconOnly") return false;
  return selected;
}

export interface VenireFloatingDockProps {
  readonly destinations: readonly VenireDockDestination[];
  readonly selectedId: string | null;
  readonly onSelect: (id: string) => void;
  readonly labelMode?: VenireDockLabelMode;
  readonly collapsed?: boolean;
  readonly hub?: JSX.Element;
  readonly accessibilityLabel?: string;
  readonly testID?: string;
  readonly layeredIcons?: () => boolean;
  readonly backgroundShapes?: () => boolean;
  readonly overlapShapes?: () => boolean;
  readonly randomShapes?: () => boolean;
  /** Optional native bottom safe-area inset (px or reactive getter). */
  readonly safeAreaBottom?: number | (() => number);
}

export function VenireFloatingDock(props: VenireFloatingDockProps) {
  const theme = useVenireExpressiveTheme();
  const motion = useVenireMotion();
  const navMotion = useVenireMotionRole("navTab");

  const safeBottom = () => normalizeSafeAreaBottom(props.safeAreaBottom);

  // 1:1 VenireNavigationLayerBuilder semantics: one random draw per actual tab change.
  const drawnLayers = signal<Record<string, VenireNavigationLayersSpec>>({});
  const toFallbackLayers = (dest: VenireDockDestination): VenireNavigationLayersSpec => {
    if (dest.layers) return dest.layers;
    const spec = VenireNavigationLayers.forId(dest.id);
    return {
      back: spec.back,
      front: spec.front,
      overlap: spec.overlap,
      randomOnSelect: spec.randomOnSelect,
    };
  };
  let prevDrawnId = "";
  effect(() => {
    const activeId = props.selectedId ?? "";
    const list = props.destinations;
    if (activeId && activeId !== prevDrawnId) {
      prevDrawnId = activeId;
      const item = list.find((d) => d.id === activeId);
      const lyr = item
        ? toFallbackLayers(item)
        : (() => {
            const spec = VenireNavigationLayers.forId(activeId);
            return {
              back: spec.back,
              front: spec.front,
              overlap: spec.overlap,
              randomOnSelect: spec.randomOnSelect,
            };
          })();
      if (props.randomShapes?.() || lyr.randomOnSelect) {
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

  const resolveDestLayers = (dest: VenireDockDestination): VenireNavigationLayersSpec => {
    const base = drawnLayers()[dest.id] ?? toFallbackLayers(dest);
    return { ...base, overlap: props.overlapShapes?.() ?? base.overlap ?? false };
  };

  return (
    <View
      testID={props.testID ?? "venire-floating-dock"}
      style={{
        alignSelf: "center",
        maxWidth: "100%",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        columnGap: 8,
        paddingHorizontal: 8,
        paddingBottom: safeBottom() > 0 ? safeBottom() : undefined,
        overflow: "visible",
      }}
    >
      <Toolbar
        variant="floating"
        color={theme().isEnergy ? "standard" : "vibrant"}
        collapsed={props.collapsed ?? false}
        accessibilityLabel={props.accessibilityLabel ?? "主导航栏"}
      >
        <>
          {props.destinations.map((dest) => {
            const isSelected = () => props.selectedId === dest.id;
            const showLabel = () =>
              shouldShowDockLabel(props.labelMode ?? "selectedOnly", isSelected());
            const disabled = dest.disabled ?? false;
            const fg = () => {
              const c = theme().colors;
              if (disabled) return c.onSurfaceVariant;
              if (isSelected()) return c.onPrimary;
              return theme().isEnergy ? c.onSurfaceVariant : c.onPrimaryContainer;
            };
            const bg = () => {
              const c = theme().colors;
              if (disabled) return isSelected() ? c.surfaceContainerHighest : "transparent";
              if (!isSelected()) return "transparent";
              return c.primary;
            };
            const showDarkCapsuleBorder = () => {
              const t = theme();
              return isSelected() && !disabled && t.isDark && (t.isEnergy || t.amoledBlack);
            };
            const borderColor = () =>
              showDarkCapsuleBorder() ? theme().colors.outlineVariant : "transparent";
            const a11yLabel = () =>
              dest.label.trim().length > 0 ? dest.label : dest.id;

            return (
              <Button
                testID={`dock-item-${dest.id}`}
                role="tab"
                selected={isSelected()}
                disabled={disabled}
                accessibilityLabel={a11yLabel()}
                accessibilityState={{ selected: isSelected(), disabled }}
                onPress={() => {
                  if (disabled) return;
                  const m = navMotion();
                  configureVenireLayoutSpring("navTab", m.tier, motion().systemReducedMotion);
                  props.onSelect(dest.id);
                }}
                style={{
                  position: "relative",
                  overflow: "hidden",
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  minWidth: 48,
                  minHeight: 48,
                  height: 48,
                  flexShrink: 0,
                  borderRadius: 999,
                  borderWidth: showDarkCapsuleBorder() ? 1 : 0,
                  borderColor: borderColor(),
                  paddingHorizontal: showLabel() ? 16 : 12,
                  columnGap: showLabel() ? 8 : 0,
                  backgroundColor: bg(),
                  opacity: disabled ? 0.38 : 1,
                }}
              >
                {(props.backgroundShapes?.() ?? true) ? (
                  <VenireNavigationHighlightLayer
                    layers={() => resolveDestLayers(dest)}
                    selected={isSelected}
                    isEnergy={() => false}
                    onSolid={true}
                    tintHex={() => theme().colors.tertiaryContainer}
                    height={48}
                    borderRadius={999}
                  />
                ) : null}
                {dest.glyph && props.layeredIcons?.() ? (
                  <VenireNavigationMark
                    layers={resolveDestLayers(dest)}
                    family={ENERGY_FAMILIES[dest.family ?? "blue"]}
                    familyName={dest.family ?? "blue"}
                    glyph={dest.glyph}
                    selected={isSelected}
                    isDark={() => theme().isDark}
                    isCalm={() => !theme().isEnergy}
                    onPill={true}
                    size={22}
                  />
                ) : dest.glyph ? (
                  <VenireGlyph name={dest.glyph} size={20} color={fg} filled={isSelected} />
                ) : dest.iconSource ? (
                  <Icon
                    source={isSelected() && dest.selectedIconSource ? dest.selectedIconSource : dest.iconSource}
                    size={20}
                    color={fg()}
                  />
                ) : null}
                {showLabel() ? (
                  <Text
                    style={{
                      fontSize: 13,
                      lineHeight: 18,
                      fontWeight: isSelected() ? "700" : "600",
                      color: fg(),
                      flexShrink: 1,
                    }}
                  >
                    {dest.label}
                  </Text>
                ) : null}
              </Button>
            );
          })}
          {props.hub ? (
            <View
              style={{
                marginLeft: 4,
                flexShrink: 0,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {props.hub}
            </View>
          ) : null}
        </>
      </Toolbar>
    </View>
  );
}
