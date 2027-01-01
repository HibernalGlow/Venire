import { Canvas, signal, Text, View, type JSX } from "nsh";
import {
  AppGlyphs,
  VenireGlyph,
} from "../../../packages/venire-ui/src/components/icons/VenireGlyph";

/**
 * Zero-native-dep `nsh-m3@0.3.3` UI shim for `group_konachan_r240c` so
 * `nsh test --target macos --offline` runs cleanly without hitting `.describe.lock`
 * or `error File exists (os error 17)`.
 */

export type ColorScheme = Record<string, string>;

const DARK_COLORS: ColorScheme = {
  surface: "#11140E",
  surfaceContainerLowest: "#0C0F0A",
  surfaceContainerLow: "#1A1D16",
  surfaceContainer: "#1E221A",
  surfaceContainerHigh: "#282C24",
  surfaceContainerHighest: "#33372E",
  onSurface: "#E2E4DB",
  onSurfaceVariant: "#C3C8BB",
  outlineVariant: "#43493E",
  outline: "#8D9386",
  primary: "#D8B4E2",
  onPrimary: "#3B1745",
  primaryContainer: "#532E5D",
  onPrimaryContainer: "#F5D9FF",
  secondary: "#CEC2D2",
  onSecondary: "#352C39",
  secondaryContainer: "#4C4250",
  onSecondaryContainer: "#EBDEEE",
  tertiary: "#F2B8B5",
  onTertiary: "#4B2524",
  tertiaryContainer: "#633B48",
  onTertiaryContainer: "#FFD8E4",
  error: "#FFB4AB",
  onError: "#690005",
  errorContainer: "#93000A",
  onErrorContainer: "#FFDAD6",
  inverseSurface: "#E2E4DB",
  inverseOnSurface: "#2E312B",
  scrim: "#000000",
};

const LIGHT_COLORS: ColorScheme = {
  surface: "#FCF8FC",
  surfaceContainerLowest: "#FFFFFF",
  surfaceContainerLow: "#F6F2F6",
  surfaceContainer: "#F0ECF0",
  surfaceContainerHigh: "#EBE6EB",
  surfaceContainerHighest: "#E5E0E5",
  onSurface: "#1D1B1E",
  onSurfaceVariant: "#49454E",
  outlineVariant: "#CAC4CE",
  outline: "#7A757E",
  primary: "#8B4F9E",
  onPrimary: "#FFFFFF",
  primaryContainer: "#F5D9FF",
  onPrimaryContainer: "#320E3C",
  secondary: "#645A68",
  onSecondary: "#FFFFFF",
  secondaryContainer: "#EBDEEE",
  onSecondaryContainer: "#201823",
  tertiary: "#7D5250",
  onTertiary: "#FFFFFF",
  tertiaryContainer: "#FFD8E4",
  onTertiaryContainer: "#31111D",
  error: "#BA1A1A",
  onError: "#FFFFFF",
  errorContainer: "#FFDAD6",
  onErrorContainer: "#410002",
  inverseSurface: "#322F33",
  inverseOnSurface: "#F3EFF4",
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
  render?: (scheme: ColorScheme) => JSX.Element;
  children?: JSX.Element;
  style?: any;
}) {
  if (props.appearance === "light") currentIsDark.set(false);
  else if (props.appearance === "dark") currentIsDark.set(true);
  const scheme = currentIsDark() ? DARK_COLORS : LIGHT_COLORS;
  return (
    <View style={props.style ?? { flex: 1 }}>
      {props.render ? props.render(scheme) : props.children}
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
  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
      style={{
        paddingHorizontal: 7,
        paddingVertical: 2.5,
        borderRadius: 999,
        backgroundColor: resolveRole(props.containerColor, DARK_COLORS.surfaceContainerHighest),
        alignSelf: "flex-start",
      }}
    >
      {(props.label ?? (props.count != null ? String(props.count) : "")) ? (
        <Text
          style={{
            fontSize: 10,
            fontWeight: "700",
            color: resolveRole(props.contentColor, DARK_COLORS.onSurface),
          }}
        >
          {props.label ?? (props.count != null ? String(props.count) : "")}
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
  const bg = isText || isOutlined
    ? "transparent"
    : isFilled
      ? resolveRole("primary", DARK_COLORS.primary)
      : resolveRole("primaryContainer", DARK_COLORS.primaryContainer);
  const fg = isText || isOutlined
    ? resolveRole("primary", DARK_COLORS.primary)
    : isFilled
      ? resolveRole("onPrimary", DARK_COLORS.onPrimary)
      : resolveRole("onPrimaryContainer", DARK_COLORS.onPrimaryContainer);

  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      onPress={() => {
        if (!props.disabled) props.onPress?.();
      }}
      style={{
        paddingHorizontal: isText ? 6 : isXs ? 7 : 12,
        paddingVertical: isText ? 3 : isXs ? 3 : 6,
        borderRadius: 999,
        backgroundColor: bg,
        borderWidth: isOutlined ? 1 : 0,
        borderColor: isOutlined ? resolveRole("outlineVariant", DARK_COLORS.outlineVariant) : "transparent",
        opacity: props.disabled ? 0.45 : 1,
      }}
    >
      {props.label ? (
        <Text
          style={{
            fontSize: isXs ? 10 : 12,
            fontWeight: "700",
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

export function ButtonGroup(props: {
  testID?: string;
  variant?: string;
  spacing?: number;
  children?: JSX.Element;
}) {
  return (
    <View
      testID={props.testID}
      class="flex-row items-center"
      style={{ gap: props.spacing ?? 4, flexWrap: "wrap" }}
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
        height: 32,
        minWidth: 36,
        paddingHorizontal: props.label ? 10 : 8,
        borderRadius: props.selected ? 16 : 8,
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
  variant?: string;
  shape?: string;
  containerColor?: string;
  accessibilityLabel?: string;
  onPress?: () => void;
  style?: any;
  children?: JSX.Element;
}) {
  const radius = props.shape === "large" ? 16 : props.shape === "small" ? 8 : 12;
  const isOutlined = props.variant === "outlined";
  return (
    <View
      testID={props.testID}
      role={props.onPress ? "button" : undefined}
      accessibilityLabel={props.accessibilityLabel}
      onPress={props.onPress}
      style={{
        borderRadius: radius,
        backgroundColor: resolveRole(props.containerColor, DARK_COLORS.surfaceContainer),
        borderWidth: isOutlined ? 1 : 0,
        borderColor: isOutlined ? resolveRole("outlineVariant", DARK_COLORS.outlineVariant) : "transparent",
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
  onClose?: () => void;
  onPress?: () => void;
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
        columnGap: 4,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 999,
        backgroundColor: props.selected
          ? resolveRole("primaryContainer", DARK_COLORS.primaryContainer)
          : resolveRole("surfaceContainerHigh", DARK_COLORS.surfaceContainerHigh),
        borderWidth: 1,
        borderColor: props.selected
          ? resolveRole("primary", DARK_COLORS.primary)
          : resolveRole("outlineVariant", DARK_COLORS.outlineVariant),
      }}
    >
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
      {props.closeable ? (
        <Text
          style={{
            fontSize: 11,
            fontWeight: "700",
            color: resolveRole("onSurfaceVariant", DARK_COLORS.onSurfaceVariant),
          }}
        >
          ×
        </Text>
      ) : null}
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
  const height = props.size === "compact" ? 36 : 44;
  return (
    <View
      testID={props.testID}
      style={{
        flexDirection: "row",
        alignItems: "center",
        height,
        paddingHorizontal: 12,
        borderRadius: 999,
        backgroundColor: resolveRole("surfaceContainerHigh", DARK_COLORS.surfaceContainerHigh),
        columnGap: 8,
      }}
    >
      <VenireGlyph
        name={AppGlyphs.search}
        size={14}
        color={() => resolveRole("onSurfaceVariant", DARK_COLORS.onSurfaceVariant)}
      />
      <Text
        accessibilityLabel={props.accessibilityLabel ?? "搜索"}
        style={{
          flex: 1,
          fontSize: 12,
          color: props.value
            ? resolveRole("onSurface", DARK_COLORS.onSurface)
            : resolveRole("onSurfaceVariant", DARK_COLORS.onSurfaceVariant),
        }}
      >
        {props.value || props.placeholder || ""}
      </Text>
      {props.clearable && props.value ? (
        <View role="button" accessibilityLabel="清空搜索" onPress={props.onClear}>
          <Text
            style={{
              fontSize: 12,
              fontWeight: "700",
              color: resolveRole("onSurfaceVariant", DARK_COLORS.onSurfaceVariant),
            }}
          >
            ×
          </Text>
        </View>
      ) : null}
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

export function NavigationRail(props: {
  testID?: string;
  header?: JSX.Element;
  style?: any;
  children?: JSX.Element;
}) {
  return (
    <View
      testID={props.testID}
      style={{
        width: 72,
        paddingVertical: 12,
        alignItems: "center",
        rowGap: 10,
        backgroundColor: resolveRole("surfaceContainerLow", DARK_COLORS.surfaceContainerLow),
        borderRightWidth: 1,
        borderRightColor: resolveRole("outlineVariant", DARK_COLORS.outlineVariant),
        ...(props.style ?? {}),
      }}
    >
      {props.header}
      <View style={{ alignItems: "center", rowGap: 8 }}>{props.children}</View>
    </View>
  );
}

export function NavigationRailItem(props: {
  testID?: string;
  label: string;
  selected?: boolean;
  icon?: JSX.Element;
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
        width: 56,
        paddingVertical: 6,
        borderRadius: 12,
        alignItems: "center",
        rowGap: 2,
        backgroundColor: props.selected
          ? resolveRole("primaryContainer", DARK_COLORS.primaryContainer)
          : "transparent",
      }}
    >
      {props.icon}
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
  testID?: string;
  style?: any;
  children?: JSX.Element;
}) {
  return (
    <View
      testID={props.testID}
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-around",
        width: "100%",
        paddingVertical: 6,
        paddingHorizontal: 4,
        backgroundColor: resolveRole("surfaceContainer", DARK_COLORS.surfaceContainer),
        borderTopWidth: 1,
        borderTopColor: resolveRole("outlineVariant", DARK_COLORS.outlineVariant),
        ...(props.style ?? {}),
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
  icon?: JSX.Element;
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
        flex: 1,
        paddingVertical: 4,
        borderRadius: 10,
        alignItems: "center",
        rowGap: 2,
        backgroundColor: props.selected
          ? resolveRole("primaryContainer", DARK_COLORS.primaryContainer)
          : "transparent",
      }}
    >
      {props.icon}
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

export function LoadingIndicator(props: {
  size?: number;
  color?: string;
  accessibilityLabel?: string;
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
      }}
    />
  );
}

export function Shape(props: {
  shape?: string;
  size?: number;
  containerColor?: string;
  contentColor?: string;
  children?: JSX.Element;
}) {
  const s = props.size ?? 32;
  return (
    <View
      style={{
        width: s,
        height: s,
        borderRadius: Math.round(s * 0.34),
        backgroundColor: resolveRole(props.containerColor, DARK_COLORS.primary),
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {props.children}
    </View>
  );
}

export function Carousel(props: {
  variant?: string;
  gap?: number;
  itemHeight?: number;
  activeIndex?: number | null;
  onChange?: (e: { index: number }) => void;
  children?: JSX.Element;
}) {
  return (
    <View
      style={{
        flexDirection: "row",
        height: props.itemHeight ?? "100%",
        columnGap: props.gap ?? 8,
        overflow: "hidden",
      }}
    >
      {props.children}
    </View>
  );
}

export function CarouselItem(props: {
  accessibilityLabel?: string;
  onLayout?: (e: {
    bounds: {
      origin: { x: number; y: number };
      size: { width: number; height: number };
    };
  }) => void;
  children?: JSX.Element;
}) {
  return (
    <View
      accessibilityLabel={props.accessibilityLabel}
      onLayout={props.onLayout}
      style={{ flex: 1, height: "100%" }}
    >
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
