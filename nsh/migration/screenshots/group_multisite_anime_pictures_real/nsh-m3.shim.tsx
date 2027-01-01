import { signal, Text, View, type JSX } from "nsh";

/**
 * Zero-native-dep `nsh-m3@0.3.3` UI shim for `group_multisite_anime_pictures_real`
 * (modeled after `group_recommend_shell_real/nsh-m3.shim.tsx`) so offline
 * `nsh test --target macos --offline` executes cleanly without `.describe.lock`
 * or missing offline tarball resolution.
 */

const DARK_COLORS: Record<string, string> = {
  surface: "#111318",
  surfaceContainerLowest: "#0C0E13",
  surfaceContainerLow: "#191C22",
  surfaceContainer: "#1D2026",
  surfaceContainerHigh: "#282A30",
  surfaceContainerHighest: "#33353B",
  onSurface: "#E2E2E9",
  onSurfaceVariant: "#C4C6D0",
  outlineVariant: "#44474F",
  primary: "#ADC6FF",
  onPrimary: "#0F2F60",
  primaryContainer: "#2B4678",
  onPrimaryContainer: "#D8E2FF",
  secondary: "#BFC6DC",
  onSecondary: "#293041",
  secondaryContainer: "#3F4759",
  onSecondaryContainer: "#DBE2F9",
  tertiary: "#DEBCDF",
  onTertiary: "#402843",
  error: "#FFB4AB",
  onError: "#690005",
  errorContainer: "#93000A",
  onErrorContainer: "#FFDAD6",
  inverseSurface: "#E2E2E9",
  inverseOnSurface: "#2E3036",
  scrim: "#000000",
};

const LIGHT_COLORS: Record<string, string> = {
  surface: "#F9F9FF",
  surfaceContainerLowest: "#FFFFFF",
  surfaceContainerLow: "#F3F3FA",
  surfaceContainer: "#EDEDF4",
  surfaceContainerHigh: "#E7E8EE",
  surfaceContainerHighest: "#E2E2E9",
  onSurface: "#191C20",
  onSurfaceVariant: "#44474F",
  outlineVariant: "#C4C6D0",
  primary: "#445E91",
  onPrimary: "#FFFFFF",
  primaryContainer: "#D8E2FF",
  onPrimaryContainer: "#001A41",
  secondary: "#575E71",
  onSecondary: "#FFFFFF",
  secondaryContainer: "#DBE2F9",
  onSecondaryContainer: "#141B2C",
  tertiary: "#715573",
  onTertiary: "#FFFFFF",
  error: "#BA1A1A",
  onError: "#FFFFFF",
  errorContainer: "#FFDAD6",
  onErrorContainer: "#410002",
  inverseSurface: "#2E3036",
  inverseOnSurface: "#F0F0F7",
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

export function Badge(props: {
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
      accessibilityLabel={props.accessibilityLabel}
      style={{
        paddingHorizontal: 7,
        paddingVertical: 2.5,
        borderRadius: 999,
        backgroundColor: resolveRole(
          props.containerColor,
          DARK_COLORS.surfaceContainerHighest,
        ),
        alignItems: "center",
        justifyContent: "center",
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
  size?: "small" | "medium" | "large" | string;
  disabled?: boolean;
  accessibilityLabel?: string;
  onPress?: () => void;
  children?: JSX.Element;
}) {
  const isText = props.variant === "text";
  const isOutlined = props.variant === "outlined";
  const isTonal = props.variant === "tonal";
  const isDisabled = Boolean(props.disabled);

  const bg = isText || isOutlined
    ? "transparent"
    : isTonal
      ? resolveRole("secondaryContainer", DARK_COLORS.secondaryContainer)
      : resolveRole("primary", DARK_COLORS.primary);

  const fg = isText
    ? resolveRole("primary", DARK_COLORS.primary)
    : isOutlined
      ? resolveRole("onSurfaceVariant", DARK_COLORS.onSurfaceVariant)
      : isTonal
        ? resolveRole("onSecondaryContainer", DARK_COLORS.onSecondaryContainer)
        : resolveRole("onPrimary", DARK_COLORS.onPrimary);

  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      onPress={isDisabled ? undefined : props.onPress}
      style={{
        paddingHorizontal: isText ? 8 : props.size === "small" ? 12 : 16,
        paddingVertical: isText ? 4 : props.size === "small" ? 6 : 8,
        borderRadius: 999,
        borderWidth: isOutlined ? 1 : 0,
        borderColor: resolveRole("outlineVariant", DARK_COLORS.outlineVariant),
        backgroundColor: bg,
        opacity: isDisabled ? 0.52 : 1,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {props.label ? (
        <Text
          style={{
            fontSize: 12,
            fontWeight: "600",
            color: fg,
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
  size?: number | "small" | "medium" | "large" | null;
  selected?: boolean;
  onPress?: () => void;
  children?: JSX.Element;
}) {
  const h = typeof props.size === "number" ? props.size : props.size === "small" ? 32 : 36;
  const tonal = props.variant === "tonal" || props.selected;
  const outlined = props.variant === "outlined" && !tonal;
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={resolveLabel(props.accessibilityLabel)}
      onPress={props.onPress}
      style={{
        minWidth: h,
        height: h,
        paddingHorizontal: 10,
        borderRadius: tonal ? h / 2 : 10,
        borderWidth: outlined ? 1 : 0,
        borderColor: resolveRole("outlineVariant", DARK_COLORS.outlineVariant),
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: tonal
          ? resolveRole("secondaryContainer", DARK_COLORS.secondaryContainer)
          : outlined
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
  accessibilityLabel?: string;
  children?: JSX.Element;
}) {
  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
      style={{ flexDirection: "row", alignItems: "center", gap: props.spacing ?? 4 }}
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
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        height: 34,
        minWidth: 52,
        paddingHorizontal: props.label ? 14 : 10,
        borderRadius: props.selected ? 17 : 10,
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
  accessibilityLabel?: string;
  variant?: string;
  shape?: string;
  containerColor?: string;
  style?: any;
  children?: JSX.Element;
}) {
  const isOutlined = props.variant === "outlined";
  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
      style={{
        borderRadius: props.shape === "large" ? 18 : 14,
        borderWidth: isOutlined ? 1 : 0,
        borderColor: resolveRole("outlineVariant", DARK_COLORS.outlineVariant),
        backgroundColor: resolveRole(
          props.containerColor,
          DARK_COLORS.surfaceContainer,
        ),
        ...(props.style ?? {}),
      }}
    >
      {props.children}
    </View>
  );
}

export function Chip(props: {
  testID?: string;
  variant?: string;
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
        paddingVertical: 5,
        borderRadius: 999,
        borderWidth: props.selected ? 0 : 1,
        borderColor: resolveRole("outlineVariant", DARK_COLORS.outlineVariant),
        backgroundColor: props.selected
          ? resolveRole("secondaryContainer", DARK_COLORS.secondaryContainer)
          : "transparent",
      }}
    >
      <Text
        style={{
          fontSize: 11.5,
          fontWeight: "600",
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
        paddingHorizontal: 8,
        alignItems: "center",
        gap: 10,
        backgroundColor: resolveRole(
          "surfaceContainerLow",
          DARK_COLORS.surfaceContainerLow,
        ),
      }}
    >
      {props.header}
      <View style={{ alignItems: "center", gap: 6, marginTop: 6 }}>
        {props.children}
      </View>
    </View>
  );
}

export function NavigationRailItem(props: {
  testID?: string;
  accessibilityLabel?: string;
  label: string;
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
        width: 56,
        paddingVertical: 8,
        paddingHorizontal: 4,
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
        paddingVertical: 8,
        paddingHorizontal: 10,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-around",
        backgroundColor: resolveRole(
          "surfaceContainer",
          DARK_COLORS.surfaceContainer,
        ),
      }}
    >
      {props.children}
    </View>
  );
}

export function NavigationBarItem(props: {
  testID?: string;
  accessibilityLabel?: string;
  label: string;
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
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 999,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: props.selected
          ? resolveRole("secondaryContainer", DARK_COLORS.secondaryContainer)
          : "transparent",
      }}
    >
      <Text
        style={{
          fontSize: 11.5,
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

export const M3 = {
  radius: (_t: string, _e: number) => 12,
  elevation: (_l: any) => 0,
  motion: (_t: string) => ({ stiffness: 380, damping: 32, mass: 1 }),
  theme: () => ({
    cssVars: { light: LIGHT_COLORS, dark: DARK_COLORS },
  }),
};

export function LoadingIndicator(props: {
  size?: number;
  color?: string;
  accessibilityLabel?: string;
  style?: any;
}) {
  const s = props.size ?? 24;
  return (
    <View
      accessibilityLabel={props.accessibilityLabel ?? "加载中"}
      style={{
        width: s,
        height: s,
        borderRadius: s / 2,
        borderWidth: 2,
        borderColor: resolveRole(props.color, DARK_COLORS.primary),
        ...(props.style ?? {}),
      }}
    />
  );
}

export function Shape(props: {
  kind?: string;
  size?: number;
  color?: string;
  style?: any;
  children?: JSX.Element;
}) {
  return (
    <View
      style={{
        width: props.size,
        height: props.size,
        borderRadius: 12,
        backgroundColor: resolveRole(
          props.color,
          DARK_COLORS.surfaceContainerHigh,
        ),
        ...(props.style ?? {}),
      }}
    >
      {props.children}
    </View>
  );
}

export function Carousel(props: {
  testID?: string;
  accessibilityLabel?: string;
  style?: any;
  children?: JSX.Element;
}) {
  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
      style={{ flexDirection: "row", gap: 8, ...(props.style ?? {}) }}
    >
      {props.children}
    </View>
  );
}

export function CarouselItem(props: {
  testID?: string;
  accessibilityLabel?: string;
  style?: any;
  children?: JSX.Element;
}) {
  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
      style={{ ...(props.style ?? {}) }}
    >
      {props.children}
    </View>
  );
}
