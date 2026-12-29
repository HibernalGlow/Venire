/**
 * Pure TypeScript M3E Media Player Controls contract & UI-thread state module for NSH-74.
 *
 * Invariants:
 * - Zero NSH runtime imports (framework-agnostic pure TS), aligned verbatim with
 *   `nsh-m3 0.3.3` prop types (`nsh/workbench/.nsh/types/nsh-m3.d.ts`) and Flutter
 *   `flutter/packages/venire_media_player/` source semantics.
 * - Strict state-tier isolation: transient UI interaction state (`scrubDraftMs`,
 *   `hoverTimeMs`, `activePanel`, `controlsVisible`, `zoom/pan`) stays local on the
 *   UI thread so scrubbing never floods `venire-mpv-nshm` or Crux `venire_state_core`.
 * - Zero hardcoded UI hex colors (all surface/ink references use `nsh-m3` `ColorRole`
 *   tokens, except the 5 user-selectable subtitle foreground palette presets).
 * - Independent module under `components/media/` — does NOT modify `venire-ui/src/index.ts`,
 *   `nsh/theme.json`, `vendor/`, or `components/x/`.
 */

// 1. nsh-m3 0.3.3 Verbatim Type Mirrors (Zero Runtime Coupling)

export type M3ESliderSize = "extraSmall" | "small" | "medium" | "large" | "extraLarge";
export type M3EToolbarVariant = "floating" | "docked";
export type M3EToolbarColor = "standard" | "vibrant";
export type M3EButtonVariant = "filled" | "elevated" | "tonal" | "outlined" | "text";
export type M3EButtonSize = "extraSmall" | "small" | "medium" | "large" | "extraLarge";
export type M3EButtonShape = "round" | "square";
export type M3EIconButtonWidth = "default" | "narrow" | "wide";
export type M3EButtonGroupVariant = "standard" | "connected";
export type M3EMenuPresentation = "auto" | "popover" | "sheet";
export type M3EPlacement = "top" | "bottom" | "left" | "right";
export type M3EListVariant = "standard" | "segmented";
export type M3EDialogVariant = "basic" | "fullScreen";
export type M3EMotionToken =
  | "fastSpatial" | "defaultSpatial" | "slowSpatial"
  | "fastEffects" | "defaultEffects" | "slowEffects";

export type M3EMediaColorRole =
  | "primary" | "onPrimary" | "primaryContainer" | "onPrimaryContainer"
  | "secondary" | "secondaryContainer" | "onSecondaryContainer"
  | "tertiary" | "tertiaryContainer"
  | "surfaceContainerLow" | "surfaceContainer" | "surfaceContainerHigh" | "surfaceContainerHighest"
  | "onSurface" | "onSurfaceVariant" | "outlineVariant" | "error" | "errorContainer";

export const MEDIA_M3E_PACKAGE_VERSION = "0.3.3" as const;

/** Canonical `nsh-m3 0.3.3` component bindings for the media player overlay. */
export const MEDIA_M3E_COMPONENT_BINDINGS = {
  scrubSlider: {
    component: "Slider",
    size: "small" as M3ESliderSize,
    valueIndicator: false,
    min: 0,
    max: 1,
    step: 0,
  },
  floatingToolbar: {
    component: "Toolbar",
    variant: "floating" as M3EToolbarVariant,
    color: "standard" as M3EToolbarColor,
    containerRole: "surfaceContainerLow" as M3EMediaColorRole,
    layoutSpringToken: "defaultSpatial" as M3EMotionToken,
  },
  compactCapsule: {
    component: "Card",
    containerRole: "surfaceContainerHigh" as M3EMediaColorRole,
    outlineRole: "outlineVariant" as M3EMediaColorRole,
    playButtonVariant: "filled" as M3EButtonVariant,
    playButtonSize: "extraSmall" as M3EButtonSize,
    playButtonShape: "round" as M3EButtonShape,
    fullscreenButtonVariant: "tonal" as M3EButtonVariant,
  },
  presetGroup: {
    component: "ButtonGroup",
    variant: "connected" as M3EButtonGroupVariant,
    size: "extraSmall" as M3EButtonSize,
  },
  moreMenu: {
    component: "Menu",
    presentation: "auto" as M3EMenuPresentation,
    placement: "top" as M3EPlacement,
  },
  trackList: { component: "List", variant: "segmented" as M3EListVariant },
  infoDialog: { component: "Dialog", variant: "basic" as M3EDialogVariant },
  loadingIndicator: { component: "CircularProgressIndicator", wavy: true },
  tooltip: { component: "Tooltip", placement: "top" as M3EPlacement, delayMs: 400 },
} as const;

// 2. Constants Grounded in Flutter `venire_media_player` & r72 Architecture

export const PLAYBACK_RATE_PRESETS: readonly number[] = [0.5, 1.0, 1.5, 2.0];
export const PLAYBACK_RATE_MIN = 0.25;
export const PLAYBACK_RATE_MAX = 16.0;
export const PLAYBACK_RATE_STEP = 0.25;

export const VOLUME_MIN_PERCENT = 0;
export const VOLUME_MAX_PERCENT = 100;
export const VOLUME_BOOST_MAX_PERCENT = 130;
export const VOLUME_SLIDER_TICKS = 20;
export const VOLUME_STEP_PERCENT = 5;

export const FILTER_MIN = 0;
export const FILTER_MAX = 200;
export const FILTER_NEUTRAL = 100;

export const SUBTITLE_SIZE_MIN_EM = 0.5;
export const SUBTITLE_SIZE_MAX_EM = 3.0;
export const SUBTITLE_BG_OPACITY_MIN = 0;
export const SUBTITLE_BG_OPACITY_MAX = 100;
export const SUBTITLE_BOTTOM_MIN_PERCENT = 0;
export const SUBTITLE_BOTTOM_MAX_PERCENT = 30;
export const SUBTITLE_DELAY_PRESET_DELTAS_MS: readonly number[] = [-500, -100, 0, 100, 500];
export const SUBTITLE_COLOR_PRESETS: readonly string[] = ["ffffff", "ffe066", "7cc4ff", "ff8a8a", "a6e3a1"];

export const DEFAULT_SEEK_STEP_MS = 10_000;
export const LONG_VIDEO_MIN_DURATION_MS = 10 * 60 * 1000;
export const COMPLETION_MAX_TOLERANCE_MS = 5_000;
export const COMPLETION_TOLERANCE_RATIO = 0.05;
export const PROGRESS_THROTTLE_MS = 100;
export const SCRUB_COMMIT_THROTTLE_MS = 120;
export const CONTROLS_AUTO_HIDE_MS = 3_500;
export const NARROW_PANEL_BREAKPOINT_PX = 720;

export const FRAME_PREVIEW_WIDTH_PX = 160;
export const FRAME_PREVIEW_HEIGHT_PX = 90;
export const FRAME_PREVIEW_QUANTIZE_MS = 500;
export const VIDEO_ZOOM_MIN = 1.0;
export const VIDEO_ZOOM_MAX = 4.0;
export const IN_WINDOW_PIP_WIDTH_PX = 320;
export const IN_WINDOW_PIP_HEIGHT_PX = 180;

export const TOOLBAR_ISLAND_GAP_PX = 8;
export const TOOLBAR_ISLAND_PAD_PX = 8;
export const TOOLBAR_ITEM_GAP_PX = 4;
export const TOOLBAR_TRANSPORT_ISLAND_WIDTH_PX = 136;
export const TOOLBAR_MORE_ISLAND_WIDTH_PX = 48;

// 3. Domain Types & Routing Contract (L1 / L2 / L3)

export type MediaPlayerBackendKind = "rossi" | "fushi" | "webview";
export type MediaRouteTier = "L1_NSH_VIDEO" | "L2_LIBMPV_NSHM" | "L3_WEBVIEW_FALLBACK";
export type VideoEnginePhase = "idle" | "opening" | "prerolling" | "ready" | "failed";
export type MediaLoopMode = "list" | "single" | "none";
export type MediaResumeMode = "off" | "longVideos" | "all";

export interface MediaBackendCapabilities {
  readonly supportsSubtitles: boolean;
  readonly supportsExternalSubtitles: boolean;
  readonly supportsChapters: boolean;
  readonly supportsFilters: boolean;
  readonly supportsAudioTracks: boolean;
  readonly supportsFrameStep: boolean;
  readonly supportsScreenshot: boolean;
  readonly supportsPiP: boolean;
}

export const DEFAULT_LIBMPV_CAPABILITIES: MediaBackendCapabilities = {
  supportsSubtitles: true,
  supportsExternalSubtitles: true,
  supportsChapters: true,
  supportsFilters: true,
  supportsAudioTracks: true,
  supportsFrameStep: true,
  supportsScreenshot: true,
  supportsPiP: true,
};

export const L1_NSH_VIDEO_CAPABILITIES: MediaBackendCapabilities = {
  supportsSubtitles: false,
  supportsExternalSubtitles: false,
  supportsChapters: false,
  supportsFilters: false,
  supportsAudioTracks: false,
  supportsFrameStep: false,
  supportsScreenshot: false,
  supportsPiP: false,
};

export interface MediaTrack {
  readonly id: string;
  readonly title: string;
  readonly language?: string;
  readonly external?: boolean;
  readonly selected: boolean;
}

export interface MediaChapter {
  readonly index: number;
  readonly title: string;
  readonly atMs: number;
}

export interface MediaAbLoop {
  readonly aMs: number;
  readonly bMs: number;
}

export interface MediaFilterState {
  readonly brightness: number;
  readonly contrast: number;
  readonly saturation: number;
}

export const NEUTRAL_VIDEO_FILTER: MediaFilterState = {
  brightness: FILTER_NEUTRAL,
  contrast: FILTER_NEUTRAL,
  saturation: FILTER_NEUTRAL,
};

export interface MediaSubtitleStyle {
  readonly sizeEm: number;
  readonly colorHex: string;
  readonly backgroundOpacityPercent: number;
  readonly bottomPercent: number;
}

export const DEFAULT_SUBTITLE_STYLE: MediaSubtitleStyle = {
  sizeEm: 1.0,
  colorHex: "ffffff",
  backgroundOpacityPercent: 70,
  bottomPercent: 5,
};

export const LARGE_YELLOW_SUBTITLE_STYLE: MediaSubtitleStyle = {
  sizeEm: 1.6,
  colorHex: "ffe066",
  backgroundOpacityPercent: 70,
  bottomPercent: 5,
};

export interface MediaRouteInput {
  readonly uri: string;
  readonly mimeType?: string;
  readonly hasHttpHeaders?: boolean;
  readonly requiresAdvancedControls?: boolean;
  readonly hasExternalSubtitles?: boolean;
  readonly l1Failed?: boolean;
  readonly requiresWebViewDrm?: boolean;
  readonly libmpvAvailable: boolean;
}

export interface MediaRouteDecision {
  readonly tier: MediaRouteTier;
  readonly reason:
    | "drm_or_web_required"
    | "libmpv_unavailable_fallback"
    | "l1_lightweight_mp4"
    | "l2_advanced_or_container";
  readonly capabilities: MediaBackendCapabilities;
}

const L1_EXTENSIONS = new Set([".mp4", ".mov", ".m4v"]);

function extractUriExtension(uri: string): string {
  const clean = uri.split(/[?#]/, 1)[0] ?? "";
  const dot = clean.lastIndexOf(".");
  return dot < 0 ? "" : clean.slice(dot).toLowerCase();
}

/** Pure two-tier + emergency fallback router matching r72 Section 2. */
export function resolveMediaRoute(input: MediaRouteInput): MediaRouteDecision {
  if (input.requiresWebViewDrm) {
    return { tier: "L3_WEBVIEW_FALLBACK", reason: "drm_or_web_required", capabilities: L1_NSH_VIDEO_CAPABILITIES };
  }
  const ext = extractUriExtension(input.uri);
  const mime = (input.mimeType ?? "").toLowerCase();
  const isLightweight = L1_EXTENSIONS.has(ext) || mime === "video/mp4" || mime === "video/quicktime";
  const canUseL1 =
    isLightweight &&
    !input.hasHttpHeaders &&
    !input.requiresAdvancedControls &&
    !input.hasExternalSubtitles &&
    !input.l1Failed;

  if (canUseL1) {
    return { tier: "L1_NSH_VIDEO", reason: "l1_lightweight_mp4", capabilities: L1_NSH_VIDEO_CAPABILITIES };
  }
  if (input.libmpvAvailable) {
    return { tier: "L2_LIBMPV_NSHM", reason: "l2_advanced_or_container", capabilities: DEFAULT_LIBMPV_CAPABILITIES };
  }
  return { tier: "L3_WEBVIEW_FALLBACK", reason: "libmpv_unavailable_fallback", capabilities: L1_NSH_VIDEO_CAPABILITIES };
}

export function formatBackendLabel(backendId?: string | null): string | null {
  if (!backendId) return null;
  if (backendId.startsWith("rossi.")) return "Rossi";
  if (backendId.startsWith("fushi.")) return "Fushi";
  if (backendId.startsWith("webview.")) return "WebView";
  return backendId;
}

// 4. Pure MPV Mapping, Progress & Formatting Helpers

function clampInt(value: number, min: number, max: number, fallback: number): number {
  return Number.isFinite(value) ? Math.max(min, Math.min(max, Math.round(value))) : fallback;
}

function clampNumber(value: number, min: number, max: number, fallback: number): number {
  return Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback;
}

export function isFilterDefault(filter: MediaFilterState): boolean {
  return filter.brightness === FILTER_NEUTRAL && filter.contrast === FILTER_NEUTRAL && filter.saturation === FILTER_NEUTRAL;
}

export function toMpvFilterDelta(value: number): number {
  return Number.isFinite(value) ? Math.max(-100, Math.min(100, Math.round(value) - FILTER_NEUTRAL)) : 0;
}

export function toMpvSubPos(bottomPercent: number): number {
  return 100 - clampInt(bottomPercent, SUBTITLE_BOTTOM_MIN_PERCENT, SUBTITLE_BOTTOM_MAX_PERCENT, DEFAULT_SUBTITLE_STYLE.bottomPercent);
}

export function toMpvSubBackColor(opacityPercent: number): string {
  const clamped = clampInt(opacityPercent, SUBTITLE_BG_OPACITY_MIN, SUBTITLE_BG_OPACITY_MAX, DEFAULT_SUBTITLE_STYLE.backgroundOpacityPercent);
  const alpha = Math.round((clamped / 100) * 255).toString(16).padStart(2, "0").toUpperCase();
  return `#${alpha}000000`;
}

export function shouldResumeMedia(mode: MediaResumeMode, durationMs: number | null | undefined): boolean {
  if (mode === "off") return false;
  if (mode === "all") return true;
  if (durationMs == null || !Number.isFinite(durationMs) || durationMs <= 0) return true;
  return durationMs >= LONG_VIDEO_MIN_DURATION_MS;
}

export function isPlaybackCompletedAt(positionMs: number, durationMs: number): boolean {
  if (!Number.isFinite(durationMs) || durationMs <= 0 || !Number.isFinite(positionMs) || positionMs <= 0) return false;
  const tolerance = Math.min(COMPLETION_MAX_TOLERANCE_MS, Math.round(durationMs * COMPLETION_TOLERANCE_RATIO));
  return positionMs >= durationMs - tolerance;
}

export function resolveRestorePositionMs(positionMs: number, durationMs: number, completed: boolean): number | null {
  if (completed || !Number.isFinite(positionMs) || positionMs <= 0 || !Number.isFinite(durationMs) || durationMs <= 0) return null;
  if (positionMs >= durationMs - COMPLETION_MAX_TOLERANCE_MS) return null;
  return Math.round(positionMs);
}

export function nextLoopMode(mode: MediaLoopMode): MediaLoopMode {
  return mode === "list" ? "single" : mode === "single" ? "none" : "list";
}

export function formatMediaTime(ms: number): string {
  const totalSeconds = Math.floor((Number.isFinite(ms) && ms > 0 ? Math.floor(ms) : 0) / 1000);
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const pad = (v: number) => String(v).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

export function formatPlaybackRate(rate: number): string {
  if (!Number.isFinite(rate)) return "1×";
  const rounded = Math.round(rate * 100) / 100;
  const text = Math.abs(rounded - Math.round(rounded)) < 0.001
    ? String(Math.round(rounded))
    : rounded.toFixed(2).replace(/0$/, "");
  return `${text}×`;
}

export function formatSubtitleDelay(delayMs: number): string {
  if (!Number.isFinite(delayMs) || Math.round(delayMs) === 0) return "0 ms";
  const rounded = Math.round(delayMs);
  const sign = rounded > 0 ? "+" : "-";
  const abs = Math.abs(rounded);
  return abs >= 1000 ? `${sign}${(abs / 1000).toFixed(1)} s` : `${sign}${abs} ms`;
}

// 5. Pure UI Controls State Machine & Transport Command Output

export type MediaControlPanelId =
  | "speed" | "volume" | "subtitles" | "audio" | "filters" | "more" | "playlist" | "history" | "info";

export type MediaPanelPresentation = "popover" | "bottomSheet" | "sideSheet" | "dialog";

export type MediaTransportCommand =
  | { readonly type: "play" }
  | { readonly type: "pause" }
  | { readonly type: "seek"; readonly positionMs: number }
  | { readonly type: "seekRelative"; readonly deltaMs: number }
  | { readonly type: "stepFrame"; readonly direction: -1 | 1 }
  | { readonly type: "jumpChapter"; readonly direction: -1 | 1 }
  | { readonly type: "setRate"; readonly rate: number }
  | { readonly type: "setVolume"; readonly percent: number }
  | { readonly type: "setMuted"; readonly muted: boolean }
  | { readonly type: "setLoopFile"; readonly enabled: boolean }
  | { readonly type: "setAbLoop"; readonly range: MediaAbLoop | null }
  | { readonly type: "setFilter"; readonly filter: MediaFilterState }
  | { readonly type: "setSubtitleStyle"; readonly style: MediaSubtitleStyle }
  | { readonly type: "setSubtitleDelay"; readonly delayMs: number }
  | { readonly type: "selectSubtitleTrack"; readonly trackId: string | null }
  | { readonly type: "selectAudioTrack"; readonly trackId: string | null }
  | { readonly type: "setVideoEnabled"; readonly enabled: boolean }
  | { readonly type: "screenshot" };

export interface MediaControlsState {
  readonly playing: boolean;
  readonly phase: VideoEnginePhase;
  readonly buffering: boolean;
  readonly positionMs: number;
  readonly durationMs: number;
  readonly bufferedPositionMs: number;
  readonly playbackRate: number;
  readonly previousPlaybackRate: number;
  readonly volumePercent: number;
  readonly muted: boolean;
  readonly loopMode: MediaLoopMode;
  readonly abLoop: MediaAbLoop | null;
  readonly pendingPointAMs: number | null;
  readonly seekMode: boolean;
  readonly audioOnly: boolean;
  readonly isFullscreen: boolean;
  readonly backendId: string | null;
  readonly playlistCount: number;
  readonly playlistIndex: number;
  readonly subtitleTracks: readonly MediaTrack[];
  readonly audioTracks: readonly MediaTrack[];
  readonly chapters: readonly MediaChapter[];
  readonly filter: MediaFilterState;
  readonly subtitleStyle: MediaSubtitleStyle;
  readonly subtitleDelayMs: number;
  readonly failureReason: string | null;
  readonly controlsVisible: boolean;
  readonly pinned: boolean;
  readonly compact: boolean;
  readonly embedded: boolean;
  readonly reduceMotion: boolean;
  readonly animateWave: boolean;
  readonly activePanel: MediaControlPanelId | null;
  readonly scrubbing: boolean;
  readonly scrubDraftMs: number | null;
  readonly hoverTimeMs: number | null;
  readonly hoverX: number | null;
  readonly zoom: number;
  readonly panX: number;
  readonly panY: number;
  readonly inWindowPip: boolean;
}

export interface MediaControlsTransition {
  readonly state: MediaControlsState;
  readonly commands: readonly MediaTransportCommand[];
}

export function clampPlaybackRate(
  rate: number,
  min: number = PLAYBACK_RATE_MIN,
  max: number = PLAYBACK_RATE_MAX,
  step: number = PLAYBACK_RATE_STEP,
): number {
  if (!Number.isFinite(rate)) return 1.0;
  const safeStep = step >= 0.01 ? step : 0.01;
  const clamped = Math.max(min, Math.min(max, Math.round(rate / safeStep) * safeStep));
  return Math.round(clamped * 100) / 100;
}

export function clampPositionMs(positionMs: number, durationMs: number): number {
  const max = Number.isFinite(durationMs) && durationMs > 0 ? Math.floor(durationMs) : 0;
  return !Number.isFinite(positionMs) || positionMs <= 0 ? 0 : Math.min(max, Math.round(positionMs));
}

export function createInitialMediaControlsState(
  overrides: Partial<MediaControlsState> = {},
): MediaControlsState {
  const durationMs =
    overrides.durationMs !== undefined && Number.isFinite(overrides.durationMs)
      ? Math.max(0, Math.round(overrides.durationMs))
      : 0;
  return {
    playing: overrides.playing ?? false,
    phase: overrides.phase ?? "idle",
    buffering: overrides.buffering ?? false,
    positionMs: clampPositionMs(overrides.positionMs ?? 0, durationMs),
    durationMs,
    bufferedPositionMs: clampPositionMs(overrides.bufferedPositionMs ?? 0, durationMs),
    playbackRate: clampPlaybackRate(overrides.playbackRate ?? 1.0),
    previousPlaybackRate: clampPlaybackRate(overrides.previousPlaybackRate ?? 1.5),
    volumePercent: clampInt(overrides.volumePercent ?? VOLUME_MAX_PERCENT, VOLUME_MIN_PERCENT, VOLUME_BOOST_MAX_PERCENT, VOLUME_MAX_PERCENT),
    muted: overrides.muted ?? false,
    loopMode: overrides.loopMode ?? "list",
    abLoop: overrides.abLoop ?? null,
    pendingPointAMs: overrides.pendingPointAMs ?? null,
    seekMode: overrides.seekMode ?? false,
    audioOnly: overrides.audioOnly ?? false,
    isFullscreen: overrides.isFullscreen ?? false,
    backendId: overrides.backendId ?? null,
    playlistCount: Math.max(0, Math.floor(overrides.playlistCount ?? 0)),
    playlistIndex: overrides.playlistIndex ?? -1,
    subtitleTracks: overrides.subtitleTracks ? [...overrides.subtitleTracks] : [],
    audioTracks: overrides.audioTracks ? [...overrides.audioTracks] : [],
    chapters: overrides.chapters ? [...overrides.chapters] : [],
    filter: overrides.filter ?? NEUTRAL_VIDEO_FILTER,
    subtitleStyle: overrides.subtitleStyle ?? DEFAULT_SUBTITLE_STYLE,
    subtitleDelayMs: Math.round(overrides.subtitleDelayMs ?? 0),
    failureReason: overrides.failureReason ?? null,
    controlsVisible: overrides.controlsVisible ?? true,
    pinned: overrides.pinned ?? false,
    compact: overrides.compact ?? false,
    embedded: overrides.embedded ?? false,
    reduceMotion: overrides.reduceMotion ?? false,
    animateWave: overrides.animateWave ?? true,
    activePanel: overrides.activePanel ?? null,
    scrubbing: overrides.scrubbing ?? false,
    scrubDraftMs: overrides.scrubDraftMs ?? null,
    hoverTimeMs: overrides.hoverTimeMs ?? null,
    hoverX: overrides.hoverX ?? null,
    zoom: clampNumber(overrides.zoom ?? 1.0, VIDEO_ZOOM_MIN, VIDEO_ZOOM_MAX, 1.0),
    panX: Number.isFinite(overrides.panX) ? overrides.panX! : 0,
    panY: Number.isFinite(overrides.panY) ? overrides.panY! : 0,
    inWindowPip: overrides.inWindowPip ?? false,
  };
}

export function beginScrub(state: MediaControlsState, draftMs?: number): MediaControlsTransition {
  return {
    state: { ...state, scrubbing: true, scrubDraftMs: clampPositionMs(draftMs ?? state.positionMs, state.durationMs), controlsVisible: true },
    commands: [],
  };
}

export function updateScrubDraft(
  state: MediaControlsState,
  fractionOrMs: { readonly fraction?: number; readonly positionMs?: number },
): MediaControlsTransition {
  const rawMs = fractionOrMs.positionMs !== undefined
    ? fractionOrMs.positionMs
    : clampNumber(fractionOrMs.fraction ?? 0, 0, 1, 0) * state.durationMs;
  return {
    state: { ...state, scrubbing: true, scrubDraftMs: clampPositionMs(rawMs, state.durationMs) },
    commands: [],
  };
}

export function commitScrub(state: MediaControlsState): MediaControlsTransition {
  if (!state.scrubbing && state.scrubDraftMs === null) return { state, commands: [] };
  const targetMs = clampPositionMs(state.scrubDraftMs ?? state.positionMs, state.durationMs);
  return {
    state: { ...state, scrubbing: false, scrubDraftMs: null, positionMs: targetMs },
    commands: state.durationMs > 0 ? [{ type: "seek", positionMs: targetMs }] : [],
  };
}

export function cancelScrub(state: MediaControlsState): MediaControlsTransition {
  return { state: { ...state, scrubbing: false, scrubDraftMs: null }, commands: [] };
}

export interface ScrubSliderPropsProjection {
  readonly value: number;
  readonly min: 0;
  readonly max: 1;
  readonly step: 0;
  readonly size: M3ESliderSize;
  readonly wavy: boolean;
  readonly playing: boolean;
  readonly valueIndicator: false;
  readonly disabled: boolean;
  readonly displayTimeMs: number;
  readonly clockText: string;
}

export function computeScrubSliderProps(state: MediaControlsState): ScrubSliderPropsProjection {
  const displayTimeMs = state.scrubbing && state.scrubDraftMs !== null ? state.scrubDraftMs : state.positionMs;
  const disabled = state.durationMs <= 0;
  return {
    value: disabled ? 0 : clampNumber(displayTimeMs / state.durationMs, 0, 1, 0),
    min: 0,
    max: 1,
    step: 0,
    size: MEDIA_M3E_COMPONENT_BINDINGS.scrubSlider.size,
    wavy: state.playing && !state.reduceMotion && state.animateWave,
    playing: state.playing && !state.scrubbing && !state.reduceMotion,
    valueIndicator: false,
    disabled,
    displayTimeMs,
    clockText: `${formatMediaTime(displayTimeMs)} / ${formatMediaTime(state.durationMs)}`,
  };
}

export function shouldAutoHideControls(state: MediaControlsState): boolean {
  if (state.pinned || !state.playing || state.scrubbing || state.activePanel !== null || state.buffering) {
    return false;
  }
  return state.phase !== "opening" && state.phase !== "prerolling" && state.phase !== "failed";
}

export function resolvePanelPresentation(panel: MediaControlPanelId, viewportWidth: number): MediaPanelPresentation {
  if (panel === "info") return "dialog";
  if (Number.isFinite(viewportWidth) && viewportWidth > 0 && viewportWidth < NARROW_PANEL_BREAKPOINT_PX) {
    return "bottomSheet";
  }
  return panel === "playlist" || panel === "history" ? "sideSheet" : "popover";
}

export function openControlPanel(state: MediaControlsState, panel: MediaControlPanelId): MediaControlsState {
  return { ...state, activePanel: panel, controlsVisible: true };
}

export function closeControlPanel(state: MediaControlsState): MediaControlsState {
  return state.activePanel === null ? state : { ...state, activePanel: null };
}

export function toggleControlPanel(state: MediaControlsState, panel: MediaControlPanelId): MediaControlsState {
  return state.activePanel === panel ? closeControlPanel(state) : openControlPanel(state, panel);
}

export function togglePlayPause(state: MediaControlsState): MediaControlsTransition {
  const nextPlaying = !state.playing;
  return { state: { ...state, playing: nextPlaying }, commands: [{ type: nextPlaying ? "play" : "pause" }] };
}

export function setPlaybackRate(state: MediaControlsState, rate: number): MediaControlsTransition {
  const clamped = clampPlaybackRate(rate);
  return {
    state: { ...state, playbackRate: clamped, previousPlaybackRate: clamped !== 1.0 ? clamped : state.previousPlaybackRate },
    commands: [{ type: "setRate", rate: clamped }],
  };
}

export function stepPlaybackRate(state: MediaControlsState, direction: -1 | 1): MediaControlsTransition {
  return setPlaybackRate(state, state.playbackRate + direction * PLAYBACK_RATE_STEP);
}

export function togglePlaybackRate(state: MediaControlsState): MediaControlsTransition {
  return setPlaybackRate(state, Math.abs(state.playbackRate - 1.0) < 0.001 ? state.previousPlaybackRate : 1.0);
}

export function setVolumePercent(state: MediaControlsState, percent: number, allowBoost = false): MediaControlsTransition {
  const max = allowBoost ? VOLUME_BOOST_MAX_PERCENT : VOLUME_MAX_PERCENT;
  const clamped = clampInt(percent, VOLUME_MIN_PERCENT, max, state.volumePercent);
  const muted = clamped === 0;
  return {
    state: { ...state, volumePercent: clamped, muted },
    commands: [{ type: "setVolume", percent: clamped }, { type: "setMuted", muted }],
  };
}

export function stepVolumePercent(state: MediaControlsState, deltaPercent: number, allowBoost = false): MediaControlsTransition {
  return setVolumePercent(state, state.volumePercent + deltaPercent, allowBoost);
}

export function toggleMute(state: MediaControlsState): MediaControlsTransition {
  const nextMuted = !state.muted;
  return { state: { ...state, muted: nextMuted }, commands: [{ type: "setMuted", muted: nextMuted }] };
}

export function cycleLoopMode(state: MediaControlsState): MediaControlsTransition {
  const next = nextLoopMode(state.loopMode);
  return { state: { ...state, loopMode: next }, commands: [{ type: "setLoopFile", enabled: next === "single" }] };
}

/** 3-state A-B loop machine matching `ReaderVideoController.tapAbLoop()`. */
export function tapAbLoop(state: MediaControlsState): MediaControlsTransition {
  const now = state.positionMs;
  if (state.pendingPointAMs === null) {
    return {
      state: { ...state, pendingPointAMs: now, abLoop: null },
      commands: state.abLoop !== null ? [{ type: "setAbLoop", range: null }] : [],
    };
  }
  if (now <= state.pendingPointAMs) {
    return {
      state: { ...state, pendingPointAMs: null, abLoop: null },
      commands: [{ type: "setAbLoop", range: null }],
    };
  }
  const range: MediaAbLoop = { aMs: state.pendingPointAMs, bMs: now };
  return { state: { ...state, pendingPointAMs: null, abLoop: range }, commands: [{ type: "setAbLoop", range }] };
}

export function clearAbLoop(state: MediaControlsState): MediaControlsTransition {
  return { state: { ...state, pendingPointAMs: null, abLoop: null }, commands: [{ type: "setAbLoop", range: null }] };
}

export function toggleSeekMode(state: MediaControlsState): MediaControlsState {
  return { ...state, seekMode: !state.seekMode };
}

export function setAudioOnly(state: MediaControlsState, enabled: boolean): MediaControlsTransition {
  return { state: { ...state, audioOnly: enabled }, commands: [{ type: "setVideoEnabled", enabled: !enabled }] };
}

export function nudgeSubtitleDelay(state: MediaControlsState, deltaMs: number): MediaControlsTransition {
  const nextDelay = Math.round(state.subtitleDelayMs + deltaMs);
  return { state: { ...state, subtitleDelayMs: nextDelay }, commands: [{ type: "setSubtitleDelay", delayMs: nextDelay }] };
}

export function resetSubtitleDelay(state: MediaControlsState): MediaControlsTransition {
  return { state: { ...state, subtitleDelayMs: 0 }, commands: [{ type: "setSubtitleDelay", delayMs: 0 }] };
}

export function patchSubtitleStyle(state: MediaControlsState, patch: Partial<MediaSubtitleStyle>): MediaControlsTransition {
  const nextStyle: MediaSubtitleStyle = {
    sizeEm: Math.round(clampNumber(patch.sizeEm ?? state.subtitleStyle.sizeEm, SUBTITLE_SIZE_MIN_EM, SUBTITLE_SIZE_MAX_EM, DEFAULT_SUBTITLE_STYLE.sizeEm) * 100) / 100,
    colorHex: (patch.colorHex ?? state.subtitleStyle.colorHex).replace(/^#/, "").toLowerCase(),
    backgroundOpacityPercent: clampInt(patch.backgroundOpacityPercent ?? state.subtitleStyle.backgroundOpacityPercent, SUBTITLE_BG_OPACITY_MIN, SUBTITLE_BG_OPACITY_MAX, DEFAULT_SUBTITLE_STYLE.backgroundOpacityPercent),
    bottomPercent: clampInt(patch.bottomPercent ?? state.subtitleStyle.bottomPercent, SUBTITLE_BOTTOM_MIN_PERCENT, SUBTITLE_BOTTOM_MAX_PERCENT, DEFAULT_SUBTITLE_STYLE.bottomPercent),
  };
  return { state: { ...state, subtitleStyle: nextStyle }, commands: [{ type: "setSubtitleStyle", style: nextStyle }] };
}

export function patchVideoFilter(state: MediaControlsState, patch: Partial<MediaFilterState>): MediaControlsTransition {
  const nextFilter: MediaFilterState = {
    brightness: clampInt(patch.brightness ?? state.filter.brightness, FILTER_MIN, FILTER_MAX, FILTER_NEUTRAL),
    contrast: clampInt(patch.contrast ?? state.filter.contrast, FILTER_MIN, FILTER_MAX, FILTER_NEUTRAL),
    saturation: clampInt(patch.saturation ?? state.filter.saturation, FILTER_MIN, FILTER_MAX, FILTER_NEUTRAL),
  };
  return { state: { ...state, filter: nextFilter }, commands: [{ type: "setFilter", filter: nextFilter }] };
}

export function resetVideoFilter(state: MediaControlsState): MediaControlsTransition {
  return { state: { ...state, filter: NEUTRAL_VIDEO_FILTER }, commands: [{ type: "setFilter", filter: NEUTRAL_VIDEO_FILTER }] };
}

// 6. Scrub Overlays & Adaptive Floating Toolbar Layout (Anti-Orphan Rule)

export function computeAbLoopFractionRange(
  abLoop: MediaAbLoop | null,
  durationMs: number,
): { readonly startFraction: number; readonly endFraction: number } | null {
  if (!abLoop || !Number.isFinite(durationMs) || durationMs <= 0) return null;
  const startFraction = clampNumber(abLoop.aMs / durationMs, 0, 1, 0);
  return { startFraction, endFraction: clampNumber(abLoop.bMs / durationMs, startFraction, 1, startFraction) };
}

export interface ChapterMarkerPosition {
  readonly index: number;
  readonly title: string;
  readonly atMs: number;
  readonly fraction: number;
}

export function computeChapterMarkers(chapters: readonly MediaChapter[], durationMs: number): readonly ChapterMarkerPosition[] {
  if (!Number.isFinite(durationMs) || durationMs <= 0) return [];
  return chapters.map((ch) => ({ ...ch, fraction: clampNumber(ch.atMs / durationMs, 0, 1, 0) }));
}

export function computeHoverPreviewBubbleX(hoverX: number, trackWidth: number, bubbleWidth = FRAME_PREVIEW_WIDTH_PX): number {
  if (!Number.isFinite(trackWidth) || trackWidth <= 0) return 0;
  return clampNumber(hoverX - bubbleWidth / 2, 0, Math.max(0, trackWidth - bubbleWidth), 0);
}

export type ToolbarItemGroup = "backend" | "tuning" | "window";
export type AdaptiveToolbarTier = "singleRow" | "twoRow" | "wrapped";

export interface AdaptiveToolbarItemSpec {
  readonly id: string;
  readonly group: ToolbarItemGroup;
  readonly estimatedWidthPx: number;
}

export interface AdaptiveToolbarLayoutInput {
  readonly maxWidthPx: number;
  readonly clockIslandWidthPx: number;
  readonly backendItems: readonly AdaptiveToolbarItemSpec[];
  readonly tuningItems: readonly AdaptiveToolbarItemSpec[];
  readonly windowItems: readonly AdaptiveToolbarItemSpec[];
}

export interface AdaptiveToolbarLayoutResult {
  readonly tier: AdaptiveToolbarTier;
  readonly secondaryRows: readonly (readonly AdaptiveToolbarItemSpec[])[];
}

function measureGroupIslandWidth(items: readonly AdaptiveToolbarItemSpec[]): number {
  if (items.length === 0) return 0;
  return items.reduce((acc, item, i) => acc + (i > 0 ? TOOLBAR_ITEM_GAP_PX : 0) + Math.max(36, item.estimatedWidthPx), TOOLBAR_ISLAND_PAD_PX);
}

/** Pure port of Flutter `_AdaptiveVideoToolbar` 3-tier layout with anti-orphan rule (`>= 2` items/row). */
export function computeAdaptiveToolbarLayout(input: AdaptiveToolbarLayoutInput): AdaptiveToolbarLayoutResult {
  const maxWidth = Math.max(160, input.maxWidthPx);
  const backendW = measureGroupIslandWidth(input.backendItems);
  const tuningW = measureGroupIslandWidth(input.tuningItems);
  const windowW = measureGroupIslandWidth(input.windowItems);
  const optionalCount =
    (input.backendItems.length > 0 ? 1 : 0) +
    (input.tuningItems.length > 0 ? 1 : 0) +
    (input.windowItems.length > 0 ? 1 : 0);

  const wideTotalWidth =
    backendW + TOOLBAR_TRANSPORT_ISLAND_WIDTH_PX + tuningW + windowW +
    TOOLBAR_MORE_ISLAND_WIDTH_PX + input.clockIslandWidthPx + (3 + optionalCount - 1) * TOOLBAR_ISLAND_GAP_PX;

  const allSecondary = [...input.backendItems, ...input.tuningItems, ...input.windowItems];
  if (maxWidth >= wideTotalWidth) {
    return { tier: "singleRow", secondaryRows: allSecondary.length > 0 ? [allSecondary] : [] };
  }

  const secondaryTotalWidth = backendW + tuningW + windowW + (optionalCount > 1 ? (optionalCount - 1) * TOOLBAR_ISLAND_GAP_PX : 0);
  if (allSecondary.length > 0 && maxWidth >= secondaryTotalWidth) {
    return { tier: "twoRow", secondaryRows: [allSecondary] };
  }

  const rows: AdaptiveToolbarItemSpec[][] = [[]];
  let usedWidth = TOOLBAR_ISLAND_PAD_PX;
  for (const item of allSecondary) {
    const itemW = Math.min(maxWidth - TOOLBAR_ISLAND_PAD_PX, Math.max(36, item.estimatedWidthPx));
    const add = rows[rows.length - 1].length === 0 ? itemW : itemW + TOOLBAR_ITEM_GAP_PX;
    if (rows[rows.length - 1].length > 0 && usedWidth + add > maxWidth) {
      rows.push([]);
      usedWidth = TOOLBAR_ISLAND_PAD_PX;
    }
    rows[rows.length - 1].push(item);
    usedWidth += add;
  }

  if (rows.length > 1 && rows[rows.length - 1].length === 1 && rows[rows.length - 2].length > 2) {
    rows[rows.length - 1].unshift(rows[rows.length - 2].pop()!);
  }
  return { tier: "wrapped", secondaryRows: rows.filter((r) => r.length > 0) };
}

// 7. More Menu Entries & Keyboard Shortcut Dispatcher

export interface MediaMoreMenuEntry {
  readonly id:
    | "playlist" | "history" | "frameStepBack" | "frameStepForward" | "loopMode"
    | "abLoop" | "abClear" | "screenshot" | "seekMode" | "audioOnly" | "pip" | "info";
  readonly i18nKey: string;
  readonly shortcut?: string;
  readonly checked: boolean;
  readonly disabled: boolean;
  readonly dividerBefore?: boolean;
}

export function buildMoreMenuEntries(
  state: MediaControlsState,
  capabilities: MediaBackendCapabilities,
  options: { readonly hasHistory?: boolean; readonly audioOnlyAvailable?: boolean } = {},
): readonly MediaMoreMenuEntry[] {
  const entries: MediaMoreMenuEntry[] = [];
  if (state.playlistCount > 1) {
    entries.push({ id: "playlist", i18nKey: "media.controls.playlist", checked: state.activePanel === "playlist", disabled: false });
  }
  if (options.hasHistory !== false) {
    entries.push({ id: "history", i18nKey: "media.controls.history", checked: state.activePanel === "history", disabled: false });
  }
  entries.push(
    { id: "frameStepBack", i18nKey: "media.controls.frameStepBack", shortcut: ",", checked: false, disabled: !capabilities.supportsFrameStep },
    { id: "frameStepForward", i18nKey: "media.controls.frameStepForward", shortcut: ".", checked: false, disabled: !capabilities.supportsFrameStep },
    { id: "loopMode", i18nKey: `media.controls.loop.${state.loopMode}`, shortcut: "R", checked: state.loopMode !== "none", disabled: false },
    { id: "abLoop", i18nKey: "media.controls.abLoop", shortcut: "A", checked: state.abLoop !== null || state.pendingPointAMs !== null, disabled: false },
  );
  if (state.abLoop !== null || state.pendingPointAMs !== null) {
    entries.push({ id: "abClear", i18nKey: "media.controls.abClear", checked: false, disabled: false });
  }
  entries.push(
    { id: "screenshot", i18nKey: "media.controls.screenshot", shortcut: "S", checked: false, disabled: !capabilities.supportsScreenshot, dividerBefore: true },
    { id: "seekMode", i18nKey: "media.controls.seekMode", checked: state.seekMode, disabled: false },
  );
  if (options.audioOnlyAvailable !== false) {
    entries.push({ id: "audioOnly", i18nKey: "media.controls.audioOnly", checked: state.audioOnly, disabled: false });
  }
  entries.push(
    { id: "pip", i18nKey: "media.controls.pip", shortcut: "P", checked: state.inWindowPip, disabled: !capabilities.supportsPiP },
    { id: "info", i18nKey: "media.controls.info", shortcut: "I", checked: state.activePanel === "info", disabled: false },
  );
  return entries;
}

export type MediaKeyboardAction =
  | "playPause" | "seekBackward" | "seekForward" | "frameStepBack" | "frameStepForward"
  | "speedDown" | "speedUp" | "toggleSpeed" | "volumeUp" | "volumeDown" | "toggleMute"
  | "cycleLoop" | "abLoopTap" | "screenshot" | "toggleFullscreen" | "closePanelOrExitFullscreen" | null;

export function resolveMediaKeyboardAction(
  key: string,
  modifiers: { readonly ctrl?: boolean; readonly meta?: boolean; readonly alt?: boolean } = {},
): MediaKeyboardAction {
  if (modifiers.ctrl || modifiers.meta || modifiers.alt) return null;
  switch (key) {
    case " ": case "Spacebar": case "k": case "K": return "playPause";
    case "j": case "J": case "ArrowLeft": return "seekBackward";
    case "l": case "L": case "ArrowRight": return "seekForward";
    case ",": return "frameStepBack";
    case ".": return "frameStepForward";
    case "[": return "speedDown";
    case "]": return "speedUp";
    case "Backspace": return "toggleSpeed";
    case "ArrowUp": return "volumeUp";
    case "ArrowDown": return "volumeDown";
    case "m": case "M": return "toggleMute";
    case "r": case "R": return "cycleLoop";
    case "a": case "A": return "abLoopTap";
    case "s": case "S": return "screenshot";
    case "f": case "F": return "toggleFullscreen";
    case "Escape": return "closePanelOrExitFullscreen";
    default: return null;
  }
}
