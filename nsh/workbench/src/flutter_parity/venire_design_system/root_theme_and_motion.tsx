/**
 * Flutter -> NSH 1:1 parity for `flutter/packages/venire_design_system/lib/src/`:
 * - `expressive_motion.dart`: `VenireSpringCurve`, `VenireMotion`
 * - `expressive_settings_list.dart`: `VenireSwitchListTile`, `VenireSettingToggle`,
 *   `VenireSettingsToggleList`, `VenireSheetSectionHeader`, `VenireTonalIconBadge`
 * - `expressive_shapes.dart`: `VenireShapes`, `VenireExpressiveShapeEntry`,
 *   `VenireExpressiveShapes`, `VenireEntityShape`, `VenireEntityShapeBorder`
 * - `expressive_theme_bridge.dart`: `VenireExpressiveThemeBridge`
 * - `theme_pack.dart`: `VenireDesignTokens`, `VenireThemePack`, `VenireThemeRegistry`, `useVenireTokens`
 * - `venire_system_colors.dart`: `VenireColorSchemes`, `VenireSystemColorsBuilder`, `VenireColorScope`
 * - `venire_theme.dart`: `VenirePalettePreset`, `ExpressiveThemePack`, `VenireTheme`
 * - `venire_ui_strings.dart`: `VenireUiStrings`, `VenireUiStringsScope`
 */

import { Text, View, accentColor, colorScheme, computed, context, signal, type Accessor, type JSX, type ViewStyle } from "nsh";
import { Switch, type MaterialShape } from "nsh-m3";
import {
  VENIRE_CRITICAL_SPRINGS, VENIRE_MOTION_DURATIONS, evaluateVenireSpringCurve,
  resolveVenireMotionDuration, useVenireMotion, type VenireMotionTier, type VenireSpringSpec,
} from "../../../../packages/venire-ui/src/components/expressive/expressive_motion";
import {
  VENIRE_ENTITY_SHAPES, VENIRE_EXPRESSIVE_SHAPES, VENIRE_RANDOM_SHAPE_TOKEN, VENIRE_WIDGET_CONTAINER_POOL,
  assignUniqueRandomShapeTokens, isRandomShapeToken, labelForExpressiveShape, labelForShapeToken,
  pickRandomExpressiveShape, resolveExpressiveShape, type VenireExpressiveShapeEntry as UiExpressiveShapeEntry,
} from "../../../../packages/venire-ui/src/components/expressive/expressive_shapes";
import {
  VenireExpressiveThemeProvider, buildVenireM3ThemeOptions, resolveVenireM3ThemeSafe,
  resolveVenireThemeColors, useVenireExpressiveTheme,
  type VenirePalettePreset as UiPalettePreset, type VenireResolvedColors,
} from "../../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { resolveSegmentedListCorners } from "../../../../packages/venire-ui/src/components/expressive/VenireSettingsToggleList";

export interface CornerRadii {
  readonly topLeft: number; readonly topRight: number;
  readonly bottomLeft: number; readonly bottomRight: number;
}
const allRadius = (r: number): CornerRadii => ({ topLeft: r, topRight: r, bottomLeft: r, bottomRight: r });
const lerpNum = (a: number, b: number, t: number): number => a + (b - a) * t;
const lerpRadii = (a: CornerRadii, b: CornerRadii, t: number): CornerRadii => ({
  topLeft: lerpNum(a.topLeft, b.topLeft, t), topRight: lerpNum(a.topRight, b.topRight, t),
  bottomLeft: lerpNum(a.bottomLeft, b.bottomLeft, t), bottomRight: lerpNum(a.bottomRight, b.bottomRight, t),
});
const radiiToStyle = (r: CornerRadii): ViewStyle => ({
  borderTopLeftRadius: r.topLeft, borderTopRightRadius: r.topRight,
  borderBottomLeftRadius: r.bottomLeft, borderBottomRightRadius: r.bottomRight,
});
function withHexAlpha(color: string, alpha: number): string {
  const clamped = Math.max(0, Math.min(1, alpha));
  const m = /^#([0-9a-fA-F]{6})$/.exec(color.trim());
  if (!m) return color;
  const v = m[1];
  return `rgba(${Number.parseInt(v.slice(0, 2), 16)}, ${Number.parseInt(v.slice(2, 4), 16)}, ${Number.parseInt(v.slice(4, 6), 16)}, ${clamped.toFixed(2)})`;
}

// ---------------------------------------------------------------------------
// expressive_motion.dart
// ---------------------------------------------------------------------------

/** Critically-damped spring curve matching Flutter `VenireSpringCurve` (zero overshoot). */
export class VenireSpringCurve {
  readonly spring: VenireSpringSpec;
  readonly initialVelocity: number;
  readonly seconds: number;
  constructor(spring: VenireSpringSpec, initialVelocity = 0.0, seconds = 0.55) {
    this.spring = spring;
    this.initialVelocity = initialVelocity;
    this.seconds = seconds;
  }
  transform(t: number): number { return this.transformInternal(t); }
  transformInternal(t: number): number { return evaluateVenireSpringCurve(this.spring, t, this.seconds); }
}

/** Material 3 Expressive critically-damped motion tokens matching `VenireMotion`. */
export const VenireMotion = {
  defaultSpatial: VENIRE_CRITICAL_SPRINGS.defaultSpatial,
  fastSpatial: VENIRE_CRITICAL_SPRINGS.fastSpatial,
  snappyPress: VENIRE_CRITICAL_SPRINGS.snappyPress,
  sheetSettle: VENIRE_CRITICAL_SPRINGS.sheetSettle,
  standardSpatialCurve: new VenireSpringCurve(VENIRE_CRITICAL_SPRINGS.defaultSpatial),
  fastSpatialCurve: new VenireSpringCurve(VENIRE_CRITICAL_SPRINGS.fastSpatial),
  snappyPressCurve: new VenireSpringCurve(VENIRE_CRITICAL_SPRINGS.snappyPress),
  fastEffects: VENIRE_MOTION_DURATIONS.fastEffects,
  defaultEffects: VENIRE_MOTION_DURATIONS.defaultEffects,
  sidebarTransition: VENIRE_MOTION_DURATIONS.sidebarTransition,
  navMorphTransition: VENIRE_MOTION_DURATIONS.navMorphTransition,
} as const;

// ---------------------------------------------------------------------------
// expressive_shapes.dart
// ---------------------------------------------------------------------------

/** MD3E corner & continuous shape tokens matching Flutter `VenireShapes`. */
export const VenireShapes = {
  extraSmall: 4.0, small: 8.0, medium: 12.0, large: 16.0,
  extraLarge: 24.0, extraLargeIncreased: 28.0, full: 999.0,
  islandRadius: allRadius(24.0), cardRadius: allRadius(16.0), stackCardRadius: allRadius(24.0),
  topListItemShape: { topLeft: 16.0, topRight: 16.0, bottomLeft: 4.0, bottomRight: 4.0 } as CornerRadii,
  middleListItemShape: allRadius(4.0),
  bottomListItemShape: { topLeft: 4.0, topRight: 4.0, bottomLeft: 16.0, bottomRight: 16.0 } as CornerRadii,
  singleListItemShape: allRadius(16.0),
  islandShape: allRadius(24.0), cardShape: allRadius(16.0),
  stackCardShape: allRadius(24.0), pillShape: allRadius(999.0),
  shapeOf: (borderRadius: CornerRadii): ViewStyle => radiiToStyle(borderRadius),
  allShape: (corner: number): ViewStyle => radiiToStyle(allRadius(corner)),
} as const;

export type VenireExpressiveShapeEntry = UiExpressiveShapeEntry;

/** Global 35-shape registry & deterministic random solver matching `VenireExpressiveShapes`. */
export const VenireExpressiveShapes = {
  randomToken: VENIRE_RANDOM_SHAPE_TOKEN,
  catalog: VENIRE_EXPRESSIVE_SHAPES,
  widgetContainerPool: VENIRE_WIDGET_CONTAINER_POOL,
  isRandomToken: isRandomShapeToken,
  labelOf: labelForExpressiveShape,
  labelForToken: labelForShapeToken,
  resolve: (token: string | null | undefined, opts?: { readonly seedKey?: string; readonly shuffleSeed?: number }): MaterialShape | null =>
    resolveExpressiveShape(token, opts),
  pickRandom: (opts?: { readonly seedKey?: string; readonly shuffleSeed?: number }): MaterialShape =>
    pickRandomExpressiveShape(opts),
  assignUniqueRandomTokens: (ids: readonly string[], shuffleSeed: number): Record<string, MaterialShape> =>
    assignUniqueRandomShapeTokens(ids, shuffleSeed),
} as const;

/** Entity semantic shape vocabulary matching Flutter `VenireEntityShape`. */
export enum VenireEntityShape {
  album = "bun", itemOrCreator = "circle", activeOrPlaying = "triangle",
  collectionOrPool = "ghostish", honorScoreSelected = "cookie12Sided", destructiveClear = "cookie9Sided",
}
const ENTITY_SHAPE_KEY: Record<VenireEntityShape, keyof typeof VENIRE_ENTITY_SHAPES> = {
  [VenireEntityShape.album]: "album", [VenireEntityShape.itemOrCreator]: "itemOrCreator",
  [VenireEntityShape.activeOrPlaying]: "activeOrPlaying", [VenireEntityShape.collectionOrPool]: "collectionOrPool",
  [VenireEntityShape.honorScoreSelected]: "honorScoreSelected", [VenireEntityShape.destructiveClear]: "destructiveClear",
};

/** Descriptor mirroring Flutter `VenireEntityShapeBorder` for badge/stamp outlines. */
export class VenireEntityShapeBorder {
  readonly kind: MaterialShape;
  readonly strokeColor: string;
  readonly strokeWidth: number;
  constructor(kind: MaterialShape, strokeColor = "transparent", strokeWidth = 0) {
    this.kind = kind;
    this.strokeColor = strokeColor;
    this.strokeWidth = strokeWidth;
  }
  static fromEntity(entity: VenireEntityShape, strokeColor = "transparent", strokeWidth = 0): VenireEntityShapeBorder {
    return new VenireEntityShapeBorder(VENIRE_ENTITY_SHAPES[ENTITY_SHAPE_KEY[entity]], strokeColor, strokeWidth);
  }
  copyWith(patch: { strokeColor?: string; strokeWidth?: number }): VenireEntityShapeBorder {
    return new VenireEntityShapeBorder(this.kind, patch.strokeColor ?? this.strokeColor, patch.strokeWidth ?? this.strokeWidth);
  }
  scale(t: number): VenireEntityShapeBorder {
    return new VenireEntityShapeBorder(this.kind, this.strokeColor, this.strokeWidth * t);
  }
  toViewStyle(size: number): ViewStyle {
    return {
      width: size, height: size,
      borderRadius: this.kind === "circle" ? size / 2 : this.kind === "pill" ? 999 : size * 0.28,
      borderColor: this.strokeColor, borderWidth: this.strokeWidth > 0 ? this.strokeWidth : 0,
    };
  }
}

// ---------------------------------------------------------------------------
// venire_ui_strings.dart
// ---------------------------------------------------------------------------

const DEFAULT_UI_STRINGS = {
  back: "Back", expandAll: "Expand all", collapse: "Collapse",
  confirm: "Confirm", cancel: "Cancel", selectAll: "Select all",
  deselectAll: "Deselect all", selectedCount: "{count} selected", selectedRatio: "{selected} / {total} selected",
  retry: "Retry", refreshRetry: "Refresh and retry", loadingMore: "Loading more…",
  loadFailed: "Failed to load", noMore: "No more items", quickActions: "Quick actions",
  triStateInclude: "Include", triStateExclude: "Exclude", triStateIgnore: "Ignore",
  testHint: "Tap the stage to test", liveBadge: "Live",
  calmSeedSky: "Sky", calmSeedMint: "Mint", calmSeedCoral: "Coral",
  calmSeedTangerine: "Tangerine", calmSeedIris: "Iris", calmSeedSakura: "Sakura",
  calmDensityCompact: "Compact", calmDensityComfortable: "Comfortable",
  palettePtiloSage: "Sage", paletteFuyunjian: "Cloud Blue", paletteRossiCrimson: "Crimson",
  paletteEmeraldMist: "Emerald", paletteSakuraClay: "Sakura Clay", paletteIndigoNight: "Indigo Night",
  paletteEnergy: "Venire Energy", paletteSystem: "Follow system",
  dragToResize: "Drag to resize", dragTitleToReorder: "Drag title to reorder",
  motionTierOff: "Off", motionTierReduced: "Reduced", motionTierStandard: "Standard", motionTierRich: "Rich",
  motionTierOffDesc: "Disable motion controllers and shaders to save CPU & memory",
  motionTierReducedDesc: "Essential transitions only, without elastic bounce or shaders",
  motionTierStandardDesc: "Spatial springs, draggable controls, and soft action lights without particles or GPU shaders",
  motionTierRichDesc: "Full FlClash spring physics, elastic press, action lights with dot rings, sparkle shader, and theme cross-fade",
} as const;

export type VenireUiStringsData = { readonly [K in keyof typeof DEFAULT_UI_STRINGS]: string };

/** Pure English default UI strings mirroring Flutter `VenireUiStrings`. */
export const VenireUiStrings = {
  fallback: DEFAULT_UI_STRINGS as VenireUiStringsData,
  create: (overrides: Partial<VenireUiStringsData> = {}): VenireUiStringsData => ({ ...DEFAULT_UI_STRINGS, ...overrides }),
  format: (template: string, values: Readonly<Record<string, string | number>>): string =>
    Object.entries(values).reduce((acc, [k, v]) => acc.replaceAll(`{${k}}`, String(v)), template),
} as const;

const VenireUiStringsContext = context<Accessor<VenireUiStringsData>>(() => DEFAULT_UI_STRINGS);
export function VenireUiStringsScope(props: { readonly strings: VenireUiStringsData; readonly children?: JSX.Element }): JSX.Element {
  return <VenireUiStringsContext.Provider value={computed(() => props.strings)}>{props.children}</VenireUiStringsContext.Provider>;
}
export function useVenireUiStrings(): Accessor<VenireUiStringsData> { return VenireUiStringsContext(); }

// ---------------------------------------------------------------------------
// venire_system_colors.dart
// ---------------------------------------------------------------------------

export interface VenireColorSchemes { readonly light: VenireResolvedColors; readonly dark: VenireResolvedColors; }
const VenireColorScopeContext = context<Accessor<{ readonly colors: VenireColorSchemes; readonly themeMode: "light" | "dark" | "system" } | null>>(() => null);

export function VenireColorScope(props: { readonly colors: VenireColorSchemes; readonly themeMode: "light" | "dark" | "system"; readonly children?: JSX.Element }): JSX.Element {
  return <VenireColorScopeContext.Provider value={computed(() => ({ colors: props.colors, themeMode: props.themeMode }))}>{props.children}</VenireColorScopeContext.Provider>;
}

export function VenireSystemColorsBuilder(props: { readonly enabled?: boolean; readonly builder: (colors: VenireColorSchemes | null) => JSX.Element }): JSX.Element {
  if (props.enabled === false) return props.builder(null);
  const inherited = VenireColorScopeContext()();
  if (inherited !== null) return props.builder(inherited.colors);
  const sysSeed = accentColor();
  if (!sysSeed) return props.builder(null);
  const m3 = resolveVenireM3ThemeSafe(buildVenireM3ThemeOptions({ preset: "system", systemAccent: sysSeed }));
  return props.builder({ light: resolveVenireThemeColors(m3, "light"), dark: resolveVenireThemeColors(m3, "dark") });
}

// ---------------------------------------------------------------------------
// theme_pack.dart & venire_theme.dart
// ---------------------------------------------------------------------------

export interface VenireDesignTokensData {
  readonly styleId: string; readonly islandRadius: CornerRadii; readonly cardRadius: CornerRadii;
  readonly stackCardRadius: CornerRadii; readonly islandSurfaceAlpha: number;
  readonly defaultSpatial: VenireSpringSpec; readonly fastSpatial: VenireSpringSpec;
  readonly effectsDurationMs: number; readonly sidebarDurationMs: number; readonly enableHoverBounce: boolean;
}
const baseTokens = (styleId: string, islandSurfaceAlpha: number): VenireDesignTokensData => ({
  styleId, islandRadius: VenireShapes.islandRadius, cardRadius: VenireShapes.cardRadius,
  stackCardRadius: VenireShapes.stackCardRadius, islandSurfaceAlpha,
  defaultSpatial: VenireMotion.defaultSpatial, fastSpatial: VenireMotion.fastSpatial,
  effectsDurationMs: VenireMotion.defaultEffects, sidebarDurationMs: VenireMotion.sidebarTransition, enableHoverBounce: false,
});

export const VenireDesignTokens = {
  expressive: baseTokens("material_3_expressive", 0.92),
  energy: baseTokens("venire_energy", 0.96),
  yoin: baseTokens("yoin_expressive", 0.94),
  copyWith: (base: VenireDesignTokensData, patch: Partial<VenireDesignTokensData>): VenireDesignTokensData => ({ ...base, ...patch }),
  lerp: (a: VenireDesignTokensData, b: VenireDesignTokensData, t: number): VenireDesignTokensData => ({
    styleId: t < 0.5 ? a.styleId : b.styleId,
    islandRadius: lerpRadii(a.islandRadius, b.islandRadius, t),
    cardRadius: lerpRadii(a.cardRadius, b.cardRadius, t),
    stackCardRadius: lerpRadii(a.stackCardRadius, b.stackCardRadius, t),
    islandSurfaceAlpha: lerpNum(a.islandSurfaceAlpha, b.islandSurfaceAlpha, t),
    defaultSpatial: t < 0.5 ? a.defaultSpatial : b.defaultSpatial,
    fastSpatial: t < 0.5 ? a.fastSpatial : b.fastSpatial,
    effectsDurationMs: t < 0.5 ? a.effectsDurationMs : b.effectsDurationMs,
    sidebarDurationMs: t < 0.5 ? a.sidebarDurationMs : b.sidebarDurationMs,
    enableHoverBounce: t < 0.5 ? a.enableHoverBounce : b.enableHoverBounce,
  }),
} as const;

export enum VenirePalettePreset {
  ptiloSage = "ptiloSage", fuyunjian = "fuyunjian", rossiCrimson = "rossiCrimson", emeraldMist = "emeraldMist",
  sakuraClay = "sakuraClay", indigoNight = "indigoNight", energy = "energy", system = "system",
}
export interface VenireBuiltTheme {
  readonly packId: string; readonly brightness: "light" | "dark"; readonly preset: VenirePalettePreset;
  readonly colors: VenireResolvedColors; readonly tokens: VenireDesignTokensData; readonly motionTier: VenireMotionTier;
}
export interface VenireThemePackBuildInput {
  readonly brightness: "light" | "dark"; readonly preset?: VenirePalettePreset;
  readonly customSeedColor?: string | null; readonly amoledBlack?: boolean;
  readonly systemAccent?: string | null; readonly motionTier?: VenireMotionTier;
}
export interface VenireThemePack {
  readonly id: string; readonly displayName: string; readonly description: string;
  buildTheme(input: VenireThemePackBuildInput): VenireBuiltTheme;
}

export class ExpressiveThemePack implements VenireThemePack {
  static readonly packId = "material_3_expressive";
  readonly id = ExpressiveThemePack.packId;
  readonly displayName = "Material 3 Expressive";
  readonly description = "Expressive shape system, dynamic color and spring motion";
  buildTheme(input: VenireThemePackBuildInput): VenireBuiltTheme {
    const preset = input.preset ?? VenirePalettePreset.fuyunjian;
    const m3 = resolveVenireM3ThemeSafe(buildVenireM3ThemeOptions({
      preset: preset as UiPalettePreset, customSeedColor: input.customSeedColor ?? null,
      systemAccent: input.systemAccent ?? null, amoledBlack: input.amoledBlack ?? false,
    }));
    return {
      packId: this.id, brightness: input.brightness, preset,
      colors: resolveVenireThemeColors(m3, input.brightness),
      tokens: preset === VenirePalettePreset.energy ? VenireDesignTokens.energy : VenireDesignTokens.expressive,
      motionTier: input.motionTier ?? "rich",
    };
  }
}

class EnergyThemePackShim implements VenireThemePack {
  static readonly packId = "venire_energy";
  readonly id = EnergyThemePackShim.packId;
  readonly displayName = "Venire Energy";
  readonly description = "Neutral grayscale base with hue-shifting energy accents";
  buildTheme(input: VenireThemePackBuildInput): VenireBuiltTheme {
    const m3 = resolveVenireM3ThemeSafe(buildVenireM3ThemeOptions({
      preset: "energy", customSeedColor: input.customSeedColor ?? null, amoledBlack: input.amoledBlack ?? false,
    }));
    return {
      packId: this.id, brightness: input.brightness, preset: VenirePalettePreset.energy,
      colors: resolveVenireThemeColors(m3, input.brightness), tokens: VenireDesignTokens.energy,
      motionTier: input.motionTier ?? "rich",
    };
  }
}

class YoinThemePack implements VenireThemePack {
  static readonly packId = "yoin_expressive";
  readonly id = YoinThemePack.packId;
  readonly displayName = "Yoin 余韵";
  readonly description = "Expressive dynamic color, tinted desktop rooms and pill navigation";
  buildTheme(input: VenireThemePackBuildInput): VenireBuiltTheme {
    const preset = input.preset ?? VenirePalettePreset.system;
    const m3 = resolveVenireM3ThemeSafe(buildVenireM3ThemeOptions({
      themePackId: this.id,
      preset: preset as UiPalettePreset, customSeedColor: input.customSeedColor ?? null,
      systemAccent: input.systemAccent ?? null, amoledBlack: input.amoledBlack ?? false,
    }), this.id);
    return {
      packId: this.id, brightness: input.brightness, preset,
      colors: resolveVenireThemeColors(m3, input.brightness, this.id), tokens: VenireDesignTokens.yoin,
      motionTier: input.motionTier ?? "rich",
    };
  }
}

export class VenireThemeRegistry {
  static readonly I = new VenireThemeRegistry();
  private readonly _packs = new Map<string, VenireThemePack>([
    [ExpressiveThemePack.packId, new ExpressiveThemePack()],
    [EnergyThemePackShim.packId, new EnergyThemePackShim()],
    [YoinThemePack.packId, new YoinThemePack()],
  ]);
  get packs(): readonly VenireThemePack[] { return Array.from(this._packs.values()); }
  register(pack: VenireThemePack): void { this._packs.set(pack.id, pack); }
  resolve(id?: string | null): VenireThemePack { return (id ? this._packs.get(id) : undefined) ?? new ExpressiveThemePack(); }
}

export const VenireTheme = {
  build: (input: VenireThemePackBuildInput & { readonly themePackId?: string | null }): VenireBuiltTheme =>
    VenireThemeRegistry.I.resolve(input.themePackId ?? (input.preset === VenirePalettePreset.energy ? EnergyThemePackShim.packId : null)).buildTheme(input),
} as const;

export function useVenireTokens(): Accessor<VenireDesignTokensData> {
  const theme = useVenireExpressiveTheme();
  return computed(() =>
    theme().isEnergy
      ? VenireDesignTokens.energy
      : theme().isYoin
        ? VenireDesignTokens.yoin
        : VenireDesignTokens.expressive,
  );
}

// ---------------------------------------------------------------------------
// expressive_theme_bridge.dart
// ---------------------------------------------------------------------------

export function VenireExpressiveThemeBridge(props: {
  readonly preset?: VenirePalettePreset; readonly customSeedColor?: string | null;
  readonly amoledBlack?: boolean; readonly children?: JSX.Element;
}): JSX.Element {
  return (
    <VenireExpressiveThemeProvider
      preset={(props.preset ?? VenirePalettePreset.ptiloSage) as UiPalettePreset}
      customSeedColor={props.customSeedColor ?? null}
      amoledBlack={props.amoledBlack ?? false}
      appearanceOverride={colorScheme()}
    >
      {props.children}
    </VenireExpressiveThemeProvider>
  );
}

// ---------------------------------------------------------------------------
// expressive_settings_list.dart
// ---------------------------------------------------------------------------

export interface VenireSwitchListTileProps {
  readonly title: string | JSX.Element; readonly subtitle?: string | JSX.Element;
  readonly secondary?: JSX.Element; readonly value: boolean;
  readonly onChanged?: ((value: boolean) => void) | null;
  readonly dense?: boolean; readonly semanticLabel?: string;
}

export function VenireSwitchListTile(props: VenireSwitchListTileProps): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const enabled = props.onChanged != null;
  const label = props.semanticLabel ?? (typeof props.title === "string" ? props.title : "Toggle setting");
  return (
    <View
      role="button" accessibilityLabel={label}
      accessibilityState={{ checked: props.value, disabled: !enabled }}
      onPress={enabled ? () => props.onChanged?.(!props.value) : undefined}
      style={{
        flexDirection: "row", alignItems: "center", minHeight: props.dense ? 46 : 56,
        paddingHorizontal: 16, paddingVertical: props.dense ? 6 : 10, columnGap: 12,
        opacity: enabled ? 1 : 0.56,
      }}
    >
      {props.secondary ? <View style={{ flexShrink: 0 }}>{props.secondary}</View> : null}
      <View style={{ flex: 1, minWidth: 0, flexDirection: "column", rowGap: 2 }}>
        {typeof props.title === "string"
          ? <Text style={{ fontSize: 14.5, fontWeight: "600", color: theme().colors.onSurface }}>{props.title}</Text>
          : props.title}
        {props.subtitle !== undefined
          ? (typeof props.subtitle === "string"
              ? <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>{props.subtitle}</Text>
              : props.subtitle)
          : null}
      </View>
      <View style={{ flexShrink: 0 }}>
        <Switch checked={props.value} disabled={!enabled} accessibilityLabel={label} onChange={(e) => { if (enabled) props.onChanged?.(e.checked); }} />
      </View>
    </View>
  );
}

export interface VenireSettingToggle {
  readonly key?: string; readonly title: string; readonly description?: string;
  readonly leading?: JSX.Element; readonly value: boolean;
  readonly onChanged?: ((value: boolean) => void) | null;
}

export function VenireSettingsToggleList(props: { readonly toggles: readonly VenireSettingToggle[]; readonly testID?: string }): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const pressedIndex = signal<number | null>(null);
  return (
    <View testID={props.testID} style={{ flexDirection: "column", width: "100%", rowGap: 2 }}>
      {props.toggles.map((toggle, index) => {
        const enabled = toggle.onChanged != null;
        const corners = () => resolveSegmentedListCorners({
          index, count: props.toggles.length, pressedIndex: pressedIndex(),
          outerRadius: 16, innerRadius: 4, neighborRadius: 12,
        });
        return (
          <View style={{
            ...radiiToStyle(corners()),
            backgroundColor: pressedIndex() === index && enabled ? theme().colors.surfaceContainerHigh : theme().colors.surfaceContainerLow,
            overflow: "hidden", opacity: enabled ? 1 : 0.56,
          }}>
            <VenireSwitchListTile
              title={toggle.title} subtitle={toggle.description} secondary={toggle.leading} value={toggle.value}
              onChanged={enabled ? (next) => { pressedIndex.set(null); toggle.onChanged?.(next); } : null}
              semanticLabel={toggle.title}
            />
          </View>
        );
      })}
    </View>
  );
}

export function VenireSheetSectionHeader(props: { readonly title: string; readonly badge?: JSX.Element; readonly trailing?: JSX.Element }): JSX.Element {
  const theme = useVenireExpressiveTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", width: "100%" }}>
      <Text style={{ fontSize: 13, fontWeight: "700", letterSpacing: 0.2, color: theme().colors.onSurfaceVariant }}>{props.title}</Text>
      {props.badge ? <View style={{ marginLeft: 8 }}>{props.badge}</View> : null}
      <View style={{ flex: 1 }} />
      {props.trailing ?? null}
    </View>
  );
}

export function VenireTonalIconBadge(props: { readonly active?: boolean; readonly children?: JSX.Element }): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const motion = useVenireMotion();
  const active = props.active ?? false;
  const isEnergy = () => theme().isEnergy;
  const bg = () => active
    ? (isEnergy() ? theme().colors.primary : theme().colors.primaryContainer)
    : (isEnergy() ? theme().colors.surfaceContainer : withHexAlpha(theme().colors.surfaceContainerHighest, 0.72));
  const dur = () => resolveVenireMotionDuration(motion().tier, VenireMotion.fastEffects);
  return (
    <View style={{
      width: 36, height: 36, alignItems: "center", justifyContent: "center",
      backgroundColor: bg(), borderRadius: active ? 14 : 11,
      borderWidth: isEnergy() && !active ? 1 : 0,
      borderColor: isEnergy() && !active ? theme().colors.outlineVariant : "transparent",
      transitionDuration: dur() > 0 ? `${dur()}ms` : undefined,
      transitionTimingFunction: "cubic-bezier(0.2, 0, 0, 1)",
    }}>
      {props.children ?? null}
    </View>
  );
}
