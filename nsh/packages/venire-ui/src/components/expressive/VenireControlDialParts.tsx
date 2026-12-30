/**
 * Venire Material 3 Expressive Control Dial shared types, geometry helpers,
 * binding codecs, and standalone subcomponents (`Thumb` & `Preview`).
 */

import { Text, View } from "nsh";
import { Badge, ButtonGroup, ButtonGroupItem, Icon, Shape } from "nsh-m3";
import {
  AUTO_AWESOME as ADD_CIRCLE,
  CLOSE,
} from "nsh-m3/icons/rounded";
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

export function clampDialValue(value: number, min: number, max: number): number {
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
    radius: clampDialValue(
      raw.radius ?? VENIRE_DIAL_DEFAULTS.radius,
      VENIRE_DIAL_DEFAULTS.radiusMin,
      VENIRE_DIAL_DEFAULTS.radiusMax,
    ),
    buttonSize: clampDialValue(
      raw.buttonSize ?? VENIRE_DIAL_DEFAULTS.buttonSize,
      VENIRE_DIAL_DEFAULTS.buttonSizeMin,
      VENIRE_DIAL_DEFAULTS.buttonSizeMax,
    ),
    longPressDelayMs: Math.round(
      clampDialValue(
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
    radius: clampDialValue(
      bindings.radius,
      VENIRE_DIAL_DEFAULTS.radiusMin,
      VENIRE_DIAL_DEFAULTS.radiusMax,
    ),
    buttonSize: clampDialValue(
      bindings.buttonSize,
      VENIRE_DIAL_DEFAULTS.buttonSizeMin,
      VENIRE_DIAL_DEFAULTS.buttonSizeMax,
    ),
    longPressDelayMs: Math.round(
      clampDialValue(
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
    typeof json.placement === "string" &&
    VALID_PLACEMENTS.has(json.placement as VenireControlDialPlacement)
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
  const size = clampDialValue(rawSize, 40, 96);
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
    clampDialValue(props.bindings.radius, VENIRE_DIAL_DEFAULTS.radiusMin, VENIRE_DIAL_DEFAULTS.radiusMax),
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
