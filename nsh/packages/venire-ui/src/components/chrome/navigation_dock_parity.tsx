/**
 * 1:1 Flutter -> NSH parity port of `flutter/packages/venire_design_system/lib/src/navigation/`:
 * - `venire_action_group.dart` (`VenireActionGroupMetrics`, `VenireActionGroup`,
 *   `VenireActionIconButton`, `VenireActionToggleButton`)
 * - `venire_dock.dart` (`VenireNavIcon`, `VenireGlyphIcon`, `VenireIconDataIcon`,
 *   `VenireWidgetIcon`, `VenireDockDestination`, `VenireDockStyle`,
 *   `VenireDockLabelMode`, `VenireDockAnchor`, `VenireBubblePlacement`)
 * - Re-exports parts 2–4 (`layers`, `highlight`, `entries`, `customization_dialog`).
 */

import { View, type JSX } from "nsh";
import { Icon } from "nsh-m3";
import { type VenireEnergyAccentFamily } from "./chrome_tokens";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { VenireNavigationLayers, VenireNavigationMark } from "./navigation_dock_parity_part2";

export * from "./navigation_dock_parity_part2";
export * from "./navigation_dock_parity_part3";
export * from "./navigation_dock_parity_part4";

// ---------------------------------------------------------------------------
// 1. VenireActionGroup (1:1 from `venire_action_group.dart`)
// ---------------------------------------------------------------------------

export const VenireActionGroupMetrics = {
  buttonSize: 40.0,
  iconSize: 20.0,
  gapWithinGroup: 4.0,
  gapBetweenGroups: 12.0,
  wellPadding: 2.0,
  radius: 12.0,
} as const;

export interface VenireActionGroupProps {
  readonly children: JSX.Element;
  readonly fill?: string;
  readonly axis?: "horizontal" | "vertical";
  readonly bubbleTargets?: boolean;
}

export function VenireActionGroup(props: VenireActionGroupProps) {
  const theme = useVenireExpressiveTheme();
  const isHorizontal = (props.axis ?? "horizontal") === "horizontal";
  const bg = props.fill ?? theme().colors.surfaceContainerHigh;

  return (
    <View
      style={{
        flexDirection: isHorizontal ? "row" : "column",
        alignItems: "center",
        justifyContent: "center",
        height: isHorizontal ? VenireActionGroupMetrics.buttonSize : undefined,
        width: isHorizontal ? undefined : VenireActionGroupMetrics.buttonSize,
        paddingHorizontal: isHorizontal ? VenireActionGroupMetrics.wellPadding : 0,
        paddingVertical: isHorizontal ? 0 : VenireActionGroupMetrics.wellPadding,
        columnGap: isHorizontal ? VenireActionGroupMetrics.gapWithinGroup : 0,
        rowGap: isHorizontal ? 0 : VenireActionGroupMetrics.gapWithinGroup,
        borderRadius: VenireActionGroupMetrics.radius,
        backgroundColor: bg,
      }}
    >
      {props.children}
    </View>
  );
}

export interface VenireActionButtonStyleSpec {
  readonly width: number;
  readonly height: number;
  readonly borderRadius: number;
  readonly backgroundColor: string;
  readonly foregroundColor: string;
  readonly iconSize: number;
  readonly opacity: number;
}

function resolveActionButtonStyleSpec(
  selected: boolean,
  enabled: boolean,
  muted: boolean,
  colors: {
    readonly secondaryContainer: string;
    readonly onSecondaryContainer: string;
    readonly onSurfaceVariant: string;
  },
): VenireActionButtonStyleSpec {
  return {
    width: VenireActionGroupMetrics.buttonSize,
    height: VenireActionGroupMetrics.buttonSize,
    borderRadius: 10,
    backgroundColor: selected ? colors.secondaryContainer : "transparent",
    foregroundColor: selected ? colors.onSecondaryContainer : colors.onSurfaceVariant,
    iconSize: VenireActionGroupMetrics.iconSize,
    opacity: !enabled || muted ? 0.38 : 1,
  };
}

export interface VenireActionIconButtonProps {
  readonly icon?: JSX.Element;
  readonly glyph?: string;
  readonly tooltip: string;
  readonly onPressed?: () => void;
  readonly onLongPress?: () => void;
  readonly enabled?: boolean;
  readonly muted?: boolean;
  readonly selected?: boolean;
}

export function VenireActionIconButton(props: VenireActionIconButtonProps) {
  const theme = useVenireExpressiveTheme();
  const enabled = props.enabled !== false;
  const muted = props.muted === true;
  const selected = props.selected === true;
  const spec = resolveActionButtonStyleSpec(selected, enabled, muted, theme().colors);
  const label = props.tooltip.trim().length > 0 ? props.tooltip : "操作按钮";

  return (
    <View
      role="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !enabled, selected }}
      onPress={enabled && props.onPressed ? props.onPressed : undefined}
      onLongPress={enabled && props.onLongPress ? props.onLongPress : undefined}
      style={{
        width: spec.width,
        height: spec.height,
        borderRadius: spec.borderRadius,
        backgroundColor: spec.backgroundColor,
        alignItems: "center",
        justifyContent: "center",
        opacity: spec.opacity,
      }}
    >
      {props.glyph ? (
        <Icon source={props.glyph} size={spec.iconSize} color={spec.foregroundColor} />
      ) : (
        props.icon
      )}
    </View>
  );
}

VenireActionIconButton.style = function (
  colors: {
    readonly secondaryContainer: string;
    readonly onSecondaryContainer: string;
    readonly onSurfaceVariant: string;
  },
  options?: { readonly selected?: boolean; readonly enabled?: boolean; readonly muted?: boolean },
): VenireActionButtonStyleSpec {
  return resolveActionButtonStyleSpec(
    options?.selected ?? false,
    options?.enabled ?? true,
    options?.muted ?? false,
    colors,
  );
};

VenireActionIconButton.materialUiStyle = VenireActionIconButton.style;

export interface VenireActionToggleButtonProps {
  readonly icon?: JSX.Element;
  readonly glyph?: string;
  readonly tooltip: string;
  readonly on: boolean;
  readonly onPressed?: () => void;
  readonly enabled?: boolean;
}

export function VenireActionToggleButton(props: VenireActionToggleButtonProps) {
  return (
    <VenireActionIconButton
      icon={props.icon}
      glyph={props.glyph}
      tooltip={props.tooltip}
      onPressed={props.onPressed}
      enabled={props.enabled}
      selected={props.on}
    />
  );
}

// ---------------------------------------------------------------------------
// 2. VenireDock types & enums (1:1 from `venire_dock.dart`)
// ---------------------------------------------------------------------------

export abstract class VenireNavIcon {
  abstract resolve(options: {
    readonly selected: boolean;
    readonly size: number;
    readonly color?: string;
  }): JSX.Element;

  get supportsPrismDock(): boolean {
    return this instanceof VenireGlyphIcon;
  }
}

export class VenireGlyphIcon extends VenireNavIcon {
  readonly glyph: string;
  readonly selectedGlyph?: string;

  constructor(glyph: string, options?: { readonly selectedGlyph?: string }) {
    super();
    this.glyph = glyph;
    this.selectedGlyph = options?.selectedGlyph;
  }

  glyphFor(options: { readonly selected: boolean }): string {
    return options.selected ? (this.selectedGlyph ?? this.glyph) : this.glyph;
  }

  resolve(options: {
    readonly selected: boolean;
    readonly size: number;
    readonly color?: string;
  }): JSX.Element {
    return (
      <Icon
        source={this.glyphFor({ selected: options.selected })}
        size={options.size}
        color={options.color}
      />
    );
  }
}

export class VenireIconDataIcon extends VenireNavIcon {
  readonly icon: string;
  readonly selectedIcon?: string;

  constructor(icon: string, options?: { readonly selectedIcon?: string }) {
    super();
    this.icon = icon;
    this.selectedIcon = options?.selectedIcon;
  }

  resolve(options: {
    readonly selected: boolean;
    readonly size: number;
    readonly color?: string;
  }): JSX.Element {
    const src = options.selected ? (this.selectedIcon ?? this.icon) : this.icon;
    return <Icon source={src} size={options.size} color={options.color} />;
  }
}

export class VenireWidgetIcon extends VenireNavIcon {
  readonly icon: JSX.Element;
  readonly selectedIcon?: JSX.Element;

  constructor(icon: JSX.Element, options?: { readonly selectedIcon?: JSX.Element }) {
    super();
    this.icon = icon;
    this.selectedIcon = options?.selectedIcon;
  }

  resolve(options: {
    readonly selected: boolean;
    readonly size: number;
    readonly color?: string;
  }): JSX.Element {
    return options.selected ? (this.selectedIcon ?? this.icon) : this.icon;
  }
}

export class VenireDockDestination {
  readonly label: string;
  readonly icon: VenireNavIcon;
  readonly selectedIcon?: VenireNavIcon;
  readonly badgeCount?: number;
  readonly shortcut?: string;
  readonly energyFamily?: VenireEnergyAccentFamily;
  readonly layers?: VenireNavigationLayers;
  readonly layeredIcon: boolean;

  constructor(options: {
    readonly label: string;
    readonly icon: VenireNavIcon;
    readonly selectedIcon?: VenireNavIcon;
    readonly badgeCount?: number;
    readonly shortcut?: string;
    readonly energyFamily?: VenireEnergyAccentFamily;
    readonly layers?: VenireNavigationLayers;
    readonly layeredIcon?: boolean;
  }) {
    this.label = options.label;
    this.icon = options.icon;
    this.selectedIcon = options.selectedIcon;
    this.badgeCount = options.badgeCount;
    this.shortcut = options.shortcut;
    this.energyFamily = options.energyFamily;
    this.layers = options.layers;
    this.layeredIcon = options.layeredIcon ?? false;
  }

  get effectiveSelectedIcon(): VenireNavIcon {
    return this.selectedIcon ?? this.icon;
  }

  buildNavigationIcon(options: {
    readonly selected: boolean;
    readonly progress: number;
    readonly size: number;
    readonly color: string;
    readonly onPill?: boolean;
    readonly reduceMotion?: boolean;
    readonly drag?: { readonly position: number; readonly index: number };
  }): JSX.Element {
    const resolveIcon = (side: number, ink: string) =>
      (options.selected ? this.effectiveSelectedIcon : this.icon).resolve({
        selected: options.selected,
        size: side,
        color: ink,
      });
    const pair = this.layers;
    if (!pair || !this.layeredIcon) {
      return resolveIcon(options.size, options.color);
    }
    const progress =
      options.drag && !options.reduceMotion
        ? 1 - Math.max(0, Math.min(1, Math.abs(options.drag.position - options.drag.index)))
        : options.progress;
    return (
      <VenireNavigationMark
        layers={pair}
        family={this.energyFamily ?? "blue"}
        size={options.size}
        selected={options.selected}
        progress={progress}
        reduceMotion={options.reduceMotion ?? false}
        onPill={options.onPill ?? true}
        iconBuilder={resolveIcon}
      />
    );
  }
}

export enum VenireDockStyle {
  calmBottom = "calmBottom",
  calmRail = "calmRail",
  prismDock = "prismDock",
  expressiveFloating = "expressiveFloating",
  expressiveDocked = "expressiveDocked",
  /** @deprecated salomon_bottom_bar will be removed in a later release */
  legacySalomon = "legacySalomon",
}

export enum VenireDockLabelMode {
  selectedOnly = "selectedOnly",
  always = "always",
  iconOnly = "iconOnly",
}

export enum VenireDockAnchor {
  bottomCenter = "bottomCenter",
  bottomStart = "bottomStart",
  bottomEnd = "bottomEnd",
  floatingBeside = "floatingBeside",
  topBar = "topBar",
}

export enum VenireBubblePlacement {
  floatingAboveDock = "floatingAboveDock",
  inBottomDock = "inBottomDock",
  inTopBar = "inTopBar",
}

