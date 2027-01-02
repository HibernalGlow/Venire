import { describe, expect, test } from "bun:test";
import {
  ROSSI_DEFAULT_TAB,
  ROSSI_WORKSPACE_ID,
  buildRossiMobileDockTabs,
  buildRossiSidebarDestinations,
  isHiddenLegacyBreezeWorkspace,
  isRossiNavId,
  isRossiWorkspaceId,
  normalizeRossiNavId,
} from "./rossiContract";
import {
  buildComicDetailData,
  encodeBreezeCoverUrl,
  normalizeComicSummary,
} from "./rossiBackend";
import { breezeComicReaderLaunch } from "./ptilo/readerLaunch";
import {
  dispatchResolvedAction,
  formatInputDescriptor,
  getNineGridActionMap,
  setNineGridCellAction,
  type OperationBindingEntry,
} from "../../packages/reader-kit/src/rossi/rossi_operation_binding";
import { VenireBreezePictureUrl } from "./flutter_parity/venire_source_contracts/breeze_plugin_bridge";

describe("Rossi aggregator site contract (NSH-95)", () => {
  test("exposes single rossi workspace and hides legacy breeze.* workspaces", () => {
    expect(isRossiWorkspaceId(ROSSI_WORKSPACE_ID)).toBe(true);
    expect(isRossiWorkspaceId("breeze.jmcomic")).toBe(false);
    expect(isHiddenLegacyBreezeWorkspace("breeze.jmcomic")).toBe(true);
    expect(isHiddenLegacyBreezeWorkspace("breeze.copymanga")).toBe(true);
    expect(isHiddenLegacyBreezeWorkspace("rossi")).toBe(false);
    expect(isHiddenLegacyBreezeWorkspace("ptilo")).toBe(false);
  });

  test("desktop sidebar has 3 groups with Discover, Search, Updates, Bookshelf, Skwir, Plugins, Downloads, Settings", () => {
    const withWulfperl = buildRossiSidebarDestinations(true);
    expect(withWulfperl.map((d) => d.id)).toEqual([
      "rossi:discover",
      "rossi:search",
      "rossi:updates",
      "rossi:bookshelf",
      "wulfperl",
      "rossi:plugins",
      "downloads",
      "settings",
    ]);
    expect(withWulfperl.find((d) => d.id === "wulfperl")?.label).toBe("Skwir");
    const withoutWulfperl = buildRossiSidebarDestinations(false);
    expect(withoutWulfperl.some((d) => d.id === "wulfperl")).toBe(false);
    expect(isRossiNavId(ROSSI_DEFAULT_TAB)).toBe(true);
    expect(normalizeRossiNavId("unknown")).toBe(ROSSI_DEFAULT_TAB);
    expect(normalizeRossiNavId("wulfperl", true)).toBe("wulfperl");
    expect(normalizeRossiNavId("wulfperl", false)).toBe(ROSSI_DEFAULT_TAB);
  });

  test("mobile dock keeps 5 core slots and exposes Skwir when enabled", () => {
    const tabs = buildRossiMobileDockTabs();
    expect(tabs.map((t) => t.id)).toEqual([
      "rossi:discover",
      "rossi:bookshelf",
      "rossi:search",
      "rossi:updates",
      "rossi:plugins",
    ]);
    const withSkwir = buildRossiMobileDockTabs(true);
    expect(withSkwir.map((t) => t.id)).toEqual([
      "rossi:discover",
      "rossi:bookshelf",
      "wulfperl",
      "rossi:search",
      "rossi:updates",
    ]);
    expect(withSkwir.find((t) => t.id === "wulfperl")?.label).toBe("Skwir");
  });
});

describe("Rossi backend adapters & reader launch (NSH-93 / NSH-96)", () => {
  test("encodes Breeze picture cover objects into venire-breeze:// URLs", () => {
    const url = encodeBreezeCoverUrl("bika", { url: "https://cdn.example.com/1.jpg", path: "1.jpg" }, "c1");
    expect(url.startsWith("venire-breeze://")).toBe(true);
    const decoded = VenireBreezePictureUrl.tryDecode(url);
    expect(decoded?.pluginId).toBe("bika");
    expect(decoded?.cartoonId).toBe("c1");
  });

  test("maps comic summary + chapters into unified PtiloArtworkDetailData", () => {
    const summary = normalizeComicSummary("jm", {
      comicId: "123",
      title: "Sample Manga",
      author: "Author A",
      tags: ["热血", "奇幻"],
      cover: "https://cdn.example.com/cover.webp",
    });
    const detail = buildComicDetailData(
      summary,
      [{ chapterId: "ch1", title: "第1话" }],
      { lastReadChapterId: "ch1", lastReadPageIndex: 3, readChapterIds: ["ch1"] },
    );
    expect(detail.id).toBe("breeze:jm:123");
    expect(detail.breezePluginId).toBe("jm");
    expect(detail.chapters?.length).toBe(1);
    expect(detail.lastReadPageIndex).toBe(3);
  });

  test("builds breezeComic ReaderLaunch preserving venire-breeze:// slots", () => {
    const breezeUrl = encodeBreezeCoverUrl("jm", { url: "https://cdn.example.com/p1.webp" }, "123");
    const launch = breezeComicReaderLaunch({
      title: "Sample Manga",
      pluginId: "jm",
      comicId: "123",
      chapterId: "ch1",
      chapterTitle: "第1话",
      chapterOrder: 0,
      chapters: [{ chapterId: "ch1", title: "第1话" }],
      pages: [breezeUrl],
      requested: 0,
    });
    expect(launch?.source.kind).toBe("breezeComic");
    expect(launch?.count).toBe(1);
  });
});

describe("Operation binding & nine-grid helpers (NSH-94)", () => {
  test("updates nine-grid cells and dispatches direction-resolved actions", () => {
    let list: readonly OperationBindingEntry[] = [];
    list = setNineGridCellAction(list, "top-left", "reader.toggle-bookmark", "mouse");
    list = setNineGridCellAction(list, "middle-right", "reader.page-right", "mouse");
    const map = getNineGridActionMap(list, "mouse");
    expect(map["top-left"]).toBe("reader.toggle-bookmark");
    expect(map["middle-right"]).toBe("reader.page-right");
    expect(formatInputDescriptor(list[0].input)).toContain("左上");

    let called = "";
    const ok = dispatchResolvedAction(
      { matched: true, action: "reader.page-right", pageTurn: "previous" },
      {
        onNextPage: () => { called = "next"; },
        onPrevPage: () => { called = "prev"; },
        onToggleControls: () => { called = "menu"; },
        onZoomIn: () => { called = "zin"; },
        onZoomOut: () => { called = "zout"; },
        onResetView: () => { called = "reset"; },
      },
    );
    expect(ok).toBe(true);
    expect(called).toBe("prev");
  });
});

test("reader grid keeps global defaults and ignores video, modal and secondary clicks", () => {
  const base = setNineGridCellAction([], "middle-right", "reader.page-right")[0];
  const global = {...base, context: "global"};
  const video = {...base, context: "video", action:"video.seek-forward"};
  const modal = {...base, context: "modal", action:"modal.close"};
  const secondary = {...base, input:{...base.input,button:2}, action:"reader.open-settings"};
  const defaults = [global, video, modal, secondary];
  expect(getNineGridActionMap(defaults)["middle-right"]).toBe("reader.page-right");
  const edited = setNineGridCellAction(defaults,"middle-right","reader.toggle-controls");
  expect(getNineGridActionMap(edited)["middle-right"]).toBe("reader.toggle-controls");
  expect(edited).toContain(secondary);
  expect(getNineGridActionMap(edited,"touch")["middle-right"]).toBeNull();
  const touch = setNineGridCellAction(edited,"middle-right","reader.page-left","touch");
  expect(getNineGridActionMap(touch,"touch")["middle-right"]).toBe("reader.page-left");
});

import {
  dispatchEditorEvent,
  exportEditorBundle,
  readEditorViewModel,
  resolveOperationBindingBridge,
} from "../../packages/reader-kit/src/rossi/rossi_operation_binding";

describe("Crux editor bridge wiring (NSH-94)", () => {
  test("maps snake_case native facade methods and surfaces conflict-blocked save", () => {
    const savedOverride = (globalThis as Record<string, unknown>).__VENIRE_OP_BINDING_BRIDGE__;
    delete (globalThis as Record<string, unknown>).__VENIRE_OP_BINDING_BRIDGE__;
    try {
      const dispatched: string[] = [];
      const mockView = {
        revision: 3,
        data: {
          bindingsRuntime: true,
          invertWheelDirection: false,
          wheelPaging: { threshold: 80, interval_ms: 120, reverse_ms: 160 },
          dirty: true,
          canSave: false,
          conflictCount: 1,
          conflicts: [{ context: "reader", inputKey: "keyboard:KeyJ", bindingIds: ["a", "b"] }],
          nineGridMap: { "middle-center": "reader.toggle-controls" },
          secondaryClickAction: "reader.back",
          totalBindingCount: 2,
          statusMessage: "conflict",
        },
      };
      const snakeNative = {
        action_catalog: () => JSON.stringify({ ok: true, data: [] }),
        default_config: () => JSON.stringify({ ok: true, data: { format: "rossi", version: 2, bindings: [] } }),
        preset_bindings: () => JSON.stringify({ ok: true, data: [] }),
        resolve_nine_grid_cell: () => JSON.stringify({ ok: true, data: { area: "middle-center" } }),
        resolve_input: () => JSON.stringify({ ok: true, data: { matched: false } }),
        check_conflicts: () => JSON.stringify({ ok: true, data: { valid: false, conflicts: mockView.data.conflicts } }),
        validate_and_migrate_bundle: () => JSON.stringify({ ok: true, data: { document: { format: "rossi", version: 2, bindings: [] }, conflicts: [] } }),
        radial_layout: () => JSON.stringify({ ok: true, data: { slots: [] } }),
        radial_hit_test: () => JSON.stringify({ ok: true, data: { hit: null } }),
        editor_dispatch: (ev: string) => {
          dispatched.push(ev);
          if (ev.includes("\"mark_saved\"")) {
            return JSON.stringify({ ok: false, error: "存在冲突，禁止保存" });
          }
          return JSON.stringify({ ok: true, data: { view: mockView, effects: [] } });
        },
        editor_view_model: () => JSON.stringify({ ok: true, data: mockView }),
        editor_export_bundle: () =>
          JSON.stringify({ ok: true, data: { json: "{\"bindings\":[]}", bindings: [] } }),
      };

      const bridge = resolveOperationBindingBridge(snakeNative);
      expect(bridge).not.toBeNull();
      expect(typeof bridge?.editorDispatch).toBe("function");
      expect(typeof bridge?.editorViewModel).toBe("function");
      expect(typeof bridge?.editorExportBundle).toBe("function");

      const vm = readEditorViewModel(bridge!);
      expect(vm?.revision).toBe(3);
      expect(vm?.data.canSave).toBe(false);
      expect(vm?.data.conflictCount).toBe(1);

      const okRes = dispatchEditorEvent(bridge!, { op: "set_runtime_enabled", enabled: false });
      expect(okRes.ok).toBe(true);
      expect(okRes.view?.revision).toBe(3);

      const blocked = dispatchEditorEvent(bridge!, { op: "mark_saved" });
      expect(blocked.ok).toBe(false);
      expect(blocked.error).toContain("冲突");

      const exported = exportEditorBundle(bridge!);
      expect(exported?.json).toContain("bindings");
      expect(dispatched.length).toBe(2);
    } finally {
      if (savedOverride !== undefined) {
        (globalThis as Record<string, unknown>).__VENIRE_OP_BINDING_BRIDGE__ = savedOverride;
      }
    }
  });
});

import { commitOperationBindingsSave } from "../../packages/reader-kit/src/rossi/rossi_binding_save";

describe("Operation bindings save ordering (NSH-94)", () => {
  const makeBridge = (conflictCount: number, events: string[]) => ({
    actionCatalog: () => "{}",
    defaultConfig: () => "{}",
    presetBindings: () => "{}",
    resolveNineGridCell: () => "{}",
    resolveInput: () => "{}",
    checkConflicts: () => "{}",
    validateAndMigrateBundle: () => "{}",
    radialLayout: () => "{}",
    radialHitTest: () => "{}",
    editorViewModel: () =>
      JSON.stringify({
        ok: true,
        data: {
          revision: 1,
          data: {
            bindingsRuntime: true,
            invertWheelDirection: false,
            wheelPaging: { threshold: 24, interval_ms: 280, reverse_ms: 120 },
            dirty: true,
            canSave: conflictCount === 0,
            conflictCount,
            conflicts: [],
            nineGridMap: {},
            totalBindingCount: 0,
          },
        },
      }),
    editorDispatch: (ev: string) => {
      events.push(ev);
      return JSON.stringify({
        ok: true,
        data: {
          view: {
            revision: 2,
            data: {
              bindingsRuntime: true,
              invertWheelDirection: false,
              wheelPaging: { threshold: 24, interval_ms: 280, reverse_ms: 120 },
              dirty: false,
              canSave: true,
              conflictCount: 0,
              conflicts: [],
              nineGridMap: {},
              totalBindingCount: 0,
            },
          },
          effects: [],
        },
      });
    },
  });

  test("does not dispatch mark_saved when persistence fails", () => {
    const events: string[] = [];
    let published = false;
    const res = commitOperationBindingsSave({
      bridge: makeBridge(0, events),
      hasCrux: true,
      bindings: [],
      conflicts: [],
      persist: () => false,
      onPublished: () => { published = true; },
      onSyncCruxView: () => {},
    });
    expect(res).toEqual({ ok: false, reason: "persist_failed" });
    expect(events).toEqual([]);
    expect(published).toBe(false);
  });

  test("blocks save on Crux conflict without persisting or publishing", () => {
    const events: string[] = [];
    let persisted = false;
    let synced = false;
    const res = commitOperationBindingsSave({
      bridge: makeBridge(1, events),
      hasCrux: true,
      bindings: [],
      conflicts: [],
      persist: () => { persisted = true; return true; },
      onPublished: () => {},
      onSyncCruxView: () => { synced = true; },
    });
    expect(res).toEqual({ ok: false, reason: "conflict" });
    expect(persisted).toBe(false);
    expect(synced).toBe(true);
    expect(events).toEqual([]);
  });

  test("calls persist before mark_saved and publishes only after ack", () => {
    const order: string[] = [];
    const bridge = makeBridge(0, []);
    const origDispatch = bridge.editorDispatch;
    bridge.editorDispatch = (ev: string) => {
      order.push("mark_saved");
      return origDispatch(ev);
    };
    const res = commitOperationBindingsSave({
      bridge,
      hasCrux: true,
      bindings: [],
      conflicts: [],
      persist: () => { order.push("persist"); return true; },
      onPublished: () => { order.push("publish"); },
      onSyncCruxView: () => {},
    });
    expect(res).toEqual({ ok: true });
    expect(order).toEqual(["persist", "mark_saved", "publish"]);
  });
});
