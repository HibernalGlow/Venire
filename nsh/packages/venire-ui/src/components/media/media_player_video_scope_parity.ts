/**
 * 1:1 Flutter -> NSH parity port of `flutter/packages/venire_media_player/lib/src/view/active_video_scope.dart`:
 * - `MediaFormatSyncCallback`
 * - `VideoLabels`
 * - `ActiveVideoScope`
 * - `VideoSettings`
 * - `VideoSettingsStore`
 */
import {
  MediaPlayerBackendKind, VideoSubtitleStyle, type MediaStreamLike,
} from "./media_player_contracts_parity";
import { VideoAliasRegistry, normalizeMediaFormat } from "./media_player_kind_parity";
import { ReaderVideoController } from "./media_player_reader_controller_parity";
import { ParityChannel, ParityValueNotifier } from "./media_player_fushi_transport";

export type MediaFormatSyncCallback = (args: {
  readonly image: readonly string[];
  readonly video: readonly string[];
  readonly extraVideo: readonly string[];
}) => void;

export interface VideoLabelsInit {
  play?: string; pause?: string; backward?: string; forward?: string; loop?: string; loopSingle?: string; loopOff?: string;
  speed?: string; volume?: string; subtitles?: string; subtitleOff?: string; filters?: string; resetFilters?: string;
  abLoop?: string; abClear?: string; screenshot?: string; audioOnly?: string; seekMode?: string; fullscreen?: string;
  pin?: string; unpin?: string; info?: string; frameStepForward?: string; frameStepBackward?: string; pip?: string;
  audio?: string; audioOff?: string; more?: string; muted?: string; brightness?: string; contrast?: string; saturation?: string;
  reset?: string; subSize?: string; subBg?: string; subBottom?: string; subLargeYellow?: string; cannotPlay?: string;
  retry?: string; buffering?: string; switchToRossi?: string; switchToFushi?: string; switchToWebView?: string;
  untransferableBlob?: string; untransferableDrm?: string; untransferableMse?: string; untransferableMedia?: string;
  noBytes?: string; notAvailable?: string; duration?: string; position?: string; size?: string; rotation?: string;
  dar?: string; fps?: string; bitrate?: string; videoCodec?: string; audioCodec?: string; avDrift?: string; loopMode?: string;
  playbackRate?: string; abRange?: string; sidecarSubtitles?: string; playlist?: string; history?: string; playerTab?: string;
  previousItem?: string; nextItem?: string; clearHistory?: string; removeEntry?: string; emptyPlaylist?: string; emptyHistory?: string; completedTag?: string;
}

const DEFAULT_EN_LABELS: Required<VideoLabelsInit> = {
  play: "Play", pause: "Pause", backward: "Back 10s", forward: "Forward 10s", loop: "Cycle loop", loopSingle: "Loop single", loopOff: "Loop off",
  speed: "Speed", volume: "Volume", subtitles: "Subtitles", subtitleOff: "Subtitles off", filters: "Color filters", resetFilters: "Reset filters",
  abLoop: "A-B loop", abClear: "Clear A-B", screenshot: "Screenshot", audioOnly: "Audio only", seekMode: "Seek mode", fullscreen: "Fullscreen",
  pin: "Pin controls", unpin: "Unpin controls", info: "Media info", frameStepForward: "Next frame", frameStepBackward: "Previous frame", pip: "Picture in picture",
  audio: "Audio track", audioOff: "Disable audio", more: "More", muted: "Muted", brightness: "Brightness", contrast: "Contrast", saturation: "Saturation",
  reset: "Reset", subSize: "Font size", subBg: "Background opacity", subBottom: "Bottom margin", subLargeYellow: "Large yellow", cannotPlay: "Unable to play media",
  retry: "Retry", buffering: "Buffering...", switchToRossi: "Switch to Rossi", switchToFushi: "Switch to Fushi", switchToWebView: "Switch to WebView",
  untransferableBlob: "Browser blob video cannot be handed off", untransferableDrm: "DRM-protected video cannot be handed off",
  untransferableMse: "MediaSource stream cannot be handed off without a direct URL", untransferableMedia: "This media source cannot be handed off",
  noBytes: "No playable bytes or path", notAvailable: "—", duration: "Duration", position: "Position", size: "Dimensions", rotation: "Rotation",
  dar: "Display aspect ratio", fps: "Frame rate", bitrate: "Bitrate", videoCodec: "Video codec", audioCodec: "Audio codec", avDrift: "A/V drift", loopMode: "Loop mode",
  playbackRate: "Playback rate", abRange: "A-B range", sidecarSubtitles: "Sidecar subtitles", playlist: "Files", history: "History", playerTab: "Player",
  previousItem: "Previous file", nextItem: "Next file", clearHistory: "Clear history", removeEntry: "Remove entry", emptyPlaylist: "No media files in queue", emptyHistory: "No playback history yet", completedTag: "Completed",
};

export class VideoLabels implements Required<VideoLabelsInit> {
  play!: string; pause!: string; backward!: string; forward!: string; loop!: string; loopSingle!: string; loopOff!: string;
  speed!: string; volume!: string; subtitles!: string; subtitleOff!: string; filters!: string; resetFilters!: string;
  abLoop!: string; abClear!: string; screenshot!: string; audioOnly!: string; seekMode!: string; fullscreen!: string;
  pin!: string; unpin!: string; info!: string; frameStepForward!: string; frameStepBackward!: string; pip!: string;
  audio!: string; audioOff!: string; more!: string; muted!: string; brightness!: string; contrast!: string; saturation!: string;
  reset!: string; subSize!: string; subBg!: string; subBottom!: string; subLargeYellow!: string; cannotPlay!: string;
  retry!: string; buffering!: string; switchToRossi!: string; switchToFushi!: string; switchToWebView!: string;
  untransferableBlob!: string; untransferableDrm!: string; untransferableMse!: string; untransferableMedia!: string;
  noBytes!: string; notAvailable!: string; duration!: string; position!: string; size!: string; rotation!: string;
  dar!: string; fps!: string; bitrate!: string; videoCodec!: string; audioCodec!: string; avDrift!: string; loopMode!: string;
  playbackRate!: string; abRange!: string; sidecarSubtitles!: string; playlist!: string; history!: string; playerTab!: string;
  previousItem!: string; nextItem!: string; clearHistory!: string; removeEntry!: string; emptyPlaylist!: string; emptyHistory!: string; completedTag!: string;

  static readonly zh = new VideoLabels({
    play: "播放", pause: "暂停", backward: "后退 10 秒", forward: "前进 10 秒", loop: "切换循环", loopSingle: "单曲循环", loopOff: "关闭循环",
    speed: "倍速", volume: "音量", subtitles: "字幕", subtitleOff: "关闭字幕", filters: "画面滤镜", resetFilters: "重置滤镜",
    abLoop: "A-B 循环", abClear: "清除 A-B", screenshot: "截图", audioOnly: "仅音频", seekMode: "精细定位", fullscreen: "全屏",
    pin: "常驻控制栏", unpin: "取消常驻", info: "媒体信息", frameStepForward: "下一帧", frameStepBackward: "上一帧", pip: "画中画",
    audio: "音轨", audioOff: "关闭音频", more: "更多", muted: "已静音", brightness: "亮度", contrast: "对比度", saturation: "饱和度",
    reset: "重置", subSize: "字号", subBg: "背景不透明度", subBottom: "底部边距", subLargeYellow: "大号黄字", cannotPlay: "无法播放该媒体",
    retry: "重试", buffering: "缓冲中...", switchToRossi: "切换到 Rossi", switchToFushi: "切换到 Fushi", switchToWebView: "切换到 WebView",
    untransferableBlob: "浏览器 blob 视频无法直接移交播放", untransferableDrm: "受 DRM 保护的视频无法移交播放",
    untransferableMse: "缺少直链的 MSE 流无法移交播放", untransferableMedia: "该媒体来源无法移交播放",
    noBytes: "缺少可播放路径或数据", notAvailable: "—", duration: "总时长", position: "当前位置", size: "分辨率", rotation: "旋转角度",
    dar: "显示比例", fps: "帧率", bitrate: "码率", videoCodec: "视频编码", audioCodec: "音频编码", avDrift: "音画同步偏差", loopMode: "循环模式",
    playbackRate: "播放倍速", abRange: "A-B 区间", sidecarSubtitles: "外挂字幕", playlist: "文件列表", history: "播放历史", playerTab: "播放器",
    previousItem: "上一个文件", nextItem: "下一个文件", clearHistory: "清空历史", removeEntry: "移除记录", emptyPlaylist: "队列中暂无媒体文件", emptyHistory: "暂无播放历史", completedTag: "已播完",
  });

  constructor(init: VideoLabelsInit = {}) { Object.assign(this, DEFAULT_EN_LABELS, init); }

  localizedFor(locale?: string | null): VideoLabels {
    if (!locale || !locale.toLowerCase().startsWith("zh")) return this;
    const out: VideoLabelsInit = {};
    for (const key of Object.keys(DEFAULT_EN_LABELS) as Array<keyof VideoLabelsInit>) {
      out[key] = this[key] === DEFAULT_EN_LABELS[key] ? VideoLabels.zh[key] : this[key];
    }
    return new VideoLabels(out);
  }
}

export interface ReaderPlaybackHandoff {
  readonly mediaIdentity: string;
  readonly payload: ReaderVideoController;
  readonly onRelease: (payload: ReaderVideoController) => Promise<void>;
}

export class ActiveVideoScope {
  static readonly instance = new ActiveVideoScope();
  private readonly _controller = new ParityValueNotifier<ReaderVideoController | null>(null);
  private readonly _uiActions = new ParityChannel<string>();
  private _onUiAction?: (actionId: string) => void;
  private _onExport?: () => void;
  private _mediaIdentity: string | null = null;
  private constructor() {}

  get listenable(): ParityValueNotifier<ReaderVideoController | null> { return this._controller; }
  get controller(): ReaderVideoController | null { return this._controller.value; }
  get mediaIdentity(): string | null { return this._mediaIdentity; }
  get hasTarget(): boolean { return this._controller.value != null; }
  get seekModeActive(): boolean { return this._controller.value?.snapshot.seekMode ?? false; }
  get uiActions(): MediaStreamLike<string> { return this._uiActions; }

  publishUiAction(actionId: string): void { this._onUiAction?.(actionId); this._uiActions.add(actionId); }
  claim(controller: ReaderVideoController, opts: { onUiAction?: (id: string) => void; onExport?: () => void; mediaIdentity?: string | null } = {}): void {
    this._onUiAction = opts.onUiAction;
    this._onExport = opts.onExport;
    this._mediaIdentity = opts.mediaIdentity ?? null;
    this._controller.value = controller;
  }
  updateMediaIdentity(controller: ReaderVideoController, mediaIdentity: string): void {
    if (this._controller.value !== controller) return;
    this._mediaIdentity = mediaIdentity;
  }
  export(): ReaderPlaybackHandoff | null {
    const c = this._controller.value;
    const identity = this._mediaIdentity;
    if (!c || !identity || c.isDisposed || !c.transport || c.snapshot.phase === "idle" || c.snapshot.phase === "failed") return null;
    this._onExport?.();
    this._onUiAction = undefined; this._onExport = undefined; this._mediaIdentity = null; this._controller.value = null;
    return {
      mediaIdentity: identity, payload: c,
      onRelease: async (payload) => { const t = payload.transport; payload.dispose(); await t?.close(); },
    };
  }
  release(controller: ReaderVideoController): void {
    if (this._controller.value !== controller) return;
    this._onUiAction = undefined; this._onExport = undefined; this._mediaIdentity = null; this._controller.value = null;
  }
}

export class VideoSettings {
  readonly controlsPinned: boolean;
  readonly integrateControlsWithBottomBar: boolean;
  readonly hardwareDecode: boolean;
  readonly autoPlay: boolean;
  readonly minRate: number;
  readonly maxRate: number;
  readonly rateStep: number;
  readonly autoHideMilliseconds: number;
  readonly volumePercent: number;
  readonly animatedVideoEnabled: boolean;
  readonly animatedVideoKeywords: readonly string[];
  readonly extraVideoExtensions: readonly string[];
  readonly imageFormats: readonly string[];
  readonly videoFormats: readonly string[];
  readonly deinterlace: boolean;
  readonly subtitleStyle: VideoSubtitleStyle;
  readonly reduceMotion: boolean;
  readonly playerBackend: MediaPlayerBackendKind;

  constructor(init: Partial<VideoSettings> = {}) {
    this.controlsPinned = init.controlsPinned ?? false;
    this.integrateControlsWithBottomBar = init.integrateControlsWithBottomBar ?? true;
    this.hardwareDecode = init.hardwareDecode ?? true;
    this.autoPlay = init.autoPlay ?? true;
    this.minRate = init.minRate ?? 0.25;
    this.maxRate = init.maxRate ?? 16;
    this.rateStep = init.rateStep ?? 0.25;
    this.autoHideMilliseconds = init.autoHideMilliseconds ?? 3000;
    this.volumePercent = init.volumePercent ?? 100;
    this.animatedVideoEnabled = init.animatedVideoEnabled ?? false;
    this.animatedVideoKeywords = init.animatedVideoKeywords ?? ["[#dyna]"];
    this.extraVideoExtensions = init.extraVideoExtensions ?? [];
    this.imageFormats = init.imageFormats ?? [];
    this.videoFormats = init.videoFormats ?? [];
    this.deinterlace = init.deinterlace ?? false;
    this.subtitleStyle = init.subtitleStyle ?? new VideoSubtitleStyle();
    this.reduceMotion = init.reduceMotion ?? false;
    this.playerBackend = init.playerBackend ?? MediaPlayerBackendKind.rossi;
  }

  static encodeSubtitleStyle(s: VideoSubtitleStyle): string {
    return `${s.sizeEm.toFixed(2)},${s.colorHex},${s.backgroundOpacityPercent},${s.bottomPercent}`;
  }
  static parseSubtitleStyle(raw?: string | null): VideoSubtitleStyle {
    if (!raw) return new VideoSubtitleStyle();
    const parts = raw.split(",");
    if (parts.length < 4) return new VideoSubtitleStyle();
    const size = Number.parseFloat(parts[0]);
    const bg = Number.parseInt(parts[2], 10);
    const bottom = Number.parseInt(parts[3], 10);
    return new VideoSubtitleStyle({
      sizeEm: Number.isFinite(size) ? size : 1.0,
      colorHex: parts[1],
      backgroundOpacityPercent: Number.isFinite(bg) ? bg : 70,
      bottomPercent: Number.isFinite(bottom) ? bottom : 5,
    });
  }
  copyWith(patch: Partial<VideoSettings>): VideoSettings { return new VideoSettings({ ...this, ...patch }); }
  encode(): string {
    const entries: Array<[string, string]> = [
      ["pinned", String(this.controlsPinned)], ["bottomBarControls", String(this.integrateControlsWithBottomBar)],
      ["hw", String(this.hardwareDecode)], ["autoPlay", String(this.autoPlay)],
      ["minRate", String(this.minRate)], ["maxRate", String(this.maxRate)], ["rateStep", String(this.rateStep)],
      ["autoHide", String(this.autoHideMilliseconds)], ["volume", String(this.volumePercent)],
      ["animatedVideo", String(this.animatedVideoEnabled)], ["animatedKeywords", this.animatedVideoKeywords.join("\u001f")],
      ["videoAliases", this.extraVideoExtensions.join("\u001f")], ["imageFormats", this.imageFormats.join("\u001f")],
      ["videoFormats", this.videoFormats.join("\u001f")], ["deinterlace", String(this.deinterlace)],
      ["subStyle", VideoSettings.encodeSubtitleStyle(this.subtitleStyle)], ["reduceMotion", String(this.reduceMotion)],
      ["backend", this.playerBackend],
    ];
    return entries.map(([k, v]) => `${k}=${v}`).join("\n");
  }
  static parse(text: string): VideoSettings {
    const base = new VideoSettings();
    const map = new Map<string, string>();
    for (const line of text.split("\n")) {
      const sep = line.indexOf("=");
      if (sep > 0) map.set(line.slice(0, sep), line.slice(sep + 1));
    }
    const d = (k: string): number | undefined => { const v = map.get(k); if (v == null) return undefined; const n = Number.parseFloat(v); return Number.isFinite(n) ? n : undefined; };
    const i = (k: string): number | undefined => { const v = map.get(k); if (v == null) return undefined; const n = Number.parseInt(v, 10); return Number.isFinite(n) ? n : undefined; };
    const b = (k: string): boolean | undefined => { const v = map.get(k); return v == null ? undefined : v === "true"; };
    const list = (k: string, fb: readonly string[]): readonly string[] => {
      const raw = map.get(k);
      if (!raw) return fb;
      return raw.split("\u001f").map(normalizeMediaFormat).filter((e) => e.length > 0);
    };
    const backendRaw = map.get("backend");
    const backend = backendRaw === "fushi" ? MediaPlayerBackendKind.fushi : backendRaw === "webview" || backendRaw === "web" ? MediaPlayerBackendKind.webview : base.playerBackend;
    return new VideoSettings({
      controlsPinned: b("pinned") ?? base.controlsPinned,
      integrateControlsWithBottomBar: b("bottomBarControls") ?? base.integrateControlsWithBottomBar,
      hardwareDecode: b("hw") ?? base.hardwareDecode, autoPlay: b("autoPlay") ?? base.autoPlay,
      minRate: d("minRate") ?? base.minRate, maxRate: d("maxRate") ?? base.maxRate, rateStep: d("rateStep") ?? base.rateStep,
      autoHideMilliseconds: i("autoHide") ?? base.autoHideMilliseconds, volumePercent: i("volume") ?? base.volumePercent,
      animatedVideoEnabled: b("animatedVideo") ?? base.animatedVideoEnabled,
      animatedVideoKeywords: map.get("animatedKeywords")?.split("\u001f") ?? base.animatedVideoKeywords,
      extraVideoExtensions: map.get("videoAliases")?.split("\u001f") ?? base.extraVideoExtensions,
      imageFormats: list("imageFormats", base.imageFormats), videoFormats: list("videoFormats", base.videoFormats),
      deinterlace: b("deinterlace") ?? base.deinterlace,
      subtitleStyle: VideoSettings.parseSubtitleStyle(map.get("subStyle")),
      reduceMotion: b("reduceMotion") ?? base.reduceMotion, playerBackend: backend,
    });
  }
}

export interface VideoSettingsPrefsAdapter {
  getString(key: string): Promise<string | null> | string | null;
  setString(key: string, value: string): Promise<void> | void;
}

export class VideoSettingsStore {
  readonly key: string;
  private readonly _prefs?: VideoSettingsPrefsAdapter;
  static readonly instance = new VideoSettingsStore();
  static onMediaFormatsChanged?: MediaFormatSyncCallback;
  static readonly integrateControlsWithBottomBar = new ParityValueNotifier<boolean>(true);
  static readonly selectedBackend = new ParityValueNotifier<MediaPlayerBackendKind>(MediaPlayerBackendKind.rossi);
  static readonly current = new ParityValueNotifier<VideoSettings>(new VideoSettings());

  constructor(opts: { key?: string; prefs?: VideoSettingsPrefsAdapter } = {}) {
    this.key = opts.key ?? "rossi.video.settings";
    this._prefs = opts.prefs;
  }
  async load(): Promise<VideoSettings> {
    const raw = await this._prefs?.getString(this.key);
    const settings = raw == null ? new VideoSettings() : VideoSettings.parse(raw);
    this._apply(settings);
    return settings;
  }
  async save(settings: VideoSettings): Promise<void> {
    this._apply(settings);
    await this._prefs?.setString(this.key, settings.encode());
  }
  private _apply(settings: VideoSettings): void {
    VideoSettingsStore.current.value = settings;
    VideoSettingsStore.selectedBackend.value = settings.playerBackend;
    VideoSettingsStore.integrateControlsWithBottomBar.value = settings.integrateControlsWithBottomBar;
    VideoAliasRegistry.instance.update(settings.extraVideoExtensions);
    VideoSettingsStore.onMediaFormatsChanged?.({ image: settings.imageFormats, video: settings.videoFormats, extraVideo: settings.extraVideoExtensions });
  }
}
