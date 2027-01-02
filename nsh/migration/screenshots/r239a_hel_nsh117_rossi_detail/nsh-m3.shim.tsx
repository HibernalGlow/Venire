import { Canvas, signal, Text, View, type JSX } from "nsh";
import {
  AppGlyphs,
  VenireGlyph,
} from "../../../packages/venire-ui/src/components/icons/VenireGlyph";

/**
 * Zero-native-dep `nsh-m3@0.3.3` UI shim for `rossi_reader_settings_parity`.
 * Renders authentic M3 Expressive dark sage palette, shapes, switches, sliders,
 * connected button groups, and linear progress bars in ~8s without `.describe.lock`.
 */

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

function resolveLabel(label?: string | (() => string)): string | undefined {
  if (typeof label === "function") return label();
  return label;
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

export function Shape(props: {
  shape?: string;
  size?: number | null;
  containerColor?: string | null;
  contentColor?: string | null;
  children?: JSX.Element;
}) {
  const s = props.size ?? 28;
  const shapeKind = props.shape ?? "cookie7Sided";
  return (
    <View
      style={{
        width: s,
        height: s,
        position: "relative",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Canvas
        style={{ position: "absolute", top: 0, left: 0, width: s, height: s }}
        draw={(ctx, sz) => {
          const fill = resolveRole(props.containerColor, DARK_COLORS.primaryContainer);
          const cx = sz.width / 2;
          const cy = sz.height / 2;
          const r = Math.min(cx, cy) * 0.94;
          const lobes =
            shapeKind === "clover4Leaf"
              ? 4
              : shapeKind === "flower" || shapeKind === "sunny"
                ? 8
                : shapeKind === "softBurst"
                  ? 10
                  : 7;
          const amp = shapeKind === "clover4Leaf" ? 0.22 : 0.11;
          ctx.beginPath();
          const steps = 64;
          for (let i = 0; i <= steps; i++) {
            const a = (i / steps) * Math.PI * 2;
            const rad = r * (1 - amp + amp * Math.cos(lobes * a));
            const x = cx + Math.cos(a) * rad;
            const y = cy + Math.sin(a) * rad;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.closePath();
          ctx.fillStyle = fill;
          ctx.fill();
        }}
      />
      {props.children}
    </View>
  );
}

export function Button(props: {
  testID?: string;
  label?: string;
  variant?: string;
  size?: string;
  accessibilityLabel?: string;
  onPress?: () => void;
  children?: JSX.Element;
}) {
  const isText = props.variant === "text";
  const isOutlined = props.variant === "outlined";
  const isTonal = props.variant === "tonal";
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      onPress={props.onPress}
      style={{
        paddingHorizontal: isText ? 8 : 14,
        paddingVertical: isText ? 5 : 7,
        borderRadius: 999,
        borderWidth: isOutlined ? 1 : 0,
        borderColor: resolveRole("outlineVariant", DARK_COLORS.outlineVariant),
        backgroundColor: isText || isOutlined
          ? "transparent"
          : isTonal
            ? resolveRole("secondaryContainer", DARK_COLORS.secondaryContainer)
            : resolveRole("primaryContainer", DARK_COLORS.primaryContainer),
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {props.label ? (
        <Text
          style={{
            fontSize: 12.5,
            fontWeight: "600",
            color: isText || isOutlined
              ? resolveRole("primary", DARK_COLORS.primary)
              : isTonal
                ? resolveRole("onSecondaryContainer", DARK_COLORS.onSecondaryContainer)
                : resolveRole("onPrimaryContainer", DARK_COLORS.onPrimaryContainer),
          }}
        >
          {props.label}
        </Text>
      ) : null}
      {props.children}
    </View>
  );
}

export function IconButton(props: {
  testID?: string;
  accessibilityLabel: string | (() => string);
  variant?: string;
  selected?: boolean;
  onPress?: () => void;
  size?: number | string | null;
  children?: JSX.Element;
}) {
  const s = typeof props.size === "number" ? props.size : props.size === "small" ? 36 : 40;
  const filled = props.variant === "filled" || props.selected;
  const standard = props.variant === "standard";
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={resolveLabel(props.accessibilityLabel)}
      onPress={props.onPress}
      style={{
        width: s,
        height: s,
        borderRadius: filled ? s / 2 : 12,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: filled
          ? resolveRole("primary", DARK_COLORS.primary)
          : standard
            ? "transparent"
            : resolveRole("surfaceContainerHigh", DARK_COLORS.surfaceContainerHigh),
      }}
    >
      {props.children}
    </View>
  );
}

export function ButtonGroup(props: {
  testID?: string;
  variant?: string;
  size?: string;
  spacing?: number;
  style?: any;
  children?: JSX.Element;
}) {
  return (
    <View
      testID={props.testID}
      class="flex-row items-center"
      style={{
        gap: props.spacing ?? 2,
        borderRadius: 14,
        overflow: "hidden",
        ...(props.style ?? {}),
      }}
    >
      {props.children}
    </View>
  );
}

export function ButtonGroupItem(props: {
  testID?: string;
  label?: string;
  accessibilityLabel?: string;
  leadingIcon?: JSX.Element;
  selected?: boolean;
  onPress?: () => void;
}) {
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      onPress={props.onPress}
      class="flex-1 flex-row items-center justify-center"
      style={{
        height: 38,
        minWidth: 44,
        paddingHorizontal: 10,
        borderRadius: props.selected ? 18 : 8,
        backgroundColor: props.selected
          ? resolveRole("primaryContainer", DARK_COLORS.primaryContainer)
          : resolveRole("surfaceContainerHigh", DARK_COLORS.surfaceContainerHigh),
        gap: 4,
      }}
    >
      {props.leadingIcon}
      {props.label ? (
        <Text
          style={{
            fontSize: 12.5,
            fontWeight: props.selected ? "700" : "500",
            color: props.selected
              ? resolveRole("onPrimaryContainer", DARK_COLORS.onPrimaryContainer)
              : resolveRole("onSurface", DARK_COLORS.onSurface),
          }}
        >
          {props.label}
        </Text>
      ) : null}
    </View>
  );
}

export function Card(props: {
  testID?: string;
  variant?: string;
  radius?: number;
  containerColor?: string;
  style?: any;
  children?: JSX.Element;
}) {
  const isOutlined = props.variant === "outlined";
  return (
    <View
      testID={props.testID}
      style={{
        borderRadius: props.radius ?? 16,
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
        paddingHorizontal: 14,
        paddingVertical: 7,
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
          fontSize: 12.5,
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

export function Icon(props: {
  source: string;
  size?: number | null;
  color?: string | null;
}) {
  const s = props.size ?? 18;
  const col = () => resolveRole(props.color, DARK_COLORS.onSurface);
  const directGlyphMap: Record<string, string> = {
    bookmark: AppGlyphs.bookmark,
    refresh: AppGlyphs.refresh,
    search: AppGlyphs.search,
    translate: AppGlyphs.translate,
    download: AppGlyphs.download,
    settings: AppGlyphs.settings,
    close: AppGlyphs.close,
    info: AppGlyphs.info,
    eye: AppGlyphs.eye,
    tune: AppGlyphs.sliders,
    play: AppGlyphs.play,
    layers: AppGlyphs.layers,
    down: AppGlyphs.chevronDown,
    up: AppGlyphs.chevronUp,
    left: AppGlyphs.chevronLeft,
    right: AppGlyphs.chevronRight,
    contrast: AppGlyphs.contrast,
    sparkle: AppGlyphs.sparkle,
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
        if (props.source === "fullscreen" || props.source === "fullscreen_exit") {
          const m = w * 0.2;
          const l = w * 0.22;
          ctx.beginPath();
          ctx.moveTo(m, m + l); ctx.lineTo(m, m); ctx.lineTo(m + l, m);
          ctx.moveTo(w - m - l, m); ctx.lineTo(w - m, m); ctx.lineTo(w - m, m + l);
          ctx.moveTo(m, h - m - l); ctx.lineTo(m, h - m); ctx.lineTo(m + l, h - m);
          ctx.moveTo(w - m - l, h - m); ctx.lineTo(w - m, h - m); ctx.lineTo(w - m, h - m - l);
          ctx.stroke();
        } else if (props.source === "bookshelf") {
          ctx.beginPath();
          ctx.moveTo(w * 0.5, h * 0.24);
          ctx.lineTo(w * 0.5, h * 0.8);
          ctx.moveTo(w * 0.15, h * 0.26);
          ctx.lineTo(w * 0.5, h * 0.34);
          ctx.lineTo(w * 0.85, h * 0.26);
          ctx.lineTo(w * 0.85, h * 0.74);
          ctx.lineTo(w * 0.5, h * 0.82);
          ctx.lineTo(w * 0.15, h * 0.74);
          ctx.closePath();
          ctx.stroke();
        } else if (props.source === "touch" || props.source === "mouse") {
          ctx.beginPath();
          ctx.arc(w * 0.5, h * 0.42, w * 0.22, Math.PI, 0);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(w * 0.5, h * 0.45, w * 0.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(w * 0.5, h * 0.55);
          ctx.lineTo(w * 0.5, h * 0.82);
          ctx.stroke();
        } else if (props.source === "grid" || props.source === "window") {
          const g = w * 0.18;
          const b = w * 0.26;
          ctx.strokeRect(g, g, b, b);
          ctx.strokeRect(w - g - b, g, b, b);
          ctx.strokeRect(g, h - g - b, b, b);
          ctx.strokeRect(w - g - b, h - g - b, b, b);
        } else if (props.source === "image") {
          ctx.strokeRect(w * 0.16, h * 0.2, w * 0.68, h * 0.6);
          ctx.beginPath();
          ctx.moveTo(w * 0.24, h * 0.68);
          ctx.lineTo(w * 0.44, h * 0.46);
          ctx.lineTo(w * 0.6, h * 0.62);
          ctx.lineTo(w * 0.74, h * 0.5);
          ctx.stroke();
        } else {
          ctx.strokeRect(w * 0.2, h * 0.2, w * 0.6, h * 0.6);
        }
      }}
    />
  );
}

export function Switch(props: {
  testID?: string;
  label?: string;
  checked?: boolean;
  accessibilityLabel?: string;
  onChange?: (e: { checked: boolean }) => void;
}) {
  const on = Boolean(props.checked);
  const toggle = (
    <View
      testID={props.label ? undefined : props.testID}
      role="switch"
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      onPress={props.label ? undefined : () => props.onChange?.({ checked: !on })}
      style={{
        width: 50,
        height: 30,
        borderRadius: 15,
        padding: 3,
        borderWidth: on ? 0 : 1.5,
        borderColor: resolveRole("outline", currentIsDark() ? DARK_COLORS.outline : LIGHT_COLORS.outline),
        backgroundColor: on
          ? resolveRole("primary", currentIsDark() ? DARK_COLORS.primary : LIGHT_COLORS.primary)
          : resolveRole("surfaceContainerHighest", currentIsDark() ? DARK_COLORS.surfaceContainerHighest : LIGHT_COLORS.surfaceContainerHighest),
        flexDirection: "row",
        alignItems: "center",
        justifyContent: on ? "flex-end" : "flex-start",
      }}
    >
      <View
        style={{
          width: on ? 22 : 16,
          height: on ? 22 : 16,
          borderRadius: 11,
          marginHorizontal: on ? 1 : 3,
          backgroundColor: on
            ? resolveRole("onPrimary", DARK_COLORS.onPrimary)
            : resolveRole("outline", DARK_COLORS.outline),
        }}
      />
    </View>
  );
  if (!props.label) return toggle;
  return (
    <View
      testID={props.testID}
      role="switch"
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      onPress={() => props.onChange?.({ checked: !on })}
      class="flex-row items-center justify-between gap-3"
    >
      <Text class="flex-1 text-sm" style={{ color: resolveRole("onSurface", currentIsDark() ? DARK_COLORS.onSurface : LIGHT_COLORS.onSurface) }}>
        {props.label}
      </Text>
      {toggle}
    </View>
  );
}

export function Slider(props: {
  testID?: string;
  value?: number;
  min?: number;
  max?: number;
  step?: number;
  accessibilityLabel?: string;
  onChange?: (e: { value: number }) => void;
  onChangeEnd?: (e: { value: number }) => void;
}) {
  const min = props.min ?? 0;
  const max = props.max ?? 100;
  const val = props.value ?? min;
  const pct = Math.max(0, Math.min(1, (val - min) / Math.max(1e-6, max - min)));
  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
      style={{
        height: 22,
        justifyContent: "center",
        width: "100%",
      }}
    >
      <View
        style={{
          height: 8,
          borderRadius: 4,
          backgroundColor: resolveRole("surfaceContainerHighest", DARK_COLORS.surfaceContainerHighest),
          overflow: "hidden",
          flexDirection: "row",
        }}
      >
        <View
          style={{
            width: `${Math.round(pct * 100)}%`,
            height: 8,
            borderRadius: 4,
            backgroundColor: resolveRole("primary", DARK_COLORS.primary),
          }}
        />
      </View>
    </View>
  );
}

export function LinearProgressIndicator(props: {
  value?: number;
  style?: any;
}) {
  const pct = Math.max(0, Math.min(1, props.value ?? 0));
  return (
    <View
      style={{
        height: 6,
        borderRadius: 3,
        backgroundColor: resolveRole("surfaceContainerHighest", DARK_COLORS.surfaceContainerHighest),
        overflow: "hidden",
        ...(props.style ?? {}),
      }}
    >
      <View
        style={{
          width: `${Math.round(pct * 100)}%`,
          height: 6,
          borderRadius: 3,
          backgroundColor: resolveRole("primary", DARK_COLORS.primary),
        }}
      />
    </View>
  );
}

export function Divider() {
  return (
    <View
      style={{
        height: 1,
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

export function Toolbar(props: { style?: any; children?: JSX.Element }) {
  return (
    <View class="flex-row items-center" style={props.style}>
      {props.children}
    </View>
  );
}

export function Badge(props: {
  label?: string | null;
  count?: number | null;
  containerColor?: string;
  contentColor?: string;
  children?: JSX.Element;
}) {
  const txt = props.label ?? (props.count != null ? String(props.count) : "");
  return (
    <View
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

export function Tooltip(props: { children?: JSX.Element }) {
  return <View>{props.children}</View>;
}
