//! Pure framework-agnostic Rust state machine for NSH-100: Rossi Reader Video Page.
//!
//! Architectural invariant:
//! - Zero UI, Flutter, FRB, UniFFI, or NSH dependencies.
//! - Crux-style deterministic `Event -> Model -> Vec<Effect> -> ViewModel` with
//!   monotonically increasing `revision` for immutable snapshots.
//! - Sinks both playback/session lifecycle (AC #1) and surface gesture recognition
//!   (single-tap, double-tap left/center/right, long-press 2x boost, horizontal scrub,
//!   vertical brightness/volume drag) into Rust Core so TSX only renders and dispatches.

use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

pub const DEFAULT_SEEK_STEP_MS: i64 = 10_000;
pub const PROGRESS_THROTTLE_MS: u64 = 100;
pub const COMPLETION_MAX_TOLERANCE_MS: u64 = 5_000;
pub const COMPLETION_TOLERANCE_RATIO: f64 = 0.05;
pub const PLAYBACK_RATE_MIN: f64 = 0.25;
pub const PLAYBACK_RATE_MAX: f64 = 16.0;
pub const PLAYBACK_RATE_STEP: f64 = 0.25;
pub const PLAYBACK_RATE_BOOST: f64 = 2.0;
pub const PLAYBACK_RATE_PRESETS: [f64; 4] = [0.5, 1.0, 1.5, 2.0];
pub const VOLUME_MIN_PERCENT: u8 = 0;
pub const VOLUME_MAX_PERCENT: u8 = 100;
pub const VOLUME_BOOST_MAX_PERCENT: u8 = 130;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum PageKind {
    Image,
    Video,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct VideoPageDescriptor {
    pub index: usize,
    pub kind: PageKind,
    pub uri: String,
    pub title: Option<String>,
    pub mime_type: Option<String>,
    pub duration_ms: Option<u64>,
    #[serde(default)]
    pub has_http_headers: bool,
    #[serde(default)]
    pub has_external_subtitles: bool,
    #[serde(default)]
    pub requires_advanced_controls: bool,
    #[serde(default)]
    pub requires_webview_drm: bool,
    #[serde(default)]
    pub l1_failed: bool,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum MediaRouteTier {
    L1NshVideo,
    L2LibmpvNshm,
    L3WebviewFallback,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum MediaRouteReason {
    DrmOrWebRequired,
    LibmpvUnavailableFallback,
    L1LightweightMp4,
    L2AdvancedOrContainer,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct MediaRouteDecision {
    pub tier: MediaRouteTier,
    pub reason: MediaRouteReason,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum VideoEnginePhase {
    Idle,
    Opening,
    Prerolling,
    Ready,
    Failed,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum LoopMode {
    List,
    Single,
    None,
}

impl LoopMode {
    pub fn next(self) -> Self {
        match self {
            Self::List => Self::Single,
            Self::Single => Self::None,
            Self::None => Self::List,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct AbLoopRange {
    pub a_ms: u64,
    pub b_ms: u64,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum TapZone {
    Left,
    Center,
    Right,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum VerticalDragZone {
    LeftBrightness,
    RightVolume,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct SyncedProgress {
    pub position_ms: u64,
    pub duration_ms: u64,
    pub completed: bool,
    pub last_synced_at_ms: u64,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum LifecycleEvent {
    Attached {
        page_index: usize,
        restore_position_ms: u64,
    },
    PausedOnLeave {
        page_index: usize,
        position_ms: u64,
    },
    Released {
        page_index: usize,
    },
    SessionClosed {
        released_page_index: Option<usize>,
    },
    FallbackNotice {
        page_index: usize,
        reason: MediaRouteReason,
    },
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "camelCase")]
pub enum VideoEffect {
    Play,
    Pause,
    Seek { position_ms: u64 },
    SeekRelative { delta_ms: i64 },
    SetRate { rate: f64 },
    SetVolume { percent: u8 },
    SetMuted { muted: bool },
    SetLoopFile { enabled: bool },
    SetAbLoop { range: Option<AbLoopRange> },
    SetVideoEnabled { enabled: bool },
    ReleaseHandle { page_index: usize },
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "camelCase")]
pub enum RossiVideoEvent {
    Navigate {
        target_page_index: usize,
        now_ms: u64,
    },
    SyncProgress {
        position_ms: u64,
        duration_ms: Option<u64>,
        buffered_position_ms: Option<u64>,
        now_ms: u64,
        force: bool,
    },
    CloseSession {
        now_ms: u64,
    },
    TogglePlayPause,
    SeekRelative {
        delta_ms: i64,
    },
    SetRate {
        rate: f64,
    },
    SetVolume {
        percent: u8,
        allow_boost: bool,
    },
    ToggleMute,
    CycleLoopMode,
    TapAbLoop,
    ClearAbLoop,
    TogglePinned,
    SetControlsVisible {
        visible: bool,
    },
    SetAudioOnly {
        enabled: bool,
    },
    BeginScrub {
        draft_ms: Option<u64>,
    },
    UpdateScrubDraft {
        fraction: Option<f64>,
        position_ms: Option<u64>,
    },
    CommitScrub,
    CancelScrub,
    SingleTap,
    DoubleTap {
        zone: TapZone,
    },
    LongPressStart,
    LongPressEnd,
    HorizontalDrag {
        delta_ms: i64,
    },
    VerticalDrag {
        zone: VerticalDragZone,
        delta_percent: i16,
    },
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct RossiVideoPageModel {
    pub revision: u64,
    pub current_page_index: usize,
    pub total_pages: usize,
    pub active_video_page_index: Option<usize>,
    pub handle_released: bool,
    pub session_closed: bool,
    pub libmpv_available: bool,
    pub route: Option<MediaRouteDecision>,

    // Playback state
    pub playing: bool,
    pub phase: VideoEnginePhase,
    pub buffering: bool,
    pub position_ms: u64,
    pub duration_ms: u64,
    pub buffered_position_ms: u64,
    pub playback_rate: f64,
    pub previous_playback_rate: f64,
    pub pre_boost_rate: Option<f64>,
    pub volume_percent: u8,
    pub brightness_percent: u8,
    pub muted: bool,
    pub loop_mode: LoopMode,
    pub ab_loop: Option<AbLoopRange>,
    pub pending_point_a_ms: Option<u64>,
    pub seek_mode: bool,
    pub audio_only: bool,
    pub controls_visible: bool,
    pub pinned: bool,
    pub scrubbing: bool,
    pub scrub_draft_ms: Option<u64>,
    pub failure_reason: Option<String>,

    // Shared session progress & lifecycle
    pub progress_by_page: BTreeMap<usize, SyncedProgress>,
    pub released_page_indices: Vec<usize>,
    pub last_restore_position_ms: u64,
    pub events: Vec<LifecycleEvent>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct RossiVideoPageView {
    pub revision: u64,
    pub current_page_index: usize,
    pub total_pages: usize,
    pub active_video_page_index: Option<usize>,
    pub can_prev: bool,
    pub can_next: bool,
    pub handle_released: bool,
    pub session_closed: bool,
    pub is_fallback: bool,
    pub route: Option<MediaRouteDecision>,
    pub playing: bool,
    pub phase: VideoEnginePhase,
    pub position_ms: u64,
    pub display_position_ms: u64,
    pub duration_ms: u64,
    pub scrub_fraction: f64,
    pub playback_rate: f64,
    pub is_speed_boosted: bool,
    pub volume_percent: u8,
    pub brightness_percent: u8,
    pub muted: bool,
    pub loop_mode: LoopMode,
    pub ab_loop: Option<AbLoopRange>,
    pub controls_visible: bool,
    pub pinned: bool,
    pub scrubbing: bool,
    pub last_restore_position_ms: u64,
}

fn clamp_position_ms(pos: u64, duration: u64) -> u64 {
    if duration == 0 {
        0
    } else {
        pos.min(duration)
    }
}

fn clamp_playback_rate(rate: f64) -> f64 {
    if !rate.is_finite() {
        return 1.0;
    }
    let stepped = (rate / PLAYBACK_RATE_STEP).round() * PLAYBACK_RATE_STEP;
    let clamped = stepped.clamp(PLAYBACK_RATE_MIN, PLAYBACK_RATE_MAX);
    (clamped * 100.0).round() / 100.0
}

pub fn is_playback_completed(position_ms: u64, duration_ms: u64) -> bool {
    if duration_ms == 0 || position_ms == 0 {
        return false;
    }
    let ratio_tol = (duration_ms as f64 * COMPLETION_TOLERANCE_RATIO).round() as u64;
    let tolerance = COMPLETION_MAX_TOLERANCE_MS.min(ratio_tol);
    position_ms >= duration_ms.saturating_sub(tolerance)
}

pub fn resolve_restore_position_ms(position_ms: u64, duration_ms: u64, completed: bool) -> u64 {
    if completed || position_ms == 0 || duration_ms == 0 {
        return 0;
    }
    if position_ms >= duration_ms.saturating_sub(COMPLETION_MAX_TOLERANCE_MS) {
        return 0;
    }
    position_ms.min(duration_ms)
}

fn is_lightweight_mp4(page: &VideoPageDescriptor) -> bool {
    let clean = page.uri.split(['?', '#']).next().unwrap_or("");
    let lower = clean.to_ascii_lowercase();
    let ext_ok = lower.ends_with(".mp4") || lower.ends_with(".mov") || lower.ends_with(".m4v");
    let mime_ok = matches!(
        page.mime_type.as_deref().map(str::to_ascii_lowercase).as_deref(),
        Some("video/mp4") | Some("video/quicktime")
    );
    ext_ok || mime_ok
}

pub fn resolve_route(page: &VideoPageDescriptor, libmpv_available: bool) -> MediaRouteDecision {
    if page.requires_webview_drm {
        return MediaRouteDecision {
            tier: MediaRouteTier::L3WebviewFallback,
            reason: MediaRouteReason::DrmOrWebRequired,
        };
    }
    let can_use_l1 = is_lightweight_mp4(page)
        && !page.has_http_headers
        && !page.requires_advanced_controls
        && !page.has_external_subtitles
        && !page.l1_failed;
    if can_use_l1 {
        return MediaRouteDecision {
            tier: MediaRouteTier::L1NshVideo,
            reason: MediaRouteReason::L1LightweightMp4,
        };
    }
    if libmpv_available {
        return MediaRouteDecision {
            tier: MediaRouteTier::L2LibmpvNshm,
            reason: MediaRouteReason::L2AdvancedOrContainer,
        };
    }
    MediaRouteDecision {
        tier: MediaRouteTier::L3WebviewFallback,
        reason: MediaRouteReason::LibmpvUnavailableFallback,
    }
}

impl RossiVideoPageModel {
    pub fn new(
        pages: &[VideoPageDescriptor],
        initial_page_index: usize,
        libmpv_available: bool,
        initial_progress: BTreeMap<usize, SyncedProgress>,
    ) -> Self {
        let total_pages = pages.len();
        let current_page_index = if total_pages == 0 {
            0
        } else {
            initial_page_index.min(total_pages - 1)
        };
        let mut model = Self {
            revision: 1,
            current_page_index,
            total_pages,
            active_video_page_index: None,
            handle_released: true,
            session_closed: false,
            libmpv_available,
            route: None,
            playing: false,
            phase: VideoEnginePhase::Idle,
            buffering: false,
            position_ms: 0,
            duration_ms: 0,
            buffered_position_ms: 0,
            playback_rate: 1.0,
            previous_playback_rate: 1.5,
            pre_boost_rate: None,
            volume_percent: VOLUME_MAX_PERCENT,
            brightness_percent: 100,
            muted: false,
            loop_mode: LoopMode::List,
            ab_loop: None,
            pending_point_a_ms: None,
            seek_mode: false,
            audio_only: false,
            controls_visible: true,
            pinned: false,
            scrubbing: false,
            scrub_draft_ms: None,
            failure_reason: None,
            progress_by_page: initial_progress,
            released_page_indices: Vec::new(),
            last_restore_position_ms: 0,
            events: Vec::new(),
        };
        if let Some(page) = pages.get(current_page_index)
            && page.kind == PageKind::Video
        {
            model.mount_video_page(page, &mut Vec::new());
        }
        model
    }

    fn save_progress(&mut self, page_index: usize, now_ms: u64) {
        let position_ms = clamp_position_ms(self.position_ms, self.duration_ms);
        self.progress_by_page.insert(
            page_index,
            SyncedProgress {
                position_ms,
                duration_ms: self.duration_ms,
                completed: is_playback_completed(position_ms, self.duration_ms),
                last_synced_at_ms: now_ms,
            },
        );
    }

    fn mount_video_page(&mut self, page: &VideoPageDescriptor, effects: &mut Vec<VideoEffect>) {
        let route = resolve_route(page, self.libmpv_available);
        let saved = self.progress_by_page.get(&page.index).copied();
        let duration_ms = page
            .duration_ms
            .unwrap_or_else(|| saved.map_or(0, |s| s.duration_ms));
        let restore_pos = saved
            .map(|s| resolve_restore_position_ms(s.position_ms, duration_ms, s.completed))
            .unwrap_or(0);

        self.active_video_page_index = Some(page.index);
        self.handle_released = false;
        self.route = Some(route);
        self.playing = false;
        self.phase = if route.reason == MediaRouteReason::LibmpvUnavailableFallback {
            self.failure_reason = Some("libmpv_unavailable_fallback".to_string());
            VideoEnginePhase::Failed
        } else {
            self.failure_reason = None;
            VideoEnginePhase::Opening
        };
        self.position_ms = restore_pos;
        self.duration_ms = duration_ms;
        self.buffered_position_ms = 0;
        self.scrubbing = false;
        self.scrub_draft_ms = None;
        self.last_restore_position_ms = restore_pos;
        self.events.push(LifecycleEvent::Attached {
            page_index: page.index,
            restore_position_ms: restore_pos,
        });
        if restore_pos > 0 {
            effects.push(VideoEffect::Seek {
                position_ms: restore_pos,
            });
        }
        if route.reason == MediaRouteReason::LibmpvUnavailableFallback {
            self.events.push(LifecycleEvent::FallbackNotice {
                page_index: page.index,
                reason: route.reason,
            });
        }
    }

    pub fn update(
        &mut self,
        event: RossiVideoEvent,
        pages: &[VideoPageDescriptor],
    ) -> Vec<VideoEffect> {
        if self.session_closed {
            return Vec::new();
        }
        let mut effects = Vec::new();
        let mut mutated = true;

        match event {
            RossiVideoEvent::Navigate {
                target_page_index,
                now_ms,
            } => {
                if pages.is_empty() {
                    return Vec::new();
                }
                let next_index = target_page_index.min(pages.len() - 1);
                if next_index == self.current_page_index {
                    return Vec::new();
                }
                if let Some(leaving) = self.active_video_page_index
                    && !self.handle_released
                {
                    self.save_progress(leaving, now_ms);
                    if self.playing {
                        self.playing = false;
                        effects.push(VideoEffect::Pause);
                        self.events.push(LifecycleEvent::PausedOnLeave {
                            page_index: leaving,
                            position_ms: clamp_position_ms(self.position_ms, self.duration_ms),
                        });
                    }
                    self.released_page_indices.push(leaving);
                    effects.push(VideoEffect::ReleaseHandle {
                        page_index: leaving,
                    });
                    self.events.push(LifecycleEvent::Released {
                        page_index: leaving,
                    });
                }
                self.current_page_index = next_index;
                self.total_pages = pages.len();
                self.pre_boost_rate = None;
                let target = &pages[next_index];
                if target.kind == PageKind::Video {
                    self.mount_video_page(target, &mut effects);
                } else {
                    self.active_video_page_index = None;
                    self.handle_released = true;
                    self.route = None;
                    self.playing = false;
                    self.phase = VideoEnginePhase::Idle;
                    self.position_ms = 0;
                    self.duration_ms = 0;
                    self.last_restore_position_ms = 0;
                    self.scrubbing = false;
                    self.scrub_draft_ms = None;
                }
            }
            RossiVideoEvent::SyncProgress {
                position_ms,
                duration_ms,
                buffered_position_ms,
                now_ms,
                force,
            } => {
                let Some(active) = self.active_video_page_index else {
                    return Vec::new();
                };
                if self.handle_released {
                    return Vec::new();
                }
                if !force
                    && let Some(prev) = self.progress_by_page.get(&active)
                    && now_ms.saturating_sub(prev.last_synced_at_ms) < PROGRESS_THROTTLE_MS
                {
                    return Vec::new();
                }
                if let Some(dur) = duration_ms {
                    self.duration_ms = dur;
                }
                self.position_ms = clamp_position_ms(position_ms, self.duration_ms);
                if let Some(buf) = buffered_position_ms {
                    self.buffered_position_ms = clamp_position_ms(buf, self.duration_ms);
                }
                if self.phase == VideoEnginePhase::Opening {
                    self.phase = VideoEnginePhase::Ready;
                }
                self.save_progress(active, now_ms);
            }
            RossiVideoEvent::CloseSession { now_ms } => {
                let mut released = None;
                if let Some(active) = self.active_video_page_index
                    && !self.handle_released
                {
                    self.save_progress(active, now_ms);
                    if self.playing {
                        effects.push(VideoEffect::Pause);
                    }
                    self.released_page_indices.push(active);
                    effects.push(VideoEffect::ReleaseHandle { page_index: active });
                    self.events.push(LifecycleEvent::Released {
                        page_index: active,
                    });
                    released = Some(active);
                }
                self.active_video_page_index = None;
                self.handle_released = true;
                self.session_closed = true;
                self.playing = false;
                self.phase = VideoEnginePhase::Idle;
                self.events.push(LifecycleEvent::SessionClosed {
                    released_page_index: released,
                });
            }
            RossiVideoEvent::TogglePlayPause => {
                if self.active_video_page_index.is_none() {
                    return Vec::new();
                }
                self.playing = !self.playing;
                effects.push(if self.playing {
                    VideoEffect::Play
                } else {
                    VideoEffect::Pause
                });
            }
            RossiVideoEvent::SeekRelative { delta_ms } => {
                if self.active_video_page_index.is_none() {
                    return Vec::new();
                }
                let next = (self.position_ms as i128 + delta_ms as i128)
                    .clamp(0, self.duration_ms as i128) as u64;
                self.position_ms = next;
                effects.push(VideoEffect::SeekRelative { delta_ms });
            }
            RossiVideoEvent::SetRate { rate } => {
                let clamped = clamp_playback_rate(rate);
                self.playback_rate = clamped;
                if (clamped - 1.0).abs() > 0.001 {
                    self.previous_playback_rate = clamped;
                }
                effects.push(VideoEffect::SetRate { rate: clamped });
            }
            RossiVideoEvent::SetVolume {
                percent,
                allow_boost,
            } => {
                let max = if allow_boost {
                    VOLUME_BOOST_MAX_PERCENT
                } else {
                    VOLUME_MAX_PERCENT
                };
                self.volume_percent = percent.clamp(VOLUME_MIN_PERCENT, max);
                self.muted = self.volume_percent == 0;
                effects.push(VideoEffect::SetVolume {
                    percent: self.volume_percent,
                });
                effects.push(VideoEffect::SetMuted { muted: self.muted });
            }
            RossiVideoEvent::ToggleMute => {
                self.muted = !self.muted;
                effects.push(VideoEffect::SetMuted { muted: self.muted });
            }
            RossiVideoEvent::CycleLoopMode => {
                self.loop_mode = self.loop_mode.next();
                effects.push(VideoEffect::SetLoopFile {
                    enabled: self.loop_mode == LoopMode::Single,
                });
            }
            RossiVideoEvent::TapAbLoop => {
                let now = self.position_ms;
                if let Some(a_ms) = self.pending_point_a_ms.take() {
                    if now > a_ms {
                        let range = AbLoopRange { a_ms, b_ms: now };
                        self.ab_loop = Some(range);
                        effects.push(VideoEffect::SetAbLoop { range: Some(range) });
                    } else {
                        self.ab_loop = None;
                        effects.push(VideoEffect::SetAbLoop { range: None });
                    }
                } else {
                    let had_loop = self.ab_loop.take().is_some();
                    self.pending_point_a_ms = Some(now);
                    if had_loop {
                        effects.push(VideoEffect::SetAbLoop { range: None });
                    }
                }
            }
            RossiVideoEvent::ClearAbLoop => {
                self.pending_point_a_ms = None;
                self.ab_loop = None;
                effects.push(VideoEffect::SetAbLoop { range: None });
            }
            RossiVideoEvent::TogglePinned => {
                self.pinned = !self.pinned;
                if self.pinned {
                    self.controls_visible = true;
                }
            }
            RossiVideoEvent::SetControlsVisible { visible } => {
                self.controls_visible = visible || self.pinned;
            }
            RossiVideoEvent::SetAudioOnly { enabled } => {
                self.audio_only = enabled;
                effects.push(VideoEffect::SetVideoEnabled { enabled: !enabled });
            }
            RossiVideoEvent::BeginScrub { draft_ms } => {
                self.scrubbing = true;
                self.scrub_draft_ms =
                    Some(clamp_position_ms(draft_ms.unwrap_or(self.position_ms), self.duration_ms));
                self.controls_visible = true;
            }
            RossiVideoEvent::UpdateScrubDraft {
                fraction,
                position_ms,
            } => {
                let raw = if let Some(pos) = position_ms {
                    pos
                } else {
                    let frac = fraction.unwrap_or(0.0).clamp(0.0, 1.0);
                    (frac * self.duration_ms as f64).round() as u64
                };
                self.scrubbing = true;
                self.scrub_draft_ms = Some(clamp_position_ms(raw, self.duration_ms));
            }
            RossiVideoEvent::CommitScrub => {
                if !self.scrubbing && self.scrub_draft_ms.is_none() {
                    return Vec::new();
                }
                let target = clamp_position_ms(
                    self.scrub_draft_ms.unwrap_or(self.position_ms),
                    self.duration_ms,
                );
                self.scrubbing = false;
                self.scrub_draft_ms = None;
                self.position_ms = target;
                if self.duration_ms > 0 {
                    effects.push(VideoEffect::Seek {
                        position_ms: target,
                    });
                }
            }
            RossiVideoEvent::CancelScrub => {
                self.scrubbing = false;
                self.scrub_draft_ms = None;
            }
            RossiVideoEvent::SingleTap => {
                if self.pinned || self.scrubbing {
                    mutated = false;
                } else {
                    self.controls_visible = !self.controls_visible;
                }
            }
            RossiVideoEvent::DoubleTap { zone } => {
                if self.active_video_page_index.is_none() {
                    return Vec::new();
                }
                match zone {
                    TapZone::Left => {
                        let next = (self.position_ms as i128 - DEFAULT_SEEK_STEP_MS as i128)
                            .clamp(0, self.duration_ms as i128) as u64;
                        self.position_ms = next;
                        effects.push(VideoEffect::SeekRelative {
                            delta_ms: -DEFAULT_SEEK_STEP_MS,
                        });
                    }
                    TapZone::Center => {
                        self.playing = !self.playing;
                        effects.push(if self.playing {
                            VideoEffect::Play
                        } else {
                            VideoEffect::Pause
                        });
                    }
                    TapZone::Right => {
                        let next = (self.position_ms as i128 + DEFAULT_SEEK_STEP_MS as i128)
                            .clamp(0, self.duration_ms as i128) as u64;
                        self.position_ms = next;
                        effects.push(VideoEffect::SeekRelative {
                            delta_ms: DEFAULT_SEEK_STEP_MS,
                        });
                    }
                }
            }
            RossiVideoEvent::LongPressStart => {
                if self.active_video_page_index.is_none() || self.pre_boost_rate.is_some() {
                    return Vec::new();
                }
                self.pre_boost_rate = Some(self.playback_rate);
                self.playback_rate = PLAYBACK_RATE_BOOST;
                effects.push(VideoEffect::SetRate {
                    rate: PLAYBACK_RATE_BOOST,
                });
            }
            RossiVideoEvent::LongPressEnd => {
                let Some(saved) = self.pre_boost_rate.take() else {
                    return Vec::new();
                };
                self.playback_rate = saved;
                effects.push(VideoEffect::SetRate { rate: saved });
            }
            RossiVideoEvent::HorizontalDrag { delta_ms } => {
                if self.active_video_page_index.is_none() {
                    return Vec::new();
                }
                let base = self.scrub_draft_ms.unwrap_or(self.position_ms) as i128;
                let next = (base + delta_ms as i128).clamp(0, self.duration_ms as i128) as u64;
                self.scrubbing = true;
                self.scrub_draft_ms = Some(next);
            }
            RossiVideoEvent::VerticalDrag {
                zone,
                delta_percent,
            } => match zone {
                VerticalDragZone::LeftBrightness => {
                    let next = (self.brightness_percent as i16 + delta_percent).clamp(0, 100) as u8;
                    self.brightness_percent = next;
                }
                VerticalDragZone::RightVolume => {
                    let next = (self.volume_percent as i16 + delta_percent)
                        .clamp(VOLUME_MIN_PERCENT as i16, VOLUME_MAX_PERCENT as i16)
                        as u8;
                    self.volume_percent = next;
                    self.muted = next == 0;
                    effects.push(VideoEffect::SetVolume { percent: next });
                    effects.push(VideoEffect::SetMuted { muted: self.muted });
                }
            },
        }

        if mutated {
            self.revision = self.revision.saturating_add(1);
        }
        effects
    }

    pub fn view(&self) -> RossiVideoPageView {
        let display_position_ms = if self.scrubbing {
            self.scrub_draft_ms.unwrap_or(self.position_ms)
        } else {
            self.position_ms
        };
        let scrub_fraction = if self.duration_ms == 0 {
            0.0
        } else {
            (display_position_ms as f64 / self.duration_ms as f64).clamp(0.0, 1.0)
        };
        let is_fallback = self
            .route
            .is_some_and(|r| r.reason == MediaRouteReason::LibmpvUnavailableFallback);
        RossiVideoPageView {
            revision: self.revision,
            current_page_index: self.current_page_index,
            total_pages: self.total_pages,
            active_video_page_index: self.active_video_page_index,
            can_prev: self.current_page_index > 0,
            can_next: self.total_pages > 0 && self.current_page_index + 1 < self.total_pages,
            handle_released: self.handle_released,
            session_closed: self.session_closed,
            is_fallback,
            route: self.route,
            playing: self.playing,
            phase: self.phase,
            position_ms: self.position_ms,
            display_position_ms,
            duration_ms: self.duration_ms,
            scrub_fraction,
            playback_rate: self.playback_rate,
            is_speed_boosted: self.pre_boost_rate.is_some(),
            volume_percent: self.volume_percent,
            brightness_percent: self.brightness_percent,
            muted: self.muted,
            loop_mode: self.loop_mode,
            ab_loop: self.ab_loop,
            controls_visible: self.controls_visible,
            pinned: self.pinned,
            scrubbing: self.scrubbing,
            last_restore_position_ms: self.last_restore_position_ms,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sample_pages() -> Vec<VideoPageDescriptor> {
        vec![
            VideoPageDescriptor {
                index: 0,
                kind: PageKind::Image,
                uri: "page://0.png".into(),
                title: Some("Cover".into()),
                mime_type: Some("image/png".into()),
                duration_ms: None,
                has_http_headers: false,
                has_external_subtitles: false,
                requires_advanced_controls: false,
                requires_webview_drm: false,
                l1_failed: false,
            },
            VideoPageDescriptor {
                index: 1,
                kind: PageKind::Video,
                uri: "file:///chapter/01.mkv".into(),
                title: Some("Clip 1".into()),
                mime_type: Some("video/x-matroska".into()),
                duration_ms: Some(120_000),
                has_http_headers: false,
                has_external_subtitles: false,
                requires_advanced_controls: true,
                requires_webview_drm: false,
                l1_failed: false,
            },
            VideoPageDescriptor {
                index: 2,
                kind: PageKind::Image,
                uri: "page://2.png".into(),
                title: Some("Page 2".into()),
                mime_type: Some("image/png".into()),
                duration_ms: None,
                has_http_headers: false,
                has_external_subtitles: false,
                requires_advanced_controls: false,
                requires_webview_drm: false,
                l1_failed: false,
            },
        ]
    }

    #[test]
    fn leave_pauses_releases_and_return_restores_progress() {
        let pages = sample_pages();
        let mut model = RossiVideoPageModel::new(&pages, 1, true, BTreeMap::new());
        assert_eq!(model.route.unwrap().tier, MediaRouteTier::L2LibmpvNshm);
        let rev0 = model.revision;

        // Start playback and sync progress past throttle window.
        let fx = model.update(RossiVideoEvent::TogglePlayPause, &pages);
        assert_eq!(fx, vec![VideoEffect::Play]);
        assert!(model.revision > rev0);

        model.update(
            RossiVideoEvent::SyncProgress {
                position_ms: 42_500,
                duration_ms: Some(120_000),
                buffered_position_ms: Some(60_000),
                now_ms: 500,
                force: false,
            },
            &pages,
        );
        // Throttled update within 100ms is ignored.
        let rev_before_throttle = model.revision;
        model.update(
            RossiVideoEvent::SyncProgress {
                position_ms: 43_000,
                duration_ms: None,
                buffered_position_ms: None,
                now_ms: 550,
                force: false,
            },
            &pages,
        );
        assert_eq!(model.revision, rev_before_throttle);
        assert_eq!(model.position_ms, 42_500);

        // Navigate away to image page -> pauses & releases handle.
        let leave_fx = model.update(
            RossiVideoEvent::Navigate {
                target_page_index: 2,
                now_ms: 1_000,
            },
            &pages,
        );
        assert_eq!(
            leave_fx,
            vec![VideoEffect::Pause, VideoEffect::ReleaseHandle { page_index: 1 }]
        );
        assert!(model.handle_released);
        assert!(!model.playing);
        assert_eq!(model.released_page_indices, vec![1]);

        // Return to video page -> restores synced position cleanly.
        let back_fx = model.update(
            RossiVideoEvent::Navigate {
                target_page_index: 1,
                now_ms: 2_000,
            },
            &pages,
        );
        assert_eq!(
            back_fx,
            vec![VideoEffect::Seek {
                position_ms: 42_500
            }]
        );
        assert_eq!(model.last_restore_position_ms, 42_500);
        assert!(!model.handle_released);

        // Close session -> releases handle and blocks further mutations.
        let close_fx = model.update(RossiVideoEvent::CloseSession { now_ms: 3_000 }, &pages);
        assert_eq!(close_fx, vec![VideoEffect::ReleaseHandle { page_index: 1 }]);
        assert!(model.session_closed);
        assert!(model.handle_released);
    }

    #[test]
    fn gestures_and_scrub_isolation_work_deterministically() {
        let pages = sample_pages();
        let mut model = RossiVideoPageModel::new(&pages, 1, true, BTreeMap::new());

        // Single tap toggles controls visibility unless pinned.
        model.update(RossiVideoEvent::SingleTap, &pages);
        assert!(!model.controls_visible);
        model.update(RossiVideoEvent::TogglePinned, &pages);
        assert!(model.controls_visible);
        let rev_pinned = model.revision;
        model.update(RossiVideoEvent::SingleTap, &pages);
        assert_eq!(model.revision, rev_pinned);

        // Double tap right seeks +10s, center toggles play.
        let fx_r = model.update(
            RossiVideoEvent::DoubleTap {
                zone: TapZone::Right,
            },
            &pages,
        );
        assert_eq!(
            fx_r,
            vec![VideoEffect::SeekRelative {
                delta_ms: DEFAULT_SEEK_STEP_MS
            }]
        );
        assert_eq!(model.position_ms, 10_000);

        let fx_c = model.update(
            RossiVideoEvent::DoubleTap {
                zone: TapZone::Center,
            },
            &pages,
        );
        assert_eq!(fx_c, vec![VideoEffect::Play]);

        // Long press boosts rate to 2.0x and restores on release.
        let fx_lp_start = model.update(RossiVideoEvent::LongPressStart, &pages);
        assert_eq!(fx_lp_start, vec![VideoEffect::SetRate { rate: 2.0 }]);
        assert!(model.view().is_speed_boosted);
        let fx_lp_end = model.update(RossiVideoEvent::LongPressEnd, &pages);
        assert_eq!(fx_lp_end, vec![VideoEffect::SetRate { rate: 1.0 }]);
        assert!(!model.view().is_speed_boosted);

        // Scrubbing emits zero effects until commit.
        assert!(model
            .update(RossiVideoEvent::BeginScrub { draft_ms: Some(10_000) }, &pages)
            .is_empty());
        assert!(model
            .update(
                RossiVideoEvent::UpdateScrubDraft {
                    fraction: Some(0.5),
                    position_ms: None
                },
                &pages
            )
            .is_empty());
        assert_eq!(model.position_ms, 10_000);
        assert_eq!(model.view().display_position_ms, 60_000);
        let commit_fx = model.update(RossiVideoEvent::CommitScrub, &pages);
        assert_eq!(commit_fx, vec![VideoEffect::Seek { position_ms: 60_000 }]);
        assert_eq!(model.position_ms, 60_000);

        // Vertical drag adjusts brightness (left) and volume (right).
        model.update(
            RossiVideoEvent::VerticalDrag {
                zone: VerticalDragZone::LeftBrightness,
                delta_percent: -25,
            },
            &pages,
        );
        assert_eq!(model.brightness_percent, 75);
        let vol_fx = model.update(
            RossiVideoEvent::VerticalDrag {
                zone: VerticalDragZone::RightVolume,
                delta_percent: -30,
            },
            &pages,
        );
        assert_eq!(model.volume_percent, 70);
        assert_eq!(
            vol_fx,
            vec![
                VideoEffect::SetVolume { percent: 70 },
                VideoEffect::SetMuted { muted: false }
            ]
        );
    }

    #[test]
    fn libmpv_unavailable_falls_back_while_keeping_navigation() {
        let pages = sample_pages();
        let mut model = RossiVideoPageModel::new(&pages, 1, false, BTreeMap::new());
        let view = model.view();
        assert!(view.is_fallback);
        assert_eq!(view.route.unwrap().tier, MediaRouteTier::L3WebviewFallback);
        assert!(view.can_prev);
        assert!(view.can_next);

        model.update(
            RossiVideoEvent::Navigate {
                target_page_index: 0,
                now_ms: 100,
            },
            &pages,
        );
        assert_eq!(model.current_page_index, 0);
        assert!(model.handle_released);
    }
}
