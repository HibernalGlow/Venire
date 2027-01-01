import { Canvas, signal, Text, View, type JSX } from "nsh";
import {
  AppGlyphs,
  VenireGlyph,
} from "../../../packages/venire-ui/src/components/icons/VenireGlyph";

/**
 * Zero-native-dep `nsh-m3@0.3.3` UI shim for `group_recommend_shell_real` so
 * `nsh test --target macos` runs in 2–8s without hitting `.describe.lock`.
 * Renders real vector glyphs, real M3E shapes, and dark/light adaptive tokens.
 */

const DARK_COLORS: Record<string, string> = {
  surface: "#11140E",
  surfaceContainerLowest: "#0C0F0A",
  surfaceContainerLow: "#1A1D16",
  surfaceContainer: "#1E221A",
  surfaceContainerHigh: "#282C24",
  surfaceContainerHighest: "#33372E",
  onSurface: "#E2E4DB",
  onSurfaceVariant: "#C3C8BB",
  outlineVariant: "#43493E",
  primary: "#A3D38D",
  onPrimary: "#113805",
  primaryContainer: "#275019",
  onPrimaryContainer: "#BEEFA7",
  secondary: "#BCCBB0",
  onSecondary: "#273421",
  secondaryContainer: "#3D4B36",
  onSecondaryContainer: "#D8E7CB",
  tertiary: "#A0CFD0",
  onTertiary: "#003738",
  tertiaryContainer: "#1E4E4F",
  onTertiaryContainer: "#BCEBEC",
  error: "#FFB4AB",
  onError: "#690005",
  errorContainer: "#93000A",
  onErrorContainer: "#FFDAD6",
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
  outlineVariant: "#C3C8BB",
  primary: "#3D6830",
  onPrimary: "#FFFFFF",
  primaryContainer: "#BEEFA7",
  onPrimaryContainer: "#082100",
  secondary: "#54634C",
  onSecondary: "#FFFFFF",
  secondaryContainer: "#D8E7CB",
  onSecondaryContainer: "#121F0E",
  tertiary: "#386667",
  onTertiary: "#FFFFFF",
  tertiaryContainer: "#BCEBEC",
  onTertiaryContainer: "#002021",
  error: "#BA1A1A",
  onError: "#FFFFFF",
  errorContainer: "#FFDAD6",
  onErrorContainer: "#410002",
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
          const fill = resolveRole(props.containerColor, DARK_COLORS.primary);
          const cx = sz.width / 2;
          const cy = sz.height / 2;
          const r = Math.min(cx, cy) * 0.94;
          const lobes =
            shapeKind === "clover4Leaf"
              ? 4
              : shapeKind === "flower"
                ? 8
                : shapeKind === "softBurst"
                  ? 10
                  : 7;
          const amp = shapeKind === "clover4Leaf" ? 0.22 : 0.12;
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

export function Badge(props: {
  testID?: string;
  label?: string | null;
  count?: number | null;
  inline?: boolean;
  containerColor?: string;
  contentColor?: string;
  accessibilityLabel?: string;
  children?: JSX.Element;
}) {
  const txt = props.label ?? (props.count != null ? String(props.count) : "");
  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
      style={{
        paddingHorizontal: 7,
        paddingVertical: 2.5,
        borderRadius: 999,
        backgroundColor: resolveRole(props.containerColor, DARK_COLORS.surfaceContainerHighest),
      }}
    >
      {txt ? (
        <Text
          style={{
            fontSize: 10,
            fontWeight: "700",
            color: resolveRole(props.contentColor, DARK_COLORS.onSurface),
          }}
        >
          {txt}
        </Text>
      ) : null}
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
  const isXs = props.size === "extraSmall";
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      onPress={props.onPress}
      style={{
        paddingHorizontal: isText ? 6 : isXs ? 7 : 14,
        paddingVertical: isText ? 3 : isXs ? 3 : 7,
        borderRadius: 999,
        backgroundColor: isText
          ? "transparent"
          : resolveRole("primaryContainer", DARK_COLORS.primaryContainer),
      }}
    >
      {props.label ? (
        <Text
          style={{
            fontSize: isXs ? 10 : 12,
            fontWeight: "700",
            color: isText
              ? resolveRole("primary", DARK_COLORS.primary)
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
  accessibilityLabel: string | (() => string);
  variant?: string;
  selected?: boolean;
  onPress?: () => void;
  size?: number | null;
  children?: JSX.Element;
}) {
  const s = typeof props.size === "number" ? props.size : 36;
  const filled = props.variant === "filled" || props.selected;
  return (
    <View
      role="button"
      accessibilityLabel={resolveLabel(props.accessibilityLabel)}
      onPress={props.onPress}
      style={{
        width: s,
        height: s,
        borderRadius: filled ? s / 2 : 10,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: filled
          ? resolveRole("primary", DARK_COLORS.primary)
          : resolveRole("surfaceContainerHigh", DARK_COLORS.surfaceContainerHigh),
      }}
    >
      {props.children}
    </View>
  );
}

export function ButtonGroup(props: {
  testID?: string;
  spacing?: number;
  children?: JSX.Element;
}) {
  return (
    <View
      testID={props.testID}
      class="flex-row items-center"
      style={{ gap: props.spacing ?? 2 }}
    >
      {props.children}
    </View>
  );
}

export function ButtonGroupItem(props: {
  testID?: string;
  label: string;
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
      class="flex-row items-center justify-center"
      style={{
        height: 36,
        minWidth: 38,
        paddingHorizontal: props.label ? 12 : 10,
        borderRadius: props.selected ? 18 : 10,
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
            fontSize: 12,
            fontWeight: "600",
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
  containerColor?: string;
  style?: any;
  children?: JSX.Element;
}) {
  return (
    <View
      testID={props.testID}
      style={{
        borderRadius: 16,
        backgroundColor: resolveRole(props.containerColor, DARK_COLORS.surfaceContainer),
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
        paddingHorizontal: 5,
        paddingVertical: 2.5,
        borderRadius: 999,
        backgroundColor: props.selected
          ? resolveRole("primaryContainer", DARK_COLORS.primaryContainer)
          : resolveRole("surfaceContainerHigh", DARK_COLORS.surfaceContainerHigh),
      }}
    >
      <Text
        style={{
          fontSize: 9.5,
          fontWeight: "600",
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
  const s = props.size ?? 16;
  const col = () => props.color ?? resolveRole("onSurface", DARK_COLORS.onSurface);
  const glyphMap: Record<string, string> = {
    sparkle: AppGlyphs.sparkle,
    tag: AppGlyphs.bookmark,
    refresh: AppGlyphs.refresh,
    search: AppGlyphs.search,
    heart: AppGlyphs.heart,
  };
  const g = glyphMap[props.source] ?? AppGlyphs.sparkle;
  return <VenireGlyph name={g} size={s} color={col} />;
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

export function Menu(props: { trigger?: JSX.Element; children?: JSX.Element }) {
  return <View>{props.trigger}</View>;
}

export function MenuItem(props: { label?: string; onSelect?: () => void }) {
  return (
    <View role="button" onPress={props.onSelect}>
      <Text>{props.label ?? ""}</Text>
    </View>
  );
}

export function Avatar(props: { size?: number; children?: JSX.Element }) {
  const s = props.size ?? 32;
  return (
    <View style={{ width: s, height: s, borderRadius: s / 2, overflow: "hidden", alignItems: "center", justifyContent: "center" }}>
      {props.children}
    </View>
  );
}

export function Switch(props: { checked?: boolean; onChange?: (v: boolean) => void }) {
  return (
    <View
      role="button"
      onPress={() => props.onChange?.(!props.checked)}
      style={{ width: 44, height: 24, borderRadius: 12, backgroundColor: props.checked ? resolveRole("primary", DARK_COLORS.primary) : resolveRole("surfaceContainerHighest", DARK_COLORS.surfaceContainerHighest) }}
    />
  );
}

export function Toolbar(props: { style?: any; children?: JSX.Element }) {
  return <View class="flex-row items-center" style={props.style}>{props.children}</View>;
}

export function Checkbox(props: { checked?: boolean; onChange?: (v: boolean) => void }) {
  return (
    <View
      role="button"
      onPress={() => props.onChange?.(!props.checked)}
      style={{ width: 18, height: 18, borderRadius: 4, backgroundColor: props.checked ? resolveRole("primary", DARK_COLORS.primary) : "transparent" }}
    />
  );
}

export function Tooltip(props: { children?: JSX.Element }) {
  return <View>{props.children}</View>;
}

export function Slider(props: { value?: number }) {
  return <View style={{ height: 6, borderRadius: 3, backgroundColor: resolveRole("surfaceContainerHighest", DARK_COLORS.surfaceContainerHighest) }} />;
}

export const M3 = {
  radius: (_t: string, _e: number) => 12,
  elevation: (_l: any) => 0,
  motion: (_t: string) => ({ stiffness: 380, damping: 32, mass: 1 }),
  theme: () => ({
    cssVars: { light: LIGHT_COLORS, dark: DARK_COLORS },
  }),
};

export function NavigationRail(props: { testID?: string; arrangement?: string; accessibilityLabel?: string; header?: JSX.Element; children?: JSX.Element; }) {
  return (
    <View testID={props.testID} accessibilityLabel={props.accessibilityLabel} style={{ width: 78, paddingVertical: 14, paddingHorizontal: 8, alignItems: "center", gap: 10, backgroundColor: resolveRole("surfaceContainerLow", DARK_COLORS.surfaceContainerLow) }}>
      {props.header}
      <View style={{ flexDirection: "column", alignItems: "center", gap: 6, marginTop: 6 }}>{props.children}</View>
    </View>
  );
}

export function NavigationRailItem(props: { testID?: string; label: string; icon?: JSX.Element; accessibilityLabel?: string; selected?: boolean; onPress?: () => void; }) {
  return (
    <View testID={props.testID} role="button" accessibilityLabel={props.accessibilityLabel ?? props.label} onPress={props.onPress} style={{ width: 62, alignItems: "center", justifyContent: "center", gap: 4, paddingVertical: 2 }}>
      <View style={{ width: 52, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: props.selected ? resolveRole("primaryContainer", DARK_COLORS.primaryContainer) : "transparent" }}>{props.icon}</View>
      <Text style={{ fontSize: 11, fontWeight: props.selected ? "700" : "500", color: props.selected ? resolveRole("onSurface", DARK_COLORS.onSurface) : resolveRole("onSurfaceVariant", DARK_COLORS.onSurfaceVariant) }}>{props.label}</Text>
    </View>
  );
}

export function NavigationBar(props: { testID?: string; layout?: string; accessibilityLabel?: string; children?: JSX.Element; }) {
  return (
    <View testID={props.testID} accessibilityLabel={props.accessibilityLabel} style={{ height: 64, width: "100%", flexDirection: "row", alignItems: "center", justifyContent: "space-around", paddingHorizontal: 4, backgroundColor: resolveRole("surfaceContainerLow", DARK_COLORS.surfaceContainerLow) }}>
      {props.children}
    </View>
  );
}

export function NavigationBarItem(props: { testID?: string; label: string; icon?: JSX.Element; accessibilityLabel?: string; selected?: boolean; onPress?: () => void; }) {
  return (
    <View testID={props.testID} role="button" accessibilityLabel={props.accessibilityLabel ?? props.label} onPress={props.onPress} style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 3 }}>
      <View style={{ width: 48, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center", backgroundColor: props.selected ? resolveRole("primaryContainer", DARK_COLORS.primaryContainer) : "transparent" }}>{props.icon}</View>
      <Text style={{ fontSize: 10, fontWeight: props.selected ? "700" : "500", color: props.selected ? resolveRole("onSurface", DARK_COLORS.onSurface) : resolveRole("onSurfaceVariant", DARK_COLORS.onSurfaceVariant) }}>{props.label}</Text>
    </View>
  );
}

export function LoadingIndicator(props: { size?: number; color?: string }) {
  const s = props.size ?? 24;
  return <View style={{ width: s, height: s, borderRadius: s / 2, borderWidth: 2, borderColor: resolveRole(props.color, DARK_COLORS.primary) }} />;
}

export function Carousel(props: { children?: JSX.Element; style?: any }) {
  return <View style={{ flexDirection: "row", gap: 8, ...(props.style ?? {}) }}>{props.children}</View>;
}

export function CarouselItem(props: { children?: JSX.Element; style?: any }) {
  return <View style={props.style}>{props.children}</View>;
}
