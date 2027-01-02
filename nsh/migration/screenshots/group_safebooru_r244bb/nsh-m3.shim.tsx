import { Text, View, type JSX } from "nsh";

/**
 * Zero-native-dep `nsh-m3@0.3.3` UI shim for isolated `group_safebooru_r240g`
 * parity testing without hitting `.describe.lock` / os error 17.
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
  | "error"
  | "onError"
  | "errorContainer"
  | "onErrorContainer"
  | "inverseSurface"
  | "inverseOnSurface"
  | "scrim";

export type ColorScheme = Record<ColorRole, string>;

// Sampled 1:1 from `flutter_latest/safebooru/{desktop,mobile}/safebooru_dark_latest.png`
const DARK_COLORS: ColorScheme = {
  surface: "#11140E",
  surfaceContainerLowest: "#0D100B",
  surfaceContainerLow: "#1E211A",
  surfaceContainer: "#1E211A",
  surfaceContainerHigh: "#282B24",
  surfaceContainerHighest: "#33372E",
  onSurface: "#E3E5DC",
  onSurfaceVariant: "#C1C7B8",
  outlineVariant: "#41483B",
  primary: "#8FD69E",
  onPrimary: "#182411",
  primaryContainer: "#2E3D2F",
  onPrimaryContainer: "#AED18D",
  secondary: "#B7CCB8",
  onSecondary: "#233426",
  secondaryContainer: "#314E19",
  onSecondaryContainer: "#D7E8C9",
  tertiary: "#66A5A8",
  onTertiary: "#00363F",
  error: "#FFB4AB",
  onError: "#690005",
  errorContainer: "#93000A",
  onErrorContainer: "#FFDAD6",
  inverseSurface: "#E2E4DB",
  inverseOnSurface: "#2E312B",
  scrim: "#000000",
};

const ENERGY_DARK_COLORS: ColorScheme = {
  ...DARK_COLORS,
  surface: "#0D130E",
  surfaceContainerLow: "#151F17",
  surfaceContainer: "#1A261D",
  surfaceContainerHigh: "#233227",
  surfaceContainerHighest: "#2E3F33",
  primary: "#7CE696",
  primaryContainer: "#185A2D",
  onPrimaryContainer: "#A8F7B9",
};

const LIGHT_COLORS: ColorScheme = {
  surface: "#F6FBF4",
  surfaceContainerLowest: "#FFFFFF",
  surfaceContainerLow: "#F0F5EE",
  surfaceContainer: "#EAEFE8",
  surfaceContainerHigh: "#E4E9E2",
  surfaceContainerHighest: "#DFE4DD",
  onSurface: "#181D18",
  onSurfaceVariant: "#424940",
  outlineVariant: "#C2C9BD",
  primary: "#2F6B3E",
  onPrimary: "#FFFFFF",
  primaryContainer: "#B2F1BA",
  onPrimaryContainer: "#002109",
  secondary: "#506351",
  onSecondary: "#FFFFFF",
  secondaryContainer: "#D3E8D2",
  onSecondaryContainer: "#0E1F11",
  tertiary: "#3A656E",
  onTertiary: "#FFFFFF",
  error: "#BA1A1A",
  onError: "#FFFFFF",
  errorContainer: "#FFDAD6",
  onErrorContainer: "#410002",
  inverseSurface: "#2D322C",
  inverseOnSurface: "#EDF2EB",
  scrim: "#000000",
};

let activeScheme: ColorScheme = DARK_COLORS;

function roleColor(role: string | null | undefined, fallback: string): string {
  if (!role) return fallback;
  return (activeScheme as Record<string, string>)[role] ?? role;
}

export function ThemeProvider(props: {
  seed?: string;
  scheme?: "tonalSpot" | "vibrant" | string;
  contrast?: number;
  appearance?: "dark" | "light";
  containerColor?: ColorRole;
  render?: (scheme: ColorScheme) => JSX.Element;
  children?: JSX.Element;
  style?: any;
}) {
  const isLight = props.appearance === "light";
  const isEnergy = !isLight && props.scheme === "vibrant";
  const scheme = isLight ? LIGHT_COLORS : isEnergy ? ENERGY_DARK_COLORS : DARK_COLORS;
  activeScheme = scheme;
  return (
    <View
      style={{
        flex: 1,
        width: "100%",
        height: "100%",
        backgroundColor: scheme[props.containerColor ?? "surface"],
        ...(props.style ?? {}),
      }}
    >
      {props.render ? props.render(scheme) : props.children}
    </View>
  );
}

export function NavigationRail(props: {
  testID?: string;
  accessibilityLabel?: string;
  arrangement?: string;
  containerColor?: ColorRole;
  header?: JSX.Element;
  children?: JSX.Element;
}) {
  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
      style={{
        width: 84,
        height: "100%",
        paddingTop: 14,
        paddingBottom: 14,
        paddingHorizontal: 8,
        alignItems: "center",
        rowGap: 8,
        backgroundColor: roleColor(props.containerColor, activeScheme.surfaceContainerLow),
      }}
    >
      {props.header ? <View style={{ marginBottom: 8 }}>{props.header}</View> : null}
      <View style={{ width: "100%", alignItems: "center", rowGap: 4 }}>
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
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      onPress={props.onPress}
      style={{
        width: 68,
        paddingVertical: 8,
        borderRadius: 14,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: props.selected ? activeScheme.secondaryContainer : "transparent",
      }}
    >
      <Text
        style={{
          fontSize: 11.5,
          fontWeight: props.selected ? "700" : "500",
          color: props.selected ? activeScheme.onSecondaryContainer : activeScheme.onSurfaceVariant,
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
        paddingHorizontal: 6,
        paddingVertical: 8,
        backgroundColor: activeScheme.surfaceContainer,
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
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: props.selected ? activeScheme.secondaryContainer : "transparent",
      }}
    >
      <Text
        style={{
          fontSize: 11,
          fontWeight: props.selected ? "700" : "500",
          color: props.selected ? activeScheme.onSecondaryContainer : activeScheme.onSurfaceVariant,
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
        width: "100%",
        height: props.size === "compact" ? 38 : 44,
        borderRadius: 999,
        paddingHorizontal: 14,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        backgroundColor: activeScheme.surfaceContainerHigh,
      }}
    >
      <Text
        style={{
          fontSize: 12.5,
          color: props.value ? activeScheme.onSurface : activeScheme.onSurfaceVariant,
        }}
      >
        {props.value || props.placeholder || ""}
      </Text>
      {props.clearable && props.value ? (
        <View
          role="button"
          accessibilityLabel="清空搜索框"
          onPress={props.onClear}
          style={{ paddingHorizontal: 6, paddingVertical: 2 }}
        >
          <Text style={{ fontSize: 11, color: activeScheme.onSurfaceVariant }}>×</Text>
        </View>
      ) : null}
    </View>
  );
}

export function Badge(props: {
  testID?: string;
  label?: string | null;
  count?: number | null;
  inline?: boolean;
  containerColor?: ColorRole | string;
  contentColor?: ColorRole | string;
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
        backgroundColor: roleColor(props.containerColor, activeScheme.surfaceContainerHighest),
      }}
    >
      {txt ? (
        <Text
          style={{
            fontSize: 10.5,
            fontWeight: "700",
            color: roleColor(props.contentColor, activeScheme.onSurface),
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
  variant?: "filled" | "tonal" | "outlined" | "text" | string;
  size?: "extraSmall" | "small" | "medium" | string;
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
        paddingHorizontal: isText ? 6 : isXs ? 10 : 14,
        paddingVertical: isText ? 4 : isXs ? 5 : 8,
        borderRadius: 999,
        opacity: props.disabled ? 0.45 : 1,
        borderWidth: isOutlined ? 1 : 0,
        borderColor: activeScheme.outlineVariant,
        backgroundColor: isText || isOutlined
          ? "transparent"
          : isFilled
            ? activeScheme.primary
            : activeScheme.primaryContainer,
      }}
    >
      {props.label ? (
        <Text
          style={{
            fontSize: isXs ? 11 : 12.5,
            fontWeight: "700",
            color: isText
              ? activeScheme.primary
              : isOutlined
                ? activeScheme.onSurface
                : isFilled
                  ? activeScheme.onPrimary
                  : activeScheme.onPrimaryContainer,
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
  selected?: boolean;
  accessibilityLabel?: string;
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
        paddingHorizontal: 10,
        borderRadius: props.selected ? 999 : 8,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: props.selected
          ? activeScheme.primaryContainer
          : activeScheme.surfaceContainerHigh,
      }}
    >
      <Text
        style={{
          fontSize: 11.5,
          fontWeight: "600",
          color: props.selected ? activeScheme.onPrimaryContainer : activeScheme.onSurface,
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
  containerColor?: ColorRole | string;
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
        borderRadius: props.shape === "large" ? 20 : 16,
        borderWidth: isOutlined ? 1 : 0,
        borderColor: activeScheme.outlineVariant,
        backgroundColor: roleColor(props.containerColor, activeScheme.surfaceContainer),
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
  selected?: boolean;
  accessibilityLabel?: string;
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
        paddingVertical: 4,
        borderRadius: 999,
        borderWidth: props.selected ? 0 : 1,
        borderColor: activeScheme.outlineVariant,
        backgroundColor: props.selected
          ? activeScheme.secondaryContainer
          : activeScheme.surfaceContainerLow,
      }}
    >
      <Text
        style={{
          fontSize: 11.5,
          fontWeight: "600",
          color: props.selected ? activeScheme.onSecondaryContainer : activeScheme.onSurfaceVariant,
        }}
      >
        {props.label}
      </Text>
    </View>
  );
}

export function Divider(props: {
  orientation?: string;
  inset?: string;
  color?: ColorRole | string;
}) {
  return (
    <View
      style={{
        width: "100%",
        height: 1,
        backgroundColor: roleColor(props.color, activeScheme.outlineVariant),
      }}
    />
  );
}

export function LoadingIndicator(props: {
  size?: number | string;
  color?: ColorRole | string;
  contained?: boolean;
  accessibilityLabel?: string;
}) {
  const s = typeof props.size === "number" ? props.size : 24;
  return (
    <View
      accessibilityLabel={props.accessibilityLabel ?? "加载中"}
      style={{
        width: s,
        height: s,
        borderRadius: 999,
        backgroundColor: props.contained ? activeScheme.primaryContainer : "transparent",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text style={{ fontSize: 10, color: roleColor(props.color, activeScheme.primary) }}>
        ···
      </Text>
    </View>
  );
}

export function Shape(props: {
  kind?: string;
  name?: string;
  size?: number;
  width?: number;
  height?: number;
  color?: ColorRole | string;
  fill?: ColorRole | string;
  style?: any;
  children?: JSX.Element;
}) {
  const w = props.width ?? props.size ?? 24;
  const h = props.height ?? props.size ?? 24;
  return (
    <View
      style={{
        width: w,
        height: h,
        borderRadius: Math.min(w, h) / 2,
        backgroundColor: roleColor(props.color ?? props.fill, activeScheme.primaryContainer),
        alignItems: "center",
        justifyContent: "center",
        ...(props.style ?? {}),
      }}
    >
      {props.children}
    </View>
  );
}

export function Carousel(props: {
  testID?: string;
  style?: any;
  children?: JSX.Element;
}) {
  return (
    <View
      testID={props.testID}
      style={{
        flexDirection: "row",
        columnGap: 8,
        ...(props.style ?? {}),
      }}
    >
      {props.children}
    </View>
  );
}

export function CarouselItem(props: {
  testID?: string;
  style?: any;
  children?: JSX.Element;
}) {
  return (
    <View testID={props.testID} style={props.style}>
      {props.children}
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
