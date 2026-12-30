/**
 * 1:1 Flutter -> NSH parity port of `flutter/packages/venire_media_player/lib/src/fushi/`:
 * - `fushi_desktop_player.dart` (`FushiDesktopPlayer`, `FushiDesktopOpenException`)
 * - `fushi_host_transport.dart` (`FushiHostVideoTransport`, `FushiExtractedMediaBackend`, `FushiHostMediaAdapter`)
 */
import {
  FushiMediaAdapter, MediaBackendCapabilities, MediaResumeMode,
  RelativeSeekOutcome, VideoAbLoop, VideoChapter, VideoEnginePhase, VideoFilterState,
  VideoMediaTrack, VideoMetadata, VideoOpenOptions, VideoSubtitleStyle,
  type MediaStreamLike, type VideoTransport,
} from "./media_player_contracts_parity";
import {
  classifyMpvNetworkFailure, isFatalMpvHttpStatus, isMpvNetworkUri,
} from "./media_player_mpv_transport_parity";
import {
  detectUntransferableSource, untransferableReasonMessage,
} from "./media_player_web_source_parity";

export class ParityChannel<T> implements MediaStreamLike<T> {
  private readonly _listeners = new Set<(value: T) => void>();
  private _closed = false;
  get isClosed(): boolean { return this._closed; }
  add(value: T): void { if (!this._closed) for (const fn of [...this._listeners]) fn(value); }
  subscribe(listener: (value: T) => void): { unsubscribe(): void } {
    if (this._closed) return { unsubscribe() {} };
    this._listeners.add(listener);
    return { unsubscribe: () => { this._listeners.delete(listener); } };
  }
  close(): void { this._closed = true; this._listeners.clear(); }
}

export class ParityValueNotifier<T> {
  private _value: T;
  private readonly _listeners = new Set<() => void>();
  private _disposed = false;
  constructor(initial: T) { this._value = initial; }
  get value(): T { return this._value; }
  set value(next: T) {
    if (this._disposed || Object.is(this._value, next)) return;
    this._value = next;
    for (const fn of [...this._listeners]) fn();
  }
  addListener(listener: () => void): void { if (!this._disposed) this._listeners.add(listener); }
  removeListener(listener: () => void): void { this._listeners.delete(listener); }
  dispose(): void { this._disposed = true; this._listeners.clear(); }
}

export const clampParityNum = (v: number, lo: number, hi: number): number => Math.min(Math.max(v, lo), hi);

const isDesktopHost = (platform?: string): boolean => {
  const p = platform ?? (globalThis as { process?: { platform?: string } }).process?.platform ?? "";
  return p === "darwin" || p === "win32" || p === "linux" || p === "macos" || p === "windows";
};
const tryParseUrl = (raw: string): URL | null => { try { return new URL(raw); } catch { return null; } };

// ---------------------------------------------------------------------------
// 1. fushi/fushi_desktop_player.dart
// ---------------------------------------------------------------------------

export type FushiCliRunner = (
  args: readonly string[],
  opts: { environment?: Readonly<Record<string, string>> },
) => Promise<{ exitCode: number; stdout: string; stderr?: string }>;

export interface FushiDesktopPlayerOptions {
  readonly environment?: Readonly<Record<string, string>>;
  readonly platform?: string;
  readonly runCli?: FushiCliRunner;
  readonly fileExists?: (path: string) => Promise<boolean> | boolean;
}

export class FushiDesktopOpenException extends Error {
  readonly unsupportedHeaders: boolean;
  constructor(opts: { unsupportedHeaders?: boolean; message?: string } = {}) {
    super(opts.message ?? (opts.unsupportedHeaders ? "Unsupported HTTP headers for Fushi desktop player" : "Failed to open media in Fushi desktop player"));
    this.name = "FushiDesktopOpenException";
    this.unsupportedHeaders = opts.unsupportedHeaders ?? false;
  }
}

export class FushiDesktopPlayer {
  readonly environment?: Readonly<Record<string, string>>;
  private readonly _platform?: string;
  private readonly _runCli?: FushiCliRunner;
  private readonly _fileExists?: (path: string) => Promise<boolean> | boolean;

  constructor(opts: FushiDesktopPlayerOptions = {}) {
    this.environment = opts.environment;
    this._platform = opts.platform;
    this._runCli = opts.runCli;
    this._fileExists = opts.fileExists;
  }

  get isSupported(): boolean { return isDesktopHost(this._platform); }

  async open(params: { source: string; position: number | null; headers?: Readonly<Record<string, string>> }): Promise<void> {
    if (!this.isSupported) throw new FushiDesktopOpenException();
    const { source, position, headers = {} } = params;
    const uri = tryParseUrl(source);
    const isHttp = uri != null && (uri.protocol === "http:" || uri.protocol === "https:") && uri.host.length > 0;
    const normalized: Record<string, string> = {};
    for (const [k, v] of Object.entries(headers)) normalized[k.toLowerCase()] = v;
    for (const key of Object.keys(normalized)) {
      if (!isHttp || (key !== "referer" && key !== "user-agent")) {
        throw new FushiDesktopOpenException({ unsupportedHeaders: true });
      }
    }
    let key: string | null = null;
    if (isHttp) {
      const cmd = ["url", "import"];
      if (normalized["referer"]) cmd.push(`--referer=${normalized["referer"]}`);
      if (normalized["user-agent"]) cmd.push(`--user-agent=${normalized["user-agent"]}`);
      cmd.push("--", source);
      const res = await this._command(cmd);
      key = typeof res["key"] === "string" ? res["key"] : null;
    } else {
      const schemeMatch = /^([a-zA-Z][a-zA-Z0-9+.-]*):/.exec(source);
      const isWinDrive = (this._platform === "win32" || this._platform === "windows") && schemeMatch?.[1]?.length === 1;
      if (schemeMatch && schemeMatch[1].toLowerCase() !== "file" && !isWinDrive) {
        throw new FushiDesktopOpenException();
      }
      const filePath = uri?.protocol === "file:" ? decodeURIComponent(uri.pathname) : source;
      if (this._fileExists && !(await this._fileExists(filePath))) throw new FushiDesktopOpenException();
      const res = await this._command(["library", "import", "--kind=video", "--", filePath]);
      const results = res["results"];
      if (Array.isArray(results) && results.length === 1) {
        const keys = (results[0] as Record<string, unknown> | null)?.["keys"];
        if (Array.isArray(keys) && keys.length === 1 && typeof keys[0] === "string") key = keys[0];
      }
    }
    if (!key || !key.startsWith("video:")) throw new FushiDesktopOpenException();
    const openCmd = ["library", "open"];
    if (position != null && position >= 0) openCmd.push(`--at=${(position / 1000).toFixed(3)}`);
    openCmd.push("--", key);
    const opened = await this._command(openCmd);
    if (opened["opened"] !== true || opened["key"] !== key) throw new FushiDesktopOpenException();
  }

  private async _command(command: readonly string[]): Promise<Record<string, unknown>> {
    if (!this._runCli) throw new FushiDesktopOpenException({ message: "No Fushi CLI runner configured" });
    const res = await this._runCli(["--json", "--timeout=20", ...command], { environment: this.environment });
    if (res.exitCode !== 0) throw new FushiDesktopOpenException();
    try {
      const parsed: unknown = JSON.parse(res.stdout);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed as Record<string, unknown>;
    } catch {
      throw new FushiDesktopOpenException();
    }
    throw new FushiDesktopOpenException();
  }
}

// ---------------------------------------------------------------------------
// 2. fushi/fushi_host_transport.dart
// ---------------------------------------------------------------------------

export interface FushiTrackSelection { readonly id: string; readonly title?: string | null; readonly language?: string | null; readonly external?: boolean; }
export interface FushiChapterEntry { readonly index: number; readonly title: string; readonly start: number; }
export interface FushiRawTrackEntry { readonly id: string; readonly title: string; readonly language?: string | null; readonly external?: boolean; readonly selected?: boolean; }
export interface FushiPlayerStreamLike {
  readonly buffering?: MediaStreamLike<boolean>;
  readonly buffer?: MediaStreamLike<number>;
  readonly log?: MediaStreamLike<{ text: string }>;
}
export interface FushiVideoControllerLike { readonly player?: { readonly stream: FushiPlayerStreamLike } }

export interface FushiVideoControllerPort {
  readonly isPlaying: boolean;
  readonly positionMs: number | null;
  readonly durationMs: number | null;
  addListener(listener: () => void): void;
  removeListener(listener: () => void): void;
  readVideoController?: () => FushiVideoControllerLike | null;
  readFailureReason?: () => string | null;
  readCompleted?: () => boolean;
  readWidth?: () => number;
  readHeight?: () => number;
  readFrameRate?: () => number | null;
  readBitrateKbps?: () => number | null;
  readVideoCodec?: () => string | null;
  readAudioCodec?: () => string | null;
  readRotate?: () => number | null;
  readChapters?: () => readonly FushiChapterEntry[];
  readSubtitleTracks?: () => readonly FushiRawTrackEntry[];
  readAudioTracks?: () => readonly FushiRawTrackEntry[];
  onOpen(uri: string, opts: { resumeAt?: number | null; autoplay?: boolean; hardwareDecode?: boolean; deinterlace?: boolean; headers?: Readonly<Record<string, string>> }): Promise<void>;
  onClose(): Promise<void>;
  onPlay(): Promise<void>;
  onPause(): Promise<void>;
  onSeekMs(ms: number): Promise<void>;
  onStepFrame?: (direction: number) => Promise<void>;
  onJumpChapter?: (direction: number) => Promise<void>;
  onSeekToChapter?: (index: number) => Promise<void>;
  onSetSpeed?: (rate: number) => Promise<void>;
  onSetVolume?: (percent: number) => Promise<void>;
  onSetMuted?: (muted: boolean) => Promise<void>;
  onSetLoopFile?: (enabled: boolean) => Promise<void>;
  onSetAbLoop?: (a: number | null | undefined, b: number | null | undefined) => Promise<void>;
  onSetFilter?: (args: { brightness: number; contrast: number; saturation: number }) => Promise<void>;
  onSetSubtitleStyle?: (args: { sizeEm: number; colorHex: string; backgroundOpacityPercent: number; bottomPercent: number }) => Promise<void>;
  onSetSubtitleDelayMs?: (delayMs: number) => Promise<void>;
  onSelectSubtitleTrack?: (track: FushiTrackSelection) => Promise<void>;
  onSelectAudioTrack?: (track: FushiTrackSelection) => Promise<void>;
  onAddSubtitleFile?: (path: string) => Promise<void>;
  onSetVideoEnabled?: (enabled: boolean) => Promise<void>;
  onScreenshotBytes?: () => Promise<Uint8Array | null>;
  onWriteFile?: (path: string, bytes: Uint8Array) => Promise<void>;
  onAvDriftMs?: () => Promise<number>;
}

export class FushiStandaloneMpvOptions {
  readonly hardwareDecode: boolean;
  readonly deinterlace: boolean;
  constructor(init: Partial<FushiStandaloneMpvOptions> = {}) {
    this.hardwareDecode = init.hardwareDecode ?? true;
    this.deinterlace = init.deinterlace ?? false;
  }
}

export class FushiHostVideoTransport implements VideoTransport {
  readonly port: FushiVideoControllerPort;
  readonly prerollTimeout: number;
  readonly tracksRevision = new ParityValueNotifier<number>(0);

  private readonly _playingCtrl = new ParityChannel<boolean>();
  private readonly _positionCtrl = new ParityChannel<number>();
  private readonly _durationCtrl = new ParityChannel<number>();
  private readonly _completedCtrl = new ParityChannel<boolean>();
  private readonly _phaseCtrl = new ParityChannel<VideoEnginePhase>();
  private readonly _bufferingCtrl = new ParityChannel<boolean>();
  private readonly _playerSubs: Array<{ unsubscribe(): void }> = [];

  private _attached = false;
  private _closed = false;
  private _openGeneration = 0;
  private _lastPlaying: boolean | null = null;
  private _lastCompleted: boolean | null = null;
  private _buffering = false;
  private _bufferedPosition = 0;
  private _lastPos: number | null = null;
  private _lastDur: number | null = null;
  private _lastTrackSignature: string | null = null;
  private _localFailure: string | null = null;
  private _lastNetworkLogError: string | null = null;
  private _startupTimer: ReturnType<typeof setTimeout> | null = null;
  private _phase: VideoEnginePhase = VideoEnginePhase.idle;
  private readonly _syncListener = () => { this._syncFromPort(); };

  constructor(port: FushiVideoControllerPort, opts: { prerollTimeout?: number } = {}) {
    this.port = port;
    this.prerollTimeout = opts.prerollTimeout ?? 20_000;
  }

  get videoController(): FushiVideoControllerLike | null { return this.port.readVideoController?.() ?? null; }
  get playingStream(): MediaStreamLike<boolean> { return this._playingCtrl; }
  get positionStream(): MediaStreamLike<number> { return this._positionCtrl; }
  get durationStream(): MediaStreamLike<number> { return this._durationCtrl; }
  get completedStream(): MediaStreamLike<boolean> { return this._completedCtrl; }
  get phaseStream(): MediaStreamLike<VideoEnginePhase> { return this._phaseCtrl; }
  get bufferingStream(): MediaStreamLike<boolean> { return this._bufferingCtrl; }

  get metadata(): VideoMetadata {
    const chapters = this.port.readChapters?.().map((c) => new VideoChapter({ index: c.index, title: c.title, at: c.start })) ?? [];
    return new VideoMetadata({
      duration: this.duration, width: this.port.readWidth?.() ?? 0, height: this.port.readHeight?.() ?? 0,
      frameRate: this.port.readFrameRate?.() ?? null, bitrateKbps: this.port.readBitrateKbps?.() ?? null,
      videoCodec: this.port.readVideoCodec?.() ?? null, audioCodec: this.port.readAudioCodec?.() ?? null,
      rotate: this.port.readRotate?.() ?? null, chapters,
    });
  }
  get position(): number { return clampParityNum(this.port.positionMs ?? 0, 0, Number.MAX_SAFE_INTEGER); }
  get duration(): number { return clampParityNum(this.port.durationMs ?? 0, 0, Number.MAX_SAFE_INTEGER); }
  get bufferedPosition(): number { return this._bufferedPosition; }
  get isPlaying(): boolean { return this.port.isPlaying; }
  get isBuffering(): boolean { return this._buffering; }
  get isSeeking(): boolean { return false; }
  get failureReason(): string | null { return this._localFailure ?? this.port.readFailureReason?.() ?? null; }
  get subtitleTracks(): readonly VideoMediaTrack[] {
    return this.port.readSubtitleTracks?.().map((t) => new VideoMediaTrack({ id: t.id, title: t.title, language: t.language ?? null, external: t.external ?? false, selected: t.selected ?? false })) ?? [];
  }
  get audioTracks(): readonly VideoMediaTrack[] {
    return this.port.readAudioTracks?.().map((t) => new VideoMediaTrack({ id: t.id, title: t.title, language: t.language ?? null, external: t.external ?? false, selected: t.selected ?? false })) ?? [];
  }

  private _attachPlayerStreams(): void {
    if (this._playerSubs.length > 0) return;
    const stream = this.videoController?.player?.stream;
    if (!stream) return;
    if (stream.buffering) {
      this._playerSubs.push(stream.buffering.subscribe((v) => {
        if (this._closed || this._buffering === v) return;
        this._buffering = v;
        this._bufferingCtrl.add(v);
      }));
    }
    if (stream.buffer) this._playerSubs.push(stream.buffer.subscribe((b) => { if (!this._closed) this._bufferedPosition = b; }));
    if (stream.log) {
      this._playerSubs.push(stream.log.subscribe((entry) => {
        if (this._closed) return;
        const classified = classifyMpvNetworkFailure(entry.text);
        if (classified) {
          this._lastNetworkLogError = classified;
          if (isFatalMpvHttpStatus(classified) && (this._phase === VideoEnginePhase.opening || this._phase === VideoEnginePhase.prerolling)) {
            this._fail(classified);
          }
        }
      }));
    }
  }

  private _clearStartupTimer(): void { if (this._startupTimer != null) { clearTimeout(this._startupTimer); this._startupTimer = null; } }
  private _setPhase(next: VideoEnginePhase): void { if (!this._closed && this._phase !== next) { this._phase = next; this._phaseCtrl.add(next); } }
  private _fail(reason: string): void {
    if (this._closed) return;
    this._clearStartupTimer();
    this._localFailure = reason;
    if (this._buffering) { this._buffering = false; this._bufferingCtrl.add(false); }
    this._setPhase(VideoEnginePhase.failed);
  }
  private _computeTrackSignature(): string {
    const subs = this.subtitleTracks.map((t) => `${t.id}:${t.selected}`).join(",");
    const auds = this.audioTracks.map((t) => `${t.id}:${t.selected}`).join(",");
    return `${subs}|${auds}`;
  }

  private _syncFromPort(): void {
    if (this._closed) return;
    const portFailure = this.port.readFailureReason?.() ?? null;
    if (portFailure && portFailure.trim().length > 0) {
      this._fail(this._lastNetworkLogError ?? classifyMpvNetworkFailure(portFailure) ?? portFailure);
      return;
    }
    const playing = this.port.isPlaying;
    if (this._lastPlaying !== playing) { this._lastPlaying = playing; this._playingCtrl.add(playing); }
    const completed = this.port.readCompleted?.() ?? false;
    if (this._lastCompleted !== completed) { this._lastCompleted = completed; this._completedCtrl.add(completed); }
    const pos = this.position;
    if (this._lastPos == null || !playing || Math.abs(pos - this._lastPos) >= 200) { this._lastPos = pos; this._positionCtrl.add(pos); }
    const dur = this.duration;
    if (this._lastDur !== dur) { this._lastDur = dur; this._durationCtrl.add(dur); }
    const sig = this._computeTrackSignature();
    if (sig !== this._lastTrackSignature) { this._lastTrackSignature = sig; this.tracksRevision.value += 1; }
    const hasMedia = dur > 0 || pos > 0 || (this.port.readWidth?.() ?? 0) > 0;
    if (hasMedia && (this._phase === VideoEnginePhase.opening || this._phase === VideoEnginePhase.prerolling)) {
      this._clearStartupTimer();
      this._setPhase(VideoEnginePhase.ready);
    }
  }

  private async _safeOp(op: () => Promise<void> | void): Promise<void> {
    if (this._closed) return;
    try { await op(); } catch { /* swallowed to match Flutter _safeOp */ }
  }

  async open(uri: string, options: VideoOpenOptions = new VideoOpenOptions()): Promise<void> {
    if (this._closed) return;
    const rejection = detectUntransferableSource(uri, { mimeType: options.mimeType });
    if (rejection != null) {
      this._openGeneration += 1;
      this._clearStartupTimer();
      this._fail(untransferableReasonMessage(rejection));
      return;
    }
    const generation = ++this._openGeneration;
    this._clearStartupTimer();
    this._localFailure = null;
    this._lastNetworkLogError = null;
    this._bufferedPosition = 0;
    if (this._buffering) { this._buffering = false; this._bufferingCtrl.add(false); }
    if (!this._attached) { this._attached = true; this.port.addListener(this._syncListener); }
    this._attachPlayerStreams();
    this._setPhase(VideoEnginePhase.opening);
    try {
      await this.port.onOpen(uri, {
        resumeAt: options.resumeAt, autoplay: options.autoplay,
        hardwareDecode: options.hardwareDecode, deinterlace: options.deinterlace, headers: options.headers,
      });
    } catch (e) {
      if (!this._closed && generation === this._openGeneration) {
        const msg = e instanceof Error ? e.message : String(e);
        this._fail(classifyMpvNetworkFailure(msg) ?? msg);
      }
      return;
    }
    if (this._closed || generation !== this._openGeneration) return;
    this._syncFromPort();
    if (this._phase === VideoEnginePhase.opening) {
      if (isMpvNetworkUri(uri) && this.videoController != null) {
        this._setPhase(VideoEnginePhase.prerolling);
        this._startupTimer = setTimeout(() => {
          if (this._closed || generation !== this._openGeneration) return;
          if (this._phase === VideoEnginePhase.opening || this._phase === VideoEnginePhase.prerolling) {
            this._fail(this._lastNetworkLogError ?? this.port.readFailureReason?.() ?? "Timed out waiting for Fushi video stream");
          }
        }, this.prerollTimeout);
      } else {
        this._setPhase(VideoEnginePhase.ready);
      }
    }
  }

  async close(): Promise<void> {
    if (this._closed) return;
    this._closed = true;
    this._openGeneration += 1;
    this._clearStartupTimer();
    for (const sub of this._playerSubs) sub.unsubscribe();
    this._playerSubs.length = 0;
    if (this._attached) { this.port.removeListener(this._syncListener); this._attached = false; }
    this.tracksRevision.dispose();
    try { await this.port.onClose(); } catch { /* noop */ }
    this._playingCtrl.close(); this._positionCtrl.close(); this._durationCtrl.close();
    this._completedCtrl.close(); this._phaseCtrl.close(); this._bufferingCtrl.close();
  }

  play(): Promise<void> { return this._safeOp(() => this.port.onPlay()); }
  pause(): Promise<void> { return this._safeOp(() => this.port.onPause()); }
  playOrPause(): Promise<void> { return this.isPlaying ? this.pause() : this.play(); }
  setPlaying(playing: boolean): Promise<void> { return playing ? this.play() : this.pause(); }
  seek(to: number): Promise<void> { return this._safeOp(() => this.port.onSeekMs(Math.round(to))); }
  async seekRelative(delta: number): Promise<RelativeSeekOutcome> {
    const total = this.duration;
    if (total <= 0) return RelativeSeekOutcome.noMedia;
    const next = this.position + delta;
    if (next < 0) { await this.seek(0); return RelativeSeekOutcome.clampedToStart; }
    if (next > total) { await this.seek(total); return RelativeSeekOutcome.clampedToEnd; }
    await this.seek(next);
    return RelativeSeekOutcome.applied;
  }
  async seekPaused(to: number): Promise<void> { await this.pause(); await this.seek(to); }
  stepFrame(direction: number): Promise<void> { return this._safeOp(() => this.port.onStepFrame?.(direction)); }
  jumpChapter(direction: number): Promise<void> {
    return this._safeOp(async () => {
      if (this.port.onJumpChapter) { await this.port.onJumpChapter(direction); return; }
      const list = this.metadata.chapters;
      if (list.length === 0) return;
      const now = this.position;
      let currentIdx = -1;
      for (let i = 0; i < list.length; i++) if (list[i].at <= now) currentIdx = i;
      const nextIdx = clampParityNum((currentIdx < 0 ? 0 : currentIdx) + (direction < 0 ? -1 : 1), 0, list.length - 1);
      await this.port.onSeekToChapter?.(nextIdx);
    });
  }
  setRate(rate: number): Promise<void> { return this._safeOp(() => this.port.onSetSpeed?.(rate)); }
  setVolume(percent: number): Promise<void> { return this._safeOp(() => this.port.onSetVolume?.(percent)); }
  setMuted(muted: boolean): Promise<void> { return this._safeOp(() => this.port.onSetMuted?.(muted)); }
  setLoopFile(enabled: boolean): Promise<void> { return this._safeOp(() => this.port.onSetLoopFile?.(enabled)); }
  setAbLoop(range: VideoAbLoop | null): Promise<void> { return this._safeOp(() => this.port.onSetAbLoop?.(range?.a, range?.b)); }
  setFilter(f: VideoFilterState): Promise<void> { return this._safeOp(() => this.port.onSetFilter?.({ brightness: f.brightness, contrast: f.contrast, saturation: f.saturation })); }
  setSubtitleStyle(s: VideoSubtitleStyle): Promise<void> { return this._safeOp(() => this.port.onSetSubtitleStyle?.({ sizeEm: s.sizeEm, colorHex: s.colorHex, backgroundOpacityPercent: s.backgroundOpacityPercent, bottomPercent: s.bottomPercent })); }
  setSubtitleDelay(delay: number): Promise<void> { return this._safeOp(() => this.port.onSetSubtitleDelayMs?.(Math.round(delay))); }
  selectSubtitleTrack(id: string | null): Promise<void> {
    return this._safeOp(async () => {
      const handler = this.port.onSelectSubtitleTrack;
      if (!handler) return;
      if (id == null) { await handler({ id: "no" }); return; }
      const match = this.subtitleTracks.find((t) => t.id === id);
      const isTrackNumber = /^\d+$/.test(id);
      if (match && match.external && !isTrackNumber) {
        await handler({ id, title: match.title, language: match.language, external: true });
        return;
      }
      await handler({ id });
    });
  }
  selectAudioTrack(id: string | null): Promise<void> {
    return this._safeOp(async () => { if (this.port.onSelectAudioTrack) await this.port.onSelectAudioTrack({ id: id ?? "no" }); });
  }
  addSubtitleFile(path: string): Promise<void> { return this._safeOp(() => this.port.onAddSubtitleFile?.(path)); }
  setVideoEnabled(enabled: boolean): Promise<void> { return this._safeOp(() => this.port.onSetVideoEnabled?.(enabled)); }
  async screenshot(path: string): Promise<string | null> {
    if (this._closed) return null;
    try {
      const bytes = await this.port.onScreenshotBytes?.();
      if (!bytes || bytes.byteLength === 0) return null;
      await this.port.onWriteFile?.(path, bytes);
      return path;
    } catch { return null; }
  }
  async avDriftMs(): Promise<number> {
    if (this._closed) return 0;
    try { return (await this.port.onAvDriftMs?.()) ?? 0; } catch { return 0; }
  }
}

const FUSHI_FULL_CAPABILITIES = new MediaBackendCapabilities({
  supportsPiP: true, supportsChapters: true, supportsSubtitles: true, supportsExternalSubtitles: true,
  supportsFilters: true, supportsAudioTracks: true, supportsFrameStep: true, supportsScreenshot: true,
});

export class FushiExtractedMediaBackend extends FushiMediaAdapter {
  override readonly backendId = "fushi.video_player";
  override readonly capabilities = FUSHI_FULL_CAPABILITIES;
  private readonly _resumeMode: MediaResumeMode;
  readonly options: FushiStandaloneMpvOptions;
  private readonly _controllerFactory?: (opts: FushiStandaloneMpvOptions) => FushiVideoControllerPort;

  constructor(init: { resumeMode?: MediaResumeMode; options?: FushiStandaloneMpvOptions; controllerFactory?: (opts: FushiStandaloneMpvOptions) => FushiVideoControllerPort } = {}) {
    super();
    this._resumeMode = init.resumeMode ?? MediaResumeMode.all;
    this.options = init.options ?? new FushiStandaloneMpvOptions();
    this._controllerFactory = init.controllerFactory;
  }
  override get resumeMode(): MediaResumeMode { return this._resumeMode; }
  override createTransport(): FushiHostVideoTransport {
    if (!this._controllerFactory) throw new Error("FushiExtractedMediaBackend requires a controllerFactory in NSH host");
    return new FushiHostVideoTransport(this._controllerFactory(this.options));
  }
}

export class FushiHostMediaAdapter extends FushiMediaAdapter {
  override readonly backendId = "fushi.host_port";
  override readonly capabilities = FUSHI_FULL_CAPABILITIES;
  readonly portFactory: () => FushiVideoControllerPort;
  private readonly _resumeMode: MediaResumeMode;

  constructor(init: { portFactory: () => FushiVideoControllerPort; resumeMode?: MediaResumeMode }) {
    super();
    this.portFactory = init.portFactory;
    this._resumeMode = init.resumeMode ?? MediaResumeMode.all;
  }
  override get resumeMode(): MediaResumeMode { return this._resumeMode; }
  override createTransport(): FushiHostVideoTransport { return new FushiHostVideoTransport(this.portFactory()); }
}
