/**
 * 1:1 TypeScript port of Flutter `package:venire_diagnostics` non-UI core.
 * Sources: venire_log_hub.dart, venire_log_persistence.dart, venire_performance_metrics.dart,
 * venire_performance_monitor.dart, venire_feature_fault_boundary.dart, venire_screenshot_host.dart.
 */
export enum VenireLogLevel { debug = 'debug', info = 'info', warn = 'warn', error = 'error' }
export enum VenireLogSource { flutter = 'flutter', rust = 'rust', rpc = 'rpc', network = 'network', system = 'system' }
export enum VenireBuildConfig { debug = 'debug', profile = 'profile', release = 'release' }
export enum VenirePerformanceSeverity { healthy = 'healthy', info = 'info', warning = 'warning', critical = 'critical' }
export enum VenirePerformanceCategory { frame = 'frame', memory = 'memory', imageCache = 'imageCache', rustEngine = 'rustEngine', network = 'network' }
export enum VenirePerformanceQuickAction { clearImageCache = 'clearImageCache', resetSessionMetrics = 'resetSessionMetrics', syncRustLogs = 'syncRustLogs' }

export function currentVenireBuildConfig(): VenireBuildConfig {
  const proc = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process;
  const nodeEnv = proc?.env?.NODE_ENV?.trim().toLowerCase();
  if (nodeEnv === 'production') return VenireBuildConfig.release;
  if (nodeEnv === 'profile') return VenireBuildConfig.profile;
  return VenireBuildConfig.debug;
}
export function tryParseVenireBuildConfig(raw?: string | null): VenireBuildConfig | null {
  switch (raw?.trim().toLowerCase()) {
    case 'debug': return VenireBuildConfig.debug;
    case 'profile': return VenireBuildConfig.profile;
    case 'release': return VenireBuildConfig.release;
    default: return null;
  }
}

export class VenireNotifier<T> {
  private _value: T;
  private readonly _listeners = new Set<(value: T) => void>();
  constructor(initial: T) { this._value = initial; }
  get value(): T { return this._value; }
  set value(next: T) {
    if (Object.is(this._value, next)) return;
    this._value = next;
    for (const listener of this._listeners) listener(next);
  }
  get hasListeners(): boolean { return this._listeners.size > 0; }
  addListener(listener: (value: T) => void): () => void {
    this._listeners.add(listener);
    return () => { this._listeners.delete(listener); };
  }
  removeListener(listener: (value: T) => void): void { this._listeners.delete(listener); }
}

export class VenireRingBuffer<T> {
  private readonly _buf: Array<T | undefined>;
  private _head = 0;
  private _size = 0;
  constructor(readonly capacity: number) { this._buf = new Array<T | undefined>(Math.max(1, Math.floor(capacity))); }
  get length(): number { return this._size; }
  push(item: T): void {
    const cap = this._buf.length;
    if (this._size < cap) { this._buf[(this._head + this._size) % cap] = item; this._size++; }
    else { this._buf[this._head] = item; this._head = (this._head + 1) % cap; }
  }
  clear(): void { this._buf.fill(undefined); this._head = 0; this._size = 0; }
  toArray(): T[] {
    const out = new Array<T>(this._size);
    const cap = this._buf.length;
    for (let i = 0; i < this._size; i++) out[i] = this._buf[(this._head + i) % cap] as T;
    return out;
  }
}

const pad = (n: number, w = 2): string => String(n).padStart(w, '0');
const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);
const average = (vals: number[]): number => (vals.length === 0 ? 0 : vals.reduce((a, b) => a + b, 0) / vals.length);
const percentile = (vals: number[], p: number): number => {
  if (vals.length === 0) return 0;
  const sorted = [...vals].sort((a, b) => a - b);
  return sorted[clamp(Math.round((sorted.length - 1) * p), 0, sorted.length - 1)];
};

export interface VenireLogEntryInit {
  id: string; timestamp: Date; level: VenireLogLevel; source: VenireLogSource;
  tag: string; message: string; error?: string | null; stackTrace?: string | null; durationMs?: number | null;
}
export class VenireLogEntry {
  readonly id: string; readonly timestamp: Date; readonly level: VenireLogLevel; readonly source: VenireLogSource;
  readonly tag: string; readonly message: string; readonly error: string | null;
  readonly stackTrace: string | null; readonly durationMs: number | null;
  constructor(init: VenireLogEntryInit) {
    this.id = init.id; this.timestamp = init.timestamp; this.level = init.level; this.source = init.source;
    this.tag = init.tag; this.message = init.message; this.error = init.error ?? null;
    this.stackTrace = init.stackTrace ?? null; this.durationMs = init.durationMs ?? null;
  }
  get timeLabel(): string {
    const t = this.timestamp;
    return `${pad(t.getHours())}:${pad(t.getMinutes())}:${pad(t.getSeconds())}.${pad(t.getMilliseconds(), 3)}`;
  }
  toCompactLine(): string {
    const dur = this.durationMs != null ? ` (${this.durationMs}ms)` : '';
    const errPart = this.error && this.error.length > 0 ? ` | ${this.error}` : '';
    return `[${this.timeLabel}][${this.source.toUpperCase()}][${this.level.toUpperCase()}][${this.tag}] ${this.message}${dur}${errPart}`;
  }
  toFullBlock(): string {
    const base = this.toCompactLine();
    return this.stackTrace && this.stackTrace.trim().length > 0 ? `${base}\n${this.stackTrace.trimEnd()}` : base;
  }
  toJSON(): Record<string, unknown> {
    const out: Record<string, unknown> = {
      id: this.id, timestamp: this.timestamp.toISOString(), timestampMs: this.timestamp.getTime(),
      level: this.level, source: this.source, tag: this.tag, message: this.message,
    };
    if (this.error && this.error.length > 0) out.error = this.error;
    if (this.stackTrace && this.stackTrace.length > 0) out.stackTrace = this.stackTrace;
    if (this.durationMs != null) out.durationMs = this.durationMs;
    return out;
  }
}

export class VenireLogSanitizer {
  private static readonly patterns: RegExp[] = [
    /(access_token|refresh_token|password|api_key)=([^&\s"]+)/gi,
    /"(accessToken|refreshToken|password|apiKey)"\s*:\s*"([^"]*)"/gi,
    /(Authorization)\s*:\s*(?:Bearer\s+)?([A-Za-z0-9._\-]+)/gi,
    /(Cookie)\s*:\s*([^\r\n"]+)/gi,
    /Bearer\s+[A-Za-z0-9._\-]+/gi,
  ];
  static sanitize(raw: string, maxLength = 4000): string {
    let out = raw;
    const lower = out.toLowerCase();
    const mayContainSecret =
      lower.includes('token') || lower.includes('password') || lower.includes('api_key') ||
      lower.includes('apikey') || lower.includes('authorization') || lower.includes('cookie') || lower.includes('bearer');
    if (mayContainSecret) {
      for (const pattern of VenireLogSanitizer.patterns) {
        out = out.replace(pattern, (full: string, key?: string) => {
          if (key != null && full.startsWith('"')) return `"${key}":"<redacted>"`;
          if (key != null && full.includes('=')) return `${key}=<redacted>`;
          if (key != null) return `${key}: <redacted>`;
          return 'Bearer <redacted>';
        });
      }
    }
    return out.length > maxLength ? `${out.slice(0, maxLength)}...[truncated]` : out;
  }
}

export interface VenireLogStorageAdapter {
  appendLine(filePath: string, line: string): void;
  flush?(filePath: string): void;
  close?(filePath: string): void;
}
export class VenireLogPersistence {
  static readonly defaultMaxSessionFiles = 24;
  private readonly _lines: VenireRingBuffer<string>;
  private _closed = false;
  private constructor(
    readonly appSlug: string, readonly buildConfig: VenireBuildConfig, readonly sessionId: string,
    readonly filePath: string, private readonly _pid: number, maxBufferedLines: number,
    private readonly _adapter?: VenireLogStorageAdapter,
  ) { this._lines = new VenireRingBuffer<string>(maxBufferedLines); }
  get isClosed(): boolean { return this._closed; }
  get bufferedLines(): string[] { return this._lines.toArray(); }
  static sanitizeAppSlug(appName: string): string {
    const cleaned = appName.trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '_');
    return cleaned.length === 0 ? 'venire' : cleaned;
  }
  static resolveDefaultLogDirectory(appName: string, environment?: Record<string, string | undefined>): string {
    const proc = (globalThis as { process?: { env?: Record<string, string | undefined>; platform?: string } }).process;
    const env = environment ?? proc?.env ?? {};
    const slug = VenireLogPersistence.sanitizeAppSlug(appName);
    const freyaOverride = env.FREYA_ROOT?.trim();
    if (freyaOverride) {
      const base = freyaOverride.replace(/[/\\]+$/, '');
      return `${base.endsWith('.freya') ? base : `${base}/.freya`}/logs/${slug}`;
    }
    if (proc?.platform === 'android') return `/storage/emulated/0/.freya/logs/${slug}`;
    const home = (env.HOME ?? env.USERPROFILE ?? '').trim();
    return home ? `${home.replace(/[/\\]+$/, '')}/.freya/logs/${slug}` : `.freya/logs/${slug}`;
  }
  static open(options: {
    appName: string; buildConfig?: VenireBuildConfig; logDirectory?: string; maxSessionFiles?: number;
    now?: Date; processId?: number; maxBufferedLines?: number; adapter?: VenireLogStorageAdapter;
  }): VenireLogPersistence {
    const slug = VenireLogPersistence.sanitizeAppSlug(options.appName);
    const config = options.buildConfig ?? currentVenireBuildConfig();
    const dir = options.logDirectory?.trim() || VenireLogPersistence.resolveDefaultLogDirectory(slug);
    const utc = options.now ?? new Date();
    const stamp = `${pad(utc.getUTCFullYear(), 4)}${pad(utc.getUTCMonth() + 1)}${pad(utc.getUTCDate())}T${pad(utc.getUTCHours())}${pad(utc.getUTCMinutes())}${pad(utc.getUTCSeconds())}_${pad(utc.getUTCMilliseconds(), 3)}`;
    const pid = options.processId ?? 0;
    const sessionId = `session_${stamp}_${config}_pid${pid}`;
    return new VenireLogPersistence(slug, config, sessionId, `${dir}/${sessionId}.jsonl`, pid, options.maxBufferedLines ?? 600, options.adapter);
  }
  writeEntry(entry: VenireLogEntry, forceFlush = false): void {
    if (this._closed) return;
    const line = JSON.stringify({ ...entry.toJSON(), sessionId: this.sessionId, app: this.appSlug, buildMode: this.buildConfig, pid: this._pid });
    this._lines.push(line);
    try {
      this._adapter?.appendLine(this.filePath, `${line}\n`);
      if (forceFlush || entry.level === VenireLogLevel.warn || entry.level === VenireLogLevel.error) this._adapter?.flush?.(this.filePath);
    } catch { /* degrade silently */ }
  }
  flush(): void { if (!this._closed) try { this._adapter?.flush?.(this.filePath); } catch { /* noop */ } }
  close(): void {
    if (this._closed) return;
    this._closed = true;
    try { this._adapter?.flush?.(this.filePath); this._adapter?.close?.(this.filePath); } catch { /* noop */ }
  }
}

export class VenireScreenshotCapture {
  constructor(readonly bytes: Uint8Array, readonly width: number, readonly height: number, readonly filePath: string | null = null) {}
  toJSON(): Record<string, unknown> {
    return { byteLength: this.bytes.byteLength, width: this.width, height: this.height, filePath: this.filePath };
  }
}

export class VenireFrameMetricsSnapshot {
  static readonly empty = new VenireFrameMetricsSnapshot({
    currentFps: 0, avgBuildMs: 0, avgRasterMs: 0, avgTotalMs: 0, p95TotalMs: 0, worstFrameMs: 0,
    totalSampledFrames: 0, jankFrameCount: 0, severeJankCount: 0, fpsHistory: [], frameTimeHistoryMs: [],
  });
  readonly currentFps: number; readonly avgBuildMs: number; readonly avgRasterMs: number; readonly avgTotalMs: number;
  readonly p95TotalMs: number; readonly worstFrameMs: number; readonly totalSampledFrames: number;
  readonly jankFrameCount: number; readonly severeJankCount: number;
  readonly fpsHistory: readonly number[]; readonly frameTimeHistoryMs: readonly number[];
  constructor(init: {
    currentFps: number; avgBuildMs: number; avgRasterMs: number; avgTotalMs: number; p95TotalMs: number; worstFrameMs: number;
    totalSampledFrames: number; jankFrameCount: number; severeJankCount: number; fpsHistory: number[]; frameTimeHistoryMs: number[];
  }) {
    Object.assign(this, {
      currentFps: init.currentFps, avgBuildMs: init.avgBuildMs, avgRasterMs: init.avgRasterMs,
      avgTotalMs: init.avgTotalMs, p95TotalMs: init.p95TotalMs, worstFrameMs: init.worstFrameMs,
      totalSampledFrames: init.totalSampledFrames, jankFrameCount: init.jankFrameCount, severeJankCount: init.severeJankCount,
      fpsHistory: Object.freeze([...init.fpsHistory]), frameTimeHistoryMs: Object.freeze([...init.frameTimeHistoryMs]),
    });
    this.currentFps = init.currentFps; this.avgBuildMs = init.avgBuildMs; this.avgRasterMs = init.avgRasterMs;
    this.avgTotalMs = init.avgTotalMs; this.p95TotalMs = init.p95TotalMs; this.worstFrameMs = init.worstFrameMs;
    this.totalSampledFrames = init.totalSampledFrames; this.jankFrameCount = init.jankFrameCount;
    this.severeJankCount = init.severeJankCount;
    this.fpsHistory = Object.freeze([...init.fpsHistory]); this.frameTimeHistoryMs = Object.freeze([...init.frameTimeHistoryMs]);
  }
  get jankRate(): number { return this.totalSampledFrames <= 0 ? 0 : this.jankFrameCount / this.totalSampledFrames; }
  get hasSamples(): boolean { return this.totalSampledFrames > 0; }
  toJSON(): Record<string, unknown> {
    return {
      currentFps: this.currentFps, avgBuildMs: this.avgBuildMs, avgRasterMs: this.avgRasterMs,
      avgTotalMs: this.avgTotalMs, p95TotalMs: this.p95TotalMs, worstFrameMs: this.worstFrameMs,
      totalSampledFrames: this.totalSampledFrames, jankFrameCount: this.jankFrameCount, severeJankCount: this.severeJankCount,
      jankRate: this.jankRate, fpsHistory: [...this.fpsHistory], frameTimeHistoryMs: [...this.frameTimeHistoryMs],
    };
  }
}

export class VenireRustEngineMetrics {
  static readonly unavailable = new VenireRustEngineMetrics();
  readonly available: boolean; readonly allocatedBytes: number; readonly peakBytes: number;
  readonly extraStats: Readonly<Record<string, string>>;
  constructor(init: { available?: boolean; allocatedBytes?: number; peakBytes?: number; extraStats?: Record<string, string> } = {}) {
    this.available = init.available ?? false; this.allocatedBytes = init.allocatedBytes ?? 0;
    this.peakBytes = init.peakBytes ?? 0; this.extraStats = Object.freeze({ ...(init.extraStats ?? {}) });
  }
  toJSON(): Record<string, unknown> {
    return { available: this.available, allocatedBytes: this.allocatedBytes, peakBytes: this.peakBytes, extraStats: { ...this.extraStats } };
  }
}

export class VenireMemoryMetricsSnapshot {
  static readonly empty = new VenireMemoryMetricsSnapshot({
    processRssBytes: 0, maxRssBytes: 0, imageCacheCurrentBytes: 0, imageCacheMaxBytes: 0,
    imageCacheCount: 0, imageCacheMaxCount: 0, liveImageCount: 0, pendingImageCount: 0,
    rustEngine: VenireRustEngineMetrics.unavailable, rssHistoryMb: [],
  });
  readonly processRssBytes: number; readonly maxRssBytes: number;
  readonly imageCacheCurrentBytes: number; readonly imageCacheMaxBytes: number;
  readonly imageCacheCount: number; readonly imageCacheMaxCount: number;
  readonly liveImageCount: number; readonly pendingImageCount: number;
  readonly rustEngine: VenireRustEngineMetrics; readonly rssHistoryMb: readonly number[];
  constructor(init: {
    processRssBytes: number; maxRssBytes: number; imageCacheCurrentBytes: number; imageCacheMaxBytes: number;
    imageCacheCount: number; imageCacheMaxCount: number; liveImageCount: number; pendingImageCount: number;
    rustEngine: VenireRustEngineMetrics; rssHistoryMb: number[];
  }) {
    this.processRssBytes = init.processRssBytes; this.maxRssBytes = init.maxRssBytes;
    this.imageCacheCurrentBytes = init.imageCacheCurrentBytes; this.imageCacheMaxBytes = init.imageCacheMaxBytes;
    this.imageCacheCount = init.imageCacheCount; this.imageCacheMaxCount = init.imageCacheMaxCount;
    this.liveImageCount = init.liveImageCount; this.pendingImageCount = init.pendingImageCount;
    this.rustEngine = init.rustEngine; this.rssHistoryMb = Object.freeze([...init.rssHistoryMb]);
  }
  get imageCacheBytesRatio(): number { return this.imageCacheMaxBytes <= 0 ? 0 : this.imageCacheCurrentBytes / this.imageCacheMaxBytes; }
  toJSON(): Record<string, unknown> {
    return {
      processRssBytes: this.processRssBytes, maxRssBytes: this.maxRssBytes,
      imageCacheCurrentBytes: this.imageCacheCurrentBytes, imageCacheMaxBytes: this.imageCacheMaxBytes,
      imageCacheBytesRatio: this.imageCacheBytesRatio, imageCacheCount: this.imageCacheCount,
      imageCacheMaxCount: this.imageCacheMaxCount, liveImageCount: this.liveImageCount,
      pendingImageCount: this.pendingImageCount, rustEngine: this.rustEngine.toJSON(), rssHistoryMb: [...this.rssHistoryMb],
    };
  }
}

export class VenireNetworkAnomalyRecord {
  constructor(
    readonly target: string, readonly method: string, readonly durationMs: number,
    readonly isError: boolean, readonly timestamp: Date, readonly statusLabel: string | null = null,
  ) {}
  toJSON(): Record<string, unknown> {
    return { target: this.target, method: this.method, durationMs: this.durationMs, isError: this.isError, statusLabel: this.statusLabel, timestamp: this.timestamp.toISOString() };
  }
}

export class VenireNetworkMetricsSnapshot {
  static readonly empty = new VenireNetworkMetricsSnapshot({
    totalRequests: 0, successCount: 0, errorCount: 0, slowRequestCount: 0,
    avgLatencyMs: 0, p95LatencyMs: 0, lastLatencyMs: 0, recentLatenciesMs: [], recentAnomalies: [],
  });
  readonly totalRequests: number; readonly successCount: number; readonly errorCount: number; readonly slowRequestCount: number;
  readonly avgLatencyMs: number; readonly p95LatencyMs: number; readonly lastLatencyMs: number;
  readonly recentLatenciesMs: readonly number[]; readonly recentAnomalies: readonly VenireNetworkAnomalyRecord[];
  constructor(init: {
    totalRequests: number; successCount: number; errorCount: number; slowRequestCount: number;
    avgLatencyMs: number; p95LatencyMs: number; lastLatencyMs: number;
    recentLatenciesMs: number[]; recentAnomalies: VenireNetworkAnomalyRecord[];
  }) {
    this.totalRequests = init.totalRequests; this.successCount = init.successCount; this.errorCount = init.errorCount;
    this.slowRequestCount = init.slowRequestCount; this.avgLatencyMs = init.avgLatencyMs;
    this.p95LatencyMs = init.p95LatencyMs; this.lastLatencyMs = init.lastLatencyMs;
    this.recentLatenciesMs = Object.freeze([...init.recentLatenciesMs]);
    this.recentAnomalies = Object.freeze([...init.recentAnomalies]);
  }
  get errorRate(): number { return this.totalRequests <= 0 ? 0 : this.errorCount / this.totalRequests; }
  toJSON(): Record<string, unknown> {
    return {
      totalRequests: this.totalRequests, successCount: this.successCount, errorCount: this.errorCount,
      slowRequestCount: this.slowRequestCount, errorRate: this.errorRate, avgLatencyMs: this.avgLatencyMs,
      p95LatencyMs: this.p95LatencyMs, lastLatencyMs: this.lastLatencyMs,
      recentLatenciesMs: [...this.recentLatenciesMs], recentAnomalies: this.recentAnomalies.map((a) => a.toJSON()),
    };
  }
}

export class VenirePerformanceDiagnosticItem {
  constructor(
    readonly id: string, readonly severity: VenirePerformanceSeverity, readonly category: VenirePerformanceCategory,
    readonly metricBadge: string, readonly titleZh: string, readonly titleEn: string,
    readonly descriptionZh: string, readonly descriptionEn: string, readonly suggestionZh: string,
    readonly suggestionEn: string, readonly quickAction: VenirePerformanceQuickAction | null = null,
  ) {}
  toJSON(): Record<string, unknown> {
    return {
      id: this.id, severity: this.severity, category: this.category, metricBadge: this.metricBadge,
      titleZh: this.titleZh, titleEn: this.titleEn, descriptionZh: this.descriptionZh,
      descriptionEn: this.descriptionEn, suggestionZh: this.suggestionZh, suggestionEn: this.suggestionEn,
      quickAction: this.quickAction,
    };
  }
}

export class VenirePerformanceSnapshot {
  constructor(
    readonly healthScore: number, readonly overallSeverity: VenirePerformanceSeverity,
    readonly sampledAt: Date, readonly uptimeMs: number,
    readonly frame: VenireFrameMetricsSnapshot, readonly memory: VenireMemoryMetricsSnapshot,
    readonly network: VenireNetworkMetricsSnapshot, readonly diagnostics: readonly VenirePerformanceDiagnosticItem[],
  ) {}
  get warningOrCriticalCount(): number {
    return this.diagnostics.filter((d) => d.severity === VenirePerformanceSeverity.warning || d.severity === VenirePerformanceSeverity.critical).length;
  }
  toJSON(): Record<string, unknown> {
    return {
      healthScore: this.healthScore, overallSeverity: this.overallSeverity, sampledAt: this.sampledAt.toISOString(),
      uptimeMs: this.uptimeMs, warningOrCriticalCount: this.warningOrCriticalCount,
      frame: this.frame.toJSON(), memory: this.memory.toJSON(), network: this.network.toJSON(),
      diagnostics: this.diagnostics.map((d) => d.toJSON()),
    };
  }
  serialize(): string { return JSON.stringify(this.toJSON()); }
}

export function formatVenirePerfBytes(bytes: number): string {
  if (bytes < 0) return 'N/A';
  if (bytes < 1024) return `${bytes} B`;
  const kb = 1024, mb = 1024 * 1024, gb = 1024 * 1024 * 1024;
  if (bytes >= gb) return `${(bytes / gb).toFixed(2)} GB`;
  if (bytes >= mb) return `${(bytes / mb).toFixed(1)} MB`;
  return `${(bytes / kb).toFixed(1)} KB`;
}

export type VenireRustLogFetcher = () => Promise<VenireLogEntry[]>;
export type VenireRustLogClearer = () => Promise<void>;
export type VenireRustMetricsProvider = () => Promise<VenireRustEngineMetrics>;
export interface VenireHostMemoryAdapter {
  readProcessRss(): { currentRssBytes: number; maxRssBytes: number };
  readImageCache(): { currentBytes: number; maxBytes: number; currentCount: number; maxCount: number; liveCount: number; pendingCount: number };
  clearImageCache(): number;
}

export class VenireLogHub {
  static readonly maxEntries = 600;
  private static readonly _maxPersistedRustIds = 2000;
  static readonly instance = new VenireLogHub();
  private readonly _flutterEntries = new VenireRingBuffer<VenireLogEntry>(VenireLogHub.maxEntries);
  private _rustEntries: readonly VenireLogEntry[] = [];
  readonly entries = new VenireNotifier<readonly VenireLogEntry[]>([]);
  private _rustFetcher: VenireRustLogFetcher | null = null;
  private _rustClearer: VenireRustLogClearer | null = null;
  private _persistence: VenireLogPersistence | null = null;
  private readonly _persistedRustIdOrder = new VenireRingBuffer<string>(VenireLogHub._maxPersistedRustIds);
  private readonly _persistedRustIdSet = new Set<string>();
  private _dirty = false;
  private _appName = 'Venire';
  private _seq = 0;
  private constructor() {}
  get appName(): string { return this._appName; }
  get activeLogFilePath(): string | null { return this._persistence?.filePath ?? null; }
  enablePersistence(options?: { appName?: string; buildConfig?: VenireBuildConfig; logDirectory?: string; maxSessionFiles?: number; adapter?: VenireLogStorageAdapter }): string {
    if (options?.appName?.trim()) this._appName = options.appName.trim();
    this._persistence?.close();
    this._persistence = VenireLogPersistence.open({ appName: this._appName, buildConfig: options?.buildConfig, logDirectory: options?.logDirectory, maxSessionFiles: options?.maxSessionFiles, adapter: options?.adapter });
    return this._persistence.filePath;
  }
  disablePersistence(): void { this._persistence?.close(); this._persistence = null; }
  registerRustLogProvider(fetcher: VenireRustLogFetcher, clearer?: VenireRustLogClearer): void { this._rustFetcher = fetcher; this._rustClearer = clearer ?? null; }
  currentEntries(): readonly VenireLogEntry[] { if (this._dirty) this._publishMerged(true); return this.entries.value; }
  record(message: string, options?: { level?: VenireLogLevel; source?: VenireLogSource; tag?: string; durationMs?: number | null }): VenireLogEntry {
    const entry = new VenireLogEntry({ id: `fl_${++this._seq}`, timestamp: new Date(), level: options?.level ?? VenireLogLevel.info, source: options?.source ?? VenireLogSource.flutter, tag: options?.tag ?? 'app', message: VenireLogSanitizer.sanitize(message), durationMs: options?.durationMs ?? null });
    this._pushFlutterEntry(entry);
    return entry;
  }
  recordError(error: unknown, stackTrace?: string | null, options?: { message?: string; tag?: string; source?: VenireLogSource }): VenireLogEntry {
    const rawErr = error instanceof Error ? error.message : String(error);
    const rawStack = stackTrace ?? (error instanceof Error ? error.stack ?? null : null);
    const entry = new VenireLogEntry({
      id: `fl_${++this._seq}`, timestamp: new Date(), level: VenireLogLevel.error, source: options?.source ?? VenireLogSource.flutter,
      tag: options?.tag ?? 'error', message: VenireLogSanitizer.sanitize(options?.message ?? 'Operation failed'),
      error: VenireLogSanitizer.sanitize(rawErr), stackTrace: rawStack == null ? null : VenireLogSanitizer.sanitize(rawStack, 6000),
    });
    this._pushFlutterEntry(entry);
    return entry;
  }
  recordRpc(params: { method: string; durationMs: number; ok: boolean; errorCode?: string | null; errorMessage?: string | null }): VenireLogEntry {
    const level = !params.ok ? VenireLogLevel.error : params.durationMs >= 1500 ? VenireLogLevel.warn : VenireLogLevel.info;
    const detail = params.ok ? `${params.method} ok` : `${params.method} failed [${params.errorCode ?? 'ERROR'}]: ${params.errorMessage ?? 'unknown'}`;
    const entry = new VenireLogEntry({ id: `rpc_${++this._seq}`, timestamp: new Date(), level, source: VenireLogSource.rpc, tag: params.method, message: VenireLogSanitizer.sanitize(detail), error: params.ok ? null : VenireLogSanitizer.sanitize(params.errorMessage ?? ''), durationMs: params.durationMs });
    this._pushFlutterEntry(entry);
    return entry;
  }
  async syncRustLogs(): Promise<number> {
    if (!this._rustFetcher) { if (this._dirty) this._publishMerged(true); return this._rustEntries.length; }
    try {
      const fetched = await this._rustFetcher();
      this._rustEntries = Object.freeze([...fetched]);
      this._persistNewRustEntries(fetched);
      this._publishMerged(true);
    } catch (error) {
      this.record(`Sync Rust logs failed: ${String(error)}`, { level: VenireLogLevel.warn, source: VenireLogSource.system, tag: 'rust.sync' });
    }
    return this._rustEntries.length;
  }
  async clearAll(): Promise<void> { this._flutterEntries.clear(); this._rustEntries = []; this._publishMerged(true); try { await this._rustClearer?.(); } catch { /* noop */ } }
  serializeSnapshot(): string {
    return JSON.stringify({ appName: this._appName, activeLogFilePath: this.activeLogFilePath, entries: this.currentEntries().map((e) => e.toJSON()) });
  }
  buildFeedbackBundle(options?: {
    title?: string; error?: unknown; stackTrace?: string | null; recentLogCount?: number;
    perfSnapshot?: VenirePerformanceSnapshot | null; screenshotPath?: string | null; extraContext?: Record<string, string>;
  }): string {
    const lines = [`# ${this._appName} Bug 反馈与诊断包`, `- 时间: ${new Date().toISOString()}`, `- 构建模式: ${currentVenireBuildConfig()}`];
    if (options?.screenshotPath) lines.push(`- 截图文件: \`${options.screenshotPath}\``);
    if (options?.extraContext) for (const [k, v] of Object.entries(options.extraContext)) lines.push(`- ${k}: ${v}`);
    if (options?.title || options?.error != null) {
      lines.push('', '## 触发错误', `- 标题: ${options.title ?? '未命名异常'}`);
      if (options.error != null) lines.push(`- 详情: ${VenireLogSanitizer.sanitize(String(options.error))}`);
      const stack = options.stackTrace ?? (options.error instanceof Error ? options.error.stack : null);
      if (stack && stack.trim().length > 0) lines.push('```', VenireLogSanitizer.sanitize(stack, 3500), '```');
    }
    const perf = options?.perfSnapshot;
    if (perf) {
      lines.push(
        '', '## 性能快照',
        `- 健康评分: ${perf.healthScore}/100 (${perf.overallSeverity}) · FPS: ${perf.frame.hasSamples ? perf.frame.currentFps.toFixed(1) : 'N/A'} · P95 帧耗时: ${perf.frame.p95TotalMs.toFixed(1)} ms`,
        `- 进程 RSS: ${formatVenirePerfBytes(perf.memory.processRssBytes)} (峰值 ${formatVenirePerfBytes(perf.memory.maxRssBytes)}) · ImageCache: ${formatVenirePerfBytes(perf.memory.imageCacheCurrentBytes)}/${formatVenirePerfBytes(perf.memory.imageCacheMaxBytes)}`,
        `- 网络/RPC: 共 ${perf.network.totalRequests} 次 (失败 ${perf.network.errorCount} / 慢请求 ${perf.network.slowRequestCount} / P95 ${perf.network.p95LatencyMs.toFixed(0)} ms)`,
      );
    }
    const merged = this.currentEntries();
    const tail = merged.length > (options?.recentLogCount ?? 80) ? merged.slice(merged.length - (options?.recentLogCount ?? 80)) : merged;
    lines.push('', `## 最近 Rust + Flutter 日志 (${tail.length}/${merged.length})`, '```', tail.length === 0 ? '(暂无日志)' : tail.map((e) => e.toCompactLine()).join('\n'), '```');
    return lines.join('\n');
  }
  private _pushFlutterEntry(entry: VenireLogEntry): void {
    this._flutterEntries.push(entry);
    this._persistence?.writeEntry(entry);
    this._dirty = true;
    if (this.entries.hasListeners) this._publishMerged(true);
  }
  private _persistNewRustEntries(fetched: VenireLogEntry[]): void {
    if (!this._persistence) return;
    for (const entry of fetched) {
      if (this._persistedRustIdSet.has(entry.id)) continue;
      if (this._persistedRustIdOrder.length >= VenireLogHub._maxPersistedRustIds) {
        const oldest = this._persistedRustIdOrder.toArray()[0];
        if (oldest !== undefined) this._persistedRustIdSet.delete(oldest);
      }
      this._persistedRustIdOrder.push(entry.id); this._persistedRustIdSet.add(entry.id); this._persistence.writeEntry(entry);
    }
  }
  private _publishMerged(force = false): void {
    if (!force && !this._dirty) return;
    this._dirty = false;
    const combined = [...this._flutterEntries.toArray(), ...this._rustEntries].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
    this.entries.value = Object.freeze(combined.length > VenireLogHub.maxEntries ? combined.slice(combined.length - VenireLogHub.maxEntries) : combined);
  }
}

export class VenirePerformanceMonitor {
  private static readonly _maxFrameWindow = 120;
  private static readonly _maxChartHistory = 60;
  private static readonly _maxNetworkWindow = 80;
  private static readonly _maxNetworkHistory = 40;
  private static readonly _maxAnomalies = 12;
  private static readonly _jankThresholdMs = 16.67;
  private static readonly _severeJankThresholdMs = 33.33;
  private static readonly _slowRequestThresholdMs = 1500;
  static readonly instance = new VenirePerformanceMonitor();
  private readonly _startedAtMs = Date.now();
  readonly snapshot = new VenireNotifier<VenirePerformanceSnapshot>(new VenirePerformanceSnapshot(100, VenirePerformanceSeverity.healthy, new Date(), 0, VenireFrameMetricsSnapshot.empty, VenireMemoryMetricsSnapshot.empty, VenireNetworkMetricsSnapshot.empty, []));
  readonly paused = new VenireNotifier<boolean>(false);
  private _rustProvider: VenireRustMetricsProvider | null = null;
  private _hostMemory: VenireHostMemoryAdapter | null = null;
  private _samplingInFlight = false;
  private readonly _buildMs = new VenireRingBuffer<number>(VenirePerformanceMonitor._maxFrameWindow);
  private readonly _rasterMs = new VenireRingBuffer<number>(VenirePerformanceMonitor._maxFrameWindow);
  private readonly _totalMs = new VenireRingBuffer<number>(VenirePerformanceMonitor._maxFrameWindow);
  private readonly _fpsHistory = new VenireRingBuffer<number>(VenirePerformanceMonitor._maxChartHistory);
  private readonly _frameTimeHistoryMs = new VenireRingBuffer<number>(VenirePerformanceMonitor._maxChartHistory);
  private _totalSampledFrames = 0; private _jankFrameCount = 0; private _severeJankCount = 0; private _worstFrameMs = 0; private _recentFps = 0;
  private readonly _rssHistoryMb = new VenireRingBuffer<number>(VenirePerformanceMonitor._maxChartHistory);
  private _rustEngine = VenireRustEngineMetrics.unavailable;
  private readonly _networkLatencyWindow = new VenireRingBuffer<number>(VenirePerformanceMonitor._maxNetworkWindow);
  private readonly _networkChartHistory = new VenireRingBuffer<number>(VenirePerformanceMonitor._maxNetworkHistory);
  private readonly _networkAnomalies = new VenireRingBuffer<VenireNetworkAnomalyRecord>(VenirePerformanceMonitor._maxAnomalies);
  private _totalRequests = 0; private _successCount = 0; private _errorCount = 0; private _slowRequestCount = 0; private _lastLatencyMs = 0;
  private constructor() {}
  registerRustMetricsProvider(provider: VenireRustMetricsProvider): void { this._rustProvider = provider; }
  registerHostMemoryAdapter(adapter: VenireHostMemoryAdapter): void { this._hostMemory = adapter; }
  setPaused(value: boolean): void { this.paused.value = value; }
  recordFrameTiming(buildMs: number, rasterMs: number, totalMs: number): void {
    this._buildMs.push(buildMs); this._rasterMs.push(rasterMs); this._totalMs.push(totalMs); this._totalSampledFrames++;
    if (totalMs > VenirePerformanceMonitor._jankThresholdMs) this._jankFrameCount++;
    if (totalMs > VenirePerformanceMonitor._severeJankThresholdMs) this._severeJankCount++;
    if (totalMs > this._worstFrameMs) this._worstFrameMs = totalMs;
    if (totalMs > 0) { const f = clamp(1000 / totalMs, 1, 120); this._recentFps = this._recentFps === 0 ? f : this._recentFps * 0.7 + f * 0.3; }
  }
  recordNetworkRequest(params: { target: string; method: string; durationMs: number; isError?: boolean; statusLabel?: string | null }): void {
    const safeMs = params.durationMs < 0 ? 0 : params.durationMs;
    const isErr = params.isError ?? false;
    this._totalRequests++; if (isErr) this._errorCount++; else this._successCount++;
    if (safeMs >= VenirePerformanceMonitor._slowRequestThresholdMs) this._slowRequestCount++;
    this._lastLatencyMs = safeMs; this._networkLatencyWindow.push(safeMs); this._networkChartHistory.push(safeMs);
    if (isErr || safeMs >= VenirePerformanceMonitor._slowRequestThresholdMs) {
      this._networkAnomalies.push(new VenireNetworkAnomalyRecord(params.target, params.method.toUpperCase(), safeMs, isErr, new Date(), params.statusLabel ?? null));
    }
  }
  async sampleNow(): Promise<VenirePerformanceSnapshot> {
    if (this._samplingInFlight) return this.snapshot.value;
    this._samplingInFlight = true;
    try {
      const rss = this._hostMemory?.readProcessRss() ?? { currentRssBytes: 0, maxRssBytes: 0 };
      const cache = this._hostMemory?.readImageCache() ?? { currentBytes: 0, maxBytes: 0, currentCount: 0, maxCount: 0, liveCount: 0, pendingCount: 0 };
      if (rss.currentRssBytes > 0) this._rssHistoryMb.push(rss.currentRssBytes / (1024 * 1024));
      const totalArr = this._totalMs.toArray(); const avgTotal = average(totalArr);
      const effectiveFps = this._recentFps > 0 ? this._recentFps : avgTotal > 0 ? clamp(1000 / avgTotal, 1, 120) : 60;
      if (this._totalSampledFrames > 0) { this._fpsHistory.push(effectiveFps); this._frameTimeHistoryMs.push(avgTotal); }
      if (this._rustProvider) { try { this._rustEngine = await this._rustProvider(); } catch { this._rustEngine = VenireRustEngineMetrics.unavailable; } }
      const frame = new VenireFrameMetricsSnapshot({ currentFps: this._totalSampledFrames > 0 ? effectiveFps : 0, avgBuildMs: average(this._buildMs.toArray()), avgRasterMs: average(this._rasterMs.toArray()), avgTotalMs: avgTotal, p95TotalMs: percentile(totalArr, 0.95), worstFrameMs: this._worstFrameMs, totalSampledFrames: this._totalSampledFrames, jankFrameCount: this._jankFrameCount, severeJankCount: this._severeJankCount, fpsHistory: this._fpsHistory.toArray(), frameTimeHistoryMs: this._frameTimeHistoryMs.toArray() });
      const memory = new VenireMemoryMetricsSnapshot({ processRssBytes: rss.currentRssBytes, maxRssBytes: rss.maxRssBytes, imageCacheCurrentBytes: cache.currentBytes, imageCacheMaxBytes: cache.maxBytes, imageCacheCount: cache.currentCount, imageCacheMaxCount: cache.maxCount, liveImageCount: cache.liveCount, pendingImageCount: cache.pendingCount, rustEngine: this._rustEngine, rssHistoryMb: this._rssHistoryMb.toArray() });
      const latArr = this._networkLatencyWindow.toArray();
      const network = new VenireNetworkMetricsSnapshot({ totalRequests: this._totalRequests, successCount: this._successCount, errorCount: this._errorCount, slowRequestCount: this._slowRequestCount, avgLatencyMs: average(latArr), p95LatencyMs: percentile(latArr, 0.95), lastLatencyMs: this._lastLatencyMs, recentLatenciesMs: this._networkChartHistory.toArray(), recentAnomalies: [...this._networkAnomalies.toArray()].reverse() });
      const { score, severity, items } = this._analyze(frame, memory, network);
      const next = new VenirePerformanceSnapshot(score, severity, new Date(), Date.now() - this._startedAtMs, frame, memory, network, items);
      this.snapshot.value = next;
      return next;
    } finally { this._samplingInFlight = false; }
  }
  async clearMemoryImageCache(): Promise<number> { const freed = this._hostMemory?.clearImageCache() ?? 0; await this.sampleNow(); return freed; }
  async resetSessionMetrics(): Promise<void> {
    this._buildMs.clear(); this._rasterMs.clear(); this._totalMs.clear(); this._fpsHistory.clear(); this._frameTimeHistoryMs.clear();
    this._totalSampledFrames = 0; this._jankFrameCount = 0; this._severeJankCount = 0; this._worstFrameMs = 0; this._recentFps = 0;
    this._networkLatencyWindow.clear(); this._networkChartHistory.clear(); this._networkAnomalies.clear();
    this._totalRequests = 0; this._successCount = 0; this._errorCount = 0; this._slowRequestCount = 0; this._lastLatencyMs = 0;
    await this.sampleNow();
  }
  private _analyze(frame: VenireFrameMetricsSnapshot, memory: VenireMemoryMetricsSnapshot, network: VenireNetworkMetricsSnapshot): { score: number; severity: VenirePerformanceSeverity; items: VenirePerformanceDiagnosticItem[] } {
    let score = 100; const items: VenirePerformanceDiagnosticItem[] = [];
    if (frame.hasSamples && frame.jankRate >= 0.15) {
      const critical = frame.jankRate >= 0.30; score -= critical ? 28 : 14;
      items.push(new VenirePerformanceDiagnosticItem('frame_jank', critical ? VenirePerformanceSeverity.critical : VenirePerformanceSeverity.warning, VenirePerformanceCategory.frame, `${(frame.jankRate * 100).toFixed(1)}% jank`, critical ? '渲染掉帧偏高' : '存在轻微掉帧', critical ? 'High Frame Jank' : 'Mild Frame Jank', `P95 帧耗时 ${frame.p95TotalMs.toFixed(1)} ms，峰值 ${frame.worstFrameMs.toFixed(1)} ms。`, `P95 frame ${frame.p95TotalMs.toFixed(1)} ms, worst ${frame.worstFrameMs.toFixed(1)} ms.`, '可在性能档位切换为 60Hz 省电模式，或清理图片内存缓存降低解码压力。', 'Switch to 60Hz efficient mode or clear image cache.', VenirePerformanceQuickAction.clearImageCache));
    }
    if (memory.imageCacheBytesRatio >= 0.85) {
      score -= 12;
      items.push(new VenirePerformanceDiagnosticItem('image_cache_high', VenirePerformanceSeverity.warning, VenirePerformanceCategory.imageCache, `${(memory.imageCacheBytesRatio * 100).toFixed(0)}%`, '图片内存缓存接近上限', 'ImageCache Near Limit', `已用 ${formatVenirePerfBytes(memory.imageCacheCurrentBytes)} / ${formatVenirePerfBytes(memory.imageCacheMaxBytes)}。`, `Using ${formatVenirePerfBytes(memory.imageCacheCurrentBytes)} / ${formatVenirePerfBytes(memory.imageCacheMaxBytes)}.`, '点击下方按钮可立即释放图片内存缓存。', 'Tap below to release in-memory image cache.', VenirePerformanceQuickAction.clearImageCache));
    }
    const rssMb = memory.processRssBytes / (1024 * 1024); const rssWarnMb = 1200;
    if (rssMb >= rssWarnMb) {
      const critical = rssMb >= rssWarnMb * 1.4; score -= critical ? 25 : 12;
      items.push(new VenirePerformanceDiagnosticItem('rss_high', critical ? VenirePerformanceSeverity.critical : VenirePerformanceSeverity.warning, VenirePerformanceCategory.memory, formatVenirePerfBytes(memory.processRssBytes), '进程内存占用偏高', 'High Process Memory (RSS)', `当前常驻内存 ${formatVenirePerfBytes(memory.processRssBytes)}，峰值 ${formatVenirePerfBytes(memory.maxRssBytes)}。`, `Current RSS ${formatVenirePerfBytes(memory.processRssBytes)}, peak ${formatVenirePerfBytes(memory.maxRssBytes)}.`, '建议清理图片内存缓存，或在遇到持续上涨时一键复制诊断包反馈。', 'Clear image cache or copy a diagnostic bundle if RSS keeps growing.', VenirePerformanceQuickAction.clearImageCache));
    }
    if (network.totalRequests >= 4 && network.errorRate >= 0.15) {
      const critical = network.errorRate >= 0.35; score -= critical ? 25 : 14;
      items.push(new VenirePerformanceDiagnosticItem('network_errors', critical ? VenirePerformanceSeverity.critical : VenirePerformanceSeverity.warning, VenirePerformanceCategory.network, `${network.errorCount}/${network.totalRequests} ERR`, 'RPC / 网络请求错误率偏高', 'Elevated RPC / Network Errors', `最近 ${network.totalRequests} 次调用中失败 ${network.errorCount} 次，慢请求 ${network.slowRequestCount} 次。`, `${network.errorCount} failed and ${network.slowRequestCount} slow out of ${network.totalRequests} requests.`, '请切换到「Rust + Flutter 日志」查看具体报错，并一键复制反馈。', 'Switch to Rust + Flutter Logs to inspect errors and copy feedback.', VenirePerformanceQuickAction.syncRustLogs));
    }
    if (items.length === 0) {
      items.push(new VenirePerformanceDiagnosticItem('healthy', VenirePerformanceSeverity.healthy, VenirePerformanceCategory.frame, 'OK', '运行状态健康', 'Running Healthy', '帧率、进程内存、图片缓存与 Rust/RPC 通道均处于健康区间。', 'Frame rate, memory, image cache, and Rust/RPC channels are healthy.', '如遇偶发问题，可随时导出诊断包留存现场。', 'Export a diagnostic bundle anytime if you hit an issue.'));
    }
    const clamped = clamp(score, 0, 100);
    const severity = clamped >= 85 ? VenirePerformanceSeverity.healthy : clamped >= 65 ? VenirePerformanceSeverity.warning : VenirePerformanceSeverity.critical;
    return { score: clamped, severity, items };
  }
}

export interface VenireFeatureFaultState { readonly id: string; readonly quarantined: boolean; readonly generation: number; readonly lastError: string | null; }
class FeatureFaultSlot {
  quarantined = false; generation = 0; lastError: string | null = null;
  readonly listeners = new Set<(state: VenireFeatureFaultState) => void>();
  toState(id: string): VenireFeatureFaultState { return { id, quarantined: this.quarantined, generation: this.generation, lastError: this.lastError }; }
}
export class VenireFeatureFaultRegistry {
  static readonly shared = new VenireFeatureFaultRegistry();
  private readonly _slots = new Map<string, FeatureFaultSlot>();
  private _slot(id: string): FeatureFaultSlot {
    let slot = this._slots.get(id);
    if (!slot) { slot = new FeatureFaultSlot(); this._slots.set(id, slot); }
    return slot;
  }
  isQuarantined(id: string): boolean { return this._slots.get(id)?.quarantined ?? false; }
  generationOf(id: string): number { return this._slots.get(id)?.generation ?? 0; }
  trip(id: string, error?: unknown, stackTrace?: string | null): boolean {
    const slot = this._slot(id); if (slot.quarantined) return false;
    slot.quarantined = true; slot.lastError = error == null ? null : VenireLogSanitizer.sanitize(String(error));
    VenireLogHub.instance.recordError(error ?? id, stackTrace, { tag: 'feature.quarantine', message: id });
    const state = slot.toState(id); for (const l of slot.listeners) l(state);
    return true;
  }
  retry(id: string): boolean {
    const slot = this._slots.get(id); if (!slot || !slot.quarantined) return false;
    slot.generation++; slot.quarantined = false; slot.lastError = null;
    const state = slot.toState(id); for (const l of slot.listeners) l(state);
    return true;
  }
  subscribe(id: string, listener: (state: VenireFeatureFaultState) => void): () => void {
    const slot = this._slot(id); slot.listeners.add(listener);
    return () => { slot.listeners.delete(listener); };
  }
  guard<T extends unknown[]>(id: string, action: (...args: T) => void): (...args: T) => void {
    const expectedGen = this.generationOf(id);
    return (...args: T) => { if (this.generationOf(id) !== expectedGen || this.isQuarantined(id)) return; try { action(...args); } catch (err) { this.trip(id, err); } };
  }
  guardAsync<T extends unknown[]>(id: string, action: (...args: T) => Promise<void>): (...args: T) => Promise<void> {
    const expectedGen = this.generationOf(id);
    return async (...args: T) => { if (this.generationOf(id) !== expectedGen || this.isQuarantined(id)) return; try { await action(...args); } catch (err) { this.trip(id, err); } };
  }
  snapshot(): VenireFeatureFaultState[] { return Array.from(this._slots.entries()).map(([id, slot]) => slot.toState(id)); }
  serializeSnapshot(): string { return JSON.stringify(this.snapshot()); }
}
