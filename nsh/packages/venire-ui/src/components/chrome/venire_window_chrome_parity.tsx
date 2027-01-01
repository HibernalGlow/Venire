/**
 * 1:1 Flutter -> NSH parity port of `flutter/packages/venire_window_chrome/lib/src/`:
 * - `rust/api.dart` (`WindowMaterial`, window material adapter contract — zero FRB glue)
 * - `venire_title_bar_drag_area.dart` (`VenireTitleBarDragArea`, `VenireTrafficLightsSpacer`)
 * - `venire_window_chrome.dart` (`VenireWindowChrome`)
 * - `venire_window_chrome_host.dart` (`VenireWindowChromeHost`)
 * - `venire_window_chrome_scope.dart` (`VenireWindowChromeScope`)
 *
 * Host native window operations are decoupled behind `VenireWindowChromeAdapter`
 * and `VenireWindowHandle` so Rust/nshm/platform shells can inject real handles
 * without pulling in Flutter or `flutter_rust_bridge` glue.
 */

import {
  computed,
  context,
  effect,
  signal,
  View,
  type Accessor,
  type JSX,
} from "nsh";

// ---------------------------------------------------------------------------
// Platform & Title Bar Style helpers (from `venire_title_bar_style.dart` &
// `venire_window_chrome_metrics.dart`)
// ---------------------------------------------------------------------------

export type VenireTargetPlatform =
  | "macos"
  | "windows"
  | "linux"
  | "ios"
  | "android"
  | "web";

export type VenireTitleBarStyle = "native" | "transparent" | "fused";

export type VenireWindowBrightness = "light" | "dark";

export interface VenireSize {
  readonly width: number;
  readonly height: number;
}

export const VENIRE_ZERO_SIZE: VenireSize = { width: 0, height: 0 };

/** Matches `VenireWindowChromeMetrics` in `venire_window_chrome_metrics.dart`. */
export const VenireWindowChromeMetrics = {
  /** macOS traffic lights / Windows caption button bar height. */
  titleBarHeight: 32,
  /** macOS traffic lights horizontal span (matches FlClash `Size(78, 32)`). */
  trafficLightsWidth: 78,
  /** Traffic lights safe-area rectangle. */
  trafficLightsArea: { width: 78, height: 32 } as VenireSize,
  /** Windows 11 single caption button width. */
  captionButtonWidth: 46,
  /** Content top inset for fused/transparent title bars on desktop. */
  topInsetFor(
    platform: VenireTargetPlatform,
    reserveTrafficLights: boolean,
  ): number {
    if (!reserveTrafficLights) return 0;
    return platform === "macos" ? 32 : 0;
  },
} as const;

export function hidesNativeTitleBar(style: VenireTitleBarStyle): boolean {
  return style !== "native";
}

export function contentUnderTitleBar(style: VenireTitleBarStyle): boolean {
  return style === "fused";
}

export function reservesTrafficLightInset(style: VenireTitleBarStyle): boolean {
  return style !== "native";
}

export function resolveVenireTitleBarStyle(
  transparent: boolean,
  fused: boolean,
): VenireTitleBarStyle {
  if (!transparent) return "native";
  return fused ? "fused" : "transparent";
}

export function splitVenireTitleBarStyle(style: VenireTitleBarStyle): {
  readonly transparent: boolean;
  readonly fused: boolean;
} {
  switch (style) {
    case "native":
      return { transparent: false, fused: false };
    case "transparent":
      return { transparent: true, fused: false };
    case "fused":
      return { transparent: true, fused: true };
  }
}

export function detectVenireTargetPlatform(): VenireTargetPlatform {
  const g = globalThis as {
    readonly process?: { readonly platform?: string };
    readonly navigator?: { readonly platform?: string; readonly userAgent?: string };
  };
  const nodePlatform = g.process?.platform;
  if (nodePlatform === "darwin") return "macos";
  if (nodePlatform === "win32") return "windows";
  if (nodePlatform === "linux") return "linux";

  const navPlatform = (g.navigator?.platform ?? "").toLowerCase();
  const ua = (g.navigator?.userAgent ?? "").toLowerCase();
  if (navPlatform.includes("mac") || ua.includes("mac os")) return "macos";
  if (navPlatform.includes("win") || ua.includes("windows")) return "windows";
  if (ua.includes("android")) return "android";
  if (ua.includes("iphone") || ua.includes("ipad")) return "ios";
  if (navPlatform.includes("linux")) return "linux";
  return "web";
}

export function isVenireWindowChromeSupported(
  platform: VenireTargetPlatform = detectVenireTargetPlatform(),
): boolean {
  return platform === "macos" || platform === "windows" || platform === "linux";
}

export function isVenireWindowMaterialSupported(
  platform: VenireTargetPlatform = detectVenireTargetPlatform(),
): boolean {
  return platform === "macos" || platform === "windows";
}

// ---------------------------------------------------------------------------
// 1. WindowMaterial (1:1 from `rust/api.dart`, zero FRB glue)
// ---------------------------------------------------------------------------

/** Native desktop window material effect (`rust/api.dart: enum WindowMaterial`). */
export enum WindowMaterial {
  none = "none",
  blur = "blur",
  mica = "mica",
  glass = "glass",
}

// ---------------------------------------------------------------------------
// Host Window & Material Adapter Contracts (replaces `window_manager` & FRB)
// ---------------------------------------------------------------------------

export interface VenireWindowHandle {
  readonly nativeNumber: number;
  titleBarStyle: "normal" | "hidden";
  isWindowControlButtonsVisible: boolean;
  backgroundColor: number;
  hasShadow: boolean;
  startDragging(): void | Promise<void>;
  performTitleBarDoubleClick(): void | Promise<void>;
}

export interface VenireWindowChromeAdapter {
  readonly platform?: VenireTargetPlatform;
  getCurrentWindow(): VenireWindowHandle | null;
  getAllWindows(): readonly VenireWindowHandle[];
  initMaterialLibrary?(): Promise<boolean>;
  supportedWindowMaterials?(windowId: number): Promise<readonly WindowMaterial[]>;
  applyWindowMaterial?(args: {
    readonly windowId: number;
    readonly effect: WindowMaterial;
    readonly tintArgb: number;
    readonly dark: boolean;
  }): Promise<void>;
}

/** Parse `#RRGGBB` / `#AARRGGBB` / numeric ARGB color to 32-bit unsigned int. */
export function parseTintArgb(tint: string | number): number {
  if (typeof tint === "number") return tint >>> 0;
  const trimmed = tint.trim();
  if (!trimmed.startsWith("#")) return 0x00000000;
  const hex = trimmed.slice(1);
  if (hex.length === 6) {
    return (0xff000000 | parseInt(hex, 16)) >>> 0;
  }
  if (hex.length === 8) {
    return parseInt(hex, 16) >>> 0;
  }
  return 0x00000000;
}

// ---------------------------------------------------------------------------
// 2. VenireWindowChrome (1:1 from `venire_window_chrome.dart`)
// ---------------------------------------------------------------------------

export interface VenireApplySidebarMaterialOptions {
  readonly enabled: boolean;
  readonly tint: string | number;
  readonly brightness: VenireWindowBrightness;
  readonly window?: VenireWindowHandle | null;
  readonly platform?: VenireTargetPlatform;
}

export interface VenireApplyStyleOptions {
  readonly window?: VenireWindowHandle | null;
  readonly platform?: VenireTargetPlatform;
}

/**
 * Applies `VenireTitleBarStyle` and native sidebar materials to a host window.
 * Non-desktop platforms safely no-op and return `false`.
 */
export class VenireWindowChrome {
  private static _adapter: VenireWindowChromeAdapter | null = null;
  private static _materialInitialized = false;
  private static _materialInitPromise: Promise<boolean> | null = null;

  private constructor() {}

  static setAdapter(adapter: VenireWindowChromeAdapter | null): void {
    VenireWindowChrome._adapter = adapter;
    VenireWindowChrome._materialInitialized = false;
    VenireWindowChrome._materialInitPromise = null;
  }

  static getAdapter(): VenireWindowChromeAdapter | null {
    return VenireWindowChrome._adapter;
  }

  static getPlatform(): VenireTargetPlatform {
    return VenireWindowChrome._adapter?.platform ?? detectVenireTargetPlatform();
  }

  /** Lazily initializes the injected window material backend. */
  static ensureMaterialInitialized(
    platform: VenireTargetPlatform = VenireWindowChrome.getPlatform(),
  ): Promise<boolean> {
    if (!isVenireWindowMaterialSupported(platform)) {
      return Promise.resolve(false);
    }
    if (VenireWindowChrome._materialInitialized) {
      return Promise.resolve(true);
    }
    const initFn = VenireWindowChrome._adapter?.initMaterialLibrary;
    if (!initFn) {
      return Promise.resolve(false);
    }
    if (!VenireWindowChrome._materialInitPromise) {
      VenireWindowChrome._materialInitPromise = initFn()
        .then((ok) => {
          VenireWindowChrome._materialInitialized = ok;
          if (!ok) VenireWindowChrome._materialInitPromise = null;
          return ok;
        })
        .catch(() => {
          VenireWindowChrome._materialInitPromise = null;
          return false;
        });
    }
    return VenireWindowChrome._materialInitPromise;
  }

  /** Applies FlClash-style native window material; returns `false` on failure. */
  static async applySidebarMaterial(
    options: VenireApplySidebarMaterialOptions,
  ): Promise<boolean> {
    const platform = options.platform ?? VenireWindowChrome.getPlatform();
    if (!isVenireWindowMaterialSupported(platform)) return false;

    const adapter = VenireWindowChrome._adapter;
    const target = options.window ?? VenireWindowChrome._currentWindow();
    if (!adapter || !target) return false;
    if (!adapter.supportedWindowMaterials || !adapter.applyWindowMaterial) {
      return false;
    }

    const ready = await VenireWindowChrome.ensureMaterialInitialized(platform);
    if (!ready) return false;

    try {
      const supported = await adapter.supportedWindowMaterials(target.nativeNumber);
      const preferred: readonly WindowMaterial[] =
        platform === "macos"
          ? [WindowMaterial.glass, WindowMaterial.blur]
          : [WindowMaterial.mica, WindowMaterial.blur];

      const chosen = options.enabled
        ? preferred.find((m) => supported.includes(m)) ?? WindowMaterial.none
        : WindowMaterial.none;

      await adapter.applyWindowMaterial({
        windowId: target.nativeNumber,
        effect: chosen,
        tintArgb: parseTintArgb(options.tint),
        dark: options.brightness === "dark",
      });

      return options.enabled ? chosen !== WindowMaterial.none : true;
    } catch {
      return false;
    }
  }

  /** Applies `VenireTitleBarStyle` to the target or current window. */
  static async apply(
    style: VenireTitleBarStyle,
    options?: VenireApplyStyleOptions,
  ): Promise<void> {
    const platform = options?.platform ?? VenireWindowChrome.getPlatform();
    if (!isVenireWindowChromeSupported(platform)) return;

    const target = options?.window ?? VenireWindowChrome._currentWindow();
    if (!target) return;

    const hides = hidesNativeTitleBar(style);
    target.titleBarStyle = hides ? "hidden" : "normal";
    target.isWindowControlButtonsVisible = true;

    if (hides) {
      target.backgroundColor = 0x00000000;
      target.hasShadow = true;
    }
  }

  /** Whether the host window currently hides its native title bar. */
  static isNativeTitleBarHidden(options?: VenireApplyStyleOptions): boolean {
    const platform = options?.platform ?? VenireWindowChrome.getPlatform();
    if (!isVenireWindowChromeSupported(platform)) return false;
    const target = options?.window ?? VenireWindowChrome._currentWindow();
    if (!target) return false;
    return target.titleBarStyle === "hidden";
  }

  private static _currentWindow(): VenireWindowHandle | null {
    try {
      return VenireWindowChrome._adapter?.getCurrentWindow() ?? null;
    } catch {
      return null;
    }
  }
}

// ---------------------------------------------------------------------------
// 3. VenireWindowChromeScope (1:1 from `venire_window_chrome_scope.dart`)
// ---------------------------------------------------------------------------

export type TitlebarGestureRegion = "title_bar" | "tab_strip" | "content" | "control";
export type TitlebarGestureAction = "move" | "double_click" | "keep_click" | "menu";

export interface TitlebarGestureView {
  readonly claimed_press_id: number | null;
  readonly awaiting_second_tap: boolean;
  readonly last_tap_time_ms: number | null;
  readonly action: TitlebarGestureAction | null;
  readonly action_count: number;
}

export interface TitlebarGestureSnapshot {
  readonly revision: number;
  readonly data: TitlebarGestureView;
}

export interface TitlebarGestureBridge {
  create(): number;
  dispose(handle: number): void;
  dispatch(handle: number, requestJson: string): string;
}

export interface VenireWindowChromeScopeData {
  readonly style: VenireTitleBarStyle;
  readonly topInset: number;
  readonly trafficLightsArea: VenireSize;
  readonly sidebarMaterialEnabled: boolean;
  readonly contentUnderTitleBar: boolean;
  readonly needsTopInset: boolean;
  readonly onStyleChanged?: (style: VenireTitleBarStyle) => Promise<void> | void;
  readonly resolveWindow?: () => VenireWindowHandle | null;
  readonly gestureBridge?: TitlebarGestureBridge;
  readonly gestureHandle?: number;
}

const DEFAULT_SCOPE_DATA: VenireWindowChromeScopeData = {
  style: "native",
  topInset: 0,
  trafficLightsArea: VENIRE_ZERO_SIZE,
  sidebarMaterialEnabled: false,
  contentUnderTitleBar: false,
  needsTopInset: false,
};

export const VenireWindowChromeContext = context<Accessor<VenireWindowChromeScopeData>>(
  () => DEFAULT_SCOPE_DATA,
);

// Put the flag on an ancestor of the hit view. NSH gives interactive
// children priority over the title background on both desktop renderers.
export function VenireDesktopTitleRow(props: { children?: JSX.Element }) {
  const chrome = VenireWindowChromeContext();
  return (
    <View desktop={chrome().contentUnderTitleBar ? { windowDrag: true } : undefined}
      style={{ width: "100%", flexShrink: 0 }}>
      {props.children}
    </View>
  );
}

export interface VenireWindowChromeScopeProps {
  readonly style: VenireTitleBarStyle;
  readonly topInset: number;
  readonly trafficLightsArea: VenireSize;
  readonly sidebarMaterialEnabled?: boolean;
  readonly onStyleChanged?: (style: VenireTitleBarStyle) => Promise<void> | void;
  readonly resolveWindow?: () => VenireWindowHandle | null;
  readonly gestureBridge?: TitlebarGestureBridge;
  readonly gestureHandle?: number;
  readonly children?: JSX.Element;
}

function VenireWindowChromeScopeBase(props: VenireWindowChromeScopeProps) {
  const value = computed<VenireWindowChromeScopeData>(() => ({
    style: props.style,
    topInset: props.topInset,
    trafficLightsArea: props.trafficLightsArea,
    sidebarMaterialEnabled: props.sidebarMaterialEnabled ?? false,
    contentUnderTitleBar: contentUnderTitleBar(props.style),
    needsTopInset: props.topInset > 0,
    onStyleChanged: props.onStyleChanged,
    resolveWindow: props.resolveWindow,
    gestureBridge: props.gestureBridge,
    gestureHandle: props.gestureHandle,
  }));

  return (
    <VenireWindowChromeContext.Provider value={value}>
      {props.children}
    </VenireWindowChromeContext.Provider>
  );
}

function readScope(): VenireWindowChromeScopeData {
  try {
    return VenireWindowChromeContext()();
  } catch {
    return DEFAULT_SCOPE_DATA;
  }
}

export const VenireWindowChromeScope = Object.assign(VenireWindowChromeScopeBase, {
  Context: VenireWindowChromeContext,
  maybeOf(): VenireWindowChromeScopeData | null {
    try {
      return VenireWindowChromeContext()();
    } catch {
      return null;
    }
  },
  sidebarMaterialEnabledOf(): boolean {
    return readScope().sidebarMaterialEnabled;
  },
  topInsetOf(): number {
    return readScope().topInset;
  },
  trafficLightsAreaOf(): VenireSize {
    return readScope().trafficLightsArea;
  },
  fusesIntoSidebarOf(): boolean {
    const scope = readScope();
    return scope.topInset > 0 && scope.contentUnderTitleBar;
  },
  sidebarTrafficLightsAreaOf(): VenireSize {
    const scope = readScope();
    return scope.topInset > 0 && scope.contentUnderTitleBar
      ? scope.trafficLightsArea
      : VENIRE_ZERO_SIZE;
  },
  styleOf(): VenireTitleBarStyle {
    return readScope().style;
  },
  async setStyleOf(style: VenireTitleBarStyle): Promise<void> {
    const scope = readScope();
    if (scope.onStyleChanged) {
      await scope.onStyleChanged(style);
      return;
    }
    await VenireWindowChrome.apply(style);
  },
});

export interface BuildVenireWindowChromeScopeOptions {
  readonly style: VenireTitleBarStyle;
  readonly platform: VenireTargetPlatform;
  readonly sidebarMaterialEnabled?: boolean;
  readonly onStyleChanged?: (style: VenireTitleBarStyle) => Promise<void> | void;
  readonly resolveWindow?: () => VenireWindowHandle | null;
  readonly children?: JSX.Element;
}

/** Computes platform/style geometry and wraps children in `VenireWindowChromeScope`. */
export function buildVenireWindowChromeScope(
  options: BuildVenireWindowChromeScopeOptions,
) {
  const reserve = reservesTrafficLightInset(options.style);
  const topInset = VenireWindowChromeMetrics.topInsetFor(options.platform, reserve);
  const trafficLightsArea =
    topInset > 0 ? VenireWindowChromeMetrics.trafficLightsArea : VENIRE_ZERO_SIZE;
  return (
    <VenireWindowChromeScope
      style={options.style}
      topInset={topInset}
      trafficLightsArea={trafficLightsArea}
      sidebarMaterialEnabled={options.sidebarMaterialEnabled ?? false}
      onStyleChanged={options.onStyleChanged}
      resolveWindow={options.resolveWindow}
    >
      {options.children}
    </VenireWindowChromeScope>
  );
}

// ---------------------------------------------------------------------------
// 4. VenireWindowChromeHost (1:1 from `venire_window_chrome_host.dart`)
// ---------------------------------------------------------------------------

export interface VenireWindowChromeHostProps {
  readonly style: VenireTitleBarStyle;
  readonly applyToWindow?: boolean;
  readonly windowNumberForView?: () => Promise<number | null>;
  readonly sidebarMaterialEnabled?: boolean;
  readonly sidebarMaterialTint?: string | number;
  readonly brightness?: VenireWindowBrightness;
  readonly platform?: VenireTargetPlatform;
  readonly children?: JSX.Element;
}

/**
 * Applies `VenireTitleBarStyle` and optional native sidebar material to the
 * host window (coalesced on microtasks) and propagates geometry via
 * `VenireWindowChromeScope`.
 */
export function VenireWindowChromeHost(props: VenireWindowChromeHostProps) {
  const currentStyle = signal<VenireTitleBarStyle>(props.style);
  let resolvedWindow: VenireWindowHandle | null = null;
  let pendingResolve: Promise<VenireWindowHandle | null> | null = null;
  let materialRequested = false;
  let applyScheduled = false;
  let materialScheduled = false;

  const effectivePlatform = () =>
    props.platform ?? VenireWindowChrome.getPlatform();
  const shouldApply = () => props.applyToWindow !== false;

  const resolveWindowAsync = async (): Promise<VenireWindowHandle | null> => {
    if (resolvedWindow) return resolvedWindow;
    const resolver = props.windowNumberForView;
    if (!resolver) return null;
    if (!pendingResolve) {
      pendingResolve = (async () => {
        const number = await resolver();
        if (number === null) return null;
        const all = VenireWindowChrome.getAdapter()?.getAllWindows() ?? [];
        const match = all.find((w) => w.nativeNumber === number) ?? null;
        resolvedWindow = match;
        return match;
      })();
    }
    const target = await pendingResolve;
    if (!target) pendingResolve = null;
    return target;
  };

  const applyStyleAsync = async (targetStyle: VenireTitleBarStyle): Promise<void> => {
    if (!shouldApply()) return;
    try {
      const target = await resolveWindowAsync();
      if (props.windowNumberForView && !target) return;
      await VenireWindowChrome.apply(targetStyle, {
        window: target,
        platform: effectivePlatform(),
      });
    } catch {
      // Window not ready yet; skip without blocking UI.
    }
  };

  const scheduleApply = () => {
    if (!shouldApply() || applyScheduled) return;
    applyScheduled = true;
    queueMicrotask(() => {
      applyScheduled = false;
      if (!shouldApply()) return;
      void applyStyleAsync(currentStyle());
    });
  };

  const scheduleMaterialApply = () => {
    if (!shouldApply() || materialScheduled) return;
    materialScheduled = true;
    queueMicrotask(async () => {
      materialScheduled = false;
      if (!shouldApply()) return;
      const enabled = props.sidebarMaterialEnabled ?? false;
      if (!enabled && !materialRequested) return;
      const target = await resolveWindowAsync();
      if (props.windowNumberForView && !target) return;
      materialRequested = enabled;
      await VenireWindowChrome.applySidebarMaterial({
        window: target,
        enabled,
        tint: props.sidebarMaterialTint ?? 0x00000000,
        brightness: props.brightness ?? "light",
        platform: effectivePlatform(),
      });
    });
  };

  const handleStyleChanged = async (next: VenireTitleBarStyle): Promise<void> => {
    if (currentStyle() !== next) {
      currentStyle.set(next);
    }
    await applyStyleAsync(next);
  };

  effect(() => {
    currentStyle.set(props.style);
    if (shouldApply()) {
      scheduleApply();
    }
  });

  effect(() => {
    const _enabled = props.sidebarMaterialEnabled ?? false;
    const _tint = props.sidebarMaterialTint ?? 0x00000000;
    const _brightness = props.brightness ?? "light";
    if (_enabled || materialRequested) {
      scheduleMaterialApply();
    }
  });

  const platform = effectivePlatform();
  const reserve = () => reservesTrafficLightInset(currentStyle());
  const topInset = () => VenireWindowChromeMetrics.topInsetFor(platform, reserve());
  const trafficLightsArea = () =>
    topInset() > 0 ? VenireWindowChromeMetrics.trafficLightsArea : VENIRE_ZERO_SIZE;

  return (
    <VenireWindowChromeScope
      style={currentStyle()}
      topInset={topInset()}
      trafficLightsArea={trafficLightsArea()}
      sidebarMaterialEnabled={
        (props.sidebarMaterialEnabled ?? false) &&
        isVenireWindowMaterialSupported(platform)
      }
      onStyleChanged={handleStyleChanged}
      resolveWindow={props.windowNumberForView ? () => resolvedWindow : undefined}
    >
      {props.children}
    </VenireWindowChromeScope>
  );
}

// ---------------------------------------------------------------------------
// 5 & 6. VenireTitleBarDragArea & VenireTrafficLightsSpacer
// (1:1 from `venire_title_bar_drag_area.dart`, state machine in Rust Core)
// ---------------------------------------------------------------------------

export interface VenireTitleBarDragAreaProps {
  readonly window?: VenireWindowHandle | null;
  readonly enabled?: boolean;
  readonly doubleTapEnabled?: boolean;
  readonly region?: TitlebarGestureRegion;
  readonly platform?: VenireTargetPlatform;
  readonly gestureBridge?: TitlebarGestureBridge;
  readonly gestureHandle?: number;
  readonly resolvePressId?: () => number;
  readonly onDragStart?: () => void;
  readonly onDoubleTap?: () => void;
  readonly children?: JSX.Element;
}

let nextSyntheticPressId = 1;

/**
 * Dispatch a single titlebar press through the Rust Crux `titlebar_gesture`
 * slice. Zero duplicate state lives in TSX.
 */
export function dispatchTitlebarPress(args: {
  readonly bridge: TitlebarGestureBridge;
  readonly handle: number;
  readonly pressId: number;
  readonly x: number;
  readonly y: number;
  readonly timeMs: number;
  readonly primary?: boolean;
  readonly region?: TitlebarGestureRegion;
  readonly doubleTapEnabled?: boolean;
}): TitlebarGestureSnapshot | null {
  const raw = args.bridge.dispatch(
    args.handle,
    JSON.stringify({
      op: "direct_press",
      press_id: args.pressId,
      x: args.x,
      y: args.y,
      time_ms: args.timeMs,
      primary: args.primary !== false,
      region: args.region ?? "title_bar",
      double_tap_enabled: args.doubleTapEnabled !== false,
    }),
  );
  if (!raw) return null;
  try {
    return JSON.parse(raw) as TitlebarGestureSnapshot;
  } catch {
    return null;
  }
}

/**
 * Draggable title bar region for transparent/fused desktop window styles.
 * All double-tap timing, slop, and cross-region deduplication live in Rust
 * Core (`core/venire_state_core/src/domain/titlebar_gesture.rs`).
 * Passes through cleanly on non-desktop platforms or when disabled.
 */
export function VenireTitleBarDragArea(props: VenireTitleBarDragAreaProps) {
  const enabled = props.enabled !== false;
  const doubleTapEnabled = props.doubleTapEnabled !== false;
  const platform = props.platform ?? VenireWindowChrome.getPlatform();
  const supported = isVenireWindowChromeSupported(platform);

  if (!enabled || !supported) {
    return <View style={{ width: "100%" }}>{props.children}</View>;
  }

  const resolveWindow = (): VenireWindowHandle | null => {
    if (props.window) return props.window;
    const scoped = VenireWindowChromeScope.maybeOf()?.resolveWindow;
    if (scoped) return scoped();
    try {
      return VenireWindowChrome.getAdapter()?.getCurrentWindow() ?? null;
    } catch {
      return null;
    }
  };

  const handlePress = () => {
    const scope = VenireWindowChromeScope.maybeOf();
    const bridge = props.gestureBridge ?? scope?.gestureBridge;
    const handle = props.gestureHandle ?? scope?.gestureHandle;
    if (!bridge || handle === undefined) {
      if (props.onDragStart) {
        props.onDragStart();
      } else {
        void resolveWindow()?.startDragging();
      }
      return;
    }

    const pressId = props.resolvePressId ? props.resolvePressId() : nextSyntheticPressId++;
    const snap = dispatchTitlebarPress({
      bridge,
      handle,
      pressId,
      x: 0,
      y: 0,
      timeMs: Date.now(),
      primary: true,
      region: props.region ?? "title_bar",
      doubleTapEnabled,
    });
    const action = snap?.data.action;
    if (action === "move") {
      if (props.onDragStart) {
        props.onDragStart();
      } else {
        void resolveWindow()?.startDragging();
      }
    } else if (action === "double_click") {
      if (props.onDoubleTap) {
        props.onDoubleTap();
      } else {
        void resolveWindow()?.performTitleBarDoubleClick();
      }
    }
  };

  return (
    <View
      role="button"
      accessibilityLabel="窗口标题栏拖拽区"
      onPress={handlePress}
      style={{ width: "100%" }}
    >
      {props.children}
    </View>
  );
}

export interface VenireTrafficLightsSpacerProps {
  readonly height: number;
  readonly window?: VenireWindowHandle | null;
  readonly platform?: VenireTargetPlatform;
  readonly children?: JSX.Element;
}

/**
 * Top spacer reserving room for macOS traffic lights under transparent/fused
 * title bars, doubling as a draggable title bar area.
 */
export function VenireTrafficLightsSpacer(props: VenireTrafficLightsSpacerProps) {
  if (props.height <= 0) return null;

  return (
    <VenireTitleBarDragArea window={props.window} platform={props.platform}>
      <View
        style={{
          height: props.height,
          width: "100%",
        }}
      >
        {props.children}
      </View>
    </VenireTitleBarDragArea>
  );
}
