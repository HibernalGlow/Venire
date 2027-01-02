/**
 * Thin bindings connecting `RossiOperationBindingEditor` and
 * `RossiCloudSyncSettingsSection` to `OperationBinding` (`venire-reader`)
 * and `BreezeFacade` (`venire-breeze-nshm`) for `PtiloSettingsPage`.
 *
 * When the native bridge exposes the Rust Crux editor facade
 * (`editorDispatch` / `editorViewModel` / `editorExportBundle`), all
 * editor mutations, preset switches, wheel/runtime flags, conflict gating,
 * and bundle exports flow through `core/venire_state_core::domain::reader_bindings`.
 */

import { signal } from "nsh";
import { OperationBinding } from "venire-reader";
import {
  checkBindingConflicts,
  dispatchEditorEvent,
  exportEditorBundle,
  loadActionCatalog,
  loadDefaultBundle,
  loadPresetBindings,
  migrateBindingBundle,
  publishActiveBindings,
  readEditorViewModel,
  resolveOperationBindingBridge,
  type BindingConflict,
  type BindingPresetId,
  type OperationBindingEntry,
} from "../../../packages/reader-kit/src/rossi/rossi_operation_binding";
import { commitOperationBindingsSave } from "../../../packages/reader-kit/src/rossi/rossi_binding_save";
import { RossiCloudSyncSettingsSection } from "../../../packages/venire-ui/src/components/settings/RossiCloudSyncSettingsSection";
import { RossiOperationBindingEditor } from "../../../packages/venire-ui/src/components/settings/RossiOperationBindingEditor";
import { loadRossiPreferences, loadRossiCloudSettings, mutateBookshelf, testRossiCloudSync } from "../../src/rossiBackend";

const FALLBACK_NINE_GRID_BINDINGS: readonly OperationBindingEntry[] = [
  {
    id: "fallback-left",
    action: "reader.page-left",
    context: "reader",
    enabled: true,
    input: { device: "mouse", area: "middle-left", button: 0, action: "click" },
  },
  {
    id: "fallback-center",
    action: "reader.toggle-controls",
    context: "reader",
    enabled: true,
    input: { device: "mouse", area: "middle-center", button: 0, action: "click" },
  },
  {
    id: "fallback-right",
    action: "reader.page-right",
    context: "reader",
    enabled: true,
    input: { device: "mouse", area: "middle-right", button: 0, action: "click" },
  },
];

export function RossiOperationBindingSettingsPanel() {
  const bridge = resolveOperationBindingBridge(OperationBinding);
  const hasCrux = Boolean(bridge && typeof bridge.editorDispatch === "function");
  const initial = bridge ? loadDefaultBundle(bridge) : null;
  const catalog = bridge ? loadActionCatalog(bridge) : [];
  const prefs = loadRossiPreferences();

  const bindings = signal<readonly OperationBindingEntry[]>(
    initial?.bindings ?? FALLBACK_NINE_GRID_BINDINGS,
  );
  const conflicts = signal<readonly BindingConflict[]>(
    bridge ? checkBindingConflicts(bridge, bindings()).conflicts : [],
  );
  const wheelPaging = signal(prefs.wheelPaging ?? initial?.wheelPaging?.defaults);
  const bindingsRuntime = signal(prefs.bindingsRuntime ?? true);
  const invertWheelDirection = signal(prefs.invertWheelDirection ?? false);

  const saved = prefs.bindingsJson;
  let hydratedRadialConfig: unknown = initial?.radialConfig ?? { version: 1, menus: [] };
  if (bridge && saved) {
    const result = migrateBindingBundle(bridge, saved);
    if (result.ok && result.document) {
      bindings.set(result.document.bindings);
      conflicts.set(result.conflicts);
      if (result.document.radialConfig !== undefined) {
        hydratedRadialConfig = result.document.radialConfig;
      }
    }
  }

  const syncFromCruxView = () => {
    if (!bridge || !hasCrux) return;
    const snap = readEditorViewModel(bridge);
    if (!snap) return;
    conflicts.set(snap.data.conflicts ?? []);
    bindingsRuntime.set(snap.data.bindingsRuntime);
    invertWheelDirection.set(snap.data.invertWheelDirection);
    if (snap.data.wheelPaging) {
      wheelPaging.set(snap.data.wheelPaging);
    }
  };

  if (bridge && hasCrux) {
    const hydrated = dispatchEditorEvent(bridge, {
      op: "hydrate",
      bindings: bindings(),
      radial_config: hydratedRadialConfig,
      catalog: catalog.map((c) => ({
        id: c.id,
        label: c.label ?? c.displayName ?? c.id,
        category: c.category ?? "reader",
        categoryLabel: c.categoryLabel ?? "阅读器",
        implemented: c.implemented ?? true,
      })),
      bindings_runtime: bindingsRuntime(),
      invert_wheel_direction: invertWheelDirection(),
      wheel_paging: wheelPaging() ?? initial?.wheelPaging?.defaults,
      conflicts: conflicts(),
    });
    if (hydrated.ok && hydrated.view) {
      conflicts.set(hydrated.view.data.conflicts ?? []);
    } else {
      syncFromCruxView();
    }
  }

  publishActiveBindings(bindings(), wheelPaging());

  const update = (next: readonly OperationBindingEntry[]) => {
    bindings.set(next);
    if (bridge && hasCrux) {
      const res = dispatchEditorEvent(bridge, {
        op: "apply_preset",
        bindings: next,
      });
      if (res.ok && res.view) {
        conflicts.set(res.view.data.conflicts ?? []);
        return;
      }
    }
    conflicts.set(bridge ? checkBindingConflicts(bridge, next).conflicts : []);
  };

  const applyPreset = (presetId: BindingPresetId) => {
    if (bridge) {
      update(loadPresetBindings(bridge, presetId));
      return;
    }
    const leftAction = presetId === "left_hand" ? "reader.page-right" : "reader.page-left";
    const rightAction = presetId === "left_hand" ? "reader.page-left" : "reader.page-right";
    update([
      {
        id: `${presetId}-left`,
        action: leftAction,
        context: "reader",
        enabled: true,
        input: { device: "mouse", area: "middle-left", button: 0, action: "click" },
      },
      {
        id: `${presetId}-center`,
        action: "reader.toggle-controls",
        context: "reader",
        enabled: true,
        input: { device: "mouse", area: "middle-center", button: 0, action: "click" },
      },
      {
        id: `${presetId}-right`,
        action: rightAction,
        context: "reader",
        enabled: true,
        input: { device: "mouse", area: "middle-right", button: 0, action: "click" },
      },
    ]);
  };

  const setWheelPaging = (value: typeof wheelPaging extends () => infer T ? T : never) => {
    wheelPaging.set(value);
    if (bridge && hasCrux && value) {
      dispatchEditorEvent(bridge, { op: "set_wheel_paging", paging: value });
    }
  };

  const setBindingsRuntime = (enabled: boolean) => {
    bindingsRuntime.set(enabled);
    if (bridge && hasCrux) {
      dispatchEditorEvent(bridge, { op: "set_runtime_enabled", enabled });
    }
  };

  const setInvertWheelDirection = (inverted: boolean) => {
    invertWheelDirection.set(inverted);
    if (bridge && hasCrux) {
      dispatchEditorEvent(bridge, { op: "set_invert_wheel_direction", inverted });
    }
  };

  const exportJson = () => {
    if (bridge && hasCrux) {
      const exported = exportEditorBundle(bridge);
      if (exported?.json) return exported.json;
    }
    return JSON.stringify(
      {
        format: initial?.format ?? "rossi.operation-bindings",
        version: initial?.version ?? 2,
        bindings: bindings(),
      },
      null,
      2,
    );
  };

  const importJson = (raw: string): { ok: boolean; error?: string } => {
    if (bridge) {
      const migrated = migrateBindingBundle(bridge, raw);
      if (!migrated.ok || !migrated.document) {
        return { ok: false, error: migrated.error };
      }
      bindings.set(migrated.document.bindings);
      if (hasCrux) {
        const res = dispatchEditorEvent(bridge, {
          op: "apply_imported_bundle",
          bindings: migrated.document.bindings,
          radial_config: migrated.document.radialConfig ?? null,
        });
        if (res.ok && res.view) {
          conflicts.set(res.view.data.conflicts ?? []);
          return { ok: true };
        }
      }
      conflicts.set(migrated.conflicts);
      return { ok: true };
    }
    try {
      const parsed = JSON.parse(raw) as { bindings?: OperationBindingEntry[] };
      if (!Array.isArray(parsed.bindings)) {
        return { ok: false, error: "缺少 bindings 数组" };
      }
      bindings.set(parsed.bindings);
      conflicts.set([]);
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : String(e) };
    }
  };

  const save = () => {
    const current = bindings();
    return commitOperationBindingsSave({
      bridge,
      hasCrux,
      bindings: current,
      conflicts: conflicts(),
      persist: () =>
        mutateBookshelf("rossi.bindings", {
          bindings: current,
          wheelPaging: wheelPaging(),
          bindingsRuntime: bindingsRuntime(),
          invertWheelDirection: invertWheelDirection(),
        }),
      onPublished: () => publishActiveBindings(current, wheelPaging()),
      onSyncCruxView: syncFromCruxView,
    }).ok;
  };

  return (
    <RossiOperationBindingEditor
      bindings={bindings()}
      wheelControls={initial?.wheelPaging}
      wheelPaging={wheelPaging()}
      onWheelPagingChange={setWheelPaging}
      bindingsRuntime={bindingsRuntime()}
      onBindingsRuntimeChange={setBindingsRuntime}
      invertWheelDirection={invertWheelDirection()}
      onInvertWheelDirectionChange={setInvertWheelDirection}
      catalog={catalog}
      conflicts={conflicts()}
      onUpdateBindings={update}
      onApplyPreset={applyPreset}
      onSave={save}
      onExportJson={exportJson}
      onImportJson={importJson}
    />
  );
}

import {
  configureRedactedRossiSyncProvider,
  runRossiSync,
  getRossiSyncConfigView,
  type RossiSyncConfigView,
} from "../../src/rossiSyncState";

export function RossiCloudSyncSettingsPanel() {
  const syncView = signal<RossiSyncConfigView | null>(getRossiSyncConfigView());
  const refreshView = () => syncView.set(getRossiSyncConfigView());

  return (
    <RossiCloudSyncSettingsSection
      initialConfig={loadRossiCloudSettings()}
      syncView={syncView}
      onSaveConfig={(cfg) => {
        const ok = mutateBookshelf("sync.save", { syncSetting: cfg.syncSetting });
        if (ok) {
          configureRedactedRossiSyncProvider(cfg);
          refreshView();
        }
        return ok;
      }}
      onTestConnection={testRossiCloudSync}
      onRunSync={async (mode, cfg) => {
        const result = runRossiSync(mode, cfg);
        refreshView();
        const res = await result;
        refreshView();
        return res;
      }}
    />
  );
}
