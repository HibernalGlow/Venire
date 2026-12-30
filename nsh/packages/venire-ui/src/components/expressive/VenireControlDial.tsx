/**
 * Venire Material 3 Expressive Control Dial & Connected Dock Bar.
 *
 * Flutter source of truth:
 * - `flutter/packages/venire_design_system/lib/src/ui/venire_control_dial.dart`
 *
 * Reuses `nsh-m3@0.3.3` (`ButtonGroup`, `ButtonGroupItem`, `IconButton`, `Badge`,
 * `Shape`, `Icon`, `Card`) and Batch 1/2 expressive modules (`VenireSuperellipseSurface`,
 * `useVenireExpressiveTheme`, `useVenireMotion`, `configureVenireLayoutSpring`).
 */

import { View, signal } from "nsh";
import { ButtonGroup, ButtonGroupItem, Icon, IconButton } from "nsh-m3";
import { configureVenireLayoutSpring, useVenireMotion } from "./expressive_motion";
import { useVenireExpressiveTheme } from "./expressive_theme";
import { VENIRE_SHAPE_TOKENS, VenireSuperellipseSurface } from "./VenireSuperellipse";
import {
  VENIRE_DIAL_DEFAULTS,
  VenireControlDialThumb,
  clampDialValue,
  computeVenireDialInwardAngles,
  isVenireDialBarPlacement,
  isVenireDialRightAnchored,
  resolveVenireDialPlacement,
  type VenireControlDialActionSpec,
  type VenireControlDialBindings,
} from "./VenireControlDialParts";

export {
  VENIRE_DIAL_DEFAULTS,
  VENIRE_DIAL_PLACEMENT_META,
  VenireControlDialPreview,
  VenireControlDialThumb,
  computeVenireDialInwardAngles,
  decodeControlDialBindings,
  encodeControlDialBindings,
  isVenireDialBarPlacement,
  isVenireDialRightAnchored,
  normalizeVenireDialBindings,
  resolveVenireDialPlacement,
  type VenireControlDialActionSpec,
  type VenireControlDialBarDisplayMode,
  type VenireControlDialBindings,
  type VenireControlDialPlacement,
  type VenireControlDialPlacementMeta,
  type VenireControlDialPreviewProps,
  type VenireControlDialThumbProps,
} from "./VenireControlDialParts";

export interface VenireControlDialProps<T extends string = string> {
  readonly actions: readonly VenireControlDialActionSpec<T>[];
  readonly bindings: VenireControlDialBindings<T>;
  readonly isPhone?: boolean;
  readonly activeActionId?: T | null;
  readonly expanded?: boolean;
  readonly onExpandedChange?: (expanded: boolean) => void;
  readonly onAction?: (id: T) => void;
  readonly thumbBadgeCount?: number;
  readonly testID?: string;
}

/**
 * Dual-mode Venire Expressive control surface:
 * - Bar mode (`bar_bottom_center` / `bar_bottom_left` / `bar_bottom_right`): `nsh-m3` connected `ButtonGroup` dock.
 * - Dial mode (`dial_bottom_left` / `dial_bottom_right`): radial fan of `nsh-m3` `IconButton` petals around `VenireControlDialThumb`.
 */
export function VenireControlDial<T extends string = string>(props: VenireControlDialProps<T>) {
  const theme = useVenireExpressiveTheme();
  const motion = useVenireMotion();
  const internalExpanded = signal(false);

  const isExpanded = () => (props.expanded !== undefined ? props.expanded : internalExpanded());
  const setExpanded = (next: boolean) => {
    configureVenireLayoutSpring("overlayPopover", motion().tier, motion().systemReducedMotion);
    if (props.onExpandedChange) {
      props.onExpandedChange(next);
    } else {
      internalExpanded.set(next);
    }
  };

  const actionMap = () => {
    const map = new Map<T, VenireControlDialActionSpec<T>>();
    for (const action of props.actions) {
      map.set(action.id, action);
    }
    return map;
  };

  const orderedPetals = () => {
    const map = actionMap();
    const out: VenireControlDialActionSpec<T>[] = [];
    for (const id of props.bindings.radialActions.slice(0, VENIRE_DIAL_DEFAULTS.maxRadialActions)) {
      const found = map.get(id);
      if (found) out.push(found);
    }
    if (out.length === 0 && props.actions.length > 0) {
      out.push(props.actions[0]);
    }
    return out;
  };

  const resolvedPlacement = () =>
    resolveVenireDialPlacement(props.bindings.placement, props.isPhone === true);

  const renderBarMode = () => {
    const petals = orderedPetals();
    const mode = props.bindings.barDisplayMode;
    const alignItems =
      resolvedPlacement() === "bar_bottom_left"
        ? "flex-start"
        : resolvedPlacement() === "bar_bottom_right"
          ? "flex-end"
          : "center";

    return (
      <View
        testID={props.testID}
        style={{
          width: "100%",
          alignItems,
          paddingLeft: 12,
          paddingRight: 12,
          paddingBottom: 12,
        }}
      >
        <VenireSuperellipseSurface
          radius={VENIRE_SHAPE_TOKENS.extraLarge}
          fillColor={theme().colors.surfaceContainerHigh}
          borderColor={theme().colors.outlineVariant}
          borderWidth={1}
          style={{
            paddingLeft: 8,
            paddingRight: 8,
            paddingTop: 6,
            paddingBottom: 6,
            maxWidth: "100%",
            flexShrink: 1,
          }}
        >
          {mode === "iconOnly" ? (
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", flexWrap: "wrap", gap: 4 }}>
              {petals.map((action) => {
                const selected = action.selected === true || props.activeActionId === action.id;
                return (
                  <IconButton
                    accessibilityLabel={`${action.label}${selected ? "（已选中）" : ""}${action.disabled === true ? "（已禁用）" : ""}`}
                    accessibilityState={{ selected, disabled: action.disabled === true }}
                    variant={selected ? "filled" : "text"}
                    shape={selected ? "square" : "round"}
                    size="small"
                    selected={selected}
                    disabled={action.disabled === true}
                    onPress={() => {
                      if (action.disabled === true) return;
                      props.onAction?.(action.id);
                    }}
                  >
                    <Icon
                      source={action.iconSvg}
                      size={18}
                      color={selected ? "onPrimary" : action.destructive ? "error" : "onSurface"}
                    />
                  </IconButton>
                );
              })}
            </View>
          ) : (
            <ButtonGroup variant="connected" size="small">
              {petals.map((action) => {
                const selected = action.selected === true || props.activeActionId === action.id;
                const showLabel = mode === "expanded" || selected;
                return (
                  <ButtonGroupItem
                    label={showLabel ? action.label : ""}
                    leadingIcon={
                      <Icon
                        source={action.iconSvg}
                        size={16}
                        color={selected ? "onSecondaryContainer" : action.destructive ? "error" : "onSurfaceVariant"}
                      />
                    }
                    selected={selected}
                    disabled={action.disabled === true}
                    onPress={() => props.onAction?.(action.id)}
                  />
                );
              })}
            </ButtonGroup>
          )}
        </VenireSuperellipseSurface>
      </View>
    );
  };

  const renderRadialMode = () => {
    const petals = orderedPetals();
    const anchoredRight = isVenireDialRightAnchored(resolvedPlacement());
    const angles = computeVenireDialInwardAngles(petals.length);
    const radius = clampDialValue(
      props.bindings.radius,
      VENIRE_DIAL_DEFAULTS.radiusMin,
      VENIRE_DIAL_DEFAULTS.radiusMax,
    );
    const buttonSize = clampDialValue(
      props.bindings.buttonSize,
      VENIRE_DIAL_DEFAULTS.buttonSizeMin,
      VENIRE_DIAL_DEFAULTS.buttonSizeMax,
    );
    const thumbSize = VENIRE_DIAL_DEFAULTS.thumbSize;
    const stageSize = Math.ceil(radius + buttonSize + thumbSize * 0.5 + 16);
    const originX = anchoredRight ? stageSize - thumbSize * 0.5 - 8 : thumbSize * 0.5 + 8;
    const originY = stageSize - thumbSize * 0.5 - 8;
    const tapSpec = actionMap().get(props.bindings.tapAction) ?? petals[0];

    return (
      <View
        testID={props.testID}
        style={{
          width: stageSize,
          height: stageSize,
          position: "relative",
        }}
      >
        {isExpanded()
          ? petals.map((action, idx) => {
              const baseDeg = angles[idx] ?? 45;
              const deg = anchoredRight ? 180 - baseDeg : baseDeg;
              const rad = (deg * Math.PI) / 180;
              const cx = originX + Math.cos(rad) * radius;
              const cy = originY - Math.sin(rad) * radius;
              const selected = action.selected === true || props.activeActionId === action.id;
              return (
                <View
                  style={{
                    position: "absolute",
                    left: Math.round(cx - buttonSize * 0.5),
                    top: Math.round(cy - buttonSize * 0.5),
                    width: buttonSize,
                    height: buttonSize,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <IconButton
                    accessibilityLabel={`${action.label}${selected ? "（已选中）" : ""}${action.disabled === true ? "（已禁用）" : ""}`}
                    accessibilityState={{ selected, disabled: action.disabled === true }}
                    variant={selected ? "filled" : "tonal"}
                    shape={selected ? "square" : "round"}
                    size="medium"
                    selected={selected}
                    disabled={action.disabled === true}
                    onPress={() => {
                      if (action.disabled === true) return;
                      props.onAction?.(action.id);
                      setExpanded(false);
                    }}
                  >
                    <Icon
                      source={action.iconSvg}
                      size={20}
                      color={selected ? "onPrimary" : action.destructive ? "error" : "onSecondaryContainer"}
                    />
                  </IconButton>
                </View>
              );
            })
          : null}

        <View
          style={{
            position: "absolute",
            left: Math.round(originX - thumbSize * 0.5),
            top: Math.round(originY - thumbSize * 0.5),
          }}
        >
          <VenireControlDialThumb
            iconSvg={tapSpec?.iconSvg}
            accessibilityLabel={isExpanded() ? "收起快捷转盘" : (tapSpec?.label ?? "展开快捷转盘")}
            size={thumbSize}
            expanded={isExpanded()}
            badgeCount={props.thumbBadgeCount}
            onPress={() => setExpanded(!isExpanded())}
          />
        </View>
      </View>
    );
  };

  return isVenireDialBarPlacement(resolvedPlacement()) ? renderBarMode() : renderRadialMode();
}
