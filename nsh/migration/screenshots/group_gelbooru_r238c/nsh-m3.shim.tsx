import { signal, Text, View, type JSX } from "nsh";

/**
 * Zero-native-dep `nsh-m3@0.3.3` UI shim for `group_gelbooru_r236` so
 * `nsh test --target macos --offline` runs fast without hitting `.describe.lock`.
 * Implements tonalSpot dark & light palettes seeded from Gelbooru `#0E7490`
 * (Dart source: `0xFF0E7490`).
 */

export type ColorRole =
  | "surface"
  | "surfaceContainerLowest"
  | "surfaceContainerLow"
  | "surfaceContainer"
  | "surfaceContainerHigh"
  | "surfaceContainerHighest"
  | "onSurface"
  | "onSurfaceVariant"
  | "outline"
  | "outlineVariant"
  | "primary"
  | "onPrimary"
  | "primaryContainer"
  | "onPrimaryContainer"
  | "secondary"
  | "onSecondary"
  | "secondaryContainer"
  | "onSecondaryContainer"
  | "tertiary"
  | "onTertiary"
  | "tertiaryContainer"
  | "onTertiaryContainer"
  | "error"
  | "onError"
  | "errorContainer"
  | "onErrorContainer"
  | "inverseSurface"
  | "inverseOnSurface"
  | "scrim";

export type ColorScheme = Record<ColorRole, string>;

export const DARK_SCHEME: ColorScheme = {
  surface: "#0E1416",
  surfaceContainerLowest: "#090F11",
  surfaceContainerLow: "#161C1E",
  surfaceContainer: "#1A2022",
  surfaceContainerHigh: "#252B2D",
  surfaceContainerHighest: "#303638",
  onSurface: "#DEE3E5",
  onSurfaceVariant: "#BFC8CB",
  outline: "#899295",
  outlineVariant: "#40484B",
  primary: "#84D2E8",
  onPrimary: "#003641",
  primaryContainer: "#004E5D",
  onPrimaryContainer: "#A8EEFF",
  secondary: "#B2CBD3",
  onSecondary: "#1D343A",
  secondaryContainer: "#334A51",
  onSecondaryContainer: "#CEE7EF",
  tertiary: "#BEC4EB",
  onTertiary: "#282F4D",
  tertiaryContainer: "#3E4565",
  onTertiaryContainer: "#DDE1FF",
  error: "#FFB4AB",
  onError: "#690005",
  errorContainer: "#93000A",
  onErrorContainer: "#FFDAD6",
  inverseSurface: "#DEE3E5",
  inverseOnSurface: "#2B3133",
  scrim: "#000000",
};

export const LIGHT_SCHEME: ColorScheme = {
  surface: "#F5FAFC",
  surfaceContainerLowest: "#FFFFFF",
  surfaceContainerLow: "#EFF5F7",
  surfaceContainer: "#E9EFF1",
  surfaceContainerHigh: "#E4E9EB",
  surfaceContainerHighest: "#DEE3E5",
  onSurface: "#171D1E",
  onSurfaceVariant: "#40484B",
  outline: "#70787B",
  outlineVariant: "#BFC8CB",
  primary: "#00687C",
  onPrimary: "#FFFFFF",
  primaryContainer: "#A8EEFF",
  onPrimaryContainer: "#001F26",
  secondary: "#4B6269",
  onSecondary: "#FFFFFF",
  secondaryContainer: "#CEE7EF",
  onSecondaryContainer: "#061F25",
  tertiary: "#565D7E",
  onTertiary: "#FFFFFF",
  tertiaryContainer: "#DDE1FF",
  onTertiaryContainer: "#121937",
  error: "#BA1A1A",
  onError: "#FFFFFF",
  errorContainer: "#FFDAD6",
  onErrorContainer: "#410002",
  inverseSurface: "#2B3133",
  inverseOnSurface: "#ECF2F4",
  scrim: "#000000",
};

const currentDark = signal(true);

/**
 * Event-handler-only appearance setter so shim components react to dark/light
 * toggles without mutating signals inside `ThemeProvider` render.
 */
export function setShimAppearance(appearance: "dark" | "light"): void {
  currentDark.set(appearance !== "light");
}

function activeScheme(): ColorScheme {
  return currentDark() ? DARK_SCHEME : LIGHT_SCHEME;
}

function resolveRole(role: string | null | undefined, fallback: string): string {
  const s = activeScheme() as Record<string, string>;
  if (!role) return fallback;
  return s[role] ?? role;
}

export function ThemeProvider(props: {
  seed?: string;
  scheme?: string;
  contrast?: number;
  containerColor?: string;
  appearance?: "dark" | "light";
  render?: (scheme: ColorScheme) => JSX.Element;
  children?: JSX.Element;
}) {
  // Keep render pure: do not mutate signals inside ThemeProvider.

  const s = activeScheme();
  if (props.render) {
    return (
      <View style={{ flex: 1, width: "100%", height: "100%", backgroundColor: resolveRole(props.containerColor, s.surface) }}>
        {props.render(s)}
      </View>
    );
  }
  return (
    <View style={{ flex: 1, width: "100%", height: "100%", backgroundColor: resolveRole(props.containerColor, s.surface) }}>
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
  const s = activeScheme();
  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
      style={{
        paddingHorizontal: 7,
        paddingVertical: 2.5,
        borderRadius: 999,
        backgroundColor: resolveRole(props.containerColor, s.surfaceContainerHighest),
        alignSelf: "center",
      }}
    >
      <Text
        style={{
          fontSize: 10,
          fontWeight: "700",
          color: resolveRole(props.contentColor, s.onSurface),
        }}
      >
        {props.label ?? (props.count != null ? String(props.count) : "")}
      </Text>
      {props.children}
    </View>
  );
}

export function Button(props: {
  testID?: string;
  label?: string;
  variant?: "filled" | "tonal" | "outlined" | "text" | string;
  size?: "extraSmall" | "small" | "medium" | string;
  disabled?: boolean;
  accessibilityLabel?: string;
  onPress?: () => void;
  children?: JSX.Element;
}) {
  const s = activeScheme();
  const isText = props.variant === "text";
  const isFilled = props.variant === "filled";
  const isOutlined = props.variant === "outlined";
  const isXs = props.size === "extraSmall";
  const bg = isText || isOutlined
    ? "transparent"
    : isFilled
      ? s.primary
      : s.primaryContainer;
  const fg = isText || isOutlined
    ? s.primary
    : isFilled
      ? s.onPrimary
      : s.onPrimaryContainer;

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
        borderColor: isOutlined ? s.outline : "transparent",
        backgroundColor: bg,
        opacity: props.disabled ? 0.45 : 1,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text
        style={{
          fontSize: isXs ? 11 : 12,
          fontWeight: "700",
          color: fg,
        }}
      >
        {props.label ?? ""}
      </Text>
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
        columnGap: props.spacing ?? 2,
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
  const s = activeScheme();
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      onPress={props.onPress}
      style={{
        height: 32,
        minWidth: 42,
        paddingHorizontal: 10,
        borderRadius: props.selected ? 16 : 8,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        columnGap: 4,
        backgroundColor: props.selected
          ? s.primaryContainer
          : s.surfaceContainerHigh,
      }}
    >
      {props.leadingIcon}
      <Text
        style={{
          fontSize: 11.5,
          fontWeight: "600",
          color: props.selected ? s.onPrimaryContainer : s.onSurface,
        }}
      >
        {props.label}
      </Text>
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
  const s = activeScheme();
  const isOutlined = props.variant === "outlined";
  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
      style={{
        borderRadius: props.shape === "large" ? 20 : 14,
        backgroundColor: resolveRole(props.containerColor, s.surfaceContainer),
        borderWidth: isOutlined ? 1 : 0,
        borderColor: isOutlined ? s.outlineVariant : "transparent",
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
  const s = activeScheme();
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      onPress={props.onPress}
      style={{
        paddingHorizontal: 9,
        paddingVertical: 4,
        borderRadius: 999,
        borderWidth: props.selected ? 0 : 1,
        borderColor: props.selected ? "transparent" : s.outlineVariant,
        backgroundColor: props.selected
          ? s.primaryContainer
          : s.surfaceContainerLow,
      }}
    >
      <Text
        style={{
          fontSize: 11,
          fontWeight: "600",
          color: props.selected ? s.onPrimaryContainer : s.onSurfaceVariant,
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
  const s = activeScheme();
  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
      style={{
        height: props.size === "compact" ? 36 : 42,
        borderRadius: 999,
        backgroundColor: s.surfaceContainerHigh,
        paddingHorizontal: 14,
        flexDirection: "row",
        alignItems: "center",
        columnGap: 8,
      }}
    >
      <Text style={{ fontSize: 12, color: s.onSurfaceVariant }}>⌕</Text>
      <Text
        style={{
          flex: 1,
          fontSize: 12.5,
          color: props.value ? s.onSurface : s.onSurfaceVariant,
        }}
      >
        {props.value || props.placeholder || ""}
      </Text>
      {props.clearable && props.value ? (
        <View
          role="button"
          accessibilityLabel="清空搜索"
          onPress={props.onClear}
          style={{ paddingHorizontal: 4 }}
        >
          <Text style={{ fontSize: 12, color: s.onSurfaceVariant }}>✕</Text>
        </View>
      ) : null}
    </View>
  );
}

export function Divider(props: {
  orientation?: string;
  inset?: string;
  color?: string;
}) {
  const s = activeScheme();
  return (
    <View
      style={{
        height: 1,
        width: "100%",
        backgroundColor: resolveRole(props.color, s.outlineVariant),
      }}
    />
  );
}

export function NavigationRail(props: {
  testID?: string;
  accessibilityLabel?: string;
  arrangement?: string;
  containerColor?: string;
  header?: JSX.Element;
  children?: JSX.Element;
}) {
  const s = activeScheme();
  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
      style={{
        width: 84,
        height: "100%",
        backgroundColor: resolveRole(props.containerColor, s.surfaceContainerLow),
        paddingVertical: 14,
        alignItems: "center",
        rowGap: 14,
        borderRightWidth: 1,
        borderColor: s.outlineVariant,
      }}
    >
      {props.header}
      <View style={{ width: "100%", alignItems: "center", rowGap: 8 }}>
        {props.children}
      </View>
    </View>
  );
}

export function NavigationRailItem(props: {
  testID?: string;
  label: string;
  selected?: boolean;
  accessibilityLabel?: string;
  onPress?: () => void;
}) {
  const s = activeScheme();
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      onPress={props.onPress}
      style={{
        width: 68,
        paddingVertical: 6,
        alignItems: "center",
        rowGap: 3,
      }}
    >
      <View
        style={{
          width: 48,
          height: 26,
          borderRadius: 13,
          backgroundColor: props.selected ? s.primaryContainer : "transparent",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <View
          style={{
            width: 8,
            height: 8,
            borderRadius: 4,
            backgroundColor: props.selected ? s.onPrimaryContainer : s.onSurfaceVariant,
          }}
        />
      </View>
      <Text
        style={{
          fontSize: 10.5,
          fontWeight: props.selected ? "700" : "500",
          color: props.selected ? s.onSurface : s.onSurfaceVariant,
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
  const s = activeScheme();
  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
      style={{
        width: "100%",
        height: 58,
        backgroundColor: s.surfaceContainer,
        borderTopWidth: 1,
        borderColor: s.outlineVariant,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-around",
      }}
    >
      {props.children}
    </View>
  );
}

export function NavigationBarItem(props: {
  testID?: string;
  label: string;
  selected?: boolean;
  accessibilityLabel?: string;
  onPress?: () => void;
}) {
  const s = activeScheme();
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      onPress={props.onPress}
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        rowGap: 2,
      }}
    >
      <View
        style={{
          width: 40,
          height: 22,
          borderRadius: 11,
          backgroundColor: props.selected ? s.primaryContainer : "transparent",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <View
          style={{
            width: 7,
            height: 7,
            borderRadius: 3.5,
            backgroundColor: props.selected ? s.onPrimaryContainer : s.onSurfaceVariant,
          }}
        />
      </View>
      <Text
        style={{
          fontSize: 10,
          fontWeight: props.selected ? "700" : "500",
          color: props.selected ? s.onSurface : s.onSurfaceVariant,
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
    cssVars: { light: LIGHT_SCHEME, dark: DARK_SCHEME },
  }),
};
