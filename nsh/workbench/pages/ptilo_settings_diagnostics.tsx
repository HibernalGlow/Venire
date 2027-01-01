import { Clipboard, Scroll, signal, View } from "nsh";
import { DevReloadButton } from "../src/devReload";
import { Button } from "nsh-m3";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import { Tree__PtiloPerformanceSettingsState_build as PerformanceSettings } from "../../packages/venire-ui/src/components/settings/ptilo_performance_settings";
import { Tree__PtiloDirectTestPaneState_build as DirectTestPane, type PtiloDirectTestTargetSummary } from "../../packages/venire-ui/src/components/settings/ptilo_direct_test_pane";
import { dispatchRpc, type RpcDispatcher } from "../src/ptiloBackend";
import { VenireDiagnosticsCenterView } from "../src/flutter_parity/venire_diagnostics_widgets";
import {
  VenireLogEntry, VenireLogHub, VenireLogLevel, VenireLogSanitizer, VenireLogSource,
  VenirePerformanceMonitor, VenireRustEngineMetrics,
} from "../src/flutter_parity/venire_diagnostics_core";
import type { PtiloSettingsPageProps } from "./ptilo_settings_page_shared";
import { SettingsRpcCacheCard } from "./ptilo_settings_rpc_cache";

interface RustLogs {
  entries: { seq: number; timestampMs: number; message: string; level: string; target: string; durationMs?: number }[];
  stats?: { totalRpc: number; totalErrors: number; avgDurationMs: number; bufferedCount: number; capacity: number };
}

// dispatchRpc already unwraps the engine's 'data' envelope. Use the counters
// from that same snapshot so refresh never triggers a second request.
export function installPtiloDiagnostics(rpc: RpcDispatcher) {
  let metrics = VenireRustEngineMetrics.unavailable;
  VenireLogHub.instance.registerRustLogProvider(async () => {
    metrics = VenireRustEngineMetrics.unavailable;
    const result = await rpc<RustLogs>("system.logs", { limit: 200 });
    if (!Array.isArray(result?.entries)) throw new Error("system.logs");
    const stats = result.stats;
    if (stats && Number.isFinite(stats.totalRpc)) {
      metrics = new VenireRustEngineMetrics({available: true, extraStats: {
        RPC: String(stats.totalRpc), [tr("settings.errors")]: String(stats.totalErrors),
        [tr("settings.average")]: stats.avgDurationMs + " ms",
        [tr("settings.buffer")]: stats.bufferedCount + "/" + stats.capacity,
      }});
    }
    return result.entries.map(item => new VenireLogEntry({
      id: "rs_" + item.seq, timestamp: new Date(item.timestampMs),
      level: VenireLogLevel[item.level.toLowerCase() as keyof typeof VenireLogLevel] ?? VenireLogLevel.info,
      source: VenireLogSource.rust, tag: VenireLogSanitizer.sanitize(item.target),
      message: VenireLogSanitizer.sanitize(item.message), durationMs: item.durationMs,
    }));
  }, async () => {
    await rpc("system.logs_clear", {});
    metrics = VenireRustEngineMetrics.unavailable;
  });
  VenirePerformanceMonitor.instance.registerRustMetricsProvider(async () => metrics);
}

function DirectTest(props: { rpc: RpcDispatcher; back: () => void }) {
  const rows = signal<PtiloDirectTestTargetSummary[]>([]);
  const running = signal(false);
  const error = signal("");
  const reset = () => { rows.set([]); error.set(""); };
  const run = async () => {
    if (running()) return;
    running.set(true);
    reset();
    try {
      type Layer = { layer: string; title?: string; ok: boolean; transport?: string; latencyMs?: number };
      const report = await props.rpc<{layers: Layer[]}>("network.layered_probe", { includeImageRace: false });
      if (!report?.layers?.length) throw new Error("network.layered_probe");
      rows.set(report.layers.map(layer => ({
        id: layer.layer, label: layer.title ?? layer.layer, host: layer.transport ?? layer.layer,
        statusText: tr(layer.ok ? "settings.probe_ok" : "settings.probe_failed"),
        latencyMs: layer.ok ? layer.latencyMs : undefined,
      })));
    } catch {
      error.set(tr("settings.probe_failed"));
    } finally {
      running.set(false);
    }
  };
  return <Scroll class="flex-1">
    <View class="p-[16px] items-start">
      <Button testID="diag-direct-back" variant="text" label={tr("common.back")} onPress={props.back} />
    </View>
    <DirectTestPane running={running()} summaryText={error()} targets={rows()} onRunTests={run}
      onReset={running() ? undefined : reset} />
  </Scroll>;
}

export function SettingsDiagnostics(props: {
  store: PtiloSettingsPageProps["store"];
  rpc?: RpcDispatcher;
  onBack?: () => void;
  write: (key: string, value: unknown) => void;
}) {
  const rpc = props.rpc ?? dispatchRpc;
  installPtiloDiagnostics(rpc);
  const direct = signal(false);
  const store = props.store;
  return <View class="flex-1 min-w-0" testID="settings-diagnostics-center-panel">
    {direct() ? <DirectTest rpc={rpc} back={() => direct.set(false)} /> :
      <VenireDiagnosticsCenterView appName="Ptilo" onBack={props.onBack}
        onCopyText={async text => {
          if (await Clipboard.writeText(text) === "failed") throw new Error(tr("settings.copy_failed"));
        }}
        headerExtra={<View class="flex-row flex-wrap gap-2">
          <DevReloadButton />
          <Button testID="diag-open-network" variant="outlined" label={tr("settings.open_network")}
            onPress={() => direct.set(true)} />
        </View>}
        performanceExtra={<View class="gap-[4px]">
          <PerformanceSettings
            targetHz={store.numberValue("performance.targetHz", 60)}
            reducedMotion={store.boolValue("appearance.reducedMotion", false)}
            hardwareDecode={store.boolValue("media.hardwareDecode", true)}
            onChangeTargetHz={hz => props.write("performance.targetHz", hz)}
            onChangeReducedMotion={enabled => props.write("appearance.reducedMotion", enabled)}
            onChangeHardwareDecode={enabled => props.write("media.hardwareDecode", enabled)} />
          <SettingsRpcCacheCard />
        </View>} />}
  </View>;
}
