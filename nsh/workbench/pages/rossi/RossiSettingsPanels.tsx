/**
 * Thin bindings connecting `RossiOperationBindingEditor` and
 * `RossiCloudSyncSettingsSection` to `OperationBinding` (`venire-reader`)
 * and `BreezeFacade` (`venire-breeze-nshm`) for `PtiloSettingsPage`.
 */

import { signal, Storage } from "nsh";
import { OperationBinding } from "venire-reader";
import {
  ROSSI_OPERATION_BINDINGS_STORAGE_KEY,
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
import { loadRossiCloudSettings, mutateBookshelf, runRossiCloudSync, testRossiCloudSync } from "../../src/rossiBackend";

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
  publishActiveBindings(bindings());

  void Storage.getItem(ROSSI_OPERATION_BINDINGS_STORAGE_KEY).then((saved) => {
    if (!saved) return;
    try {
      const parsed = JSON.parse(saved) as { bindings?: OperationBindingEntry[] };
      if (Array.isArray(parsed.bindings)) {
        bindings.set(parsed.bindings);
        publishActiveBindings(parsed.bindings);
        if (bridge) {
          conflicts.set(checkBindingConflicts(bridge, parsed.bindings).conflicts);
        }
      }
    } catch {
      // Ignore corrupt persisted bundle and keep factory defaults.
    }
  });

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
    publishActiveBindings(current);
    void Storage.setItem(ROSSI_OPERATION_BINDINGS_STORAGE_KEY, exportJson());
  };

  return (
    <RossiOperationBindingEditor
      bindings={bindings()}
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

export function RossiCloudSyncSettingsPanel() {
  return (
    <RossiCloudSyncSettingsSection
      initialConfig={loadRossiCloudSettings()}
      onSaveConfig={cfg => mutateBookshelf("sync.save", {syncSetting:cfg.syncSetting})}
      onTestConnection={testRossiCloudSync}
      onRunSync={runRossiCloudSync}
    />
  );
}
