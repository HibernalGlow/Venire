/**
 * Thin bindings connecting `RossiOperationBindingEditor` and
 * `RossiCloudSyncSettingsSection` to `OperationBinding` (`venire-reader`)
 * and `BreezeFacade` (`venire-breeze-nshm`) for `PtiloSettingsPage`.
 */

import { signal } from "nsh";
import { OperationBinding } from "venire-reader";
import {
  checkBindingConflicts,
  loadActionCatalog,
  loadDefaultBundle,
  loadPresetBindings,
  migrateBindingBundle,
  publishActiveBindings,
  resolveOperationBindingBridge,
  type BindingConflict,
  type BindingPresetId,
  type OperationBindingEntry,
} from "../../../packages/reader-kit/src/rossi/rossi_operation_binding";
import { RossiCloudSyncSettingsSection } from "../../../packages/venire-ui/src/components/settings/RossiCloudSyncSettingsSection";
import { RossiOperationBindingEditor } from "../../../packages/venire-ui/src/components/settings/RossiOperationBindingEditor";
import { loadRossiPreferences, loadRossiCloudSettings, mutateBookshelf, runRossiCloudSync, testRossiCloudSync } from "../../src/rossiBackend";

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
  const initial = bridge ? loadDefaultBundle(bridge) : null;
  const catalog = bridge ? loadActionCatalog(bridge) : [];
  const bindings = signal<readonly OperationBindingEntry[]>(
    initial?.bindings ?? FALLBACK_NINE_GRID_BINDINGS,
  );
  const conflicts = signal<readonly BindingConflict[]>(
    bridge ? checkBindingConflicts(bridge, bindings()).conflicts : [],
  );
  const prefs = loadRossiPreferences();
  const wheelPaging = signal(prefs.wheelPaging ?? initial?.wheelPaging?.defaults);
  const bindingsRuntime = signal(prefs.bindingsRuntime ?? true);
  const invertWheelDirection = signal(prefs.invertWheelDirection ?? false);
  const saved = prefs.bindingsJson;
  if (bridge && saved) {
    const result = migrateBindingBundle(bridge, saved);
    if (result.ok && result.document) {
      bindings.set(result.document.bindings);
      conflicts.set(result.conflicts);
    }
  }

  publishActiveBindings(bindings(), wheelPaging());

  const update = (next: readonly OperationBindingEntry[]) => {
    bindings.set(next);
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

  const exportJson = () =>
    JSON.stringify(
      {
        format: initial?.format ?? "rossi.operation-bindings",
        version: initial?.version ?? 2,
        bindings: bindings(),
      },
      null,
      2,
    );

  const importJson = (raw: string): { ok: boolean; error?: string } => {
    if (bridge) {
      const migrated = migrateBindingBundle(bridge, raw);
      if (!migrated.ok || !migrated.document) {
        return { ok: false, error: migrated.error };
      }
      bindings.set(migrated.document.bindings);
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
    if (
      conflicts().length ||
      !mutateBookshelf("rossi.bindings", {
        bindings: current,
        wheelPaging: wheelPaging(),
        bindingsRuntime: bindingsRuntime(),
        invertWheelDirection: invertWheelDirection(),
      })
    ) return false;
    publishActiveBindings(current, wheelPaging());
    return true;
  };

  return (
    <RossiOperationBindingEditor
      bindings={bindings()}
      wheelControls={initial?.wheelPaging}
      wheelPaging={wheelPaging()}
      onWheelPagingChange={value => wheelPaging.set(value)}
      bindingsRuntime={bindingsRuntime()}
      onBindingsRuntimeChange={enabled => bindingsRuntime.set(enabled)}
      invertWheelDirection={invertWheelDirection()}
      onInvertWheelDirectionChange={inverted => invertWheelDirection.set(inverted)}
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
  extractMergedCountFromMessage,
  finishRossiCloudSyncEvent,
  getRossiSyncConfigView,
  triggerRossiCloudSyncEvent,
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
        configureRedactedRossiSyncProvider(cfg);
        triggerRossiCloudSyncEvent(mode);
        refreshView();
        const res = await runRossiCloudSync(mode, cfg);
        finishRossiCloudSyncEvent({
          ok: res.ok,
          mergedRecords: extractMergedCountFromMessage(res.message),
          message: res.ok ? (res.message ?? "同步完成") : (res.error ?? "同步失败"),
        });
        refreshView();
        return res;
      }}
    />
  );
}
