import { Canvas, signal, Text, View, type JSX } from "nsh";
import {
  AppGlyphs,
  VenireGlyph,
} from "../../../packages/venire-ui/src/components/icons/VenireGlyph";

/**
 * Zero-native-dep `nsh-m3@0.3.3` UI shim for `group_recommend_shell_real` so
 * `nsh test --target macos` runs in 2–8s without hitting `.describe.lock`.
 * Renders real vector glyphs, real M3E shapes, and dark/light adaptive tokens.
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
  inverseSurface: "#2E312B",
  inverseOnSurface: "#EFF2E9",
  scrim: "#000000",
};

const currentIsDark = signal(true);
const currentOverrides = signal<{ light: Record<string, string>; dark: Record<string, string> }>({
  light: {},
  dark: {},
});

const CAMEL_TO_CSS: Record<string, string> = {
  surface: "m3-surface",
  background: "m3-background",
  surfaceContainerLowest: "m3-surface-container-lowest",
  surfaceContainerLow: "m3-surface-container-low",
  surfaceContainer: "m3-surface-container",
  surfaceContainerHigh: "m3-surface-container-high",
  surfaceContainerHighest: "m3-surface-container-highest",
  onSurface: "m3-on-surface",
  onSurfaceVariant: "m3-on-surface-variant",
  outline: "m3-outline",
  outlineVariant: "m3-outline-variant",
  primary: "m3-primary",
  onPrimary: "m3-on-primary",
  primaryContainer: "m3-primary-container",
  onPrimaryContainer: "m3-on-primary-container",
  secondary: "m3-secondary",
  onSecondary: "m3-on-secondary",
  secondaryContainer: "m3-secondary-container",
  onSecondaryContainer: "m3-on-secondary-container",
  tertiary: "m3-tertiary",
  onTertiary: "m3-on-tertiary",
  tertiaryContainer: "m3-tertiary-container",
  onTertiaryContainer: "m3-on-tertiary-container",
  error: "m3-error",
  onError: "m3-on-error",
  inverseSurface: "m3-inverse-surface",
  inverseOnSurface: "m3-inverse-on-surface",
  scrim: "m3-scrim",
};

function deriveSeedPalette(options?: { seed?: string | null; colors?: Record<string, any> | null }) {
  const seed = (options?.seed ?? "").trim().toUpperCase();
  const light: Record<string, string> = {};
  const dark: Record<string, string> = {};
  for (const [k, v] of Object.entries(LIGHT_COLORS)) light[CAMEL_TO_CSS[k] ?? k] = v;
  for (const [k, v] of Object.entries(DARK_COLORS)) dark[CAMEL_TO_CSS[k] ?? k] = v;
  if (seed === "#3E5BA9") {
    dark["m3-primary"] = "#B3C5FF";
    dark["m3-on-primary"] = "#162F70";
    dark["m3-primary-container"] = "#2F4789";
    dark["m3-on-primary-container"] = "#DAE2FF";
    dark["m3-surface"] = "#11131B";
    dark["m3-surface-container-low"] = "#1A1B24";
    dark["m3-surface-container"] = "#1E2028";
    dark["m3-surface-container-high"] = "#282A33";
    dark["m3-surface-container-highest"] = "#33353E";
    light["m3-primary"] = "#3E5BA9";
    light["m3-primary-container"] = "#DAE2FF";
    light["m3-on-primary-container"] = "#001849";
  } else if (seed === "#3186FF") {
    dark["m3-primary"] = "#E8EAED";
    dark["m3-on-primary"] = "#131417";
    dark["m3-primary-container"] = "#282A2E";
    dark["m3-on-primary-container"] = "#E8EAED";
    dark["m3-secondary"] = "#A8C7FA";
    dark["m3-surface"] = "#131417";
    dark["m3-surface-container-low"] = "#181A1E";
    dark["m3-surface-container"] = "#1E2024";
    dark["m3-surface-container-high"] = "#25272C";
    dark["m3-surface-container-highest"] = "#2F3238";
  }
  const ov = options?.colors ?? {};
  for (const [role, val] of Object.entries(ov)) {
    const cssKey = CAMEL_TO_CSS[role] ?? role;
    if (typeof val === "string") {
      light[cssKey] = val;
      dark[cssKey] = val;
    } else if (val && typeof val === "object") {
      if (typeof val.light === "string") light[cssKey] = val.light;
      if (typeof val.dark === "string") dark[cssKey] = val.dark;
    }
  }
  return { light, dark };
}

/** Syncs shim appearance when an outer provider omits `appearance` (e.g. `VenireExpressiveThemeProvider`). */
export function setShimAppearance(isDark: boolean) {
  currentIsDark.set(isDark);
}

function resolveRole(role: string | null | undefined, fallback: string): string {
  const base = currentIsDark() ? DARK_COLORS : LIGHT_COLORS;
  const ov = currentIsDark() ? currentOverrides().dark : currentOverrides().light;
  if (!role) return fallback;
  return ov[CAMEL_TO_CSS[role] ?? role] ?? base[role] ?? role;
}

function resolveLabel(label?: string | (() => string)): string | undefined {
  if (typeof label === "function") return label();
  return label;
}

export function ThemeProvider(props: {
  appearance?: "dark" | "light";
  seed?: string | null;
  colors?: Record<string, any> | null;
  children?: JSX.Element;
  style?: any;
}) {
  if (props.appearance === "light") currentIsDark.set(false);
  else if (props.appearance === "dark") currentIsDark.set(true);
  if (props.seed || props.colors) {
    currentOverrides.set(deriveSeedPalette({ seed: props.seed, colors: props.colors }));
  }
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
  label?: string;
  variant?: string;
  accessibilityLabel?: string;
  onPress?: () => void;
  children?: JSX.Element;
}) {
  const isText = props.variant === "text";
  return (
    <View
      role="button"
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      onPress={props.onPress}
      style={{
        paddingHorizontal: isText ? 6 : 14,
        paddingVertical: isText ? 4 : 7,
        borderRadius: 999,
        backgroundColor: isText
          ? "transparent"
          : resolveRole("primaryContainer", DARK_COLORS.primaryContainer),
      }}
    >
      {props.label ? (
        <Text
          style={{
            fontSize: 12,
            fontWeight: "700",
            color: isText
              ? resolveRole("primary", DARK_COLORS.primary)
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
  const col = () => resolveRole(props.color, resolveRole("onSurface", DARK_COLORS.onSurface));
  const glyphMap: Record<string, any> = {
    sparkle: AppGlyphs.sparkle,
    tag: AppGlyphs.bookmark,
    refresh: AppGlyphs.refresh,
    search: AppGlyphs.search,
    heart: AppGlyphs.heart,
    check: AppGlyphs.check,
    close: AppGlyphs.close,
    apps: AppGlyphs.apps,
    tune: AppGlyphs.sliders,
    layers: AppGlyphs.layers,
    leaderboard: AppGlyphs.leaderboard,
    more: AppGlyphs.more,
    play: AppGlyphs.play,
    settings: AppGlyphs.settings,
    add: AppGlyphs.add,
    delete: AppGlyphs.delete,
    edit: AppGlyphs.edit,
    history: AppGlyphs.history,
    filter: AppGlyphs.filter,
    star: AppGlyphs.star,
    share: AppGlyphs.export,
    download: AppGlyphs.download,
    info: AppGlyphs.info,
    warning: AppGlyphs.warning,
    back: AppGlyphs.arrowBack,
    left: AppGlyphs.chevronBack,
    right: AppGlyphs.chevronForward,
    down: AppGlyphs.chevronDown,
    eye: AppGlyphs.eye,
    explore: AppGlyphs.compass,
    person: AppGlyphs.account,
    schedule: AppGlyphs.clock,
    open: AppGlyphs.openExternal,
    folder: AppGlyphs.folder,
    sort: AppGlyphs.sort,
    agenda: AppGlyphs.viewAgenda,
    dashboard: AppGlyphs.dashboard,
    swap: AppGlyphs.shuffle,
    send: AppGlyphs.send,
    list: AppGlyphs.layoutList,
    columnsTwo: AppGlyphs.columnsTwo,
    gridView: AppGlyphs.gridView,
    photos: AppGlyphs.photos,
    palette: AppGlyphs.palette,
    translate: AppGlyphs.translate,
    openInFull: AppGlyphs.openInFull,
    fullscreenExit: AppGlyphs.fullscreenExit,
    zoomIn: AppGlyphs.zoomIn,
    remove: AppGlyphs.remove,
    rotateRight: AppGlyphs.rotateRight,
    rotateLeft: AppGlyphs.rotateLeft,
    comment: AppGlyphs.comment,
    copy: AppGlyphs.copy,
    block: AppGlyphs.block,
    pin: AppGlyphs.pin,
    subtitles: AppGlyphs.subtitles,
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
  theme: (options?: { seed?: string | null; colors?: Record<string, any> | null }) => ({
    cssVars: deriveSeedPalette(options),
  }),
};


export function Dialog(props: { open?: boolean; title?: string; children?: JSX.Element; actions?: JSX.Element; onDismiss?: () => void }) {
  if (!props.open) return null;
  return (
    <View style={{ position: "absolute", inset: 0, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(0,0,0,0.45)" }}>
      <View style={{ minWidth: 320, maxWidth: 520, padding: 20, borderRadius: 20, backgroundColor: resolveRole("surfaceContainerHigh", DARK_COLORS.surfaceContainerHigh), gap: 12 }}>
        {props.title ? <Text style={{ fontSize: 16, fontWeight: "700", color: resolveRole("onSurface", DARK_COLORS.onSurface) }}>{props.title}</Text> : null}
        {props.children}
        {props.actions}
      </View>
    </View>
  );
}
export function TextField(props: { value?: string; placeholder?: string; accessibilityLabel?: string; onChange?: (e: { value: string }) => void; style?: any }) {
  return (
    <View style={{ height: 38, paddingHorizontal: 12, borderRadius: 10, justifyContent: "center", backgroundColor: resolveRole("surfaceContainerHigh", DARK_COLORS.surfaceContainerHigh), ...(props.style ?? {}) }}>
      <Text style={{ fontSize: 12.5, color: props.value ? resolveRole("onSurface", DARK_COLORS.onSurface) : resolveRole("onSurfaceVariant", DARK_COLORS.onSurfaceVariant) }}>{props.value || props.placeholder || ""}</Text>
    </View>
  );
}
export function SearchBar(props: { value?: string; placeholder?: string; style?: any }) {
  return <TextField value={props.value} placeholder={props.placeholder ?? "搜索"} style={props.style} />;
}
export function LinearProgressIndicator(props: { value?: number; style?: any }) {
  const pct = Math.max(0, Math.min(1, props.value ?? 0));
  return (
    <View style={{ height: 4, borderRadius: 2, overflow: "hidden", backgroundColor: resolveRole("surfaceContainerHighest", DARK_COLORS.surfaceContainerHighest), ...(props.style ?? {}) }}>
      <View style={{ height: 4, width: `${Math.round(pct * 100)}%`, backgroundColor: resolveRole("primary", DARK_COLORS.primary) }} />
    </View>
  );
}
export function ProgressIndicator(props: { size?: number }) {
  const s = props.size ?? 20;
  return <View style={{ width: s, height: s, borderRadius: s / 2, borderWidth: 2, borderColor: resolveRole("primary", DARK_COLORS.primary) }} />;
}
export const LoadingIndicator = ProgressIndicator;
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

export function Carousel(props: { children?: JSX.Element; style?: any; class?: string; layout?: string; itemExtent?: number }) { return <View class={props.class ?? "flex-row"} style={{ gap: 8, overflow: "hidden", ...(props.style ?? {}) }}>{props.children}</View>; }
export function CarouselItem(props: { children?: JSX.Element; style?: any; class?: string }) { return <View class={props.class} style={props.style}>{props.children}</View>; }
export function MenuDivider() { return <Divider />; }
export function Submenu(props: { label?: string; children?: JSX.Element }) { return <View><Text>{props.label ?? ""}</Text></View>; }
export const CircularProgressIndicator = ProgressIndicator;
export function Select(props: { value?: string; placeholder?: string; accessibilityLabel?: string; options?: any[]; onChange?: (v: any) => void; style?: any }) { return <TextField value={props.value} placeholder={props.placeholder ?? ""} style={props.style} />; }
export function BottomSheet(props: { children?: JSX.Element; style?: any; label?: string }) { return <View style={props.style}>{props.label ? <Text>{props.label}</Text> : null}{props.children}</View>; }
