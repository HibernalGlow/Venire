import { signal, Text, View, type JSX } from "nsh";

const currentIsDark = signal(true);

export function setShimIsDark(dark: boolean) {
  currentIsDark.set(dark);
}

const DARK: Record<string, string> = {
  surface: "#11141a",
  surfaceContainerLowest: "#0c0e13",
  surfaceContainerLow: "#191c22",
  surfaceContainer: "#1d2026",
  surfaceContainerHigh: "#272a31",
  surfaceContainerHighest: "#32353c",
  onSurface: "#e1e2e9",
  onSurfaceVariant: "#c3c6cf",
  outlineVariant: "#43474e",
  primary: "#acc7ff",
  onPrimary: "#0e2f60",
  primaryContainer: "#294677",
  onPrimaryContainer: "#d7e2ff",
  secondaryContainer: "#294677",
  onSecondaryContainer: "#d7e2ff",
  error: "#ffb4ab",
};

const LIGHT: Record<string, string> = {
  surface: "#f8f9ff",
  surfaceContainerLowest: "#ffffff",
  surfaceContainerLow: "#f2f3fa",
  surfaceContainer: "#eceef4",
  surfaceContainerHigh: "#e6e8ee",
  surfaceContainerHighest: "#e0e2e8",
  onSurface: "#191c22",
  onSurfaceVariant: "#43474e",
  outlineVariant: "#c3c6cf",
  primary: "#0d5ec8",
  onPrimary: "#ffffff",
  primaryContainer: "#d7e2ff",
  onPrimaryContainer: "#001b3f",
  secondaryContainer: "#d7e2ff",
  onSecondaryContainer: "#001b3f",
  error: "#ba1a1a",
};

function toM3CssVars(map: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(map)) {
    out[k] = v;
    const kebab = "m3-" + k.replace(/([A-Z])/g, "-$1").toLowerCase();
    out[kebab] = v;
  }
  return out;
}

const DARK_CSS = toM3CssVars(DARK);
const LIGHT_CSS = toM3CssVars(LIGHT);

function role(name: string | undefined, fallback: string): string {
  const m = currentIsDark() ? DARK : LIGHT;
  if (!name) return fallback;
  return m[name] ?? name;
}

export function ThemeProvider(props: { children?: JSX.Element; style?: any }) {
  return <View style={props.style ?? { flex: 1 }}>{props.children}</View>;
}

export const M3 = {
  theme: () => ({ cssVars: { light: LIGHT_CSS, dark: DARK_CSS } }),
  radius: () => 12,
  elevation: () => 0,
  motion: () => ({ stiffness: 380, damping: 32, mass: 1 }),
};

export function Button(props: {
  testID?: string;
  label?: string;
  variant?: string;
  size?: string;
  accessibilityLabel?: string;
  onPress?: () => void;
  children?: JSX.Element;
}) {
  const filled = props.variant === "filled";
  const extraSmall = props.size === "extraSmall";
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      onPress={props.onPress}
      style={{
        height: extraSmall ? 30 : 44,
        paddingHorizontal: extraSmall ? 12 : 18,
        borderRadius: 999,
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "row",
        backgroundColor: filled ? role("primary", DARK.primary) : role("secondaryContainer", DARK.secondaryContainer),
      }}
    >
      {props.label ? (
        <Text
          style={{
            fontSize: extraSmall ? 11.5 : 13,
            fontWeight: "600",
            color: filled ? role("onPrimary", DARK.onPrimary) : role("onSecondaryContainer", DARK.onSecondaryContainer),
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
  accessibilityLabel?: string;
  onPress?: () => void;
  size?: number | string | null;
  children?: JSX.Element;
}) {
  const s = typeof props.size === "number" ? props.size : 40;
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={props.accessibilityLabel}
      onPress={props.onPress}
      style={{
        width: s,
        height: s,
        borderRadius: s / 2,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: role("surfaceContainerHigh", DARK.surfaceContainerHigh),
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
  const isFilter = props.variant === "filter";
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      onPress={props.onPress}
      style={{
        height: isFilter ? 38 : 44,
        paddingHorizontal: 14,
        borderRadius: 999,
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "row",
        columnGap: 6,
        backgroundColor: props.selected
          ? role("primaryContainer", DARK.primaryContainer)
          : role("surfaceContainerHigh", DARK.surfaceContainerHigh),
        borderWidth: props.selected ? 0 : 1,
        borderColor: role("outlineVariant", DARK.outlineVariant),
      }}
    >
      <Text
        style={{
          fontSize: 12.5,
          fontWeight: "600",
          color: props.selected
            ? role("onPrimaryContainer", DARK.onPrimaryContainer)
            : role("onSurface", DARK.onSurface),
        }}
      >
        {props.label}
      </Text>
    </View>
  );
}

export function Shape(props: { children?: JSX.Element; style?: any; shape?: any; cornerRadius?: number }) {
  return <View style={props.style}>{props.children}</View>;
}

export function LinearProgressIndicator(props: { value?: number; style?: any; trackColor?: string; color?: string }) {
  const pct = Math.max(0, Math.min(1, props.value ?? 0));
  return (
    <View
      style={{
        height: 4,
        borderRadius: 2,
        backgroundColor: props.trackColor ?? role("surfaceContainerHighest", DARK.surfaceContainerHighest),
        overflow: "hidden",
        ...(props.style ?? {}),
      }}
    >
      <View
        style={{
          height: "100%",
          width: `${Math.round(pct * 100)}%`,
          borderRadius: 2,
          backgroundColor: props.color ?? role("primary", DARK.primary),
        }}
      />
    </View>
  );
}

export function Switch(props: { checked?: boolean; value?: boolean; onChange?: (v: boolean) => void; disabled?: boolean; style?: any }) {
  const on = props.checked ?? props.value ?? false;
  return (
    <View
      role="switch"
      onPress={() => !props.disabled && props.onChange?.(!on)}
      style={{
        width: 44,
        height: 26,
        borderRadius: 13,
        padding: 3,
        justifyContent: "center",
        alignItems: on ? "flex-end" : "flex-start",
        backgroundColor: on ? role("primary", DARK.primary) : role("surfaceContainerHighest", DARK.surfaceContainerHighest),
        ...(props.style ?? {}),
      }}
    >
      <View
        style={{
          width: 20,
          height: 20,
          borderRadius: 10,
          backgroundColor: on ? role("onPrimary", DARK.onPrimary) : role("onSurfaceVariant", DARK.onSurfaceVariant),
        }}
      />
    </View>
  );
}
