/**
 * Pure TypeScript types and constants mirroring `core/venire_media_core/src/contracts.rs`
 * (aligned 1:1 with Rust serde wire format; commit `c8731711`).
 *
 * Constraints:
 * - Zero side effects
 * - Zero DOM / Node dependencies
 * - Zero runtime imports
 * - Read-only mirror of `contracts.rs` (do not diverge field names or serde tags)
 */

// ---------------------------------------------------------------------------
// Scalar Range & Throttle Constants
// ---------------------------------------------------------------------------

export const PLAYBACK_RATE_MIN = 0.25;
export const PLAYBACK_RATE_MAX = 16.0;
export const PLAYBACK_RATE_STEP = 0.25;

export const VOLUME_MIN_PERCENT = 0;
export const VOLUME_MAX_PERCENT = 100;
export const VOLUME_BOOST_MAX_PERCENT = 130;

export const FILTER_MIN = 0;
export const FILTER_MAX = 200;
export const FILTER_NEUTRAL = 100;

export const SUBTITLE_SIZE_MIN_EM = 0.5;
export const SUBTITLE_SIZE_MAX_EM = 3.0;
export const SUBTITLE_BG_OPACITY_MIN = 0;
export const SUBTITLE_BG_OPACITY_MAX = 100;
export const SUBTITLE_BOTTOM_MIN_PERCENT = 0;
export const SUBTITLE_BOTTOM_MAX_PERCENT = 30;

export const PROGRESS_THROTTLE_MS = 100;

// ---------------------------------------------------------------------------
// Default Parameter Constants
// ---------------------------------------------------------------------------

export const DEFAULT_MPV_BACKEND_ID = "rossi.mpv";
export const DEFAULT_PLAYBACK_RATE = 1.0;

export const DEFAULT_SUBTITLE_SIZE_EM = 1.0;
export const DEFAULT_SUBTITLE_COLOR_HEX = "ffffff";
export const DEFAULT_SUBTITLE_BG_OPACITY_PERCENT = 70;
export const DEFAULT_SUBTITLE_BOTTOM_PERCENT = 5;
export const DEFAULT_SUBTITLE_DELAY_MS = 0;

export const DEFAULT_MPV_HARDWARE_DECODE = true;
export const DEFAULT_MPV_DEINTERLACE = false;
export const DEFAULT_MPV_AUDIO_PITCH_CORRECTION = true;
export const DEFAULT_MPV_DEBAND = false;
export const DEFAULT_MPV_DITHER = false;
export const DEFAULT_MPV_NETWORK_TIMEOUT_SECS = 20;
export const DEFAULT_MPV_DEMUXER_MAX_BYTES_MIB = 64;
export const DEFAULT_MPV_DEMUXER_MAX_BACK_BYTES_MIB = 16;

// ---------------------------------------------------------------------------
// Routing Types & Error Codes
// ---------------------------------------------------------------------------

export const MEDIA_ROUTE_TIERS = [
  "L1_NSH_VIDEO",
  "L2_LIBMPV_NSHM",
  "L3_WEBVIEW_FALLBACK",
] as const;

export type MediaRouteTier = (typeof MEDIA_ROUTE_TIERS)[number];

export const MEDIA_ROUTE_REASONS = [
  "drm_or_web_required",
  "libmpv_unavailable_fallback",
  "l1_lightweight_mp4",
  "l2_advanced_or_container",
] as const;

export type MediaRouteReason = (typeof MEDIA_ROUTE_REASONS)[number];

export interface MediaBackendCapabilities {
  supportsSubtitles: boolean;
  supportsExternalSubtitles: boolean;
  supportsChapters: boolean;
  supportsFilters: boolean;
  supportsAudioTracks: boolean;
  supportsFrameStep: boolean;
  supportsScreenshot: boolean;
  supportsPip: boolean;
}

export const MEDIA_BACKEND_CAPABILITIES_LIBMPV_DEFAULT: Readonly<MediaBackendCapabilities> = {
  supportsSubtitles: true,
  supportsExternalSubtitles: true,
  supportsChapters: true,
  supportsFilters: true,
  supportsAudioTracks: true,
  supportsFrameStep: true,
  supportsScreenshot: true,
  supportsPip: true,
};

export const MEDIA_BACKEND_CAPABILITIES_L1_MINIMAL: Readonly<MediaBackendCapabilities> = {
  supportsSubtitles: false,
  supportsExternalSubtitles: false,
  supportsChapters: false,
  supportsFilters: false,
  supportsAudioTracks: false,
  supportsFrameStep: false,
  supportsScreenshot: false,
  supportsPip: false,
};

export interface MediaRouteInput {
  uri: string;
  mimeType?: string | null;
  hasHttpHeaders?: boolean;
  requiresAdvancedControls?: boolean;
  hasExternalSubtitles?: boolean;
  l1Failed?: boolean;
  requiresWebViewDrm?: boolean;
  libmpvAvailable: boolean;
}

export interface MediaRouteDecision {
  tier: MediaRouteTier;
  reason: MediaRouteReason;
  capabilities: MediaBackendCapabilities;
}

export const NETWORK_FAILURE_KINDS = [
  "fatalHttpAuthOrMissing",
  "retryableTimeoutOrIo",
  "other",
] as const;

export type NetworkFailureKind = (typeof NETWORK_FAILURE_KINDS)[number];

// ---------------------------------------------------------------------------
// Playback State Types
// ---------------------------------------------------------------------------

export const VIDEO_ENGINE_PHASES = [
  "idle",
  "opening",
  "prerolling",
  "ready",
  "failed",
] as const;

export type VideoEnginePhase = (typeof VIDEO_ENGINE_PHASES)[number];

export const MEDIA_LOOP_MODES = ["list", "single", "none"] as const;

export type MediaLoopMode = (typeof MEDIA_LOOP_MODES)[number];

export interface MediaTrack {
  id: string;
  title: string;
  language?: string | null;
  external?: boolean;
  selected?: boolean;
}

export interface MediaChapter {
  index: number;
  title: string;
  atMs: number;
}

export interface MediaAbLoop {
  aMs: number;
  bMs: number;
}

export interface MediaFilterState {
  brightness: number;
  contrast: number;
  saturation: number;
}

export const DEFAULT_MEDIA_FILTER_STATE: Readonly<MediaFilterState> = {
  brightness: FILTER_NEUTRAL,
  contrast: FILTER_NEUTRAL,
  saturation: FILTER_NEUTRAL,
};

export interface MediaSubtitleStyle {
  sizeEm: number;
  colorHex: string;
  backgroundOpacityPercent: number;
  bottomPercent: number;
}

export const DEFAULT_MEDIA_SUBTITLE_STYLE: Readonly<MediaSubtitleStyle> = {
  sizeEm: DEFAULT_SUBTITLE_SIZE_EM,
  colorHex: DEFAULT_SUBTITLE_COLOR_HEX,
  backgroundOpacityPercent: DEFAULT_SUBTITLE_BG_OPACITY_PERCENT,
  bottomPercent: DEFAULT_SUBTITLE_BOTTOM_PERCENT,
};

export interface MpvProfile {
  hardwareDecode: boolean;
  deinterlace: boolean;
  audioPitchCorrection: boolean;
  deband: boolean;
  dither: boolean;
  networkTimeoutSecs: number;
  demuxerMaxBytesMib: number;
  demuxerMaxBackBytesMib: number;
}

export const DEFAULT_MPV_PROFILE: Readonly<MpvProfile> = {
  hardwareDecode: DEFAULT_MPV_HARDWARE_DECODE,
  deinterlace: DEFAULT_MPV_DEINTERLACE,
  audioPitchCorrection: DEFAULT_MPV_AUDIO_PITCH_CORRECTION,
  deband: DEFAULT_MPV_DEBAND,
  dither: DEFAULT_MPV_DITHER,
  networkTimeoutSecs: DEFAULT_MPV_NETWORK_TIMEOUT_SECS,
  demuxerMaxBytesMib: DEFAULT_MPV_DEMUXER_MAX_BYTES_MIB,
  demuxerMaxBackBytesMib: DEFAULT_MPV_DEMUXER_MAX_BACK_BYTES_MIB,
};

export interface MediaOpenOptions {
  uri: string;
  mimeType?: string | null;
  httpHeaders?: Record<string, string>;
  startPositionMs?: number | null;
  externalSubtitles?: string[];
  profile?: MpvProfile;
}

export interface PlaybackSnapshot {
  backendId: string;
  uri: string | null;
  playing: boolean;
  phase: VideoEnginePhase;
  buffering: boolean;
  positionMs: number;
  durationMs: number;
  bufferedPositionMs: number;
  playbackRate: number;
  volumePercent: number;
  muted: boolean;
  loopMode: MediaLoopMode;
  abLoop: MediaAbLoop | null;
  audioOnly: boolean;
  filter: MediaFilterState;
  subtitleStyle: MediaSubtitleStyle;
  subtitleDelayMs: number;
  selectedSubtitleTrackId: string | null;
  selectedAudioTrackId: string | null;
  subtitleTracks: MediaTrack[];
  audioTracks: MediaTrack[];
  chapters: MediaChapter[];
  failureReason: string | null;
}

export const DEFAULT_PLAYBACK_SNAPSHOT: Readonly<PlaybackSnapshot> = {
  backendId: DEFAULT_MPV_BACKEND_ID,
  uri: null,
  playing: false,
  phase: "idle",
  buffering: false,
  positionMs: 0,
  durationMs: 0,
  bufferedPositionMs: 0,
  playbackRate: DEFAULT_PLAYBACK_RATE,
  volumePercent: VOLUME_MAX_PERCENT,
  muted: false,
  loopMode: "list",
  abLoop: null,
  audioOnly: false,
  filter: DEFAULT_MEDIA_FILTER_STATE,
  subtitleStyle: DEFAULT_MEDIA_SUBTITLE_STYLE,
  subtitleDelayMs: DEFAULT_SUBTITLE_DELAY_MS,
  selectedSubtitleTrackId: null,
  selectedAudioTrackId: null,
  subtitleTracks: [],
  audioTracks: [],
  chapters: [],
  failureReason: null,
};

export interface MpvProbeResult {
  available: boolean;
  dylibPath: string | null;
  apiVersion: number | null;
  apiVersionString: string | null;
  capabilities: MediaBackendCapabilities;
  error: string | null;
}

// ---------------------------------------------------------------------------
// Transport Command Union (wire-compatible with #[serde(tag = "type", rename_all = "camelCase")])
// ---------------------------------------------------------------------------

export const MEDIA_TRANSPORT_COMMAND_TYPES = [
  "play",
  "pause",
  "seek",
  "seekRelative",
  "stepFrame",
  "jumpChapter",
  "setRate",
  "setVolume",
  "setMuted",
  "setLoopFile",
  "setAbLoop",
  "setFilter",
  "setSubtitleStyle",
  "setSubtitleDelay",
  "selectSubtitleTrack",
  "selectAudioTrack",
  "addSubtitleFile",
  "setVideoEnabled",
  "screenshot",
] as const;

export type MediaTransportCommandType =
  (typeof MEDIA_TRANSPORT_COMMAND_TYPES)[number];

export type MediaTransportCommand =
  | { type: "play" }
  | { type: "pause" }
  | { type: "seek"; positionMs: number }
  | { type: "seekRelative"; deltaMs: number }
  | { type: "stepFrame"; direction: number }
  | { type: "jumpChapter"; direction: number }
  | { type: "setRate"; rate: number }
  | { type: "setVolume"; percent: number }
  | { type: "setMuted"; muted: boolean }
  | { type: "setLoopFile"; enabled: boolean }
  | { type: "setAbLoop"; range: MediaAbLoop | null }
  | { type: "setFilter"; filter: MediaFilterState }
  | { type: "setSubtitleStyle"; style: MediaSubtitleStyle }
  | { type: "setSubtitleDelay"; delayMs: number }
  | { type: "selectSubtitleTrack"; trackId: string | null }
  | { type: "selectAudioTrack"; trackId: string | null }
  | { type: "addSubtitleFile"; path: string }
  | { type: "setVideoEnabled"; enabled: boolean }
  | { type: "screenshot" };
