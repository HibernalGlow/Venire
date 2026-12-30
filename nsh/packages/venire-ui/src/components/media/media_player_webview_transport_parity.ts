/**
 * 1:1 TypeScript parity port of `webview_video_transport.dart`.
 */
import {
  clamp,
  EventChannel,
  mpvSec,
  UNKNOWN_VIDEO_METADATA,
  type MediaBackendCapabilities,
  type MediaPlayerBackend,
  type RelativeSeekOutcome,
  type VideoEnginePhase,
  type VideoMediaTrack,
  type VideoMetadata,
  type VideoOpenOptions,
  type VideoTransport,
  type WebViewJsExecutor,
  type WebViewSessionFactory,
  type WebViewVideoSessionLike,
} from './media_player_mpv_transport_parity';

// ---------------------------------------------------------------------------
// 4. webview_video_transport.dart
// ---------------------------------------------------------------------------

export class WebViewMediaPlayerBackend implements MediaPlayerBackend {
  get backendId(): string { return 'webview.html5'; }
  get capabilities(): MediaBackendCapabilities {
    return {
      supportsSubtitles: false, supportsExternalSubtitles: false, supportsChapters: false,
      supportsFilters: false, supportsAudioTracks: false, supportsFrameStep: false,
      supportsScreenshot: false, supportsPiP: true,
    };
  }
  createTransport(): WebViewVideoTransport { return new WebViewVideoTransport(); }
}

interface HandoffResyncState {
  readonly positionMs: number;
  readonly playing: boolean;
  readonly rate: number;
  readonly volume: number;
  readonly muted: boolean;
  readonly loopFile: boolean;
}

export class WebViewVideoTransport implements VideoTransport {
  readonly startupTimeoutMs: number;
  readonly playingStream = new EventChannel<boolean>();
  readonly positionStream = new EventChannel<number>();
  readonly durationStream = new EventChannel<number>();
  readonly completedStream = new EventChannel<boolean>();
  readonly phaseStream = new EventChannel<VideoEnginePhase>();
  readonly bufferingStream = new EventChannel<boolean>();
  private readonly sessionFactory?: WebViewSessionFactory;
  private _session: WebViewVideoSessionLike | null = null;
  private _pageUri: string | null = null;
  private _jsExecutor: WebViewJsExecutor | null = null;
  private readonly _pendingScripts: string[] = [];
  private _metadata: VideoMetadata = UNKNOWN_VIDEO_METADATA;
  private _positionMs = 0;
  private _durationMs = 0;
  private _bufferedPositionMs = 0;
  private _playing = false;
  private _buffering = false;
  private _seeking = false;
  private _completed = false;
  private _closed = false;
  private _phase: VideoEnginePhase = 'idle';
  private _failure: string | null = null;
  private _openGeneration = 0;
  private _options: VideoOpenOptions = {};
  private _appliedInitialOptions = false;
  private _rate = 1.0;
  private _volume = 100;
  private _muted = false;
  private _loopFile = false;
  private _pendingHandoffResync: HandoffResyncState | null = null;
  private _startupTimer: ReturnType<typeof setTimeout> | null = null;
  private _seekTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(opts: { startupTimeoutMs?: number; sessionFactory?: WebViewSessionFactory } = {}) {
    this.startupTimeoutMs = opts.startupTimeoutMs ?? 20_000;
    this.sessionFactory = opts.sessionFactory;
  }
  get session(): WebViewVideoSessionLike | null { return this._session; }
  get pageUri(): string | null { return this._pageUri; }
  get metadata(): VideoMetadata { return this._metadata; }
  get positionMs(): number { return this._positionMs; }
  get durationMs(): number { return this._durationMs; }
  get bufferedPositionMs(): number { return this._bufferedPositionMs; }
  get isPlaying(): boolean { return this._playing; }
  get isBuffering(): boolean { return this._buffering; }
  get isSeeking(): boolean { return this._seeking; }
  get failureReason(): string | null { return this._failure; }
  get subtitleTracks(): readonly VideoMediaTrack[] { return []; }
  get audioTracks(): readonly VideoMediaTrack[] { return []; }

  attachBridge(executor: WebViewJsExecutor): void {
    if (this._closed) return;
    const isReplacement = this._appliedInitialOptions && this._jsExecutor !== executor;
    this._jsExecutor = executor;
    if (isReplacement) {
      this._pendingHandoffResync = {
        positionMs: this._positionMs, playing: this._playing, rate: this._rate,
        volume: this._volume, muted: this._muted, loopFile: this._loopFile,
      };
    }
    if (this._pendingScripts.length === 0) return;
    const queued = this._pendingScripts.splice(0, this._pendingScripts.length);
    for (const s of queued) void this.runJs(s);
  }
  detachBridge(executor: WebViewJsExecutor): void { if (this._jsExecutor === executor) this._jsExecutor = null; }
  reportSurfaceFailure(message: string): void { if (!this._closed) this.fail(this._session?.lastUpstreamError ?? message); }

  handleJsEvent(payload: Readonly<Record<string, unknown>>): void {
    if (this._closed) return;
    const type = typeof payload.type === 'string' ? payload.type : '';
    const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
    const durationSec = num(payload.duration);
    const width = Math.trunc(num(payload.width));
    const height = Math.trunc(num(payload.height));
    if (durationSec > 0) {
      const nextDur = Math.round(durationSec * 1000);
      if (nextDur !== this._durationMs) { this._durationMs = nextDur; this.durationStream.emit(nextDur); }
      this._metadata = { ...this._metadata, durationMs: this._durationMs, width: width > 0 ? width : this._metadata.width, height: height > 0 ? height : this._metadata.height };
    } else if (width > 0 && height > 0) {
      this._metadata = { ...this._metadata, width, height };
    }
    if (type === 'error') {
      this._pendingHandoffResync = null;
      const code = Math.trunc(num(payload.errorCode));
      const msg = typeof payload.errorMessage === 'string' ? payload.errorMessage.trim() : '';
      const mapped = code === 1 ? 'Playback aborted' : code === 2 ? 'Network error while loading video'
        : code === 3 ? 'Video decoding error' : code === 4 ? 'Video format or source not supported by WebView' : 'WebView playback error';
      this.fail(this._session?.lastUpstreamError ?? (msg || mapped));
      return;
    }
    if (type === 'loadedmetadata' || type === 'canplay' || type === 'playing' || this._durationMs > 0) {
      if (this._startupTimer) { clearTimeout(this._startupTimer); this._startupTimer = null; }
      if (this._pendingHandoffResync) {
        if (type === 'loadedmetadata' || type === 'canplay') {
          const r = this._pendingHandoffResync;
          this._pendingHandoffResync = null;
          void this.applyHandoffResync(r);
        }
        if (this._phase !== 'failed') this.setPhase('ready');
        return;
      }
      if (!this._appliedInitialOptions) { this._appliedInitialOptions = true; void this.applyInitialOptions(); }
      if (this._phase !== 'failed') this.setPhase('ready');
    }
    const bufferedSec = num(payload.bufferedEnd);
    if (bufferedSec >= 0) this._bufferedPositionMs = Math.round(bufferedSec * 1000);
    if (this._pendingHandoffResync) return;
    const nextPos = Math.round(Math.max(0, num(payload.currentTime)) * 1000);
    if (nextPos !== this._positionMs) { this._positionMs = nextPos; this.positionStream.emit(nextPos); }
    const playing = payload.playing === true;
    if (playing !== this._playing) { this._playing = playing; this.playingStream.emit(playing); }
    const buffering = payload.buffering === true;
    if (buffering !== this._buffering) { this._buffering = buffering; this.bufferingStream.emit(buffering); }
    const ended = payload.ended === true;
    if (ended !== this._completed) { this._completed = ended; this.completedStream.emit(ended); }
  }

  private async applyHandoffResync(s: HandoffResyncState): Promise<void> {
    if (this._closed) return;
    await this.setVolume(s.volume); await this.setMuted(s.muted);
    if (s.rate !== 1.0) await this.setRate(s.rate);
    if (s.loopFile) await this.setLoopFile(true);
    if (s.positionMs > 0) await this.seek(s.positionMs);
    if (s.playing) await this.play(); else await this.pause();
  }
  private async applyInitialOptions(): Promise<void> {
    if (this._closed) return;
    await this.setVolume(this._options.volume ?? 100); await this.setMuted(this._options.muted ?? false);
    if ((this._options.rate ?? 1.0) !== 1.0) await this.setRate(this._options.rate ?? 1.0);
    if (this._options.resumeAtMs && this._options.resumeAtMs > 0) await this.seek(this._options.resumeAtMs);
    if (this._options.autoplay ?? true) await this.play(); else await this.pause();
  }
  private setPhase(next: VideoEnginePhase): void { if (!this._closed && this._phase !== next) { this._phase = next; this.phaseStream.emit(next); } }
  private fail(reason: string): void {
    if (this._closed) return;
    if (this._startupTimer) { clearTimeout(this._startupTimer); this._startupTimer = null; }
    this._failure = reason;
    if (this._buffering) { this._buffering = false; this.bufferingStream.emit(false); }
    if (this._playing) { this._playing = false; this.playingStream.emit(false); }
    this.setPhase('failed');
  }
  private async runJs(script: string): Promise<void> {
    if (this._closed) return;
    if (!this._jsExecutor) { if (this._pendingScripts.length < 32) this._pendingScripts.push(script); return; }
    try { await this._jsExecutor(script); } catch { /* noop */ }
  }

  async open(uri: string, options: VideoOpenOptions = {}): Promise<void> {
    if (this._closed) return;
    const gen = ++this._openGeneration;
    if (this._startupTimer) { clearTimeout(this._startupTimer); this._startupTimer = null; }
    this._failure = null; this._options = options; this._appliedInitialOptions = false;
    this._pendingHandoffResync = null; this._rate = options.rate ?? 1; this._volume = options.volume ?? 100;
    this._muted = options.muted ?? false; this._loopFile = false; this._completed = false;
    this._playing = false; this._buffering = false; this._positionMs = 0; this._durationMs = 0;
    this._bufferedPositionMs = 0; this._metadata = UNKNOWN_VIDEO_METADATA; this._pendingScripts.length = 0;
    this.setPhase('opening');
    if (this._session) { const old = this._session; this._session = null; this._pageUri = null; await old.close(); }
    if (this._closed || gen !== this._openGeneration) return;
    if (!this.sessionFactory) { this._pageUri = uri; this.setPhase('prerolling'); return; }
    try {
      const session = await this.sessionFactory({
        source: uri, headers: options.headers, mimeType: options.mimeType,
        autoplay: options.autoplay ?? true, playbackError: 'Unable to play media', useNativeControls: false,
        onUpstreamError: (err) => { if (!this._closed && gen === this._openGeneration) { this._failure ??= err; if (err.includes('DRM-protected')) this.fail(err); } },
      });
      if (this._closed || gen !== this._openGeneration) { await session.close(); return; }
      this._session = session; this._pageUri = session.pageUri; this.setPhase('prerolling');
      this._startupTimer = setTimeout(() => {
        if (!this._closed && gen === this._openGeneration && (this._phase === 'opening' || this._phase === 'prerolling')) {
          this.fail(this._session?.lastUpstreamError ?? 'Timed out waiting for WebView video');
        }
      }, this.startupTimeoutMs);
    } catch (e) {
      if (!this._closed && gen === this._openGeneration) this.fail(e instanceof Error ? e.message : String(e));
    }
  }
  play(): Promise<void> { return this.runJs('window.__venirePlayer?.play();'); }
  pause(): Promise<void> { return this.runJs('window.__venirePlayer?.pause();'); }
  playOrPause(): Promise<void> { return this._playing ? this.pause() : this.play(); }
  setPlaying(playing: boolean): Promise<void> { return playing ? this.play() : this.pause(); }
  async seek(toMs: number): Promise<void> {
    this._seeking = true;
    if (this._seekTimer) clearTimeout(this._seekTimer);
    this._seekTimer = setTimeout(() => { this._seeking = false; }, 500);
    this._positionMs = Math.max(0, Math.round(toMs));
    this.positionStream.emit(this._positionMs);
    await this.runJs(`window.__venirePlayer?.seek(${mpvSec(this._positionMs)});`);
  }
  async seekRelative(deltaMs: number): Promise<RelativeSeekOutcome> {
    if (this._durationMs <= 0) return 'noMedia';
    const next = this._positionMs + deltaMs;
    if (next < 0) { await this.seek(0); return 'clampedToStart'; }
    if (next > this._durationMs) { await this.seek(this._durationMs); return 'clampedToEnd'; }
    await this.seek(next);
    return 'applied';
  }
  async seekPaused(toMs: number): Promise<void> { if (this._playing) await this.pause(); await this.seek(toMs); }
  async stepFrame(direction: number): Promise<void> { await this.seekRelative(direction < 0 ? -40 : 40); }
  async jumpChapter(): Promise<void> {}
  setRate(rate: number): Promise<void> { this._rate = rate; return this.runJs(`window.__venirePlayer?.setRate(${rate.toFixed(3)});`); }
  setVolume(percent: number): Promise<void> { this._volume = clamp(percent, 0, 100); return this.runJs(`window.__venirePlayer?.setVolume(${(this._volume / 100).toFixed(3)});`); }
  setMuted(muted: boolean): Promise<void> { this._muted = muted; return this.runJs(`window.__venirePlayer?.setMuted(${muted ? 'true' : 'false'});`); }
  setLoopFile(enabled: boolean): Promise<void> { this._loopFile = enabled; return this.runJs(`window.__venirePlayer?.setLoop(${enabled ? 'true' : 'false'});`); }
  async setAbLoop(): Promise<void> {}
  async setFilter(): Promise<void> {}
  async setSubtitleStyle(): Promise<void> {}
  async setSubtitleDelay(): Promise<void> {}
  async selectSubtitleTrack(): Promise<void> {}
  async selectAudioTrack(): Promise<void> {}
  async addSubtitleFile(): Promise<void> {}
  async setVideoEnabled(): Promise<void> {}
  async screenshot(): Promise<string | null> { return null; }
  async avDriftMs(): Promise<number> { return 0; }
  async close(): Promise<void> {
    if (this._closed) return;
    this._closed = true; ++this._openGeneration;
    if (this._startupTimer) { clearTimeout(this._startupTimer); this._startupTimer = null; }
    if (this._seekTimer) { clearTimeout(this._seekTimer); this._seekTimer = null; }
    const exec = this._jsExecutor; this._jsExecutor = null; this._pendingScripts.length = 0;
    if (exec) { try { await exec('window.__venirePlayer?.dispose();'); } catch { /* noop */ } }
    if (this._session) { const s = this._session; this._session = null; this._pageUri = null; await s.close(); }
    this.playingStream.close(); this.positionStream.close(); this.durationStream.close();
    this.completedStream.close(); this.phaseStream.close(); this.bufferingStream.close();
  }
}
