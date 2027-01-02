/**
 * Operation binding & 3×3 nine-grid runtime contract for NSH Reader (`NSH-94`).
 *
 * Delegates all conflict detection, spatial reading-direction flipping, nine-grid
 * coordinate normalization, bundle migration, and radial geometry to the Rust
 * `OperationBinding` module (`wulfperl::operation_binding` + `operation_binding_core`).
 *
 * Pure TypeScript: zero DOM, zero `node:*`, zero reactive signals.
 */

import type { WheelPaging, WheelPagingControls } from "./rossi_wheel";

export const NINE_GRID_AREAS = [
  "top-left",
  "top-center",
  "top-right",
  "middle-left",
  "middle-center",
  "middle-right",
  "bottom-left",
  "bottom-center",
  "bottom-right",
] as const;

export type NineGridArea = (typeof NINE_GRID_AREAS)[number];

export type BindingPresetId = "neo_default" | "right_hand" | "left_hand";

export type ReadingDirection = "ltr" | "rtl";

export interface InputDescriptor {
  readonly device:
    | "keyboard"
    | "mouse"
    | "mouse-gesture"
    | "wheel"
    | "touch"
    | "gamepad"
    | "radial"
    | "command";
  readonly code?: string;
  readonly trigger?: string;
  readonly ctrl?: boolean;
  readonly alt?: boolean;
  readonly shift?: boolean;
  readonly meta?: boolean;
  readonly area?: string;
  readonly button?: number;
  readonly action?: string;
  readonly direction?: string;
  readonly gesture?: string;
  readonly fingers?: number;
  readonly menuId?: string;
  readonly itemId?: string;
  readonly command?: string;
}

export interface OperationBindingEntry {
  readonly id: string;
  readonly action: string;
  readonly context: string;
  readonly enabled: boolean;
  readonly ignoreRepeat?: boolean;
  readonly followUpActions?: readonly string[];
  readonly input: InputDescriptor;
}

export interface ActionCatalogEntry {
  readonly id: string;
  readonly label?: string;
  readonly displayName?: string;
  readonly category?: string;
  readonly categoryLabel?: string;
  readonly context?: string;
  readonly implemented?: boolean;
}

export interface BindingConflict {
  readonly context: string;
  readonly inputKey: string;
  readonly bindingIds: readonly string[];
}

export interface RadialSlotLayout {
  readonly menuId: string;
  readonly level: number;
  readonly index: number;
  readonly itemId?: string | null;
  readonly label?: string | null;
  readonly legacyAction?: string | null;
  readonly moveToMenuId?: string | null;
  readonly disabled: boolean;
  readonly selectable: boolean;
  readonly innerRadius: number;
  readonly outerRadius: number;
  readonly startDeg: number;
  readonly endDeg: number;
  readonly midDeg: number;
}

export interface OperationBindingBridge {
  acceptWheelPage?(session: number, delta: number, lines: boolean, threshold: number, intervalMs: number, reverseMs: number): boolean;
  actionCatalog(): string;
  defaultConfig(): string;
  presetBindings(presetId: string): string;
  resolveNineGridCell(normX: number, normY: number): string;
  resolveInput(
    bindingsJson: string,
    inputJson: string,
    contextsJson: string,
    readingDirection: string,
  ): string;
  checkConflicts(bindingsJson: string): string;
  validateAndMigrateBundle(bundleJson: string): string;
  radialLayout(configJson: string): string;
  radialHitTest(configJson: string, dx: number, dy: number): string;
  editorDispatch?(eventJson: string): string;
  editorViewModel?(): string;
  editorExportBundle?(): string;
}

export interface CruxEditorViewSnapshot {
  readonly revision: number;
  readonly data: {
    readonly bindingsRuntime: boolean;
    readonly invertWheelDirection: boolean;
    readonly wheelPaging: WheelPaging;
    readonly dirty: boolean;
    readonly canSave: boolean;
    readonly conflictCount: number;
    readonly conflicts: readonly BindingConflict[];
    readonly nineGridMap: Readonly<Record<string, string | null>>;
    readonly secondaryClickAction?: string | null;
    readonly totalBindingCount: number;
    readonly statusMessage?: string | null;
  };
}

export interface ResolvedBindingMatch {
  readonly matched: boolean;
  readonly bindingId?: string;
  readonly context?: string;
  readonly action?: string | null;
  readonly followUpActions?: readonly string[];
  readonly pageTurn?: "next" | "previous" | null;
}

export interface ReaderBindingActionHandlers {
  readonly onBack?: () => void;
  readonly onNextPage: () => void;
  readonly onPrevPage: () => void;
  readonly onFirstPage?: () => void;
  readonly onLastPage?: () => void;
  readonly onToggleControls: () => void;
  readonly onZoomIn: () => void;
  readonly onZoomOut: () => void;
  readonly onResetView: () => void;
  readonly onFitWindow?: () => void;
  readonly onActualSize?: () => void;
  readonly onToggleFullscreen?: () => void;
  readonly onToggleReadingDirection?: () => void;
  readonly onToggleBookMode?: () => void;
  readonly onRotateClockwise?: () => void;
  readonly onRotate180?: () => void;
  readonly onOpenSettings?: () => void;
  readonly onToggleRadialMenu?: () => void;
  readonly onToggleBookmark?: () => void;
  readonly onOpenDetail?: () => void;
  readonly onNextChapter?: () => void;
  readonly onPrevChapter?: () => void;
}

export interface StoredOperationBindingBundle {
  readonly format: string;
  readonly version: number;
  readonly bindings: readonly OperationBindingEntry[];
  readonly radialConfig?: unknown;
  readonly wheelPaging?: WheelPagingControls;
}

export function resolveOperationBindingBridge(
  nativeModule?: unknown,
): OperationBindingBridge | null {
  const override = (globalThis as Record<string, unknown>).__VENIRE_OP_BINDING_BRIDGE__ as
    | OperationBindingBridge
    | undefined;
  if (override && typeof override.resolveInput === "function") {
    return override;
  }
  const mod = nativeModule as Record<string, unknown> | null | undefined;
  if (!mod || typeof mod !== "object") return null;
  if (typeof mod.resolveInput === "function") {
    return mod as unknown as OperationBindingBridge;
  }
  if (typeof mod.resolve_input === "function") {
    const m = mod as Record<string, (...args: unknown[]) => string>;
    const acceptWheelPage =
      typeof mod.accept_wheel_page === "function"
        ? (
            session: number,
            delta: number,
            lines: boolean,
            threshold: number,
            interval: number,
            reverse: number,
          ) =>
            (mod.accept_wheel_page as (...args: unknown[]) => unknown)(
              session,
              delta,
              lines,
              threshold,
              interval,
              reverse,
            ) === true
        : undefined;
    return {
      ...(acceptWheelPage ? { acceptWheelPage } : {}),
      actionCatalog: () => m.action_catalog(),
      defaultConfig: () => m.default_config(),
      presetBindings: (presetId) => m.preset_bindings(presetId),
      resolveNineGridCell: (x, y) => m.resolve_nine_grid_cell(x, y),
      resolveInput: (b, i, c, d) => m.resolve_input(b, i, c, d),
      checkConflicts: (b) => m.check_conflicts(b),
      validateAndMigrateBundle: (j) => m.validate_and_migrate_bundle(j),
      radialLayout: (c) => m.radial_layout(c),
      radialHitTest: (c, dx, dy) => m.radial_hit_test(c, dx, dy),
      ...(typeof mod.editor_dispatch === "function"
        ? { editorDispatch: (e: string) => m.editor_dispatch(e) }
        : {}),
      ...(typeof mod.editor_view_model === "function"
        ? { editorViewModel: () => m.editor_view_model() }
        : {}),
      ...(typeof mod.editor_export_bundle === "function"
        ? { editorExportBundle: () => m.editor_export_bundle() }
        : {}),
    };
  }
  return null;
}

export function publishActiveBindings(bindings: readonly OperationBindingEntry[], wheelPaging?: WheelPaging): void {
  (globalThis as Record<string, unknown>).__VENIRE_ACTIVE_BINDINGS__ = bindings;
  (globalThis as Record<string, unknown>).__VENIRE_ACTIVE_WHEEL_PAGING__ = wheelPaging;
}

export function readActiveWheelPaging(): WheelPaging | undefined {
  return (globalThis as Record<string, unknown>).__VENIRE_ACTIVE_WHEEL_PAGING__ as WheelPaging | undefined;
}

export function readActiveBindings(): readonly OperationBindingEntry[] {
  const raw = (globalThis as Record<string, unknown>).__VENIRE_ACTIVE_BINDINGS__;
  return Array.isArray(raw) ? (raw as readonly OperationBindingEntry[]) : [];
}

export function keyEventToInputDescriptor(event: {
  readonly key?: string;
  readonly code?: string;
  readonly modifiers?: {
    readonly ctrl?: boolean;
    readonly control?: boolean;
    readonly alt?: boolean;
    readonly shift?: boolean;
    readonly meta?: boolean;
    readonly platform?: boolean;
  };
}): InputDescriptor | null {
  const raw = (event.code || event.key || "").trim();
  if (!raw) return null;
  let code = raw;
  if (raw.length === 1 && /[a-zA-Z]/.test(raw)) {
    code = `Key${raw.toUpperCase()}`;
  } else if (raw.length === 1 && /[0-9]/.test(raw)) {
    code = `Digit${raw}`;
  } else if (raw === " ") {
    code = "Space";
  }
  return {
    device: "keyboard",
    code,
    ctrl: Boolean(event.modifiers?.ctrl ?? event.modifiers?.control),
    alt: Boolean(event.modifiers?.alt),
    shift: Boolean(event.modifiers?.shift),
    meta: Boolean(event.modifiers?.meta ?? event.modifiers?.platform),
  };
}

export function wheelEventToInputDescriptor(event: {
  readonly delta?: { readonly x?: number; readonly y?: number };
  readonly modifiers?: {
    readonly ctrl?: boolean;
    readonly control?: boolean;
    readonly alt?: boolean;
    readonly shift?: boolean;
    readonly meta?: boolean;
    readonly platform?: boolean;
  };
}, invert = false): InputDescriptor | null {
  const dx = (event.delta?.x ?? 0) * (invert ? -1 : 1);
  const dy = (event.delta?.y ?? 0) * (invert ? -1 : 1);
  if (dx === 0 && dy === 0) return null;
  const direction =
    Math.abs(dy) >= Math.abs(dx) ? (dy > 0 ? "down" : "up") : dx > 0 ? "right" : "left";
  return {
    device: "wheel",
    direction,
    ctrl: Boolean(event.modifiers?.ctrl ?? event.modifiers?.control),
    alt: Boolean(event.modifiers?.alt),
    shift: Boolean(event.modifiers?.shift),
    meta: Boolean(event.modifiers?.meta ?? event.modifiers?.platform),
  };
}

function unwrapOk<T>(raw: string): T | null {
  try {
    const parsed = JSON.parse(raw) as { ok?: boolean; data?: T };
    if (parsed && parsed.ok === true && parsed.data !== undefined) {
      return parsed.data;
    }
    return null;
  } catch {
    return null;
  }
}

export const DEFAULT_NINE_GRID_LABELS: Readonly<Record<NineGridArea, string>> = {
  "top-left": "左上",
  "top-center": "上中",
  "top-right": "右上",
  "middle-left": "左中",
  "middle-center": "正中",
  "middle-right": "右中",
  "bottom-left": "左下",
  "bottom-center": "下中",
  "bottom-right": "右下",
};

export const ACTION_LABEL_FALLBACK: Readonly<Record<string, string>> = {
  "reader.back": "返回浏览",
  "reader.page-left": "向左翻页（随方向）",
  "reader.page-right": "向右翻页（随方向）",
  "reader.next-page": "下一页",
  "reader.previous-page": "上一页",
  "reader.first-page": "跳至首页",
  "reader.last-page": "跳至末页",
  "reader.toggle-controls": "唤出/收起上下栏",
  "reader.zoom-in": "放大",
  "reader.zoom-out": "缩小",
  "reader.fit-window": "适应窗口",
  "reader.actual-size": "实际大小",
  "reader.reset-view": "重置视图",
  "reader.fullscreen": "全屏",
  "reader.toggle-reading-direction": "阅读方向切换",
  "reader.toggle-book-mode": "书籍模式",
  "reader.rotate-clockwise": "旋转",
  "reader.rotate-180": "旋转180度",
  "reader.open-settings": "打开设置",
  "radial.open-default": "打开轮盘菜单",
  "reader.open-radial-menu": "打开轮盘菜单",
  "reader.toggle-bookmark": "书签开关",
  "reader.open-detail": "打开详情",
  "reader.next-chapter": "下一章",
  "reader.previous-chapter": "上一章",
};

export function actionDisplayLabel(
  actionId: string | null | undefined,
  catalog: readonly ActionCatalogEntry[] = [],
): string {
  if (!actionId) return "未绑定";
  const found = catalog.find((e) => e.id === actionId);
  return found?.displayName || found?.label || ACTION_LABEL_FALLBACK[actionId] || actionId;
}

export function loadDefaultBundle(
  bridge: OperationBindingBridge,
): StoredOperationBindingBundle | null {
  return unwrapOk<StoredOperationBindingBundle>(bridge.defaultConfig());
}

export function loadPresetBindings(
  bridge: OperationBindingBridge,
  presetId: BindingPresetId,
): readonly OperationBindingEntry[] {
  return unwrapOk<OperationBindingEntry[]>(bridge.presetBindings(presetId)) ?? [];
}

export function loadActionCatalog(
  bridge: OperationBindingBridge,
): readonly ActionCatalogEntry[] {
  return unwrapOk<ActionCatalogEntry[]>(bridge.actionCatalog()) ?? [];
}

export function resolveNineGridCell(
  bridge: OperationBindingBridge,
  normX: number,
  normY: number,
): NineGridArea | null {
  const data = unwrapOk<{ area?: string | null }>(bridge.resolveNineGridCell(normX, normY));
  const area = data?.area;
  if (!area) return null;
  return (NINE_GRID_AREAS as readonly string[]).includes(area) ? (area as NineGridArea) : null;
}

export function resolveBindingForInput(
  bridge: OperationBindingBridge,
  bindings: readonly OperationBindingEntry[],
  input: InputDescriptor,
  contexts: readonly string[],
  direction: ReadingDirection,
): ResolvedBindingMatch {
  const data = unwrapOk<ResolvedBindingMatch>(
    bridge.resolveInput(
      JSON.stringify(bindings),
      JSON.stringify(input),
      JSON.stringify(contexts),
      direction,
    ),
  );
  return data ?? { matched: false };
}

export function checkBindingConflicts(
  bridge: OperationBindingBridge,
  bindings: readonly OperationBindingEntry[],
): { readonly valid: boolean; readonly conflicts: readonly BindingConflict[] } {
  const data = unwrapOk<{ valid?: boolean; conflicts?: BindingConflict[] }>(
    bridge.checkConflicts(JSON.stringify(bindings)),
  );
  if (!data) return { valid: false, conflicts: [] };
  const conflicts = Array.isArray(data.conflicts) ? data.conflicts : [];
  return { valid: Boolean(data.valid) && conflicts.length === 0, conflicts };
}

export function migrateBindingBundle(
  bridge: OperationBindingBridge,
  rawJson: string,
): {
  readonly ok: boolean;
  readonly document?: StoredOperationBindingBundle;
  readonly conflicts: readonly BindingConflict[];
  readonly error?: string;
} {
  try {
    const raw = bridge.validateAndMigrateBundle(rawJson);
    const res = JSON.parse(raw) as {
      ok?: boolean;
      error?: string;
      data?: { document?: StoredOperationBindingBundle; conflicts?: BindingConflict[] };
    };
    if (!res.ok || !res.data?.document) {
      return { ok: false, conflicts: [], error: res.error ?? "绑定包校验失败" };
    }
    return {
      ok: true,
      document: res.data.document,
      conflicts: Array.isArray(res.data.conflicts) ? res.data.conflicts : [],
    };
  } catch (e) {
    return { ok: false, conflicts: [], error: e instanceof Error ? e.message : String(e) };
  }
}

function isGridTap(input: InputDescriptor, device: "mouse" | "touch") {
  if (input.device !== device) return false;
  return device === "mouse" ? input.button === 0 && input.action === "click"
    : input.gesture === "tap" && (input.fingers ?? 1) === 1;
}

export function getNineGridActionMap(
  bindings: readonly OperationBindingEntry[],
  device: "mouse" | "touch" = "mouse",
): Record<NineGridArea, string | null> {
  const map = Object.fromEntries(NINE_GRID_AREAS.map((a) => [a, null])) as Record<
    NineGridArea,
    string | null
  >;
  // Match the reader's context priority. Video and modal gestures never
  // override an identically positioned cell in the comic preview.
  for (const context of ["reader", "global"]) {
    for (const b of bindings) {
      if (!b.enabled || b.context !== context || !isGridTap(b.input, device)) continue;
      const area = b.input.area as NineGridArea | undefined;
      if (area && map[area] === null) map[area] = b.action;
    }
  }
  return map;
}

export function setNineGridCellAction(
  bindings: readonly OperationBindingEntry[],
  area: NineGridArea,
  actionId: string | null,
  device: "mouse" | "touch" = "mouse",
): readonly OperationBindingEntry[] {
  const id = `custom-nine-grid-${device}-${area}`;
  const filtered = bindings.filter(
    (b) => !(isGridTap(b.input, device) && b.input.area === area && b.context === "reader"),
  );
  if (!actionId) return filtered;
  const entry: OperationBindingEntry = {
    id,
    action: actionId,
    context: "reader",
    enabled: true,
    ignoreRepeat: false,
    input:
      device === "touch"
        ? { device: "touch", area, gesture: "tap", fingers: 1 }
        : { device: "mouse", area, button: 0, action: "click" },
  };
  return [...filtered, entry];
}

export function dispatchResolvedAction(
  match: ResolvedBindingMatch,
  handlers: ReaderBindingActionHandlers,
): boolean {
  if (!match.matched || !match.action) return false;
  if (match.pageTurn === "next") {
    handlers.onNextPage();
    return true;
  }
  if (match.pageTurn === "previous") {
    handlers.onPrevPage();
    return true;
  }
  switch (match.action) {
    case "reader.back":
      if (!handlers.onBack) return false;
      handlers.onBack();
      return true;
    case "reader.next-page":
      handlers.onNextPage();
      return true;
    case "reader.previous-page":
      handlers.onPrevPage();
      return true;
    case "reader.first-page":
      handlers.onFirstPage?.();
      return true;
    case "reader.last-page":
      handlers.onLastPage?.();
      return true;
    case "reader.toggle-controls":
      handlers.onToggleControls();
      return true;
    case "reader.zoom-in":
      handlers.onZoomIn();
      return true;
    case "reader.zoom-out":
      handlers.onZoomOut();
      return true;
    case "reader.fit-window":
      handlers.onFitWindow?.();
      return true;
    case "reader.actual-size":
      handlers.onActualSize?.();
      return true;
    case "reader.reset-view":
      handlers.onResetView();
      return true;
    case "reader.fullscreen":
      handlers.onToggleFullscreen?.();
      return true;
    case "reader.toggle-reading-direction":
      handlers.onToggleReadingDirection?.();
      return true;
    case "reader.toggle-book-mode":
      handlers.onToggleBookMode?.();
      return true;
    case "reader.rotate-clockwise":
      handlers.onRotateClockwise?.();
      return true;
    case "reader.rotate-180":
      handlers.onRotate180?.();
      return true;
    case "reader.open-settings":
      handlers.onOpenSettings?.();
      return true;
    case "radial.open-default":
    case "reader.open-radial-menu":
      handlers.onToggleRadialMenu?.();
      return true;
    case "reader.toggle-bookmark":
      handlers.onToggleBookmark?.();
      return true;
    case "reader.open-detail":
      handlers.onOpenDetail?.();
      return true;
    case "reader.next-chapter":
      handlers.onNextChapter?.();
      return true;
    case "reader.previous-chapter":
      handlers.onPrevChapter?.();
      return true;
    default:
      return false;
  }
}

export function formatInputDescriptor(input: InputDescriptor): string {
  const mods = [
    input.ctrl ? "Ctrl" : "",
    input.alt ? "Alt" : "",
    input.shift ? "Shift" : "",
    input.meta ? "Cmd" : "",
  ].filter(Boolean);
  switch (input.device) {
    case "keyboard":
      return [...mods, input.code ?? "?"].join(" + ");
    case "wheel":
      return [...mods, `滚轮 ${input.direction ?? ""}`].join(" + ");
    case "mouse": {
      const btn = input.button === 2 ? "右键" : input.button === 1 ? "中键" : "左键";
      const area = input.area
        ? ` · ${DEFAULT_NINE_GRID_LABELS[input.area as NineGridArea] ?? input.area}`
        : "";
      return `${btn}${input.action === "press" ? "按下" : "点击"}${area}`;
    }
    case "touch": {
      const area = input.area
        ? ` · ${DEFAULT_NINE_GRID_LABELS[input.area as NineGridArea] ?? input.area}`
        : "";
      return `${input.fingers ?? 1}指${input.gesture ?? "tap"}${area}`;
    }
    case "radial":
      return `轮盘 ${input.menuId ?? "default"}:${input.itemId ?? ""}`;
    case "gamepad":
      return `手柄 #${input.button ?? 0}`;
    case "mouse-gesture":
      return `鼠标手势 #${input.button ?? 0}`;
    case "command":
      return `命令 ${input.command ?? ""}`;
  }
}

export function loadRadialSlots(
  bridge: OperationBindingBridge,
  configJson = "",
): readonly RadialSlotLayout[] {
  const data = unwrapOk<{ slots?: RadialSlotLayout[] }>(bridge.radialLayout(configJson));
  return Array.isArray(data?.slots) ? data.slots : [];
}

export interface RadialHitResult {
  readonly level: number;
  readonly index: number;
}

/**
 * Hit-tests a pointer offset relative to radial menu center using Rust's
 * `wulfperl::operation_binding::radial::slot_at` (zero parallel polar math in TSX).
 */
export function hitTestRadialSlot(
  bridge: OperationBindingBridge,
  configJson: string,
  dx: number,
  dy: number,
): RadialHitResult | null {
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) return null;
  const data = unwrapOk<{ hit?: { level?: number; index?: number } | null }>(
    bridge.radialHitTest(configJson, dx, dy),
  );
  const hit = data?.hit;
  if (!hit || typeof hit.level !== "number" || typeof hit.index !== "number") {
    return null;
  }
  return { level: hit.level, index: hit.index };
}

/**
 * Dispatches a `ReaderBindingsEvent` into the Rust Crux `ReaderBindingsState`.
 * Returns `ok: false` with the Rust error string when validation or conflict gating rejects the event.
 */
export function dispatchEditorEvent(
  bridge: OperationBindingBridge,
  event: Record<string, unknown>,
): {
  readonly ok: boolean;
  readonly view?: CruxEditorViewSnapshot;
  readonly effects?: readonly unknown[];
  readonly error?: string;
} {
  if (typeof bridge.editorDispatch !== "function") {
    return { ok: false, error: "editorDispatch unavailable" };
  }
  try {
    const parsed = JSON.parse(bridge.editorDispatch(JSON.stringify(event))) as {
      ok?: boolean;
      error?: string;
      data?: { view?: CruxEditorViewSnapshot; effects?: readonly unknown[] };
    };
    if (!parsed || parsed.ok !== true || !parsed.data?.view) {
      return { ok: false, error: parsed?.error ?? "editorDispatch failed" };
    }
    return { ok: true, view: parsed.data.view, effects: parsed.data.effects ?? [] };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

/**
 * Reads the current immutable `Revisioned<ReaderBindingsView>` snapshot from Rust Crux.
 */
export function readEditorViewModel(
  bridge: OperationBindingBridge,
): CruxEditorViewSnapshot | null {
  if (typeof bridge.editorViewModel !== "function") return null;
  return unwrapOk<CruxEditorViewSnapshot>(bridge.editorViewModel());
}

/**
 * Exports the current Rust Crux working bundle (bindings, radialConfig, wheelPaging, switches).
 */
export function exportEditorBundle(
  bridge: OperationBindingBridge,
): {
  readonly json: string;
  readonly bindings: readonly OperationBindingEntry[];
  readonly wheelPaging?: WheelPaging;
  readonly bindingsRuntime?: boolean;
  readonly invertWheelDirection?: boolean;
} | null {
  if (typeof bridge.editorExportBundle !== "function") return null;
  return unwrapOk<{
    readonly json: string;
    readonly bindings: readonly OperationBindingEntry[];
    readonly wheelPaging?: WheelPaging;
    readonly bindingsRuntime?: boolean;
    readonly invertWheelDirection?: boolean;
  }>(bridge.editorExportBundle());
}
