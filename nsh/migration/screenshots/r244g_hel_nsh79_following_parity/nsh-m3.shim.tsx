import { Canvas, Image, type ImageAsset, signal, Text, View, type JSX } from "nsh";
import {
  AppGlyphs,
  VenireGlyph,
} from "../../../packages/venire-ui/src/components/icons/VenireGlyph";

/**
 * Zero-native-dep `nsh-m3@0.3.3` UI shim for `group_following_shell_real` so
 * `nsh test --target macos` runs in ~2-3s without hitting `.describe.lock`.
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
  secondaryContainer: "#3D4B36",
  onSecondaryContainer: "#D8E7CB",
  tertiary: "#A0CFD0",
  onTertiary: "#003738",
  tertiaryContainer: "#1E4E4F",
  onTertiaryContainer: "#BCEBEC",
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
  secondaryContainer: "#D8E7CB",
  onSecondaryContainer: "#121F0E",
  tertiary: "#386667",
  onTertiary: "#FFFFFF",
  tertiaryContainer: "#BCEBEC",
  onTertiaryContainer: "#002021",
  error: "#BA1A1A",
  onError: "#FFFFFF",
  errorContainer: "#FFDAD6",
  onErrorContainer: "#410002",
  inverseSurface: "#2E312B",
  inverseOnSurface: "#EFF2E9",
  scrim: "#000000",
};

const currentIsDark = signal(true);
export function setShimAppearance(appearance: 'dark' | 'light') { currentIsDark.set(appearance === 'dark'); }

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
  size?: number | string;
  loading?: boolean;
  leadingIcon?: JSX.Element;
  accessibilityLabel?: string;
  onPress?: () => void;
  children?: JSX.Element;
}) {
  const isText = props.variant === "text";
  const isFilled = props.variant === "filled";
  const h =
    typeof props.size === "number"
      ? props.size
      : props.size === "extraSmall"
        ? 28
        : props.size === "small"
          ? 32
          : 34;
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      onPress={props.onPress}
      class="flex-row items-center justify-center"
      style={{
        height: h,
        paddingHorizontal: isText ? 8 : 12,
        borderRadius: 999,
        gap: 5,
        backgroundColor: isText
          ? "transparent"
          : isFilled
            ? resolveRole("primary", DARK_COLORS.primary)
            : resolveRole("secondaryContainer", DARK_COLORS.secondaryContainer),
      }}
    >
      {props.leadingIcon}
      {props.label ? (
        <Text
          style={{
            fontSize: 12,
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
  size?: number | null;
  children?: JSX.Element;
}) {
  const s = typeof props.size === "number" ? props.size : 36;
  const filled = props.variant === "filled" || props.selected;
  const isText = props.variant === "text" && !props.selected;
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={resolveLabel(props.accessibilityLabel)}
      onPress={props.onPress}
      style={{
        width: s,
        height: s,
        borderRadius: filled ? s / 2 : Math.round(s * 0.34),
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: isText
          ? "transparent"
          : filled
            ? resolveRole("secondaryContainer", DARK_COLORS.secondaryContainer)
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
  children?: JSX.Element;
}) {
  return (
    <View
      testID={props.testID}
      class="flex-row items-center"
      style={{ gap: props.spacing ?? 3 }}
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
        height: 34,
        minWidth: 38,
        paddingHorizontal: props.label ? 12 : 10,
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

export function Chip(props: {
  label: string;
  accessibilityLabel?: string;
  selected?: boolean;
  onPress?: () => void;
}) {
  return (
    <View
      role="button"
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      onPress={props.onPress}
      style={{
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 999,
        backgroundColor: props.selected
          ? resolveRole("primaryContainer", DARK_COLORS.primaryContainer)
          : resolveRole("surfaceContainerHigh", DARK_COLORS.surfaceContainerHigh),
      }}
    >
      <Text
        style={{
          fontSize: 11.5,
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

export function Avatar(props: {
  src?: string | ImageAsset | null;
  name?: string;
  size?: number;
  tone?: "primary" | "secondary" | "tertiary" | "surface";
  shape?: string;
  children?: JSX.Element;
}) {
  const s = props.size ?? 32;
  const bg =
    props.tone === "secondary"
      ? resolveRole("secondaryContainer", DARK_COLORS.secondaryContainer)
      : props.tone === "tertiary"
        ? resolveRole("tertiaryContainer", DARK_COLORS.tertiaryContainer)
        : props.tone === "surface"
          ? resolveRole("surfaceContainerHighest", DARK_COLORS.surfaceContainerHighest)
          : resolveRole("primaryContainer", DARK_COLORS.primaryContainer);
  const fg =
    props.tone === "secondary"
      ? resolveRole("onSecondaryContainer", DARK_COLORS.onSecondaryContainer)
      : props.tone === "tertiary"
        ? resolveRole("onTertiaryContainer", DARK_COLORS.onTertiaryContainer)
        : props.tone === "surface"
          ? resolveRole("onSurface", DARK_COLORS.onSurface)
          : resolveRole("onPrimaryContainer", DARK_COLORS.onPrimaryContainer);
  const initial = (props.name?.trim() || "?").slice(0, 1).toUpperCase();
  return (
    <View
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
      {props.src ? (
        <Image src={props.src} style={{ width: s, height: s, objectFit: "cover" }} />
      ) : props.children ? (
        props.children
      ) : (
        <Text
          style={{
            fontSize: Math.max(8, Math.round(s * 0.42)),
            fontWeight: "800",
            color: fg,
          }}
        >
          {initial}
        </Text>
      )}
    </View>
  );
}

export function Switch(props: {
  checked?: boolean;
  icons?: boolean;
  accessibilityLabel?: string;
  onChange?: (e: { checked: boolean }) => void;
}) {
  return (
    <View
      role="button"
      accessibilityLabel={props.accessibilityLabel}
      onPress={() => props.onChange?.({ checked: !props.checked })}
      style={{
        width: 44,
        height: 24,
        borderRadius: 12,
        justifyContent: "center",
        paddingHorizontal: 3,
        alignItems: props.checked ? "flex-end" : "flex-start",
        backgroundColor: props.checked
          ? resolveRole("primary", DARK_COLORS.primary)
          : resolveRole("surfaceContainerHighest", DARK_COLORS.surfaceContainerHighest),
      }}
    >
      <View
        style={{
          width: 18,
          height: 18,
          borderRadius: 9,
          backgroundColor: props.checked
            ? resolveRole("onPrimary", DARK_COLORS.onPrimary)
            : resolveRole("onSurfaceVariant", DARK_COLORS.onSurfaceVariant),
        }}
      />
    </View>
  );
}

export function LoadingIndicator(props: { size?: number; accessibilityLabel?: string }) {
  const s = props.size ?? 32;
  return (
    <View
      accessibilityLabel={props.accessibilityLabel}
      style={{
        width: s,
        height: s,
        borderRadius: s / 2,
        borderWidth: 3,
        borderColor: resolveRole("primary", DARK_COLORS.primary),
      }}
    />
  );
}

export function BottomSheet(props: {
  testID?: string;
  open?: boolean;
  modal?: boolean;
  showHandle?: boolean;
  accessibilityLabel?: string;
  onDismiss?: () => void;
  children?: JSX.Element;
}) {
  if (!props.open) return null;
  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
      style={{
        position: "absolute",
        inset: 0,
        justifyContent: "flex-end",
        backgroundColor: "rgba(0,0,0,0.45)",
      }}
    >
      <View
        style={{
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          backgroundColor: resolveRole("surfaceContainerHigh", DARK_COLORS.surfaceContainerHigh),
        }}
      >
        {props.children}
      </View>
    </View>
  );
}

export function Dialog(props: {
  testID?: string;
  variant?: string;
  open?: boolean;
  title?: string;
  accessibilityLabel?: string;
  closeOnBackdrop?: boolean;
  children?: JSX.Element;
  actions?: JSX.Element;
  onDismiss?: () => void;
}) {
  if (!props.open) return null;
  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
      style={{
        position: "absolute",
        inset: 0,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "rgba(0,0,0,0.45)",
      }}
    >
      <View
        style={{
          minWidth: 340,
          maxWidth: 520,
          padding: 20,
          borderRadius: 24,
          backgroundColor: resolveRole("surfaceContainerHigh", DARK_COLORS.surfaceContainerHigh),
          gap: 12,
        }}
      >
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
        {props.children}
        {props.actions}
      </View>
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

export function Toolbar(props: { style?: any; children?: JSX.Element }) {
  return (
    <View class="flex-row items-center" style={props.style}>
      {props.children}
    </View>
  );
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

export function TextField(props: {
  value?: string;
  placeholder?: string;
  accessibilityLabel?: string;
  onChange?: (e: { value: string }) => void;
  style?: any;
}) {
  return (
    <View
      style={{
        height: 38,
        paddingHorizontal: 12,
        borderRadius: 10,
        justifyContent: "center",
        backgroundColor: resolveRole("surfaceContainerHigh", DARK_COLORS.surfaceContainerHigh),
        ...(props.style ?? {}),
      }}
    >
      <Text
        style={{
          fontSize: 12.5,
          color: props.value
            ? resolveRole("onSurface", DARK_COLORS.onSurface)
            : resolveRole("onSurfaceVariant", DARK_COLORS.onSurfaceVariant),
        }}
      >
        {props.value || props.placeholder || ""}
      </Text>
    </View>
  );
}

export function SearchBar(props: { value?: string; placeholder?: string; style?: any }) {
  return <TextField value={props.value} placeholder={props.placeholder ?? "搜索"} style={props.style} />;
}

export function LinearProgressIndicator(props: { value?: number; style?: any }) {
  const pct = Math.max(0, Math.min(1, props.value ?? 0));
  return (
    <View
      style={{
        height: 4,
        borderRadius: 2,
        overflow: "hidden",
        backgroundColor: resolveRole("surfaceContainerHighest", DARK_COLORS.surfaceContainerHighest),
        ...(props.style ?? {}),
      }}
    >
      <View
        style={{
          height: 4,
          width: `${Math.round(pct * 100)}%`,
          backgroundColor: resolveRole("primary", DARK_COLORS.primary),
        }}
      />
    </View>
  );
}

export function ProgressIndicator(props: { size?: number }) {
  const s = props.size ?? 20;
  return (
    <View
      style={{
        width: s,
        height: s,
        borderRadius: s / 2,
        borderWidth: 2,
        borderColor: resolveRole("primary", DARK_COLORS.primary),
      }}
    />
  );
}

export function ListTile(props: {
  title?: string;
  subtitle?: string;
  leading?: JSX.Element;
  trailing?: JSX.Element;
  onPress?: () => void;
  style?: any;
}) {
  return (
    <View
      role={props.onPress ? "button" : undefined}
      onPress={props.onPress}
      class="flex-row items-center"
      style={{ paddingHorizontal: 12, paddingVertical: 10, gap: 10, ...(props.style ?? {}) }}
    >
      {props.leading}
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        {props.title ? (
          <Text
            style={{
              fontSize: 13,
              fontWeight: "600",
              color: resolveRole("onSurface", DARK_COLORS.onSurface),
            }}
          >
            {props.title}
          </Text>
        ) : null}
        {props.subtitle ? (
          <Text
            style={{
              fontSize: 11,
              color: resolveRole("onSurfaceVariant", DARK_COLORS.onSurfaceVariant),
            }}
          >
            {props.subtitle}
          </Text>
        ) : null}
      </View>
      {props.trailing}
    </View>
  );
}

export function Radio(props: { selected?: boolean }) {
  return (
    <View
      style={{
        width: 16,
        height: 16,
        borderRadius: 8,
        borderWidth: 2,
        borderColor: resolveRole(props.selected ? "primary" : "outlineVariant", DARK_COLORS.outlineVariant),
      }}
    />
  );
}

export function Popover(props: { open?: boolean; children?: JSX.Element }) {
  return props.open ? <View>{props.children}</View> : null;
}

export function Tabs(props: { children?: JSX.Element }) {
  return (
    <View class="flex-row items-center" style={{ gap: 6 }}>
      {props.children}
    </View>
  );
}

export function Tab(props: { label?: string; selected?: boolean; onPress?: () => void }) {
  return <Chip label={props.label ?? ""} selected={props.selected} onPress={props.onPress} />;
}

export function Fab(props: { label?: string; onPress?: () => void; children?: JSX.Element }) {
  return (
    <Button label={props.label} onPress={props.onPress}>
      {props.children}
    </Button>
  );
}

export function Scaffold(props: { children?: JSX.Element }) {
  return <View style={{ flex: 1 }}>{props.children}</View>;
}

export function AppBar(props: { title?: string; children?: JSX.Element }) {
  return (
    <View class="flex-row items-center" style={{ height: 48, paddingHorizontal: 12 }}>
      {props.title ? <Text>{props.title}</Text> : null}
      {props.children}
    </View>
  );
}

export function NavigationRail(props: { children?: JSX.Element; style?: any }) {
  return <View style={{ flexDirection: "column", gap: 6, ...(props.style ?? {}) }}>{props.children}</View>;
}

export function NavigationRailItem(props: {
  label?: string;
  icon?: JSX.Element;
  selected?: boolean;
  onPress?: () => void;
}) {
  return (
    <ButtonGroupItem
      label={props.label ?? ""}
      leadingIcon={props.icon}
      selected={props.selected}
      onPress={props.onPress}
    />
  );
}

export function List(props: { children?: JSX.Element; style?: any }) {
  return <View style={{ gap: 4, ...(props.style ?? {}) }}>{props.children}</View>;
}

export function ListItem(props: {
  headline?: string;
  supportingText?: string;
  leading?: JSX.Element;
  trailing?: JSX.Element;
  onPress?: () => void;
}) {
  return (
    <ListTile
      title={props.headline}
      subtitle={props.supportingText}
      leading={props.leading}
      trailing={props.trailing}
      onPress={props.onPress}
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

export function Carousel(props: { readonly children?: unknown; readonly style?: Record<string, unknown>; readonly class?: string }) {
  return <View class={props.class} style={props.style}>{props.children as any}</View>;
}
export function CarouselItem(props: { readonly children?: unknown; readonly style?: Record<string, unknown>; readonly class?: string }) {
  return <View class={props.class} style={props.style}>{props.children as any}</View>;
}
export function CircularProgressIndicator(props: { readonly size?: number; readonly color?: string }) {
  const s = props.size ?? 20;
  return <View style={{ width: s, height: s, borderRadius: s / 2, borderWidth: 2, borderColor: props.color ?? "#a7d37c" }} />;
}
export function MenuDivider() {
  return <Divider />;
}
export function Select(props: { readonly children?: unknown; readonly label?: string; readonly value?: string; readonly onChange?: (v: any) => void }) {
  return <View><Text>{props.label ?? props.value ?? ""}</Text>{props.children as any}</View>;
}
export function Submenu(props: { readonly children?: unknown; readonly label?: string }) {
  return <View><Text>{props.label ?? ""}</Text>{props.children as any}</View>;
}
