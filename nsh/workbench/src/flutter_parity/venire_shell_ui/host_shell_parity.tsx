/**
 * Flutter -> NSH 1:1 parity for `packages/venire_shell_ui`:
 * - `venire_shell_controller.dart`: `VenireShellController`, `VenireShellScope`
 * - `venire_host_settings.dart`: `VenireHostSettings`
 * - `venire_host_themes.dart`: `VenireHostThemes`
 * - `venire_host_shell.dart`: `VenireApp`, `VenireHostShell`, `VenireWindowPane`, `VenireEmbeddedModuleHost`
 * - `ui_module.dart`: `VenireUiModule` (+ companion contracts), `VenireSharedWebDavCredentials`
 */
import { View, Text, context, signal, effect, token, type JSX, type ViewStyle } from "nsh";

export type ModuleStatus = "dormant" | "initializing" | "ready" | "failed";
export type ThemeMode = "system" | "light" | "dark";
export type VenireMotionTier = "off" | "calm" | "rich";
export type VenireRefreshStyle = "auto" | "material" | "cupertino";
export type VenireWindowMode = "singleWindow" | "desktopMultiWindow" | "androidMultiTask";

export enum VenirePalettePreset {
  system = "system",
  ptiloSage = "ptiloSage",
  rossiSlate = "rossiSlate",
  energy = "energy",
}

const PALETTE_PRESET_ORDER: readonly VenirePalettePreset[] = [
  VenirePalettePreset.system,
  VenirePalettePreset.ptiloSage,
  VenirePalettePreset.rossiSlate,
  VenirePalettePreset.energy,
];

export const EXPRESSIVE_THEME_PACK_ID = "expressive";
export const ENERGY_THEME_PACK_ID = "energy";

export interface VenireModuleDescriptor { readonly id: string; readonly displayName: string; }
export interface CapabilityRequest { readonly name: string; readonly payload?: unknown; }
export interface CapabilityResult { readonly handled: boolean; readonly message?: string; readonly data?: unknown; }
export interface CapabilityDispatcher { dispatch(request: CapabilityRequest): Promise<CapabilityResult>; }
export interface VenireWindowTarget { readonly moduleId: string; readonly instanceId?: string | null; }

export interface VenireColorScheme {
  readonly brightness: "light" | "dark";
  readonly primary: string; readonly onPrimary: string;
  readonly secondary: string; readonly onSecondary: string;
  readonly background: string; readonly onBackground: string;
  readonly card: string; readonly onCard: string;
  readonly muted: string; readonly onMuted: string;
  readonly border: string; readonly destructive: string;
}

export interface VenireColorSchemes { readonly light: VenireColorScheme; readonly dark: VenireColorScheme; }
export interface VenireThemeData {
  readonly brightness: "light" | "dark";
  readonly themePackId: string;
  readonly preset: VenirePalettePreset;
  readonly amoledBlack: boolean;
  readonly colorScheme: VenireColorScheme;
}

export interface VenireUiModule {
  readonly descriptor: VenireModuleDescriptor;
  readonly icon: string;
  initialize?(): Promise<void> | void;
  dispose?(): Promise<void> | void;
  handleCapability?(request: CapabilityRequest): Promise<CapabilityResult>;
  buildWorkspace(dispatcher: CapabilityDispatcher): JSX.Element;
}

export interface VenireWindowedUiModule extends VenireUiModule {
  buildWindowWorkspace(dispatcher: CapabilityDispatcher, target: VenireWindowTarget): JSX.Element;
}
export interface VenireEmbeddedPanelModule extends VenireUiModule {
  buildEmbeddedPanel(dispatcher: CapabilityDispatcher): JSX.Element;
}
export interface VenireEmbeddedImageReaderProvider extends VenireUiModule {
  cacheImageReaderPalette(options: {
    colorScheme?: VenireColorScheme; lightScheme?: VenireColorScheme; darkScheme?: VenireColorScheme; themeMode?: ThemeMode;
  }): void;
  buildImageReader(request: unknown, options?: { colorScheme?: VenireColorScheme }): JSX.Element | null;
  buildImageReaderSettings(options?: { consumerModuleId?: string }): JSX.Element | null;
}
export interface VenireEmbeddedNovelReaderProvider extends VenireUiModule {
  buildNovelReader(request: unknown): JSX.Element | null;
  buildNovelReaderSettings(): JSX.Element | null;
}

/** 跨模块共享的 WebDAV 账户凭据快照（保留调用方独立远端同步路径）。 */
export class VenireSharedWebDavCredentials {
  readonly sourceModuleId: string;
  readonly sourceDisplayName: string;
  readonly host: string;
  readonly username: string;
  readonly password: string;
  constructor(options: {
    sourceModuleId: string; sourceDisplayName: string; host: string; username: string; password: string;
  }) {
    this.sourceModuleId = options.sourceModuleId;
    this.sourceDisplayName = options.sourceDisplayName;
    this.host = options.host;
    this.username = options.username;
    this.password = options.password;
  }
  get isConfigured(): boolean { return this.host.trim().length > 0; }
}

export interface VenireWebDavAccountProvider extends VenireUiModule {
  readSharedWebDavAccount(): VenireSharedWebDavCredentials | null;
}

function isWindowedModule(mod: VenireUiModule): mod is VenireWindowedUiModule {
  return typeof (mod as Partial<VenireWindowedUiModule>).buildWindowWorkspace === "function";
}
function isEmbeddedPanelModule(mod: VenireUiModule): mod is VenireEmbeddedPanelModule {
  return typeof (mod as Partial<VenireEmbeddedPanelModule>).buildEmbeddedPanel === "function";
}

export class VenireWindowService {
  readonly mode: VenireWindowMode;
  private readonly _onOpenModuleWindow: (moduleId: string) => Promise<void>;
  private readonly _onCloseModuleWindow?: (moduleId: string) => Promise<void>;
  private readonly _onOpenWindow?: (target: VenireWindowTarget) => Promise<void>;
  private readonly _onCloseWindow?: (target: VenireWindowTarget) => Promise<void>;
  private _openModuleIds: Set<string>;
  private readonly _listeners = new Set<() => void>();

  constructor(options: {
    mode: VenireWindowMode;
    onOpenModuleWindow: (moduleId: string) => Promise<void>;
    onCloseModuleWindow?: (moduleId: string) => Promise<void>;
    onOpenWindow?: (target: VenireWindowTarget) => Promise<void>;
    onCloseWindow?: (target: VenireWindowTarget) => Promise<void>;
    initialOpenModuleIds?: readonly string[];
  }) {
    this.mode = options.mode;
    this._onOpenModuleWindow = options.onOpenModuleWindow;
    this._onCloseModuleWindow = options.onCloseModuleWindow;
    this._onOpenWindow = options.onOpenWindow;
    this._onCloseWindow = options.onCloseWindow;
    this._openModuleIds = new Set(options.initialOpenModuleIds ?? []);
  }

  static android(options: {
    currentModuleId: string;
    fallbackSwitch?: (moduleId: string) => Promise<void>;
  }): VenireWindowService {
    return new VenireWindowService({
      mode: "androidMultiTask",
      initialOpenModuleIds: [options.currentModuleId],
      onOpenModuleWindow: async (moduleId) => { await options.fallbackSwitch?.(moduleId); },
    });
  }

  get supportsIndependentWindows(): boolean { return this.mode !== "singleWindow"; }
  get supportsWindowInstances(): boolean { return this.mode === "desktopMultiWindow"; }
  get supportsPinnedShortcuts(): boolean { return this.mode === "androidMultiTask"; }
  get openModuleIds(): ReadonlySet<string> { return new Set(this._openModuleIds); }
  addListener(listener: () => void): () => void { this._listeners.add(listener); return () => { this._listeners.delete(listener); }; }
  async openModuleWindow(moduleId: string): Promise<void> { await this._onOpenModuleWindow(moduleId); }
  async openWindow(target: VenireWindowTarget): Promise<void> {
    if (this._onOpenWindow) { await this._onOpenWindow(target); return; }
    await this._onOpenModuleWindow(target.moduleId);
  }
  async closeModuleWindow(moduleId: string): Promise<void> { await this._onCloseModuleWindow?.(moduleId); }
  async closeWindow(target: VenireWindowTarget): Promise<void> {
    if (this._onCloseWindow) { await this._onCloseWindow(target); return; }
    await this._onCloseModuleWindow?.(target.moduleId);
  }
  updateOpenModules(ids: readonly string[]): void {
    const next = new Set(ids);
    const same = next.size === this._openModuleIds.size && [...next].every((id) => this._openModuleIds.has(id));
    if (same) return;
    this._openModuleIds = next;
    for (const listener of this._listeners) listener();
  }
  dispose(): void { this._listeners.clear(); }
}

export class VenireModuleRegistry implements CapabilityDispatcher {
  private readonly _modules = new Map<string, VenireUiModule>();
  private readonly _statuses = new Map<string, ModuleStatus>();
  private readonly _errors = new Map<string, unknown>();
  private readonly _inFlight = new Map<string, Promise<void>>();
  private _activeModuleId: string;

  constructor(modules: readonly VenireUiModule[], preferredEntryModuleId?: string | null) {
    for (const mod of modules) { this._modules.set(mod.descriptor.id, mod); this._statuses.set(mod.descriptor.id, "dormant"); }
    const preferred = preferredEntryModuleId ?? "";
    this._activeModuleId = this._modules.has(preferred) ? preferred : (modules[0]?.descriptor.id ?? "");
  }

  get activeModuleId(): string { return this._activeModuleId; }
  statusOf(moduleId: string): ModuleStatus { return this._statuses.get(moduleId) ?? "dormant"; }
  lastErrorOf(moduleId: string): unknown { return this._errors.get(moduleId); }

  async activate(moduleId: string): Promise<void> {
    if (!this._modules.has(moduleId)) return;
    this._activeModuleId = moduleId;
    await this.ensureInitialized(moduleId);
  }

  async ensureInitialized(moduleId: string): Promise<void> {
    const mod = this._modules.get(moduleId);
    if (!mod || this.statusOf(moduleId) === "ready") return;
    const existing = this._inFlight.get(moduleId);
    if (existing) return existing;
    this._statuses.set(moduleId, "initializing");
    this._errors.delete(moduleId);
    const task = Promise.resolve()
      .then(() => mod.initialize?.())
      .then(() => { this._statuses.set(moduleId, "ready"); })
      .catch((err: unknown) => { this._errors.set(moduleId, err); this._statuses.set(moduleId, "failed"); throw err; })
      .finally(() => { this._inFlight.delete(moduleId); });
    this._inFlight.set(moduleId, task);
    return task;
  }

  async dispatch(request: CapabilityRequest): Promise<CapabilityResult> {
    for (const mod of this._modules.values()) {
      if (!mod.handleCapability) continue;
      const result = await mod.handleCapability(request);
      if (result.handled) return result;
    }
    return { handled: false, message: `未找到处理能力 ${request.name} 的模块` };
  }

  async disposeAll(): Promise<void> {
    for (const mod of this._modules.values()) await mod.dispose?.();
    this._statuses.clear(); this._errors.clear(); this._inFlight.clear();
  }
}

export interface VenireShellControllerInit {
  modules: readonly VenireUiModule[];
  embeddedModules?: readonly VenireUiModule[];
  activeModuleId: string;
  statusOf: (moduleId: string) => ModuleStatus;
  switchToModule: (moduleId: string) => Promise<void>;
  themeMode: ThemeMode;
  preset: VenirePalettePreset;
  setThemeMode: (mode: ThemeMode) => void;
  setPreset: (preset: VenirePalettePreset) => void;
  themePackId?: string;
  setThemePackId?: (packId: string) => void;
  amoledBlack?: boolean;
  setAmoledBlack?: (enabled: boolean) => void;
  useDynamicColor?: boolean;
  setUseDynamicColor?: (enabled: boolean) => void;
  motionTier?: VenireMotionTier;
  setMotionTier?: (tier: VenireMotionTier) => void;
  refreshStyle?: VenireRefreshStyle;
  setRefreshStyle?: (style: VenireRefreshStyle) => void;
  windowService?: VenireWindowService | null;
  ensureModuleInitialized?: (moduleId: string) => Promise<void>;
  lastErrorOf?: (moduleId: string) => unknown;
  dispatcher?: CapabilityDispatcher | null;
}

export interface VenireShellSyncOptions extends Omit<VenireShellControllerInit, "embeddedModules" | "windowService"> {
  forceNotify?: boolean;
}

/** Venire 统一宿主控制句柄：供子模块设置页、路由页与菜单切换工作区与外观。 */
export class VenireShellController {
  private _modules: readonly VenireUiModule[];
  private readonly _embeddedModules: readonly VenireUiModule[];
  private _activeModuleId: string;
  private _statusOf: (moduleId: string) => ModuleStatus;
  private _lastErrorOf?: (moduleId: string) => unknown;
  private _switchToModule: (moduleId: string) => Promise<void>;
  private _themeMode: ThemeMode;
  private _preset: VenirePalettePreset;
  private _themePackId: string;
  private _amoledBlack: boolean;
  private _useDynamicColor: boolean;
  private _motionTier: VenireMotionTier;
  private _refreshStyle: VenireRefreshStyle;
  private _setThemeMode: (mode: ThemeMode) => void;
  private _setPreset: (preset: VenirePalettePreset) => void;
  private _setThemePackId?: (packId: string) => void;
  private _setAmoledBlack?: (enabled: boolean) => void;
  private _setUseDynamicColor?: (enabled: boolean) => void;
  private _setMotionTier?: (tier: VenireMotionTier) => void;
  private _setRefreshStyle?: (style: VenireRefreshStyle) => void;
  private readonly _windowService: VenireWindowService | null;
  private _ensureModuleInitialized?: (moduleId: string) => Promise<void>;
  private _dispatcher: CapabilityDispatcher | null;
  private readonly _listeners = new Set<() => void>();

  constructor(init: VenireShellControllerInit) {
    this._modules = [...init.modules];
    this._embeddedModules = Object.freeze([...(init.embeddedModules ?? [])]);
    this._activeModuleId = init.activeModuleId;
    this._statusOf = init.statusOf;
    this._lastErrorOf = init.lastErrorOf;
    this._switchToModule = init.switchToModule;
    this._themeMode = init.themeMode;
    this._preset = init.preset;
    this._themePackId = init.themePackId ?? EXPRESSIVE_THEME_PACK_ID;
    this._amoledBlack = init.amoledBlack ?? false;
    this._useDynamicColor = init.useDynamicColor ?? true;
    this._motionTier = init.motionTier ?? "rich";
    this._refreshStyle = init.refreshStyle ?? "auto";
    this._setThemeMode = init.setThemeMode;
    this._setPreset = init.setPreset;
    this._setThemePackId = init.setThemePackId;
    this._setAmoledBlack = init.setAmoledBlack;
    this._setUseDynamicColor = init.setUseDynamicColor;
    this._setMotionTier = init.setMotionTier;
    this._setRefreshStyle = init.setRefreshStyle;
    this._windowService = init.windowService ?? null;
    this._ensureModuleInitialized = init.ensureModuleInitialized;
    this._dispatcher = init.dispatcher ?? null;
  }

  get modules(): readonly VenireUiModule[] { return Object.freeze([...this._modules]); }
  get registeredModules(): readonly VenireUiModule[] { return [...this._modules, ...this._embeddedModules]; }
  get activeModuleId(): string { return this._activeModuleId; }
  get themeMode(): ThemeMode { return this._themeMode; }
  get preset(): VenirePalettePreset { return this._preset; }
  get themePackId(): string { return this._themePackId; }
  get amoledBlack(): boolean { return this._amoledBlack; }
  get useDynamicColor(): boolean { return this._useDynamicColor; }
  get motionTier(): VenireMotionTier { return this._motionTier; }
  get refreshStyle(): VenireRefreshStyle { return this._refreshStyle; }
  get isDarkMode(): boolean { return this._themeMode === "dark"; }
  get windowService(): VenireWindowService | null { return this._windowService; }
  get dispatcher(): CapabilityDispatcher | null { return this._dispatcher; }

  addListener(listener: () => void): () => void { this._listeners.add(listener); return () => { this._listeners.delete(listener); }; }
  removeListener(listener: () => void): void { this._listeners.delete(listener); }
  notifyListeners(): void { for (const listener of this._listeners) listener(); }
  dispose(): void { this._listeners.clear(); }

  statusOf(moduleId: string): ModuleStatus { return this._statusOf(moduleId); }
  lastErrorOf(moduleId: string): unknown { return this._lastErrorOf?.(moduleId); }
  switchToModule(moduleId: string): Promise<void> { return this._switchToModule(moduleId); }
  ensureModuleInitialized(moduleId: string): Promise<void> {
    return this._ensureModuleInitialized?.(moduleId) ?? this._switchToModule(moduleId);
  }
  async switchToNextModule(): Promise<void> {
    if (this._modules.length <= 1) return;
    const idx = this._modules.findIndex((m) => m.descriptor.id === this._activeModuleId);
    await this._switchToModule(this._modules[idx < 0 ? 0 : (idx + 1) % this._modules.length].descriptor.id);
  }

  setThemeMode(mode: ThemeMode): void { this._setThemeMode(mode); }
  toggleThemeMode(): void { this._setThemeMode(this._themeMode === "dark" ? "light" : "dark"); }
  setPreset(preset: VenirePalettePreset): void { this._setPreset(preset); }
  setThemePackId(packId: string): void { this._setThemePackId?.(packId); }
  setAmoledBlack(enabled: boolean): void { this._setAmoledBlack?.(enabled); }
  setUseDynamicColor(enabled: boolean): void { this._setUseDynamicColor?.(enabled); }
  setMotionTier(tier: VenireMotionTier): void { this._setMotionTier?.(tier); }
  setRefreshStyle(style: VenireRefreshStyle): void { this._setRefreshStyle?.(style); }
  cyclePreset(): void {
    const idx = PALETTE_PRESET_ORDER.indexOf(this._preset);
    this._setPreset(PALETTE_PRESET_ORDER[(idx + 1) % PALETTE_PRESET_ORDER.length]);
  }

  syncState(opts: VenireShellSyncOptions): void {
    const nextPack = opts.themePackId ?? this._themePackId;
    const nextAmoled = opts.amoledBlack ?? this._amoledBlack;
    const nextDyn = opts.useDynamicColor ?? this._useDynamicColor;
    const nextMotion = opts.motionTier ?? this._motionTier;
    const nextRefresh = opts.refreshStyle ?? this._refreshStyle;
    const changed = Boolean(opts.forceNotify) || this._activeModuleId !== opts.activeModuleId ||
      this._themeMode !== opts.themeMode || this._preset !== opts.preset || this._themePackId !== nextPack ||
      this._amoledBlack !== nextAmoled || this._useDynamicColor !== nextDyn ||
      this._motionTier !== nextMotion || this._refreshStyle !== nextRefresh || this._modules.length !== opts.modules.length;
    this._modules = [...opts.modules]; this._activeModuleId = opts.activeModuleId; this._statusOf = opts.statusOf;
    if (opts.lastErrorOf) this._lastErrorOf = opts.lastErrorOf;
    this._switchToModule = opts.switchToModule; this._themeMode = opts.themeMode; this._preset = opts.preset;
    this._themePackId = nextPack; this._amoledBlack = nextAmoled; this._useDynamicColor = nextDyn;
    this._motionTier = nextMotion; this._refreshStyle = nextRefresh;
    this._setThemeMode = opts.setThemeMode; this._setPreset = opts.setPreset;
    if (opts.setThemePackId) this._setThemePackId = opts.setThemePackId;
    if (opts.setAmoledBlack) this._setAmoledBlack = opts.setAmoledBlack;
    if (opts.setUseDynamicColor) this._setUseDynamicColor = opts.setUseDynamicColor;
    if (opts.setMotionTier) this._setMotionTier = opts.setMotionTier;
    if (opts.setRefreshStyle) this._setRefreshStyle = opts.setRefreshStyle;
    if (opts.ensureModuleInitialized) this._ensureModuleInitialized = opts.ensureModuleInitialized;
    if (opts.dispatcher) this._dispatcher = opts.dispatcher;
    if (changed) this.notifyListeners();
  }
}

const ShellContext = context<VenireShellController | null>(null);
export interface VenireShellScopeProps { controller: VenireShellController; children?: JSX.Element; }
export function VenireShellScope(props: VenireShellScopeProps): JSX.Element {
  return <ShellContext.Provider value={props.controller}>{props.children}</ShellContext.Provider>;
}
VenireShellScope.maybeOf = (): VenireShellController | null => ShellContext();
VenireShellScope.of = (): VenireShellController => {
  const controller = ShellContext();
  if (!controller) throw new Error("VenireShellScope not found in component tree.");
  return controller;
};

const HostSettingsContext = context<(() => JSX.Element) | null>(null);
export interface VenireHostSettingsProps { builder: () => JSX.Element; children?: JSX.Element; }
export function VenireHostSettings(props: VenireHostSettingsProps): JSX.Element {
  return <HostSettingsContext.Provider value={props.builder}>{props.children}</HostSettingsContext.Provider>;
}
VenireHostSettings.maybeBuild = (): JSX.Element | null => {
  const builder = HostSettingsContext();
  return builder ? builder() : null;
};

function buildColorScheme(o: {
  brightness: "light" | "dark"; preset: VenirePalettePreset; themePackId: string;
  systemScheme?: VenireColorScheme | null; customSeedColor?: string | null; amoledBlack: boolean;
}): VenireColorScheme {
  if (o.systemScheme && o.preset === VenirePalettePreset.system && o.themePackId === EXPRESSIVE_THEME_PACK_ID) {
    return o.amoledBlack && o.brightness === "dark" ? { ...o.systemScheme, background: "#000000", card: "#0a0a0c" } : o.systemScheme;
  }
  const dark = o.brightness === "dark";
  const energy = o.themePackId === ENERGY_THEME_PACK_ID || o.preset === VenirePalettePreset.energy;
  const seed = o.customSeedColor ?? (energy ? "#1a73e8" : o.preset === VenirePalettePreset.rossiSlate ? "#5f6f85" : "#4f6d5a");
  return {
    brightness: o.brightness, primary: seed, onPrimary: "#ffffff",
    secondary: dark ? "#23262d" : "#eef0f4", onSecondary: dark ? "#e6e8ee" : "#1f232b",
    background: dark ? (o.amoledBlack ? "#000000" : "#111318") : "#f7f8fa", onBackground: dark ? "#eceef2" : "#171a21",
    card: dark ? (o.amoledBlack ? "#0a0a0c" : "#191c24") : "#ffffff", onCard: dark ? "#eceef2" : "#171a21",
    muted: dark ? "#20242d" : "#eceef2", onMuted: dark ? "#9aa3b2" : "#5e6775",
    border: dark ? "#2a2f3a" : "#dde1e8", destructive: dark ? "#f28b82" : "#c5221f",
  };
}

/** Shared theme resolution for single-window and multi-window shells. */
export class VenireHostThemes {
  readonly light: VenireThemeData;
  readonly dark: VenireThemeData;
  private constructor(light: VenireThemeData, dark: VenireThemeData) { this.light = light; this.dark = dark; }
  static resolve(options: {
    preset: VenirePalettePreset; systemColors?: VenireColorSchemes | null;
    customSeedColor?: string | null; amoledBlack: boolean; themePackId?: string;
  }): VenireHostThemes {
    const themePackId = options.themePackId ?? EXPRESSIVE_THEME_PACK_ID;
    const make = (brightness: "light" | "dark", systemScheme?: VenireColorScheme | null): VenireThemeData => ({
      brightness, themePackId, preset: options.preset, amoledBlack: options.amoledBlack,
      colorScheme: buildColorScheme({ brightness, preset: options.preset, themePackId, systemScheme, customSeedColor: options.customSeedColor, amoledBlack: options.amoledBlack }),
    });
    return new VenireHostThemes(make("light", options.systemColors?.light), make("dark", options.systemColors?.dark));
  }
  get colors(): VenireColorSchemes { return { light: this.light.colorScheme, dark: this.dark.colorScheme }; }
}

function renderStatusBox(message: string, detail: string | null, onRetry?: () => void): JSX.Element {
  const containerStyle: ViewStyle = { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, gap: 12, backgroundColor: token("background") };
  const buttonStyle: ViewStyle = { paddingHorizontal: 16, paddingVertical: 8, borderRadius: token("radius"), backgroundColor: token("primary") };
  return (
    <View style={containerStyle}>
      <Text style={{ color: token("foreground"), fontSize: 15, fontWeight: "600" }}>{message}</Text>
      {detail ? <Text style={{ color: token("muted-foreground"), fontSize: 13 }}>{detail}</Text> : null}
      {onRetry ? (
        <View role="button" accessibilityLabel="重试加载" onPress={onRetry} style={buttonStyle}>
          <Text style={{ color: token("primary-foreground"), fontSize: 14, fontWeight: "500" }}>重试加载</Text>
        </View>
      ) : null}
    </View>
  );
}

export interface VenireHostShellProps {
  title: string; modules: readonly VenireUiModule[]; preferredEntryModuleId?: string | null;
  themeMode?: ThemeMode; preset?: VenirePalettePreset;
  onSetThemeMode?: (mode: ThemeMode) => void; onSetPreset?: (preset: VenirePalettePreset) => void;
  enablePlatformMenuBar?: boolean; androidTaskModuleId?: string | null;
  registry?: VenireModuleRegistry | null; shellController?: VenireShellController | null;
  mountedModuleIds?: ReadonlySet<string> | null; onActivateModule?: (moduleId: string) => Promise<void>;
}

export function VenireHostShell(props: VenireHostShellProps): JSX.Element {
  const ownsController = !props.registry || !props.shellController;
  const tick = signal(0);
  const bump = () => tick.update((n) => n + 1);
  const registry = props.registry ?? new VenireModuleRegistry(props.modules, props.preferredEntryModuleId);
  const ownedMounted = new Set<string>(props.mountedModuleIds ? [...props.mountedModuleIds] : [registry.activeModuleId]);
  const windowService = ownsController && props.androidTaskModuleId
    ? VenireWindowService.android({ currentModuleId: props.androidTaskModuleId, fallbackSwitch: activateAndMount }) : null;

  async function activateAndMount(moduleId: string): Promise<void> {
    if (!ownsController) {
      await (props.onActivateModule ? props.onActivateModule(moduleId) : controller.switchToModule(moduleId));
      bump(); return;
    }
    ownedMounted.add(moduleId); bump();
    await registry.activate(moduleId).catch(() => undefined);
    syncOwned(true); bump();
  }
  async function ensureInitialized(moduleId: string): Promise<void> {
    await registry.ensureInitialized(moduleId).catch(() => undefined);
    syncOwned(true); bump();
  }
  const controller = props.shellController ?? new VenireShellController({
    modules: props.modules, activeModuleId: registry.activeModuleId, statusOf: (id) => registry.statusOf(id),
    switchToModule: activateAndMount, themeMode: props.themeMode ?? "dark", preset: props.preset ?? VenirePalettePreset.ptiloSage,
    setThemeMode: (mode) => props.onSetThemeMode?.(mode), setPreset: (preset) => props.onSetPreset?.(preset),
    windowService, ensureModuleInitialized: ensureInitialized, lastErrorOf: (id) => registry.lastErrorOf(id), dispatcher: registry,
  });
  function syncOwned(forceNotify = false): void {
    if (!ownsController) return;
    controller.syncState({
      modules: props.modules, activeModuleId: registry.activeModuleId, statusOf: (id) => registry.statusOf(id),
      switchToModule: activateAndMount, themeMode: props.themeMode ?? "dark", preset: props.preset ?? VenirePalettePreset.ptiloSage,
      setThemeMode: (mode) => props.onSetThemeMode?.(mode), setPreset: (preset) => props.onSetPreset?.(preset),
      ensureModuleInitialized: ensureInitialized, lastErrorOf: (id) => registry.lastErrorOf(id), dispatcher: registry, forceNotify,
    });
  }
  effect(() => {
    const off = controller.addListener(bump);
    if (ownsController && registry.activeModuleId) void activateAndMount(registry.activeModuleId);
    return () => { off(); if (ownsController) { windowService?.dispose(); controller.dispose(); void registry.disposeAll(); } };
  });

  const renderContent = (): JSX.Element => {
    tick();
    const activeMod = props.modules.find((m) => m.descriptor.id === registry.activeModuleId) ?? props.modules[0];
    if (!activeMod) return renderStatusBox("未注册可用工作区模块", null);
    const id = activeMod.descriptor.id;
    if (!(props.mountedModuleIds ?? ownedMounted).has(id)) return <View style={{ flex: 1 }} />;
    const status = registry.statusOf(id);
    if (status === "initializing") return renderStatusBox(`正在初始化 ${activeMod.descriptor.displayName}...`, null);
    if (status === "failed") {
      return renderStatusBox(`${activeMod.descriptor.displayName} 模块初始化失败（已隔离）`, String(registry.lastErrorOf(id) ?? ""), () => { void activateAndMount(id); });
    }
    return activeMod.buildWorkspace(registry);
  };
  const body = <View style={{ flex: 1, backgroundColor: token("background") }}>{renderContent()}</View>;
  return ownsController ? <VenireShellScope controller={controller}>{body}</VenireShellScope> : body;
}

export interface VenireAppProps {
  title: string; modules: readonly VenireUiModule[]; embeddedModules?: readonly VenireUiModule[];
  preferredEntryModuleId?: string | null; initialPreset?: VenirePalettePreset; initialThemePackId?: string;
  customSeedColor?: string | null; amoledBlack?: boolean; initialUseDynamicColor?: boolean;
  initialMotionTier?: VenireMotionTier; initialRefreshStyle?: VenireRefreshStyle; initialThemeMode?: ThemeMode;
  onPresetChanged?: (preset: VenirePalettePreset) => void; onThemePackIdChanged?: (packId: string) => void;
  onThemeModeChanged?: (mode: ThemeMode) => void; onAmoledBlackChanged?: (enabled: boolean) => void;
  onUseDynamicColorChanged?: (enabled: boolean) => void; onMotionTierChanged?: (tier: VenireMotionTier) => void;
  onRefreshStyleChanged?: (style: VenireRefreshStyle) => void; enablePlatformMenuBar?: boolean; androidTaskModuleId?: string | null;
}

export function VenireApp(props: VenireAppProps): JSX.Element {
  const preset = signal<VenirePalettePreset>(props.initialPreset ?? VenirePalettePreset.system);
  const themePackId = signal<string>(props.initialThemePackId ?? EXPRESSIVE_THEME_PACK_ID);
  const themeMode = signal<ThemeMode>(props.initialThemeMode ?? "dark");
  const amoledBlack = signal<boolean>(props.amoledBlack ?? false);
  const useDynamicColor = signal<boolean>(props.initialUseDynamicColor ?? true);
  const motionTier = signal<VenireMotionTier>(props.initialMotionTier ?? "rich");
  const refreshStyle = signal<VenireRefreshStyle>(props.initialRefreshStyle ?? "auto");
  const mountedModuleIds = new Set<string>();
  const preferredEntry = props.modules.some((m) => m.descriptor.id === props.preferredEntryModuleId)
    ? props.preferredEntryModuleId : props.modules[0]?.descriptor.id;
  const registry = new VenireModuleRegistry([...props.modules, ...(props.embeddedModules ?? [])], preferredEntry);
  if (registry.activeModuleId) mountedModuleIds.add(registry.activeModuleId);
  const windowService = props.androidTaskModuleId
    ? VenireWindowService.android({ currentModuleId: props.androidTaskModuleId, fallbackSwitch: activateAndMount }) : null;

  const setPreset = (next: VenirePalettePreset) => { if (preset() === next) return; preset.set(next); syncController(); props.onPresetChanged?.(next); };
  const setThemePackId = (packId: string) => {
    if (themePackId() === packId) return;
    themePackId.set(packId);
    let presetChanged = false;
    if (packId === EXPRESSIVE_THEME_PACK_ID && preset() === VenirePalettePreset.energy) {
      preset.set(useDynamicColor() ? VenirePalettePreset.system : VenirePalettePreset.ptiloSage); presetChanged = true;
    }
    syncController(); props.onThemePackIdChanged?.(packId); if (presetChanged) props.onPresetChanged?.(preset());
  };
  const setThemeMode = (mode: ThemeMode) => { if (themeMode() === mode) return; themeMode.set(mode); syncController(); props.onThemeModeChanged?.(mode); };
  const setAmoledBlack = (v: boolean) => { if (amoledBlack() === v) return; amoledBlack.set(v); syncController(); props.onAmoledBlackChanged?.(v); };
  const setUseDynamicColor = (v: boolean) => {
    if (useDynamicColor() === v) return;
    useDynamicColor.set(v);
    let presetChanged = false;
    if (v && preset() === VenirePalettePreset.energy) { preset.set(VenirePalettePreset.system); presetChanged = true; }
    syncController(); props.onUseDynamicColorChanged?.(v); if (presetChanged) props.onPresetChanged?.(preset());
  };
  const setMotionTier = (t: VenireMotionTier) => { if (motionTier() === t) return; motionTier.set(t); syncController(); props.onMotionTierChanged?.(t); };
  const setRefreshStyle = (s: VenireRefreshStyle) => { if (refreshStyle() === s) return; refreshStyle.set(s); syncController(); props.onRefreshStyleChanged?.(s); };
  async function activateAndMount(moduleId: string): Promise<void> {
    if (!props.modules.some((m) => m.descriptor.id === moduleId)) return;
    mountedModuleIds.add(moduleId); await registry.activate(moduleId).catch(() => undefined); syncController(true);
  }
  async function ensureModuleInitialized(moduleId: string): Promise<void> {
    await registry.ensureInitialized(moduleId).catch(() => undefined); syncController(true);
  }

  const controller = new VenireShellController({
    modules: props.modules, embeddedModules: props.embeddedModules, activeModuleId: registry.activeModuleId,
    statusOf: (id) => registry.statusOf(id), switchToModule: activateAndMount, themeMode: themeMode(), preset: preset(),
    themePackId: themePackId(), amoledBlack: amoledBlack(), useDynamicColor: useDynamicColor(), motionTier: motionTier(), refreshStyle: refreshStyle(),
    setThemeMode, setPreset, setThemePackId, setAmoledBlack, setUseDynamicColor, setMotionTier, setRefreshStyle,
    windowService, ensureModuleInitialized, lastErrorOf: (id) => registry.lastErrorOf(id), dispatcher: registry,
  });
  function syncController(forceNotify = false): void {
    controller.syncState({
      modules: props.modules, activeModuleId: registry.activeModuleId, statusOf: (id) => registry.statusOf(id),
      switchToModule: activateAndMount, themeMode: themeMode(), preset: preset(), themePackId: themePackId(),
      amoledBlack: amoledBlack(), useDynamicColor: useDynamicColor(), motionTier: motionTier(), refreshStyle: refreshStyle(),
      setThemeMode, setPreset, setThemePackId, setAmoledBlack, setUseDynamicColor, setMotionTier, setRefreshStyle,
      ensureModuleInitialized, lastErrorOf: (id) => registry.lastErrorOf(id), dispatcher: registry, forceNotify,
    });
  }
  effect(() => {
    void VenireHostThemes.resolve({ preset: preset(), themePackId: themePackId(), customSeedColor: props.customSeedColor ?? null, amoledBlack: amoledBlack() });
    if (registry.activeModuleId) void activateAndMount(registry.activeModuleId);
    return () => { windowService?.dispose(); controller.dispose(); void registry.disposeAll(); };
  });

  return (
    <VenireShellScope controller={controller}>
      <VenireHostShell
        title={props.title} modules={props.modules} preferredEntryModuleId={props.preferredEntryModuleId}
        themeMode={themeMode()} preset={preset()} onSetThemeMode={setThemeMode} onSetPreset={setPreset}
        enablePlatformMenuBar={props.enablePlatformMenuBar} androidTaskModuleId={props.androidTaskModuleId}
        registry={registry} shellController={controller} mountedModuleIds={mountedModuleIds} onActivateModule={activateAndMount}
      />
    </VenireShellScope>
  );
}

export interface VenireWindowPaneProps {
  title: string; module: VenireUiModule; registry: VenireModuleRegistry; dispatcher: CapabilityDispatcher;
  shellController: VenireShellController; onRetry: () => void; windowTarget: VenireWindowTarget; enablePlatformMenuBar?: boolean;
}

/** 桌面多窗口模式下承载单个独立模块窗口的内容容器。 */
export function VenireWindowPane(props: VenireWindowPaneProps): JSX.Element {
  const id = props.module.descriptor.id;
  const status = props.registry.statusOf(id);
  const content: JSX.Element = status === "initializing" || status === "dormant"
    ? renderStatusBox(`正在初始化 ${props.module.descriptor.displayName}...`, null)
    : status === "failed"
      ? renderStatusBox(`${props.module.descriptor.displayName} 模块初始化失败（已隔离）`, String(props.registry.lastErrorOf(id) ?? ""), props.onRetry)
      : (props.windowTarget.instanceId && isWindowedModule(props.module)
          ? props.module.buildWindowWorkspace(props.dispatcher, props.windowTarget)
          : props.module.buildWorkspace(props.dispatcher));
  const body = <View style={{ flex: 1, backgroundColor: token("background") }}>{content}</View>;
  return VenireShellScope.maybeOf() === props.shellController
    ? body : <VenireShellScope controller={props.shellController}>{body}</VenireShellScope>;
}

export interface VenireEmbeddedModuleHostProps { moduleId: string; }
const noopDispatcher: CapabilityDispatcher = {
  async dispatch() { return { handled: false, message: "嵌入式面板尚未连接能力路由器" }; },
};

/** 在宿主工作区面板中按需初始化并挂载目标模块。 */
export function VenireEmbeddedModuleHost(props: VenireEmbeddedModuleHostProps): JSX.Element {
  const shell = VenireShellScope.maybeOf();
  const tick = signal(0);
  let lastError: unknown = null;
  let initPromise: Promise<void> | null = null;
  const runInit = (targetShell: VenireShellController) => {
    if (initPromise) return;
    lastError = null;
    initPromise = targetShell.ensureModuleInitialized(props.moduleId)
      .catch((err: unknown) => { lastError = err; })
      .finally(() => { initPromise = null; tick.update((n) => n + 1); });
    tick.update((n) => n + 1);
  };
  effect(() => {
    if (!shell) return;
    const off = shell.addListener(() => tick.update((n) => n + 1));
    if (shell.statusOf(props.moduleId) === "dormant" && !initPromise) runInit(shell);
    return off;
  });
  if (!shell) return renderStatusBox("未找到 VenireShellScope", null);
  const mod = shell.modules.find((m) => m.descriptor.id === props.moduleId);
  if (!mod) return renderStatusBox(`未注册模块：${props.moduleId}`, null);
  tick();
  const status = shell.statusOf(props.moduleId);
  if (status === "dormant" || status === "initializing" || initPromise) {
    return renderStatusBox(`正在初始化 ${mod.descriptor.displayName}...`, null);
  }
  if (status === "failed") {
    return renderStatusBox(`${mod.descriptor.displayName} 模块初始化失败`, lastError ? String(lastError) : null, () => runInit(shell));
  }
  const dispatcher = shell.dispatcher ?? noopDispatcher;
  return isEmbeddedPanelModule(mod) ? mod.buildEmbeddedPanel(dispatcher) : mod.buildWorkspace(dispatcher);
}
