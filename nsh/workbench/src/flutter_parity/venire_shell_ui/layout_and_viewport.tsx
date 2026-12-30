/**
 * 1:1 Flutter -> NSH parity implementation for `venire_shell_ui` layout blueprint & viewport.
 * Sources: `expressive_layout_blueprint.dart`, `expressive_screen_layout.dart`,
 * `venire_viewport_scope.dart`, `venire_window_service.dart`, `venire_window_target.dart`.
 */

import { context, signal, Text, View, type Accessor, type JSX } from "nsh";
import { useVenireExpressiveTheme } from "../../../../packages/venire-ui/src/components/expressive/expressive_theme";

export interface ExpressiveSize { readonly width: number; readonly height: number; }
export interface ExpressiveRectBounds { readonly left: number; readonly top: number; readonly right: number; readonly bottom: number; }
export type DisplayFeatureType = "unknown" | "fold" | "hinge" | "cutout";
export type DisplayFeatureState = "unknown" | "postureFlat" | "postureHalfOpened";
export interface DisplayFeature { readonly bounds: ExpressiveRectBounds; readonly type: DisplayFeatureType; readonly state: DisplayFeatureState; }
export interface ExpressiveEdgeInsets { readonly top: number; readonly right: number; readonly bottom: number; readonly left: number; }

const clampNumber = (v: number, min: number, max: number): number => (v < min ? min : v > max ? max : v);

export type ExpressiveFormFactor = "compact" | "medium" | "foldable" | "expanded" | "desktop";
export const ExpressiveFormFactor = {
  compact: "compact" as ExpressiveFormFactor,
  medium: "medium" as ExpressiveFormFactor,
  foldable: "foldable" as ExpressiveFormFactor,
  expanded: "expanded" as ExpressiveFormFactor,
  desktop: "desktop" as ExpressiveFormFactor,
  isCompact: (f: ExpressiveFormFactor): boolean => f === "compact",
  supportsNavigationRail: (f: ExpressiveFormFactor): boolean => f !== "compact",
  supportsDualPane: (f: ExpressiveFormFactor): boolean => f === "foldable" || f === "expanded" || f === "desktop",
} as const;

export type ExpressivePaneSplitMode = "single" | "dualPane" | "hingeAware";
export const ExpressivePaneSplitMode = {
  single: "single" as ExpressivePaneSplitMode,
  dualPane: "dualPane" as ExpressivePaneSplitMode,
  hingeAware: "hingeAware" as ExpressivePaneSplitMode,
} as const;

export interface ExpressiveLayoutRhythmParams {
  readonly name: string;
  readonly compactGutter: number;
  readonly mediumGutter: number;
  readonly expandedGutter: number;
  readonly desktopGutter: number;
  readonly componentGap: number;
  readonly sectionGap: number;
  readonly paneGap: number;
  readonly maxContentWidth?: number | null;
}

export class ExpressiveLayoutRhythm {
  readonly name: string;
  readonly compactGutter: number;
  readonly mediumGutter: number;
  readonly expandedGutter: number;
  readonly desktopGutter: number;
  readonly componentGap: number;
  readonly sectionGap: number;
  readonly paneGap: number;
  readonly maxContentWidth: number | null;

  constructor(p: ExpressiveLayoutRhythmParams) {
    this.name = p.name;
    this.compactGutter = p.compactGutter;
    this.mediumGutter = p.mediumGutter;
    this.expandedGutter = p.expandedGutter;
    this.desktopGutter = p.desktopGutter;
    this.componentGap = p.componentGap;
    this.sectionGap = p.sectionGap;
    this.paneGap = p.paneGap;
    this.maxContentWidth = p.maxContentWidth ?? null;
  }

  static readonly standard = new ExpressiveLayoutRhythm({ name: "standard", compactGutter: 12, mediumGutter: 16, expandedGutter: 20, desktopGutter: 24, componentGap: 8, sectionGap: 16, paneGap: 16 });
  static readonly dense = new ExpressiveLayoutRhythm({ name: "dense", compactGutter: 10, mediumGutter: 12, expandedGutter: 16, desktopGutter: 18, componentGap: 8, sectionGap: 12, paneGap: 12 });
  static readonly editorial = new ExpressiveLayoutRhythm({ name: "editorial", compactGutter: 16, mediumGutter: 20, expandedGutter: 24, desktopGutter: 28, componentGap: 12, sectionGap: 20, paneGap: 20, maxContentWidth: 1280 });

  gutterFor(formFactor: ExpressiveFormFactor): number {
    switch (formFactor) {
      case "compact": return this.compactGutter;
      case "medium":
      case "foldable": return this.mediumGutter;
      case "expanded": return this.expandedGutter;
      case "desktop": return this.desktopGutter;
    }
  }
}

export interface ExpressiveResolvedLayoutParams {
  readonly viewportSize: ExpressiveSize;
  readonly formFactor: ExpressiveFormFactor;
  readonly outerGutter: number;
  readonly componentGap: number;
  readonly sectionGap: number;
  readonly paneGap: number;
  readonly showNavigationRail: boolean;
  readonly showFloatingBottomBar: boolean;
  readonly showDualPane: boolean;
  readonly hasVerticalHinge: boolean;
  readonly primaryPaneWidth?: number | null;
  readonly secondaryPaneWidth?: number | null;
}

export class ExpressiveResolvedLayout {
  readonly viewportSize: ExpressiveSize;
  readonly formFactor: ExpressiveFormFactor;
  readonly outerGutter: number;
  readonly componentGap: number;
  readonly sectionGap: number;
  readonly paneGap: number;
  readonly showNavigationRail: boolean;
  readonly showFloatingBottomBar: boolean;
  readonly showDualPane: boolean;
  readonly hasVerticalHinge: boolean;
  readonly primaryPaneWidth: number | null;
  readonly secondaryPaneWidth: number | null;

  constructor(p: ExpressiveResolvedLayoutParams) {
    this.viewportSize = p.viewportSize;
    this.formFactor = p.formFactor;
    this.outerGutter = p.outerGutter;
    this.componentGap = p.componentGap;
    this.sectionGap = p.sectionGap;
    this.paneGap = p.paneGap;
    this.showNavigationRail = p.showNavigationRail;
    this.showFloatingBottomBar = p.showFloatingBottomBar;
    this.showDualPane = p.showDualPane;
    this.hasVerticalHinge = p.hasVerticalHinge;
    this.primaryPaneWidth = p.primaryPaneWidth ?? null;
    this.secondaryPaneWidth = p.secondaryPaneWidth ?? null;
  }

  get isCompact(): boolean { return ExpressiveFormFactor.isCompact(this.formFactor); }
  get isDesktop(): boolean { return this.formFactor === ExpressiveFormFactor.desktop; }

  toBlueprintSummary(p: { readonly screenTitle: string; readonly hasTopBar: boolean; readonly hasSupportingPane: boolean; readonly hasFab: boolean }): string {
    const lines = [
      `Screen: ${p.screenTitle} (${this.formFactor}, ${Math.round(this.viewportSize.width)}x${Math.round(this.viewportSize.height)})`,
      `Layout Rhythm: ${Math.round(this.outerGutter)}dp outer gutters, ${Math.round(this.componentGap)}dp intra-component spacing, ${Math.round(this.paneGap)}dp pane gap`,
      "COMPONENTS HIERARCHY:",
    ];
    let idx = 1;
    if (this.showNavigationRail) lines.push(`${idx++}. NavigationRail (Adaptive left rail)`);
    if (p.hasTopBar) lines.push(`${idx++}. TopAppBar (Surface header slot)`);
    lines.push(this.showDualPane && p.hasSupportingPane
      ? `${idx++}. DualPaneContainer (${this.hasVerticalHinge ? "HingeAwareSplit" : "ResponsiveSplit"}: Primary + SupportingPane)`
      : `${idx++}. PrimaryPaneContainer (Single pane)`);
    if (this.showFloatingBottomBar) lines.push(`${idx++}. FloatingBottomBar (M3E floating pill)`);
    if (p.hasFab) lines.push(`${idx++}. FloatingActionButton (Primary action slot)`);
    return lines.join("\n");
  }
}

function findVerticalHinge(features: readonly DisplayFeature[], size: ExpressiveSize): DisplayFeature | null {
  for (const f of features) {
    if (f.type !== "hinge" && f.type !== "fold") continue;
    const { left, top, right, bottom } = f.bounds;
    const isVertical = bottom - top >= right - left && left > 0 && right < size.width;
    if (isVertical && (f.state !== "postureFlat" || f.type === "hinge")) return f;
  }
  return null;
}

export interface ResolveExpressiveLayoutOptions {
  readonly viewportSize: ExpressiveSize;
  readonly displayFeatures?: readonly DisplayFeature[];
  readonly rhythm?: ExpressiveLayoutRhythm;
  readonly paneSplitMode?: ExpressivePaneSplitMode;
  readonly hasNavigationRail?: boolean;
  readonly hasFloatingBottomBar?: boolean;
  readonly hasSupportingPane?: boolean;
  readonly dualPaneBreakpoint?: number;
  readonly fixedSecondaryPaneWidth?: number | null;
}

export function resolveExpressiveLayoutMetrics(opts: ResolveExpressiveLayoutOptions): ExpressiveResolvedLayout {
  const {
    viewportSize, displayFeatures = [], rhythm = ExpressiveLayoutRhythm.standard,
    paneSplitMode = ExpressivePaneSplitMode.hingeAware, hasNavigationRail = false,
    hasFloatingBottomBar = false, hasSupportingPane = false,
    dualPaneBreakpoint = 840, fixedSecondaryPaneWidth = null,
  } = opts;
  const verticalHinge = findVerticalHinge(displayFeatures, viewportSize);
  const width = viewportSize.width;
  const formFactor: ExpressiveFormFactor =
    verticalHinge !== null && width >= 600 ? "foldable"
      : width < 600 ? "compact"
      : width < 840 ? "medium"
      : width < 1024 ? "foldable"
      : width < 1440 ? "expanded"
      : "desktop";
  const showNavigationRail = hasNavigationRail && ExpressiveFormFactor.supportsNavigationRail(formFactor);
  const showFloatingBottomBar = hasFloatingBottomBar && ExpressiveFormFactor.isCompact(formFactor);
  const showDualPane = hasSupportingPane && paneSplitMode !== "single" &&
    (width >= dualPaneBreakpoint || (paneSplitMode === "hingeAware" && verticalHinge !== null));
  let primaryPaneWidth: number | null = null;
  let secondaryPaneWidth: number | null = null;
  let paneGap = rhythm.paneGap;
  const outerGutter = rhythm.gutterFor(formFactor);
  if (showDualPane) {
    if (paneSplitMode === "hingeAware" && verticalHinge !== null) {
      const { left, right } = verticalHinge.bounds;
      paneGap = clampNumber(right - left, rhythm.paneGap, 64);
      primaryPaneWidth = clampNumber(left - outerGutter, 240, width);
      secondaryPaneWidth = clampNumber(width - right - outerGutter, 240, width);
    } else if (fixedSecondaryPaneWidth !== null) {
      secondaryPaneWidth = clampNumber(fixedSecondaryPaneWidth, 260, width * 0.48);
    }
  }
  return new ExpressiveResolvedLayout({
    viewportSize, formFactor, outerGutter, componentGap: rhythm.componentGap,
    sectionGap: rhythm.sectionGap, paneGap, showNavigationRail,
    showFloatingBottomBar, showDualPane, hasVerticalHinge: verticalHinge !== null,
    primaryPaneWidth, secondaryPaneWidth,
  });
}

const ExpressivePaneScopeContext = context<Accessor<ExpressiveResolvedLayout | null>>(() => null);
export interface ExpressivePaneScopeProps { readonly layout: ExpressiveResolvedLayout; readonly children?: JSX.Element; }
function ExpressivePaneScopeBase(props: ExpressivePaneScopeProps) {
  return <ExpressivePaneScopeContext.Provider value={() => props.layout}>{props.children}</ExpressivePaneScopeContext.Provider>;
}
export const ExpressivePaneScope = Object.assign(ExpressivePaneScopeBase, {
  context: ExpressivePaneScopeContext,
  maybeOf: (): ExpressiveResolvedLayout | null => ExpressivePaneScopeContext()(),
  of(): ExpressiveResolvedLayout {
    const resolved = ExpressivePaneScopeContext()();
    if (!resolved) throw new Error("ExpressivePaneScope not found in widget tree.");
    return resolved;
  },
});

export interface ExpressiveScreenLayoutProps {
  readonly body: JSX.Element;
  readonly topBar?: JSX.Element | null;
  readonly navigationRail?: JSX.Element | null;
  readonly supportingPane?: JSX.Element | null;
  readonly floatingBottomBar?: JSX.Element | null;
  readonly floatingActionButton?: JSX.Element | null;
  readonly rhythm?: ExpressiveLayoutRhythm;
  readonly paneSplitMode?: ExpressivePaneSplitMode;
  readonly primaryPaneFlex?: number;
  readonly secondaryPaneFlex?: number;
  readonly secondaryPaneWidth?: number | null;
  readonly dualPaneBreakpoint?: number;
  readonly wrapPanesInSurface?: boolean;
  readonly alwaysShowFloatingBottomBar?: boolean;
  readonly backgroundColor?: string;
  readonly paneBackgroundColor?: string;
  readonly displayFeatures?: readonly DisplayFeature[];
  readonly initialViewportSize?: ExpressiveSize;
}

export function ExpressiveScreenLayout(props: ExpressiveScreenLayoutProps) {
  const theme = useVenireExpressiveTheme();
  const initial = props.initialViewportSize ?? { width: 1180, height: 800 };
  const viewportWidth = signal(initial.width);
  const viewportHeight = signal(initial.height);
  const rhythm = props.rhythm ?? ExpressiveLayoutRhythm.standard;
  const resolved = resolveExpressiveLayoutMetrics({
    viewportSize: { width: viewportWidth(), height: viewportHeight() },
    displayFeatures: props.displayFeatures ?? [],
    rhythm,
    paneSplitMode: props.paneSplitMode ?? ExpressivePaneSplitMode.hingeAware,
    hasNavigationRail: props.navigationRail != null,
    hasFloatingBottomBar: props.floatingBottomBar != null,
    hasSupportingPane: props.supportingPane != null,
    dualPaneBreakpoint: props.dualPaneBreakpoint ?? 840,
    fixedSecondaryPaneWidth: props.secondaryPaneWidth ?? null,
  });
  const wrapInSurface = props.wrapPanesInSurface !== false;
  const surfaceBg = props.backgroundColor ?? theme().colors.surface;
  const paneBg = props.paneBackgroundColor ?? theme().colors.surfaceContainerLow;
  const showFloatingBar = props.floatingBottomBar != null && (props.alwaysShowFloatingBottomBar === true || resolved.showFloatingBottomBar);
  const primaryFlex = props.primaryPaneFlex ?? 62;
  const secondaryFlex = props.secondaryPaneFlex ?? 38;
  const wrapPane = (child: JSX.Element): JSX.Element =>
    wrapInSurface ? <View class="flex-1 overflow-hidden" style={{ backgroundColor: paneBg, borderRadius: 20 }}>{child}</View> : child;

  const renderPaneArea = (): JSX.Element => {
    if (!resolved.showDualPane || props.supportingPane == null) {
      const primary = wrapPane(props.body);
      return rhythm.maxContentWidth !== null
        ? <View class="flex-1 items-center"><View class="flex-1 w-full" style={{ maxWidth: rhythm.maxContentWidth }}>{primary}</View></View>
        : primary;
    }
    const primary = wrapPane(props.body);
    const secondary = wrapPane(props.supportingPane);
    if (resolved.hasVerticalHinge && resolved.primaryPaneWidth !== null && resolved.secondaryPaneWidth !== null) {
      return <View class="flex-1 flex-row" style={{ gap: resolved.paneGap }}><View style={{ width: resolved.primaryPaneWidth }}>{primary}</View><View class="flex-1">{secondary}</View></View>;
    }
    if (resolved.secondaryPaneWidth !== null) {
      return <View class="flex-1 flex-row" style={{ gap: resolved.paneGap }}><View class="flex-1">{primary}</View><View style={{ width: resolved.secondaryPaneWidth }}>{secondary}</View></View>;
    }
    return <View class="flex-1 flex-row" style={{ gap: resolved.paneGap }}><View style={{ flex: primaryFlex }}>{primary}</View><View style={{ flex: secondaryFlex }}>{secondary}</View></View>;
  };

  const mainColumn = (
    <View class="flex-1 flex-col" style={{ gap: resolved.componentGap }}>
      {props.topBar != null ? props.topBar : null}
      <View class="flex-1">{renderPaneArea()}</View>
    </View>
  );

  return (
    <ExpressivePaneScope layout={resolved}>
      <View
        class="flex-1 relative"
        style={{ backgroundColor: surfaceBg }}
        onLayout={(e) => {
          const w = e.bounds.size.width;
          const h = e.bounds.size.height;
          if (w > 0 && Math.abs(w - viewportWidth()) > 1) viewportWidth.set(w);
          if (h > 0 && Math.abs(h - viewportHeight()) > 1) viewportHeight.set(h);
        }}
      >
        <View class="flex-1" style={{ padding: resolved.outerGutter }}>
          {resolved.showNavigationRail && props.navigationRail != null
            ? <View class="flex-1 flex-row" style={{ gap: resolved.paneGap }}>{props.navigationRail}<View class="flex-1">{mainColumn}</View></View>
            : mainColumn}
        </View>
        {showFloatingBar ? (
          <View class="absolute items-center" style={{ left: resolved.outerGutter, right: resolved.outerGutter, bottom: resolved.outerGutter }}>
            {props.floatingBottomBar}
          </View>
        ) : null}
        {props.floatingActionButton != null ? (
          <View class="absolute" style={{ right: resolved.outerGutter, bottom: showFloatingBar ? resolved.outerGutter + 72 : resolved.outerGutter }}>
            {props.floatingActionButton}
          </View>
        ) : null}
      </View>
    </ExpressivePaneScope>
  );
}

export interface ExpressiveSectionContainerProps {
  readonly title: string;
  readonly subtitle?: string | null;
  readonly icon?: JSX.Element | null;
  readonly trailing?: JSX.Element | null;
  readonly onHeaderTap?: (() => void) | null;
  readonly padding?: number | ExpressiveEdgeInsets;
  readonly backgroundColor?: string;
  readonly child?: JSX.Element;
  readonly children?: JSX.Element;
}

export function ExpressiveSectionContainer(props: ExpressiveSectionContainerProps) {
  const theme = useVenireExpressiveTheme();
  const gap = (ExpressivePaneScope.maybeOf()?.componentGap ?? 10) + 2;
  const bg = props.backgroundColor ?? theme().colors.surfaceContainerLow;
  const pad = props.padding ?? 14;
  const padStyle = typeof pad === "number"
    ? { padding: pad }
    : { paddingTop: pad.top, paddingRight: pad.right, paddingBottom: pad.bottom, paddingLeft: pad.left };
  const headerLabel = props.subtitle ? `${props.title}，${props.subtitle}` : props.title;
  const headerContent = (
    <View class="flex-row items-center" style={{ gap: 10 }}>
      {props.icon != null ? (
        <View class="items-center justify-center" style={{ width: 28, height: 28, borderRadius: 10, backgroundColor: theme().colors.secondaryContainer }}>
          {props.icon}
        </View>
      ) : null}
      <View class="flex-1 flex-col">
        <Text style={{ fontSize: 14, fontWeight: "700", color: theme().colors.onSurface }}>{props.title}</Text>
        {props.subtitle ? <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant }}>{props.subtitle}</Text> : null}
      </View>
      {props.trailing != null ? props.trailing : props.onHeaderTap != null ? <Text style={{ fontSize: 16, color: theme().colors.onSurfaceVariant }}>›</Text> : null}
    </View>
  );
  return (
    <View class="flex-col overflow-hidden" style={{ backgroundColor: bg, borderRadius: 20, ...padStyle, gap }}>
      {props.onHeaderTap != null ? (
        <View role="button" accessibilityLabel={headerLabel} onPress={props.onHeaderTap} style={{ borderRadius: 12 }}>
          {headerContent}
        </View>
      ) : headerContent}
      {props.child ?? props.children ?? null}
    </View>
  );
}

export type VenireViewportClass = "compact" | "medium" | "expanded";
export const VenireViewportClass = {
  compact: "compact" as VenireViewportClass,
  medium: "medium" as VenireViewportClass,
  expanded: "expanded" as VenireViewportClass,
  fromWidth: (width: number): VenireViewportClass => (width < 600 ? "compact" : width < 1024 ? "medium" : "expanded"),
} as const;

export interface VenireViewportSnapshot {
  readonly width: number;
  readonly viewportClass: VenireViewportClass;
  readonly inSwimlane: boolean;
  readonly isManualOverride: boolean;
  readonly isCompact: boolean;
  readonly isMedium: boolean;
  readonly isExpanded: boolean;
}

const VenireViewportScopeContext = context<Accessor<VenireViewportSnapshot | null>>(() => null);
export interface VenireViewportScopeProps {
  readonly width: number;
  readonly viewportClass: VenireViewportClass;
  readonly inSwimlane: boolean;
  readonly isManualOverride?: boolean;
  readonly children?: JSX.Element;
}
function VenireViewportScopeBase(props: VenireViewportScopeProps) {
  const snapshot = (): VenireViewportSnapshot => ({
    width: props.width, viewportClass: props.viewportClass, inSwimlane: props.inSwimlane,
    isManualOverride: props.isManualOverride === true,
    isCompact: props.viewportClass === "compact",
    isMedium: props.viewportClass === "medium",
    isExpanded: props.viewportClass === "expanded",
  });
  return <VenireViewportScopeContext.Provider value={snapshot}>{props.children}</VenireViewportScopeContext.Provider>;
}
export const VenireViewportScope = Object.assign(VenireViewportScopeBase, {
  context: VenireViewportScopeContext,
  maybeOf: (): VenireViewportSnapshot | null => VenireViewportScopeContext()(),
  widthOf: (fallbackWidth = 1180): number => VenireViewportScopeContext()()?.width ?? fallbackWidth,
  classOf: (fallbackWidth = 1180): VenireViewportClass => VenireViewportScopeContext()()?.viewportClass ?? VenireViewportClass.fromWidth(fallbackWidth),
  isCompactOf: (fallbackWidth = 1180): boolean => VenireViewportScope.classOf(fallbackWidth) === "compact",
  isManualOverrideOf: (): boolean => VenireViewportScopeContext()()?.isManualOverride ?? false,
  inSwimlaneOf: (): boolean => VenireViewportScopeContext()()?.inSwimlane ?? false,
});

export interface VenireResponsiveContainerProps {
  readonly inSwimlane?: boolean;
  readonly forcedViewportClass?: VenireViewportClass | null;
  readonly viewportClassResolver?: ((width: number) => VenireViewportClass | null) | null;
  readonly initialWidth?: number;
  readonly children?: JSX.Element;
}
export function VenireResponsiveContainer(props: VenireResponsiveContainerProps) {
  const measuredWidth = signal(props.initialWidth ?? 1180);
  const width = measuredWidth();
  const overrideClass = props.forcedViewportClass ?? props.viewportClassResolver?.(width) ?? null;
  const resolvedClass = overrideClass ?? VenireViewportClass.fromWidth(width);
  return (
    <View class="flex-1" onLayout={(e) => { const w = e.bounds.size.width; if (w > 0 && Math.abs(w - measuredWidth()) > 1) measuredWidth.set(w); }}>
      <VenireViewportScope width={width} viewportClass={resolvedClass} inSwimlane={props.inSwimlane === true} isManualOverride={overrideClass !== null}>
        {props.children}
      </VenireViewportScope>
    </View>
  );
}

export class VenireWindowTarget {
  readonly moduleId: string;
  readonly instanceId: string | null;
  constructor(p: { readonly moduleId: string; readonly instanceId?: string | null }) {
    if (!p.moduleId) throw new Error("VenireWindowTarget.moduleId must not be empty.");
    if (p.instanceId === "") throw new Error("VenireWindowTarget.instanceId must not be empty string.");
    this.moduleId = p.moduleId;
    this.instanceId = p.instanceId ?? null;
  }
  get isModuleWindow(): boolean { return this.instanceId === null; }
  get key(): string { return this.instanceId === null ? this.moduleId : `${this.moduleId}::${this.instanceId}`; }
  equals(other: unknown): boolean {
    return this === other || (other instanceof VenireWindowTarget && other.moduleId === this.moduleId && other.instanceId === this.instanceId);
  }
  toString(): string { return this.instanceId === null ? `VenireWindowTarget(${this.moduleId})` : `VenireWindowTarget(${this.moduleId}, ${this.instanceId})`; }
}

export type VenireWindowMode = "singleWindow" | "desktopMultiWindow" | "androidMultiTask";
export const VenireWindowMode = {
  singleWindow: "singleWindow" as VenireWindowMode,
  desktopMultiWindow: "desktopMultiWindow" as VenireWindowMode,
  androidMultiTask: "androidMultiTask" as VenireWindowMode,
} as const;

export interface AndroidWindowBridge {
  invokeMethod<T = unknown>(method: string, args?: Record<string, unknown>): Promise<T | null>;
  setMethodCallHandler(handler: (method: string, args: Record<string, unknown>) => Promise<unknown> | void): void;
}
export interface VenireWindowServiceOptions {
  readonly mode: VenireWindowMode;
  readonly onOpenModuleWindow: (moduleId: string) => Promise<void>;
  readonly onCloseModuleWindow?: (moduleId: string) => Promise<void>;
  readonly onOpenWindow?: (target: VenireWindowTarget) => Promise<void>;
  readonly onCloseWindow?: (target: VenireWindowTarget) => Promise<void>;
  readonly onPinShortcut?: (moduleId: string) => Promise<boolean>;
  readonly initialOpenModuleIds?: Iterable<string>;
}
const sameStringSet = (a: ReadonlySet<string>, b: ReadonlySet<string>): boolean => {
  if (a.size !== b.size) return false;
  for (const item of a) if (!b.has(item)) return false;
  return true;
};

export class VenireWindowService {
  static readonly androidChannelName = "dev.venire/window_router";
  private static _androidBridge: AndroidWindowBridge | null = null;
  static setAndroidBridge(bridge: AndroidWindowBridge | null): void { VenireWindowService._androidBridge = bridge; }

  static android(p: { readonly currentModuleId: string; readonly fallbackSwitch?: (moduleId: string) => Promise<void> }): VenireWindowService {
    return new VenireWindowService({
      mode: VenireWindowMode.androidMultiTask,
      initialOpenModuleIds: [p.currentModuleId],
      onOpenModuleWindow: async (moduleId) => {
        try {
          if ((await VenireWindowService._androidBridge?.invokeMethod<boolean>("openModuleTask", { moduleId })) === true) return;
        } catch { /* fallback */ }
        await p.fallbackSwitch?.(moduleId);
      },
      onCloseModuleWindow: async (moduleId) => {
        try { await VenireWindowService._androidBridge?.invokeMethod("closeModuleTask", { moduleId }); } catch { /* ignore */ }
      },
      onPinShortcut: async (moduleId) => {
        try { return (await VenireWindowService._androidBridge?.invokeMethod<boolean>("requestPinShortcut", { moduleId })) ?? false; } catch { return false; }
      },
    });
  }

  static async broadcastAndroidAppearance(p: { readonly themeMode: string; readonly presetName: string }): Promise<void> {
    if (!VenireWindowService._androidBridge) return;
    try { await VenireWindowService._androidBridge.invokeMethod("syncAppearance", { themeMode: p.themeMode, preset: p.presetName }); } catch { /* ignore */ }
  }

  static async dispatchAndroidHandoff(p: { readonly targetModuleId: string; readonly uri: string; readonly title?: string | null; readonly initialPage?: number }): Promise<boolean> {
    if (!VenireWindowService._androidBridge) return false;
    try {
      return (await VenireWindowService._androidBridge.invokeMethod<boolean>("dispatchHandoff", {
        targetModuleId: p.targetModuleId, uri: p.uri, title: p.title ?? null, initialPage: p.initialPage ?? 0,
      })) ?? false;
    } catch { return false; }
  }

  static setAndroidInboundHandler(p: {
    readonly onAppearanceChanged?: (themeMode: string, presetName: string) => void;
    readonly onHandoffReceived?: (targetModuleId: string, uri: string, title: string | null, page: number) => void;
  }): void {
    VenireWindowService._androidBridge?.setMethodCallHandler((method, args) => {
      if (method === "onAppearanceChanged" && typeof args.themeMode === "string" && typeof args.preset === "string") {
        p.onAppearanceChanged?.(args.themeMode, args.preset);
      } else if (method === "onHandoffReceived" && typeof args.targetModuleId === "string" && typeof args.uri === "string") {
        p.onHandoffReceived?.(args.targetModuleId, args.uri, typeof args.title === "string" ? args.title : null, typeof args.initialPage === "number" ? Math.trunc(args.initialPage) : 0);
      }
    });
  }

  readonly mode: VenireWindowMode;
  private readonly _onOpenModuleWindow: (moduleId: string) => Promise<void>;
  private readonly _onCloseModuleWindow: ((moduleId: string) => Promise<void>) | null;
  private readonly _onOpenWindow: ((target: VenireWindowTarget) => Promise<void>) | null;
  private readonly _onCloseWindow: ((target: VenireWindowTarget) => Promise<void>) | null;
  private readonly _onPinShortcut: ((moduleId: string) => Promise<boolean>) | null;
  private readonly _listeners = new Set<() => void>();
  private _openTargets = new Map<string, VenireWindowTarget>();
  private _openModuleIds = new Set<string>();

  constructor(opts: VenireWindowServiceOptions) {
    this.mode = opts.mode;
    this._onOpenModuleWindow = opts.onOpenModuleWindow;
    this._onCloseModuleWindow = opts.onCloseModuleWindow ?? null;
    this._onOpenWindow = opts.onOpenWindow ?? null;
    this._onCloseWindow = opts.onCloseWindow ?? null;
    this._onPinShortcut = opts.onPinShortcut ?? null;
    if (opts.initialOpenModuleIds) {
      for (const id of opts.initialOpenModuleIds) {
        const target = new VenireWindowTarget({ moduleId: id });
        this._openTargets.set(target.key, target);
        this._openModuleIds.add(id);
      }
    }
  }

  get supportsIndependentWindows(): boolean { return this.mode !== VenireWindowMode.singleWindow; }
  get supportsWindowInstances(): boolean { return this.mode === VenireWindowMode.desktopMultiWindow; }
  get supportsPinnedShortcuts(): boolean { return this.mode === VenireWindowMode.androidMultiTask; }
  get openModuleIds(): ReadonlySet<string> { return new Set(this._openModuleIds); }
  get openWindowTargets(): ReadonlySet<VenireWindowTarget> { return new Set(this._openTargets.values()); }
  isWindowOpen(moduleId: string): boolean { return this.isWindowTargetOpen(new VenireWindowTarget({ moduleId })); }
  isWindowTargetOpen(target: VenireWindowTarget): boolean { return this._openTargets.has(target.key); }
  async openModuleWindow(moduleId: string): Promise<void> { await this._onOpenModuleWindow(moduleId); }
  async openWindow(target: VenireWindowTarget): Promise<void> {
    if (this._onOpenWindow) await this._onOpenWindow(target);
    else await this._onOpenModuleWindow(target.moduleId);
  }
  async closeModuleWindow(moduleId: string): Promise<void> { await this._onCloseModuleWindow?.(moduleId); }
  async closeWindow(target: VenireWindowTarget): Promise<void> {
    if (this._onCloseWindow) await this._onCloseWindow(target);
    else await this._onCloseModuleWindow?.(target.moduleId);
  }
  async pinModuleShortcut(moduleId: string): Promise<boolean> { return this._onPinShortcut ? this._onPinShortcut(moduleId) : false; }

  updateOpenModules(ids: Iterable<string>): void {
    const nextIds = new Set(ids);
    const nextTargets = new Map<string, VenireWindowTarget>();
    for (const id of nextIds) { const t = new VenireWindowTarget({ moduleId: id }); nextTargets.set(t.key, t); }
    if (sameStringSet(this._openModuleIds, nextIds) && sameStringSet(new Set(this._openTargets.keys()), new Set(nextTargets.keys()))) return;
    this._openTargets = nextTargets;
    this._openModuleIds = nextIds;
    this.notifyListeners();
  }

  updateOpenWindows(targets: Iterable<VenireWindowTarget>): void {
    const nextTargets = new Map<string, VenireWindowTarget>();
    const nextIds = new Set<string>();
    for (const t of targets) { nextTargets.set(t.key, t); nextIds.add(t.moduleId); }
    if (sameStringSet(new Set(this._openTargets.keys()), new Set(nextTargets.keys())) && sameStringSet(this._openModuleIds, nextIds)) return;
    this._openTargets = nextTargets;
    this._openModuleIds = nextIds;
    this.notifyListeners();
  }

  addListener(listener: () => void): void { this._listeners.add(listener); }
  removeListener(listener: () => void): void { this._listeners.delete(listener); }
  notifyListeners(): void { for (const l of this._listeners) l(); }
  dispose(): void { this._listeners.clear(); }
}
