/**
 * Shaped Expressive Widgets reusing `nsh-m3@0.3.3` `<Shape>`, `<Icon>`, and `nsh/base` `Button`.
 *
 * Flutter source of truth:
 * - `flutter/packages/venire_shapes/lib/src/venire_shaped_widgets.dart`
 * - `flutter/packages/venire_design_system/lib/src/ui/venire_page_badge.dart`
 * - `flutter/packages/venire_design_system/lib/src/expressive_settings_list.dart` (`VenireTonalIconBadge`)
 *
 * Zero custom polygon drawing: all silhouettes delegate directly to `nsh-m3` `<Shape>`.
 */

import { computed, signal, View, type JSX } from "nsh";
import { Button } from "nsh/base";
import { Icon, Shape, type ColorRole, type MaterialShape } from "nsh-m3";
import { useVenireMotion } from "./expressive_motion";
import {
  resolveSurfaceShapeKind,
  useVenireShapeConfig,
  VENIRE_ENTITY_SHAPES,
  type VenireEntityShape,
  type VenireShapeSurface,
} from "./expressive_shapes";
import { useVenireExpressiveTheme } from "./expressive_theme";

export interface VenireShapedBoxProps {
  readonly surface?: VenireShapeSurface;
  readonly entityShape?: VenireEntityShape;
  readonly salt?: number;
  readonly overrideKind?: MaterialShape | null;
  readonly size?: number;
  readonly containerColor?: ColorRole;
  readonly contentColor?: ColorRole;
  readonly fallbackRadius?: number;
  readonly rotation?: number;
  readonly accessibilityLabel?: string;
  readonly children?: JSX.Element;
  readonly testID?: string;
}

/**
 * Global-shape-aware container. Renders `nsh-m3` `<Shape>` when morphing is enabled,
 * and falls back cleanly to a rounded `<View>` (`fallbackRadius`, default 12dp) when disabled.
 */
export function VenireShapedBox(props: VenireShapedBoxProps) {
  const shapeConfig = useVenireShapeConfig();
  const theme = useVenireExpressiveTheme();

  const resolvedShape = computed<MaterialShape | null>(() => {
    const explicit = props.entityShape ? VENIRE_ENTITY_SHAPES[props.entityShape] : props.overrideKind;
    return resolveSurfaceShapeKind(shapeConfig(), props.surface ?? "badge", {
      salt: props.salt ?? 0,
      overrideKind: explicit ?? null,
    });
  });

  const fallbackBg = computed(() => {
    const role = props.containerColor ?? "primaryContainer";
    const c = theme().colors;
    switch (role) {
      case "primary":
        return c.primary;
      case "secondary":
        return c.secondary;
      case "secondaryContainer":
        return c.secondaryContainer;
      case "tertiary":
        return c.tertiary;
      case "tertiaryContainer":
        return c.tertiaryContainer;
      case "error":
        return c.error;
      case "errorContainer":
        return c.error;
      case "surface":
        return c.surface;
      case "surfaceContainerLowest":
        return c.surfaceContainerLowest;
      case "surfaceContainerLow":
        return c.surfaceContainerLow;
      case "surfaceContainer":
        return c.surfaceContainer;
      case "surfaceContainerHigh":
        return c.surfaceContainerHigh;
      case "surfaceContainerHighest":
        return c.surfaceContainerHighest;
      case "primaryContainer":
      default:
        return c.primaryContainer;
    }
  });

  const size = () => props.size ?? 48;

  return (
    <>
      {resolvedShape() ? (
        <View
          testID={props.testID}
          accessibilityLabel={props.accessibilityLabel}
          style={{ flexShrink: 0 }}
        >
          <Shape
            shape={resolvedShape()!}
            size={size()}
            containerColor={props.containerColor ?? "primaryContainer"}
            contentColor={props.contentColor ?? "onPrimaryContainer"}
            rotation={props.rotation ?? 0}
          >
            {props.children}
          </Shape>
        </View>
      ) : (
        <View
          testID={props.testID}
          accessibilityLabel={props.accessibilityLabel}
          style={{
            width: size(),
            height: size(),
            flexShrink: 0,
            borderRadius: props.fallbackRadius ?? 12,
            borderCurve: "continuous",
            backgroundColor: fallbackBg(),
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {props.children}
        </View>
      )}
    </>
  );
}

export interface VenireShapedButtonProps {
  readonly iconSource: string;
  readonly accessibilityLabel: string;
  readonly onPress?: () => void;
  readonly surface?: VenireShapeSurface;
  readonly salt?: number;
  readonly overrideKind?: MaterialShape | null;
  readonly size?: number;
  readonly containerColor?: ColorRole;
  readonly contentColor?: ColorRole;
  readonly fallbackRadius?: number;
  readonly disabled?: boolean;
  readonly testID?: string;
}

/** Expressive shaped action button (48dp default target, respects motion tier). */
export function VenireShapedButton(props: VenireShapedButtonProps) {
  const motion = useVenireMotion();
  const pressed = signal(false);

  const size = () => props.size ?? 48;
  const hitSize = () => Math.max(44, size());
  const scale = () => (pressed() && !props.disabled && !motion().isOff ? 0.94 : 1.0);

  return (
    <Button
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
      accessibilityState={{ disabled: props.disabled ?? false }}
      disabled={props.disabled ?? false}
      onPress={() => {
        if (!props.disabled) props.onPress?.();
      }}
      onPressDown={() => {
        if (!props.disabled) pressed.set(true);
      }}
      onPressUp={() => pressed.set(false)}
      style={{
        width: hitSize(),
        height: hitSize(),
        flexShrink: 0,
        alignItems: "center",
        justifyContent: "center",
        opacity: props.disabled ? 0.42 : 1,
        transform: [{ scale: scale() }],
      }}
    >
      <VenireShapedBox
        surface={props.surface ?? "hero"}
        salt={props.salt ?? 0}
        overrideKind={props.overrideKind ?? null}
        size={size()}
        containerColor={props.containerColor ?? "primary"}
        contentColor={props.contentColor ?? "onPrimary"}
        fallbackRadius={props.fallbackRadius ?? 16}
      >
        <Icon source={props.iconSource} size={Math.round(size() * 0.44)} />
      </VenireShapedBox>
    </Button>
  );
}

export type VenirePageBadgeFamily = "blue" | "cyan" | "red" | "violet" | "yellow" | "green";

export interface VenirePageBadgeProps {
  readonly iconSource: string;
  readonly family: VenirePageBadgeFamily;
  readonly shape: MaterialShape;
  readonly size?: number;
  readonly testID?: string;
}

function resolveEnergyBadgeColors(
  family: VenirePageBadgeFamily,
  colors: ReturnType<ReturnType<typeof useVenireExpressiveTheme>>["colors"],
): { bg: string; fg: string } {
  switch (family) {
    case "blue":
      return { bg: colors.primary, fg: colors.onPrimary };
    case "cyan":
      return { bg: colors.tertiaryContainer, fg: colors.onTertiaryContainer };
    case "red":
      return { bg: colors.error, fg: colors.onError };
    case "violet":
      return { bg: colors.secondaryContainer, fg: colors.onSecondaryContainer };
    case "yellow":
      return { bg: colors.primaryContainer, fg: colors.onPrimaryContainer };
    case "green":
      return { bg: colors.tertiary, fg: colors.onTertiary };
  }
}

/**
 * Decorative dual-layered title companion badge matching `VenirePageBadge`.
 * In Expressive mode, composes two `nsh-m3` `<Shape>` layers with palette roles.
 */
export function VenirePageBadge(props: VenirePageBadgeProps) {
  const theme = useVenireExpressiveTheme();
  const size = () => props.size ?? 28;

  const roles = computed<{ face: ColorRole; ink: ColorRole; underlay: ColorRole }>(() => {
    if (props.family === "blue" || props.family === "cyan") {
      return { face: "primary", ink: "onPrimary", underlay: "tertiaryContainer" };
    }
    if (props.family === "red" || props.family === "violet") {
      return { face: "tertiary", ink: "onTertiary", underlay: "primaryContainer" };
    }
    return { face: "secondary", ink: "onSecondary", underlay: "primaryContainer" };
  });

  const energyColors = () => resolveEnergyBadgeColors(props.family, theme().colors);

  return (
    <View
      testID={props.testID}
      accessibilityElementsHidden
      style={{ width: size(), height: size(), flexShrink: 0, position: "relative" }}
    >
      {theme().isEnergy ? (
        <View
          style={{
            width: size(),
            height: size(),
            borderRadius: Math.round(size() * 0.34),
            backgroundColor: energyColors().bg,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon
            source={props.iconSource}
            size={Math.round(size() * 0.52)}
            color={energyColors().fg}
          />
        </View>
      ) : (
        <>
          <View style={{ position: "absolute", top: 0, left: 0 }}>
            <Shape
              shape="circle"
              size={Math.round(size() * 0.8)}
              containerColor={roles().underlay}
            />
          </View>
          <View style={{ position: "absolute", right: 0, bottom: 0 }}>
            <Shape
              shape={props.shape}
              size={Math.round(size() * 0.88)}
              containerColor={roles().face}
              contentColor={roles().ink}
            >
              <Icon source={props.iconSource} size={Math.round(size() * 0.5)} />
            </Shape>
          </View>
        </>
      )}
    </View>
  );
}

export interface VenireTonalIconBadgeProps {
  readonly iconSource: string;
  readonly active?: boolean;
  readonly size?: number;
  readonly testID?: string;
}

/**
 * 36x36 tonal squircle icon badge (`11dp` resting -> `14dp` active) matching
 * `VenireTonalIconBadge` in `expressive_settings_list.dart`.
 */
export function VenireTonalIconBadge(props: VenireTonalIconBadgeProps) {
  const theme = useVenireExpressiveTheme();
  const size = () => props.size ?? 36;
  const active = () => props.active ?? false;

  const bg = () => {
    const t = theme();
    if (active()) return t.isEnergy ? t.colors.primary : t.colors.primaryContainer;
    return t.isEnergy ? t.colors.surfaceContainer : t.colors.surfaceContainerHighest;
  };

  const fg = () => {
    const t = theme();
    if (!active()) return t.colors.onSurfaceVariant;
    return t.isEnergy ? t.colors.onPrimary : t.colors.onPrimaryContainer;
  };

  return (
    <View
      testID={props.testID}
      accessibilityElementsHidden
      accessibilityState={{ selected: active() }}
      style={{
        width: size(),
        height: size(),
        flexShrink: 0,
        borderRadius: active() ? 14 : 11,
        backgroundColor: bg(),
        borderWidth: theme().isEnergy && !active() ? 1 : 0,
        borderColor: theme().colors.outlineVariant,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Icon source={props.iconSource} size={Math.round(size() * 0.52)} color={fg()} />
    </View>
  );
}
