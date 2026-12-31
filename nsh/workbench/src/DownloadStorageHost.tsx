import { cleanup, signal, Text, untracked, View } from "nsh";
import { platform } from "os";
import { FileDialog } from "nsh/desktop";
import { PtiloDownloadFacade } from "venire-ptilo-native";
import { currentVenireLocale, tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import { PtiloDownloadStoragePanel } from "../../packages/venire-ui/src/components/downloads/ptilo_download_storage_panel";
import {
  Tree_showPtiloDownloadMigrationWizardDialog as MigrationDialog,
  type MigrationPlanSnapshot,
  type MigrationReportSnapshot,
  type MigrationRootOption,
} from "../../packages/venire-ui/src/components/downloads/ptilo_download_migration_wizard_dialog";
import {
  createInitialStoragePanelState,
  mapStorageStateToPanelProps,
  reduceStoragePanelState,
  resolveStorageAction,
  unwrapStorageEnvelope,
  type StoragePanelAction,
  type StorageStateEvent,
} from "./downloadStorageAdapter";
import {
  executeStorageRpcBatchAndRefresh,
  isDownloadStorageFacadeReady,
} from "./ptiloDownloadStorage";
import type { FreyaSharedStore } from "./freyaSharedStore";

export function DownloadStorageHost(props: { compact: boolean; store: FreyaSharedStore }) {
  if (!isDownloadStorageFacadeReady()) return <Text>{tr("downloads.unavailable")}</Text>;
  const state = signal(
    createInitialStoragePanelState({
      isAndroid: platform() === "android",
      isNarrow: props.compact,
    }),
  );
  const wizard = signal(false);
  const selected = signal("");
  const remove = signal(false);
  const scanning = signal(false);
  const executing = signal(false);
  const error = signal<string | null>(null);
  const plan = signal<MigrationPlanSnapshot | null>(null);
  const report = signal<MigrationReportSnapshot | null>(null);
  const roots = (): MigrationRootOption[] =>
    (state().snapshot?.roots ?? []).flatMap((root) =>
      root.kind === "fsPath" && root.permissionOk
        ? [{ rootId: root.rootId, label: root.label, kind: "fsPath", permissionOk: true }]
        : [],
    );
  let live = true;
  cleanup(() => {
    live = false;
  });
  const update = (event: StorageStateEvent) => {
    if (live) state.update((s) => reduceStoragePanelState(s, event));
  };
  async function migrate(execute = false) {
    if (scanning() || executing() || !selected() || (execute && !plan()?.fileCount)) return;
    const busy = execute ? executing : scanning;
    busy.set(true);
    error.set(null);
    report.set(null);
    if (!execute) plan.set(null);
    try {
      if (execute) {
        const raw = await PtiloDownloadFacade.downloadMigrationExecute(selected(), remove(), true);
        const data = unwrapStorageEnvelope(raw) as { report: MigrationReportSnapshot };
        if (live) {
          report.set(data.report);
          if (data.report.completed) plan.set(null);
        }
      } else {
        const raw = await PtiloDownloadFacade.downloadMigrationPlan(selected(), remove(), true);
        const data = unwrapStorageEnvelope(raw) as { plan: MigrationPlanSnapshot };
        if (live) plan.set(data.plan);
      }
    } catch (e) {
      if (live) error.set(String(e));
    } finally {
      if (live) busy.set(false);
    }
  }
  async function dispatch(action: StoragePanelAction) {
    const result = resolveStorageAction(state(), action);
    if (result.kind === "noop") return;
    if (result.kind === "open_migration_wizard") {
      selected.set(roots()[0]?.rootId ?? "");
      remove.set(false);
      plan.set(null);
      report.set(null);
      error.set(null);
      wizard.set(true);
      void migrate();
      return;
    }
    const refresh = action.type === "refresh";
    update({ type: refresh ? "refresh_start" : "mutation_start" });
    try {
      if (
        action.type === "verifySaf" ||
        (result.kind === "host_picker" && result.picker === "saf_root")
      ) {
        throw Error(tr("downloads.safUnavailable"));
      }
      let requests = result.kind === "rpc" ? result.requests : [];
      if (result.kind === "host_picker") {
        const location = await FileDialog.openFolder();
        if (!live) return;
        if (!location) {
          update({ type: "picker_cancel" });
          return;
        }
        const existing = state().snapshot?.roots.find((r) => r.location === location);
        requests = [
          {
            method: "download.roots.register",
            params: {
              rootId: existing?.rootId ?? "desktop-" + Date.now(),
              location,
              kind: "fsPath",
              permissionOk: true,
              setActive: true,
            },
          },
        ];
      }
      const data = await executeStorageRpcBatchAndRefresh(requests);
      if (
        action.type === "activateRoot" ||
        result.kind === "host_picker" ||
        action.type === "changeDeliveryMode"
      ) {
        const root = data.snapshot?.roots.find((r) => r.isActive && r.kind === "fsPath");
        if (root && root.permissionOk && root.location) {
          await props.store.setSettingValue(
            "download.desktopDownloadDir",
            data.snapshot?.deliveryMode === "direct_visible" ? (root?.location ?? "") : "",
          );
        }
      }
      if (refresh) update({ type: "refresh_success", ...data });
      else
        update({
          type: "mutation_success",
          ...data,
          notice: result.kind === "rpc" ? (result.notice ?? null) : null,
        });
    } catch (e) {
      update({ type: refresh ? "refresh_error" : "mutation_error", error: String(e) });
    }
  }
  untracked(() => void dispatch({ type: "refresh" }));
  return (
    <View class="w-full">
      <PtiloDownloadStoragePanel
        {...mapStorageStateToPanelProps(state(), (a) => void dispatch(a))}
      />
      {wizard() ? (
        <MigrationDialog
          open={wizard}
          roots={roots}
          selectedTargetRootId={selected}
          deleteSourceAfterVerify={remove}
          plan={plan}
          report={report}
          loadingPlan={scanning}
          executing={executing}
          error={error}
          locale={currentVenireLocale() === "en" ? "en" : "zh"}
          onSelectTargetRoot={(id) => {
            if (!scanning() && !executing()) {
              selected.set(id);
              void migrate();
            }
          }}
          onToggleDeleteSource={(value) => {
            if (!scanning() && !executing()) {
              remove.set(value);
              void migrate();
            }
          }}
          onRescan={() => void migrate()}
          onExecute={() => void migrate(true)}
          onClose={() => {
            if (!executing() && !scanning()) {
              wizard.set(false);
              void dispatch({ type: "refresh" });
            }
          }}
        />
      ) : null}
    </View>
  );
}
