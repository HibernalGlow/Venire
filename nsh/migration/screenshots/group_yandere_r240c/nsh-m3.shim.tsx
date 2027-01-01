import { Canvas, signal, Text, View, type JSX } from "nsh";
import {
  AppGlyphs,
  VenireGlyph,
} from "../../../packages/venire-ui/src/components/icons/VenireGlyph";

/**
 * Zero-native-dep `nsh-m3@0.3.3` UI shim for `group_yandere_r236` so
 * `nsh test --target macos --offline` runs cleanly without hitting `.describe.lock`
 * or `os error 17`. Mirrors `group_aibooru_r230/nsh-m3.shim.tsx` and adds
 * `NavigationRail` / `NavigationBar` + container color roles for Yande.re.
 */

export type ColorRole = string;

const DARK_COLORS: Record<string, string> = {
  surface: "#171213",
  surfaceContainerLowest: "#120D0E",
  surfaceContainerLow: "#201A1B",
  surfaceContainer: "#241E1F",
  surfaceContainerHigh: "#2F2829",
  surfaceContainerHighest: "#3A3334",
  onSurface: "#ECE0E1",
  onSurfaceVariant: "#D3C2C5",
  outlineVariant: "#504346",
  primary: "#FFB2C0",
  onPrimary: "#5C1129",
  primaryContainer: "#7A2940",
  onPrimaryContainer: "#FFD9DF",
  secondary: "#E2BDC3",
  onSecondary: "#42292E",
  secondaryContainer: "#5B3F44",
  onSecondaryContainer: "#FFD9DF",
  tertiary: "#EEBF8D",
  onTertiary: "#472A06",
  tertiaryContainer: "#614019",
  onTertiaryContainer: "#FFDDB9",
  error: "#FFB4AB",
  onError: "#690005",
  errorContainer: "#93000A",
  onErrorContainer: "#FFDAD6",
  inverseSurface: "#ECE0E1",
  inverseOnSurface: "#352F30",
  scrim: "#000000",
};

const LIGHT_COLORS: Record<string, string> = {
  surface: "#FFF8F8",
  surfaceContainerLowest: "#FFFFFF",
  surfaceContainerLow: "#FFF0F2",
  surfaceContainer: "#F9EAEB",
  surfaceContainerHigh: "#F3E4E6",
  surfaceContainerHighest: "#EDDEE0",
  onSurface: "#22191B",
  onSurfaceVariant: "#504346",
  outlineVariant: "#D3C2C5",
  primary: "#984057",
  onPrimary: "#FFFFFF",
  primaryContainer: "#FFD9DF",
  onPrimaryContainer: "#3F0017",
  secondary: "#75565C",
  onSecondary: "#FFFFFF",
  secondaryContainer: "#FFD9DF",
  onSecondaryContainer: "#2B1519",
  tertiary: "#7C572E",
  onTertiary: "#FFFFFF",
  tertiaryContainer: "#FFDDB9",
  onTertiaryContainer: "#2D1600",
  error: "#BA1A1A",
  onError: "#FFFFFF",
  errorContainer: "#FFDAD6",
  onErrorContainer: "#410002",
  inverseSurface: "#352F30",
  inverseOnSurface: "#FAEEEF",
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

export function NavigationRail(props: {
  testID?: string;
  arrangement?: string;
  accessibilityLabel?: string;
  header?: JSX.Element;
  children?: JSX.Element;
}) {
  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
      style={{
        width: 72,
        paddingVertical: 14,
        alignItems: "center",
        gap: 10,
        backgroundColor: resolveRole("surfaceContainerLow", DARK_COLORS.surfaceContainerLow),
      }}
    >
      {props.header}
      <View style={{ flex: 1, width: "100%", alignItems: "center", gap: 6 }}>
        {props.children}
      </View>
    </View>
  );
}

export function NavigationRailItem(props: {
  testID?: string;
  label: string;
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
        width: 58,
        paddingVertical: 8,
        borderRadius: 16,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: props.selected
          ? resolveRole("secondaryContainer", DARK_COLORS.secondaryContainer)
          : "transparent",
      }}
    >
      <Text
        style={{
          fontSize: 11,
          fontWeight: props.selected ? "700" : "500",
          color: props.selected
            ? resolveRole("onSecondaryContainer", DARK_COLORS.onSecondaryContainer)
            : resolveRole("onSurfaceVariant", DARK_COLORS.onSurfaceVariant),
        }}
      >
        {props.label}
      </Text>
    </View>
  );
}

export function NavigationBar(props: {
  testID?: string;
  layout?: string;
  accessibilityLabel?: string;
  children?: JSX.Element;
}) {
  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
      style={{
        width: "100%",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-around",
        paddingHorizontal: 4,
        paddingVertical: 8,
        backgroundColor: resolveRole("surfaceContainer", DARK_COLORS.surfaceContainer),
      }}
    >
      {props.children}
    </View>
  );
}

export function NavigationBarItem(props: {
  testID?: string;
  label: string;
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
        flex: 1,
        paddingHorizontal: 2,
        paddingVertical: 6,
        borderRadius: 14,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: props.selected
          ? resolveRole("secondaryContainer", DARK_COLORS.secondaryContainer)
          : "transparent",
      }}
    >
      <Text
        style={{
          fontSize: 10.5,
          fontWeight: props.selected ? "700" : "500",
          color: props.selected
            ? resolveRole("onSecondaryContainer", DARK_COLORS.onSecondaryContainer)
            : resolveRole("onSurfaceVariant", DARK_COLORS.onSurfaceVariant),
        }}
      >
        {props.label}
      </Text>
    </View>
  );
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
  disabled?: boolean;
  accessibilityLabel?: string;
  onPress?: () => void;
  children?: JSX.Element;
}) {
  const isText = props.variant === "text";
  const isXs = props.size === "extraSmall";
  const isFilled = props.variant === "filled";
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      onPress={() => {
        if (!props.disabled) props.onPress?.();
      }}
      style={{
        paddingHorizontal: isText ? 6 : isXs ? 8 : 14,
        paddingVertical: isText ? 3 : isXs ? 4 : 7,
        borderRadius: 999,
        opacity: props.disabled ? 0.5 : 1,
        backgroundColor: isText
          ? "transparent"
          : isFilled
            ? resolveRole("primary", DARK_COLORS.primary)
            : resolveRole("secondaryContainer", DARK_COLORS.secondaryContainer),
      }}
    >
      {props.label ? (
        <Text
          style={{
            fontSize: isXs ? 10.5 : 12,
            fontWeight: "700",
            color: isText
              ? resolveRole("primary", DARK_COLORS.primary)
              : isFilled
                ? resolveRole("onPrimary", DARK_COLORS.onPrimary)
                : resolveRole("onSecondaryContainer", DARK_COLORS.onSecondaryContainer),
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
  const s =
    typeof props.size === "number"
      ? props.size
      : props.size === "small"
        ? 34
        : 38;
  const filled = props.variant === "filled" || props.variant === "tonal" || props.selected;
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={resolveLabel(props.accessibilityLabel)}
      onPress={props.onPress}
      style={{
        minWidth: s,
        height: s,
        paddingHorizontal: 8,
        borderRadius: filled ? s / 2 : 10,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: filled
          ? resolveRole("primaryContainer", DARK_COLORS.primaryContainer)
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
  accessibilityLabel?: string;
  children?: JSX.Element;
}) {
  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: props.spacing ?? 3,
      }}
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
      style={{
        height: 30,
        minWidth: 30,
        paddingHorizontal: props.label.length <= 2 ? 8 : 10,
        borderRadius: props.selected ? 15 : 8,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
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
            fontSize: 11,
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
  variant?: string;
  shape?: string;
  containerColor?: string;
  accessibilityLabel?: string;
  style?: any;
  children?: JSX.Element;
}) {
  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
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
  closeable?: boolean;
  onPress?: () => void;
  onClose?: () => void;
}) {
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      onPress={() => {
        if (props.onPress) props.onPress();
        else if (props.onClose) props.onClose();
      }}
      style={{
        paddingHorizontal: 7,
        paddingVertical: 3,
        borderRadius: 999,
        backgroundColor: props.selected
          ? resolveRole("primaryContainer", DARK_COLORS.primaryContainer)
          : resolveRole("surfaceContainerHigh", DARK_COLORS.surfaceContainerHigh),
      }}
    >
      <Text
        style={{
          fontSize: 10,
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
  const glyphMap: Record<string, any> = {
    sparkle: AppGlyphs.sparkle,
    tag: AppGlyphs.bookmark,
    refresh: AppGlyphs.refresh,
    search: AppGlyphs.search,
    heart: AppGlyphs.heart,
  };
  const g = glyphMap[props.source] ?? AppGlyphs.sparkle;
  return <VenireGlyph name={g} size={s} color={col} />;
}

export function Divider(_props: { inset?: string }) {
  return (
    <View
      style={{
        height: 1,
        backgroundColor: resolveRole("outlineVariant", DARK_COLORS.outlineVariant),
      }}
    />
  );
}

export function Toolbar(props: {
  testID?: string;
  variant?: string;
  color?: string;
  accessibilityLabel?: string;
  style?: any;
  children?: JSX.Element;
}) {
  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        ...(props.style ?? {}),
      }}
    >
      {props.children}
    </View>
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
