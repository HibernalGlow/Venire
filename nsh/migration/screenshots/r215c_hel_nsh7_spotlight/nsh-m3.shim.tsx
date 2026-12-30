import { signal, Text, View, type JSX } from "nsh";

/**
 * Zero-native-dep `nsh-m3@0.3.3` UI shim for `r215c_hel_nsh7_spotlight`.
 * Keeps `Badge` aligned with Flutter `_CornerBadge` (`borderRadius: 8`,
 * `paddingHorizontal: 7`, `paddingVertical: 2.5`, `fontSize: 10.5`).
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
  tertiaryContainer: "#1F4E4F",
  onTertiaryContainer: "#BCEBEC",
  error: "#FFB4AB",
  onError: "#690005",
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
  tertiaryContainer: "#BCEBEC",
  onTertiaryContainer: "#002021",
  error: "#BA1A1A",
  onError: "#FFFFFF",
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
        borderRadius: 8,
        backgroundColor: resolveRole(
          props.containerColor,
          DARK_COLORS.tertiaryContainer,
        ),
      }}
    >
      {txt ? (
        <Text
          style={{
            fontSize: 10.5,
            fontWeight: "700",
            color: resolveRole(
              props.contentColor,
              DARK_COLORS.onTertiaryContainer,
            ),
          }}
        >
          {txt}
        </Text>
      ) : null}
      {props.children}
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

export function Button(props: {
  label?: string;
  variant?: string;
  accessibilityLabel?: string;
  onPress?: () => void;
  children?: JSX.Element;
}) {
  return (
    <View
      role="button"
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      onPress={props.onPress}
      style={{
        paddingHorizontal: 14,
        paddingVertical: 7,
        borderRadius: 999,
        backgroundColor: resolveRole("primaryContainer", DARK_COLORS.primaryContainer),
      }}
    >
      {props.label ? <Text>{props.label}</Text> : null}
      {props.children}
    </View>
  );
}

export function Shape(props: {
  shape?: string;
  size?: number | null;
  containerColor?: string | null;
  children?: JSX.Element;
}) {
  const s = props.size ?? 28;
  return (
    <View
      style={{
        width: s,
        height: s,
        borderRadius: s / 3,
        backgroundColor: resolveRole(props.containerColor, DARK_COLORS.primary),
      }}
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
