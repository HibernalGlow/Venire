/**
 * NSH-53 Desktop Floating Back Button (`VenireFloatingBackButton`).
 *
 * Built strictly over `nsh-m3@0.3.3` (`Icon`, `IconButton`) and Venire dynamic
 * semantic theme tokens (`useVenireExpressiveTheme()` / `resolveChromePalette`).
 *
 * Design & behavior contract:
 * - Frosted / M3E elevated tonal surface using dynamic theme colors (no hardcoded
 *   legacy green or pure black shell fills).
 * - Hover / focus expands an inline label + optional shortcut hint pill.
 * - Fixed safe positioning with configurable corner (`top-left`, `top-right`,
 *   `bottom-left`, `bottom-right`) and non-negative inset offsets.
 * - Accessible `role="button"`, explicit `accessibilityLabel`, and `accessibilityState`.
 */

import { signal, Text, View } from "nsh";
import { Icon } from "nsh-m3";
import { ARROW_BACK } from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  hexToRgba,
  resolveChromePalette,
  type VenireThemeMode,
} from "./chrome_tokens";

export type FloatingBackCorner =
  | "top-left"
  | "top-right"
  | "bottom-left"
  | "bottom-right";

export interface FloatingBackPositionStyle {
  readonly position: "absolute";
  readonly top?: number;
  readonly bottom?: number;
  readonly left?: number;
  readonly right?: number;
  readonly zIndex: number;
}

export interface VenireFloatingBackButtonProps {
  /** Called when the user clicks or activates the floating back button. */
  readonly onPress: () => void;
  /** Visibility gate (boolean or reactive accessor). Defaults to `true`. */
  readonly visible?: boolean | (() => boolean);
  /** Disabled gate (boolean or reactive accessor). Defaults to `false`. */
  readonly disabled?: boolean | (() => boolean);
  /** Corner anchor. Defaults to `"top-left"`. */
  readonly corner?: FloatingBackCorner;
  /** Horizontal safe inset in logical px. Clamped to `>= 0`. Defaults to `16`. */
  readonly offsetX?: number;
  /** Vertical safe inset in logical px. Clamped to `>= 0`. Defaults to `16`. */
  readonly offsetY?: number;
  /** Hover-expanded label text. Defaults to `"返回"`. */
  readonly label?: string;
  /** Optional keyboard shortcut hint shown while expanded (e.g. `"Esc"`). */
  readonly shortcutHint?: string;
  /** Override accessibility label. Defaults to `label` + shortcut hint. */
  readonly accessibilityLabel?: string;
  /** Optional dark-mode override; falls back to `useVenireExpressiveTheme()`. */
  readonly isDark?: boolean | (() => boolean);
  /** Optional theme mode override (`"energy"` | `"calm_m3e"`). */
  readonly themeMode?: VenireThemeMode;
  /** Stacking layer. Defaults to `40`. */
  readonly zIndex?: number;
  /** Optional test ID. Defaults to `"venire-floating-back-button"`. */
  readonly testID?: string;
}

function readBool(
  value: boolean | (() => boolean) | undefined,
  fallback: boolean,
): boolean {
  if (typeof value === "function") return Boolean(value());
  if (typeof value === "boolean") return value;
  return fallback;
}

/**
 * Pure helper computing safe fixed/absolute corner positioning.
 * Clamps negative offsets to `0` to prevent clipping outside viewport safe bounds.
 */
export function resolveFloatingBackCornerStyle(
  corner: FloatingBackCorner = "top-left",
  offsetX = 16,
  offsetY = 16,
  zIndex = 40,
): FloatingBackPositionStyle {
  const safeX = Number.isFinite(offsetX) ? Math.max(0, offsetX) : 16;
  const safeY = Number.isFinite(offsetY) ? Math.max(0, offsetY) : 16;
  const safeZ = Number.isFinite(zIndex) ? zIndex : 40;

  switch (corner) {
    case "top-right":
      return { position: "absolute", top: safeY, right: safeX, zIndex: safeZ };
    case "bottom-left":
      return { position: "absolute", bottom: safeY, left: safeX, zIndex: safeZ };
    case "bottom-right":
      return { position: "absolute", bottom: safeY, right: safeX, zIndex: safeZ };
    case "top-left":
    default:
      return { position: "absolute", top: safeY, left: safeX, zIndex: safeZ };
  }
}

export function VenireFloatingBackButton(props: VenireFloatingBackButtonProps) {
  const theme = useVenireExpressiveTheme();
  const hovered = signal(false);
  const focused = signal(false);
  const pressed = signal(false);

  const isVisible = () => readBool(props.visible, true);
  const isDisabled = () => readBool(props.disabled, false);
  const expanded = () => (hovered() || focused()) && !isDisabled();

  const resolvedIsDark = () =>
    props.isDark !== undefined ? readBool(props.isDark, theme().isDark) : theme().isDark;
  const resolvedMode = (): VenireThemeMode =>
    props.themeMode ?? (theme().isEnergy ? "energy" : "calm_m3e");
  const palette = () => resolveChromePalette(resolvedIsDark(), resolvedMode());

  const corner = () => props.corner ?? "top-left";
  const labelText = () => props.label?.trim() || "返回";
  const shortcutText = () => props.shortcutHint?.trim() || "";
  const a11yLabel = () => {
    const customLabel = props.accessibilityLabel?.trim();
    if (customLabel) return customLabel;
    const shortcut = shortcutText();
    return shortcut ? `${labelText()}（${shortcut}）` : labelText();
  };

  const posStyle = () =>
    resolveFloatingBackCornerStyle(
      corner(),
      props.offsetX ?? 16,
      props.offsetY ?? 16,
      props.zIndex ?? 40,
    );

  const bgAlpha = () => {
    if (isDisabled()) return 0.56;
    if (pressed()) return 0.97;
    if (expanded()) return 0.94;
    return resolvedIsDark() ? 0.86 : 0.88;
  };

  const surfaceBg = () =>
    hexToRgba(palette().surfaceContainerHigh, bgAlpha());

  const borderColor = () => {
    if (isDisabled()) {
      return hexToRgba(palette().outlineVariant, resolvedIsDark() ? 0.55 : 0.6);
    }
    return expanded()
      ? hexToRgba(palette().primary, resolvedIsDark() ? 0.62 : 0.52)
      : hexToRgba(palette().outline, resolvedIsDark() ? 0.48 : 0.42);
  };

  const iconColor = () =>
    isDisabled()
      ? hexToRgba(palette().onSurfaceVariant, 0.58)
      : palette().onSurface;

  const triggerPress = () => {
    if (isDisabled()) return;
    props.onPress();
  };

  return (
    <View
      testID={props.testID ?? "venire-floating-back-button"}
      role="button"
      accessibilityLabel={a11yLabel()}
      accessibilityState={{ disabled: isDisabled(), expanded: expanded() }}
      style={{
        ...posStyle(),
        display: isVisible() ? "flex" : "none",
        flexDirection: "row",
        alignItems: "center",
        height: 40,
        minWidth: 40,
        paddingLeft: 10,
        paddingRight: expanded() ? 14 : 10,
        borderRadius: 20,
        backgroundColor: surfaceBg(),
        borderWidth: 1,
        borderColor: borderColor(),
        columnGap: expanded() ? 6 : 0,
        opacity: isDisabled() ? 0.62 : pressed() ? 0.88 : 1,
        cursor: isDisabled() ? "default" : "pointer",
      }}
      onFocus={() => focused.set(true)}
      onBlur={() => focused.set(false)}
      onPress={triggerPress}
    >
      <Icon
        source={ARROW_BACK}
        size={20}
        color={iconColor()}
      />
      {expanded() ? (
        <View
          testID="venire-floating-back-label"
          style={{
            flexDirection: "row",
            alignItems: "center",
            columnGap: 6,
          }}
        >
          <Text
            style={{
              fontSize: 13,
              fontWeight: "600",
              color: palette().onSurface,
            }}
          >
            {labelText()}
          </Text>
          {shortcutText() ? (
            <View
              style={{
                paddingHorizontal: 6,
                paddingVertical: 1,
                borderRadius: 6,
                backgroundColor: hexToRgba(palette().surfaceContainerHighest, 0.92),
                borderWidth: 1,
                borderColor: hexToRgba(palette().outline, resolvedIsDark() ? 0.42 : 0.35),
              }}
            >
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: "500",
                  color: palette().onSurfaceVariant,
                }}
              >
                {shortcutText()}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
