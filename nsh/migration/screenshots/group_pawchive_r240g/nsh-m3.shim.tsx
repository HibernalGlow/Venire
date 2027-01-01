import { Canvas, signal, Text, View, type JSX } from "nsh";
import {
  AppGlyphs,
  VenireGlyph,
} from "../../../packages/venire-ui/src/components/icons/VenireGlyph";

/**
 * Zero-native-dep `nsh-m3@0.3.3` UI shim for `group_pawchive_r236` so
 * `nsh test --target macos --offline` runs cleanly without `.describe.lock` / cache collisions.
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
  tertiary: "#A0CFD0",
  onTertiary: "#003738",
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
  tertiary: "#386667",
  onTertiary: "#FFFFFF",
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
  seed?: string;
  scheme?: string;
  children?: JSX.Element;
  style?: any;
}) {
  if (props.appearance === "light") currentIsDark.set(false);
  else if (props.appearance === "dark") currentIsDark.set(true);
  return <View style={props.style ?? { flex: 1 }}>{props.children}</View>;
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
        paddingHorizontal: 8,
        alignItems: "center",
        rowGap: 10,
        backgroundColor: resolveRole("surfaceContainerLow", DARK_COLORS.surfaceContainerLow),
        borderRightWidth: 1,
        borderRightColor: resolveRole("outlineVariant", DARK_COLORS.outlineVariant),
      }}
    >
      {props.header}
      <View style={{ width: "100%", alignItems: "center", rowGap: 6, marginTop: 8 }}>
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
        width: "100%",
        paddingVertical: 8,
        paddingHorizontal: 4,
        borderRadius: 12,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: props.selected
          ? resolveRole("primaryContainer", DARK_COLORS.primaryContainer)
          : "transparent",
      }}
    >
      <Text
        style={{
          fontSize: 10,
          fontWeight: props.selected ? "700" : "500",
          color: props.selected
            ? resolveRole("onPrimaryContainer", DARK_COLORS.onPrimaryContainer)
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
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-around",
        paddingHorizontal: 6,
        paddingVertical: 8,
        backgroundColor: resolveRole("surfaceContainer", DARK_COLORS.surfaceContainer),
        borderTopWidth: 1,
        borderTopColor: resolveRole("outlineVariant", DARK_COLORS.outlineVariant),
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
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 999,
        backgroundColor: props.selected
          ? resolveRole("primaryContainer", DARK_COLORS.primaryContainer)
          : "transparent",
      }}
    >
      <Text
        style={{
          fontSize: 10,
          fontWeight: props.selected ? "700" : "500",
          color: props.selected
            ? resolveRole("onPrimaryContainer", DARK_COLORS.onPrimaryContainer)
            : resolveRole("onSurfaceVariant", DARK_COLORS.onSurfaceVariant),
        }}
      >
        {props.label}
      </Text>
    </View>
  );
}

export function AppBar(props: {
  variant?: string;
  title?: string;
  navigation?: JSX.Element;
  children?: JSX.Element;
}) {
  return (
    <View
      style={{
        minHeight: 46,
        paddingHorizontal: 10,
        paddingVertical: 6,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        columnGap: 4,
        backgroundColor: resolveRole("surface", DARK_COLORS.surface),
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8, flexShrink: 0 }}>
        {props.navigation}
        {props.title ? (
          <Text
            style={{
              fontSize: 14,
              fontWeight: "700",
              color: resolveRole("onSurface", DARK_COLORS.onSurface),
            }}
          >
            {props.title}
          </Text>
        ) : null}
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", flexShrink: 1 }}>
        {props.children}
      </View>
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
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 999,
        backgroundColor: resolveRole(props.containerColor, DARK_COLORS.primaryContainer),
      }}
    >
      {txt ? (
        <Text
          style={{
            fontSize: 10,
            fontWeight: "700",
            color: resolveRole(props.contentColor, DARK_COLORS.onPrimaryContainer),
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
  const isOutlined = props.variant === "outlined";
  const isTonal = props.variant === "tonal";
  const isXs = props.size === "extraSmall";
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      onPress={props.onPress}
      style={{
        paddingHorizontal: isText ? 6 : isXs ? 8 : 14,
        paddingVertical: isText ? 3 : isXs ? 4 : 7,
        borderRadius: 999,
        borderWidth: isOutlined ? 1 : 0,
        borderColor: resolveRole("outlineVariant", DARK_COLORS.outlineVariant),
        backgroundColor: isText || isOutlined
          ? "transparent"
          : isTonal
            ? resolveRole("secondary", DARK_COLORS.secondary)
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
              : isTonal
                ? resolveRole("onSecondary", DARK_COLORS.onSecondary)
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

export function ButtonGroup(props: {
  testID?: string;
  variant?: string;
  size?: string;
  spacing?: number;
  children?: JSX.Element;
}) {
  return (
    <View
      testID={props.testID}
      style={{ flexDirection: "row", alignItems: "center", columnGap: props.spacing ?? 2 }}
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
        height: 26,
        minWidth: 26,
        paddingHorizontal: 5,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: props.selected ? 14 : 8,
        backgroundColor: props.selected
          ? resolveRole("primaryContainer", DARK_COLORS.primaryContainer)
          : resolveRole("surfaceContainerHigh", DARK_COLORS.surfaceContainerHigh),
        columnGap: 4,
      }}
    >
      {props.leadingIcon}
      {props.label ? (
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
  const isOutlined = props.variant === "outlined";
  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
      style={{
        borderRadius: 16,
        borderWidth: isOutlined ? 1 : 0,
        borderColor: resolveRole("outlineVariant", DARK_COLORS.outlineVariant),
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
      onPress={props.closeable && props.onClose ? props.onClose : props.onPress}
      style={{
        flexDirection: "row",
        alignItems: "center",
        columnGap: 4,
        paddingHorizontal: 8,
        paddingVertical: 3.5,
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
      {props.closeable ? (
        <Text
          style={{
            fontSize: 10,
            fontWeight: "700",
            color: props.selected
              ? resolveRole("onPrimaryContainer", DARK_COLORS.onPrimaryContainer)
              : resolveRole("onSurfaceVariant", DARK_COLORS.onSurfaceVariant),
          }}
        >
          ×
        </Text>
      ) : null}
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

export function Shape(props: {
  shape?: string;
  size?: number | null;
  containerColor?: string | null;
  contentColor?: string | null;
  children?: JSX.Element;
}) {
  const s = props.size ?? 28;
  return (
    <View style={{ width: s, height: s, position: "relative", alignItems: "center", justifyContent: "center" }}>
      <Canvas
        style={{ position: "absolute", top: 0, left: 0, width: s, height: s }}
        draw={(ctx, sz) => {
          ctx.beginPath();
          ctx.arc(sz.width / 2, sz.height / 2, Math.min(sz.width, sz.height) * 0.45, 0, Math.PI * 2);
          ctx.fillStyle = resolveRole(props.containerColor, DARK_COLORS.primary);
          ctx.fill();
        }}
      />
      {props.children}
    </View>
  );
}

export function Icon(props: { source: string; size?: number | null; color?: string | null }) {
  const s = props.size ?? 16;
  const col = () => props.color ?? resolveRole("onSurface", DARK_COLORS.onSurface);
  const g = props.source === "refresh" ? AppGlyphs.refresh : AppGlyphs.sparkle;
  return <VenireGlyph name={g} size={s} color={col} />;
}

export function IconButton(props: {
  accessibilityLabel: string | (() => string);
  onPress?: () => void;
  size?: number | null;
  children?: JSX.Element;
}) {
  const s = typeof props.size === "number" ? props.size : 36;
  return (
    <View
      role="button"
      accessibilityLabel={resolveLabel(props.accessibilityLabel)}
      onPress={props.onPress}
      style={{ width: s, height: s, borderRadius: 10, alignItems: "center", justifyContent: "center" }}
    >
      {props.children}
    </View>
  );
}

export const M3 = {
  radius: (_t: string, _e: number) => 12,
  elevation: (_l: any) => 0,
  motion: (_t: string) => ({ stiffness: 380, damping: 32, mass: 1 }),
  theme: () => ({ cssVars: { light: LIGHT_COLORS, dark: DARK_COLORS } }),
};

export function LoadingIndicator(props: any) {
  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel ?? "Loading"}
      style={[
        {
          width: props.size ?? 24,
          height: props.size ?? 24,
          borderRadius: (props.size ?? 24) / 2,
          borderWidth: 2,
          borderColor: "rgba(180,190,210,0.65)",
        },
        props.style,
      ]}
    />
  );
}

export function Carousel(props: any) {
  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
      style={[{ flexDirection: "row", columnGap: 8 }, props.style]}
    >
      {props.children}
    </View>
  );
}

export function CarouselItem(props: any) {
  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
      style={[{ flexShrink: 0 }, props.style]}
    >
      {props.children}
    </View>
  );
}
