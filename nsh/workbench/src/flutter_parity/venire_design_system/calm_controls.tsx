/**
 * Flutter -> NSH 1:1 parity for `flutter/packages/venire_design_system/lib/src/calm/`:
 * - `calm_button.dart`: `CalmButtonVariant`, `CalmButtonSize`, `CalmButton`, `CalmIconButton`
 * - `calm_chips.dart`: `CalmBadgeTone`, `CalmBadge`, `CalmFilterChip`, `CalmInputChip`
 *   (`CalmSegmentedControl`, `CalmPillTabs` in part2)
 * - `calm_controls.dart` -> `./calm_controls_part2`
 * - `calm_selection.dart`, `calm_text_fields.dart` -> `./calm_controls_part3`
 */
import { Text, View, signal, type JSX, type ViewStyle } from "nsh";
import { useVenireExpressiveTheme } from "../../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { VenireGlyph, type VenireGlyphName } from "../../../../packages/venire-ui/src/components/icons/VenireGlyph";

export * from "./calm_controls_part2";
export * from "./calm_controls_part3";

/** Calm 图标输入：兼容 VenireGlyphName 或自定义 JSX 节点。 */
export type CalmIconInput = VenireGlyphName | JSX.Element;

/** Calm 语义色板快照（对齐 `CalmColors` 语义角色，映射至 `useVenireExpressiveTheme()`）。 */
export interface CalmPaletteSnapshot {
  readonly bg: string;
  readonly surface: string;
  readonly surface2: string;
  readonly surfaceHover: string;
  readonly border: string;
  readonly borderStrong: string;
  readonly text: string;
  readonly text2: string;
  readonly text3: string;
  readonly accent: string;
  readonly accentFg: string;
  readonly accentSoft: string;
  readonly accentBorder: string;
  readonly success: string;
  readonly successSoft: string;
  readonly warning: string;
  readonly warningSoft: string;
  readonly danger: string;
  readonly dangerSoft: string;
}

export function withCalmAlpha(hex: string, alpha: number): string {
  const clamped = Math.max(0, Math.min(1, alpha));
  const m = /^#([0-9a-fA-F]{6})$/.exec(hex.trim());
  if (!m) return hex;
  const v = m[1];
  const r = Number.parseInt(v.slice(0, 2), 16);
  const g = Number.parseInt(v.slice(2, 4), 16);
  const b = Number.parseInt(v.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${clamped.toFixed(3)})`;
}

export function useCalmPalette(): CalmPaletteSnapshot {
  const theme = useVenireExpressiveTheme();
  const c = theme().colors;
  return {
    bg: c.surface,
    surface: c.surfaceContainerLowest,
    surface2: c.surfaceContainerHigh,
    surfaceHover: c.surfaceContainerHighest,
    border: withCalmAlpha(c.onSurface, 0.08),
    borderStrong: withCalmAlpha(c.onSurface, 0.16),
    text: c.onSurface,
    text2: c.onSurfaceVariant,
    text3: withCalmAlpha(c.onSurfaceVariant, 0.72),
    accent: c.primary,
    accentFg: c.onPrimary,
    accentSoft: withCalmAlpha(c.primary, 0.14),
    accentBorder: withCalmAlpha(c.primary, 0.28),
    success: "#10B981",
    successSoft: "rgba(16, 185, 129, 0.14)",
    warning: "#D97706",
    warningSoft: "rgba(217, 119, 6, 0.15)",
    danger: c.error,
    dangerSoft: withCalmAlpha(c.error, 0.14),
  };
}

/** 渲染 `VenireGlyphName` 或自定义图标节点。 */
export function renderCalmIcon(icon: CalmIconInput | undefined, size: number, color: string): JSX.Element | null {
  if (icon === undefined || icon === null) return null;
  if (typeof icon === "string") {
    return <VenireGlyph name={icon as VenireGlyphName} size={size} color={() => color} />;
  }
  return icon;
}

/** 桌面/紧凑尺度默认值，对齐 `CalmMetrics.desktop`。 */
export const CALM_DESKTOP_METRICS = {
  buttonXsFont: 11,
  buttonXsHeight: 26,
  buttonXsHPad: 10,
  buttonXsIcon: 13,
  buttonSmHeight: 30,
  buttonSmHPad: 13,
  buttonSmIcon: 14.5,
  buttonMdFont: 12.5,
  buttonMdHeight: 35,
  buttonMdHPad: 16,
  buttonMdIcon: 15.5,
  iconButtonSize: 32,
  iconButtonIconSize: 16,
  badge: 10.5,
  badgeHeight: 20,
  chipHeight: 28,
  pillTabHeight: 30,
  inputHeight: 36,
  bodyLarge: 12.5,
  bodyCompact: 12,
  label: 11.5,
  listSubtitle: 11,
  micro: 10.5,
  controlTileVPadding: 7,
  rowVPadding: 8,
  switchWidth: 38,
  switchHeight: 22,
  checkboxSize: 18,
  stepperHeight: 30,
  stepperBtnSize: 24,
  pinBoxWidth: 40,
  pinBoxHeight: 44,
  pinDigit: 16,
} as const;

// ---------------------------------------------------------------------------
// calm_button.dart
// ---------------------------------------------------------------------------

export enum CalmButtonVariant {
  primary = "primary",
  tonal = "tonal",
  secondary = "secondary",
  ghost = "ghost",
  danger = "danger",
}

export enum CalmButtonSize {
  xs = "xs",
  sm = "sm",
  md = "md",
}

export interface CalmButtonProps {
  readonly label: string;
  readonly onPressed?: (() => void) | null;
  readonly icon?: CalmIconInput;
  readonly trailingIcon?: CalmIconInput;
  readonly variant?: CalmButtonVariant;
  readonly size?: CalmButtonSize;
  readonly loading?: boolean;
  readonly expand?: boolean;
  readonly testID?: string;
}

/** 轻盈胶囊按钮：5 种语义层级 × 3 种尺寸，带按压回弹与加载态。 */
export function CalmButton(props: CalmButtonProps): JSX.Element {
  const c = useCalmPalette();
  const m = CALM_DESKTOP_METRICS;
  const pressed = signal(false);
  const variant = props.variant ?? CalmButtonVariant.secondary;
  const size = props.size ?? CalmButtonSize.sm;
  const loading = props.loading ?? false;
  const expand = props.expand ?? false;
  const enabled = props.onPressed != null && !loading;

  const sizeMetrics =
    size === CalmButtonSize.xs
      ? { height: m.buttonXsHeight, hPad: m.buttonXsHPad, fontSize: m.buttonXsFont, iconSize: m.buttonXsIcon }
      : size === CalmButtonSize.md
        ? { height: m.buttonMdHeight, hPad: m.buttonMdHPad, fontSize: m.buttonMdFont, iconSize: m.buttonMdIcon }
        : { height: m.buttonSmHeight, hPad: m.buttonSmHPad, fontSize: m.bodyCompact, iconSize: m.buttonSmIcon };

  let bg = c.surface2;
  let fg = c.text;
  if (variant === CalmButtonVariant.primary) {
    bg = c.accent;
    fg = c.accentFg;
  } else if (variant === CalmButtonVariant.tonal) {
    bg = c.accentSoft;
    fg = c.accent;
  } else if (variant === CalmButtonVariant.ghost) {
    bg = "transparent";
    fg = c.text2;
  } else if (variant === CalmButtonVariant.danger) {
    bg = c.dangerSoft;
    fg = c.danger;
  }

  const containerStyle: ViewStyle = {
    minHeight: sizeMetrics.height,
    paddingHorizontal: sizeMetrics.hPad,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: bg,
    opacity: enabled ? (pressed() ? 0.88 : 1.0) : 0.42,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: expand ? "stretch" : "flex-start",
    gap: 5,
    transform: [{ scale: pressed() && enabled ? 0.97 : 1.0 }],
  };

  const handlePress = () => {
    if (enabled && props.onPressed) props.onPressed();
  };

  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={loading ? `${props.label}，加载中` : props.label}
      accessibilityState={{ disabled: !enabled, busy: loading }}
      onPress={enabled ? handlePress : undefined}
      style={containerStyle}
    >
      {loading ? (
        <View
          style={{
            width: sizeMetrics.iconSize,
            height: sizeMetrics.iconSize,
            borderRadius: 999,
            borderWidth: 1.8,
            borderColor: withCalmAlpha(fg, 0.35),
            borderTopColor: fg,
          }}
        />
      ) : (
        renderCalmIcon(props.icon, sizeMetrics.iconSize, fg)
      )}
      <Text style={{ fontSize: sizeMetrics.fontSize, fontWeight: "500", color: fg, lineHeight: sizeMetrics.fontSize * 1.2 }}>
        {props.label}
      </Text>
      {props.trailingIcon !== undefined ? renderCalmIcon(props.trailingIcon, sizeMetrics.iconSize, fg) : null}
    </View>
  );
}

export interface CalmIconButtonProps {
  readonly icon: CalmIconInput;
  readonly onPressed?: (() => void) | null;
  readonly selected?: boolean;
  readonly ghost?: boolean;
  readonly tooltip?: string;
  readonly size?: number;
  readonly iconSize?: number;
  readonly testID?: string;
}

/** 轻盈图标按钮（默认圆形浅底；`ghost: true` 时静息透明）。 */
export function CalmIconButton(props: CalmIconButtonProps): JSX.Element {
  const c = useCalmPalette();
  const m = CALM_DESKTOP_METRICS;
  const pressed = signal(false);
  const selected = props.selected ?? false;
  const ghost = props.ghost ?? false;
  const effectiveSize = props.size ?? m.iconButtonSize;
  const effectiveIconSize = props.iconSize ?? m.iconButtonIconSize;
  const enabled = props.onPressed != null;

  const bg = selected ? c.accentSoft : ghost ? "transparent" : c.surface2;
  const fg = selected ? c.accent : ghost ? c.text3 : c.text2;
  const btnStyle: ViewStyle = {
    width: effectiveSize,
    height: effectiveSize,
    borderRadius: ghost ? 8 : effectiveSize / 2,
    backgroundColor: bg,
    opacity: enabled ? (pressed() ? 0.85 : 1.0) : 0.45,
    alignItems: "center",
    justifyContent: "center",
    transform: [{ scale: pressed() && enabled ? 0.94 : 1.0 }],
  };

  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={props.tooltip ?? "图标按钮"}
      accessibilityState={{ disabled: !enabled, selected }}
      onPress={enabled ? () => props.onPressed?.() : undefined}
      style={btnStyle}
    >
      {renderCalmIcon(props.icon, effectiveIconSize, fg)}
    </View>
  );
}

// ---------------------------------------------------------------------------
// calm_chips.dart (CalmBadge, CalmFilterChip, CalmInputChip)
// ---------------------------------------------------------------------------

export enum CalmBadgeTone {
  accent = "accent",
  tonal = "tonal",
  neutral = "neutral",
  success = "success",
  warning = "warning",
  danger = "danger",
}

export interface CalmBadgeProps {
  readonly label: string;
  readonly tone?: CalmBadgeTone;
  readonly icon?: CalmIconInput;
  readonly dot?: boolean;
  readonly testID?: string;
}

/** 严格垂直居中的胶囊徽章（支持等宽数字与可选前缀图标）。 */
export function CalmBadge(props: CalmBadgeProps): JSX.Element {
  const c = useCalmPalette();
  const m = CALM_DESKTOP_METRICS;
  const tone = props.tone ?? CalmBadgeTone.tonal;
  const dot = props.dot ?? false;

  let bg = c.accentSoft;
  let fg = c.accent;
  if (tone === CalmBadgeTone.accent) {
    bg = c.accent;
    fg = c.accentFg;
  } else if (tone === CalmBadgeTone.neutral) {
    bg = c.surface2;
    fg = c.text2;
  } else if (tone === CalmBadgeTone.success) {
    bg = c.successSoft;
    fg = c.success;
  } else if (tone === CalmBadgeTone.warning) {
    bg = c.warningSoft;
    fg = c.warning;
  } else if (tone === CalmBadgeTone.danger) {
    bg = c.dangerSoft;
    fg = c.danger;
  }

  return (
    <View
      testID={props.testID}
      style={{
        minHeight: m.badgeHeight,
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 999,
        backgroundColor: bg,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        alignSelf: "flex-start",
        gap: 4,
      }}
    >
      {dot ? <View style={{ width: 6, height: 6, borderRadius: 999, backgroundColor: fg }} /> : null}
      {renderCalmIcon(props.icon, m.badge + 1, fg)}
      <Text style={{ fontSize: m.badge, fontWeight: "600", color: fg, lineHeight: m.badge * 1.2, fontVariant: ["tabular-nums"] }}>
        {props.label}
      </Text>
    </View>
  );
}

export interface CalmFilterChipProps {
  readonly label: string;
  readonly selected: boolean;
  readonly onSelected: (selected: boolean) => void;
  readonly testID?: string;
}

/** 可多选胶囊筛选芯片。 */
export function CalmFilterChip(props: CalmFilterChipProps): JSX.Element {
  const c = useCalmPalette();
  const m = CALM_DESKTOP_METRICS;
  const fg = props.selected ? c.accent : c.text2;
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={`筛选标签：${props.label}${props.selected ? "（已选中）" : ""}`}
      accessibilityState={{ selected: props.selected }}
      onPress={() => props.onSelected(!props.selected)}
      style={{
        minHeight: m.chipHeight,
        paddingHorizontal: 11,
        paddingVertical: 4,
        borderRadius: 999,
        backgroundColor: props.selected ? c.accentSoft : c.surface2,
        flexDirection: "row",
        alignItems: "center",
        alignSelf: "flex-start",
        gap: 4,
      }}
    >
      {props.selected ? <VenireGlyph name="check" size={m.label + 1.5} color={() => c.accent} /> : null}
      <Text style={{ fontSize: m.label, fontWeight: props.selected ? "600" : "400", color: fg, lineHeight: m.label * 1.2 }}>
        {props.label}
      </Text>
    </View>
  );
}

export interface CalmInputChipProps {
  readonly label: string;
  readonly icon?: CalmIconInput;
  readonly onTap?: (() => void) | null;
  readonly onDeleted?: (() => void) | null;
  readonly testID?: string;
}

/** 可移除标签芯片（用于搜索历史、屏蔽词、已激活条件展示）。 */
export function CalmInputChip(props: CalmInputChipProps): JSX.Element {
  const c = useCalmPalette();
  const m = CALM_DESKTOP_METRICS;
  const closeBox = 18;
  const chipContent = (
    <View
      style={{
        minHeight: m.chipHeight,
        paddingLeft: 10,
        paddingRight: props.onDeleted ? 6 : 10,
        paddingVertical: 4,
        borderRadius: 999,
        backgroundColor: c.surface2,
        flexDirection: "row",
        alignItems: "center",
        alignSelf: "flex-start",
        gap: 5,
      }}
    >
      {renderCalmIcon(props.icon, m.label + 1, c.text3)}
      <Text style={{ fontSize: m.label, color: c.text, lineHeight: m.label * 1.2 }}>{props.label}</Text>
      {props.onDeleted ? (
        <View
          role="button"
          accessibilityLabel={`移除标签：${props.label}`}
          onPress={() => props.onDeleted?.()}
          style={{
            width: closeBox,
            height: closeBox,
            borderRadius: closeBox / 2,
            backgroundColor: withCalmAlpha(c.surface, 0.78),
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <VenireGlyph name="close" size={11} color={() => c.text2} />
        </View>
      ) : null}
    </View>
  );

  if (props.onTap) {
    return (
      <View
        testID={props.testID}
        role="button"
        accessibilityLabel={`选择标签：${props.label}`}
        onPress={() => props.onTap?.()}
        style={{ alignSelf: "flex-start" }}
      >
        {chipContent}
      </View>
    );
  }
  return (
    <View testID={props.testID} style={{ alignSelf: "flex-start" }}>
      {chipContent}
    </View>
  );
}
