//! Serde contracts aligned 1:1 with `media_player_controls_contract.ts` (NSH-74)
//! and Flutter `flutter/packages/venire_media_player/` domain types.

use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};

pub const PLAYBACK_RATE_MIN: f64 = 0.25;
pub const PLAYBACK_RATE_MAX: f64 = 16.0;
pub const PLAYBACK_RATE_STEP: f64 = 0.25;

pub const VOLUME_MIN_PERCENT: i32 = 0;
pub const VOLUME_MAX_PERCENT: i32 = 100;
pub const VOLUME_BOOST_MAX_PERCENT: i32 = 130;

pub const FILTER_MIN: i32 = 0;
pub const FILTER_MAX: i32 = 200;
pub const FILTER_NEUTRAL: i32 = 100;

pub const SUBTITLE_SIZE_MIN_EM: f64 = 0.5;
pub const SUBTITLE_SIZE_MAX_EM: f64 = 3.0;
pub const SUBTITLE_BG_OPACITY_MIN: i32 = 0;
pub const SUBTITLE_BG_OPACITY_MAX: i32 = 100;
pub const SUBTITLE_BOTTOM_MIN_PERCENT: i32 = 0;
pub const SUBTITLE_BOTTOM_MAX_PERCENT: i32 = 30;

pub const PROGRESS_THROTTLE_MS: u64 = 100;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum MediaRouteTier {
    #[serde(rename = "L1_NSH_VIDEO")]
    L1NshVideo,
    #[serde(rename = "L2_LIBMPV_NSHM")]
    L2LibmpvNshm,
    #[serde(rename = "L3_WEBVIEW_FALLBACK")]
    L3WebviewFallback,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum MediaRouteReason {
    #[serde(rename = "drm_or_web_required")]
    DrmOrWebRequired,
    #[serde(rename = "libmpv_unavailable_fallback")]
    LibmpvUnavailableFallback,
    #[serde(rename = "l1_lightweight_mp4")]
    L1LightweightMp4,
    #[serde(rename = "l2_advanced_or_container")]
    L2AdvancedOrContainer,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MediaBackendCapabilities {
    pub supports_subtitles: bool,
    pub supports_external_subtitles: bool,
    pub supports_chapters: bool,
    pub supports_filters: bool,
    pub supports_audio_tracks: bool,
    pub supports_frame_step: bool,
    pub supports_screenshot: bool,
    pub supports_pip: bool,
}

impl MediaBackendCapabilities {
    pub const LIBMPV_DEFAULT: Self = Self {
        supports_subtitles: true,
        supports_external_subtitles: true,
        supports_chapters: true,
        supports_filters: true,
        supports_audio_tracks: true,
        supports_frame_step: true,
        supports_screenshot: true,
        supports_pip: true,
    };

    pub const L1_MINIMAL: Self = Self {
        supports_subtitles: false,
        supports_external_subtitles: false,
        supports_chapters: false,
        supports_filters: false,
        supports_audio_tracks: false,
        supports_frame_step: false,
        supports_screenshot: false,
        supports_pip: false,
    };
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MediaRouteInput {
    pub uri: String,
    #[serde(default)]
    pub mime_type: Option<String>,
    #[serde(default)]
    pub has_http_headers: bool,
    #[serde(default)]
    pub requires_advanced_controls: bool,
    #[serde(default)]
    pub has_external_subtitles: bool,
    #[serde(default)]
    pub l1_failed: bool,
    #[serde(default)]
    pub requires_web_view_drm: bool,
    pub libmpv_available: bool,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MediaRouteDecision {
    pub tier: MediaRouteTier,
    pub reason: MediaRouteReason,
    pub capabilities: MediaBackendCapabilities,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum VideoEnginePhase {
    #[default]
    Idle,
    Opening,
    Prerolling,
    Ready,
    Failed,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum MediaLoopMode {
    #[default]
    List,
    Single,
    None,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MediaTrack {
    pub id: String,
    pub title: String,
    #[serde(default)]
    pub language: Option<String>,
    #[serde(default)]
    pub external: bool,
    #[serde(default)]
    pub selected: bool,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MediaChapter {
    pub index: usize,
    pub title: String,
    pub at_ms: u64,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MediaAbLoop {
    pub a_ms: u64,
    pub b_ms: u64,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MediaFilterState {
    pub brightness: i32,
    pub contrast: i32,
    pub saturation: i32,
}

impl Default for MediaFilterState {
    fn default() -> Self {
        Self {
            brightness: FILTER_NEUTRAL,
            contrast: FILTER_NEUTRAL,
            saturation: FILTER_NEUTRAL,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MediaSubtitleStyle {
    pub size_em: f64,
    pub color_hex: String,
    pub background_opacity_percent: i32,
    pub bottom_percent: i32,
}

impl Default for MediaSubtitleStyle {
    fn default() -> Self {
        Self {
            size_em: 1.0,
            color_hex: "ffffff".to_string(),
            background_opacity_percent: 70,
            bottom_percent: 5,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MpvProfile {
    #[serde(default = "default_true")]
    pub hardware_decode: bool,
    #[serde(default)]
    pub deinterlace: bool,
    #[serde(default = "default_true")]
    pub audio_pitch_correction: bool,
    #[serde(default)]
    pub deband: bool,
    #[serde(default)]
    pub dither: bool,
    #[serde(default = "default_network_timeout")]
    pub network_timeout_secs: u32,
    #[serde(default = "default_demuxer_max_mib")]
    pub demuxer_max_bytes_mib: u32,
    #[serde(default = "default_demuxer_back_mib")]
    pub demuxer_max_back_bytes_mib: u32,
}

fn default_true() -> bool {
    true
}
fn default_network_timeout() -> u32 {
    20
}
fn default_demuxer_max_mib() -> u32 {
    64
}
fn default_demuxer_back_mib() -> u32 {
    16
}

impl Default for MpvProfile {
    fn default() -> Self {
        Self {
            hardware_decode: true,
            deinterlace: false,
            audio_pitch_correction: true,
            deband: false,
            dither: false,
            network_timeout_secs: default_network_timeout(),
            demuxer_max_bytes_mib: default_demuxer_max_mib(),
            demuxer_max_back_bytes_mib: default_demuxer_back_mib(),
        }
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MediaOpenOptions {
    pub uri: String,
    #[serde(default)]
    pub mime_type: Option<String>,
    #[serde(default)]
    pub http_headers: BTreeMap<String, String>,
    #[serde(default)]
    pub start_position_ms: Option<u64>,
    #[serde(default)]
    pub external_subtitles: Vec<String>,
    #[serde(default)]
    pub profile: MpvProfile,
}

/// Exact wire-compatible mirror of `MediaTransportCommand` in `media_player_controls_contract.ts`.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "camelCase")]
pub enum MediaTransportCommand {
    Play,
    Pause,
    Seek {
        #[serde(rename = "positionMs")]
        position_ms: u64,
    },
    SeekRelative {
        #[serde(rename = "deltaMs")]
        delta_ms: i64,
    },
    StepFrame {
        direction: i8,
    },
    JumpChapter {
        direction: i8,
    },
    SetRate {
        rate: f64,
    },
    SetVolume {
        percent: i32,
    },
    SetMuted {
        muted: bool,
    },
    SetLoopFile {
        enabled: bool,
    },
    SetAbLoop {
        range: Option<MediaAbLoop>,
    },
    SetFilter {
        filter: MediaFilterState,
    },
    SetSubtitleStyle {
        style: MediaSubtitleStyle,
    },
    SetSubtitleDelay {
        #[serde(rename = "delayMs")]
        delay_ms: i64,
    },
    SelectSubtitleTrack {
        #[serde(rename = "trackId")]
        track_id: Option<String>,
    },
    SelectAudioTrack {
        #[serde(rename = "trackId")]
        track_id: Option<String>,
    },
    AddSubtitleFile {
        path: String,
    },
    SetVideoEnabled {
        enabled: bool,
    },
    SetGlslShaders {
        paths: Vec<String>,
    },
    ClearGlslShaders,
    Screenshot,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlaybackSnapshot {
    pub backend_id: String,
    pub uri: Option<String>,
    pub playing: bool,
    pub phase: VideoEnginePhase,
    pub buffering: bool,
    pub position_ms: u64,
    pub duration_ms: u64,
    pub buffered_position_ms: u64,
    pub playback_rate: f64,
    pub volume_percent: i32,
    pub muted: bool,
    pub loop_mode: MediaLoopMode,
    pub ab_loop: Option<MediaAbLoop>,
    pub audio_only: bool,
    pub filter: MediaFilterState,
    pub active_glsl_shaders: Vec<String>,
    pub subtitle_style: MediaSubtitleStyle,
    pub subtitle_delay_ms: i64,
    pub selected_subtitle_track_id: Option<String>,
    pub selected_audio_track_id: Option<String>,
    pub subtitle_tracks: Vec<MediaTrack>,
    pub audio_tracks: Vec<MediaTrack>,
    pub chapters: Vec<MediaChapter>,
    pub failure_reason: Option<String>,
}

impl Default for PlaybackSnapshot {
    fn default() -> Self {
        Self {
            backend_id: "rossi.mpv".to_string(),
            uri: None,
            playing: false,
            phase: VideoEnginePhase::Idle,
            buffering: false,
            position_ms: 0,
            duration_ms: 0,
            buffered_position_ms: 0,
            playback_rate: 1.0,
            volume_percent: VOLUME_MAX_PERCENT,
            muted: false,
            loop_mode: MediaLoopMode::List,
            ab_loop: None,
            audio_only: false,
            filter: MediaFilterState::default(),
            active_glsl_shaders: Vec::new(),
            subtitle_style: MediaSubtitleStyle::default(),
            subtitle_delay_ms: 0,
            selected_subtitle_track_id: None,
            selected_audio_track_id: None,
            subtitle_tracks: Vec::new(),
            audio_tracks: Vec::new(),
            chapters: Vec::new(),
            failure_reason: None,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MpvProbeResult {
    pub available: bool,
    pub dylib_path: Option<String>,
    pub api_version: Option<u64>,
    pub api_version_string: Option<String>,
    pub capabilities: MediaBackendCapabilities,
    pub error: Option<String>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum NetworkFailureKind {
    FatalHttpAuthOrMissing,
    RetryableTimeoutOrIo,
    Other,
}
