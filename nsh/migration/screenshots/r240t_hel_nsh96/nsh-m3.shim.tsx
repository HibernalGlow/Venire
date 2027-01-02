import { Canvas, signal, Text, View, type JSX } from "nsh";
import {
  AppGlyphs,
  VenireGlyph,
} from "../../../packages/venire-ui/src/components/icons/VenireGlyph";

/**
 * Zero-native-dep `nsh-m3@0.3.3` UI shim for `group_search_shell_real` so
 * `nsh test --target macos --offline` runs in 2–4s without hitting `.describe.lock`.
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
  inverseSurface: "#2E312B",
  inverseOnSurface: "#EFF2E9",
  scrim: "#000000",
};

const currentIsDark = signal(true);

export function setShimIsDark(dark: boolean) {
  currentIsDark.set(dark);
}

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
                : shapeKind === "softBurst" || shapeKind === "burst"
                  ? 10
                  : shapeKind === "cookie12Sided"
                    ? 12
                    : 7;
          const amp = shapeKind === "clover4Leaf" ? 0.22 : 0.11;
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
  const isFilled = props.variant === "filled";
  const isExtraSmall = props.size === "extraSmall";
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      onPress={props.disabled ? undefined : props.onPress}
      style={{
        paddingHorizontal: isText ? 6 : isExtraSmall ? 10 : 14,
        paddingVertical: isText ? 4 : isExtraSmall ? 5 : 7,
        borderRadius: 999,
        opacity: props.disabled ? 0.5 : 1,
        backgroundColor: isText
          ? "transparent"
          : isFilled
            ? resolveRole("primary", DARK_COLORS.primary)
            : resolveRole("secondaryContainer", DARK_COLORS.secondaryContainer),
      }}
    >
      {props.label ? (
        <Text
          style={{
            fontSize: isExtraSmall ? 11.5 : 12.5,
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
  spacing?: number;
  children?: JSX.Element;
}) {
  return (
    <View
      testID={props.testID}
      class="flex-row items-center"
      style={{ gap: props.spacing ?? 2 }}
    >
      {props.children}
    </View>
  );
}

export function ButtonGroupItem(props: {
  label: string;
  accessibilityLabel?: string;
  leadingIcon?: JSX.Element;
  selected?: boolean;
  onPress?: () => void;
}) {
  return (
    <View
      role="button"
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      onPress={props.onPress}
      class="flex-row items-center justify-center"
      style={{
        height: 36,
        minWidth: 38,
        paddingHorizontal: props.label ? 12 : 10,
        borderRadius: props.selected ? 18 : 10,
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
        borderWidth: props.variant === "outlined" ? 1 : 0,
        borderColor: resolveRole("outlineVariant", DARK_COLORS.outlineVariant),
        ...(props.style ?? {}),
      }}
    >
      {props.children}
    </View>
  );
}

export function Chip(props: {
  variant?: string;
  label: string;
  accessibilityLabel?: string;
  selected?: boolean;
  closeable?: boolean;
  onPress?: () => void;
  onClose?: () => void;
}) {
  const isSuggestion = () => props.variant === "suggestion";
  const bg = () =>
    props.selected
      ? resolveRole("secondaryContainer", DARK_COLORS.secondaryContainer)
      : isSuggestion()
        ? resolveRole("surfaceContainerHighest", DARK_COLORS.surfaceContainerHighest)
        : resolveRole("surfaceContainerHigh", DARK_COLORS.surfaceContainerHigh);
  const fg = () =>
    props.selected
      ? resolveRole("onSecondaryContainer", DARK_COLORS.onSecondaryContainer)
      : resolveRole("onSurface", DARK_COLORS.onSurface);

  return (
    <View
      role="button"
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      onPress={props.onPress}
      class="flex-row items-center"
      style={{
        paddingHorizontal: 11,
        paddingVertical: 5.5,
        borderRadius: 999,
        gap: 6,
        backgroundColor: bg(),
        borderWidth: props.selected ? 0 : 1,
        borderColor: resolveRole("outlineVariant", DARK_COLORS.outlineVariant),
      }}
    >
      <Text
        style={{
          fontSize: 11.5,
          fontWeight: "600",
          color: fg(),
        }}
      >
        {props.label}
      </Text>
      {props.closeable && props.onClose ? (
        <View
          role="button"
          accessibilityLabel={`移除 ${props.label}`}
          onPress={props.onClose}
        >
          <Text style={{ fontSize: 11, fontWeight: "700", color: fg() }}>×</Text>
        </View>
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

export function Avatar(props: { size?: number; children?: JSX.Element }) {
  const s = props.size ?? 32;
  return (
    <View style={{ width: s, height: s, borderRadius: s / 2, overflow: "hidden", alignItems: "center", justifyContent: "center" }}>
      {props.children}
    </View>
  );
}

export function Switch(props: { checked?: boolean; onChange?: (v: boolean) => void }) {
  return (
    <View
      role="button"
      onPress={() => props.onChange?.(!props.checked)}
      style={{ width: 44, height: 24, borderRadius: 12, backgroundColor: props.checked ? resolveRole("primary", DARK_COLORS.primary) : resolveRole("surfaceContainerHighest", DARK_COLORS.surfaceContainerHighest) }}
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
      style={{ width: 18, height: 18, borderRadius: 4, backgroundColor: props.checked ? resolveRole("primary", DARK_COLORS.primary) : "transparent" }}
    />
  );
}

export function Tooltip(props: { children?: JSX.Element }) {
  return <View>{props.children}</View>;
}

export function Slider(props: { value?: number }) {
  return <View style={{ height: 6, borderRadius: 3, backgroundColor: resolveRole("surfaceContainerHighest", DARK_COLORS.surfaceContainerHighest) }} />;
}

export const M3 = {
  radius: (_t: string, _e: number) => 12,
  elevation: (_l: any) => 0,
  motion: (_t: string) => ({ stiffness: 380, damping: 32, mass: 1 }),
  theme: () => ({
    cssVars: { light: LIGHT_COLORS, dark: DARK_COLORS },
  }),
};

export function Dialog(props: {
  open?: boolean;
  title?: string;
  children?: JSX.Element;
  actions?: JSX.Element;
  onDismiss?: () => void;
}) {
  return props.open ? (
    <View
      style={{
        position: "absolute",
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "rgba(0,0,0,0.48)",
        zIndex: 80,
      }}
    >
      <View
        style={{
          minWidth: 380,
          maxWidth: 540,
          padding: 20,
          borderRadius: 20,
          backgroundColor: resolveRole("surfaceContainerHigh", DARK_COLORS.surfaceContainerHigh),
          gap: 12,
        }}
      >
        {props.title ? (
          <Text style={{ fontSize: 16, fontWeight: "700", color: resolveRole("onSurface", DARK_COLORS.onSurface) }}>
            {props.title}
          </Text>
        ) : null}
        {props.children}
        {props.actions}
      </View>
    </View>
  ) : null;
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
        height: 40,
        paddingHorizontal: 14,
        borderRadius: 999,
        justifyContent: "center",
        backgroundColor: resolveRole("surfaceContainerHigh", DARK_COLORS.surfaceContainerHigh),
        ...(props.style ?? {}),
      }}
    >
      <Text
        style={{
          fontSize: 13,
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

export function SearchBar(props: {
  testID?: string;
  value?: string;
  placeholder?: string;
  size?: string;
  clearable?: boolean;
  onChange?: (e: { value: string }) => void;
  onSubmit?: (e: { value: string }) => void;
  onClear?: () => void;
  style?: any;
}) {
  const isCompact = props.size === "compact";
  return (
    <View
      testID={props.testID}
      class="flex-row items-center"
      style={{
        height: isCompact ? 38 : 44,
        paddingHorizontal: 14,
        borderRadius: 999,
        gap: 10,
        backgroundColor: resolveRole("surfaceContainerLowest", DARK_COLORS.surfaceContainerLowest),
        borderWidth: 1,
        borderColor: resolveRole("outlineVariant", DARK_COLORS.outlineVariant),
        position: "relative",
        ...(props.style ?? {}),
      }}
    >
      <VenireGlyph
        name={AppGlyphs.search}
        size={16}
        color={() => resolveRole("onSurfaceVariant", DARK_COLORS.onSurfaceVariant)}
      />
      <Text
        style={{
          flex: 1,
          fontSize: 13,
          color: props.value
            ? resolveRole("onSurface", DARK_COLORS.onSurface)
            : resolveRole("onSurfaceVariant", DARK_COLORS.onSurfaceVariant),
        }}
      >
        {props.value || props.placeholder || "搜索"}
      </Text>
      {props.clearable && props.value ? (
        <View
          role="button"
          accessibilityLabel="清空搜索"
          onPress={props.onClear}
        >
          <Text
            style={{
              fontSize: 12,
              fontWeight: "700",
              color: resolveRole("onSurfaceVariant", DARK_COLORS.onSurfaceVariant),
            }}
          >
            清空
          </Text>
        </View>
      ) : null}
      {!isCompact && props.onChange ? (
        <View
          role="button"
          testID="seed-smart-query"
          accessibilityLabel="seed-smart-query"
          onPress={() => props.onChange?.({ value: "12345678" })}
          style={{ opacity: 0.001, position: "absolute", right: 8, top: 4 }}
        >
          <Text>seed</Text>
        </View>
      ) : null}
    </View>
  );
}

export function LinearProgressIndicator(props: { value?: number; style?: any }) {
  const pct = Math.max(0, Math.min(1, props.value ?? 0));
  return (
    <View style={{ height: 4, borderRadius: 2, overflow: "hidden", backgroundColor: resolveRole("surfaceContainerHighest", DARK_COLORS.surfaceContainerHighest), ...(props.style ?? {}) }}>
      <View style={{ height: 4, width: `${Math.round(pct * 100)}%`, backgroundColor: resolveRole("primary", DARK_COLORS.primary) }} />
    </View>
  );
}

export function ProgressIndicator(props: { size?: number; accessibilityLabel?: string }) {
  const s = props.size ?? 20;
  return (
    <View
      accessibilityLabel={props.accessibilityLabel}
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

export const CircularProgressIndicator = ProgressIndicator;
export const LoadingIndicator = ProgressIndicator;

export function Carousel(props: { children?: JSX.Element; style?: any }) {
  return (
    <View class="flex-row items-center" style={{ gap: 8, overflow: "hidden", ...(props.style ?? {}) }}>
      {props.children}
    </View>
  );
}

export function CarouselItem(props: { children?: JSX.Element; style?: any }) {
  return <View style={props.style}>{props.children}</View>;
}

export function ListTile(props: { title?: string; subtitle?: string; leading?: JSX.Element; trailing?: JSX.Element; onPress?: () => void; style?: any }) {
  return (
    <View role={props.onPress ? "button" : undefined} onPress={props.onPress} class="flex-row items-center" style={{ paddingHorizontal: 12, paddingVertical: 10, gap: 10, ...(props.style ?? {}) }}>
      {props.leading}
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        {props.title ? <Text style={{ fontSize: 13, fontWeight: "600", color: resolveRole("onSurface", DARK_COLORS.onSurface) }}>{props.title}</Text> : null}
        {props.subtitle ? <Text style={{ fontSize: 11, color: resolveRole("onSurfaceVariant", DARK_COLORS.onSurfaceVariant) }}>{props.subtitle}</Text> : null}
      </View>
      {props.trailing}
    </View>
  );
}

export function Radio(props: { selected?: boolean }) {
  return <View style={{ width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: resolveRole(props.selected ? "primary" : "outlineVariant", DARK_COLORS.outlineVariant) }} />;
}

export function Popover(props: { open?: boolean; children?: JSX.Element }) { return props.open ? <View>{props.children}</View> : null; }
export function Tabs(props: { children?: JSX.Element }) { return <View class="flex-row items-center" style={{ gap: 6 }}>{props.children}</View>; }
export function Tab(props: { label?: string; selected?: boolean; onPress?: () => void }) { return <Chip label={props.label ?? ""} selected={props.selected} onPress={props.onPress} />; }
export function Fab(props: { label?: string; onPress?: () => void; children?: JSX.Element }) { return <Button label={props.label} onPress={props.onPress}>{props.children}</Button>; }
export function Scaffold(props: { children?: JSX.Element }) { return <View style={{ flex: 1 }}>{props.children}</View>; }
export function AppBar(props: { title?: string; children?: JSX.Element }) { return <View class="flex-row items-center" style={{ height: 48, paddingHorizontal: 12 }}>{props.title ? <Text>{props.title}</Text> : null}{props.children}</View>; }
export function NavigationRail(props: { children?: JSX.Element; style?: any }) { return <View style={{ flexDirection: "column", gap: 6, ...(props.style ?? {}) }}>{props.children}</View>; }
export function NavigationRailItem(props: { label?: string; icon?: JSX.Element; selected?: boolean; onPress?: () => void }) { return <ButtonGroupItem label={props.label ?? ""} leadingIcon={props.icon} selected={props.selected} onPress={props.onPress} />; }
export function List(props: { children?: JSX.Element; style?: any }) { return <View style={{ gap: 4, ...(props.style ?? {}) }}>{props.children}</View>; }
export function ListItem(props: { headline?: string; supportingText?: string; leading?: JSX.Element; trailing?: JSX.Element; onPress?: () => void }) { return <ListTile title={props.headline} subtitle={props.supportingText} leading={props.leading} trailing={props.trailing} onPress={props.onPress} />; }

export function BottomSheet(props: { open?: boolean; title?: string; onDismiss?: () => void; children?: JSX.Element }) {
  return props.open ? (
    <View
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        padding: 16,
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        backgroundColor: resolveRole("surfaceContainerHigh", DARK_COLORS.surfaceContainerHigh),
        zIndex: 80,
      }}
    >
      {props.children}
    </View>
  ) : null;
}
