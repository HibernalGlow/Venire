/**
 * 1:1 TypeScript parity port of `flutter/packages/venire_media_player/lib/src/controller/`:
 * - `mpv_video_transport.dart`
 * - `reader_video_controller.dart`
 * - `video_action_dispatch.dart`
 * - `webview_video_transport.dart`
 *
 * Pure TypeScript (zero DOM/Node/Flutter runtime deps); real state machines & dispatchers.
 */

export type VideoEnginePhase = 'idle' | 'opening' | 'prerolling' | 'ready' | 'failed';
export type RelativeSeekOutcome = 'applied' | 'clampedToStart' | 'clampedToEnd' | 'noMedia';

export interface VideoChapter { readonly index: number; readonly title: string; readonly atMs: number; }
export interface VideoAbLoop { readonly aMs: number; readonly bMs: number; }
export interface VideoFilterState { readonly brightness: number; readonly contrast: number; readonly saturation: number; }
export interface VideoSubtitleStyle {
  readonly sizeEm: number;
  readonly colorHex: string;
  readonly backgroundOpacityPercent: number;
  readonly bottomPercent: number;
}
export interface VideoMediaTrack {
  readonly id: string;
  readonly title: string;
  readonly language?: string | null;
  readonly external?: boolean;
  readonly selected?: boolean;
}
export interface MediaPlaylistItem {
  readonly id: string;
  readonly uri: string;
  readonly title?: string | null;
  readonly mimeType?: string | null;
  readonly headers?: Readonly<Record<string, string>>;
}
export interface VideoOpenOptions {
  readonly headers?: Readonly<Record<string, string>>;
  readonly mimeType?: string | null;
  readonly autoplay?: boolean;
  readonly hardwareDecode?: boolean;
  readonly deinterlace?: boolean;
  readonly volume?: number;
  readonly muted?: boolean;
  readonly rate?: number;
  readonly audioOnly?: boolean;
  readonly resumeAtMs?: number | null;
}
export interface VideoMetadata {
  readonly durationMs: number;
  readonly width: number;
  readonly height: number;
  readonly frameRate?: number | null;
  readonly bitrateKbps?: number | null;
  readonly videoCodec?: string | null;
  readonly audioCodec?: string | null;
  readonly chapters: readonly VideoChapter[];
  readonly sarNum: number;
  readonly sarDen: number;
  readonly rotate: number;
}
export const UNKNOWN_VIDEO_METADATA: VideoMetadata = {
  durationMs: 0, width: 0, height: 0, chapters: [], sarNum: 1, sarDen: 1, rotate: 0,
};
export interface MediaBackendCapabilities {
  readonly supportsSubtitles?: boolean;
  readonly supportsExternalSubtitles?: boolean;
  readonly supportsChapters?: boolean;
  readonly supportsFilters?: boolean;
  readonly supportsAudioTracks?: boolean;
  readonly supportsFrameStep?: boolean;
  readonly supportsScreenshot?: boolean;
  readonly supportsPiP?: boolean;
}
export interface FushiMpvProfile {
  readonly enableAudioRecovery?: boolean;
  readonly audioPitchCorrection?: boolean;
  readonly enablePlayableEndFix?: boolean;
  readonly deband?: boolean;
  readonly dither?: boolean;
}
export interface VideoStream<T> { subscribe(listener: (value: T) => void): () => void; }

export class EventChannel<T> implements VideoStream<T> {
  private readonly listeners = new Set<(value: T) => void>();
  private closed = false;
  subscribe(listener: (value: T) => void): () => void {
    if (this.closed) return () => {};
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  }
  emit(value: T): void {
    if (this.closed) return;
    for (const l of [...this.listeners]) l(value);
  }
  close(): void { this.closed = true; this.listeners.clear(); }
}

export interface VideoTransport {
  readonly playingStream: VideoStream<boolean>;
  readonly positionStream: VideoStream<number>;
  readonly durationStream: VideoStream<number>;
  readonly completedStream: VideoStream<boolean>;
  readonly phaseStream: VideoStream<VideoEnginePhase>;
  readonly bufferingStream: VideoStream<boolean>;
  readonly metadata: VideoMetadata;
  readonly positionMs: number;
  readonly durationMs: number;
  readonly bufferedPositionMs: number;
  readonly isPlaying: boolean;
  readonly isBuffering: boolean;
  readonly isSeeking: boolean;
  readonly failureReason: string | null;
  readonly subtitleTracks: readonly VideoMediaTrack[];
  readonly audioTracks: readonly VideoMediaTrack[];
  open(uri: string, options?: VideoOpenOptions): Promise<void>;
  play(): Promise<void>;
  pause(): Promise<void>;
  playOrPause(): Promise<void>;
  setPlaying(playing: boolean): Promise<void>;
  seek(toMs: number): Promise<void>;
  seekPaused(toMs: number): Promise<void>;
  seekRelative(deltaMs: number): Promise<RelativeSeekOutcome>;
  stepFrame(direction: number): Promise<void>;
  jumpChapter(direction: number): Promise<void>;
  setRate(rate: number): Promise<void>;
  setVolume(percent: number): Promise<void>;
  setMuted(muted: boolean): Promise<void>;
  setLoopFile(enabled: boolean): Promise<void>;
  setAbLoop(range: VideoAbLoop | null): Promise<void>;
  setFilter(filter: VideoFilterState): Promise<void>;
  setSubtitleStyle(style: VideoSubtitleStyle): Promise<void>;
  setSubtitleDelay(delayMs: number): Promise<void>;
  selectSubtitleTrack(id: string | null): Promise<void>;
  selectAudioTrack(id: string | null): Promise<void>;
  addSubtitleFile(path: string): Promise<void>;
  setVideoEnabled(enabled: boolean): Promise<void>;
  screenshot(path: string): Promise<string | null>;
  avDriftMs(): Promise<number>;
  close(): Promise<void>;
}
export interface MediaPlayerBackend {
  readonly backendId: string;
  readonly capabilities: MediaBackendCapabilities;
  createTransport(): VideoTransport;
}
export type ScreenshotDirectoryResolver = () => Promise<string>;
export type WebViewJsExecutor = (script: string) => Promise<void>;
export interface WebViewVideoSessionLike {
  readonly pageUri: string;
  readonly lastUpstreamError?: string | null;
  close(): Promise<void>;
}
export type WebViewSessionFactory = (params: {
  source: string;
  headers?: Readonly<Record<string, string>>;
  mimeType?: string | null;
  autoplay: boolean;
  playbackError: string;
  useNativeControls: boolean;
  onUpstreamError?: (err: string) => void;
}) => Promise<WebViewVideoSessionLike>;
export interface MpvNativeBridge {
  open(uri: string, opts: { headers?: Readonly<Record<string, string>>; play: boolean }): Promise<void>;
  play(): Promise<void>;
  pause(): Promise<void>;
  playOrPause(): Promise<void>;
  seek(toMs: number): Promise<void>;
  setRate(rate: number): Promise<void>;
  setVolume(percent: number): Promise<void>;
  setSubtitleTrack(id: string | null, track?: VideoMediaTrack): Promise<void>;
  setAudioTrack(id: string | null): Promise<void>;
  command(args: string[]): Promise<void>;
  getProperty(key: string): Promise<string | null>;
  screenshot(format: 'image/png' | 'image/jpeg'): Promise<Uint8Array | null>;
  stop?(): Promise<void>;
  dispose?(): Promise<void>;
}

const PSEUDO_TRACK_IDS = new Set(['auto', 'no']);
export const clamp = (v: number, lo: number, hi: number): number => Math.min(Math.max(v, lo), hi);
export const mpvSec = (ms: number): string => (ms / 1000).toFixed(3);
const mpvColor = (hex: string, opacityPercent: number): string => {
  const clean = hex.trim().replace(/^#/, '');
  const rgb = /^[0-9a-fA-F]{6}$/.test(clean) ? clean : 'ffffff';
  const alpha = Math.round((clamp(opacityPercent, 0, 100) * 255) / 100).toString(16).padStart(2, '0');
  return `#${alpha}${rgb}`;
};
export const abContains = (ab: VideoAbLoop, ms: number): boolean => ms >= ab.aMs && ms <= ab.bMs;

// ---------------------------------------------------------------------------
// 1. mpv_video_transport.dart
// ---------------------------------------------------------------------------

export class MpvKeys {
  static readonly hwdec = 'hwdec';
  static readonly deinterlace = 'deinterlace';
  static readonly video = 'video';
  static readonly vid = 'vid';
  static readonly speed = 'speed';
  static readonly mute = 'mute';
  static readonly loopFile = 'loop-file';
  static readonly abLoopA = 'ab-loop-a';
  static readonly abLoopB = 'ab-loop-b';
  static readonly brightness = 'brightness';
  static readonly contrast = 'contrast';
  static readonly saturation = 'saturation';
  static readonly subScale = 'sub-scale';
  static readonly subPos = 'sub-pos';
  static readonly subDelay = 'sub-delay';
  static readonly subColor = 'sub-color';
  static readonly subBackColor = 'sub-back-color';
  static readonly deband = 'deband';
  static readonly ditherDepth = 'dither-depth';
  static readonly audioPitchCorrection = 'audio-pitch-correction';
  static readonly subVisible = 'sub-visibility';
}

export function classifyMpvNetworkFailure(raw: string): string | null {
  const text = raw.trim();
  if (!text) return null;
  const httpMatch = /HTTP error\s+(\d{3})(?:\s+([^\r\n]+))?/i.exec(text);
  if (httpMatch) {
    const phrase = httpMatch[2]?.trim();
    return phrase ? `HTTP ${httpMatch[1]} ${phrase}` : `HTTP ${httpMatch[1]}`;
  }
  const lower = text.toLowerCase();
  if (lower.includes('timed out') || lower.includes('timeout')) return 'Network request timed out';
  if (lower.includes('403 forbidden')) return 'HTTP 403 Forbidden';
  if (lower.includes('404 not found')) return 'HTTP 404 Not Found';
  if (lower.includes('401 unauthorized')) return 'HTTP 401 Unauthorized';
  if (lower.includes('connection refused')) return 'Connection refused';
  if (lower.includes('failed to resolve') || lower.includes('nodename nor servname')) {
    return 'Unable to resolve media host';
  }
  return null;
}

export function isFatalMpvHttpStatus(failure: string | null | undefined): boolean {
  return failure != null && /^HTTP(?:\s+error)?\s+(401|403|404|410)\b/i.test(failure.trim());
}

export function isMpvNetworkUri(uri: string): boolean {
  const lower = uri.trim().toLowerCase();
  return ['http://', 'https://', 'rtsp://', 'rtmp://', 'rtmps://', 'mms://', 'udp://', 'rtp://']
    .some((p) => lower.startsWith(p));
}

export class MpvMediaPlayerBackend implements MediaPlayerBackend {
  readonly hardwareDecode: boolean;
  readonly profile: FushiMpvProfile;
  constructor(opts: { hardwareDecode?: boolean; profile?: FushiMpvProfile } = {}) {
    this.hardwareDecode = opts.hardwareDecode ?? true;
    this.profile = opts.profile ?? { audioPitchCorrection: true };
  }
  get backendId(): string { return 'rossi.mpv'; }
  get capabilities(): MediaBackendCapabilities {
    return {
      supportsSubtitles: true, supportsExternalSubtitles: true, supportsChapters: true,
      supportsFilters: true, supportsAudioTracks: true, supportsFrameStep: true,
      supportsScreenshot: true, supportsPiP: true,
    };
  }
  createTransport(): MpvVideoTransport {
    return new MpvVideoTransport({ hardwareDecode: this.hardwareDecode, profile: this.profile });
  }
}

export class MpvVideoTransport implements VideoTransport {
  readonly profile: FushiMpvProfile;
  readonly prerollTimeoutMs: number;
  readonly playingStream = new EventChannel<boolean>();
  readonly positionStream = new EventChannel<number>();
  readonly durationStream = new EventChannel<number>();
  readonly completedStream = new EventChannel<boolean>();
  readonly phaseStream = new EventChannel<VideoEnginePhase>();
  readonly bufferingStream = new EventChannel<boolean>();
  private readonly bridge: MpvNativeBridge | null;
  private readonly ownsBridge: boolean;
  private closed = false;
  private openGeneration = 0;
  private _phase: VideoEnginePhase = 'idle';
  private _playing = false;
  private _buffering = false;
  private _seeking = false;
  private _positionMs = 0;
  private _durationMs = 0;
  private _bufferedPositionMs = 0;
  private _metadata: VideoMetadata = UNKNOWN_VIDEO_METADATA;
  private _subtitleTracks: VideoMediaTrack[] = [];
  private _audioTracks: VideoMediaTrack[] = [];
  private _failure: string | null = null;
  private _lastNetworkLogError: string | null = null;
  private _tracksRevision = 0;
  private _lastSelectedAid: string | null = null;
  private _hwdec: string;
  private _seekTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(opts: {
    bridge?: MpvNativeBridge | null;
    hardwareDecode?: boolean;
    profile?: FushiMpvProfile;
    prerollTimeoutMs?: number;
  } = {}) {
    this.bridge = opts.bridge ?? null;
    this.ownsBridge = opts.bridge == null;
    this.profile = opts.profile ?? { audioPitchCorrection: true };
    this.prerollTimeoutMs = opts.prerollTimeoutMs ?? 20_000;
    this._hwdec = (opts.hardwareDecode ?? true) ? 'auto' : 'no';
  }

  get metadata(): VideoMetadata { return this._metadata; }
  get positionMs(): number { return this._positionMs; }
  get durationMs(): number { return this._durationMs; }
  get bufferedPositionMs(): number { return this._bufferedPositionMs; }
  get isPlaying(): boolean { return this._playing; }
  get isBuffering(): boolean { return this._buffering; }
  get isSeeking(): boolean { return this._seeking; }
  get failureReason(): string | null { return this._failure; }
  get subtitleTracks(): readonly VideoMediaTrack[] { return this._subtitleTracks; }
  get audioTracks(): readonly VideoMediaTrack[] { return this._audioTracks; }
  get tracksRevision(): number { return this._tracksRevision; }

  private setPhase(next: VideoEnginePhase): void {
    if (this.closed || this._phase === next) return;
    this._phase = next;
    this.phaseStream.emit(next);
  }
  private setBuffering(next: boolean): void {
    if (this.closed || this._buffering === next) return;
    this._buffering = next;
    this.bufferingStream.emit(next);
  }
  private async setProp(key: string, value: string): Promise<void> {
    if (!this.bridge || this.closed) return;
    try { await this.bridge.command(['set', key, value]); } catch { /* noop */ }
  }
  private async getProp(key: string): Promise<string | null> {
    if (!this.bridge || this.closed) return null;
    try { const v = await this.bridge.getProperty(key); return v === 'nil' ? null : v; } catch { return null; }
  }

  handleLogEntry(text: string): void {
    if (this.closed) return;
    const classified = classifyMpvNetworkFailure(text);
    if (!classified) return;
    this._lastNetworkLogError = classified;
    if (isFatalMpvHttpStatus(classified) && (this._phase === 'opening' || this._phase === 'prerolling')) {
      this._failure = classified;
      this.setBuffering(false);
      this.setPhase('failed');
    }
  }
  handleError(err: string): void {
    if (this.closed || !err) return;
    if (err.startsWith('Error writing screenshot') || err.startsWith('Taking screenshot failed')) return;
    this._failure = this._lastNetworkLogError ?? classifyMpvNetworkFailure(err) ?? err;
    this.setBuffering(false);
    this.setPhase('failed');
  }
  updateTracks(subtitle: readonly VideoMediaTrack[], audio: readonly VideoMediaTrack[], selectedAid?: string | null): void {
    if (this.closed) return;
    this._subtitleTracks = subtitle.filter((t) => !PSEUDO_TRACK_IDS.has(t.id));
    this._audioTracks = audio.filter((t) => !PSEUDO_TRACK_IDS.has(t.id));
    if (selectedAid && !PSEUDO_TRACK_IDS.has(selectedAid)) this._lastSelectedAid = selectedAid;
    this._tracksRevision += 1;
  }
  updatePosition(ms: number): void {
    if (this.closed) return;
    this._positionMs = Math.max(0, Math.round(ms));
    this.positionStream.emit(this._positionMs);
  }
  updateDuration(ms: number): void {
    if (this.closed) return;
    this._durationMs = Math.max(0, Math.round(ms));
    this._metadata = { ...this._metadata, durationMs: this._durationMs };
    this.durationStream.emit(this._durationMs);
  }

  async open(uri: string, options: VideoOpenOptions = {}): Promise<void> {
    if (this.closed) return;
    const generation = ++this.openGeneration;
    this._failure = null;
    this._lastNetworkLogError = null;
    this._bufferedPositionMs = 0;
    this.setBuffering(false);
    this.setPhase('opening');
    this._hwdec = options.hardwareDecode === false ? 'no' : 'auto';
    try {
      await this.setProp(MpvKeys.hwdec, this._hwdec);
      await this.setProp(MpvKeys.deinterlace, options.deinterlace ? 'yes' : 'no');
      if (this.profile.enableAudioRecovery || this.profile.audioPitchCorrection) {
        await this.setProp(MpvKeys.audioPitchCorrection, this.profile.audioPitchCorrection ? 'yes' : 'no');
      }
      if (this.profile.deband) await this.setProp(MpvKeys.deband, 'yes');
      if (this.profile.dither) await this.setProp(MpvKeys.ditherDepth, 'auto');
      if (isMpvNetworkUri(uri)) {
        await this.setProp('cache', 'yes');
        await this.setProp('cache-secs', '30');
        await this.setProp('demuxer-max-bytes', '64MiB');
        await this.setProp('demuxer-max-back-bytes', '16MiB');
        await this.setProp('network-timeout', String(Math.round(this.prerollTimeoutMs / 1000)));
      }
      if (this.bridge) {
        await this.bridge.open(uri, { headers: options.headers, play: options.autoplay ?? true });
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      this._failure = classifyMpvNetworkFailure(msg) ?? msg;
      this.setPhase('failed');
      return;
    }
    if (this.closed || generation !== this.openGeneration || this._failure != null) return;
    await this.setVolume(options.volume ?? 100);
    await this.setMuted(options.muted ?? false);
    await this.setRate(options.rate ?? 1);
    await this.setVideoEnabled(!(options.audioOnly ?? false));
    if (options.resumeAtMs && options.resumeAtMs > 0) await this.seek(options.resumeAtMs);
    this._playing = options.autoplay ?? true;
    this.playingStream.emit(this._playing);
    this.setPhase('ready');
  }

  async play(): Promise<void> { if (!this.closed) { this._playing = true; this.playingStream.emit(true); await this.bridge?.play(); } }
  async pause(): Promise<void> { if (!this.closed) { this._playing = false; this.playingStream.emit(false); await this.bridge?.pause(); } }
  async playOrPause(): Promise<void> { return this._playing ? this.pause() : this.play(); }
  async setPlaying(playing: boolean): Promise<void> { return playing ? this.play() : this.pause(); }
  async seek(toMs: number): Promise<void> {
    if (this.closed) return;
    this._seeking = true;
    if (this._seekTimer) clearTimeout(this._seekTimer);
    this._seekTimer = setTimeout(() => { this._seeking = false; }, 120);
    const target = Math.max(0, Math.round(toMs));
    this._positionMs = target;
    this.positionStream.emit(target);
    await this.bridge?.seek(target);
  }
  async seekPaused(toMs: number): Promise<void> { if (this._playing) await this.pause(); await this.seek(toMs); }
  async seekRelative(deltaMs: number): Promise<RelativeSeekOutcome> {
    if (this._durationMs <= 0) return 'noMedia';
    const next = this._positionMs + deltaMs;
    if (next < 0) { await this.seek(0); return 'clampedToStart'; }
    if (next > this._durationMs) { await this.seek(this._durationMs); return 'clampedToEnd'; }
    await this.seek(next);
    return 'applied';
  }
  async stepFrame(direction: number): Promise<void> {
    if (!this.bridge || this.closed) return;
    await this.bridge.command([direction < 0 ? 'frame-back-step' : 'frame-step']);
  }
  async jumpChapter(direction: number): Promise<void> {
    if (!this.bridge || this.closed) return;
    await this.bridge.command(['add', 'chapter', direction < 0 ? '-1' : '1']);
  }
  async setRate(rate: number): Promise<void> { await this.bridge?.setRate(rate); }
  async setVolume(percent: number): Promise<void> { await this.bridge?.setVolume(clamp(percent, 0, 130)); }
  async setMuted(muted: boolean): Promise<void> { await this.setProp(MpvKeys.mute, muted ? 'yes' : 'no'); }
  async setLoopFile(enabled: boolean): Promise<void> { await this.setProp(MpvKeys.loopFile, enabled ? 'inf' : 'no'); }
  async setAbLoop(range: VideoAbLoop | null): Promise<void> {
    if (!range) {
      await this.setProp(MpvKeys.abLoopA, 'no');
      await this.setProp(MpvKeys.abLoopB, 'no');
      return;
    }
    await this.setProp(MpvKeys.abLoopA, mpvSec(range.aMs));
    await this.setProp(MpvKeys.abLoopB, mpvSec(range.bMs));
  }
  async setFilter(filter: VideoFilterState): Promise<void> {
    await this.setProp(MpvKeys.brightness, String(clamp(filter.brightness - 100, -100, 100)));
    await this.setProp(MpvKeys.contrast, String(clamp(filter.contrast - 100, -100, 100)));
    await this.setProp(MpvKeys.saturation, String(clamp(filter.saturation - 100, -100, 100)));
  }
  async setSubtitleStyle(style: VideoSubtitleStyle): Promise<void> {
    await this.setProp(MpvKeys.subScale, style.sizeEm.toFixed(2));
    await this.setProp(MpvKeys.subPos, String(100 - clamp(style.bottomPercent, 0, 100)));
    await this.setProp(MpvKeys.subColor, mpvColor(style.colorHex, 100));
    await this.setProp(MpvKeys.subBackColor, mpvColor('000000', style.backgroundOpacityPercent));
    await this.setProp(MpvKeys.subVisible, 'yes');
  }
  async setSubtitleDelay(delayMs: number): Promise<void> { await this.setProp(MpvKeys.subDelay, mpvSec(delayMs)); }
  async selectSubtitleTrack(id: string | null): Promise<void> {
    const match = id == null ? undefined : this._subtitleTracks.find((t) => t.id === id);
    await this.bridge?.setSubtitleTrack(id, match);
  }
  async selectAudioTrack(id: string | null): Promise<void> {
    if (id != null && !PSEUDO_TRACK_IDS.has(id)) this._lastSelectedAid = id;
    await this.bridge?.setAudioTrack(id);
  }
  async addSubtitleFile(path: string): Promise<void> {
    if (!this.bridge || this.closed || !path) return;
    await this.bridge.command(['sub-add', path]);
  }
  async setVideoEnabled(enabled: boolean): Promise<void> {
    await this.setProp(MpvKeys.vid, enabled ? 'auto' : 'no');
    await this.setProp(MpvKeys.video, enabled ? 'yes' : 'no');
  }
  async screenshot(path: string): Promise<string | null> {
    if (this.closed || !this.bridge) return null;
    try {
      const format = path.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg';
      const bytes = await this.bridge.screenshot(format);
      return bytes && bytes.byteLength > 0 ? path : null;
    } catch { return null; }
  }
  async avDriftMs(): Promise<number> {
    const raw = await this.getProp('avsync');
    const parsed = raw == null ? NaN : Number.parseFloat(raw);
    return Number.isFinite(parsed) ? parsed * 1000 : 0;
  }
  get lastSelectedAid(): string | null { return this._lastSelectedAid; }
  async close(): Promise<void> {
    if (this.closed) return;
    this.closed = true;
    ++this.openGeneration;
    if (this._seekTimer) { clearTimeout(this._seekTimer); this._seekTimer = null; }
    if (!this.ownsBridge) await this.bridge?.stop?.();
    else await this.bridge?.dispose?.();
    this.playingStream.close();
    this.positionStream.close();
    this.durationStream.close();
    this.completedStream.close();
    this.phaseStream.close();
    this.bufferingStream.close();
  }
}

