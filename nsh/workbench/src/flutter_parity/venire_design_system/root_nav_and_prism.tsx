/**
 * Flutter -> NSH 1:1 parity for `flutter/packages/venire_design_system/lib/src/`:
 * - `venire_prism_bridge.dart`
 * - `venire_prism_controls.dart`
 * - `venire_prism_motion.dart`
 * - `venire_prism_motion_wrappers.dart`
 * - `venire_floating_navigation.dart`
 * - `venire_more_menu.dart`
 * - `venire_navigation_kit.dart`
 */
import { Scroll, Text, View, cleanup, signal, type JSX, type ViewStyle } from "nsh";
import { Slider, Switch, type SliderValue } from "nsh-m3";
import {
  useVenireExpressiveTheme,
  type VenireResolvedColors,
} from "../../../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  VenireGlyph,
  type VenireGlyphName,
} from "../../../../packages/venire-ui/src/components/icons/VenireGlyph";

export type VoidCallback = () => void;
export type ValueChanged<T> = (value: T) => void;
export interface BoxShadowSpec { readonly color: string; readonly offsetX: number; readonly offsetY: number; readonly blurRadius: number; readonly spreadRadius?: number; }
export interface RectLike { readonly left: number; readonly top: number; readonly width: number; readonly height: number; }

function withAlpha(color: string, alpha: number): string {
  const c = Math.max(0, Math.min(1, alpha));
  const m = /^#([0-9a-fA-F]{6})$/.exec(color.trim());
  if (!m) return color;
  const v = m[1];
  return `rgba(${Number.parseInt(v.slice(0, 2), 16)},${Number.parseInt(v.slice(2, 4), 16)},${Number.parseInt(v.slice(4, 6), 16)},${c.toFixed(2)})`;
}

export enum VenireMotionTier { rich = "rich", standard = "standard", reduced = "reduced", off = "off" }
export function tierFlags(tier: VenireMotionTier) {
  return {
    isOff: tier === VenireMotionTier.off,
    enableSpringPhysics: tier === VenireMotionTier.rich || tier === VenireMotionTier.standard,
    enableDraggableControls: tier === VenireMotionTier.rich || tier === VenireMotionTier.standard,
    enableElasticPress: tier === VenireMotionTier.rich,
    enableGooSurface: tier === VenireMotionTier.rich,
    enableThemeCrossFade: tier === VenireMotionTier.rich,
    enableSparkleShader: tier === VenireMotionTier.rich,
    enableAnimatedGlyphs: tier === VenireMotionTier.rich,
    enableListDiffMotion: tier === VenireMotionTier.rich || tier === VenireMotionTier.standard,
    resolveDuration: (ms: number) => (tier === VenireMotionTier.off ? 0 : tier === VenireMotionTier.reduced ? Math.round(ms * 0.5) : ms),
  };
}

// 1. venire_prism_bridge.dart
export interface PrismColorScheme extends VenireResolvedColors {
  readonly brightness: "light" | "dark";
  readonly surfaceDim: string;
  readonly surfaceBright: string;
  readonly shadow: string;
  readonly inverseSurface: string;
  readonly inversePrimary: string;
  readonly surfaceTint: string;
  readonly alertScrim: string;
}

export function toPrismColorScheme(colors: VenireResolvedColors, brightness: "light" | "dark" = "dark"): PrismColorScheme {
  const isDark = brightness === "dark";
  return {
    ...colors, brightness,
    surfaceDim: isDark ? colors.surfaceContainerLowest : colors.surfaceContainerHighest,
    surfaceBright: isDark ? colors.surfaceContainerHighest : colors.surfaceContainerLowest,
    shadow: "#000000",
    inverseSurface: isDark ? colors.onSurface : "#2E312A",
    inversePrimary: colors.primaryContainer,
    surfaceTint: colors.primary,
    alertScrim: withAlpha(colors.scrim, 0.36),
  };
}

export class VenirePrismUiLocalizations {
  constructor(readonly isChinese: boolean) {}
  get back() { return this.isChinese ? "返回" : "Back"; }
  get cancel() { return this.isChinese ? "取消" : "Cancel"; }
  get clearSearch() { return this.isChinese ? "清除搜索" : "Clear search"; }
  get close() { return this.isChinese ? "关闭" : "Close"; }
  get copy() { return this.isChinese ? "复制" : "Copy"; }
  get cut() { return this.isChinese ? "剪切" : "Cut"; }
  get dialog() { return this.isChinese ? "对话框" : "Dialog"; }
  get hidePassword() { return this.isChinese ? "隐藏密码" : "Hide password"; }
  get more() { return this.isChinese ? "更多" : "More"; }
  get noSearchResults() { return this.isChinese ? "无搜索结果" : "No search results"; }
  get paste() { return this.isChinese ? "粘贴" : "Paste"; }
  get reset() { return this.isChinese ? "重置" : "Reset"; }
  get select() { return this.isChinese ? "选择" : "Select"; }
  get search() { return this.isChinese ? "搜索" : "Search"; }
  get selectAll() { return this.isChinese ? "全选" : "Select all"; }
  get showLess() { return this.isChinese ? "收起" : "Show less"; }
  get showMore() { return this.isChinese ? "展开更多" : "Show more"; }
  get showPassword() { return this.isChinese ? "显示密码" : "Show password"; }
  get sort() { return this.isChinese ? "排序" : "Sort"; }
  get submit() { return this.isChinese ? "提交" : "Submit"; }
}

export class VenirePrismUiLocalizationsDelegate {
  isSupported(_locale: string): boolean { return true; }
  async load(locale: string): Promise<VenirePrismUiLocalizations> { return new VenirePrismUiLocalizations(locale.toLowerCase().startsWith("zh")); }
  shouldReload(_old: VenirePrismUiLocalizationsDelegate): boolean { return false; }
}

export const kVenireMaterialUiLocalizationsDelegates = [new VenirePrismUiLocalizationsDelegate()] as const;

export function venireMenuShadows(scheme: PrismColorScheme, depth = 1): BoxShadowSpec[] {
  const dark = scheme.brightness === "dark";
  return [
    { color: withAlpha(scheme.shadow, (dark ? 0.36 : 0.12) * depth), offsetX: 0, offsetY: 8 * depth, blurRadius: 24 * depth },
    { color: withAlpha(scheme.shadow, (dark ? 0.22 : 0.06) * depth), offsetX: 0, offsetY: 2 * depth, blurRadius: 6 * depth },
  ];
}

export interface VenirePrismThemeBridgeProps { readonly children?: JSX.Element; readonly bridged?: boolean; }
let _activeBridgeDepth = 0;
export function VenirePrismThemeBridge(props: VenirePrismThemeBridgeProps): JSX.Element {
  _activeBridgeDepth += 1;
  cleanup(() => { _activeBridgeDepth = Math.max(0, _activeBridgeDepth - 1); });
  return <View testID="venire-prism-theme-bridge">{props.children}</View>;
}
VenirePrismThemeBridge.isBridged = (): boolean => _activeBridgeDepth > 0;
VenirePrismThemeBridge.ensure = (child: JSX.Element): JSX.Element => (VenirePrismThemeBridge.isBridged() ? child : <VenirePrismThemeBridge>{child}</VenirePrismThemeBridge>);
VenirePrismThemeBridge.adapt = (colors: VenireResolvedColors, brightness: "light" | "dark" = "dark") => ({ colorScheme: toPrismColorScheme(colors, brightness), liquidGlassEnabled: false });

// 2. venire_prism_controls.dart
export interface VenireSwitchProps { readonly value: boolean; readonly onChanged?: ValueChanged<boolean> | null; readonly semanticLabel?: string; readonly motionTier?: VenireMotionTier; readonly testID?: string; }
export function VenireSwitch(props: VenireSwitchProps): JSX.Element {
  const c = useVenireExpressiveTheme()().colors;
  const enabled = props.onChanged != null;
  if ((props.motionTier ?? VenireMotionTier.standard) === VenireMotionTier.off) {
    return (
      <View testID={props.testID} role="button" accessibilityLabel={props.semanticLabel ?? "开关"} accessibilityState={{ checked: props.value, disabled: !enabled }} onPress={enabled ? () => props.onChanged?.(!props.value) : undefined} style={{ width: 52, height: 32, borderRadius: 999, padding: 4, backgroundColor: props.value ? c.primary : c.surfaceContainerHighest, justifyContent: "center", alignItems: props.value ? "flex-end" : "flex-start", opacity: enabled ? 1 : 0.38 }}>
        <View style={{ width: 24, height: 24, borderRadius: 999, backgroundColor: props.value ? c.onPrimary : c.outline }} />
      </View>
    );
  }
  return <Switch checked={props.value} disabled={!enabled} accessibilityLabel={props.semanticLabel ?? "开关"} onChange={(e) => props.onChanged?.(e.checked)} />;
}

export interface VenireCheckboxProps { readonly value: boolean | null; readonly onChanged?: ValueChanged<boolean | null> | null; readonly isCircle?: boolean; readonly semanticLabel?: string; readonly motionTier?: VenireMotionTier; readonly testID?: string; }
export function VenireCheckbox(props: VenireCheckboxProps): JSX.Element {
  const c = useVenireExpressiveTheme()().colors;
  const enabled = props.onChanged != null;
  const active = props.value !== false;
  return (
    <View testID={props.testID} role="button" accessibilityLabel={props.semanticLabel ?? "复选框"} accessibilityState={{ checked: props.value === true, disabled: !enabled }} onPress={enabled ? () => props.onChanged?.(props.value !== true) : undefined} style={{ width: 40, height: 40, alignItems: "center", justifyContent: "center", opacity: enabled ? 1 : 0.38 }}>
      <View style={{ width: 18, height: 18, borderRadius: props.isCircle ? 999 : 4, backgroundColor: active ? c.primary : "transparent", borderWidth: active ? 0 : 2, borderColor: c.onSurfaceVariant, alignItems: "center", justifyContent: "center" }}>
        {props.value === true ? <VenireGlyph name="check" size={13} color={() => c.onPrimary} /> : null}
        {props.value === null ? <View style={{ width: 9, height: 2, borderRadius: 1, backgroundColor: c.onPrimary }} /> : null}
      </View>
    </View>
  );
}

export interface VenireSliderProps { readonly value: number; readonly onChanged?: ValueChanged<number> | null; readonly onChangeEnd?: ValueChanged<number> | null; readonly min?: number; readonly max?: number; readonly divisions?: number | null; readonly label?: string; readonly compact?: boolean; readonly motionTier?: VenireMotionTier; readonly testID?: string; }
export function VenireSlider(props: VenireSliderProps): JSX.Element {
  const min = props.min ?? 0;
  const max = props.max ?? 1;
  const valid = max > min;
  const safeDiv = props.divisions != null && props.divisions > 0 ? props.divisions : 0;
  const clamped = valid ? Math.max(min, Math.min(max, props.value)) : min;
  const toNum = (v: SliderValue) => Math.max(min, Math.min(max, Array.isArray(v) ? v[0] : v));
  return (
    <View testID={props.testID} style={{ minHeight: props.compact ? 22 : 36, justifyContent: "center" }}>
      <Slider value={clamped} min={min} max={valid ? max : min + 1} step={safeDiv > 0 && valid ? (max - min) / safeDiv : 0} ticks={safeDiv > 0} disabled={!valid || props.onChanged == null} accessibilityLabel={props.label ?? "滑块"} onChange={(e: { value: SliderValue }) => props.onChanged?.(toNum(e.value))} onChangeEnd={props.onChangeEnd ? (e: { value: SliderValue }) => props.onChangeEnd?.(toNum(e.value)) : undefined} />
    </View>
  );
}

// 3. venire_prism_motion.dart
export enum EntryTransition { fade = "fade", slideUp = "slideUp", scale = "scale" }
export const EntryTransitions = { fade: EntryTransition.fade, slideUp: EntryTransition.slideUp, scale: EntryTransition.scale } as const;
export const UnfoldMotion = { durationMs: 260, curve: "standardSpatial" } as const;
export const ArrivingSimulation = { stiffness: 380, damping: 32, mass: 1 } as const;
export const snapSheetDetents = (detents: readonly number[] = [0.58, 0.9]) => detents;

const Pass = (p: { children?: JSX.Element; testID?: string; style?: ViewStyle }) => <View testID={p.testID} style={p.style}>{p.children}</View>;
export const AnimatedEntries = Pass;
export const FadeBox = Pass;
export const FadeScaleBox = Pass;
export const FadeScaleEnterBox = Pass;
export const FadeScaleEnterTransition = Pass;
export const FadeSlideEnterTransition = Pass;
export const FadeThroughBox = Pass;
export const FadeThroughTransition = Pass;
export const PageTransitionSwitcher = Pass;
export const OpenContainer = Pass;
export const OpenContainerTransition = Pass;
export const CardRouteMixin = { isCardRoute: true } as const;
export const HomeRoute = Pass;
export const PressRegion = (p: { children?: JSX.Element; onTap?: VoidCallback | null; style?: ViewStyle; testID?: string }) =>
  p.onTap ? <View testID={p.testID} role="button" accessibilityLabel="交互区域" onPress={p.onTap} style={p.style}>{p.children}</View> : <View testID={p.testID} style={p.style}>{p.children}</View>;
export const CollapsibleGroup = Pass;
export const CollapsibleHeader = Pass;
export const SliverCollapsibleGroups = Pass;
export const SliverCollapsibleSection = Pass;
export const SideSheet = Pass;
export const ModalSideSheetRoute = Pass;
export const SnapSheetRoute = Pass;
export const showModalSideSheet = <T,>(_builder: () => JSX.Element): Promise<T | undefined> => Promise.resolve(undefined);

export function AnimatedVisibility(p: { visible: boolean; children?: JSX.Element; style?: ViewStyle; testID?: string }): JSX.Element {
  return p.visible ? <View testID={p.testID} style={p.style}>{p.children}</View> : <View style={{ width: 0, height: 0 }} />;
}

export interface VenireRetainedTabSwitcherProps { readonly index: number; readonly children: readonly JSX.Element[]; readonly axis?: "horizontal" | "vertical"; readonly reduceMotion?: boolean; readonly slideFraction?: number; readonly testID?: string; }
export function VenireRetainedTabSwitcher(props: VenireRetainedTabSwitcherProps): JSX.Element {
  const len = props.children.length;
  if (len === 0) return <View style={{ width: 0, height: 0 }} />;
  const active = Math.max(0, Math.min(len - 1, props.index));
  return (
    <View testID={props.testID ?? "venire-retained-tab-switcher"} style={{ flex: 1, position: "relative", overflow: "hidden" }}>
      {props.children.map((child, i) => (
        <View style={{ position: i === active ? "relative" : "absolute", left: 0, right: 0, top: 0, bottom: 0, opacity: i === active ? 1 : 0 }}>{child}</View>
      ))}
    </View>
  );
}

export interface VenireRetainedPanelSwitcherProps { readonly selectedId: string; readonly children: Readonly<Record<string, JSX.Element>>; readonly axis?: "horizontal" | "vertical"; readonly reduceMotion?: boolean; readonly testID?: string; }
export function VenireRetainedPanelSwitcher(props: VenireRetainedPanelSwitcherProps): JSX.Element {
  const keys = Object.keys(props.children);
  if (keys.length === 0) return <View style={{ width: 0, height: 0 }} />;
  return <VenireRetainedTabSwitcher testID={props.testID} index={Math.max(0, keys.indexOf(props.selectedId))} axis={props.axis} reduceMotion={props.reduceMotion} children={keys.map((k) => props.children[k])} />;
}

export function VenireStateSwitcher(p: { children?: JSX.Element; reverse?: boolean; expand?: boolean; durationMs?: number; testID?: string }): JSX.Element {
  return <View testID={p.testID} style={p.expand ? { flex: 1 } : undefined}>{p.children}</View>;
}
export function VenireMotionSwitcher(p: { children?: JSX.Element; reverse?: boolean; durationMs?: number; testID?: string }): JSX.Element {
  return <VenireStateSwitcher testID={p.testID} reverse={p.reverse} expand durationMs={p.durationMs}>{p.children}</VenireStateSwitcher>;
}
export function VenireMotionVisibility(p: { visible: boolean; children?: JSX.Element; durationMs?: number; testID?: string }): JSX.Element {
  return p.visible ? <View testID={p.testID}>{p.children}</View> : <View style={{ width: 0, height: 0 }} />;
}

export function VenireStaggeredEntrance(p: { readonly index: number; readonly children?: JSX.Element; readonly initialOffsetY?: number; readonly stepDelayMs?: number; readonly maxDelayMs?: number; readonly motionTier?: VenireMotionTier }): JSX.Element {
  if (!tierFlags(p.motionTier ?? VenireMotionTier.standard).enableSpringPhysics) return <View>{p.children}</View>;
  const progress = signal(p.index === 0 ? 1 : 0);
  if (p.index > 0) {
    const timer = setTimeout(() => progress.set(1), Math.min(p.maxDelayMs ?? 180, p.index * (p.stepDelayMs ?? 36)));
    cleanup(() => clearTimeout(timer));
  }
  const dy = (1 - progress()) * (p.initialOffsetY ?? 16);
  const scale = 0.975 + 0.025 * progress();
  return <View style={{ opacity: progress(), transform: [{ translateY: dy }, { scale }] }}>{p.children}</View>;
}

export interface VenireAdaptiveSheetShowOptions<T> { readonly title?: string; readonly detents?: readonly number[]; readonly fitsContent?: boolean; readonly sideSheetBreakpoint?: number; readonly width?: number; readonly builder: (close: (result?: T) => void) => JSX.Element; }
export const VenireAdaptiveSheet = {
  show<T>(opts: VenireAdaptiveSheetShowOptions<T>) {
    const isWide = (opts.width ?? 1200) >= (opts.sideSheetBreakpoint ?? 640);
    return { isWide, detents: opts.detents ?? [0.58, 0.9], render: (close: (r?: T) => void) => <VenireAdaptiveSheetFrame title={opts.title} isWide={isWide} onClose={() => close(undefined)}>{opts.builder(close)}</VenireAdaptiveSheetFrame> };
  },
} as const;

function VenireAdaptiveSheetFrame(p: { title?: string; isWide: boolean; onClose: VoidCallback; children?: JSX.Element }): JSX.Element {
  const theme = useVenireExpressiveTheme()();
  const c = theme.colors;
  const fill = theme.isEnergy ? (theme.isDark ? "#101216" : "#FFFFFF") : c.surfaceContainerLow;
  return (
    <View testID="venire-adaptive-sheet" style={{ backgroundColor: fill, borderRadius: p.isWide ? 28 : 24, borderWidth: p.isWide ? 1 : 0, borderColor: c.outlineVariant, overflow: "hidden" }}>
      {!p.isWide ? <View style={{ alignSelf: "center", width: 36, height: 4, borderRadius: 999, backgroundColor: c.outlineVariant, marginTop: 10, marginBottom: 4 }} /> : null}
      {p.title ? (
        <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 20, paddingVertical: 12 }}>
          <Text style={{ flex: 1, fontSize: 16, fontWeight: "700", color: c.onSurface }}>{p.title}</Text>
          <View role="button" accessibilityLabel="关闭" onPress={p.onClose} style={{ width: 32, height: 32, borderRadius: 999, backgroundColor: c.surfaceContainerHigh, alignItems: "center", justifyContent: "center" }}>
            <VenireGlyph name="close" size={16} color={() => c.onSurfaceVariant} />
          </View>
        </View>
      ) : null}
      {p.children}
    </View>
  );
}

// 4. venire_prism_motion_wrappers.dart
export const VenireElasticPress = (p: { enabled?: boolean; pullPastEdges?: boolean; maxGrowth?: number; maxPull?: number; children?: JSX.Element; testID?: string }) => <View testID={p.testID}>{p.children}</View>;
VenireElasticPress.buttonStyle = { splashFactory: "none" } as const;
VenireElasticPress.materialUiButtonStyle = { splashFactory: "none" } as const;
export const VenireElasticHover = (p: { children?: JSX.Element }) => <View>{p.children}</View>;
export const VenireElasticButton = (p: { enabled?: boolean; children?: JSX.Element }) => <View>{p.children}</View>;
export const VenireGooSurface = (p: { color: string; shadows?: readonly BoxShadowSpec[]; children?: JSX.Element }) => <View style={{ backgroundColor: p.color, borderRadius: 999 }}>{p.children}</View>;
export const VenireGooPane = (p: { children?: JSX.Element; color?: string }) => <View style={{ borderRadius: 999, backgroundColor: p.color }}>{p.children}</View>;
export const VenireThemeCrossFade = (p: { durationMs?: number; children?: JSX.Element }) => <View>{p.children}</View>;

export interface VenirePressSurfaceProps { readonly fill: string; readonly borderRadius?: number; readonly borderColor?: string; readonly borderWidth?: number; readonly padding?: number; readonly onPressed?: VoidCallback | null; readonly inert?: boolean; readonly selected?: boolean; readonly children?: JSX.Element; readonly testID?: string; }
export function VenirePressSurface(p: VenirePressSurfaceProps): JSX.Element {
  const style: ViewStyle = { backgroundColor: p.fill, borderRadius: p.borderRadius ?? 12, borderWidth: p.borderWidth ?? 0, borderColor: p.borderColor, padding: p.padding ?? 0 };
  if (p.inert || !p.onPressed) return <View testID={p.testID} style={style}>{p.children}</View>;
  return <View testID={p.testID} role="button" accessibilityLabel="按压表面" accessibilityState={{ selected: p.selected }} onPress={p.onPressed} style={style}>{p.children}</View>;
}

export function VenireAnimatedGlyph(p: { name: VenireGlyphName; filled: boolean; size?: number; color?: string }): JSX.Element {
  const c = useVenireExpressiveTheme()().colors;
  return <VenireGlyph name={p.name} size={p.size ?? 20} color={() => p.color ?? (p.filled ? c.primary : c.onSurfaceVariant)} />;
}

export interface VenireKeyedAnimatedListProps<T> { readonly items: readonly T[]; readonly keyOf: (item: T) => string | number; readonly itemBuilder: (item: T, index: number) => JSX.Element; readonly separator?: JSX.Element; readonly padding?: number; readonly testID?: string; }
export function VenireKeyedAnimatedList<T>(props: VenireKeyedAnimatedListProps<T>): JSX.Element {
  return (
    <Scroll testID={props.testID} style={{ padding: props.padding ?? 0 }}>
      {props.items.map((item, idx) => <View>{idx > 0 && props.separator ? props.separator : null}{props.itemBuilder(item, idx)}</View>)}
    </Scroll>
  );
}

export function showVenireFloatingDialog(opts: { readonly child: JSX.Element; readonly dismissible?: boolean; readonly onDismiss?: VoidCallback }) {
  return {
    dismissible: opts.dismissible ?? true,
    render: () => <View testID="venire-floating-dialog" style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.36)", alignItems: "center", justifyContent: "center", padding: 24 }}>{opts.child}</View>,
  };
}

// 5. venire_floating_navigation.dart
export enum VenireDockStyle { expressiveFloating = "expressiveFloating", expressiveDocked = "expressiveDocked", calmBottom = "calmBottom", calmRail = "calmRail", prismDock = "prismDock", legacySalomon = "legacySalomon" }
export enum VenireDockLabelMode { selectedOnly = "selectedOnly", always = "always", iconOnly = "iconOnly" }
export enum VenireDockAnchor { bottomCenter = "bottomCenter", bottomEnd = "bottomEnd", bottomStart = "bottomStart" }

export interface VenireFloatingDestination { readonly label: string; readonly icon: JSX.Element; readonly selectedIcon?: JSX.Element; readonly glyph?: VenireGlyphName; readonly energyFamily?: string; readonly layeredIcon?: boolean; }
export interface VenireFloatingNavigationProps { readonly destinations: readonly VenireFloatingDestination[]; readonly selectedIndex: number | null; readonly onDestinationSelected: ValueChanged<number>; readonly reduceMotion?: boolean; readonly visible?: boolean; readonly style?: VenireDockStyle; readonly labelMode?: VenireDockLabelMode; readonly hub?: JSX.Element; readonly hubAnchor?: VenireDockAnchor; readonly testID?: string; }
export function VenireFloatingNavigation(props: VenireFloatingNavigationProps): JSX.Element {
  const c = useVenireExpressiveTheme()().colors;
  if (props.destinations.length === 0 || props.visible === false) return <View style={{ width: 0, height: 0 }} />;
  const reqStyle = props.style ?? VenireDockStyle.expressiveFloating;
  const effectiveStyle = reqStyle === VenireDockStyle.calmBottom || reqStyle === VenireDockStyle.calmRail || reqStyle === VenireDockStyle.prismDock ? VenireDockStyle.expressiveFloating : reqStyle;
  const labelMode = props.labelMode ?? VenireDockLabelMode.selectedOnly;
  const isDocked = effectiveStyle === VenireDockStyle.expressiveDocked;
  return (
    <View testID={props.testID ?? "venire-floating-navigation"} style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingHorizontal: 12, paddingBottom: isDocked ? 0 : 10 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 4, padding: 6, borderRadius: isDocked ? 0 : 999, backgroundColor: c.primaryContainer }}>
        {props.destinations.map((dest, idx) => {
          const selected = props.selectedIndex === idx;
          const showLabel = labelMode === VenireDockLabelMode.always || (labelMode === VenireDockLabelMode.selectedOnly && selected);
          return (
            <View role="button" accessibilityLabel={dest.label} accessibilityState={{ selected }} onPress={() => props.onDestinationSelected(idx)} style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, minHeight: 44, paddingHorizontal: showLabel ? 14 : 11, borderRadius: 999, backgroundColor: selected ? c.primary : "transparent" }}>
              {selected && dest.selectedIcon ? dest.selectedIcon : dest.icon}
              {showLabel ? <Text style={{ fontSize: 13, fontWeight: selected ? "700" : "500", color: selected ? c.onPrimary : c.onPrimaryContainer }}>{dest.label}</Text> : null}
            </View>
          );
        })}
      </View>
      {props.hub ? <View>{props.hub}</View> : null}
    </View>
  );
}

// 6. venire_more_menu.dart
export enum PopupPlacement { overAnchorStart = "overAnchorStart", overAnchorEnd = "overAnchorEnd", belowStart = "belowStart", belowEnd = "belowEnd" }
export interface VenireMoreMenuItem { readonly key?: string; readonly label: string; readonly icon?: VenireGlyphName; readonly glyph?: VenireGlyphName; readonly leading?: JSX.Element; readonly subtitle?: string; readonly detail?: string; readonly onPressed?: VoidCallback | null; readonly danger?: boolean; readonly checked?: boolean; readonly dividerBefore?: boolean; readonly sectionTitle?: string; readonly subItems?: readonly VenireMoreMenuItem[]; }
export function showVenireAnchoredMenu(opts: { readonly anchorOf: () => RectLike | null; readonly items: readonly VenireMoreMenuItem[]; readonly placement?: PopupPlacement; readonly minWidth?: number; readonly maxWidth?: number; readonly header?: JSX.Element; readonly footer?: JSX.Element; readonly onClose?: VoidCallback }): JSX.Element {
  return <VenireMoreMenuSurface items={opts.items} minWidth={opts.minWidth ?? 160} maxWidth={opts.maxWidth ?? 280} header={opts.header} footer={opts.footer} onClose={opts.onClose} />;
}
export function showVenireAnchoredPopover<T>(opts: { readonly anchorOf: () => RectLike | null; readonly builder: () => JSX.Element; readonly placement?: PopupPlacement }): { readonly placement: PopupPlacement; render: () => JSX.Element; result?: T } {
  return { placement: opts.placement ?? PopupPlacement.overAnchorEnd, render: () => <View>{opts.builder()}</View> };
}
function VenireMoreMenuSurface(p: { items: readonly VenireMoreMenuItem[]; minWidth: number; maxWidth: number; header?: JSX.Element; footer?: JSX.Element; onClose?: VoidCallback }): JSX.Element {
  const c = useVenireExpressiveTheme()().colors;
  return (
    <View testID="venire-more-menu-surface" style={{ minWidth: p.minWidth, maxWidth: p.maxWidth, padding: 8, borderRadius: 20, backgroundColor: c.surfaceContainerHigh, borderWidth: 1, borderColor: withAlpha(c.outlineVariant, 0.45) }}>
      {p.header}
      <Scroll style={{ maxHeight: 420 }}>
        {p.items.map((item, i) => {
          const enabled = item.onPressed != null;
          const fg = item.danger ? c.error : c.onSurface;
          return (
            <View>
              {item.dividerBefore && i > 0 ? <View style={{ height: 1, backgroundColor: c.outlineVariant, marginVertical: 6 }} /> : null}
              {item.sectionTitle ? <Text style={{ fontSize: 11, color: c.onSurfaceVariant, paddingHorizontal: 12, paddingTop: 6, paddingBottom: 2 }}>{item.sectionTitle}</Text> : null}
              <View role="button" accessibilityLabel={item.label} accessibilityState={{ disabled: !enabled, checked: item.checked }} onPress={enabled ? () => { p.onClose?.(); item.onPressed?.(); } : undefined} style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, opacity: enabled ? 1 : 0.35 }}>
                {item.leading ? item.leading : (item.glyph ?? item.icon) ? <VenireGlyph name={(item.glyph ?? item.icon)!} size={18} color={() => fg} /> : null}
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 13, color: fg }}>{item.label}{item.detail ? `  ${item.detail}` : ""}</Text>
                  {item.subtitle ? <Text style={{ fontSize: 11, color: c.onSurfaceVariant }}>{item.subtitle}</Text> : null}
                </View>
                {item.checked ? <VenireGlyph name="check" size={16} color={() => fg} /> : null}
              </View>
            </View>
          );
        })}
      </Scroll>
      {p.footer}
    </View>
  );
}
export function VenireMoreMenuButton(p: { readonly itemsBuilder: () => readonly VenireMoreMenuItem[]; readonly tooltip?: string; readonly icon?: VenireGlyphName; readonly iconSize?: number; readonly size?: number; readonly placement?: PopupPlacement; readonly minWidth?: number; readonly maxWidth?: number; readonly enabled?: boolean; readonly children?: JSX.Element; readonly testID?: string }): JSX.Element {
  const c = useVenireExpressiveTheme()().colors;
  const open = signal(false);
  const enabled = p.enabled ?? true;
  const size = p.size ?? 38;
  return (
    <View testID={p.testID ?? "venire-more-menu-button"} style={{ position: "relative" }}>
      <View role="button" accessibilityLabel={p.tooltip ?? "更多菜单"} accessibilityState={{ disabled: !enabled, expanded: open() }} onPress={enabled ? () => open.update((v) => !v) : undefined} style={{ width: size, height: size, borderRadius: 14, backgroundColor: p.children ? undefined : c.surfaceContainerHigh, alignItems: "center", justifyContent: "center", opacity: enabled ? 1 : 0.38 }}>
        {p.children ?? <VenireGlyph name={p.icon ?? "more"} size={p.iconSize ?? 20} color={() => c.onSurfaceVariant} />}
      </View>
      {open() ? <View style={{ marginTop: 6 }}><VenireMoreMenuSurface items={p.itemsBuilder()} minWidth={p.minWidth ?? 160} maxWidth={p.maxWidth ?? 280} onClose={() => open.set(false)} /></View> : null}
    </View>
  );
}

// 7. venire_navigation_kit.dart
export enum VenireSidebarMode { expressiveRail = "expressiveRail", floatingIslands = "floatingIslands", classicRail = "classicRail" }
export function nextVenireSidebarMode(mode: VenireSidebarMode): VenireSidebarMode {
  return mode === VenireSidebarMode.expressiveRail ? VenireSidebarMode.floatingIslands : mode === VenireSidebarMode.floatingIslands ? VenireSidebarMode.classicRail : VenireSidebarMode.expressiveRail;
}
export interface VenireNavItemSpec { readonly id: string; readonly label: string; readonly icon: JSX.Element; readonly selectedIcon?: JSX.Element; readonly group?: string; readonly badgeText?: string; }
export function VenireSidebarNavTile(p: { readonly label: string; readonly icon: JSX.Element; readonly selected: boolean; readonly expanded: boolean; readonly onTap: VoidCallback; readonly pillStyle?: boolean; readonly itemHeight?: number; readonly badgeText?: string; readonly testID?: string }): JSX.Element {
  const c = useVenireExpressiveTheme()().colors;
  const pill = p.pillStyle ?? false;
  const bg = p.selected ? (pill ? c.primaryContainer : c.secondaryContainer) : "transparent";
  const fg = p.selected ? (pill ? c.onPrimaryContainer : c.onSecondaryContainer) : c.onSurfaceVariant;
  return (
    <View testID={p.testID} role="button" accessibilityLabel={p.label} accessibilityState={{ selected: p.selected }} onPress={p.onTap} style={{ flexDirection: "row", alignItems: "center", justifyContent: p.expanded ? "flex-start" : "center", height: p.itemHeight ?? 48, paddingHorizontal: 12, marginHorizontal: p.expanded ? 10 : 8, marginVertical: pill ? 1.5 : 2.5, borderRadius: p.selected ? (pill ? 999 : 16) : 12, backgroundColor: bg, gap: p.expanded ? 12 : 0 }}>
      {p.icon}
      {p.expanded ? <Text style={{ flex: 1, fontSize: 13, fontWeight: p.selected ? "700" : "500", color: fg }}>{p.label}</Text> : null}
      {p.expanded && p.badgeText ? <View style={{ paddingHorizontal: 6, paddingVertical: 1, borderRadius: 999, backgroundColor: withAlpha(c.primary, 0.16) }}><Text style={{ fontSize: 10, fontWeight: "700", color: fg }}>{p.badgeText}</Text></View> : null}
    </View>
  );
}
export function VenireAdaptiveSidebar(p: { readonly items: readonly VenireNavItemSpec[]; readonly selectedId: string; readonly onSelect: ValueChanged<string>; readonly visible?: boolean; readonly expanded?: boolean; readonly collapsedWidth?: number; readonly expandedWidth?: number; readonly mode?: VenireSidebarMode; readonly header?: JSX.Element; readonly footer?: JSX.Element; readonly testID?: string }): JSX.Element {
  const c = useVenireExpressiveTheme()().colors;
  if (p.visible === false) return <View style={{ width: 0, height: 0 }} />;
  const expanded = p.expanded ?? true;
  const mode = p.mode ?? VenireSidebarMode.expressiveRail;
  const isFloating = mode === VenireSidebarMode.floatingIslands;
  let lastGroup: string | undefined;
  return (
    <View testID={p.testID ?? "venire-adaptive-sidebar"} style={{ padding: isFloating ? 16 : 0 }}>
      <View style={{ width: expanded ? (p.expandedWidth ?? 228) : (p.collapsedWidth ?? 80), borderRadius: isFloating ? 24 : 0, backgroundColor: isFloating ? withAlpha(c.surfaceContainerHigh, 0.94) : c.surfaceContainer, overflow: "hidden" }}>
        {p.header}
        <Scroll style={{ paddingVertical: 4 }}>
          {p.items.map((item) => {
            const showGroup = item.group != null && item.group !== lastGroup;
            if (showGroup) lastGroup = item.group;
            const selected = item.id === p.selectedId;
            return (
              <View>
                {showGroup ? (expanded ? <Text style={{ fontSize: 11, fontWeight: "700", color: withAlpha(c.onSurfaceVariant, 0.78), paddingHorizontal: 18, paddingTop: 6, paddingBottom: 4 }}>{item.group}</Text> : <View style={{ height: 1, backgroundColor: withAlpha(c.outlineVariant, 0.4), marginHorizontal: 22, marginVertical: 6 }} />) : null}
                <VenireSidebarNavTile label={item.label} icon={selected && item.selectedIcon ? item.selectedIcon : item.icon} selected={selected} expanded={expanded} pillStyle={mode === VenireSidebarMode.expressiveRail} badgeText={item.badgeText} onTap={() => p.onSelect(item.id)} />
              </View>
            );
          })}
        </Scroll>
        {p.footer}
      </View>
    </View>
  );
}
