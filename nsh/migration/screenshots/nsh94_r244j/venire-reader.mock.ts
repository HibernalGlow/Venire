import type {
  ActionCatalogEntry,
  BindingConflict,
  OperationBindingBridge,
  OperationBindingEntry,
  RadialSlotLayout,
} from "../../../packages/reader-kit/src/rossi/rossi_operation_binding";

const CATALOG: readonly ActionCatalogEntry[] = [
  { id: "reader.next-page", label: "下一页", category: "navigation", implemented: true },
  { id: "reader.previous-page", label: "上一页", category: "navigation", implemented: true },
  { id: "reader.page-left", label: "向左翻页", category: "navigation", implemented: true },
  { id: "reader.page-right", label: "向右翻页", category: "navigation", implemented: true },
  { id: "reader.first-page", label: "第一页", category: "navigation", implemented: true },
  { id: "reader.last-page", label: "最后一页", category: "navigation", implemented: true },
  { id: "reader.toggle-controls", label: "唤出/收起上下栏", category: "view", implemented: true },
  { id: "reader.zoom-in", label: "放大", category: "zoom", implemented: true },
  { id: "reader.zoom-out", label: "缩小", category: "zoom", implemented: true },
  { id: "reader.reset-view", label: "重置视图", category: "view", implemented: true },
  { id: "reader.fullscreen", label: "全屏", category: "view", implemented: true },
  { id: "radial.open-default", label: "打开轮盘菜单", category: "radial", implemented: true },
];

const DEFAULT_BINDINGS: readonly OperationBindingEntry[] = [
  { id: "preset-tap-tl", action: "reader.page-left", context: "reader", enabled: true, input: { device: "mouse", area: "top-left", button: 0, action: "click" } },
  { id: "preset-tap-tc", action: "reader.toggle-controls", context: "reader", enabled: true, input: { device: "mouse", area: "top-center", button: 0, action: "click" } },
  { id: "preset-tap-tr", action: "reader.page-right", context: "reader", enabled: true, input: { device: "mouse", area: "top-right", button: 0, action: "click" } },
  { id: "preset-tap-ml", action: "reader.page-left", context: "reader", enabled: true, input: { device: "mouse", area: "middle-left", button: 0, action: "click" } },
  { id: "preset-tap-mc", action: "reader.toggle-controls", context: "reader", enabled: true, input: { device: "mouse", area: "middle-center", button: 0, action: "click" } },
  { id: "preset-tap-mr", action: "reader.page-right", context: "reader", enabled: true, input: { device: "mouse", area: "middle-right", button: 0, action: "click" } },
  { id: "preset-tap-bl", action: "reader.page-left", context: "reader", enabled: true, input: { device: "mouse", area: "bottom-left", button: 0, action: "click" } },
  { id: "preset-tap-bc", action: "reader.toggle-controls", context: "reader", enabled: true, input: { device: "mouse", area: "bottom-center", button: 0, action: "click" } },
  { id: "preset-tap-br", action: "reader.page-right", context: "reader", enabled: true, input: { device: "mouse", area: "bottom-right", button: 0, action: "click" } },
  { id: "preset-key-next", action: "reader.next-page", context: "reader", enabled: true, input: { device: "keyboard", code: "Space" } },
  { id: "preset-key-prev", action: "reader.previous-page", context: "reader", enabled: true, input: { device: "keyboard", code: "Backspace" } },
  { id: "preset-wheel-down", action: "reader.next-page", context: "reader", enabled: true, input: { device: "wheel", direction: "down" } },
  { id: "preset-wheel-up", action: "reader.previous-page", context: "reader", enabled: true, input: { device: "wheel", direction: "up" } },
  { id: "preset-mouse-radial", action: "radial.open-default", context: "reader", enabled: true, input: { device: "mouse", button: 2, action: "press" } },
];

const RADIAL_SLOTS: readonly RadialSlotLayout[] = [
  { menuId: "default", level: 1, index: 0, itemId: "radial-next-page", label: "下一页", legacyAction: "reader.next-page", disabled: false, selectable: true, innerRadius: 40, outerRadius: 120, startDeg: -90, endDeg: -45, midDeg: -67.5 },
  { menuId: "default", level: 1, index: 2, itemId: "radial-previous-page", label: "上一页", legacyAction: "reader.previous-page", disabled: false, selectable: true, innerRadius: 40, outerRadius: 120, startDeg: 0, endDeg: 45, midDeg: 22.5 },
  { menuId: "default", level: 1, index: 4, itemId: "radial-toggle-controls", label: "显隐栏", legacyAction: "reader.toggle-controls", disabled: false, selectable: true, innerRadius: 40, outerRadius: 120, startDeg: 90, endDeg: 135, midDeg: 112.5 },
  { menuId: "default", level: 1, index: 6, itemId: "radial-fullscreen", label: "全屏", legacyAction: "reader.fullscreen", disabled: false, selectable: true, innerRadius: 40, outerRadius: 120, startDeg: 180, endDeg: 225, midDeg: 202.5 },
];

function ok(data: unknown): string {
  return JSON.stringify({ ok: true, data });
}

function inputKey(b: OperationBindingEntry): string {
  return JSON.stringify(b.input);
}

export const OperationBinding: OperationBindingBridge = {
  actionCatalog: () => ok(CATALOG),
  defaultConfig: () =>
    ok({ format: "rossi.operation-bindings", version: 2, bindings: DEFAULT_BINDINGS }),
  presetBindings: (presetId: string) => {
    if (presetId === "left_hand") {
      return ok(
        DEFAULT_BINDINGS.map((b) =>
          b.input.area?.endsWith("left")
            ? { ...b, action: "reader.page-right" }
            : b.input.area?.endsWith("right")
              ? { ...b, action: "reader.page-left" }
              : b,
        ),
      );
    }
    return ok(DEFAULT_BINDINGS);
  },
  resolveNineGridCell: (x: number, y: number) => {
    if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || x > 1 || y < 0 || y > 1) {
      return ok({ area: null });
    }
    const col = x < 1 / 3 ? "left" : x < 2 / 3 ? "center" : "right";
    const row = y < 1 / 3 ? "top" : y < 2 / 3 ? "middle" : "bottom";
    return ok({ area: `${row}-${col}` });
  },
  resolveInput: (bindingsJson, inputJson, contextsJson, dir) => {
    const list = JSON.parse(bindingsJson) as OperationBindingEntry[];
    const input = JSON.parse(inputJson);
    const contexts = JSON.parse(contextsJson) as string[];
    const targetKey = JSON.stringify(input);
    const hit = list.find(
      (b) => b.enabled && contexts.includes(b.context) && inputKey(b) === targetKey,
    );
    if (!hit) return ok({ matched: false, action: null, pageTurn: null });
    const rtl = dir === "rtl" || dir === "right-to-left";
    const pageTurn =
      hit.action === "reader.page-right"
        ? rtl
          ? "previous"
          : "next"
        : hit.action === "reader.page-left"
          ? rtl
            ? "next"
            : "previous"
          : null;
    return ok({ matched: true, bindingId: hit.id, context: hit.context, action: hit.action, pageTurn });
  },
  checkConflicts: (bindingsJson) => {
    const list = JSON.parse(bindingsJson) as OperationBindingEntry[];
    const map = new Map<string, string[]>();
    for (const b of list) {
      if (!b.enabled) continue;
      const k = `${b.context}::${inputKey(b)}`;
      const arr = map.get(k) ?? [];
      arr.push(b.id);
      map.set(k, arr);
    }
    const conflicts: BindingConflict[] = [];
    for (const [k, ids] of map.entries()) {
      if (ids.length > 1) {
        const [context, key] = k.split("::");
        conflicts.push({ context, inputKey: key, bindingIds: ids });
      }
    }
    return ok({ conflicts, valid: conflicts.length === 0 });
  },
  validateAndMigrateBundle: (bundleJson) => {
    try {
      const parsed = JSON.parse(bundleJson);
      if (!Array.isArray(parsed.bindings)) {
        return JSON.stringify({ ok: false, error: "missing bindings array" });
      }
      const conf = JSON.parse(OperationBinding.checkConflicts(JSON.stringify(parsed.bindings)));
      return ok({ document: parsed, report: {}, conflicts: conf.data.conflicts });
    } catch (e) {
      return JSON.stringify({ ok: false, error: String(e) });
    }
  },
  radialLayout: () => ok({ menuId: "default", slots: RADIAL_SLOTS }),
  radialHitTest: () => ok({ hit: RADIAL_SLOTS[0] }),
};

export const Reader = {};
