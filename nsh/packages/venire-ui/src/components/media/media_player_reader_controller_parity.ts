/**
 * 1:1 TypeScript parity port of `reader_video_controller.dart` and `video_action_dispatch.dart`.
 */
import {
  abContains,
  clamp,
  type MediaPlaylistItem,
  type ScreenshotDirectoryResolver,
  type VideoAbLoop,
  type VideoChapter,
  type VideoEnginePhase,
  type VideoFilterState,
  type VideoTransport,
} from './media_player_mpv_transport_parity';

// ---------------------------------------------------------------------------
// 2. reader_video_controller.dart
// ---------------------------------------------------------------------------

export enum ReaderVideoLoopMode { list = 'list', single = 'single', none = 'none' }
export function nextReaderVideoLoopMode(mode: ReaderVideoLoopMode): ReaderVideoLoopMode {
  return mode === ReaderVideoLoopMode.list ? ReaderVideoLoopMode.single
    : mode === ReaderVideoLoopMode.single ? ReaderVideoLoopMode.none : ReaderVideoLoopMode.list;
}

export class ReaderVideoSnapshot {
  static readonly empty = new ReaderVideoSnapshot({
    playing: false, currentTimeMs: 0, durationMs: 0, volume: 1.0, muted: false,
    playbackRate: 1.0, minimumPlaybackRate: 0.25, maximumPlaybackRate: 16.0, playbackRateStep: 0.25,
    loopMode: ReaderVideoLoopMode.list, seekMode: false, active: false,
  });
  readonly playing: boolean;
  readonly currentTimeMs: number;
  readonly durationMs: number;
  readonly volume: number;
  readonly muted: boolean;
  readonly playbackRate: number;
  readonly minimumPlaybackRate: number;
  readonly maximumPlaybackRate: number;
  readonly playbackRateStep: number;
  readonly loopMode: ReaderVideoLoopMode;
  readonly seekMode: boolean;
  readonly active: boolean;
  readonly phase: VideoEnginePhase;
  readonly buffering: boolean;
  readonly bufferedPositionMs: number;
  readonly abLoop: VideoAbLoop | null;
  readonly audioOnly: boolean;
  readonly failureReason: string | null;
  readonly playlist: readonly MediaPlaylistItem[];
  readonly currentPlaylistIndex: number;
  readonly isFullscreen: boolean;
  readonly chapters: readonly VideoChapter[];
  readonly backendId: string | null;

  constructor(p: {
    playing: boolean; currentTimeMs: number; durationMs: number; volume: number; muted: boolean;
    playbackRate: number; minimumPlaybackRate: number; maximumPlaybackRate: number; playbackRateStep: number;
    loopMode: ReaderVideoLoopMode; seekMode: boolean; active: boolean;
    phase?: VideoEnginePhase; buffering?: boolean; bufferedPositionMs?: number;
    abLoop?: VideoAbLoop | null; audioOnly?: boolean; failureReason?: string | null;
    playlist?: readonly MediaPlaylistItem[]; currentPlaylistIndex?: number;
    isFullscreen?: boolean; chapters?: readonly VideoChapter[]; backendId?: string | null;
  }) {
    this.playing = p.playing; this.currentTimeMs = p.currentTimeMs; this.durationMs = p.durationMs;
    this.volume = p.volume; this.muted = p.muted; this.playbackRate = p.playbackRate;
    this.minimumPlaybackRate = p.minimumPlaybackRate; this.maximumPlaybackRate = p.maximumPlaybackRate;
    this.playbackRateStep = p.playbackRateStep; this.loopMode = p.loopMode; this.seekMode = p.seekMode;
    this.active = p.active; this.phase = p.phase ?? 'idle'; this.buffering = p.buffering ?? false;
    this.bufferedPositionMs = p.bufferedPositionMs ?? 0; this.abLoop = p.abLoop ?? null;
    this.audioOnly = p.audioOnly ?? false; this.failureReason = p.failureReason ?? null;
    this.playlist = p.playlist ?? []; this.currentPlaylistIndex = p.currentPlaylistIndex ?? -1;
    this.isFullscreen = p.isFullscreen ?? false; this.chapters = p.chapters ?? [];
    this.backendId = p.backendId ?? null;
  }
  get currentItem(): MediaPlaylistItem | null {
    return this.currentPlaylistIndex >= 0 && this.currentPlaylistIndex < this.playlist.length
      ? this.playlist[this.currentPlaylistIndex] : null;
  }
  get hasNextItem(): boolean { return this.currentPlaylistIndex >= 0 && this.currentPlaylistIndex + 1 < this.playlist.length; }
  get hasPreviousItem(): boolean { return this.currentPlaylistIndex > 0; }
  get ready(): boolean { return this.phase === 'ready' || this.phase === 'prerolling'; }
  get progress(): number { return this.durationMs === 0 ? 0 : clamp(this.currentTimeMs / this.durationMs, 0, 1); }

  copyWith(patch: Partial<{
    playing: boolean; currentTimeMs: number; durationMs: number; volume: number; muted: boolean;
    playbackRate: number; loopMode: ReaderVideoLoopMode; seekMode: boolean; active: boolean;
    phase: VideoEnginePhase; buffering: boolean; bufferedPositionMs: number;
    abLoop: VideoAbLoop | null; clearAbLoop: boolean; audioOnly: boolean;
    failureReason: string | null; clearFailureReason: boolean;
    playlist: readonly MediaPlaylistItem[]; currentPlaylistIndex: number;
    isFullscreen: boolean; chapters: readonly VideoChapter[]; backendId: string | null;
  }>): ReaderVideoSnapshot {
    return new ReaderVideoSnapshot({
      playing: patch.playing ?? this.playing, currentTimeMs: patch.currentTimeMs ?? this.currentTimeMs,
      durationMs: patch.durationMs ?? this.durationMs, volume: patch.volume ?? this.volume,
      muted: patch.muted ?? this.muted, playbackRate: patch.playbackRate ?? this.playbackRate,
      minimumPlaybackRate: this.minimumPlaybackRate, maximumPlaybackRate: this.maximumPlaybackRate,
      playbackRateStep: this.playbackRateStep, loopMode: patch.loopMode ?? this.loopMode,
      seekMode: patch.seekMode ?? this.seekMode, active: patch.active ?? this.active,
      phase: patch.phase ?? this.phase, buffering: patch.buffering ?? this.buffering,
      bufferedPositionMs: patch.bufferedPositionMs ?? this.bufferedPositionMs,
      abLoop: patch.clearAbLoop ? null : (patch.abLoop ?? this.abLoop),
      audioOnly: patch.audioOnly ?? this.audioOnly,
      failureReason: patch.clearFailureReason ? null : (patch.failureReason ?? this.failureReason),
      playlist: patch.playlist ?? this.playlist,
      currentPlaylistIndex: patch.currentPlaylistIndex ?? this.currentPlaylistIndex,
      isFullscreen: patch.isFullscreen ?? this.isFullscreen,
      chapters: patch.chapters ?? this.chapters, backendId: patch.backendId ?? this.backendId,
    });
  }
}

export function normalizePlaybackRateRuntime(opts: { min?: number; max?: number; step?: number } = {}): { min: number; max: number; step: number } {
  const min = Math.max(0.05, opts.min ?? 0.25);
  const max = Math.max(min, opts.max ?? 16);
  const step = Math.max(0.01, opts.step ?? 0.25);
  return { min, max, step };
}

export interface ReaderVideoHost {
  onVideoListEnded(): void;
  onVideoProgress(progress: VideoPlaybackProgress): void;
}

export class VideoPlaybackProgress {
  constructor(
    readonly key: string,
    readonly positionMs: number,
    readonly durationMs: number,
    readonly completed: boolean,
  ) {}
  static isCompletedAt(positionMs: number, durationMs: number): boolean {
    if (durationMs <= 0) return false;
    const tolerance = Math.min(5000, Math.round(durationMs * 0.05));
    return positionMs >= durationMs - tolerance;
  }
  static restorePosition(positionMs: number, durationMs: number, completed: boolean): number | null {
    if (completed || positionMs <= 0 || positionMs >= durationMs - 5000) return null;
    return positionMs;
  }
}

export class ReaderVideoController {
  host: ReaderVideoHost;
  readonly progressKey: string;
  private readonly onPlaylistItemRequested?: (index: number, item: MediaPlaylistItem) => void | Promise<void>;
  private readonly onFullscreenChanged?: (fullscreen: boolean) => void;
  private readonly listeners = new Set<() => void>();
  private readonly unsubs: Array<() => void> = [];
  private _transport: VideoTransport | null;
  private _snapshot: ReaderVideoSnapshot;
  private _progressTimer: ReturnType<typeof setInterval> | null = null;
  private _previousPlaybackRate = 1.0;
  private _endedFired = false;
  private _lastReportedMs = 0;
  private _disposed = false;
  private _advancingPlaylist = false;
  private _pointAMs: number | null = null;
  private _subtitleDelayMs = 0;
  private _handoffHeaders: Readonly<Record<string, string>> | null = null;

  constructor(opts: {
    host: ReaderVideoHost;
    progressKey: string;
    transport?: VideoTransport | null;
    rateRuntime?: { min?: number; max?: number; step?: number };
    playlist?: readonly MediaPlaylistItem[];
    currentPlaylistIndex?: number;
    onPlaylistItemRequested?: (index: number, item: MediaPlaylistItem) => void | Promise<void>;
    onFullscreenChanged?: (fullscreen: boolean) => void;
    backendId?: string | null;
  }) {
    this.host = opts.host;
    this.progressKey = opts.progressKey;
    this._transport = opts.transport ?? null;
    this.onPlaylistItemRequested = opts.onPlaylistItemRequested;
    this.onFullscreenChanged = opts.onFullscreenChanged;
    const r = normalizePlaybackRateRuntime(opts.rateRuntime);
    const playlist = opts.playlist ? [...opts.playlist] : [];
    const currentPlaylistIndex = playlist.length === 0 ? -1 : clamp(opts.currentPlaylistIndex ?? -1, 0, playlist.length - 1);
    this._snapshot = new ReaderVideoSnapshot({
      playing: false, currentTimeMs: 0, durationMs: 0, volume: 1.0, muted: false,
      playbackRate: 1.0, minimumPlaybackRate: r.min, maximumPlaybackRate: r.max, playbackRateStep: r.step,
      loopMode: ReaderVideoLoopMode.list, seekMode: false, active: this._transport != null,
      phase: 'idle', playlist, currentPlaylistIndex, backendId: opts.backendId ?? null,
    });
  }

  get snapshot(): ReaderVideoSnapshot { return this._snapshot; }
  get transport(): VideoTransport | null { return this._transport; }
  get isDisposed(): boolean { return this._disposed; }
  get subtitleDelayMs(): number { return this._subtitleDelayMs; }
  get handoffHeaders(): Readonly<Record<string, string>> | null { return this._handoffHeaders; }
  get markedPointAMs(): number | null { return this._pointAMs; }
  addListener(fn: () => void): () => void { this.listeners.add(fn); return () => { this.listeners.delete(fn); }; }
  private notify(): void { if (!this._disposed) for (const fn of [...this.listeners]) fn(); }
  private update(next: ReaderVideoSnapshot): void { if (!this._disposed) { this._snapshot = next; this.notify(); } }
  recordHandoffHeaders(headers: Readonly<Record<string, string>>): void { this._handoffHeaders = Object.freeze({ ...headers }); }
  rebindHost(nextHost: ReaderVideoHost): void { this.host = nextHost; }

  async attach(transport: VideoTransport): Promise<void> {
    await this.detach();
    if (this._disposed) return;
    this._transport = transport;
    this._endedFired = false;
    this.update(this._snapshot.copyWith({
      durationMs: transport.durationMs, currentTimeMs: transport.positionMs,
      playing: transport.isPlaying, buffering: transport.isBuffering,
      bufferedPositionMs: transport.bufferedPositionMs, chapters: [...transport.metadata.chapters],
      clearFailureReason: true, active: true,
    }));
    this.unsubs.push(
      transport.playingStream.subscribe((playing) => this.update(this._snapshot.copyWith({ playing }))),
      transport.bufferingStream.subscribe((buffering) => this.update(this._snapshot.copyWith({ buffering, bufferedPositionMs: transport.bufferedPositionMs }))),
      transport.positionStream.subscribe((pos) => this.onPosition(pos)),
      transport.durationStream.subscribe((durationMs) => this.update(this._snapshot.copyWith({ durationMs, chapters: [...transport.metadata.chapters] }))),
      transport.completedStream.subscribe((done) => { if (!done) { this._endedFired = false; return; } this.onEnded(); }),
      transport.phaseStream.subscribe((phase) => this.update(this._snapshot.copyWith({
        phase, playing: phase === 'failed' ? false : undefined, buffering: phase === 'failed' ? false : undefined,
        chapters: [...transport.metadata.chapters],
        failureReason: phase === 'failed' ? transport.failureReason : null,
        clearFailureReason: phase !== 'failed',
      }))),
    );
    this._progressTimer = setInterval(() => this.flushProgress(), 5000);
  }

  async detach(): Promise<void> {
    if (this._progressTimer) { clearInterval(this._progressTimer); this._progressTimer = null; }
    while (this.unsubs.length > 0) this.unsubs.pop()?.();
    this.flushProgress();
    this._transport = null;
    this.update(this._snapshot.copyWith({ active: false, playing: false }));
  }

  dispose(): void {
    this._disposed = true;
    this._handoffHeaders = null;
    void this.detach();
    this.listeners.clear();
  }

  private onPosition(positionMs: number): void {
    let next = positionMs;
    const ab = this._snapshot.abLoop;
    if (ab && next > ab.bMs && abContains(ab, this._lastReportedMs)) {
      void this._transport?.seek(ab.aMs);
      next = ab.aMs;
    }
    this._lastReportedMs = next;
    this.update(this._snapshot.copyWith({ currentTimeMs: next, bufferedPositionMs: this._transport?.bufferedPositionMs }));
  }

  private onEnded(): void {
    if (this._endedFired) return;
    this._endedFired = true;
    this.flushProgress();
    if (this._snapshot.loopMode === ReaderVideoLoopMode.list) {
      if (this.onPlaylistItemRequested && this._snapshot.hasNextItem && !this._advancingPlaylist) {
        this._advancingPlaylist = true;
        void this.nextPlaylistItem().finally(() => { this._advancingPlaylist = false; });
        return;
      }
      this.host.onVideoListEnded();
    } else {
      this.update(this._snapshot.copyWith({ playing: false }));
    }
  }

  flushProgress(): void {
    const durationMs = this._snapshot.durationMs;
    if (durationMs <= 0) return;
    const positionMs = this._snapshot.currentTimeMs;
    this.host.onVideoProgress(new VideoPlaybackProgress(
      this.progressKey, positionMs, durationMs, VideoPlaybackProgress.isCompletedAt(positionMs, durationMs),
    ));
  }

  setPlaylist(items: readonly MediaPlaylistItem[], currentIndex = 0): void {
    const nextIndex = items.length === 0 ? -1 : clamp(currentIndex, 0, items.length - 1);
    this.update(this._snapshot.copyWith({ playlist: [...items], currentPlaylistIndex: nextIndex }));
  }
  async selectPlaylistIndex(index: number): Promise<boolean> {
    if (index < 0 || index >= this._snapshot.playlist.length) return false;
    this.flushProgress();
    this.update(this._snapshot.copyWith({ currentPlaylistIndex: index }));
    await this.onPlaylistItemRequested?.(index, this._snapshot.playlist[index]);
    return true;
  }
  async nextPlaylistItem(): Promise<boolean> { return this._snapshot.hasNextItem ? this.selectPlaylistIndex(this._snapshot.currentPlaylistIndex + 1) : false; }
  async previousPlaylistItem(): Promise<boolean> { return this._snapshot.hasPreviousItem ? this.selectPlaylistIndex(this._snapshot.currentPlaylistIndex - 1) : false; }
  setFullscreen(value: boolean): void {
    if (this._snapshot.isFullscreen === value) return;
    this.update(this._snapshot.copyWith({ isFullscreen: value }));
    this.onFullscreenChanged?.(value);
  }
  toggleFullscreen(): void { this.setFullscreen(!this._snapshot.isFullscreen); }
  async togglePlay(): Promise<boolean> {
    if (!this._transport) return false;
    if (this._snapshot.playing) await this._transport.pause(); else await this._transport.play();
    return true;
  }
  async setPlaying(playing: boolean): Promise<boolean> {
    if (!this._transport) return false;
    await this._transport.setPlaying(playing);
    return true;
  }
  private clampRange(ms: number): number { return clamp(ms, 0, this._snapshot.durationMs); }
  async seek(toMs: number): Promise<boolean> {
    if (!this._transport) return false;
    const target = this.clampRange(toMs);
    this._endedFired = false;
    await this._transport.seek(target);
    this.update(this._snapshot.copyWith({ currentTimeMs: target }));
    return true;
  }
  seekFraction(fraction: number): Promise<boolean> { return this.seek(this._snapshot.durationMs * clamp(fraction, 0, 1)); }
  async seekRelative(deltaMs: number): Promise<boolean> {
    if (!this._transport) return false;
    this._endedFired = false;
    const outcome = await this._transport.seekRelative(deltaMs);
    const resolved = outcome === 'clampedToStart' ? 0 : outcome === 'clampedToEnd' ? this._snapshot.durationMs
      : outcome === 'applied' ? this.clampRange(this._snapshot.currentTimeMs + deltaMs) : this._snapshot.currentTimeMs;
    this.update(this._snapshot.copyWith({ currentTimeMs: resolved }));
    return true;
  }
  seekBackward(): Promise<boolean> { return this.seekRelative(-10_000); }
  seekForward(): Promise<boolean> { return this.seekRelative(10_000); }
  async stepFrame(direction: number): Promise<boolean> {
    if (!this._transport) return false;
    const step = direction < 0 ? -1 : 1;
    await this._transport.stepFrame(step);
    const fps = this._transport.metadata.frameRate;
    const next = fps && fps > 0 ? this.clampRange(this._snapshot.currentTimeMs + Math.round(1000 / fps) * step)
      : this.clampRange(this._transport.positionMs);
    this.update(this._snapshot.copyWith({ currentTimeMs: next }));
    return true;
  }
  async jumpChapter(direction: number): Promise<boolean> {
    if (!this._transport || this._transport.metadata.chapters.length === 0) return false;
    this._endedFired = false;
    await this._transport.jumpChapter(direction);
    this.update(this._snapshot.copyWith({ currentTimeMs: this.clampRange(this._transport.positionMs) }));
    return true;
  }
  jumpToChapter(chapter: VideoChapter): Promise<boolean> { return this.seek(this.clampRange(chapter.atMs)); }
  nextChapter(): Promise<boolean> { return this.jumpChapter(1); }
  previousChapter(): Promise<boolean> { return this.jumpChapter(-1); }
  async setVolume(volume: number): Promise<boolean> {
    if (!this._transport) return false;
    const clamped = clamp(volume, 0, 1);
    this.update(this._snapshot.copyWith({ volume: clamped, muted: clamped === 0 }));
    await this._transport.setVolume(Math.round(clamped * 100));
    await this._transport.setMuted(clamped === 0);
    return true;
  }
  async toggleMute(): Promise<boolean> {
    if (!this._transport) return false;
    const next = !this._snapshot.muted;
    this.update(this._snapshot.copyWith({ muted: next }));
    await this._transport.setMuted(next);
    return true;
  }
  clampPlaybackRate(rate: number): number {
    const s = this._snapshot;
    return clamp(Math.round(rate / s.playbackRateStep) * s.playbackRateStep, s.minimumPlaybackRate, s.maximumPlaybackRate);
  }
  async setPlaybackRate(rate: number): Promise<boolean> {
    if (this._disposed || !this._transport) return false;
    const clamped = this.clampPlaybackRate(rate);
    if (clamped !== 1.0) this._previousPlaybackRate = clamped;
    this.update(this._snapshot.copyWith({ playbackRate: clamped }));
    await this._transport.setRate(clamped);
    return true;
  }
  toggleSpeed(): Promise<boolean> { return this.setPlaybackRate(this._snapshot.playbackRate === 1.0 ? this._previousPlaybackRate : 1.0); }
  async cycleLoopMode(): Promise<void> {
    const next = nextReaderVideoLoopMode(this._snapshot.loopMode);
    this.update(this._snapshot.copyWith({ loopMode: next }));
    if (this._transport) await this._transport.setLoopFile(next === ReaderVideoLoopMode.single);
  }
  async setLoopMode(mode: ReaderVideoLoopMode): Promise<boolean> {
    this.update(this._snapshot.copyWith({ loopMode: mode }));
    if (!this._transport) return false;
    await this._transport.setLoopFile(mode === ReaderVideoLoopMode.single);
    return true;
  }
  toggleSeekMode(): void { this.update(this._snapshot.copyWith({ seekMode: !this._snapshot.seekMode })); }
  tapAbLoop(): void {
    const now = this._snapshot.currentTimeMs;
    if (this._pointAMs == null) { this._pointAMs = now; this.update(this._snapshot.copyWith({ clearAbLoop: true })); return; }
    if (now <= this._pointAMs) { this._pointAMs = null; this.update(this._snapshot.copyWith({ clearAbLoop: true })); void this._transport?.setAbLoop(null); return; }
    const range: VideoAbLoop = { aMs: this._pointAMs, bMs: now };
    this._pointAMs = null;
    this.update(this._snapshot.copyWith({ abLoop: range }));
    void this._transport?.setAbLoop(range);
  }
  clearAbLoop(): void { this._pointAMs = null; this.update(this._snapshot.copyWith({ clearAbLoop: true })); void this._transport?.setAbLoop(null); }
  async setAudioOnly(enabled: boolean): Promise<boolean> {
    this.update(this._snapshot.copyWith({ audioOnly: enabled }));
    if (!this._transport) return false;
    await this._transport.setVideoEnabled(!enabled);
    return true;
  }
  async setFilter(filter: VideoFilterState): Promise<boolean> { if (!this._transport) return false; await this._transport.setFilter(filter); return true; }
  async setSubtitleDelay(delayMs: number): Promise<boolean> {
    if (this._disposed || !this._transport) return false;
    this._subtitleDelayMs = delayMs; this.notify(); await this._transport.setSubtitleDelay(delayMs); return true;
  }
  nudgeSubtitleDelay(deltaMs: number): Promise<boolean> { return this.setSubtitleDelay(this._subtitleDelayMs + deltaMs); }
  async selectSubtitleTrack(id: string | null): Promise<boolean> { if (this._disposed || !this._transport) return false; await this._transport.selectSubtitleTrack(id); this.notify(); return true; }
  async selectAudioTrack(id: string | null): Promise<boolean> { if (this._disposed || !this._transport) return false; await this._transport.selectAudioTrack(id); this.notify(); return true; }
  async addSubtitleFile(path: string): Promise<boolean> { if (this._disposed || !this._transport) return false; await this._transport.addSubtitleFile(path); this.notify(); return true; }
  async readAvDriftMs(): Promise<number> { return (await this._transport?.avDriftMs()) ?? 0; }
  async screenshot(path: string): Promise<string | null> { return (await this._transport?.screenshot(path)) ?? null; }
}

export function formatVideoTime(durationMs: number): string {
  const totalSec = Math.floor(Math.max(0, durationMs) / 1000);
  const two = (v: number): string => String(v).padStart(2, '0');
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return h > 0 ? `${h}:${two(m)}:${two(s)}` : `${two(m)}:${two(s)}`;
}

// ---------------------------------------------------------------------------
// 3. video_action_dispatch.dart
// ---------------------------------------------------------------------------

export class BindingVideoAction {
  static readonly playPause = 'video.play-pause';
  static readonly seekBackward = 'video.seek-backward';
  static readonly seekForward = 'video.seek-forward';
  static readonly seekModeToggle = 'video.seek-mode-toggle';
  static readonly frameStep = 'video.frame-step';
  static readonly frameStepBack = 'video.frame-step-back';
  static readonly speedUp = 'video.speed-up';
  static readonly speedDown = 'video.speed-down';
  static readonly toggleSpeed = 'video.toggle-speed';
  static readonly volumeUp = 'video.volume-up';
  static readonly volumeDown = 'video.volume-down';
  static readonly toggleMute = 'video.toggle-mute';
  static readonly cycleLoop = 'video.cycle-loop';
  static readonly abLoopTap = 'video.ab-loop-tap';
  static readonly abLoopClear = 'video.ab-loop-clear';
  static readonly screenshot = 'video.screenshot';
  static readonly toggleControls = 'video.toggle-controls';
  static readonly toggleSubtitle = 'video.toggle-subtitle';
  static readonly subtitleDelayUp = 'video.subtitle-delay-up';
  static readonly subtitleDelayDown = 'video.subtitle-delay-down';
  static readonly toggleAudioOnly = 'video.toggle-audio-only';
  static readonly toggleFullscreen = 'video.toggle-fullscreen';
  static readonly nextChapter = 'video.next-chapter';
  static readonly previousChapter = 'video.previous-chapter';
}

export const kVideoActionIds: readonly string[] = [
  BindingVideoAction.playPause, BindingVideoAction.seekBackward, BindingVideoAction.seekForward,
  BindingVideoAction.seekModeToggle, BindingVideoAction.frameStep, BindingVideoAction.frameStepBack,
  BindingVideoAction.speedUp, BindingVideoAction.speedDown, BindingVideoAction.toggleSpeed,
  BindingVideoAction.volumeUp, BindingVideoAction.volumeDown, BindingVideoAction.toggleMute,
  BindingVideoAction.cycleLoop, BindingVideoAction.abLoopTap, BindingVideoAction.abLoopClear,
  BindingVideoAction.screenshot, BindingVideoAction.toggleControls, BindingVideoAction.toggleSubtitle,
  BindingVideoAction.subtitleDelayUp, BindingVideoAction.subtitleDelayDown, BindingVideoAction.toggleAudioOnly,
  BindingVideoAction.toggleFullscreen, BindingVideoAction.nextChapter, BindingVideoAction.previousChapter,
];

export class ActiveVideoScope {
  static readonly instance = new ActiveVideoScope();
  controller: ReaderVideoController | null = null;
  lastUiAction: string | null = null;
  private readonly uiListeners = new Set<(actionId: string) => void>();
  get seekModeActive(): boolean { return this.controller?.snapshot.seekMode ?? false; }
  onUiAction(listener: (actionId: string) => void): () => void { this.uiListeners.add(listener); return () => { this.uiListeners.delete(listener); }; }
  publishUiAction(actionId: string): void { this.lastUiAction = actionId; for (const l of [...this.uiListeners]) l(actionId); }
}

export function unawaitedSeek(promise: Promise<boolean>): void { void promise.catch(() => {}); }

export function remapPageTurnToSeekWhenSeekMode(pageActionId: string): boolean {
  const scope = ActiveVideoScope.instance;
  if (!scope.seekModeActive || !scope.controller) return false;
  if (pageActionId === 'reader.next-page' || pageActionId === 'reader.page-right') {
    unawaitedSeek(scope.controller.seekForward());
    return true;
  }
  if (pageActionId === 'reader.previous-page' || pageActionId === 'reader.page-left') {
    unawaitedSeek(scope.controller.seekBackward());
    return true;
  }
  return false;
}

let subtitleDelayStateMs = 0;
let subtitleIndexState = -1;
export function resetVideoSubtitleActionState(): void { subtitleDelayStateMs = 0; subtitleIndexState = -1; }

export function dispatchVideoAction(actionId: string, opts: { screenshotDirResolver?: ScreenshotDirectoryResolver } = {}): boolean {
  const scope = ActiveVideoScope.instance;
  const controller = scope.controller;
  if (!kVideoActionIds.includes(actionId) || !controller) return false;
  const transport = controller.transport;
  switch (actionId) {
    case BindingVideoAction.playPause: unawaitedSeek(controller.togglePlay()); break;
    case BindingVideoAction.seekBackward: unawaitedSeek(controller.seekBackward()); break;
    case BindingVideoAction.seekForward: unawaitedSeek(controller.seekForward()); break;
    case BindingVideoAction.seekModeToggle: controller.toggleSeekMode(); break;
    case BindingVideoAction.frameStep: unawaitedSeek(controller.stepFrame(1)); break;
    case BindingVideoAction.frameStepBack: unawaitedSeek(controller.stepFrame(-1)); break;
    case BindingVideoAction.speedUp: unawaitedSeek(controller.setPlaybackRate(controller.snapshot.playbackRate + controller.snapshot.playbackRateStep)); break;
    case BindingVideoAction.speedDown: unawaitedSeek(controller.setPlaybackRate(controller.snapshot.playbackRate - controller.snapshot.playbackRateStep)); break;
    case BindingVideoAction.toggleSpeed: unawaitedSeek(controller.toggleSpeed()); break;
    case BindingVideoAction.volumeUp: unawaitedSeek(controller.setVolume(controller.snapshot.volume + 0.05)); break;
    case BindingVideoAction.volumeDown: unawaitedSeek(controller.setVolume(controller.snapshot.volume - 0.05)); break;
    case BindingVideoAction.toggleMute: unawaitedSeek(controller.toggleMute()); break;
    case BindingVideoAction.cycleLoop: void controller.cycleLoopMode(); break;
    case BindingVideoAction.abLoopTap: controller.tapAbLoop(); break;
    case BindingVideoAction.abLoopClear: controller.clearAbLoop(); break;
    case BindingVideoAction.screenshot:
      void (async () => {
        const dir = opts.screenshotDirResolver ? await opts.screenshotDirResolver() : '/tmp';
        await controller.screenshot(`${dir}/venire-frame-${Date.now()}.png`);
      })();
      break;
    case BindingVideoAction.toggleSubtitle:
      if (transport && transport.subtitleTracks.length > 0) {
        subtitleIndexState = (subtitleIndexState + 1) % (transport.subtitleTracks.length + 1);
        void transport.selectSubtitleTrack(subtitleIndexState >= transport.subtitleTracks.length ? null : transport.subtitleTracks[subtitleIndexState].id);
      }
      break;
    case BindingVideoAction.subtitleDelayUp: subtitleDelayStateMs += 250; void transport?.setSubtitleDelay(subtitleDelayStateMs); break;
    case BindingVideoAction.subtitleDelayDown: subtitleDelayStateMs -= 250; void transport?.setSubtitleDelay(subtitleDelayStateMs); break;
    case BindingVideoAction.toggleAudioOnly: unawaitedSeek(controller.setAudioOnly(!controller.snapshot.audioOnly)); break;
    case BindingVideoAction.nextChapter: void controller.nextChapter(); break;
    case BindingVideoAction.previousChapter: void controller.previousChapter(); break;
    case BindingVideoAction.toggleControls:
    case BindingVideoAction.toggleFullscreen:
      scope.publishUiAction(actionId);
      break;
  }
  return true;
}

