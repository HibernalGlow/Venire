import { signal, Text, View, type JSX } from "nsh";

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
  error: "#FFB4AB",
  onError: "#690005",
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
  error: "#BA1A1A",
  onError: "#FFFFFF",
};

const currentIsDark = signal(true);

function role(name: string | undefined, fallback: string): string {
  const map = currentIsDark() ? DARK_COLORS : LIGHT_COLORS;
  if (!name) return fallback;
  return map[name] ?? name;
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
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      onPress={props.disabled ? undefined : props.onPress}
      style={{
        paddingHorizontal: isText ? 8 : 14,
        paddingVertical: isText ? 4 : 7,
        borderRadius: 999,
        opacity: props.disabled ? 0.5 : 1,
        borderWidth: isOutlined ? 1 : 0,
        borderColor: isOutlined ? role("outlineVariant", DARK_COLORS.outlineVariant) : "transparent",
        backgroundColor: isText || isOutlined
          ? "transparent"
          : isFilled
            ? role("primary", DARK_COLORS.primary)
            : role("primaryContainer", DARK_COLORS.primaryContainer),
      }}
    >
      {props.label ? (
        <Text
          style={{
            fontSize: 12,
            fontWeight: "700",
            color: isText || isOutlined
              ? role("primary", DARK_COLORS.primary)
              : isFilled
                ? role("onPrimary", DARK_COLORS.onPrimary)
                : role("onPrimaryContainer", DARK_COLORS.onPrimaryContainer),
          }}
        >
          {props.label}
        </Text>
      ) : null}
      {props.children}
    </View>
  );
}

export function Card(props: {
  testID?: string;
  variant?: string;
  containerColor?: string;
  radius?: number;
  style?: any;
  children?: JSX.Element;
}) {
  return (
    <View
      testID={props.testID}
      style={{
        borderRadius: props.radius ?? 16,
        backgroundColor: role(props.containerColor, DARK_COLORS.surfaceContainer),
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
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: props.selected
          ? role("primary", DARK_COLORS.primary)
          : role("outlineVariant", DARK_COLORS.outlineVariant),
        backgroundColor: props.selected
          ? role("primaryContainer", DARK_COLORS.primaryContainer)
          : role("surfaceContainerHigh", DARK_COLORS.surfaceContainerHigh),
      }}
    >
      <Text
        style={{
          fontSize: 11.5,
          fontWeight: "600",
          color: props.selected
            ? role("onPrimaryContainer", DARK_COLORS.onPrimaryContainer)
            : role("onSurface", DARK_COLORS.onSurface),
        }}
      >
        {props.label}
      </Text>
    </View>
  );
}

export function Switch(props: {
  testID?: string;
  checked?: boolean;
  onChange?: (e: { checked: boolean }) => void;
}) {
  return (
    <View
      testID={props.testID}
      role="button"
      onPress={() => props.onChange?.({ checked: !props.checked })}
      style={{
        width: 40,
        height: 22,
        borderRadius: 11,
        padding: 2,
        justifyContent: "center",
        alignItems: props.checked ? "flex-end" : "flex-start",
        backgroundColor: props.checked
          ? role("primary", DARK_COLORS.primary)
          : role("surfaceContainerHighest", DARK_COLORS.surfaceContainerHighest),
      }}
    >
      <View
        style={{
          width: 18,
          height: 18,
          borderRadius: 9,
          backgroundColor: props.checked
            ? role("onPrimary", DARK_COLORS.onPrimary)
            : role("onSurfaceVariant", DARK_COLORS.onSurfaceVariant),
        }}
      />
    </View>
  );
}

export function TextField(props: {
  testID?: string;
  value?: string;
  placeholder?: string;
  multiline?: boolean;
  onChange?: (e: { value: string }) => void;
}) {
  return (
    <View
      testID={props.testID}
      style={{
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 12,
        minHeight: props.multiline ? 72 : 36,
        backgroundColor: role("surfaceContainerLow", DARK_COLORS.surfaceContainerLow),
        borderWidth: 1,
        borderColor: role("outlineVariant", DARK_COLORS.outlineVariant),
      }}
    >
      <Text
        style={{
          fontSize: 12,
          color: props.value
            ? role("onSurface", DARK_COLORS.onSurface)
            : role("onSurfaceVariant", DARK_COLORS.onSurfaceVariant),
        }}
      >
        {props.value || props.placeholder || ""}
      </Text>
    </View>
  );
}

export function ButtonGroup(props: {
  variant?: string;
  size?: string;
  children?: JSX.Element;
}) {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        borderRadius: 999,
        borderWidth: 1,
        borderColor: role("outlineVariant", DARK_COLORS.outlineVariant),
        overflow: "hidden",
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
  onPress?: () => void;
}) {
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={props.label}
      onPress={props.onPress}
      style={{
        paddingHorizontal: 12,
        paddingVertical: 6,
        backgroundColor: props.selected
          ? role("primaryContainer", DARK_COLORS.primaryContainer)
          : role("surfaceContainerHigh", DARK_COLORS.surfaceContainerHigh),
      }}
    >
      <Text
        style={{
          fontSize: 12,
          fontWeight: "600",
          color: props.selected
            ? role("onPrimaryContainer", DARK_COLORS.onPrimaryContainer)
            : role("onSurface", DARK_COLORS.onSurface),
        }}
      >
        {props.label}
      </Text>
    </View>
  );
}

export function Slider(props: {
  testID?: string;
  accessibilityLabel?: string;
  min?: number;
  max?: number;
  step?: number;
  value?: number;
  onChange?: (e: { value: number }) => void;
}) {
  const min = props.min ?? 0;
  const max = props.max ?? 100;
  const value = props.value ?? min;
  const pct = max > min ? Math.max(0, Math.min(1, (value - min) / (max - min))) : 0;
  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
      style={{
        height: 22,
        justifyContent: "center",
      }}
    >
      <View
        style={{
          height: 6,
          borderRadius: 3,
          backgroundColor: role("surfaceContainerHighest", DARK_COLORS.surfaceContainerHighest),
          overflow: "hidden",
        }}
      >
        <View
          style={{
            height: 6,
            width: `${Math.round(pct * 100)}%`,
            borderRadius: 3,
            backgroundColor: role("primary", DARK_COLORS.primary),
          }}
        />
      </View>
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
