/**
 * 1:1 Flutter -> NSH parity port for `venire_diagnostics` UI widgets:
 * - `venire_diagnostics_center_view.dart` -> `VenireDiagnosticsCenterView`
 * - `venire_feature_fault_boundary.dart` -> `VenireFeatureFaultBoundary`
 * - `venire_performance_charts.dart` -> `VenireHealthScoreGauge`, `VenirePerformanceSparklineChart`, `VenireSegmentedUsageBar`
 * - `venire_screenshot_host.dart` -> `VenireScreenshotHost`
 */
import { Canvas, fpsEnabled, perfStats, setFpsEnabled, setFpsMode, untracked, Scroll, Text, View, cleanup, computed, signal, type JSX } from "nsh";
import { tr } from "../../../packages/venire-ui/src/i18n/nsh_i18n";
import { Button, Card, Chip, Divider, IconButton, TextField } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { VenireGlyph, type VenireGlyphName } from "../../../packages/venire-ui/src/components/icons/VenireGlyph";
import {
  VenireFeatureFaultRegistry, VenireLogEntry, VenireLogHub, VenireLogLevel, VenireLogSource,
  VenirePerformanceMonitor, VenirePerformanceQuickAction, VenirePerformanceSeverity,
  VenirePerformanceSnapshot, VenireScreenshotCapture, formatVenirePerfBytes,
} from "./venire_diagnostics_core";

export interface VenireDiagnosticsThemeColors {
  readonly primary: string; readonly primaryContainer: string; readonly secondary: string;
  readonly secondaryContainer: string; readonly onSecondaryContainer: string; readonly tertiary: string;
  readonly surfaceContainerLowest: string; readonly surfaceContainerLow: string;
  readonly surfaceContainerHigh: string; readonly surfaceContainerHighest: string;
  readonly onSurface: string; readonly onSurfaceVariant: string; readonly error: string; readonly onError: string;
}

function withAlpha(hex: string, alpha: number): string {
  const c = Math.max(0, Math.min(1, alpha));
  const m = /^#([0-9a-fA-F]{6})$/.exec(hex.trim());
  if (!m) return hex;
  const v = m[1];
  return `rgba(${Number.parseInt(v.slice(0, 2), 16)}, ${Number.parseInt(v.slice(2, 4), 16)}, ${Number.parseInt(v.slice(4, 6), 16)}, ${c.toFixed(2)})`;
}

export function venireSeverityAccentColor(colors: VenireDiagnosticsThemeColors, severity: VenirePerformanceSeverity): string {
  if (severity === VenirePerformanceSeverity.healthy) return "#2E7D32";
  if (severity === VenirePerformanceSeverity.info) return colors.primary;
  if (severity === VenirePerformanceSeverity.warning) return "#D97706";
  return colors.error;
}

export function venireSeverityContainerColor(colors: VenireDiagnosticsThemeColors, severity: VenirePerformanceSeverity): string {
  if (severity === VenirePerformanceSeverity.healthy) return "rgba(46, 125, 50, 0.12)";
  if (severity === VenirePerformanceSeverity.info) return withAlpha(colors.primaryContainer, 0.65);
  if (severity === VenirePerformanceSeverity.warning) return "rgba(217, 119, 6, 0.14)";
  return withAlpha(colors.error, 0.16);
}

function severityLabel(s: VenirePerformanceSeverity): string {
  if (s === VenirePerformanceSeverity.healthy) return "状态优秀";
  if (s === VenirePerformanceSeverity.info) return "运行正常";
  if (s === VenirePerformanceSeverity.warning) return "轻度预警";
  return "需要关注";
}

function severityGlyph(s: VenirePerformanceSeverity): VenireGlyphName {
  if (s === VenirePerformanceSeverity.healthy) return "checkCircle";
  if (s === VenirePerformanceSeverity.info) return "info";
  if (s === VenirePerformanceSeverity.warning) return "warning";
  return "error";
}

function formatDurationMs(ms: number): string {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return h > 0 ? `${h}h ${m}m ${s}s` : m > 0 ? `${m}m ${s}s` : `${s}s`;
}

export interface VenireHealthScoreGaugeProps {
  readonly score: number; readonly severity: VenirePerformanceSeverity; readonly label: string; readonly size?: number;
}

export function VenireHealthScoreGauge(props: VenireHealthScoreGaugeProps) {
  const theme = useVenireExpressiveTheme();
  const dim = props.size ?? 104;
  const clamped = Math.max(0, Math.min(100, Math.round(props.score)));
  const colors = theme().colors;
  const accent = venireSeverityAccentColor(colors, props.severity);
  return (
    <View testID="venire_health_score_gauge" style={{ width: dim, height: dim, position: "relative", alignItems: "center", justifyContent: "center" }}>
      <Canvas
        style={{ width: dim, height: dim }}
        draw={(cx, size) => {
          const strokeWidth = 10;
          const r = Math.max(4, (Math.min(size.width, size.height) - strokeWidth) / 2);
          const centerX = size.width / 2, centerY = size.height / 2;
          const start = Math.PI * 0.78, sweep = Math.PI * 1.44, progress = clamped / 100;
          cx.lineWidth = strokeWidth; cx.lineCap = "round";
          cx.strokeStyle = theme().colors.surfaceContainerHighest;
          cx.beginPath(); cx.arc(centerX, centerY, r, start, start + sweep, false); cx.stroke();
          if (progress > 0) {
            cx.strokeStyle = venireSeverityAccentColor(theme().colors, props.severity);
            cx.beginPath(); cx.arc(centerX, centerY, r, start, start + sweep * progress, false); cx.stroke();
          }
        }}
      />
      <View style={{ position: "absolute", alignItems: "center", justifyContent: "center" }}>
        <Text class="text-2xl font-extrabold" style={{ color: accent, lineHeight: 28 }}>{String(clamped)}</Text>
        <Text class="text-xs font-semibold" style={{ color: colors.onSurfaceVariant }}>{props.label}</Text>
      </View>
    </View>
  );
}

export interface VenirePerformanceSparklineChartProps {
  readonly title: string; readonly values: readonly number[]; readonly unit: string; readonly lineColor: string;
  readonly emptyHint?: string; readonly minY?: number; readonly maxY?: number;
  readonly warningThreshold?: number; readonly warningLabel?: string; readonly height?: number;
}

export function VenirePerformanceSparklineChart(props: VenirePerformanceSparklineChartProps) {
  const theme = useVenireExpressiveTheme();
  const colors = theme().colors;
  const height = props.height ?? 112;
  const hasData = () => props.values.length > 0;
  const latest = () => hasData() ? props.values[props.values.length - 1] : 0;
  const peak = () => hasData() ? Math.max(...props.values) : 0;
  return (
    <View testID="venire_performance_sparkline_chart" style={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: 12, borderRadius: 18, backgroundColor: colors.surfaceContainerLowest, borderWidth: 1, borderColor: withAlpha(colors.onSurfaceVariant, 0.22) }}>
      <View class="flex-row items-center justify-between gap-2 mb-2.5">
        <Text class="flex-1 text-xs font-bold" style={{ color: colors.onSurface }}>{props.title}</Text>
        {hasData() ? <Text class="text-xs" style={{ color: colors.onSurfaceVariant }}>{`${latest().toFixed(1)} ${props.unit} · max ${peak().toFixed(1)}`}</Text> : null}
      </View>
      <View style={{ height, position: "relative", justifyContent: "center" }}>
        {!hasData() ? (
          <Text class="text-xs text-center" style={{ color: colors.onSurfaceVariant }}>{props.emptyHint ?? "—"}</Text>
        ) : (
          <Canvas
            style={{ width: "100%", height }}
            draw={(cx, size) => {
              const vals = props.values;
              if (vals.length === 0 || size.width <= 0 || size.height <= 0) return;
              const low = props.minY ?? Math.min(0, Math.min(...vals));
              let high = props.maxY ?? Math.max(Math.max(...vals) * 1.15, low + 1);
              if (props.warningThreshold !== undefined && props.warningThreshold > high) high = props.warningThreshold * 1.1;
              const range = Math.max(high - low, 1);
              cx.strokeStyle = withAlpha(theme().colors.onSurfaceVariant, 0.18); cx.lineWidth = 1;
              for (let i = 0; i <= 2; i++) {
                const y = size.height * (i / 2);
                cx.beginPath(); cx.moveTo(0, y); cx.lineTo(size.width, y); cx.stroke();
              }
              if (props.warningThreshold !== undefined) {
                const wy = size.height * (1 - Math.max(0, Math.min(1, (props.warningThreshold - low) / range)));
                cx.strokeStyle = withAlpha(theme().colors.error, 0.72); cx.lineWidth = 1.2;
                for (let x = 0; x < size.width; x += 9) {
                  cx.beginPath(); cx.moveTo(x, wy); cx.lineTo(Math.min(x + 5, size.width), wy); cx.stroke();
                }
              }
              const pts = vals.map((v, i) => ({
                x: vals.length === 1 ? size.width : (i / (vals.length - 1)) * size.width,
                y: size.height * (1 - Math.max(0, Math.min(1, (v - low) / range))),
              }));
              const traceLine = () => {
                cx.beginPath(); cx.moveTo(pts[0].x, pts[0].y);
                for (let i = 1; i < pts.length; i++) {
                  const prev = pts[i - 1], curr = pts[i], midX = (prev.x + curr.x) / 2;
                  cx.bezierCurveTo(midX, prev.y, midX, curr.y, curr.x, curr.y);
                }
              };
              traceLine();
              cx.lineTo(pts[pts.length - 1].x, size.height); cx.lineTo(pts[0].x, size.height); cx.closePath();
              cx.fillStyle = withAlpha(props.lineColor, 0.16); cx.fill();
              traceLine();
              cx.strokeStyle = props.lineColor; cx.lineWidth = 2.2; cx.lineCap = "round"; cx.lineJoin = "round"; cx.stroke();
              const last = pts[pts.length - 1];
              cx.fillStyle = props.lineColor; cx.beginPath(); cx.arc(last.x, last.y, 3.5, 0, Math.PI * 2, false); cx.fill();
            }}
          />
        )}
        {hasData() && props.warningLabel && props.warningThreshold !== undefined ? (
          <View style={{ position: "absolute", top: 0, right: 0, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8, backgroundColor: withAlpha(colors.surfaceContainerHigh, 0.85) }}>
            <Text style={{ fontSize: 10, color: colors.error, fontWeight: "600" }}>{props.warningLabel}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

export interface VenireUsageSegment { readonly label: string; readonly bytes: number; readonly color: string; }
export interface VenireSegmentedUsageBarProps { readonly segments: readonly VenireUsageSegment[]; readonly height?: number; }

export function VenireSegmentedUsageBar(props: VenireSegmentedUsageBarProps) {
  const theme = useVenireExpressiveTheme();
  const colors = theme().colors;
  const barHeight = props.height ?? 12;
  const total = props.segments.reduce((sum, s) => sum + Math.max(0, s.bytes), 0);
  return (
    <View testID="venire_segmented_usage_bar" class="w-full gap-2.5">
      <View class="w-full flex-row overflow-hidden" style={{ height: barHeight, borderRadius: 999, backgroundColor: colors.surfaceContainerHighest }}>
        {total > 0 ? props.segments.map((seg) => (seg.bytes > 0 ? (
          <View style={{ flexGrow: Math.max(1, Math.floor((seg.bytes * 1000) / total)), height: barHeight, backgroundColor: seg.color }} />
        ) : null)) : null}
      </View>
      <View class="flex-row flex-wrap gap-x-3.5 gap-y-1.5">
        {props.segments.map((seg) => (
          <View class="flex-row items-center gap-1.5">
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: seg.color }} />
            <Text class="text-xs" style={{ color: colors.onSurfaceVariant }}>{`${seg.label}: ${formatVenirePerfBytes(seg.bytes)}`}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export type VenireScreenshotCaptureHandler = (pixelRatio: number) => Promise<VenireScreenshotCapture | null>;
export type VenireScreenshotSaveWriter = (capture: VenireScreenshotCapture, fileName: string, directory?: string) => Promise<string | null>;
export interface VenireScreenshotHostProps { readonly children?: JSX.Element | JSX.Element[]; }

let activeCaptureHandler: VenireScreenshotCaptureHandler | null = null;
let mountedScreenshotHostCount = 0;

function VenireScreenshotHostImpl(props: VenireScreenshotHostProps) {
  mountedScreenshotHostCount++;
  cleanup(() => { mountedScreenshotHostCount = Math.max(0, mountedScreenshotHostCount - 1); });
  return <View testID="venire_screenshot_boundary" class="flex-1 w-full">{props.children}</View>;
}

export const VenireScreenshotHost = Object.assign(VenireScreenshotHostImpl, {
  registerCaptureHandler(handler: VenireScreenshotCaptureHandler | null): void { activeCaptureHandler = handler; },
  isMounted(): boolean { return mountedScreenshotHostCount > 0; },
  async capturePng(pixelRatio = 1.5): Promise<VenireScreenshotCapture | null> {
    if (mountedScreenshotHostCount <= 0 || !activeCaptureHandler) return null;
    try { return await activeCaptureHandler(pixelRatio); } catch { return null; }
  },
  async captureAndSave(options?: { prefix?: string; directory?: string; pixelRatio?: number; writer?: VenireScreenshotSaveWriter }): Promise<VenireScreenshotCapture | null> {
    const captured = await VenireScreenshotHost.capturePng(options?.pixelRatio ?? 1.5);
    if (!captured || !options?.writer) return captured;
    try {
      const now = new Date(), p = (n: number) => String(n).padStart(2, "0");
      const fileName = `${options.prefix ?? "venire_bug"}_${now.getFullYear()}${p(now.getMonth() + 1)}${p(now.getDate())}_${p(now.getHours())}${p(now.getMinutes())}${p(now.getSeconds())}.png`;
      const savedPath = await options.writer(captured, fileName, options.directory);
      return savedPath ? new VenireScreenshotCapture(captured.bytes, captured.width, captured.height, savedPath) : captured;
    } catch { return captured; }
  },
});

export interface VenireFeatureFaultBoundaryProps {
  readonly featureId: string; readonly children?: JSX.Element | JSX.Element[];
  readonly registry?: VenireFeatureFaultRegistry;
  readonly fallbackBuilder?: (retry: () => void, lastError: string | null) => JSX.Element;
}

function VenireFeatureFaultBoundaryImpl(props: VenireFeatureFaultBoundaryProps) {
  const theme = useVenireExpressiveTheme(), colors = theme().colors;
  const registry = props.registry ?? VenireFeatureFaultRegistry.shared;
  const quarantined = signal<boolean>(registry.isQuarantined(props.featureId));
  const lastError = signal<string | null>(registry.snapshot().find((s) => s.id === props.featureId)?.lastError ?? null);
  cleanup(registry.subscribe(props.featureId, (state) => { quarantined.set(state.quarantined); lastError.set(state.lastError); }));
  const handleRetry = () => { registry.retry(props.featureId); };
  return (
    <View testID={`fault_boundary_${props.featureId}`} class="flex-1 w-full">
      {quarantined() ? (props.fallbackBuilder ? props.fallbackBuilder(handleRetry, lastError()) : (
        <Card variant="filled" containerColor="surfaceContainerHigh" shape="large">
          <View class="p-4 items-center gap-2.5">
            <VenireGlyph name="error" size={28} color={() => colors.error} />
            <Text class="text-sm font-bold" style={{ color: colors.onSurface }}>加载失败</Text>
            {lastError() ? <Text class="text-xs text-center" style={{ color: colors.onSurfaceVariant }}>{lastError()}</Text> : null}
            <Button variant="tonal" label="重试" accessibilityLabel="重试加载故障模块" onPress={handleRetry} />
          </View>
        </Card>
      )) : props.children}
    </View>
  );
}

export const VenireFeatureFaultBoundary = Object.assign(VenireFeatureFaultBoundaryImpl, {
  guard<T extends unknown[]>(featureId: string, action: (...args: T) => void, registry?: VenireFeatureFaultRegistry): (...args: T) => void {
    return (registry ?? VenireFeatureFaultRegistry.shared).guard(featureId, action);
  },
  guardAsync<T extends unknown[]>(featureId: string, action: (...args: T) => Promise<void>, registry?: VenireFeatureFaultRegistry): (...args: T) => Promise<void> {
    return (registry ?? VenireFeatureFaultRegistry.shared).guardAsync(featureId, action);
  },
});

export interface VenireDiagnosticsCenterViewProps {
  readonly appName?: string; readonly initialTab?: number; readonly headerExtra?: JSX.Element;
  readonly performanceExtra?: JSX.Element; readonly onBack?: () => void; readonly onCopyText?: (text: string) => void | Promise<void>;
}

const LOG_FILTERS: readonly (readonly [string, string])[] = [
  ["ALL", "全部"], ["RUST", "Rust"], ["FLUTTER", "Flutter"], ["RPC", "RPC"], ["ERROR", "仅错误/警告"],
];

function PairLine(props: { readonly label: string; readonly value: string; readonly colors: VenireDiagnosticsThemeColors }) {
  return (
    <View class="flex-row items-center justify-between gap-2 py-1">
      <Text class="flex-1 text-xs" style={{ color: props.colors.onSurfaceVariant }}>{props.label}</Text>
      <Text class="text-xs font-bold" style={{ color: props.colors.onSurface }}>{props.value}</Text>
    </View>
  );
}

function KpiCard(props: { readonly icon: VenireGlyphName; readonly label: string; readonly value: string; readonly colors: VenireDiagnosticsThemeColors }) {
  return (
    <View class="flex-1 min-w-[120px] p-2.5 gap-1.5" style={{ borderRadius: 16, backgroundColor: props.colors.surfaceContainerLowest }}>
      <View class="flex-row items-center gap-1.5">
        <VenireGlyph name={props.icon} size={15} color={() => props.colors.primary} />
        <Text class="flex-1 text-xs" style={{ color: props.colors.onSurfaceVariant }}>{props.label}</Text>
      </View>
      <Text class="text-base font-bold" style={{ color: props.colors.onSurface }}>{props.value}</Text>
    </View>
  );
}

function SectionBox(props: { readonly title: string; readonly trailing?: JSX.Element; readonly children?: JSX.Element | JSX.Element[]; readonly colors: VenireDiagnosticsThemeColors }) {
  return (
    <View class="p-4 gap-2.5 w-full" style={{ borderRadius: 24, backgroundColor: props.colors.surfaceContainerHigh }}>
      <View class="flex-row items-center justify-between gap-2">
        <Text class="flex-1 text-sm font-extrabold" style={{ color: props.colors.primary }}>{props.title}</Text>
        {props.trailing ?? null}
      </View>
      {props.children}
    </View>
  );
}

export function VenireDiagnosticsCenterView(props: VenireDiagnosticsCenterViewProps) {
  const theme = useVenireExpressiveTheme(), perf = VenirePerformanceMonitor.instance, logs = VenireLogHub.instance;
  const appName = props.appName ?? "Venire";
  const tabIndex = signal<number>(Math.max(0, Math.min(1, Math.trunc(props.initialTab ?? 0))));
  const filterKey = signal<string>("ALL"), query = signal<string>(""), syncingRust = signal<boolean>(false);
  const bannerNotice = signal<string | null>(null), isPaused = signal<boolean>(perf.paused.value);
  const snap = signal<VenirePerformanceSnapshot>(perf.snapshot.value);
  const allEntries = signal<readonly VenireLogEntry[]>(logs.currentEntries());

  // NSH counts frames actually presented, including idle seconds. It does
  // not expose per-frame build/raster durations. Keep those series separate.
  const enabledAtMount = untracked(fpsEnabled);
  // Keep one minute of plot points only while this view is mounted.
  const sample = signal(untracked(perfStats));
  const frames = signal<number[]>([]);
  const memoryMb = signal<number[]>([]);
  if (!enabledAtMount) {
    setFpsMode("hidden");
    setFpsEnabled(true);
  }
  const timer = setInterval(() => {
    if (isPaused()) return;
    const next = perfStats();
    sample.set(next);
    if (next) {
      frames.update(data => [...data.slice(-59), next.fps]);
      const bytes = next.memory;
      if (bytes != null) memoryMb.update(data => [...data.slice(-59), bytes / 1048576]);
    }
    void perf.sampleNow();
  }, 1000);
  cleanup(() => {
    clearInterval(timer);
    if (!enabledAtMount) {
      setFpsEnabled(false);
      setFpsMode("expanded");
    }
  });

  const unsubPause = perf.paused.addListener((v) => isPaused.set(v));
  const unsubSnap = perf.snapshot.addListener((v) => snap.set(v));
  const unsubLogs = logs.entries.addListener((v) => allEntries.set(v));
  cleanup(() => { unsubPause(); unsubSnap(); unsubLogs(); });

  const syncRust = async () => {
    if (syncingRust()) return;
    syncingRust.set(true);
    try { await logs.syncRustLogs(); await perf.sampleNow(); } finally { syncingRust.set(false); }
  };
  const copyReport = async (includeScreenshot: boolean) => {
    const shot = includeScreenshot ? await VenireScreenshotHost.captureAndSave({ prefix: `${logs.appName.toLowerCase()}_bug` }) : null;
    await logs.syncRustLogs(); await perf.sampleNow();
    const report = logs.buildFeedbackBundle({
      title: includeScreenshot ? `${appName} 截图与诊断反馈包` : `${appName} 手动诊断日志导出`,
      perfSnapshot: perf.snapshot.value, screenshotPath: shot?.filePath ?? null,
    });
    if (!props.onCopyText) return;
    try { await props.onCopyText(report); }
    catch (error) { bannerNotice.set(String(error)); return; }
    bannerNotice.set(includeScreenshot
      ? (shot?.filePath ? `已复制完整反馈包，截图已保存：${shot.filePath}` : "已复制完整反馈包（当前环境未挂载全局截屏边界）")
      : `已复制 统一日志与性能报告（${report.length} 字符）`);
  };
  const runQuickAction = async (action: VenirePerformanceQuickAction) => {
    if (action === VenirePerformanceQuickAction.clearImageCache) {
      bannerNotice.set(`已释放图片内存缓存：${formatVenirePerfBytes(await perf.clearMemoryImageCache())}`);
    } else if (action === VenirePerformanceQuickAction.resetSessionMetrics) {
      frames.set([]); memoryMb.set([]);
      await perf.resetSessionMetrics(); bannerNotice.set("已重置本次会话性能统计");
    } else { tabIndex.set(1); await syncRust(); }
  };
  void syncRust();

  const filteredLogs = computed(() => {
    const q = query().trim().toLowerCase(), key = filterKey();
    return allEntries().filter((e) => {
      const ok = key === "RUST" ? e.source === VenireLogSource.rust : key === "FLUTTER" ? e.source === VenireLogSource.flutter : key === "RPC" ? e.source === VenireLogSource.rpc : key === "ERROR" ? (e.level === VenireLogLevel.error || e.level === VenireLogLevel.warn) : true;
      return ok && (!q || e.message.toLowerCase().includes(q) || e.tag.toLowerCase().includes(q) || (e.error?.toLowerCase().includes(q) ?? false));
    }).slice().reverse().slice(0, 120);
  });

  const colors = theme().colors;
  const hasMetrics = () => snap().frame.hasSamples || snap().memory.processRssBytes > 0 || snap().network.totalRequests > 0;
  const accent = () => venireSeverityAccentColor(colors, snap().overallSeverity);
  const badgeBg = () => venireSeverityContainerColor(colors, snap().overallSeverity);

  return (
    <Scroll testID="venire_diagnostics_center_view" class="flex-1 w-full" contentClass="px-5 pt-4 pb-24 gap-3">
      <View class="flex-row items-center gap-2.5">
        {props.onBack ? (
          <IconButton testID="diag_back_btn" accessibilityLabel="返回" variant="tonal" size={38} onPress={props.onBack}>
            <VenireGlyph name="arrowBack" size={18} color={() => colors.onSurface} />
          </IconButton>
        ) : null}
        <View class="flex-1 gap-0.5">
          <Text style={{ fontSize: 28, fontWeight: "800", color: colors.onSurface }}>调试与性能监控中心</Text>
          <Text class="text-xs" style={{ color: colors.onSurfaceVariant }}>{tr("settings.monitor_summary")}</Text>
        </View>
      </View>

      <View class="flex-row flex-wrap gap-2">
        <Button testID="diag_one_click_copy_logs_btn" variant="filled" label="一键复制诊断日志" accessibilityLabel="一键复制诊断日志" onPress={() => { void copyReport(false); }} />
        <Button testID="diag_one_click_screenshot_btn" variant="tonal" label="截图 + 复制反馈包" accessibilityLabel="截图并复制反馈包" onPress={() => { void copyReport(true); }} />
        <Button testID="diag_sync_rust_btn" variant="outlined" label={syncingRust() ? "同步中..." : "刷新 / 同步 Rust"} accessibilityLabel="刷新并同步 Rust 日志" disabled={syncingRust()} onPress={() => { void syncRust(); }} />
      </View>

      {bannerNotice() ? (
        <View class="flex-row items-center gap-2 px-3 py-2.5" style={{ borderRadius: 14, backgroundColor: colors.secondaryContainer }}>
          <VenireGlyph name="checkCircle" size={18} color={() => colors.onSecondaryContainer} />
          <Text class="flex-1 text-xs font-semibold" style={{ color: colors.onSecondaryContainer }}>{bannerNotice()}</Text>
          <IconButton accessibilityLabel="关闭提示" variant="text" size={28} onPress={() => bannerNotice.set(null)}>
            <VenireGlyph name="close" size={16} color={() => colors.onSecondaryContainer} />
          </IconButton>
        </View>
      ) : null}
      {props.headerExtra ?? null}

      <View testID="diag_center_tab_switcher" class="flex-row flex-wrap gap-2">
        {([0, 1] as const).map((idx) => (
          <View role="button" testID={"diag-tab-" + idx} accessibilityLabel={idx === 0 ? "切换到性能监控中心" : tr("settings.monitor_logs")} onPress={() => tabIndex.set(idx)} class="flex-row items-center justify-center gap-1.5 py-2.5 px-3" style={{ borderRadius: 999, backgroundColor: tabIndex() === idx ? colors.secondaryContainer : colors.surfaceContainerHigh }}>
            <VenireGlyph name={idx === 0 ? "speed" : "code"} size={16} color={() => (tabIndex() === idx ? colors.onSecondaryContainer : colors.onSurfaceVariant)} />
            <Text class="text-xs font-bold" style={{ color: tabIndex() === idx ? colors.onSecondaryContainer : colors.onSurfaceVariant }}>{idx === 0 ? "性能监控中心" : tr("settings.monitor_logs")}</Text>
          </View>
        ))}
      </View>

      {tabIndex() === 0 ? (
        <View class="w-full gap-3">
          <SectionBox title="实时健康概览" colors={colors} trailing={
            <View class="flex-row items-center gap-1">
              <Button variant="text" label={isPaused() ? "继续采样" : "暂停"} accessibilityLabel={isPaused() ? "继续周期采样" : "暂停周期采样"} onPress={() => perf.setPaused(!isPaused())} />
              <IconButton accessibilityLabel="重置会话统计" variant="text" size={32} onPress={() => { void runQuickAction(VenirePerformanceQuickAction.resetSessionMetrics); }}>
                <VenireGlyph name="reset" size={18} color={() => colors.onSurfaceVariant} />
              </IconButton>
            </View>
          }>
            <View class="flex-row items-center gap-4">
              {hasMetrics() ? <VenireHealthScoreGauge score={snap().healthScore} severity={snap().overallSeverity} label="健康评分" /> : null}
              <View class="flex-1 gap-1.5">
                {hasMetrics() ? <View class="flex-row flex-wrap gap-2">
                  <View class="px-2.5 py-1" style={{ borderRadius: 999, backgroundColor: badgeBg() }}><Text class="text-xs font-bold" style={{ color: accent() }}>{severityLabel(snap().overallSeverity)}</Text></View>
                  <View class="px-2.5 py-1" style={{ borderRadius: 999, backgroundColor: colors.surfaceContainerHighest }}><Text class="text-xs font-bold" style={{ color: snap().warningOrCriticalCount > 0 ? colors.error : colors.onSurfaceVariant }}>{snap().warningOrCriticalCount > 0 ? `${snap().warningOrCriticalCount} 项预警` : "无异常预警"}</Text></View>
                </View> : null}
                <Text class="text-sm font-semibold" style={{ color: colors.onSurface }}>{`运行时长：${formatDurationMs(snap().uptimeMs)}`}</Text>
                <Text class="text-xs" style={{ color: colors.onSurfaceVariant }}>{isPaused() ? "周期采样已暂停" : "每秒实时采样中（离开自动停表）"}</Text>
              </View>
            </View>
            <View class="flex-row flex-wrap gap-2">
              <KpiCard icon="speed" label="实时 FPS" value={sample() ? sample()!.fps.toFixed(0) + " FPS" : snap().frame.hasSamples ? `${snap().frame.currentFps.toFixed(0)} FPS` : "—"} colors={colors} />
              <KpiCard icon="memory" label="进程内存" value={sample()?.memory != null ? formatVenirePerfBytes(sample()!.memory!) : snap().memory.processRssBytes > 0 ? formatVenirePerfBytes(snap().memory.processRssBytes) : "—"} colors={colors} />
              <KpiCard icon="photos" label="图片缓存" value={snap().memory.imageCacheMaxBytes ? formatVenirePerfBytes(snap().memory.imageCacheCurrentBytes) : "—"} colors={colors} />
              <KpiCard icon="networkCheck" label="RPC 延迟" value={snap().network.totalRequests > 0 ? `${snap().network.avgLatencyMs.toFixed(0)} ms` : "—"} colors={colors} />
            </View>
          </SectionBox>

          {hasMetrics() ? <SectionBox title="预警与优化建议" colors={colors}>
            {snap().diagnostics.map((item) => {
              const iAccent = venireSeverityAccentColor(colors, item.severity), iBg = venireSeverityContainerColor(colors, item.severity);
              return (
                <View class="flex-row items-start gap-2.5 pb-2">
                  <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: iBg, alignItems: "center", justifyContent: "center" }}><VenireGlyph name={severityGlyph(item.severity)} size={18} color={() => iAccent} /></View>
                  <View class="flex-1 gap-0.5">
                    <View class="flex-row items-center gap-2">
                      <Text class="flex-1 text-xs font-bold" style={{ color: colors.onSurface }}>{item.titleZh}</Text>
                      <View class="px-2 py-0.5" style={{ borderRadius: 999, backgroundColor: iBg }}><Text class="text-xs font-bold" style={{ color: iAccent }}>{item.metricBadge}</Text></View>
                    </View>
                    <Text class="text-xs" style={{ color: colors.onSurfaceVariant }}>{item.descriptionZh}</Text>
                    <Text class="text-xs font-medium" style={{ color: colors.onSurface }}>{`建议：${item.suggestionZh}`}</Text>
                    {item.quickAction ? <Button variant="tonal" label={item.quickAction === VenirePerformanceQuickAction.clearImageCache ? "立即释放图片缓存" : item.quickAction === VenirePerformanceQuickAction.resetSessionMetrics ? "重置会话统计" : "查看统一日志"} accessibilityLabel={item.titleZh} onPress={() => { if (item.quickAction) void runQuickAction(item.quickAction); }} /> : null}
                  </View>
                </View>
              );
            })}
          </SectionBox> : null}

          <SectionBox title="帧率与渲染耗时" colors={colors}>
            <VenirePerformanceSparklineChart title="FPS 实时趋势" values={frames().length ? frames() : snap().frame.fpsHistory} unit="FPS" lineColor={colors.primary} emptyHint="滑动页面以采集帧样本" minY={0} maxY={Math.max(125, sample()?.refreshRate ?? 0)} />
            <Text class="text-xs" style={{ color: colors.onSurfaceVariant }}>{tr("settings.fps_hint")}</Text>
            {snap().frame.hasSamples ? <>
            <VenirePerformanceSparklineChart title="单帧总耗时 (Build + Raster)" values={snap().frame.frameTimeHistoryMs} unit="ms" lineColor={colors.tertiary} emptyHint="等待渲染样本" minY={0} warningThreshold={16.67} warningLabel="16.7ms" />
            <PairLine label="Build / Raster 平均" value={snap().frame.hasSamples ? `${snap().frame.avgBuildMs.toFixed(1)} ms / ${snap().frame.avgRasterMs.toFixed(1)} ms` : "—"} colors={colors} />
            <PairLine label="P95 / 峰值帧耗时" value={snap().frame.hasSamples ? `${snap().frame.p95TotalMs.toFixed(1)} ms / ${snap().frame.worstFrameMs.toFixed(1)} ms` : "—"} colors={colors} />
            <PairLine label="掉帧率 · 严重掉帧" value={snap().frame.hasSamples ? `${(snap().frame.jankRate * 100).toFixed(1)}% (${snap().frame.jankFrameCount}) · ${snap().frame.severeJankCount}` : "—"} colors={colors} />
            </> : null}
          </SectionBox>

          <SectionBox title="内存、图片缓存与 Rust 引擎" colors={colors} trailing={snap().memory.imageCacheMaxBytes ? <Button variant="tonal" label="释放图片缓存" accessibilityLabel="释放图片内存缓存" onPress={() => { void runQuickAction(VenirePerformanceQuickAction.clearImageCache); }} /> : undefined}>
            <VenirePerformanceSparklineChart title={tr("settings.memory_plot")} values={memoryMb().length ? memoryMb() : snap().memory.rssHistoryMb} unit="MB" lineColor={colors.secondary} minY={0} />
            {snap().memory.processRssBytes > 0 ? <PairLine label="进程 RSS / 峰值" value={`${formatVenirePerfBytes(snap().memory.processRssBytes)} / ${formatVenirePerfBytes(snap().memory.maxRssBytes)}`} colors={colors} /> : null}
            {snap().memory.imageCacheMaxBytes ? <>
            <PairLine label="Flutter ImageCache" value={`${formatVenirePerfBytes(snap().memory.imageCacheCurrentBytes)} / ${formatVenirePerfBytes(snap().memory.imageCacheMaxBytes)} (${snap().memory.imageCacheCount}/${snap().memory.imageCacheMaxCount})`} colors={colors} />
            <View class="w-full overflow-hidden" style={{ height: 8, borderRadius: 999, backgroundColor: colors.surfaceContainerHighest }}>
              <View style={{ width: `${Math.max(0, Math.min(100, snap().memory.imageCacheBytesRatio * 100))}%`, height: 8, borderRadius: 999, backgroundColor: colors.primary }} />
            </View>
            </> : null}
            {snap().memory.rustEngine.available ? <View class="flex-row flex-wrap gap-1.5 pt-1">{Object.entries(snap().memory.rustEngine.extraStats).map(([k, v]) => <Chip variant="assist" label={`${k}: ${v}`} />)}</View> : null}
          </SectionBox>

          <SectionBox title="Rust RPC 与网络延迟" colors={colors}>
            <VenirePerformanceSparklineChart title="最近 RPC / 网络耗时" values={snap().network.recentLatenciesMs} unit="ms" lineColor={colors.primary} emptyHint="暂无 RPC/网络请求记录" minY={0} warningThreshold={1500} warningLabel="1500ms" />
            <PairLine label="总调用（成功 / 失败 / 慢）" value={`${snap().network.totalRequests} (${snap().network.successCount} / ${snap().network.errorCount} / ${snap().network.slowRequestCount})`} colors={colors} />
            <PairLine label="平均 / P95 延迟" value={snap().network.totalRequests > 0 ? `${snap().network.avgLatencyMs.toFixed(0)} ms / ${snap().network.p95LatencyMs.toFixed(0)} ms` : "—"} colors={colors} />
            {snap().network.recentAnomalies.slice(0, 6).map((rec) => (
              <View class="flex-row items-center gap-2 py-0.5">
                <View class="px-1.5 py-0.5" style={{ borderRadius: 6, backgroundColor: rec.isError ? withAlpha(colors.error, 0.16) : "rgba(217, 119, 6, 0.16)" }}>
                  <Text style={{ fontSize: 10, fontWeight: "700", color: rec.isError ? colors.error : "#D97706" }}>{rec.statusLabel ?? (rec.isError ? "ERR" : "SLOW")}</Text>
                </View>
                <Text class="flex-1 text-xs" style={{ color: colors.onSurface }}>{`${rec.method} ${rec.target}`}</Text>
                <Text class="text-xs" style={{ color: colors.onSurfaceVariant }}>{`${rec.durationMs} ms`}</Text>
              </View>
            ))}
          </SectionBox>
          {props.performanceExtra ?? null}
        </View>
      ) : (
        <View class="w-full gap-2.5">
          <View class="flex-row flex-wrap gap-1.5">{LOG_FILTERS.map(([k, lbl]) => <Chip testID={`diag_log_filter_${k}`} variant="filter" label={lbl} selected={filterKey() === k} onPress={() => filterKey.set(k)} />)}</View>
          <View class="flex-row items-center gap-2">
            <View class="flex-1"><TextField testID="diag_log_search_input" variant="outlined" value={query()} placeholder="过滤关键词（如 400、bookmark、pixiv、RPC）..." onChange={(e) => query.set(e.value)} /></View>
            <IconButton accessibilityLabel="清空全部日志" variant="tonal" size={40} onPress={() => { void logs.clearAll().then(() => bannerNotice.set("已清空 Rust 与 Flutter 缓冲日志")); }}><VenireGlyph name="delete" size={18} color={() => colors.onSurface} /></IconButton>
          </View>
          <Text class="text-xs" style={{ color: colors.onSurfaceVariant }}>{`显示 ${filteredLogs().length} / ${allEntries().length} 条（点击单条可复制）`}</Text>
          {filteredLogs().length === 0 ? (
            <View class="p-6 items-center" style={{ borderRadius: 18, backgroundColor: colors.surfaceContainerHigh }}><Text class="text-sm" style={{ color: colors.onSurfaceVariant }}>暂无匹配日志</Text></View>
          ) : (
            <View class="w-full overflow-hidden" style={{ borderRadius: 18, backgroundColor: colors.surfaceContainerLow, borderWidth: 1, borderColor: withAlpha(colors.onSurfaceVariant, 0.25) }}>
              {filteredLogs().map((entry, idx) => {
                const lvColor = entry.level === VenireLogLevel.error ? colors.error : entry.level === VenireLogLevel.warn ? "#D97706" : entry.level === VenireLogLevel.info ? colors.primary : colors.onSurfaceVariant;
                return (
                  <View>
                    {idx > 0 ? <Divider /> : null}
                    <View role="button" accessibilityLabel={`复制日志 ${entry.tag}`} onPress={() => { if (props.onCopyText) void Promise.resolve(props.onCopyText(entry.toFullBlock())).then(() => bannerNotice.set("已复制单条日志到剪贴板"), error => bannerNotice.set(String(error))); }} class="px-3 py-2 gap-1">
                      <View class="flex-row items-center gap-1.5">
                        <Text style={{ fontSize: 10, color: colors.onSurfaceVariant }}>{entry.timeLabel}</Text>
                        <View class="px-1.5 py-0.5" style={{ borderRadius: 6, backgroundColor: withAlpha(lvColor, 0.14) }}><Text style={{ fontSize: 10, fontWeight: "700", color: lvColor }}>{`${entry.source.toUpperCase()}·${entry.level.toUpperCase()}`}</Text></View>
                        <Text class="flex-1 text-xs" style={{ color: colors.onSurfaceVariant }}>{entry.tag}</Text>
                        {entry.durationMs != null ? <Text style={{ fontSize: 10, color: colors.onSurfaceVariant }}>{`${entry.durationMs}ms`}</Text> : null}
                      </View>
                      <Text style={{ fontSize: 11.5, color: colors.onSurface }}>{entry.message}</Text>
                      {entry.error ? <Text style={{ fontSize: 11, color: colors.error }}>{entry.error}</Text> : null}
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      )}
    </Scroll>
  );
}
