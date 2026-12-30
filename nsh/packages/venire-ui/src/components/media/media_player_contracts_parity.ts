/**
 * 1:1 TypeScript parity port of `flutter/packages/venire_media_player`:
 * - `src/contracts/media_player_contracts.dart`
 * - `src/model/video_media_kind.dart` (re-exported from `./media_player_kind_parity`)
 * - `src/model/web_media_source.dart` (re-exported from `./media_player_web_source_parity`)
 * - `src/subtitle/video_subtitle.dart` (re-exported from `./media_player_subtitle_parity`)
 * Zero DOM / Node dependencies; pure runtime-agnostic TS. Durations are in ms.
 */

export * from "./media_player_kind_parity";
export * from "./media_player_web_source_parity";
export * from "./media_player_subtitle_parity";

export type MediaStreamLike<T> = {
  subscribe(listener: (value: T) => void): { unsubscribe(): void };
};

export interface Listenable {
  addListener(listener: () => void): void;
  removeListener(listener: () => void): void;
}

// ===========================================================================
// 4. contracts/media_player_contracts.dart
// ===========================================================================

export class MediaBackendCapabilities {
  readonly supportsSubtitles: boolean;
  readonly supportsExternalSubtitles: boolean;
  readonly supportsChapters: boolean;
  readonly supportsFilters: boolean;
  readonly supportsAudioTracks: boolean;
  readonly supportsFrameStep: boolean;
  readonly supportsScreenshot: boolean;
  readonly supportsPiP: boolean;
  constructor(init: Partial<MediaBackendCapabilities> = {}) {
    this.supportsSubtitles = init.supportsSubtitles ?? true;
    this.supportsExternalSubtitles = init.supportsExternalSubtitles ?? true;
    this.supportsChapters = init.supportsChapters ?? true;
    this.supportsFilters = init.supportsFilters ?? true;
    this.supportsAudioTracks = init.supportsAudioTracks ?? true;
    this.supportsFrameStep = init.supportsFrameStep ?? true;
    this.supportsScreenshot = init.supportsScreenshot ?? true;
    this.supportsPiP = init.supportsPiP ?? false;
  }
}

export class MediaPlaylistItem {
  readonly id: string; readonly title: string; readonly source: string;
  readonly subtitle?: string | null; readonly sourceKey?: string | null;
  readonly duration?: number | null; readonly initialPosition?: number | null;
  readonly thumbnailSource?: string | null;
  readonly headers: Readonly<Record<string, string>>;
  readonly extras: Readonly<Record<string, unknown>>;
  constructor(init: {
    id: string; title: string; source: string; subtitle?: string | null; sourceKey?: string | null;
    duration?: number | null; initialPosition?: number | null; thumbnailSource?: string | null;
    headers?: Readonly<Record<string, string>>; extras?: Readonly<Record<string, unknown>>;
  }) {
    this.id = init.id; this.title = init.title; this.source = init.source;
    this.subtitle = init.subtitle ?? null; this.sourceKey = init.sourceKey ?? null;
    this.duration = init.duration ?? null; this.initialPosition = init.initialPosition ?? null;
    this.thumbnailSource = init.thumbnailSource ?? null;
    this.headers = init.headers ?? Object.freeze({}); this.extras = init.extras ?? Object.freeze({});
  }
  copyWith(patch: Partial<MediaPlaylistItem>): MediaPlaylistItem {
    return new MediaPlaylistItem({ ...this, ...patch });
  }
}

export enum MediaResumeMode { off = "off", longVideos = "longVideos", all = "all" }
export const MEDIA_RESUME_LONG_VIDEO_MIN_MS = 10 * 60 * 1000;
export function mediaResumeModeAppliesTo(mode: MediaResumeMode, durationMs?: number | null): boolean {
  if (mode === MediaResumeMode.off) return false;
  if (mode === MediaResumeMode.all) return true;
  return durationMs == null || durationMs <= 0 || durationMs >= MEDIA_RESUME_LONG_VIDEO_MIN_MS;
}

export enum MediaPlayerBackendKind { rossi = "rossi", fushi = "fushi", webview = "webview" }
export function parseMediaPlayerBackendKind(raw?: string | null): MediaPlayerBackendKind {
  if (raw === "fushi") return MediaPlayerBackendKind.fushi;
  if (raw === "webview" || raw === "web") return MediaPlayerBackendKind.webview;
  return MediaPlayerBackendKind.rossi;
}

export class VideoMediaTrack {
  readonly id: string; readonly title: string; readonly language?: string | null;
  readonly external: boolean; readonly selected: boolean;
  constructor(init: { id: string; title: string; language?: string | null; external?: boolean; selected?: boolean }) {
    this.id = init.id; this.title = init.title; this.language = init.language ?? null;
    this.external = init.external ?? false; this.selected = init.selected ?? false;
  }
  copyWith(patch: Partial<VideoMediaTrack>): VideoMediaTrack { return new VideoMediaTrack({ ...this, ...patch }); }
  toString(): string { return `VideoMediaTrack(${this.id}, ${this.title}, ext=${this.external})`; }
}

export class VideoChapter {
  readonly index: number; readonly title: string; readonly at: number;
  constructor(init: { index: number; title: string; at: number }) {
    this.index = init.index; this.title = init.title; this.at = init.at;
  }
  get start(): number { return this.at; }
  equals(other: VideoChapter): boolean { return other.index === this.index && other.title === this.title && other.at === this.at; }
}

export class VideoMetadata {
  static readonly unknown = new VideoMetadata({ duration: 0 });
  readonly duration: number; readonly width: number; readonly height: number;
  readonly frameRate?: number | null; readonly bitrateKbps?: number | null;
  readonly videoCodec?: string | null; readonly audioCodec?: string | null;
  readonly chapters: readonly VideoChapter[]; readonly sarNum: number; readonly sarDen: number; readonly rotate?: number | null;
  constructor(init: {
    duration: number; width?: number; height?: number; frameRate?: number | null; bitrateKbps?: number | null;
    videoCodec?: string | null; audioCodec?: string | null; chapters?: readonly VideoChapter[];
    sarNum?: number; sarDen?: number; rotate?: number | null;
  }) {
    this.duration = init.duration; this.width = init.width ?? 0; this.height = init.height ?? 0;
    this.frameRate = init.frameRate ?? null; this.bitrateKbps = init.bitrateKbps ?? null;
    this.videoCodec = init.videoCodec ?? null; this.audioCodec = init.audioCodec ?? null;
    this.chapters = init.chapters ?? []; this.sarNum = init.sarNum ?? 1; this.sarDen = init.sarDen ?? 1;
    this.rotate = init.rotate ?? null;
  }
  get normalizedSar(): readonly [number, number] { return VideoMetadata.normalizeSar(this.sarNum, this.sarDen); }
  static normalizeSar(num: number, den: number): readonly [number, number] {
    if (num <= 0 || den <= 0) return [1, 1];
    const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
    const g = gcd(Math.trunc(num), Math.trunc(den));
    return [Math.trunc(num / g), Math.trunc(den / g)];
  }
}

export class VideoFilterState {
  static readonly neutral = new VideoFilterState();
  readonly brightness: number; readonly contrast: number; readonly saturation: number;
  constructor(init: Partial<Pick<VideoFilterState, "brightness" | "contrast" | "saturation">> = {}) {
    this.brightness = init.brightness ?? 100; this.contrast = init.contrast ?? 100; this.saturation = init.saturation ?? 100;
  }
  get isDefault(): boolean { return this.brightness === 100 && this.contrast === 100 && this.saturation === 100; }
  copyWith(patch: Partial<Pick<VideoFilterState, "brightness" | "contrast" | "saturation">>): VideoFilterState {
    return new VideoFilterState({ ...this, ...patch });
  }
}

export class VideoSubtitleStyle {
  readonly sizeEm: number; readonly colorHex: string;
  readonly backgroundOpacityPercent: number; readonly bottomPercent: number;
  constructor(init: Partial<VideoSubtitleStyle> = {}) {
    this.sizeEm = init.sizeEm ?? 1.0; this.colorHex = init.colorHex ?? "ffffff";
    this.backgroundOpacityPercent = init.backgroundOpacityPercent ?? 70; this.bottomPercent = init.bottomPercent ?? 5;
  }
}

export class VideoAbLoop {
  readonly a: number; readonly b: number;
  constructor(init: { a: number; b: number }) { this.a = init.a; this.b = init.b; }
  contains(position: number): boolean { return position >= this.a && position <= this.b; }
}

export enum VideoEnginePhase { idle = "idle", opening = "opening", prerolling = "prerolling", ready = "ready", failed = "failed" }
export enum RelativeSeekOutcome { applied = "applied", clampedToStart = "clampedToStart", clampedToEnd = "clampedToEnd", noMedia = "noMedia" }

export class VideoOpenOptions {
  readonly autoplay: boolean; readonly resumeAt?: number | null; readonly hardwareDecode: boolean;
  readonly deinterlace: boolean; readonly audioOnly: boolean; readonly volume: number;
  readonly muted: boolean; readonly rate: number; readonly headers: Readonly<Record<string, string>>;
  readonly mimeType?: string | null;
  constructor(init: Partial<VideoOpenOptions> = {}) {
    this.autoplay = init.autoplay ?? true; this.resumeAt = init.resumeAt ?? null;
    this.hardwareDecode = init.hardwareDecode ?? true; this.deinterlace = init.deinterlace ?? false;
    this.audioOnly = init.audioOnly ?? false; this.volume = init.volume ?? 100;
    this.muted = init.muted ?? false; this.rate = init.rate ?? 1.0;
    this.headers = init.headers ?? Object.freeze({}); this.mimeType = init.mimeType ?? null;
  }
}

export interface VideoTransport {
  readonly playingStream: MediaStreamLike<boolean>;
  readonly positionStream: MediaStreamLike<number>;
  readonly durationStream: MediaStreamLike<number>;
  readonly completedStream: MediaStreamLike<boolean>;
  readonly phaseStream: MediaStreamLike<VideoEnginePhase>;
  readonly bufferingStream?: MediaStreamLike<boolean>;
  readonly metadata: VideoMetadata; readonly position: number; readonly duration: number;
  readonly bufferedPosition?: number; readonly isPlaying: boolean; readonly isBuffering?: boolean; readonly isSeeking: boolean;
  readonly subtitleTracks: readonly VideoMediaTrack[]; readonly audioTracks: readonly VideoMediaTrack[];
  readonly failureReason: string | null;
  open(uri: string, options?: VideoOpenOptions): Promise<void>;
  close(): Promise<void>; play(): Promise<void>; pause(): Promise<void>; playOrPause(): Promise<void>;
  setPlaying(playing: boolean): Promise<void>; seek(to: number): Promise<void>;
  seekRelative(delta: number): Promise<RelativeSeekOutcome>; seekPaused(to: number): Promise<void>;
  stepFrame(direction: number): Promise<void>; jumpChapter(direction: number): Promise<void>;
  setRate(rate: number): Promise<void>; setVolume(percent: number): Promise<void>; setMuted(muted: boolean): Promise<void>;
  setLoopFile(enabled: boolean): Promise<void>; setAbLoop(range: VideoAbLoop | null): Promise<void>;
  setFilter(filter: VideoFilterState): Promise<void>; setSubtitleStyle(style: VideoSubtitleStyle): Promise<void>;
  setSubtitleDelay(delay: number): Promise<void>; selectSubtitleTrack(id: string | null): Promise<void>;
  selectAudioTrack(id: string | null): Promise<void>; addSubtitleFile(path: string): Promise<void>;
  setVideoEnabled(enabled: boolean): Promise<void>; screenshot(path: string): Promise<string | null>;
  avDriftMs(): Promise<number>;
}

export interface MediaPlayerBackend {
  readonly backendId: string;
  readonly capabilities: MediaBackendCapabilities;
  createTransport(): VideoTransport;
}

export interface MediaPlaybackReadView extends Listenable {
  readonly isPlaying: boolean; readonly position: number | null;
  readonly duration: number | null; readonly subtitleDelay: number; readonly speed: number;
}

export abstract class FushiMediaAdapter implements MediaPlayerBackend {
  abstract readonly backendId: string;
  abstract readonly capabilities: MediaBackendCapabilities;
  get resumeMode(): MediaResumeMode { return MediaResumeMode.all; }
  abstract createTransport(): VideoTransport;
  buildOpenOptions(item: MediaPlaylistItem): VideoOpenOptions {
    return new VideoOpenOptions({
      resumeAt: mediaResumeModeAppliesTo(this.resumeMode, item.duration) ? item.initialPosition : null,
      headers: item.headers,
    });
  }
}

export class FushiMediaHostRegistry {
  static readonly instance = new FushiMediaHostRegistry();
  liveHostAdapter: FushiMediaAdapter | null = null;
  private constructor() {}
  get hasLiveHostController(): boolean { return this.liveHostAdapter !== null; }
}

export class FushiMpvProfile {
  readonly hardwareDecode: boolean; readonly deinterlace: boolean;
  readonly audioPitchCorrection: boolean; readonly deband: boolean;
  readonly dither: boolean; readonly enableAudioRecovery: boolean; readonly enablePlayableEndFix: boolean;
  constructor(init: Partial<FushiMpvProfile> = {}) {
    this.hardwareDecode = init.hardwareDecode ?? true; this.deinterlace = init.deinterlace ?? false;
    this.audioPitchCorrection = init.audioPitchCorrection ?? true; this.deband = init.deband ?? false;
    this.dither = init.dither ?? false; this.enableAudioRecovery = init.enableAudioRecovery ?? true;
    this.enablePlayableEndFix = init.enablePlayableEndFix ?? true;
  }
  static rossiDefaults(init: { hardwareDecode?: boolean; deinterlace?: boolean } = {}): FushiMpvProfile {
    return new FushiMpvProfile({
      hardwareDecode: init.hardwareDecode ?? true, deinterlace: init.deinterlace ?? false,
      audioPitchCorrection: false, deband: false, dither: false,
      enableAudioRecovery: false, enablePlayableEndFix: false,
    });
  }
  copyWith(patch: Partial<FushiMpvProfile>): FushiMpvProfile { return new FushiMpvProfile({ ...this, ...patch }); }
  equals(o: FushiMpvProfile): boolean {
    return o.hardwareDecode === this.hardwareDecode && o.deinterlace === this.deinterlace &&
      o.audioPitchCorrection === this.audioPitchCorrection && o.deband === this.deband &&
      o.dither === this.dither && o.enableAudioRecovery === this.enableAudioRecovery &&
      o.enablePlayableEndFix === this.enablePlayableEndFix;
  }
}

export class FushiCompatMediaBackend extends FushiMediaAdapter {
  override readonly backendId = "fushi.mpv_compat";
  override readonly capabilities = new MediaBackendCapabilities({
    supportsPiP: true, supportsChapters: true, supportsSubtitles: true, supportsExternalSubtitles: true,
    supportsFilters: true, supportsAudioTracks: true, supportsFrameStep: true, supportsScreenshot: true,
  });
  private readonly _resumeMode: MediaResumeMode;
  readonly profile: FushiMpvProfile;
  readonly transportFactory?: (profile: FushiMpvProfile) => VideoTransport;
  constructor(init: {
    resumeMode?: MediaResumeMode; profile?: FushiMpvProfile;
    transportFactory?: (profile: FushiMpvProfile) => VideoTransport;
  } = {}) {
    super();
    this._resumeMode = init.resumeMode ?? MediaResumeMode.all;
    this.profile = init.profile ?? new FushiMpvProfile();
    this.transportFactory = init.transportFactory;
  }
  override get resumeMode(): MediaResumeMode { return this._resumeMode; }
  override createTransport(): VideoTransport {
    if (!this.transportFactory) {
      throw new Error("FushiCompatMediaBackend requires a transportFactory when invoked in pure TS host");
    }
    return this.transportFactory(this.profile);
  }
}

export function resolveMediaPlayerBackend(options: {
  kind?: MediaPlayerBackendKind; hardwareDecode?: boolean; deinterlace?: boolean;
  fushiProfile?: FushiMpvProfile | null; resumeMode?: MediaResumeMode;
  liveFushiAdapter?: FushiMediaAdapter | null;
  rossiFactory?: (profile: FushiMpvProfile) => MediaPlayerBackend;
  webviewFactory?: () => MediaPlayerBackend;
  fushiFallbackFactory?: (profile: FushiMpvProfile, resumeMode: MediaResumeMode) => MediaPlayerBackend;
} = {}): MediaPlayerBackend {
  const kind = options.kind ?? MediaPlayerBackendKind.rossi;
  const hardwareDecode = options.hardwareDecode ?? true;
  const deinterlace = options.deinterlace ?? false;
  const resumeMode = options.resumeMode ?? MediaResumeMode.all;
  if (kind === MediaPlayerBackendKind.fushi) {
    const registered = options.liveFushiAdapter ?? FushiMediaHostRegistry.instance.liveHostAdapter;
    if (registered) return registered;
    const profile = options.fushiProfile ?? new FushiMpvProfile({ hardwareDecode, deinterlace });
    return options.fushiFallbackFactory
      ? options.fushiFallbackFactory(profile, resumeMode)
      : new FushiCompatMediaBackend({ resumeMode, profile });
  }
  if (kind === MediaPlayerBackendKind.webview) {
    if (options.webviewFactory) return options.webviewFactory();
    throw new Error("WebViewMediaPlayerBackend requires a webviewFactory in pure TS host");
  }
  const rossiProfile = FushiMpvProfile.rossiDefaults({ hardwareDecode, deinterlace });
  if (options.rossiFactory) return options.rossiFactory(rossiProfile);
  return new FushiCompatMediaBackend({ resumeMode, profile: rossiProfile });
}
