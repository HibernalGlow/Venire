import { Canvas, signal, Text, View, type JSX } from "nsh";
import {
  AppGlyphs,
  VenireGlyph,
} from "../../../packages/venire-ui/src/components/icons/VenireGlyph";

const DARK_COLORS: Record<string, string> = {
  surface: "#11140E",
  surfaceContainerLowest: "#0C0F0A",
  surfaceContainerLow: "#181C14",
  surfaceContainer: "#1E221A",
  surfaceContainerHigh: "#282C24",
  surfaceContainerHighest: "#33372E",
  onSurface: "#E2E4DB",
  onSurfaceVariant: "#C3C8BB",
  outline: "#8D9386",
  outlineVariant: "#43493E",
  primary: "#A3D38D",
  onPrimary: "#113805",
  primaryContainer: "#2D4F1E",
  onPrimaryContainer: "#BEEFA7",
  secondary: "#BCCBB0",
  onSecondary: "#273421",
  secondaryContainer: "#3D4B36",
  onSecondaryContainer: "#D8E7CC",
  tertiary: "#A0CFD0",
  onTertiary: "#003738",
  tertiaryContainer: "#1E4D4F",
  onTertiaryContainer: "#BCEBED",
  error: "#FFB4AB",
  onError: "#690005",
  inverseSurface: "#E2E4DB",
  inverseOnSurface: "#2E312B",
  scrim: "#000000",
};

const LIGHT_COLORS: Record<string, string> = {
  surface: "#F8FAF1",
  surfaceContainerLowest: "#FFFFFF",
  surfaceContainerLow: "#F2F5EC",
  surfaceContainer: "#ECEFE6",
  surfaceContainerHigh: "#E6E9E0",
  surfaceContainerHighest: "#E0E4DA",
  onSurface: "#191D17",
  onSurfaceVariant: "#43493E",
  outline: "#73796D",
  outlineVariant: "#C3C8BB",
  primary: "#3D6830",
  onPrimary: "#FFFFFF",
  primaryContainer: "#BEEFA7",
  onPrimaryContainer: "#082100",
  secondary: "#54634C",
  onSecondary: "#FFFFFF",
  secondaryContainer: "#D8E7CC",
  onSecondaryContainer: "#121F0E",
  tertiary: "#386667",
  onTertiary: "#FFFFFF",
  tertiaryContainer: "#BCEBED",
  onTertiaryContainer: "#002021",
  error: "#BA1A1A",
  onError: "#FFFFFF",
  inverseSurface: "#2E312B",
  inverseOnSurface: "#EFF2E9",
  scrim: "#000000",
};

const currentIsDark = signal(true);

function resolveRole(role: string | null | undefined, fallback: string): string {
  const map = currentIsDark() ? DARK_COLORS : LIGHT_COLORS;
  if (!role) return fallback;
  return map[role] ?? role;
}

export function ThemeProvider(props: {
  appearance?: "dark" | "light";
  children?: JSX.Element;
  style?: any;
}) {
  if (props.appearance === "light") currentIsDark.set(false);
  else if (props.appearance === "dark") currentIsDark.set(true);
  return <View style={props.style ?? { flex: 1 }}>{props.children}</View>;
}

export function Icon(props: {
  source: string;
  size?: number | null;
  color?: string | null;
}) {
  const s = props.size ?? 18;
  const col = () => resolveRole(props.color, DARK_COLORS.onSurface);
  const directGlyphMap: Record<string, string> = {
    refresh: AppGlyphs.refresh,
    restart_alt: AppGlyphs.refresh,
    search: AppGlyphs.search,
    settings: AppGlyphs.settings,
    close: AppGlyphs.close,
    tune: AppGlyphs.sliders,
    down: AppGlyphs.chevronDown,
    up: AppGlyphs.chevronUp,
    arrow_back: AppGlyphs.chevronLeft,
    arrow_forward: AppGlyphs.chevronRight,
    check: AppGlyphs.check,
    check_circle: AppGlyphs.check,
  };
  if (directGlyphMap[props.source]) {
    return <VenireGlyph name={directGlyphMap[props.source]} size={s} color={col} />;
  }
  return (
    <Canvas
      style={{ width: s, height: s }}
      draw={(ctx, sz) => {
        const stroke = col();
        const w = sz.width;
        const h = sz.height;
        ctx.strokeStyle = stroke;
        ctx.fillStyle = stroke;
        ctx.lineWidth = Math.max(1.5, w * 0.1);
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        if (props.source === "sort") {
          ctx.beginPath();
          ctx.moveTo(w * 0.18, h * 0.28); ctx.lineTo(w * 0.82, h * 0.28);
          ctx.moveTo(w * 0.18, h * 0.50); ctx.lineTo(w * 0.64, h * 0.50);
          ctx.moveTo(w * 0.18, h * 0.72); ctx.lineTo(w * 0.44, h * 0.72);
          ctx.stroke();
        } else if (props.source === "arrow_upward") {
          ctx.beginPath();
          ctx.moveTo(w * 0.5, h * 0.78); ctx.lineTo(w * 0.5, h * 0.22);
          ctx.moveTo(w * 0.28, h * 0.44); ctx.lineTo(w * 0.5, h * 0.22); ctx.lineTo(w * 0.72, h * 0.44);
          ctx.stroke();
        } else if (props.source === "arrow_downward") {
          ctx.beginPath();
          ctx.moveTo(w * 0.5, h * 0.22); ctx.lineTo(w * 0.5, h * 0.78);
          ctx.moveTo(w * 0.28, h * 0.56); ctx.lineTo(w * 0.5, h * 0.78); ctx.lineTo(w * 0.72, h * 0.56);
          ctx.stroke();
        } else if (props.source === "more_horiz") {
          for (const x of [0.24, 0.5, 0.76]) {
            ctx.beginPath();
            ctx.arc(w * x, h * 0.5, Math.max(1.4, w * 0.08), 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (props.source === "circle") {
          ctx.beginPath();
          ctx.arc(w * 0.5, h * 0.5, w * 0.32, 0, Math.PI * 2);
          ctx.stroke();
        } else if (props.source === "star") {
          ctx.beginPath();
          for (let i = 0; i < 10; i++) {
            const a = -Math.PI / 2 + (i * Math.PI) / 5;
            const r = i % 2 === 0 ? w * 0.36 : w * 0.16;
            const x = w * 0.5 + Math.cos(a) * r;
            const y = h * 0.5 + Math.sin(a) * r;
            if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.closePath();
          ctx.stroke();
        } else if (props.source === "grid") {
          const g = w * 0.18;
          const b = w * 0.26;
          ctx.strokeRect(g, g, b, b);
          ctx.strokeRect(w - g - b, g, b, b);
          ctx.strokeRect(g, h - g - b, b, b);
          ctx.strokeRect(w - g - b, h - g - b, b, b);
        } else {
          ctx.strokeRect(w * 0.2, h * 0.2, w * 0.6, h * 0.6);
        }
      }}
    />
  );
}

export function Button(props: {
  testID?: string;
  label?: string;
  variant?: string;
  size?: string;
  shape?: string;
  disabled?: boolean;
  leadingIcon?: JSX.Element;
  trailingIcon?: JSX.Element;
  accessibilityLabel?: string;
  onPress?: () => void;
  children?: JSX.Element;
}) {
  const isText = props.variant === "text";
  const isOutlined = props.variant === "outlined";
  const isTonal = props.variant === "tonal";
  const isFilled = props.variant === "filled";
  const isXs = props.size === "extraSmall";
  const fg = isText || isOutlined
    ? resolveRole("primary", DARK_COLORS.primary)
    : isTonal
      ? resolveRole("onSecondaryContainer", DARK_COLORS.onSecondaryContainer)
      : isFilled
        ? resolveRole("onPrimary", DARK_COLORS.onPrimary)
        : resolveRole("onPrimaryContainer", DARK_COLORS.onPrimaryContainer);
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      onPress={props.disabled ? undefined : props.onPress}
      style={{
        paddingHorizontal: isText ? 6 : isXs ? 10 : 14,
        paddingVertical: isText ? 4 : isXs ? 5 : 7,
        borderRadius: 999,
        borderWidth: isOutlined ? 1 : 0,
        borderColor: resolveRole("outlineVariant", DARK_COLORS.outlineVariant),
        backgroundColor: isText || isOutlined
          ? "transparent"
          : isTonal
            ? resolveRole("secondaryContainer", DARK_COLORS.secondaryContainer)
            : isFilled
              ? resolveRole("primary", DARK_COLORS.primary)
              : resolveRole("primaryContainer", DARK_COLORS.primaryContainer),
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        columnGap: 5,
        opacity: props.disabled ? 0.45 : 1,
      }}
    >
      {props.leadingIcon}
      {props.label ? (
        <Text style={{ fontSize: isXs ? 11.5 : 12.5, fontWeight: "600", color: fg }}>
          {props.label}
        </Text>
      ) : null}
      {props.children ? (
        <Text style={{ fontSize: isXs ? 11.5 : 12.5, fontWeight: "600", color: fg }}>
          {props.children as any}
        </Text>
      ) : null}
      {props.trailingIcon}
    </View>
  );
}

export function Card(props: {
  testID?: string;
  variant?: string;
  shape?: string;
  radius?: number;
  containerColor?: string;
  accessibilityLabel?: string;
  style?: any;
  children?: JSX.Element;
}) {
  const isOutlined = props.variant === "outlined";
  const r = props.radius ?? (props.shape === "extraLarge" ? 20 : props.shape === "large" ? 16 : 12);
  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
      style={{
        borderRadius: r,
        backgroundColor: resolveRole(props.containerColor, DARK_COLORS.surfaceContainer),
        borderWidth: isOutlined ? 1 : 0,
        borderColor: resolveRole("outlineVariant", DARK_COLORS.outlineVariant),
        ...(props.style ?? {}),
      }}
    >
      {props.children}
    </View>
  );
}

export function Chip(props: {
  testID?: string;
  label: string;
  variant?: string;
  accessibilityLabel?: string;
  selected?: boolean;
  onPress?: () => void;
}) {
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      onPress={props.onPress}
      style={{
        paddingHorizontal: 11,
        paddingVertical: 5,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: props.selected
          ? resolveRole("primary", DARK_COLORS.primary)
          : resolveRole("outlineVariant", DARK_COLORS.outlineVariant),
        backgroundColor: props.selected
          ? resolveRole("primaryContainer", DARK_COLORS.primaryContainer)
          : resolveRole("surfaceContainer", DARK_COLORS.surfaceContainer),
      }}
    >
      <Text
        style={{
          fontSize: 11.5,
          fontWeight: props.selected ? "700" : "500",
          color: props.selected
            ? resolveRole("onPrimaryContainer", DARK_COLORS.onPrimaryContainer)
            : resolveRole("onSurface", DARK_COLORS.onSurface),
        }}
      >
        {props.label}
      </Text>
    </View>
  );
}

export function Badge(props: {
  label?: string | null;
  count?: number | null;
  inline?: boolean;
  accessibilityLabel?: string;
  containerColor?: string;
  contentColor?: string;
  children?: JSX.Element;
}) {
  const txt = props.label ?? (props.count != null ? String(props.count) : "");
  return (
    <View
      accessibilityLabel={props.accessibilityLabel}
      style={{
        paddingHorizontal: 7,
        paddingVertical: 2.5,
        borderRadius: 999,
        backgroundColor: resolveRole(props.containerColor, DARK_COLORS.surfaceContainerHighest),
      }}
    >
      {txt ? (
        <Text style={{ fontSize: 10, fontWeight: "700", color: resolveRole(props.contentColor, DARK_COLORS.onSurface) }}>
          {txt}
        </Text>
      ) : null}
      {props.children}
    </View>
  );
}

export function Divider() {
  return (
    <View
      style={{
        height: 1,
        width: "100%",
        backgroundColor: resolveRole("outlineVariant", DARK_COLORS.outlineVariant),
      }}
    />
  );
}

export const M3 = {
  radius: (_t: string, _e: number) => 12,
  elevation: (_l: any) => 0,
  motion: (_t: string) => ({ stiffness: 380, damping: 32, mass: 1 }),
  theme: () => ({
    cssVars: { light: LIGHT_COLORS, dark: DARK_COLORS },
  }),
};
