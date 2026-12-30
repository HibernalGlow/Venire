import { Canvas, signal, Text, View, type JSX } from "nsh";
import {
  AppGlyphs,
  VenireGlyph,
} from "../../../packages/venire-ui/src/components/icons/VenireGlyph";

/**
 * Zero-native-dep `nsh-m3@0.3.3` UI shim for `group_kemono_r235` so
 * `nsh test --target macos --offline` runs in ~10s without hitting `.describe.lock`.
 */

export type ColorScheme = Record<string, string>;

const DARK_COLORS: ColorScheme = {
  background: "#1A120E",
  surface: "#1A120E",
  surfaceContainerLowest: "#140D0A",
  surfaceContainerLow: "#231A15",
  surfaceContainer: "#271E19",
  surfaceContainerHigh: "#322823",
  surfaceContainerHighest: "#3D322D",
  onSurface: "#F0DFD6",
  onSurfaceVariant: "#D6C2B8",
  outlineVariant: "#52443D",
  primary: "#FFB690",
  onPrimary: "#552100",
  primaryContainer: "#783200",
  onPrimaryContainer: "#FFDBCA",
  secondary: "#E6BEAC",
  onSecondary: "#432A1E",
  secondaryContainer: "#5C4032",
  onSecondaryContainer: "#FFDBCA",
  tertiary: "#D4C78D",
  onTertiary: "#383006",
  tertiaryContainer: "#4F471B",
  onTertiaryContainer: "#F1E3A7",
  error: "#FFB4AB",
  onError: "#690005",
  errorContainer: "#93000A",
  onErrorContainer: "#FFDAD6",
  inverseSurface: "#F0DFD6",
  inverseOnSurface: "#382E29",
  scrim: "#000000",
};

const LIGHT_COLORS: ColorScheme = {
  background: "#FFF8F5",
  surface: "#FFF8F5",
  surfaceContainerLowest: "#FFFFFF",
  surfaceContainerLow: "#FFF1EB",
  surfaceContainer: "#FCEBE3",
  surfaceContainerHigh: "#F6E5DD",
  surfaceContainerHighest: "#F0DFD7",
  onSurface: "#221A16",
  onSurfaceVariant: "#52443D",
  outlineVariant: "#D6C2B8",
  primary: "#9A4500",
  onPrimary: "#FFFFFF",
  primaryContainer: "#FFDBCA",
  onPrimaryContainer: "#331200",
  secondary: "#765748",
  onSecondary: "#FFFFFF",
  secondaryContainer: "#FFDBCA",
  onSecondaryContainer: "#2C160B",
  tertiary: "#685E2F",
  onTertiary: "#FFFFFF",
  tertiaryContainer: "#F1E3A7",
  onTertiaryContainer: "#211B00",
  error: "#BA1A1A",
  onError: "#FFFFFF",
  errorContainer: "#FFDAD6",
  onErrorContainer: "#410002",
  inverseSurface: "#382E29",
  inverseOnSurface: "#FFEDE5",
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
  seed?: string;
  scheme?: string;
  children?: JSX.Element;
  render?: (scheme: ColorScheme) => JSX.Element;
  style?: any;
}) {
  if (props.appearance === "light") currentIsDark.set(false);
  else if (props.appearance === "dark") currentIsDark.set(true);
  const schemeObj = () => (currentIsDark() ? DARK_COLORS : LIGHT_COLORS);
  return (
    <View style={props.style ?? { flex: 1 }}>
      {props.render ? props.render(schemeObj()) : props.children}
    </View>
  );
}

export function AppBar(props: {
  title?: string;
  variant?: string;
  accessibilityLabel?: string;
  navigation?: JSX.Element;
  children?: JSX.Element;
}) {
  return (
    <View
      accessibilityLabel={props.accessibilityLabel ?? props.title}
      style={{
        minHeight: 48,
        paddingHorizontal: 12,
        paddingVertical: 6,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        columnGap: 8,
        backgroundColor: resolveRole("surfaceContainerLow", DARK_COLORS.surfaceContainerLow),
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
        {props.navigation}
        {props.title ? (
          <Text
            style={{
              fontSize: 16,
              fontWeight: "700",
              color: resolveRole("onSurface", DARK_COLORS.onSurface),
            }}
          >
            {props.title}
          </Text>
        ) : null}
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", columnGap: 6 }}>
        {props.children}
      </View>
    </View>
  );
}

export function NavigationRail(props: {
  expanded?: boolean;
  accessibilityLabel?: string;
  header?: JSX.Element;
  children?: JSX.Element;
}) {
  return (
    <View
      accessibilityLabel={props.accessibilityLabel}
      style={{
        width: props.expanded ? 180 : 68,
        paddingVertical: 12,
        paddingHorizontal: 6,
        alignItems: "center",
        rowGap: 10,
        backgroundColor: resolveRole("surfaceContainerLow", DARK_COLORS.surfaceContainerLow),
      }}
    >
      {props.header}
      {props.children}
    </View>
  );
}

export function NavigationRailItem(props: {
  label: string;
  selected?: boolean;
  accessibilityLabel?: string;
  onPress?: () => void;
}) {
  return (
    <View
      role="button"
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      onPress={props.onPress}
      style={{
        minWidth: 52,
        paddingVertical: 6,
        paddingHorizontal: 6,
        borderRadius: 12,
        alignItems: "center",
        backgroundColor: props.selected
          ? resolveRole("secondaryContainer", DARK_COLORS.secondaryContainer)
          : "transparent",
      }}
    >
      <Text
        style={{
          fontSize: 10,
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
  layout?: string;
  accessibilityLabel?: string;
  children?: JSX.Element;
}) {
  return (
    <View
      accessibilityLabel={props.accessibilityLabel}
      style={{
        height: 54,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-around",
        paddingHorizontal: 4,
        backgroundColor: resolveRole("surfaceContainer", DARK_COLORS.surfaceContainer),
      }}
    >
      {props.children}
    </View>
  );
}

export function NavigationBarItem(props: {
  label: string;
  selected?: boolean;
  accessibilityLabel?: string;
  onPress?: () => void;
}) {
  return (
    <View
      role="button"
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      onPress={props.onPress}
      style={{
        paddingVertical: 6,
        paddingHorizontal: 8,
        borderRadius: 999,
        alignItems: "center",
        backgroundColor: props.selected
          ? resolveRole("secondaryContainer", DARK_COLORS.secondaryContainer)
          : "transparent",
      }}
    >
      <Text
        style={{
          fontSize: 10,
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

export function SearchBar(props: {
  testID?: string;
  size?: string;
  value?: string;
  placeholder?: string;
  clearable?: boolean;
  accessibilityLabel?: string;
  onChange?: (e: { value: string }) => void;
  onSubmit?: (e: { value: string }) => void;
  onClear?: () => void;
}) {
  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
      style={{
        height: props.size === "compact" ? 34 : 40,
        paddingHorizontal: 12,
        borderRadius: 999,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        backgroundColor: resolveRole("surfaceContainerHigh", DARK_COLORS.surfaceContainerHigh),
      }}
    >
      <Text
        style={{
          fontSize: 11,
          color: props.value
            ? resolveRole("onSurface", DARK_COLORS.onSurface)
            : resolveRole("onSurfaceVariant", DARK_COLORS.onSurfaceVariant),
        }}
      >
        {props.value || props.placeholder || "搜索"}
      </Text>
      {props.clearable && props.value ? (
        <View role="button" onPress={props.onClear}>
          <Text style={{ fontSize: 11, color: resolveRole("onSurfaceVariant", DARK_COLORS.onSurfaceVariant) }}>×</Text>
        </View>
      ) : null}
    </View>
  );
}

export function List(props: {
  variant?: string;
  accessibilityLabel?: string;
  children?: JSX.Element;
}) {
  return (
    <View accessibilityLabel={props.accessibilityLabel} style={{ rowGap: 4 }}>
      {props.children}
    </View>
  );
}

export function ListItem(props: {
  testID?: string;
  headline?: string;
  overline?: string;
  supportingText?: string;
  selected?: boolean;
  accessibilityLabel?: string;
  leading?: JSX.Element;
  trailing?: JSX.Element;
  onPress?: () => void;
}) {
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={props.accessibilityLabel ?? props.headline}
      onPress={props.onPress}
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: 10,
        paddingVertical: 8,
        borderRadius: 12,
        columnGap: 8,
        backgroundColor: props.selected
          ? resolveRole("secondaryContainer", DARK_COLORS.secondaryContainer)
          : resolveRole("surfaceContainerLow", DARK_COLORS.surfaceContainerLow),
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8, flex: 1 }}>
        {props.leading}
        <View style={{ flex: 1, rowGap: 1 }}>
          {props.overline ? (
            <Text style={{ fontSize: 9, color: resolveRole("primary", DARK_COLORS.primary) }}>
              {props.overline}
            </Text>
          ) : null}
          {props.headline ? (
            <Text style={{ fontSize: 12, fontWeight: "600", color: resolveRole("onSurface", DARK_COLORS.onSurface) }}>
              {props.headline}
            </Text>
          ) : null}
          {props.supportingText ? (
            <Text style={{ fontSize: 10, color: resolveRole("onSurfaceVariant", DARK_COLORS.onSurfaceVariant) }}>
              {props.supportingText}
            </Text>
          ) : null}
        </View>
      </View>
      {props.trailing}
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
  const isOutlined = props.variant === "outlined";
  const isFilled = props.variant === "filled";
  const isXs = props.size === "extraSmall";
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      onPress={props.disabled ? undefined : props.onPress}
      style={{
        paddingHorizontal: isText ? 6 : isXs ? 7 : 14,
        paddingVertical: isText ? 3 : isXs ? 3 : 7,
        borderRadius: 999,
        opacity: props.disabled ? 0.45 : 1,
        borderWidth: isOutlined ? 1 : 0,
        borderColor: isOutlined
          ? resolveRole("outlineVariant", DARK_COLORS.outlineVariant)
          : "transparent",
        backgroundColor: isText || isOutlined
          ? "transparent"
          : isFilled
            ? resolveRole("primary", DARK_COLORS.primary)
            : resolveRole("primaryContainer", DARK_COLORS.primaryContainer),
      }}
    >
      {props.label ? (
        <Text
          style={{
            fontSize: isXs ? 10 : 12,
            fontWeight: "700",
            color: isText || isOutlined
              ? resolveRole("primary", DARK_COLORS.primary)
              : isFilled
                ? resolveRole("onPrimary", DARK_COLORS.onPrimary)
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
  variant?: string;
  size?: string;
  accessibilityLabel?: string;
  spacing?: number;
  children?: JSX.Element;
}) {
  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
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
        height: 28,
        minWidth: 34,
        paddingHorizontal: props.label ? 8 : 6,
        borderRadius: props.selected ? 14 : 8,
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
            fontSize: 10,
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
        borderRadius: props.shape === "large" ? 16 : 12,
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
  closeable?: boolean;
  accessibilityLabel?: string;
  selected?: boolean;
  onPress?: () => void;
  onClose?: () => void;
}) {
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      onPress={props.onPress ?? props.onClose}
      style={{
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 6,
        paddingVertical: 3,
        borderRadius: 999,
        columnGap: 4,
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
      {props.closeable ? (
        <Text style={{ fontSize: 9.5, color: resolveRole("onPrimaryContainer", DARK_COLORS.onPrimaryContainer) }}>
          ×
        </Text>
      ) : null}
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

export function Divider(_props: { orientation?: string }) {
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

export function Avatar(props: {
  name?: string;
  size?: number | string;
  tone?: string;
  accessibilityLabel?: string;
  children?: JSX.Element;
}) {
  const s = typeof props.size === "number" ? props.size : 28;
  const bg =
    props.tone === "primary"
      ? resolveRole("primaryContainer", DARK_COLORS.primaryContainer)
      : resolveRole("secondaryContainer", DARK_COLORS.secondaryContainer);
  return (
    <View
      accessibilityLabel={props.accessibilityLabel ?? props.name}
      style={{
        width: s,
        height: s,
        borderRadius: s / 2,
        overflow: "hidden",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: bg,
      }}
    >
      {props.children ?? (
        <Text
          style={{
            fontSize: 11,
            fontWeight: "700",
            color: resolveRole("onPrimaryContainer", DARK_COLORS.onPrimaryContainer),
          }}
        >
          {(props.name ?? "K").slice(0, 1).toUpperCase()}
        </Text>
      )}
    </View>
  );
}

export function Switch(props: { checked?: boolean; onChange?: (v: boolean) => void }) {
  return (
    <View
      role="button"
      onPress={() => props.onChange?.(!props.checked)}
      style={{
        width: 44,
        height: 24,
        borderRadius: 12,
        backgroundColor: props.checked
          ? resolveRole("primary", DARK_COLORS.primary)
          : resolveRole("surfaceContainerHighest", DARK_COLORS.surfaceContainerHighest),
      }}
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
      style={{
        width: 18,
        height: 18,
        borderRadius: 4,
        backgroundColor: props.checked
          ? resolveRole("primary", DARK_COLORS.primary)
          : "transparent",
      }}
    />
  );
}

export function Tooltip(props: { children?: JSX.Element }) {
  return <View>{props.children}</View>;
}

export function Slider(props: { value?: number }) {
  return (
    <View
      style={{
        height: 6,
        borderRadius: 3,
        backgroundColor: resolveRole("surfaceContainerHighest", DARK_COLORS.surfaceContainerHighest),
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
