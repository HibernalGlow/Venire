/**
 * Flutter -> NSH 1:1 parity port for `venire_shell_ui`:
 * - `venire_desktop_menu.dart` -> `VenireDesktopMenu`
 * - `venire_desktop_multi_window.dart` -> `VenireDesktopMultiWindowApp`, `isVenireDesktopWindowingAvailable`
 * - `venire_macos_semantics.dart` -> `MacOSSemanticsTree`
 * - `venire_reader_host.dart` -> `VenireImageReaderHost`, `VenireNovelReaderHost`,
 *   `VenireImageReaderSettingsHost`, `VenireNovelReaderSettingsHost`
 */

import { Scroll, Text, View, signal, type JSX } from "nsh";
import { platform } from "os";

export type ModuleStatus = "dormant" | "initializing" | "ready" | "failed";
export type VenireWindowMode = "singleWindow" | "desktopMultiWindow" | "androidTask";
export type VenireThemeMode = "light" | "dark" | "system";
export type VenirePalettePreset = "system" | "ptiloSage" | "energy" | string;
export type VenireMotionTier = "off" | "reduced" | "rich" | string;
export type VenireRefreshStyle = "auto" | "expressive" | "calm" | string;

export interface VenireModuleDescriptor {
  readonly id: string;
  readonly displayName: string;
}

export interface VenireUiModule {
  readonly descriptor: VenireModuleDescriptor;
  readonly supportsMultipleWindows?: boolean;
}

export interface VenireWindowTarget {
  readonly moduleId: string;
  readonly instanceId?: string;
}

export interface PlatformMenuItemDescriptor {
  readonly label: string;
  readonly shortcut?: string;
  readonly checked?: boolean;
  readonly onSelected?: () => void;
}

export interface OpenMediaRequest {
  readonly id: string;
  readonly title?: string;
  readonly source?: string;
  readonly initialPage?: number;
}

export interface OpenNovelRequest {
  readonly id: string;
  readonly title?: string;
  readonly chapterId?: string;
}

export interface VenireColorScheme {
  readonly primary?: string;
  readonly onPrimary?: string;
  readonly primaryContainer?: string;
  readonly onPrimaryContainer?: string;
  readonly surface?: string;
  readonly onSurface?: string;
  readonly onSurfaceVariant?: string;
  readonly border?: string;
}

export interface VenireColorScopeValue {
  readonly light: VenireColorScheme;
  readonly dark: VenireColorScheme;
  readonly themeMode: VenireThemeMode;
}

export interface VenireEmbeddedImageReaderProvider extends VenireUiModule {
  cacheImageReaderPalette(params: {
    colorScheme?: VenireColorScheme;
    lightScheme?: VenireColorScheme;
    darkScheme?: VenireColorScheme;
    themeMode?: VenireThemeMode;
  }): void;
  buildImageReader(request: OpenMediaRequest, colorScheme?: VenireColorScheme): unknown;
  buildImageReaderSettings(consumerModuleId?: string): unknown;
}

export interface VenireEmbeddedNovelReaderProvider extends VenireUiModule {
  buildNovelReader(request: OpenNovelRequest): unknown;
  buildNovelReaderSettings(): unknown;
}

export interface VenireWindowServiceLike {
  readonly mode: VenireWindowMode;
  isWindowOpen(moduleId: string): boolean;
  updateOpenWindows(targets: readonly VenireWindowTarget[]): void;
  openModuleWindow(moduleId: string): Promise<void> | void;
  closeModuleWindow(moduleId: string): Promise<void> | void;
  openWindow(target: VenireWindowTarget): Promise<void> | void;
  closeWindow(target: VenireWindowTarget): Promise<void> | void;
}

export interface VenireShellController {
  readonly modules: readonly VenireUiModule[];
  readonly embeddedModules?: readonly VenireUiModule[];
  readonly registeredModules: readonly VenireUiModule[];
  readonly activeModuleId: string;
  readonly windowService?: VenireWindowServiceLike;
  readonly themeMode?: VenireThemeMode;
  readonly preset?: VenirePalettePreset;
  readonly themePackId?: string;
  readonly amoledBlack?: boolean;
  readonly useDynamicColor?: boolean;
  readonly motionTier?: VenireMotionTier;
  readonly refreshStyle?: VenireRefreshStyle;
  statusOf(moduleId: string): ModuleStatus;
  lastErrorOf(moduleId: string): unknown;
  ensureModuleInitialized(moduleId: string): Promise<void>;
  switchToModule(moduleId: string): Promise<void> | void;
  switchToNextModule(): Promise<void> | void;
  setThemeMode?(mode: VenireThemeMode): void;
  setPreset?(preset: VenirePalettePreset): void;
  setThemePackId?(packId: string): void;
  setAmoledBlack?(enabled: boolean): void;
  setUseDynamicColor?(enabled: boolean): void;
  setMotionTier?(tier: VenireMotionTier): void;
  setRefreshStyle?(style: VenireRefreshStyle): void;
}

function windowTargetKey(target: VenireWindowTarget): string {
  return target.instanceId ? `${target.moduleId}::${target.instanceId}` : target.moduleId;
}

function isImageReaderProvider(m: VenireUiModule): m is VenireEmbeddedImageReaderProvider {
  return (
    typeof (m as VenireEmbeddedImageReaderProvider).buildImageReader === "function" &&
    typeof (m as VenireEmbeddedImageReaderProvider).cacheImageReaderPalette === "function"
  );
}

function isNovelReaderProvider(m: VenireUiModule): m is VenireEmbeddedNovelReaderProvider {
  return typeof (m as VenireEmbeddedNovelReaderProvider).buildNovelReader === "function";
}

function defaultPalette(isDark: boolean) {
  return isDark
    ? { bg: "#000000", surface: "#0D0E10", card: "#151619", text: "#F2F3F5", muted: "#9A9EA6", border: "#26292E", primary: "#8AAEFF", primaryContainer: "#23262C", primaryContainerFg: "#F5F6F8", destructive: "#FF443B" }
    : { bg: "#FFFFFF", surface: "#F7F8FA", card: "#F0F2F5", text: "#131518", muted: "#5B606B", border: "#DFE2E8", primary: "#2B6BE6", primaryContainer: "#E7E9EF", primaryContainerFg: "#131518", destructive: "#FF443B" };
}

function copyTextFallback(text: string): void {
  const nav = (globalThis as { navigator?: { clipboard?: { writeText?: (v: string) => Promise<void> } } }).navigator;
  if (nav?.clipboard?.writeText) void nav.clipboard.writeText(text);
}

// ============================================================================
// 1. venire_macos_semantics.dart -> MacOSSemanticsTree
// ============================================================================

export interface SemanticsNodeUpdate {
  readonly id: number;
  readonly childrenInTraversalOrder: Int32Array;
  readonly childrenInHitTestOrder: Int32Array;
  readonly label?: string;
  readonly value?: string;
  readonly hint?: string;
  readonly tooltip?: string;
}

export interface SemanticsCustomAction {
  readonly id: number;
  readonly label?: string;
  readonly hint?: string;
  readonly overrideId?: number;
}

export interface SemanticsUpdateBuilderLike<TUpdate = unknown> {
  updateNode(node: SemanticsNodeUpdate): void;
  updateCustomAction(action: SemanticsCustomAction): void;
  build(): TUpdate;
}

function int32ArraysEqual(a: Int32Array, b: Int32Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

/** Index of current AX traversal edges. Never retains node payloads or past frames. */
export class MacOSSemanticsTree {
  private readonly _children = new Map<number, Int32Array>();
  private readonly _parents = new Map<number, number>();

  get edgeCount(): number {
    return this._parents.size;
  }

  get branchCount(): number {
    return this._children.size;
  }

  getChildren(id: number): Int32Array | undefined {
    return this._children.get(id);
  }

  clear(): void {
    this._children.clear();
    this._parents.clear();
  }

  wrap<TUpdate>(
    delegate: SemanticsUpdateBuilderLike<TUpdate>,
    createDetachedBuilder: () => SemanticsUpdateBuilderLike<TUpdate>,
    send: (update: TUpdate) => void,
  ): SemanticsUpdateBuilderLike<TUpdate> {
    const changes = new Map<number, Int32Array>();
    const writers = new Map<number, (target: SemanticsUpdateBuilderLike<TUpdate>, kept: Int32Array) => void>();
    const actions: Array<(target: SemanticsUpdateBuilderLike<TUpdate>) => void> = [];
    const tree = this;

    return {
      updateCustomAction(action: SemanticsCustomAction): void {
        const write = (target: SemanticsUpdateBuilderLike<TUpdate>) => target.updateCustomAction(action);
        write(delegate);
        actions.push(write);
      },
      updateNode(node: SemanticsNodeUpdate): void {
        const { id, childrenInTraversalOrder, childrenInHitTestOrder } = node;
        const write = (target: SemanticsUpdateBuilderLike<TUpdate>, traversal: Int32Array, hitTest: Int32Array) => {
          target.updateNode({ ...node, childrenInTraversalOrder: traversal, childrenInHitTestOrder: hitTest });
        };
        write(delegate, childrenInTraversalOrder, childrenInHitTestOrder);
        const previous = tree._children.get(id);
        const unchanged = previous === undefined
          ? childrenInTraversalOrder.length === 0
          : int32ArraysEqual(previous, childrenInTraversalOrder);
        if (unchanged) return;
        changes.set(id, childrenInTraversalOrder);
        if (previous !== undefined) {
          writers.set(id, (target, kept) => {
            const added = new Set<number>(childrenInTraversalOrder);
            for (let i = 0; i < kept.length; i++) added.delete(kept[i]);
            const hitTest = Array.from(childrenInHitTestOrder).filter((cid) => !added.has(cid));
            write(target, kept, Int32Array.from(hitTest));
          });
        }
      },
      build(): TUpdate {
        const cuts = tree.apply(changes);
        if (cuts.size > 0) {
          const detach = createDetachedBuilder();
          for (const [parent, kept] of cuts.entries()) writers.get(parent)?.(detach, kept);
          for (const writeAction of actions) writeAction(detach);
          send(detach.build());
        }
        return delegate.build();
      },
    };
  }

  /** Returns old surviving parents whose outgoing edges must be cut before frame submission. */
  apply(changes: Map<number, Int32Array>): Map<number, Int32Array> {
    if (changes.size === 0) return new Map();
    const removed = new Set<number>();
    const moved = new Set<number>();
    for (const [parent, children] of changes.entries()) {
      const previous = this._children.get(parent);
      if (previous) {
        const remaining = new Set<number>(children);
        for (let i = 0; i < previous.length; i++) {
          if (!remaining.has(previous[i])) removed.add(previous[i]);
        }
      }
      for (let i = 0; i < children.length; i++) {
        const child = children[i];
        const before = this._parents.get(child);
        if (before !== undefined && before !== parent) moved.add(child);
      }
    }

    const cuts = new Map<number, Int32Array>();
    if (moved.size > 1) {
      for (const id of moved) {
        let nested = false;
        let boundary: number | undefined;
        let child = id;
        while (this._parents.has(child)) {
          const parent = this._parents.get(child)!;
          if (removed.has(child)) boundary = parent;
          if (moved.has(parent)) nested = true;
          child = parent;
        }
        if (nested && boundary !== undefined && !cuts.has(boundary)) {
          const prevBoundaryChildren = this._children.get(boundary) ?? new Int32Array();
          cuts.set(boundary, Int32Array.from(Array.from(prevBoundaryChildren).filter((cid) => !removed.has(cid))));
        }
      }
    }

    for (const [parent, children] of changes.entries()) {
      if (children.length === 0) this._children.delete(parent);
      else {
        this._children.set(parent, children);
        for (let i = 0; i < children.length; i++) this._parents.set(children[i], parent);
      }
    }

    const retired: number[] = [];
    for (const id of removed) if (!moved.has(id)) retired.push(id);
    while (retired.length > 0) {
      const id = retired.pop()!;
      this._parents.delete(id);
      const children = this._children.get(id);
      if (children) {
        this._children.delete(id);
        for (let i = 0; i < children.length; i++) {
          if (this._parents.get(children[i]) === id) retired.push(children[i]);
        }
      }
    }
    return cuts;
  }
}

// ============================================================================
// 2. venire_desktop_menu.dart -> VenireDesktopMenu
// ============================================================================

export interface VenireDesktopMenuProps {
  title: string;
  shellController: VenireShellController;
  windowItems?: readonly PlatformMenuItemDescriptor[];
  onAppMenuAction?: (action: "about" | "hide" | "quit") => void;
  onWindowMenuAction?: (action: "minimize" | "zoom" | "toggleFullScreen" | "arrangeInFront") => void;
  isDark?: boolean;
  children?: unknown;
}

export function VenireDesktopMenu(props: VenireDesktopMenuProps) {
  const openMenu = signal<"app" | "workspace" | "window" | null>(null);
  const p = defaultPalette(Boolean(props.isDark));
  const toggleMenu = (name: "app" | "workspace" | "window") => openMenu.set(openMenu() === name ? null : name);
  const runAndClose = (fn?: () => void) => {
    openMenu.set(null);
    fn?.();
  };

  const modules = props.shellController.modules;
  const ws = props.shellController.windowService;
  const menuItems = (group: "app" | "workspace" | "window"): PlatformMenuItemDescriptor[] => {
    if (group === "app") {
      return [
        { label: `关于 ${props.title}`, onSelected: () => props.onAppMenuAction?.("about") },
        { label: `隐藏 ${props.title}`, shortcut: "⌘H", onSelected: () => props.onAppMenuAction?.("hide") },
        { label: `退出 ${props.title}`, shortcut: "⌘Q", onSelected: () => props.onAppMenuAction?.("quit") },
      ];
    }
    if (group === "workspace") {
      const items: PlatformMenuItemDescriptor[] = modules.map((mod, i) => {
        const isOpen = ws?.isWindowOpen(mod.descriptor.id) === true;
        return {
          label: `${isOpen ? "✓ " : "  "}${mod.descriptor.displayName}${isOpen ? "" : "（新窗口）"}`,
          checked: isOpen,
          shortcut: i < 9 ? `⌘${i + 1}` : undefined,
          onSelected: () => void props.shellController.switchToModule(mod.descriptor.id),
        };
      });
      if (modules.length > 1) {
        items.push({ label: "切换 / 打开下一个工作区窗口", shortcut: "⌘`", onSelected: () => void props.shellController.switchToNextModule() });
      }
      return items;
    }
    return [
      ...(props.windowItems ?? []),
      { label: "最小化", shortcut: "⌘M", onSelected: () => props.onWindowMenuAction?.("minimize") },
      { label: "缩放", onSelected: () => props.onWindowMenuAction?.("zoom") },
      { label: "切换全屏", shortcut: "⌃⌘F", onSelected: () => props.onWindowMenuAction?.("toggleFullScreen") },
      { label: "前置全部窗口", onSelected: () => props.onWindowMenuAction?.("arrangeInFront") },
    ];
  };

  const activeGroup = openMenu();
  return (
    <View class="flex-1 flex-col relative">
      <View
        class="flex-row items-center gap-2 px-3"
        style={{ height: 30, backgroundColor: p.surface, borderBottomWidth: 1, borderColor: p.border }}
      >
        {(
          [
            ["app", props.title, `打开${props.title}应用菜单`],
            ["workspace", "工作区", "打开工作区菜单"],
            ["window", "窗口", "打开窗口菜单"],
          ] as const
        ).map(([key, label, a11y]) => (
          <View
            role="button"
            accessibilityLabel={a11y}
            onPress={() => toggleMenu(key)}
            class="px-2 py-1 rounded-md"
            style={{ backgroundColor: openMenu() === key ? p.primaryContainer : "transparent" }}
          >
            <Text style={{ fontSize: 12, fontWeight: "600", color: p.text }}>{label}</Text>
          </View>
        ))}
      </View>

      {activeGroup ? (
        <View
          class="absolute flex-col rounded-xl p-1"
          style={{
            top: 32,
            left: activeGroup === "app" ? 12 : activeGroup === "workspace" ? 96 : 158,
            minWidth: 220,
            backgroundColor: p.card,
            borderWidth: 1,
            borderColor: p.border,
            zIndex: 80,
          }}
        >
          {menuItems(activeGroup).map((item, idx) => (
            <View
              role="button"
              accessibilityLabel={`执行菜单项：${item.label.trim()}`}
              onPress={() => runAndClose(item.onSelected)}
              class="flex-row items-center justify-between px-3 py-1 rounded-lg"
              style={{ minHeight: 28 }}
            >
              <Text style={{ fontSize: 12, color: p.text }}>{item.label}</Text>
              {item.shortcut ? <Text style={{ fontSize: 11, color: p.muted }}>{item.shortcut}</Text> : null}
            </View>
          ))}
        </View>
      ) : null}

      <View class="flex-1">{props.children as JSX.Element}</View>
    </View>
  );
}

// ============================================================================
// 3. venire_desktop_multi_window.dart -> VenireDesktopMultiWindowApp
// ============================================================================

export function isVenireDesktopWindowingAvailable(): boolean {
  const os = platform();
  return os === "darwin" || os === "windows" || os === "linux";
}

function defaultWindowSize(moduleId: string): { width: number; height: number } {
  if (moduleId === "rossi") return { width: 1280, height: 860 };
  if (moduleId === "ptilo") return { width: 1360, height: 880 };
  return { width: 1200, height: 820 };
}

export interface VenireDesktopMultiWindowAppProps {
  title: string;
  modules: readonly VenireUiModule[];
  embeddedModules?: readonly VenireUiModule[];
  preferredEntryModuleId?: string;
  initialPreset?: VenirePalettePreset;
  initialThemePackId?: string;
  amoledBlack?: boolean;
  initialUseDynamicColor?: boolean;
  initialMotionTier?: VenireMotionTier;
  initialRefreshStyle?: VenireRefreshStyle;
  initialThemeMode?: VenireThemeMode;
  openAllModulesOnStart?: boolean;
  windowMenuBuilder?: () => readonly PlatformMenuItemDescriptor[];
  renderWindowContent?: (target: VenireWindowTarget, shell: VenireShellController) => unknown;
  onExitApplication?: () => void;
}

export function VenireDesktopMultiWindowApp(props: VenireDesktopMultiWindowAppProps) {
  const allModules = [...props.modules, ...(props.embeddedModules ?? [])];
  const initialId =
    props.modules.some((m) => m.descriptor.id === props.preferredEntryModuleId)
      ? props.preferredEntryModuleId!
      : props.modules[0]?.descriptor.id ?? "main";

  const openTargets = signal<VenireWindowTarget[]>(
    props.openAllModulesOnStart && props.modules.length > 0
      ? props.modules.map((m) => ({ moduleId: m.descriptor.id }))
      : [{ moduleId: initialId }],
  );
  const focusedKey = signal<string>(initialId);
  const statuses = signal<Record<string, ModuleStatus>>({});
  const errors = signal<Record<string, unknown>>({});
  const themeMode = signal<VenireThemeMode>(props.initialThemeMode ?? "dark");
  const preset = signal<VenirePalettePreset>(props.initialPreset ?? "system");
  const themePackId = signal<string>(props.initialThemePackId ?? "expressive");
  const amoledBlack = signal<boolean>(Boolean(props.amoledBlack));
  const useDynamicColor = signal<boolean>(props.initialUseDynamicColor ?? true);
  const motionTier = signal<VenireMotionTier>(props.initialMotionTier ?? "rich");
  const refreshStyle = signal<VenireRefreshStyle>(props.initialRefreshStyle ?? "auto");

  const ensureModuleInitialized = async (moduleId: string): Promise<void> => {
    statuses.set({ ...statuses(), [moduleId]: "initializing" });
    try {
      statuses.set({ ...statuses(), [moduleId]: "ready" });
    } catch (err) {
      errors.set({ ...errors(), [moduleId]: err });
      statuses.set({ ...statuses(), [moduleId]: "failed" });
    }
  };

  const openOrFocusWindow = async (requested: VenireWindowTarget): Promise<void> => {
    const mod = props.modules.find((m) => m.descriptor.id === requested.moduleId);
    if (!mod) return;
    const target: VenireWindowTarget =
      requested.instanceId && !mod.supportsMultipleWindows ? { moduleId: mod.descriptor.id } : requested;
    const key = windowTargetKey(target);
    if (!openTargets().some((t) => windowTargetKey(t) === key)) {
      openTargets.set([...openTargets(), target]);
    }
    focusedKey.set(key);
    await ensureModuleInitialized(mod.descriptor.id);
  };

  const closeWindow = (target: VenireWindowTarget): void => {
    const key = windowTargetKey(target);
    const remaining = openTargets().filter((t) => windowTargetKey(t) !== key);
    if (remaining.length === 0) {
      openTargets.set([]);
      props.onExitApplication?.();
      return;
    }
    openTargets.set(remaining);
    if (focusedKey() === key) focusedKey.set(windowTargetKey(remaining[remaining.length - 1]));
  };

  const windowService: VenireWindowServiceLike = {
    mode: "desktopMultiWindow",
    isWindowOpen: (moduleId) => openTargets().some((t) => t.moduleId === moduleId),
    updateOpenWindows: (targets) => openTargets.set([...targets]),
    openModuleWindow: (moduleId) => openOrFocusWindow({ moduleId }),
    closeModuleWindow: (moduleId) => closeWindow({ moduleId }),
    openWindow: openOrFocusWindow,
    closeWindow,
  };

  const makeShell = (activeModuleId: string): VenireShellController => ({
    modules: props.modules,
    embeddedModules: props.embeddedModules,
    registeredModules: allModules,
    activeModuleId,
    windowService,
    themeMode: themeMode(),
    preset: preset(),
    themePackId: themePackId(),
    amoledBlack: amoledBlack(),
    useDynamicColor: useDynamicColor(),
    motionTier: motionTier(),
    refreshStyle: refreshStyle(),
    statusOf: (id) => statuses()[id] ?? "dormant",
    lastErrorOf: (id) => errors()[id],
    ensureModuleInitialized,
    switchToModule: (moduleId) => openOrFocusWindow({ moduleId }),
    switchToNextModule: () => {
      if (props.modules.length <= 1) return;
      const curIdx = props.modules.findIndex((m) => m.descriptor.id === activeModuleId);
      const next = props.modules[(curIdx + 1) % props.modules.length];
      return openOrFocusWindow({ moduleId: next.descriptor.id });
    },
    setThemeMode: (mode) => themeMode.set(mode),
    setPreset: (next) => preset.set(next),
    setThemePackId: (packId) => themePackId.set(packId),
    setAmoledBlack: (enabled) => amoledBlack.set(enabled),
    setUseDynamicColor: (enabled) => useDynamicColor.set(enabled),
    setMotionTier: (tier) => motionTier.set(tier),
    setRefreshStyle: (style) => refreshStyle.set(style),
  });

  const activeTarget = openTargets().find((t) => windowTargetKey(t) === focusedKey()) ?? openTargets()[0];
  const isDark = themeMode() === "dark";
  const p = defaultPalette(isDark);
  const focusedShell = makeShell(activeTarget?.moduleId ?? initialId);

  const views = (
    <View class="flex-1 flex-col" style={{ backgroundColor: p.bg }}>
      <Scroll class="flex-row px-2 py-1" style={{ borderBottomWidth: 1, borderColor: p.border, maxHeight: 40 }}>
        {openTargets().map((target) => {
          const key = windowTargetKey(target);
          const mod = props.modules.find((m) => m.descriptor.id === target.moduleId);
          const label = mod ? `${mod.descriptor.displayName}${target.instanceId ? ` · ${target.instanceId}` : ""}` : target.moduleId;
          const isFocused = key === focusedKey();
          return (
            <View
              class="flex-row items-center gap-1 px-2 py-1 mr-1 rounded-lg"
              style={{ backgroundColor: isFocused ? p.primaryContainer : p.surface, borderWidth: 1, borderColor: p.border }}
            >
              <View role="button" accessibilityLabel={`聚焦窗口：${label}`} onPress={() => void openOrFocusWindow(target)}>
                <Text style={{ fontSize: 12, fontWeight: isFocused ? "700" : "400", color: p.text }}>{label}</Text>
              </View>
              <View role="button" accessibilityLabel={`关闭窗口：${label}`} onPress={() => closeWindow(target)} class="px-1">
                <Text style={{ fontSize: 11, color: p.muted }}>×</Text>
              </View>
            </View>
          );
        })}
      </Scroll>

      {activeTarget ? (
        <View class="flex-1" style={{ backgroundColor: p.surface }}>
          {props.renderWindowContent ? (
            props.renderWindowContent(activeTarget, makeShell(activeTarget.moduleId)) as JSX.Element
          ) : (
            <View class="flex-1 items-center justify-center p-6">
              <Text style={{ fontSize: 14, color: p.text }}>
                {`${activeTarget.moduleId} · ${defaultWindowSize(activeTarget.moduleId).width}×${defaultWindowSize(activeTarget.moduleId).height}`}
              </Text>
            </View>
          )}
        </View>
      ) : null}
    </View>
  );

  if (platform() !== "darwin") return views;
  return (
    <VenireDesktopMenu
      title={props.title}
      shellController={focusedShell}
      windowItems={props.windowMenuBuilder?.() ?? []}
      isDark={isDark}
    >
      {views}
    </VenireDesktopMenu>
  );
}

// ============================================================================
// 4. venire_reader_host.dart -> Image / Novel Reader & Settings Hosts
// ============================================================================

export interface VenireImageReaderHostProps {
  request: OpenMediaRequest;
  shell: VenireShellController | null;
  colorScheme?: VenireColorScheme;
  isDark?: boolean;
  fallback?: () => unknown;
}

export function VenireImageReaderHost(props: VenireImageReaderHostProps) {
  const initializing = signal(false);
  const copied = signal(false);
  const p = defaultPalette(Boolean(props.isDark));
  const provider = props.shell?.registeredModules.find(isImageReaderProvider) ?? null;

  if (!props.shell || !provider) {
    return props.fallback ? props.fallback() : (
      <View class="flex-1 items-center justify-center p-6"><Text style={{ fontSize: 13, color: p.muted }}>当前分发壳未装配图片阅读器组件（Rossi）</Text></View>
    );
  }
  const id = provider.descriptor.id;
  const status = props.shell.statusOf(id);
  const startInit = () => {
    if (initializing()) return;
    initializing.set(true);
    void props.shell!.ensureModuleInitialized(id).finally(() => initializing.set(false));
  };

  if (status === "dormant") {
    queueMicrotask(startInit);
    return <View class="flex-1 items-center justify-center p-6"><Text style={{ fontSize: 13, color: p.muted }}>正在初始化图片阅读器组件...</Text></View>;
  }
  if (status === "initializing" || initializing()) {
    return <View class="flex-1 items-center justify-center p-6"><Text style={{ fontSize: 13, color: p.muted }}>正在加载图片阅读器...</Text></View>;
  }
  if (status === "failed") {
    if (props.fallback) return props.fallback();
    const err = props.shell.lastErrorOf(id);
    const errText = err == null ? "" : String(err);
    return (
      <View class="flex-1 items-center justify-center p-6 gap-3">
        <Text style={{ fontSize: 13, color: p.text }}>{`${provider.descriptor.displayName} 阅读器组件初始化失败`}</Text>
        {errText ? <Text style={{ fontSize: 12, color: p.muted }}>{errText}</Text> : null}
        <View class="flex-row gap-2">
          <View role="button" accessibilityLabel="重试加载图片阅读器" onPress={startInit} class="px-4 py-2 rounded-lg" style={{ backgroundColor: p.primaryContainer }}>
            <Text style={{ fontSize: 12, fontWeight: "600", color: p.primaryContainerFg }}>重试加载</Text>
          </View>
          {errText ? (
            <View
              role="button"
              accessibilityLabel="复制图片阅读器初始化报错"
              onPress={() => {
                copyTextFallback(`${provider.descriptor.displayName} 阅读器组件初始化失败\n${errText}`);
                copied.set(true);
              }}
              class="px-4 py-2 rounded-lg"
              style={{ borderWidth: 1, borderColor: p.border }}
            >
              <Text style={{ fontSize: 12, color: p.text }}>{copied() ? "已复制" : "复制报错"}</Text>
            </View>
          ) : null}
        </View>
      </View>
    );
  }
  return provider.buildImageReader(props.request, props.colorScheme) ?? props.fallback?.() ?? (
    <View class="flex-1 items-center justify-center p-6"><Text style={{ fontSize: 13, color: p.muted }}>无法构建图片阅读器组件</Text></View>
  );
}

VenireImageReaderHost.syncPalette = (
  shell: VenireShellController | null,
  params: { colorScheme?: VenireColorScheme; colorScope?: VenireColorScopeValue },
): void => {
  const provider = shell?.registeredModules.find(isImageReaderProvider);
  if (!provider) return;
  if (params.colorScheme) provider.cacheImageReaderPalette({ colorScheme: params.colorScheme });
  else if (params.colorScope) {
    provider.cacheImageReaderPalette({
      lightScheme: params.colorScope.light,
      darkScheme: params.colorScope.dark,
      themeMode: params.colorScope.themeMode,
    });
  }
};

VenireImageReaderHost.prewarm = (shell: VenireShellController | null): void => {
  const provider = shell?.registeredModules.find(isImageReaderProvider);
  if (shell && provider && shell.statusOf(provider.descriptor.id) === "dormant") {
    void shell.ensureModuleInitialized(provider.descriptor.id);
  }
};

export interface VenireNovelReaderHostProps {
  request: OpenNovelRequest;
  shell: VenireShellController | null;
  isDark?: boolean;
  fallback?: () => unknown;
}

export function VenireNovelReaderHost(props: VenireNovelReaderHostProps) {
  const initializing = signal(false);
  const p = defaultPalette(Boolean(props.isDark));
  const provider = props.shell?.registeredModules.find(isNovelReaderProvider) ?? null;

  if (!props.shell || !provider) {
    return props.fallback ? props.fallback() : (
      <View class="flex-1 items-center justify-center p-6"><Text style={{ fontSize: 13, color: p.muted }}>当前分发壳未装配小说阅读器组件（Fushi）</Text></View>
    );
  }
  const id = provider.descriptor.id;
  const status = props.shell.statusOf(id);
  const startInit = () => {
    if (initializing()) return;
    initializing.set(true);
    void props.shell!.ensureModuleInitialized(id).finally(() => initializing.set(false));
  };

  if (status === "dormant") {
    queueMicrotask(startInit);
    return <View class="flex-1 items-center justify-center p-6"><Text style={{ fontSize: 13, color: p.muted }}>正在初始化小说阅读器组件...</Text></View>;
  }
  if (status === "initializing" || initializing()) {
    return <View class="flex-1 items-center justify-center p-6"><Text style={{ fontSize: 13, color: p.muted }}>正在加载小说阅读器...</Text></View>;
  }
  if (status === "failed") {
    return props.fallback ? props.fallback() : (
      <View class="flex-1 items-center justify-center p-6 gap-3">
        <Text style={{ fontSize: 13, color: p.text }}>{`${provider.descriptor.displayName} 小说阅读器组件初始化失败`}</Text>
        <View role="button" accessibilityLabel="重试加载小说阅读器" onPress={startInit} class="px-4 py-2 rounded-lg" style={{ backgroundColor: p.primaryContainer }}>
          <Text style={{ fontSize: 12, fontWeight: "600", color: p.primaryContainerFg }}>重试加载</Text>
        </View>
      </View>
    );
  }
  return provider.buildNovelReader(props.request) ?? props.fallback?.() ?? (
    <View class="flex-1 items-center justify-center p-6"><Text style={{ fontSize: 13, color: p.muted }}>无法构建小说阅读器组件</Text></View>
  );
}

VenireNovelReaderHost.prewarm = (shell: VenireShellController | null): void => {
  const provider = shell?.registeredModules.find(isNovelReaderProvider);
  if (shell && provider && shell.statusOf(provider.descriptor.id) === "dormant") {
    void shell.ensureModuleInitialized(provider.descriptor.id);
  }
};

export interface VenireImageReaderSettingsHostProps {
  shell: VenireShellController | null;
  consumerModuleId?: string;
  autoInitialize?: boolean;
  isDark?: boolean;
  fallback?: () => unknown;
}

export function VenireImageReaderSettingsHost(props: VenireImageReaderSettingsHostProps) {
  const initializing = signal(false);
  const p = defaultPalette(Boolean(props.isDark));
  const provider = props.shell?.registeredModules.find(isImageReaderProvider) ?? null;
  if (!props.shell || !provider) return props.fallback ? props.fallback() : null;

  const id = provider.descriptor.id;
  const status = props.shell.statusOf(id);
  const scheduleInit = () => {
    if (initializing()) return;
    initializing.set(true);
    void props.shell!.ensureModuleInitialized(id).finally(() => initializing.set(false));
  };

  if (status === "dormant") {
    if (props.autoInitialize === false) {
      return (
        <View class="flex-row items-center justify-between gap-3 p-3 rounded-2xl" style={{ backgroundColor: p.card, borderWidth: 1, borderColor: p.border }}>
          <View class="flex-1 flex-col gap-1">
            <Text style={{ fontSize: 13, fontWeight: "700", color: p.text }}>{`${provider.descriptor.displayName} 阅读器设置`}</Text>
            <Text style={{ fontSize: 11, color: p.muted }}>模块尚未启动，点击按需加载完整设置与键位绑定</Text>
          </View>
          <View role="button" accessibilityLabel="按需加载图片阅读器设置" onPress={scheduleInit} class="px-3 py-2 rounded-lg" style={{ backgroundColor: p.primaryContainer }}>
            <Text style={{ fontSize: 12, fontWeight: "600", color: p.primaryContainerFg }}>按需加载</Text>
          </View>
        </View>
      );
    }
    queueMicrotask(scheduleInit);
    return <View class="items-center justify-center py-4"><Text style={{ fontSize: 12, color: p.muted }}>正在加载阅读器设置...</Text></View>;
  }
  if (status === "initializing" || initializing()) {
    return <View class="items-center justify-center py-4"><Text style={{ fontSize: 12, color: p.muted }}>正在加载阅读器设置...</Text></View>;
  }
  if (status === "failed") return props.fallback ? props.fallback() : null;
  return provider.buildImageReaderSettings(props.consumerModuleId) ?? props.fallback?.() ?? null;
}

export interface VenireNovelReaderSettingsHostProps {
  shell: VenireShellController | null;
  isDark?: boolean;
  fallback?: () => unknown;
}

export function VenireNovelReaderSettingsHost(props: VenireNovelReaderSettingsHostProps) {
  const initializing = signal(false);
  const p = defaultPalette(Boolean(props.isDark));
  const provider = props.shell?.registeredModules.find(isNovelReaderProvider) ?? null;
  if (!props.shell || !provider) return props.fallback ? props.fallback() : null;

  const id = provider.descriptor.id;
  const status = props.shell.statusOf(id);
  const scheduleInit = () => {
    if (initializing()) return;
    initializing.set(true);
    void props.shell!.ensureModuleInitialized(id).finally(() => initializing.set(false));
  };

  if (status === "dormant") {
    queueMicrotask(scheduleInit);
    return <View class="items-center justify-center py-4"><Text style={{ fontSize: 12, color: p.muted }}>正在加载小说阅读器设置...</Text></View>;
  }
  if (status === "initializing" || initializing()) {
    return <View class="items-center justify-center py-4"><Text style={{ fontSize: 12, color: p.muted }}>正在加载小说阅读器设置...</Text></View>;
  }
  if (status === "failed") return props.fallback ? props.fallback() : null;
  return provider.buildNovelReaderSettings() ?? props.fallback?.() ?? null;
}
