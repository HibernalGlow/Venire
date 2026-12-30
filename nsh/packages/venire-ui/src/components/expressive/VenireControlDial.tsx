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

import { Text, View, signal, type JSX } from "nsh";
import { Badge, ButtonGroup, ButtonGroupItem, Icon, IconButton, Shape } from "nsh-m3";
import {
  AUTO_AWESOME as ADD_CIRCLE,
  CLOSE,
} from "nsh-m3/icons/rounded";
import { configureVenireLayoutSpring, useVenireMotion } from "./expressive_motion";
import { useVenireExpressiveTheme } from "./expressive_theme";
import { VENIRE_SHAPE_TOKENS, VenireSuperellipseSurface } from "./VenireSuperellipse";

export type VenireControlDialPlacement =
  | "auto"
  | "dial_bottom_right"
  | "dial_bottom_left"
  | "bar_bottom_center"
  | "bar_bottom_left"
  | "bar_bottom_right";

export type VenireControlDialBarDisplayMode = "expanded" | "iconOnly" | "selectedLabel";

export interface VenireControlDialPlacementMeta {
  readonly id: VenireControlDialPlacement;
  readonly label: string;
  readonly shortLabel: string;
  readonly isBar: boolean;
  readonly isRightAnchored: boolean;
}

export const VENIRE_DIAL_PLACEMENT_META: Readonly<
  Record<VenireControlDialPlacement, VenireControlDialPlacementMeta>
> = {
  auto: {
    id: "auto",
    label: "自动（手机左下转盘 / 桌面底部栏）",
    shortLabel: "自动",
    isBar: false,
    isRightAnchored: false,
  },
  dial_bottom_right: {
    id: "dial_bottom_right",
    label: "右下角扇形转盘",
    shortLabel: "右下转盘",
    isBar: false,
    isRightAnchored: true,
  },
  dial_bottom_left: {
    id: "dial_bottom_left",
    label: "左下角扇形转盘",
    shortLabel: "左下转盘",
    isBar: false,
    isRightAnchored: false,
  },
  bar_bottom_center: {
    id: "bar_bottom_center",
    label: "底部居中工具栏",
    shortLabel: "底部居中栏",
    isBar: true,
    isRightAnchored: false,
  },
  bar_bottom_left: {
    id: "bar_bottom_left",
    label: "底部左下工具栏",
    shortLabel: "左下栏",
    isBar: true,
    isRightAnchored: false,
  },
  bar_bottom_right: {
    id: "bar_bottom_right",
    label: "底部右下工具栏",
    shortLabel: "右下栏",
    isBar: true,
    isRightAnchored: true,
  },
};

const VALID_PLACEMENTS = new Set<VenireControlDialPlacement>([
  "auto",
  "dial_bottom_right",
  "dial_bottom_left",
  "bar_bottom_center",
  "bar_bottom_left",
  "bar_bottom_right",
]);

const VALID_BAR_MODES = new Set<VenireControlDialBarDisplayMode>([
  "expanded",
  "iconOnly",
  "selectedLabel",
]);

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/** Resolves `"auto"` placement: phone -> `dial_bottom_left`, desktop -> `bar_bottom_center`. */
export function resolveVenireDialPlacement(
  placement: VenireControlDialPlacement,
  isPhone: boolean,
): Exclude<VenireControlDialPlacement, "auto"> {
  if (placement === "auto") {
    return isPhone ? "dial_bottom_left" : "bar_bottom_center";
  }
  return placement;
}

export function isVenireDialBarPlacement(placement: VenireControlDialPlacement): boolean {
  return (
    placement === "bar_bottom_center" ||
    placement === "bar_bottom_left" ||
    placement === "bar_bottom_right"
  );
}

export function isVenireDialRightAnchored(placement: VenireControlDialPlacement): boolean {
  return placement === "dial_bottom_right" || placement === "bar_bottom_right";
}

/**
 * Exact Flutter `computeVenireDialInwardAngles(count)` angle distribution (degrees).
 * Angles are computed for a bottom-left anchored dial radiating inward toward top-right.
 * Right-anchored dials mirror via `180 - deg`.
 */
export function computeVenireDialInwardAngles(count: number): readonly number[] {
  const safeCount = Number.isFinite(count) ? count : 1;
  const n = Math.max(1, Math.floor(safeCount));
  if (n === 1) return [45];
  if (n === 2) return [15, 75];
  if (n === 3) return [0, 45, 90];
  if (n === 4) return [0, 45, 90, 115];
  const out: number[] = [];
  const start = -10;
  const end = 120;
  const step = (end - start) / (n - 1);
  for (let i = 0; i < n; i += 1) {
    out.push(start + step * i);
  }
  return out;
}

export interface VenireControlDialActionSpec<T extends string = string> {
  readonly id: T;
  readonly label: string;
  /** Inline Material SVG markup passed to `nsh-m3` `<Icon source={...} />`. */
  readonly iconSvg: string;
  readonly selected?: boolean;
  readonly destructive?: boolean;
  readonly badgeCount?: number;
  readonly disabled?: boolean;
}

export interface VenireControlDialBindings<T extends string = string> {
  readonly placement: VenireControlDialPlacement;
  readonly tapAction: T;
  readonly radialActions: readonly T[];
  readonly radius: number;
  readonly buttonSize: number;
  readonly longPressDelayMs: number;
  readonly hapticsEnabled: boolean;
  readonly barDisplayMode: VenireControlDialBarDisplayMode;
}

export const VENIRE_DIAL_DEFAULTS = {
  placement: "auto" as VenireControlDialPlacement,
  radius: 92,
  radiusMin: 72,
  radiusMax: 128,
  buttonSize: 52,
  buttonSizeMin: 42,
  buttonSizeMax: 64,
  longPressDelayMs: 140,
  longPressDelayMin: 60,
  longPressDelayMax: 400,
  hapticsEnabled: true,
  barDisplayMode: "selectedLabel" as VenireControlDialBarDisplayMode,
  maxRadialActions: 8,
  thumbSize: 58,
} as const;

export function normalizeVenireDialBindings<T extends string>(
  raw: Partial<VenireControlDialBindings<T>>,
  fallbackTap: T,
  fallbackRadial: readonly T[],
): VenireControlDialBindings<T> {
  const placement =
    raw.placement && VALID_PLACEMENTS.has(raw.placement)
      ? raw.placement
      : VENIRE_DIAL_DEFAULTS.placement;
  const radialSource =
    raw.radialActions && raw.radialActions.length > 0 ? raw.radialActions : fallbackRadial;
  const radialActions = radialSource.slice(0, VENIRE_DIAL_DEFAULTS.maxRadialActions);
  const safeRadial = radialActions.length > 0 ? radialActions : [fallbackTap];
  const barDisplayMode =
    raw.barDisplayMode && VALID_BAR_MODES.has(raw.barDisplayMode)
      ? raw.barDisplayMode
      : VENIRE_DIAL_DEFAULTS.barDisplayMode;

  return {
    placement,
    tapAction: raw.tapAction ?? fallbackTap,
    radialActions: safeRadial,
    radius: clamp(
      raw.radius ?? VENIRE_DIAL_DEFAULTS.radius,
      VENIRE_DIAL_DEFAULTS.radiusMin,
      VENIRE_DIAL_DEFAULTS.radiusMax,
    ),
    buttonSize: clamp(
      raw.buttonSize ?? VENIRE_DIAL_DEFAULTS.buttonSize,
      VENIRE_DIAL_DEFAULTS.buttonSizeMin,
      VENIRE_DIAL_DEFAULTS.buttonSizeMax,
    ),
    longPressDelayMs: Math.round(
      clamp(
        raw.longPressDelayMs ?? VENIRE_DIAL_DEFAULTS.longPressDelayMs,
        VENIRE_DIAL_DEFAULTS.longPressDelayMin,
        VENIRE_DIAL_DEFAULTS.longPressDelayMax,
      ),
    ),
    hapticsEnabled: raw.hapticsEnabled ?? VENIRE_DIAL_DEFAULTS.hapticsEnabled,
    barDisplayMode,
  };
}

export function encodeControlDialBindings<T extends string>(
  bindings: VenireControlDialBindings<T>,
): Record<string, unknown> {
  return {
    placement: bindings.placement,
    tapAction: bindings.tapAction,
    radialActions: [...bindings.radialActions],
    radius: clamp(
      bindings.radius,
      VENIRE_DIAL_DEFAULTS.radiusMin,
      VENIRE_DIAL_DEFAULTS.radiusMax,
    ),
    buttonSize: clamp(
      bindings.buttonSize,
      VENIRE_DIAL_DEFAULTS.buttonSizeMin,
      VENIRE_DIAL_DEFAULTS.buttonSizeMax,
    ),
    longPressDelayMs: Math.round(
      clamp(
        bindings.longPressDelayMs,
        VENIRE_DIAL_DEFAULTS.longPressDelayMin,
        VENIRE_DIAL_DEFAULTS.longPressDelayMax,
      ),
    ),
    hapticsEnabled: bindings.hapticsEnabled,
    barDisplayMode: bindings.barDisplayMode,
  };
}

/**
 * Decodes serialized dial bindings with backward compatibility for legacy 4-slot keys:
 * `horizontal`, `diagonal`, `up`, `extra`, `longPress`.
 */
export function decodeControlDialBindings<T extends string>(
  json: Record<string, unknown> | null | undefined,
  allowedIds: readonly T[],
  fallbackTap: T,
  fallbackRadial: readonly T[],
): VenireControlDialBindings<T> {
  const allowed = new Set<string>(allowedIds);
  const pickAction = (value: unknown): T | null => {
    if (typeof value === "string" && allowed.has(value)) return value as T;
    return null;
  };

  if (!json) {
    return normalizeVenireDialBindings({}, fallbackTap, fallbackRadial);
  }

  let radial: T[] = [];
  if (Array.isArray(json.radialActions)) {
    radial = json.radialActions
      .map((item) => pickAction(item))
      .filter((item): item is T => item !== null);
  } else {
    // Legacy 4-slot migration: horizontal -> diagonal -> up -> extra -> longPress
    const legacyKeys = ["horizontal", "diagonal", "up", "extra", "longPress"];
    for (const key of legacyKeys) {
      const hit = pickAction(json[key]);
      if (hit && !radial.includes(hit)) radial.push(hit);
    }
  }

  const rawPlacement =
    typeof json.placement === "string" && VALID_PLACEMENTS.has(json.placement as VenireControlDialPlacement)
      ? (json.placement as VenireControlDialPlacement)
      : VENIRE_DIAL_DEFAULTS.placement;

  const rawBarMode =
    typeof json.barDisplayMode === "string" &&
    VALID_BAR_MODES.has(json.barDisplayMode as VenireControlDialBarDisplayMode)
      ? (json.barDisplayMode as VenireControlDialBarDisplayMode)
      : VENIRE_DIAL_DEFAULTS.barDisplayMode;

  return normalizeVenireDialBindings(
    {
      placement: rawPlacement,
      tapAction: pickAction(json.tapAction) ?? fallbackTap,
      radialActions: radial.length > 0 ? radial : fallbackRadial,
      radius: typeof json.radius === "number" ? json.radius : VENIRE_DIAL_DEFAULTS.radius,
      buttonSize:
        typeof json.buttonSize === "number" ? json.buttonSize : VENIRE_DIAL_DEFAULTS.buttonSize,
      longPressDelayMs:
        typeof json.longPressDelayMs === "number"
          ? json.longPressDelayMs
          : VENIRE_DIAL_DEFAULTS.longPressDelayMs,
      hapticsEnabled:
        typeof json.hapticsEnabled === "boolean"
          ? json.hapticsEnabled
          : VENIRE_DIAL_DEFAULTS.hapticsEnabled,
      barDisplayMode: rawBarMode,
    },
    fallbackTap,
    fallbackRadial,
  );
}

const DEFAULT_THUMB_ICON_URI = ADD_CIRCLE;
const CLOSE_ICON_URI = CLOSE;

export interface VenireControlDialThumbProps {
  readonly iconSvg?: string;
  readonly accessibilityLabel: string;
  readonly size?: number;
  readonly expanded?: boolean;
  readonly badgeCount?: number;
  readonly onPress?: () => void;
  readonly testID?: string;
}

/**
 * Tactile squircle-thumb trigger (`size=58`, `radius=size*0.35`) reusing `nsh-m3`
 * `<Shape>`, `<Badge>`, and `<Icon>`.
 */
export function VenireControlDialThumb(props: VenireControlDialThumbProps) {
  const theme = useVenireExpressiveTheme();
  const rawSize = props.size ?? VENIRE_DIAL_DEFAULTS.thumbSize;
  const size = clamp(rawSize, 40, 96);
  const cornerRadius = size * 0.35;
  const iconSvg = props.expanded ? CLOSE_ICON_URI : (props.iconSvg ?? DEFAULT_THUMB_ICON_URI);

  const thumbBody = () => (
    <View
      testID={props.testID}
      accessibilityLabel={`${props.accessibilityLabel}${props.expanded ? "（已展开）" : ""}`}
      accessibilityState={{ expanded: props.expanded === true }}
      role="button"
      onPress={props.onPress}
      style={{
        width: size,
        height: size,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <VenireSuperellipseSurface
        radius={cornerRadius}
        fillColor={props.expanded ? theme().colors.primary : theme().colors.primaryContainer}
        borderColor={theme().colors.outlineVariant}
        borderWidth={1}
        style={{
          width: size,
          height: size,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Shape
          shape={props.expanded ? "cookie7Sided" : "softBurst"}
          size={Math.round(size * 0.72)}
          containerColor={props.expanded ? "primaryContainer" : "secondaryContainer"}
        >
          <Icon
            source={iconSvg}
            size={Math.round(size * 0.36)}
            color={props.expanded ? "onPrimaryContainer" : "onSecondaryContainer"}
          />
        </Shape>
      </VenireSuperellipseSurface>
    </View>
  );

  return props.badgeCount && props.badgeCount > 0 ? (
    <Badge count={props.badgeCount} containerColor="error" contentColor="onError">
      {thumbBody()}
    </Badge>
  ) : (
    thumbBody()
  );
}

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
    const radius = clamp(
      props.bindings.radius,
      VENIRE_DIAL_DEFAULTS.radiusMin,
      VENIRE_DIAL_DEFAULTS.radiusMax,
    );
    const buttonSize = clamp(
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

export interface VenireControlDialPreviewProps<T extends string = string> {
  readonly actions: readonly VenireControlDialActionSpec<T>[];
  readonly bindings: VenireControlDialBindings<T>;
  readonly isPhone?: boolean;
  readonly testID?: string;
}

/**
 * `168px` live preview stage matching Flutter `VenireControlDialPreview`.
 */
export function VenireControlDialPreview<T extends string = string>(
  props: VenireControlDialPreviewProps<T>,
) {
  const theme = useVenireExpressiveTheme();
  const resolved = resolveVenireDialPlacement(props.bindings.placement, props.isPhone === true);
  const meta = VENIRE_DIAL_PLACEMENT_META[resolved];
  const radius = Math.round(
    clamp(props.bindings.radius, VENIRE_DIAL_DEFAULTS.radiusMin, VENIRE_DIAL_DEFAULTS.radiusMax),
  );
  const count = Math.min(
    VENIRE_DIAL_DEFAULTS.maxRadialActions,
    Math.max(1, props.bindings.radialActions.length),
  );
  const petals = props.actions.slice(0, count);
  const angles = computeVenireDialInwardAngles(petals.length);
  const anchoredRight = isVenireDialRightAnchored(resolved);

  return (
    <VenireSuperellipseSurface
      testID={props.testID}
      radius={VENIRE_SHAPE_TOKENS.extraLarge}
      fillColor={theme().colors.surfaceContainerLow}
      borderColor={theme().colors.outlineVariant}
      borderWidth={1}
      style={{
        height: 168,
        paddingLeft: 16,
        paddingRight: 16,
        paddingTop: 12,
        paddingBottom: 12,
        justifyContent: "space-between",
        overflow: "hidden",
      }}
    >
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <Text
          style={{
            fontSize: 12,
            fontWeight: "600",
            color: theme().colors.onSurface,
            flexShrink: 1,
            minWidth: 0,
          }}
        >
          {`实时预览 · ${meta.label}`}
        </Text>
        <Text
          style={{
            fontSize: 11,
            color: theme().colors.onSurfaceVariant,
            flexShrink: 0,
          }}
        >
          {`${petals.length} 扇叶 · R${radius}`}
        </Text>
      </View>

      {isVenireDialBarPlacement(resolved) ? (
        <View
          style={{
            flex: 1,
            justifyContent: "flex-end",
            alignItems:
              resolved === "bar_bottom_left"
                ? "flex-start"
                : resolved === "bar_bottom_right"
                  ? "flex-end"
                  : "center",
            paddingBottom: 6,
          }}
        >
          <ButtonGroup variant="connected" size="small">
            {petals.slice(0, 5).map((action, idx) => (
              <ButtonGroupItem
                label={
                  props.bindings.barDisplayMode === "expanded" ||
                  (props.bindings.barDisplayMode === "selectedLabel" && idx === 0)
                    ? action.label
                    : ""
                }
                leadingIcon={<Icon source={action.iconSvg} size={14} />}
                selected={idx === 0}
              />
            ))}
          </ButtonGroup>
        </View>
      ) : (
        <View style={{ flex: 1, position: "relative" }}>
          {petals.map((action, idx) => {
            const baseDeg = angles[idx] ?? 45;
            const deg = anchoredRight ? 180 - baseDeg : baseDeg;
            const rad = (deg * Math.PI) / 180;
            const previewR = Math.round(radius * 0.68);
            const ox = anchoredRight ? 260 : 32;
            const oy = 98;
            return (
              <View
                style={{
                  position: "absolute",
                  left: Math.round(ox + Math.cos(rad) * previewR - 14),
                  top: Math.round(oy - Math.sin(rad) * previewR - 14),
                }}
              >
                <Shape shape="circle" size={28} containerColor="secondaryContainer">
                  <Icon source={action.iconSvg} size={14} color="onSecondaryContainer" />
                </Shape>
              </View>
            );
          })}
          <View
            style={{
              position: "absolute",
              left: (anchoredRight ? 260 : 32) - 18,
              top: 98 - 18,
            }}
          >
            <Shape shape="cookie7Sided" size={36} containerColor="primaryContainer">
              <Icon source={DEFAULT_THUMB_ICON_URI} size={16} color="onPrimaryContainer" />
            </Shape>
          </View>
        </View>
      )}
    </VenireSuperellipseSurface>
  );
}
