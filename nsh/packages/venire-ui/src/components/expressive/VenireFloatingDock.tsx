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

import { Text, View, type JSX } from "nsh";
import { Button } from "nsh/base";
import { Icon, Toolbar } from "nsh-m3";
import { normalizeSafeAreaBottom } from "../mobile/VenireEnergyFloatingDock";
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
  readonly iconSource: string;
  readonly selectedIconSource?: string;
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
  /** Optional native bottom safe-area inset (px or reactive getter). */
  readonly safeAreaBottom?: number | (() => number);
}

export function VenireFloatingDock(props: VenireFloatingDockProps) {
  const theme = useVenireExpressiveTheme();
  const motion = useVenireMotion();
  const navMotion = useVenireMotionRole("navTab");

  const safeBottom = () => normalizeSafeAreaBottom(props.safeAreaBottom);

  return (
    <View
      testID={props.testID ?? "venire-floating-dock"}
      style={{
        alignSelf: "center",
        flexDirection: "row",
        alignItems: "center",
        columnGap: 8,
        paddingBottom: safeBottom() > 0 ? safeBottom() : undefined,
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
              if (!isSelected()) return "transparent";
              return theme().colors.primary;
            };

            return (
              <Button
                testID={`dock-item-${dest.id}`}
                role="tab"
                selected={isSelected()}
                disabled={disabled}
                accessibilityLabel={dest.label}
                onPress={() => {
                  if (disabled) return;
                  const m = navMotion();
                  configureVenireLayoutSpring("navTab", m.tier, motion().systemReducedMotion);
                  props.onSelect(dest.id);
                }}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  minWidth: 48,
                  height: 48,
                  borderRadius: 999,
                  paddingHorizontal: showLabel() ? 16 : 12,
                  columnGap: showLabel() ? 8 : 0,
                  backgroundColor: bg(),
                  opacity: disabled ? 0.38 : 1,
                }}
              >
                <Icon
                  source={isSelected() && dest.selectedIconSource ? dest.selectedIconSource : dest.iconSource}
                  size={20}
                  color={fg()}
                />
                {showLabel() ? (
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: isSelected() ? "700" : "600",
                      color: fg(),
                    }}
                  >
                    {dest.label}
                  </Text>
                ) : null}
              </Button>
            );
          })}
          {props.hub ? <View style={{ marginLeft: 4 }}>{props.hub}</View> : null}
        </>
      </Toolbar>
    </View>
  );
}
