/**
 * Flutter -> NSH 1:1 parity for `venire_workspace_bubbles` stage, dynamic island,
 * drag-dismiss, and bottom-bar customizer.
 * Sources:
 * - flutter/packages/venire_workspace_bubbles/lib/src/workspace_bottom_bar_customizer.dart
 * - flutter/packages/venire_workspace_bubbles/lib/src/workspace_bubble_drag_dismiss.dart
 * - flutter/packages/venire_workspace_bubbles/lib/src/workspace_dynamic_island.dart
 * - flutter/packages/venire_workspace_bubbles/lib/src/workspace_island_segments.dart
 * - flutter/packages/venire_workspace_bubbles/lib/src/workspace_floating_stage.dart
 */
import { context, Scroll, signal, Text, View, type JSX } from "nsh";

const C = {
  surface: "#1B1D19", surfaceLow: "#20231E", surfaceHigh: "#2C3029",
  onSurface: "#E5E7E0", onSurfaceVariant: "#B8BDB0",
  primary: "#A9D07B", primaryContainer: "#354B1D", onPrimaryContainer: "#C5EC95",
  secondary: "#BFCBAD", secondaryContainer: "#404B34", onSecondaryContainer: "#DBE7C8",
  tertiary: "#A0CFD0", tertiaryContainer: "#1F4E50",
  error: "#FFB4AB", onError: "#690005", errorSurface: "#541A18", onErrorSurface: "#FFDAD6",
  borderSubtle: "rgba(184, 189, 176, 0.35)", borderStrong: "rgba(184, 189, 176, 0.55)",
  scrim: "rgba(0, 0, 0, 0.36)",
} as const;

const SEGMENT_TONES = [
  "#8BC34A", "#4DB6AC", "#64B5F6", "#9575CD", "#F06292", "#FFB74D", "#AED581", "#4FC3F7",
] as const;

export type WorkspaceBubbleKind = "artist" | "novel" | "novelSeries" | "manga" | "specialPanel" | "custom";
export type WorkspaceWindowMode = "collapsed" | "floating" | "fullscreen";
export type FloatingStageStyle = "floating" | "fused" | "sidebar";
export type BubbleMenuAxis = "vertical" | "horizontal";

export interface WorkspaceBubbleItem {
  readonly workspaceId: string;
  readonly displayTitle: string;
  readonly kind: WorkspaceBubbleKind;
  readonly avatarUrl?: string | null;
  readonly progress?: number;
  readonly dormant?: boolean;
}

export interface WorkspaceBubbleControllerLike {
  readonly workspaces: readonly WorkspaceBubbleItem[];
  readonly selectedWorkspaceId: string | null;
  readonly activeWorkspace: WorkspaceBubbleItem | null;
  readonly windowMode: WorkspaceWindowMode;
  readonly isWorkspaceFocused: boolean;
  selectWorkspace: (workspaceId: string, opts?: { collapseBar?: boolean }) => void;
  swipeCycleWorkspace: (step: number) => boolean;
  setWindowMode: (mode: WorkspaceWindowMode) => void;
  toggleFloatingMode: () => void;
  collapseToFeed: () => void;
  dismissWorkspace: (workspaceId: string) => void;
  navigateBackInWorkspace: () => boolean;
  addListener?: (listener: () => void) => void;
  removeListener?: (listener: () => void) => void;
}

export type BubbleAvatarImageBuilder = (url: string, size: number) => JSX.Element;

// ── 1. workspace_bottom_bar_customizer.dart ──────────────────────────────────
export const WorkspaceBottomBarPlacement = { visible: "visible", overflow: "overflow", hidden: "hidden" } as const;
export type WorkspaceBottomBarPlacement = (typeof WorkspaceBottomBarPlacement)[keyof typeof WorkspaceBottomBarPlacement];

export function workspaceBottomBarPlacementLabel(p: WorkspaceBottomBarPlacement): string {
  return p === "visible" ? "显示" : p === "overflow" ? "更多" : "隐藏";
}

export function workspaceBottomBarPlacementFromWire(raw: unknown): WorkspaceBottomBarPlacement {
  return raw === "overflow" || raw === "hidden" || raw === "visible" ? raw : "visible";
}

export interface WorkspaceBottomBarAction {
  readonly id: string;
  readonly label: string;
  readonly icon: JSX.Element;
  readonly tooltip?: string;
  readonly selected?: boolean;
  readonly enabled?: boolean;
  readonly isDestructive?: boolean;
  readonly defaultPlacement?: WorkspaceBottomBarPlacement;
  readonly onPressed?: () => void;
  readonly key?: string;
}

export class WorkspaceBottomBarRule {
  readonly id: string;
  readonly placement: WorkspaceBottomBarPlacement;
  constructor(params: { id: string; placement: WorkspaceBottomBarPlacement }) {
    this.id = params.id;
    this.placement = params.placement;
  }
  copyWith(patch: Partial<{ id: string; placement: WorkspaceBottomBarPlacement }>): WorkspaceBottomBarRule {
    return new WorkspaceBottomBarRule({ id: patch.id ?? this.id, placement: patch.placement ?? this.placement });
  }
  toJson(): Record<string, unknown> { return { id: this.id, placement: this.placement }; }
  static fromJson(json: Record<string, unknown>): WorkspaceBottomBarRule {
    return new WorkspaceBottomBarRule({
      id: typeof json.id === "string" ? json.id : "",
      placement: workspaceBottomBarPlacementFromWire(json.placement),
    });
  }
  equals(other: WorkspaceBottomBarRule): boolean { return this.id === other.id && this.placement === other.placement; }
}

export class WorkspaceBottomBarConfig {
  static readonly defaults = new WorkspaceBottomBarConfig();
  readonly showLabels: boolean;
  readonly rules: readonly WorkspaceBottomBarRule[];
  constructor(params?: { showLabels?: boolean; rules?: readonly WorkspaceBottomBarRule[] }) {
    this.showLabels = params?.showLabels ?? false;
    this.rules = params?.rules ?? [];
  }
  copyWith(patch: Partial<{ showLabels: boolean; rules: readonly WorkspaceBottomBarRule[] }>): WorkspaceBottomBarConfig {
    return new WorkspaceBottomBarConfig({ showLabels: patch.showLabels ?? this.showLabels, rules: patch.rules ?? this.rules });
  }
  normalizedRules(available: readonly WorkspaceBottomBarAction[]): WorkspaceBottomBarRule[] {
    const validIds = new Set(available.map((a) => a.id));
    const result: WorkspaceBottomBarRule[] = [];
    const seen = new Set<string>();
    for (const rule of this.rules) {
      if (validIds.has(rule.id) && !seen.has(rule.id)) { seen.add(rule.id); result.push(rule); }
    }
    for (const action of available) {
      if (!seen.has(action.id)) {
        seen.add(action.id);
        result.push(new WorkspaceBottomBarRule({ id: action.id, placement: action.defaultPlacement ?? "visible" }));
      }
    }
    return result;
  }
  toJson(): Record<string, unknown> {
    return { showLabels: this.showLabels, rules: this.rules.map((r) => r.toJson()) };
  }
  static fromJson(json: Record<string, unknown>): WorkspaceBottomBarConfig {
    const parsed: WorkspaceBottomBarRule[] = [];
    const seen = new Set<string>();
    if (Array.isArray(json.rules)) {
      for (const item of json.rules) {
        if (item && typeof item === "object") {
          const rule = WorkspaceBottomBarRule.fromJson(item as Record<string, unknown>);
          if (rule.id.length > 0 && !seen.has(rule.id)) { seen.add(rule.id); parsed.push(rule); }
        }
      }
    }
    return new WorkspaceBottomBarConfig({ showLabels: typeof json.showLabels === "boolean" ? json.showLabels : false, rules: parsed });
  }
  equals(other: WorkspaceBottomBarConfig): boolean {
    if (this.showLabels !== other.showLabels || this.rules.length !== other.rules.length) return false;
    return this.rules.every((r, i) => r.equals(other.rules[i]!));
  }
}

export class WorkspaceBottomBarCustomizationController {
  static readonly instance = new WorkspaceBottomBarCustomizationController();
  private readonly _byScope = new Map<string, WorkspaceBottomBarConfig>();
  private readonly _listeners = new Set<() => void>();
  private _onPersist: ((json: string) => void) | null = null;
  addListener(listener: () => void): void { this._listeners.add(listener); }
  removeListener(listener: () => void): void { this._listeners.delete(listener); }
  notifyListeners(): void { for (const fn of this._listeners) fn(); }
  attachPersistence(params: { initialJson?: string | null; onPersist: (json: string) => void }): void {
    this._onPersist = params.onPersist;
    if (params.initialJson && params.initialJson.trim().length > 0) this.loadFromJson(params.initialJson, true);
  }
  configFor(scopeId: string): WorkspaceBottomBarConfig { return this._byScope.get(scopeId) ?? WorkspaceBottomBarConfig.defaults; }
  updateScope(scopeId: string, config: WorkspaceBottomBarConfig): void {
    const prev = this._byScope.get(scopeId);
    if (prev && prev.equals(config)) return;
    this._byScope.set(scopeId, config);
    this.notifyListeners();
    this._onPersist?.(this.encodeJson());
  }
  resetScope(scopeId: string): void {
    if (!this._byScope.has(scopeId)) return;
    this._byScope.delete(scopeId);
    this.notifyListeners();
    this._onPersist?.(this.encodeJson());
  }
  encodeJson(): string {
    const scopes: Record<string, unknown> = {};
    for (const [k, v] of this._byScope.entries()) scopes[k] = v.toJson();
    return JSON.stringify({ version: 1, scopes });
  }
  loadFromJson(raw: string, notify = false): void {
    try {
      const decoded = JSON.parse(raw) as unknown;
      if (!decoded || typeof decoded !== "object") return;
      const scopes = (decoded as Record<string, unknown>).scopes;
      if (!scopes || typeof scopes !== "object") return;
      this._byScope.clear();
      for (const [k, v] of Object.entries(scopes as Record<string, unknown>)) {
        if (k.length > 0 && v && typeof v === "object") {
          this._byScope.set(k, WorkspaceBottomBarConfig.fromJson(v as Record<string, unknown>));
        }
      }
      if (notify) this.notifyListeners();
    } catch { /* ignore malformed JSON matching Dart source */ }
  }
}

export interface WorkspaceBottomBarCustomizerSession {
  readonly scopeId: string;
  readonly title: string;
  readonly actions: readonly WorkspaceBottomBarAction[];
  getDraft: () => WorkspaceBottomBarConfig;
  setShowLabels: (showLabels: boolean) => void;
  setPlacement: (actionId: string, placement: WorkspaceBottomBarPlacement) => void;
  moveRule: (fromIndex: number, toIndex: number) => void;
  resetDefaults: () => void;
  save: () => void;
}

export function showWorkspaceBottomBarCustomizer(params: {
  scopeId: string;
  title: string;
  actions: readonly WorkspaceBottomBarAction[];
  controller?: WorkspaceBottomBarCustomizationController;
}): WorkspaceBottomBarCustomizerSession {
  const ctrl = params.controller ?? WorkspaceBottomBarCustomizationController.instance;
  let draft = ctrl.configFor(params.scopeId);
  return {
    scopeId: params.scopeId, title: params.title, actions: params.actions,
    getDraft: () => draft,
    setShowLabels: (showLabels) => { draft = draft.copyWith({ showLabels }); },
    setPlacement: (actionId, placement) => {
      draft = draft.copyWith({ rules: draft.normalizedRules(params.actions).map((r) => (r.id === actionId ? r.copyWith({ placement }) : r)) });
    },
    moveRule: (fromIndex, toIndex) => {
      const list = draft.normalizedRules(params.actions).slice();
      if (fromIndex < 0 || fromIndex >= list.length || toIndex < 0 || toIndex >= list.length) return;
      const [item] = list.splice(fromIndex, 1);
      if (item) list.splice(toIndex, 0, item);
      draft = draft.copyWith({ rules: list });
    },
    resetDefaults: () => { draft = WorkspaceBottomBarConfig.defaults; },
    save: () => { ctrl.updateScope(params.scopeId, draft); },
  };
}

// ── 2. workspace_bubble_drag_dismiss.dart ────────────────────────────────────
export const WorkspaceBubbleDismissDirection = { left: "left", right: "right", up: "up", down: "down" } as const;
export type WorkspaceBubbleDismissDirection = (typeof WorkspaceBubbleDismissDirection)[keyof typeof WorkspaceBubbleDismissDirection];

export interface WorkspaceBubbleDragDismissProps {
  readonly children: JSX.Element;
  readonly feedbackBuilder?: () => JSX.Element;
  readonly onDismiss: () => void;
  readonly onDraggingChanged?: (dragging: boolean) => void;
  readonly direction?: WorkspaceBubbleDismissDirection;
  readonly threshold?: number;
  readonly enabled?: boolean;
}

export function WorkspaceBubbleDragDismiss(props: WorkspaceBubbleDragDismissProps): JSX.Element {
  const direction = props.direction ?? "left";
  const threshold = props.threshold ?? 64;
  const enabled = props.enabled !== false;
  const dragging = signal(false);
  const dropHot = signal(false);
  let startX = 0; let startY = 0;

  const isDropHot = (dx: number, dy: number) =>
    (direction === "left" ? -dx : direction === "right" ? dx : direction === "up" ? -dy : dy) >= threshold;
  const reset = () => {
    const was = dragging();
    dragging.set(false); dropHot.set(false);
    if (was) props.onDraggingChanged?.(false);
  };

  return (
    <View
      testID="workspace_bubble_drag_dismiss"
      onTouchStart={(e) => { if (!enabled) return; startX = e.locationX; startY = e.locationY; dragging.set(true); dropHot.set(false); props.onDraggingChanged?.(true); }}
      onTouchMove={(e) => { if (!enabled || !dragging()) return; dropHot.set(isDropHot(e.locationX - startX, e.locationY - startY)); }}
      onTouchEnd={() => { if (!enabled || !dragging()) return; const hit = dropHot(); reset(); if (hit) props.onDismiss(); }}
      onTouchCancel={reset}
      style={{ opacity: dragging() ? 0.24 : 1, position: "relative" }}
    >
      {props.children}
      {dragging() ? (
        <View
          testID="workspace_bubble_dismiss_zone"
          style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: dropHot() ? 16 : 999, backgroundColor: dropHot() ? C.error : C.errorSurface, marginTop: 4, alignItems: "center", justifyContent: "center" }}
        >
          <Text style={{ fontSize: 12, fontWeight: "700", color: dropHot() ? C.onError : C.onErrorSurface }}>
            {dropHot() ? "松手关闭工作区" : "拖到此处关闭工作区"}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

// ── 3. workspace_dynamic_island.dart & workspace_island_segments.dart ────────
export const WorkspaceIslandPresentation = { pill: "pill", full: "full" } as const;
export type WorkspaceIslandPresentation = (typeof WorkspaceIslandPresentation)[keyof typeof WorkspaceIslandPresentation];

const K_AXIS_LOCK = 8; const K_SWIPE_CYCLE = 28; const K_VERTICAL_ARM = 36; const K_PULL_DOWN_SPAN = 72;

function segmentTonesForId(id: string): readonly [string, string] {
  let seed = 0;
  for (let i = 0; i < id.length; i++) seed = (seed * 31 + id.charCodeAt(i)) & 0x7fffffff;
  return [SEGMENT_TONES[seed % SEGMENT_TONES.length]!, SEGMENT_TONES[(seed + 1 + (Math.floor(seed / 8) % 7)) % SEGMENT_TONES.length]!];
}

function BubbleAvatarCircle(props: { workspace: WorkspaceBubbleItem; selected: boolean; size: number; imageBuilder?: BubbleAvatarImageBuilder }): JSX.Element {
  const ws = props.workspace;
  const isNovel = ws.kind === "novel" || ws.kind === "novelSeries";
  const isSpecial = ws.kind === "specialPanel";
  const bg = isNovel ? C.tertiaryContainer : isSpecial ? C.secondaryContainer : C.primaryContainer;
  const border = props.selected ? (isNovel ? C.tertiary : isSpecial ? C.secondary : C.primary) : C.surfaceLow;
  const label = ws.displayTitle.trim().slice(0, 2) || "P";
  return (
    <View style={{ width: props.size, height: props.size, borderRadius: isNovel ? 10 : props.selected ? 12 : props.size / 2, backgroundColor: bg, borderWidth: props.selected ? 2 : 1, borderColor: border, alignItems: "center", justifyContent: "center", opacity: ws.dormant ? 0.58 : 1 }}>
      {ws.avatarUrl && props.imageBuilder ? props.imageBuilder(ws.avatarUrl, props.size) : (
        <Text style={{ fontSize: Math.max(10, Math.round(props.size * 0.34)), fontWeight: "800", color: C.onPrimaryContainer }}>{label}</Text>
      )}
    </View>
  );
}

export interface WorkspaceDynamicIslandProps {
  readonly controller: WorkspaceBubbleControllerLike;
  readonly presentation?: WorkspaceIslandPresentation;
  readonly onSelectWorkspace: (workspaceId: string) => void;
  readonly onExpandFullscreen: () => void;
  readonly onCollapseToFeed: () => void;
  readonly onDismissWorkspace?: (workspaceId: string) => void;
  readonly onCloseActiveWorkspace?: () => void;
  readonly onPullDownProgress?: (progress: number) => void;
  readonly imageBuilder?: BubbleAvatarImageBuilder;
}

export function WorkspaceDynamicIsland(props: WorkspaceDynamicIslandProps): JSX.Element | null {
  const expanded = signal(false);
  const dragY = signal(0);
  const armed = signal<"none" | "collapse" | "close">("none");
  let startX = 0; let startY = 0; let axis: "none" | "horizontal" | "vertical" = "none"; let horizDone = false; let lastTap = 0;

  const items = props.controller.workspaces;
  if (items.length === 0) return null;
  const active = props.controller.activeWorkspace ?? items[0]!;
  const activeIdx = Math.max(0, items.findIndex((w) => w.workspaceId === active.workspaceId));
  const reset = () => { if (dragY() > 0) props.onPullDownProgress?.(0); axis = "none"; horizDone = false; dragY.set(0); armed.set("none"); };

  if (expanded() || (props.presentation ?? "pill") === "full") {
    return (
      <View testID="workspace_island_expanded" style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 10, paddingVertical: 6, borderRadius: 28, backgroundColor: C.surfaceHigh, borderWidth: 1, borderColor: C.borderStrong, columnGap: 8 }}>
        <Scroll horizontal style={{ flexShrink: 1 }}>
          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
            {items.map((ws) => {
              const selected = props.controller.selectedWorkspaceId === ws.workspaceId;
              return (
                <View role="button" accessibilityLabel={`切换到 ${ws.displayTitle}`} accessibilityState={{ selected }} onTouchEnd={() => { expanded.set(false); props.onSelectWorkspace(ws.workspaceId); }} style={{ alignItems: "center", rowGap: 3, paddingHorizontal: 2 }}>
                  <BubbleAvatarCircle workspace={ws} selected={selected} size={34} imageBuilder={props.imageBuilder} />
                  <View style={{ width: selected ? 16 : 4, height: 3, borderRadius: 999, backgroundColor: selected ? C.primary : "transparent" }} />
                </View>
              );
            })}
          </View>
        </Scroll>
        <View style={{ width: 1, height: 22, backgroundColor: C.borderStrong }} />
        <View style={{ flexDirection: "row", columnGap: 4 }}>
          <View testID="floating_strip_fullscreen" role="button" accessibilityLabel="切换为独占全屏" onTouchEnd={() => { expanded.set(false); props.onExpandFullscreen(); }} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: C.primaryContainer, alignItems: "center", justifyContent: "center" }}>
            <Text style={{ fontSize: 12, fontWeight: "700", color: C.onPrimaryContainer }}>全</Text>
          </View>
          <View testID="floating_strip_collapse" role="button" accessibilityLabel="收起回主界面" onTouchEnd={() => { expanded.set(false); props.onCollapseToFeed(); }} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: C.secondaryContainer, alignItems: "center", justifyContent: "center" }}>
            <Text style={{ fontSize: 12, fontWeight: "700", color: C.onSecondaryContainer }}>收</Text>
          </View>
          {props.onCloseActiveWorkspace ? (
            <View testID="floating_strip_close" role="button" accessibilityLabel="关闭当前工作区" onTouchEnd={() => { expanded.set(false); props.onCloseActiveWorkspace?.(); }} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: C.errorSurface, alignItems: "center", justifyContent: "center" }}>
              <Text style={{ fontSize: 12, fontWeight: "700", color: C.error }}>关</Text>
            </View>
          ) : null}
        </View>
      </View>
    );
  }

  const nearClose = !!props.onCloseActiveWorkspace && dragY() <= -K_AXIS_LOCK;
  const nearCollapse = dragY() >= K_AXIS_LOCK;
  const pillBg = armed() === "close" ? C.error : nearClose ? C.errorSurface : nearCollapse ? C.secondaryContainer : C.surfaceHigh;
  const pillFg = armed() === "close" ? C.onError : nearClose ? C.onErrorSurface : nearCollapse ? C.onSecondaryContainer : C.onSurface;

  return (
    <View
      testID="workspace_island_compact"
      role="button"
      accessibilityLabel={`灵动岛，当前工作区 ${active.displayTitle}`}
      onTouchStart={(e) => { startX = e.locationX; startY = e.locationY; axis = "none"; horizDone = false; }}
      onTouchMove={(e) => {
        const dx = e.locationX - startX; const dy = e.locationY - startY;
        if (axis === "none") {
          if (Math.abs(dx) < K_AXIS_LOCK && Math.abs(dy) < K_AXIS_LOCK) return;
          axis = Math.abs(dx) >= Math.abs(dy) ? "horizontal" : "vertical";
        }
        if (axis === "horizontal") {
          if (!horizDone && Math.abs(dx) >= K_SWIPE_CYCLE) { horizDone = true; props.controller.swipeCycleWorkspace(dx < 0 ? 1 : -1); }
          return;
        }
        dragY.set(dy);
        props.onPullDownProgress?.(dy > 0 ? Math.min(1, dy / K_PULL_DOWN_SPAN) : 0);
        armed.set(dy >= K_VERTICAL_ARM ? "collapse" : dy <= -K_VERTICAL_ARM && props.onCloseActiveWorkspace ? "close" : "none");
      }}
      onTouchEnd={() => {
        const wasAxis = axis; const wasArmed = armed(); reset();
        if (wasAxis === "vertical") {
          if (wasArmed === "close") props.onCloseActiveWorkspace?.();
          else if (wasArmed === "collapse") props.onCollapseToFeed();
        } else if (wasAxis === "none") {
          const now = Date.now();
          if (now - lastTap < 260) { lastTap = 0; props.onExpandFullscreen(); }
          else { lastTap = now; if ((props.presentation ?? "pill") === "pill") expanded.set(true); }
        }
      }}
      onTouchCancel={reset}
      style={{ height: 30, minWidth: 96, maxWidth: 220, paddingHorizontal: 8, borderRadius: nearClose ? 16 : 999, backgroundColor: pillBg, borderWidth: 1, borderColor: C.borderStrong, flexDirection: "row", alignItems: "center", justifyContent: "center", columnGap: 6 }}
    >
      {nearClose ? (
        <Text style={{ fontSize: 11, fontWeight: "700", color: pillFg }}>{armed() === "close" ? "松手关闭" : "上推关闭"}</Text>
      ) : nearCollapse ? (
        <Text style={{ fontSize: 11, fontWeight: "700", color: pillFg }}>{armed() === "collapse" ? "松手收起" : "下拉收起"}</Text>
      ) : (
        <>
          <BubbleAvatarCircle workspace={active} selected size={20} imageBuilder={props.imageBuilder} />
          <Text style={{ fontSize: 11, fontWeight: "600", color: pillFg }}>{active.displayTitle}</Text>
          {items.length > 1 ? <Text style={{ fontSize: 10, fontWeight: "600", color: C.onSurfaceVariant }}>{`${activeIdx + 1}/${items.length}`}</Text> : null}
        </>
      )}
    </View>
  );
}

export interface WorkspaceFullscreenIslandHandleProps {
  readonly controller: WorkspaceBubbleControllerLike;
  readonly presentation?: WorkspaceIslandPresentation;
  readonly onExitFullscreen: () => void;
  readonly onCollapseToFeed: () => void;
  readonly onSelectWorkspace: (workspaceId: string) => void;
  readonly onDismissWorkspace?: (workspaceId: string) => void;
  readonly onCloseActiveWorkspace?: () => void;
  readonly imageBuilder?: BubbleAvatarImageBuilder;
}

export function WorkspaceFullscreenIslandHandle(props: WorkspaceFullscreenIslandHandleProps): JSX.Element | null {
  const expanded = signal(false);
  const items = props.controller.workspaces;
  if (items.length === 0) return null;
  const active = props.controller.activeWorkspace ?? items[0]!;
  if (expanded() || (props.presentation ?? "pill") === "full") {
    return (
      <WorkspaceDynamicIsland
        controller={props.controller} presentation="full"
        onSelectWorkspace={(id) => { expanded.set(false); props.onSelectWorkspace(id); }}
        onExpandFullscreen={() => { expanded.set(false); props.onExitFullscreen(); }}
        onCollapseToFeed={() => { expanded.set(false); props.onCollapseToFeed(); }}
        onDismissWorkspace={props.onDismissWorkspace}
        onCloseActiveWorkspace={props.onCloseActiveWorkspace ? () => { expanded.set(false); props.onCloseActiveWorkspace?.(); } : undefined}
        imageBuilder={props.imageBuilder}
      />
    );
  }
  return (
    <View testID="workspace_fullscreen_island_handle" style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", columnGap: 4, paddingVertical: 6 }}>
      {items.map((item) => {
        const selected = item.workspaceId === active.workspaceId;
        const [startTone] = segmentTonesForId(item.workspaceId);
        return (
          <View testID={`workspace_segment_${item.workspaceId}`} role="button" accessibilityLabel={selected ? `管理当前工作区 ${item.displayTitle}` : `切换到 ${item.displayTitle}`} accessibilityState={{ selected }} onTouchEnd={() => { if (selected) expanded.set(true); else props.onSelectWorkspace(item.workspaceId); }} style={{ width: 44, height: 24, alignItems: "center", justifyContent: "center" }}>
            <View style={{ width: items.length === 1 || selected ? 40 : 32, height: selected ? 8 : 4, borderRadius: 999, backgroundColor: items.length === 1 ? "#FFFFFF" : startTone }} />
          </View>
        );
      })}
    </View>
  );
}

// ── 4. workspace_floating_stage.dart ─────────────────────────────────────────
export interface WorkspaceStageScopeValue {
  readonly windowMode: WorkspaceWindowMode;
  readonly hostsWindowActions: boolean;
  readonly onToggleFloating?: () => void;
}
const WorkspaceStageContext = context<WorkspaceStageScopeValue | null>(null);
export const WorkspaceStageScope = Object.assign(
  function WorkspaceStageScopeComponent(props: WorkspaceStageScopeValue & { children: JSX.Element }): JSX.Element {
    return (
      <WorkspaceStageContext.Provider value={{ windowMode: props.windowMode, hostsWindowActions: props.hostsWindowActions, onToggleFloating: props.onToggleFloating }}>
        {props.children}
      </WorkspaceStageContext.Provider>
    );
  },
  { maybeOf: (): WorkspaceStageScopeValue | null => WorkspaceStageContext() },
);

export interface FloatingBubbleStripProps {
  readonly controller: WorkspaceBubbleControllerLike;
  readonly onSelectWorkspace: (workspaceId: string) => void;
  readonly onExpandFullscreen: () => void;
  readonly onCollapseToFeed: () => void;
  readonly onDismissWorkspace?: (workspaceId: string) => void;
  readonly onCloseActiveWorkspace?: () => void;
  readonly vertical?: boolean;
  readonly fused?: boolean;
  readonly imageBuilder?: BubbleAvatarImageBuilder;
}

export function FloatingBubbleStrip(props: FloatingBubbleStripProps): JSX.Element {
  const vertical = props.vertical === true;
  const fused = props.fused === true;
  const items = props.controller.workspaces;
  return (
    <View testID="workspace_floating_bubble_strip" style={{ flexDirection: vertical ? "column" : "row", alignItems: "center", paddingHorizontal: vertical ? 7 : 10, paddingVertical: vertical ? 10 : 6, borderRadius: fused ? 0 : 28, backgroundColor: fused ? C.surfaceLow : C.surfaceHigh, borderWidth: fused ? 0 : 1, borderColor: C.borderStrong, rowGap: vertical ? 8 : 0, columnGap: vertical ? 0 : 8 }}>
      <View style={{ flexDirection: vertical ? "column" : "row", alignItems: "center", rowGap: vertical ? 8 : 0, columnGap: vertical ? 0 : 8 }}>
        {items.map((ws) => {
          const selected = props.controller.selectedWorkspaceId === ws.workspaceId;
          return (
            <View role="button" accessibilityLabel={`切换到 ${ws.displayTitle}`} accessibilityState={{ selected }} onTouchEnd={() => props.onSelectWorkspace(ws.workspaceId)} style={{ flexDirection: vertical ? "row" : "column", alignItems: "center", columnGap: vertical ? 3 : 0, rowGap: vertical ? 0 : 3 }}>
              {vertical ? <View style={{ width: 3, height: selected ? 18 : 4, borderRadius: 999, backgroundColor: selected ? C.primary : "transparent" }} /> : null}
              <BubbleAvatarCircle workspace={ws} selected={selected} size={vertical ? 38 : 36} imageBuilder={props.imageBuilder} />
              {!vertical ? <View style={{ width: selected ? 18 : 4, height: 3, borderRadius: 999, backgroundColor: selected ? C.primary : "transparent" }} /> : null}
            </View>
          );
        })}
      </View>
      <View style={{ width: vertical ? 24 : 1, height: vertical ? 1 : 22, backgroundColor: C.borderStrong }} />
      <View style={{ flexDirection: vertical ? "column" : "row", columnGap: vertical ? 0 : 4, rowGap: vertical ? 4 : 0 }}>
        <View testID="floating_strip_add_feed" role="button" accessibilityLabel="回到主界面添加气泡" onTouchEnd={props.onCollapseToFeed} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: C.surfaceLow, alignItems: "center", justifyContent: "center" }}>
          <Text style={{ fontSize: 13, fontWeight: "700", color: C.onSurface }}>+</Text>
        </View>
        <View testID="floating_strip_fullscreen" role="button" accessibilityLabel="切换为独占全屏" onTouchEnd={props.onExpandFullscreen} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: C.primaryContainer, alignItems: "center", justifyContent: "center" }}>
          <Text style={{ fontSize: 12, fontWeight: "700", color: C.onPrimaryContainer }}>全</Text>
        </View>
        <View testID="floating_strip_collapse" role="button" accessibilityLabel="收起气泡" onTouchEnd={props.onCollapseToFeed} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: C.secondaryContainer, alignItems: "center", justifyContent: "center" }}>
          <Text style={{ fontSize: 12, fontWeight: "700", color: C.onSecondaryContainer }}>收</Text>
        </View>
        {props.onCloseActiveWorkspace ? (
          <View testID="floating_strip_close" role="button" accessibilityLabel="关闭当前工作区" onTouchEnd={props.onCloseActiveWorkspace} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: C.errorSurface, alignItems: "center", justifyContent: "center" }}>
            <Text style={{ fontSize: 12, fontWeight: "700", color: C.error }}>关</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

export interface WorkspaceFloatingStageProps {
  readonly controller: WorkspaceBubbleControllerLike;
  readonly isPhone: boolean;
  readonly children: JSX.Element;
  readonly stageStyle?: FloatingStageStyle;
  readonly islandPresentation?: WorkspaceIslandPresentation;
  readonly onSelectWorkspace?: (workspaceId: string) => void;
  readonly predictiveBackEnabled?: boolean;
  readonly imageBuilder?: BubbleAvatarImageBuilder;
}

export function WorkspaceFloatingStage(props: WorkspaceFloatingStageProps): JSX.Element {
  const pullDown = signal(0);
  const controller = props.controller;
  const stageStyle = props.stageStyle ?? "floating";
  const onSelect = props.onSelectWorkspace ?? ((id: string) => controller.selectWorkspace(id, { collapseBar: true }));
  const activeId = controller.activeWorkspace?.workspaceId ?? null;

  if (controller.windowMode !== "floating") {
    const showHandle = props.isPhone && controller.windowMode === "fullscreen" && controller.isWorkspaceFocused && controller.workspaces.length > 0;
    return (
      <WorkspaceStageScope windowMode={controller.windowMode} hostsWindowActions={showHandle} onToggleFloating={controller.toggleFloatingMode}>
        <View style={{ flex: 1, position: "relative" }}>
          {props.children}
          {showHandle ? (
            <View style={{ position: "absolute", top: 0, left: 0, right: 0, alignItems: "center" }}>
              <WorkspaceFullscreenIslandHandle controller={controller} presentation={props.islandPresentation ?? "pill"} onExitFullscreen={() => controller.setWindowMode("floating")} onCollapseToFeed={controller.collapseToFeed} onSelectWorkspace={onSelect} onDismissWorkspace={controller.dismissWorkspace} onCloseActiveWorkspace={activeId ? () => controller.dismissWorkspace(activeId) : undefined} imageBuilder={props.imageBuilder} />
            </View>
          ) : null}
        </View>
      </WorkspaceStageScope>
    );
  }

  const onExpand = () => { pullDown.set(0); controller.setWindowMode("fullscreen"); };
  const onCollapse = () => { pullDown.set(0); controller.collapseToFeed(); };
  const onCloseActive = activeId ? () => { pullDown.set(0); controller.dismissWorkspace(activeId); } : undefined;
  const windowSurface = <View testID="workspace_floating_window" style={{ flex: 1, backgroundColor: C.surface, borderRadius: 24, borderWidth: 1, borderColor: C.borderSubtle, overflow: "hidden" }}>{props.children}</View>;

  let body: JSX.Element;
  if (!props.isPhone && stageStyle === "sidebar") {
    body = windowSurface;
  } else if (!props.isPhone && stageStyle === "fused") {
    body = (
      <View testID="workspace_floating_window" style={{ flex: 1, flexDirection: "row", backgroundColor: C.surface, borderRadius: 24, borderWidth: 1, borderColor: C.borderSubtle, overflow: "hidden" }}>
        <FloatingBubbleStrip controller={controller} vertical fused onSelectWorkspace={onSelect} onExpandFullscreen={onExpand} onCollapseToFeed={onCollapse} onCloseActiveWorkspace={onCloseActive} imageBuilder={props.imageBuilder} />
        <View style={{ width: 1, backgroundColor: C.borderSubtle }} /><View style={{ flex: 1 }}>{props.children}</View>
      </View>
    );
  } else if (!props.isPhone) {
    body = (
      <View style={{ flex: 1, flexDirection: "row", columnGap: 10 }}>
        <FloatingBubbleStrip controller={controller} vertical onSelectWorkspace={onSelect} onExpandFullscreen={onExpand} onCollapseToFeed={onCollapse} onCloseActiveWorkspace={onCloseActive} imageBuilder={props.imageBuilder} />
        {windowSurface}
      </View>
    );
  } else if (stageStyle === "fused") {
    body = (
      <View testID="workspace_floating_window" style={{ flex: 1, flexDirection: "column", backgroundColor: C.surface, borderRadius: 24, borderWidth: 1, borderColor: C.borderSubtle, overflow: "hidden" }}>
        <FloatingBubbleStrip controller={controller} fused onSelectWorkspace={onSelect} onExpandFullscreen={onExpand} onCollapseToFeed={onCollapse} onCloseActiveWorkspace={onCloseActive} imageBuilder={props.imageBuilder} />
        <View style={{ height: 1, backgroundColor: C.borderSubtle }} /><View style={{ flex: 1 }}>{props.children}</View>
      </View>
    );
  } else {
    body = (
      <View style={{ flex: 1, flexDirection: "column", rowGap: 6, alignItems: "center" }}>
        <WorkspaceDynamicIsland controller={controller} presentation={props.islandPresentation ?? "pill"} onSelectWorkspace={onSelect} onExpandFullscreen={onExpand} onCollapseToFeed={onCollapse} onDismissWorkspace={controller.dismissWorkspace} onCloseActiveWorkspace={onCloseActive} onPullDownProgress={(p) => pullDown.set(p)} imageBuilder={props.imageBuilder} />
        <View style={{ flex: 1, width: "100%", marginTop: pullDown() * 18 }}>{windowSurface}</View>
      </View>
    );
  }

  return (
    <WorkspaceStageScope windowMode="floating" hostsWindowActions onToggleFloating={controller.toggleFloatingMode}>
      <View testID="workspace_floating_stage" style={{ flex: 1, backgroundColor: C.scrim, paddingHorizontal: props.isPhone ? 8 : 16, paddingVertical: props.isPhone ? 8 : 12 }}>
        {body}
      </View>
    </WorkspaceStageScope>
  );
}
