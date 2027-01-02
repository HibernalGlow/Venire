//! Pure Rust Crux domain slice for Ptilo Ugoira Player (`NSH-73`).
//!
//! Owns frame timetable normalization, playback state machine, speed cycling,
//! visibility-gated tick scheduling, retry reset, and monotonic `revision` snapshots.
//! The UI shell (NSH TSX / Flutter) only renders the `UgoiraPlayerViewModel` and
//! executes emitted `UgoiraPlayerEffect`s (timer scheduling, GIF resolution, disposal).

use crate::revision::Revisioned;
use serde::{Deserialize, Serialize};

pub const UGOIRA_SPEED_OPTIONS: [f64; 4] = [0.5, 1.0, 1.5, 2.0];
pub const UGOIRA_DEFAULT_FRAME_DELAY_MS: u32 = 100;
pub const UGOIRA_TIMETABLE_FALLBACK_DELAY_MS: u32 = 60;
pub const UGOIRA_MIN_DELAY_MS: u32 = 10;
pub const UGOIRA_MAX_DELAY_MS: u32 = 5000;

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UgoiraFrameMeta {
    #[serde(default)]
    pub file: Option<String>,
    #[serde(default)]
    pub delay_ms: Option<u32>,
    #[serde(default)]
    pub delay: Option<u32>,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UgoiraTimetableEntry {
    pub index: usize,
    pub file: String,
    pub delay_ms: u32,
    pub start_ms: u64,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UgoiraTimetable {
    pub frame_count: usize,
    pub total_duration_ms: u64,
    pub frames: Vec<UgoiraTimetableEntry>,
}

#[derive(Debug, Clone, PartialEq)]
pub enum UgoiraPlayerEvent {
    LoadTimetable {
        illust_id: u64,
        frames: Vec<UgoiraFrameMeta>,
    },
    SetFrameCount(usize),
    SetLoading(bool),
    SetFailed(bool),
    SetVisible(bool),
    TogglePlay,
    SetPlaying(bool),
    StepFrame(i32),
    SeekFrame(usize),
    Tick,
    CycleSpeed,
    SetSpeed(f64),
    SetOverlay(bool),
    Retry,
    Dispose,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum UgoiraPlayerEffect {
    None,
    ResolveGif { illust_id: u64 },
    InvalidateGif { illust_id: u64 },
    ScheduleTick { delay_ms: u32 },
    CancelTick,
    DisposeResources,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UgoiraPlayerViewModel {
    pub illust_id: u64,
    pub current_frame: usize,
    pub frame_count: usize,
    pub total_duration_ms: u64,
    pub current_frame_delay_ms: u32,
    pub playing: bool,
    pub visible: bool,
    pub loading: bool,
    pub failed: bool,
    pub speed: f64,
    pub overlay: bool,
    pub can_step_prev: bool,
    pub can_step_next: bool,
    pub should_tick: bool,
}

#[derive(Debug, Clone, PartialEq)]
pub struct UgoiraPlayerModel {
    revision: u64,
    pub illust_id: u64,
    pub timetable: UgoiraTimetable,
    fallback_frame_count: usize,
    pub current_frame: usize,
    pub playing: bool,
    pub visible: bool,
    pub loading: bool,
    pub failed: bool,
    pub speed: f64,
    pub overlay: bool,
}

impl Default for UgoiraPlayerModel {
    fn default() -> Self {
        Self {
            revision: 0,
            illust_id: 0,
            timetable: UgoiraTimetable::default(),
            fallback_frame_count: 1,
            current_frame: 0,
            playing: true,
            visible: true,
            loading: false,
            failed: false,
            speed: 1.0,
            overlay: false,
        }
    }
}

impl UgoiraPlayerModel {
    pub fn new(
        illust_id: u64,
        frames: Vec<UgoiraFrameMeta>,
        initial_playing: bool,
        initial_frame: usize,
        initial_speed: f64,
    ) -> Self {
        let timetable = build_timetable(&frames);
        let frame_count = timetable.frame_count.max(1);
        Self {
            revision: 0,
            illust_id,
            timetable,
            fallback_frame_count: frame_count,
            current_frame: clamp_frame(initial_frame, frame_count),
            playing: initial_playing,
            visible: true,
            loading: false,
            failed: false,
            speed: sanitize_speed(initial_speed),
            overlay: false,
        }
    }

    pub fn revision(&self) -> u64 {
        self.revision
    }

    pub fn frame_count(&self) -> usize {
        if self.timetable.frame_count > 0 {
            self.timetable.frame_count
        } else {
            self.fallback_frame_count.max(1)
        }
    }

    fn current_raw_delay_ms(&self) -> u32 {
        let idx = clamp_frame(self.current_frame, self.frame_count());
        self.timetable
            .frames
            .get(idx)
            .map(|f| f.delay_ms)
            .unwrap_or(UGOIRA_DEFAULT_FRAME_DELAY_MS)
    }

    pub fn current_effective_delay_ms(&self) -> u32 {
        compute_frame_delay_ms(self.current_raw_delay_ms(), self.speed)
    }

    pub fn can_tick(&self) -> bool {
        should_tick(
            self.visible,
            self.playing,
            self.frame_count(),
            self.failed,
            self.loading,
        )
    }

    pub fn update(&mut self, event: UgoiraPlayerEvent) -> UgoiraPlayerEffect {
        let mut changed = false;
        let effect = match event {
            UgoiraPlayerEvent::LoadTimetable { illust_id, frames } => {
                let next_timetable = build_timetable(&frames);
                let next_count = next_timetable.frame_count.max(1);
                let next_frame = clamp_frame(self.current_frame, next_count);
                if self.illust_id != illust_id
                    || self.timetable != next_timetable
                    || self.current_frame != next_frame
                {
                    self.illust_id = illust_id;
                    self.timetable = next_timetable;
                    self.fallback_frame_count = next_count;
                    self.current_frame = next_frame;
                    changed = true;
                }
                if self.can_tick() {
                    UgoiraPlayerEffect::ScheduleTick {
                        delay_ms: self.current_effective_delay_ms(),
                    }
                } else {
                    UgoiraPlayerEffect::CancelTick
                }
            }
            UgoiraPlayerEvent::SetFrameCount(count) => {
                let safe = count.max(1);
                if self.fallback_frame_count != safe {
                    self.fallback_frame_count = safe;
                    self.current_frame = clamp_frame(self.current_frame, self.frame_count());
                    changed = true;
                }
                if self.can_tick() {
                    UgoiraPlayerEffect::ScheduleTick {
                        delay_ms: self.current_effective_delay_ms(),
                    }
                } else {
                    UgoiraPlayerEffect::CancelTick
                }
            }
            UgoiraPlayerEvent::SetLoading(loading) => {
                if self.loading != loading {
                    self.loading = loading;
                    changed = true;
                }
                if self.can_tick() {
                    UgoiraPlayerEffect::ScheduleTick {
                        delay_ms: self.current_effective_delay_ms(),
                    }
                } else {
                    UgoiraPlayerEffect::CancelTick
                }
            }
            UgoiraPlayerEvent::SetFailed(failed) => {
                if self.failed != failed {
                    self.failed = failed;
                    changed = true;
                }
                if failed {
                    UgoiraPlayerEffect::InvalidateGif {
                        illust_id: self.illust_id,
                    }
                } else if self.can_tick() {
                    UgoiraPlayerEffect::ScheduleTick {
                        delay_ms: self.current_effective_delay_ms(),
                    }
                } else {
                    UgoiraPlayerEffect::CancelTick
                }
            }
            UgoiraPlayerEvent::SetVisible(visible) => {
                if self.visible != visible {
                    self.visible = visible;
                    changed = true;
                }
                if self.can_tick() {
                    UgoiraPlayerEffect::ScheduleTick {
                        delay_ms: self.current_effective_delay_ms(),
                    }
                } else {
                    UgoiraPlayerEffect::CancelTick
                }
            }
            UgoiraPlayerEvent::TogglePlay => {
                self.playing = !self.playing;
                changed = true;
                if self.can_tick() {
                    UgoiraPlayerEffect::ScheduleTick {
                        delay_ms: self.current_effective_delay_ms(),
                    }
                } else {
                    UgoiraPlayerEffect::CancelTick
                }
            }
            UgoiraPlayerEvent::SetPlaying(playing) => {
                if self.playing != playing {
                    self.playing = playing;
                    changed = true;
                }
                if self.can_tick() {
                    UgoiraPlayerEffect::ScheduleTick {
                        delay_ms: self.current_effective_delay_ms(),
                    }
                } else {
                    UgoiraPlayerEffect::CancelTick
                }
            }
            UgoiraPlayerEvent::StepFrame(delta) => {
                let next_frame = step_frame(self.current_frame, delta, self.frame_count());
                if self.playing || self.current_frame != next_frame {
                    self.playing = false;
                    self.current_frame = next_frame;
                    changed = true;
                }
                UgoiraPlayerEffect::CancelTick
            }
            UgoiraPlayerEvent::SeekFrame(target) => {
                let next_frame = clamp_frame(target, self.frame_count());
                if self.playing || self.current_frame != next_frame {
                    self.playing = false;
                    self.current_frame = next_frame;
                    changed = true;
                }
                UgoiraPlayerEffect::CancelTick
            }
            UgoiraPlayerEvent::Tick => {
                if !self.can_tick() {
                    return UgoiraPlayerEffect::CancelTick;
                }
                let next_frame = next_loop_frame(self.current_frame, self.frame_count());
                if next_frame != self.current_frame {
                    self.current_frame = next_frame;
                    changed = true;
                }
                UgoiraPlayerEffect::ScheduleTick {
                    delay_ms: self.current_effective_delay_ms(),
                }
            }
            UgoiraPlayerEvent::CycleSpeed => {
                let next_speed = cycle_speed(self.speed);
                if (self.speed - next_speed).abs() > f64::EPSILON {
                    self.speed = next_speed;
                    changed = true;
                }
                if self.can_tick() {
                    UgoiraPlayerEffect::ScheduleTick {
                        delay_ms: self.current_effective_delay_ms(),
                    }
                } else {
                    UgoiraPlayerEffect::CancelTick
                }
            }
            UgoiraPlayerEvent::SetSpeed(speed) => {
                let next_speed = sanitize_speed(speed);
                if (self.speed - next_speed).abs() > f64::EPSILON {
                    self.speed = next_speed;
                    changed = true;
                }
                if self.can_tick() {
                    UgoiraPlayerEffect::ScheduleTick {
                        delay_ms: self.current_effective_delay_ms(),
                    }
                } else {
                    UgoiraPlayerEffect::CancelTick
                }
            }
            UgoiraPlayerEvent::SetOverlay(overlay) => {
                if self.overlay != overlay {
                    self.overlay = overlay;
                    changed = true;
                }
                UgoiraPlayerEffect::None
            }
            UgoiraPlayerEvent::Retry => {
                self.failed = false;
                self.loading = true;
                self.playing = true;
                self.speed = 1.0;
                self.current_frame = 0;
                changed = true;
                UgoiraPlayerEffect::ResolveGif {
                    illust_id: self.illust_id,
                }
            }
            UgoiraPlayerEvent::Dispose => {
                if self.playing {
                    self.playing = false;
                    changed = true;
                }
                UgoiraPlayerEffect::DisposeResources
            }
        };

        if changed {
            self.revision = self.revision.saturating_add(1);
        }
        effect
    }

    pub fn view_model(&self) -> Revisioned<UgoiraPlayerViewModel> {
        let count = self.frame_count();
        let current = clamp_frame(self.current_frame, count);
        Revisioned::new(
            self.revision,
            UgoiraPlayerViewModel {
                illust_id: self.illust_id,
                current_frame: current,
                frame_count: count,
                total_duration_ms: self.timetable.total_duration_ms,
                current_frame_delay_ms: self.current_effective_delay_ms(),
                playing: self.playing,
                visible: self.visible,
                loading: self.loading,
                failed: self.failed,
                speed: self.speed,
                overlay: self.overlay,
                can_step_prev: current > 0,
                can_step_next: current + 1 < count,
                should_tick: self.can_tick(),
            },
        )
    }
}

pub fn sanitize_speed(speed: f64) -> f64 {
    if speed.is_finite() && speed > 0.0 {
        speed
    } else {
        1.0
    }
}

pub fn clamp_frame(index: usize, frame_count: usize) -> usize {
    if frame_count == 0 {
        0
    } else {
        index.min(frame_count - 1)
    }
}

pub fn step_frame(current_frame: usize, delta: i32, frame_count: usize) -> usize {
    if frame_count == 0 {
        return 0;
    }
    let max_idx = (frame_count - 1) as i64;
    let current = clamp_frame(current_frame, frame_count) as i64;
    (current + delta as i64).clamp(0, max_idx) as usize
}

pub fn next_loop_frame(current_frame: usize, frame_count: usize) -> usize {
    if frame_count == 0 {
        0
    } else {
        (clamp_frame(current_frame, frame_count) + 1) % frame_count
    }
}

pub fn compute_frame_delay_ms(raw_delay_ms: u32, speed: f64) -> u32 {
    let base_ms = if raw_delay_ms > 0 {
        raw_delay_ms as f64
    } else {
        UGOIRA_DEFAULT_FRAME_DELAY_MS as f64
    };
    let safe_speed = sanitize_speed(speed);
    ((base_ms / safe_speed).round() as i64).max(1) as u32
}

pub fn cycle_speed(current_speed: f64) -> f64 {
    if !current_speed.is_finite() {
        return UGOIRA_SPEED_OPTIONS[1];
    }
    if let Some(pos) = UGOIRA_SPEED_OPTIONS
        .iter()
        .position(|opt| (opt - current_speed).abs() < 0.05)
    {
        return UGOIRA_SPEED_OPTIONS[(pos + 1) % UGOIRA_SPEED_OPTIONS.len()];
    }
    if current_speed >= UGOIRA_SPEED_OPTIONS[UGOIRA_SPEED_OPTIONS.len() - 1] {
        return UGOIRA_SPEED_OPTIONS[0];
    }
    UGOIRA_SPEED_OPTIONS
        .iter()
        .copied()
        .find(|opt| *opt > current_speed)
        .unwrap_or(UGOIRA_SPEED_OPTIONS[0])
}

pub fn build_timetable(frames: &[UgoiraFrameMeta]) -> UgoiraTimetable {
    if frames.is_empty() {
        return UgoiraTimetable::default();
    }
    let mut cursor_ms: u64 = 0;
    let mut entries = Vec::with_capacity(frames.len());
    for (index, item) in frames.iter().enumerate() {
        let raw_delay = item
            .delay
            .or(item.delay_ms)
            .unwrap_or(UGOIRA_TIMETABLE_FALLBACK_DELAY_MS);
        let delay_ms = raw_delay.clamp(UGOIRA_MIN_DELAY_MS, UGOIRA_MAX_DELAY_MS);
        entries.push(UgoiraTimetableEntry {
            index,
            file: item
                .file
                .clone()
                .unwrap_or_else(|| format!("frame_{index}")),
            delay_ms,
            start_ms: cursor_ms,
        });
        cursor_ms = cursor_ms.saturating_add(delay_ms as u64);
    }
    UgoiraTimetable {
        frame_count: entries.len(),
        total_duration_ms: cursor_ms,
        frames: entries,
    }
}

pub fn should_tick(
    visible: bool,
    playing: bool,
    frame_count: usize,
    failed: bool,
    loading: bool,
) -> bool {
    visible && playing && !failed && !loading && frame_count > 0
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sample_frames() -> Vec<UgoiraFrameMeta> {
        vec![
            UgoiraFrameMeta {
                file: Some("000000.jpg".into()),
                delay: Some(80),
                delay_ms: None,
            },
            UgoiraFrameMeta {
                file: Some("000001.jpg".into()),
                delay: None,
                delay_ms: Some(120),
            },
            UgoiraFrameMeta {
                file: Some("000002.jpg".into()),
                delay: Some(4),
                delay_ms: None,
            },
        ]
    }

    #[test]
    fn timetable_normalizes_delays_and_offsets() {
        let tt = build_timetable(&sample_frames());
        assert_eq!(tt.frame_count, 3);
        assert_eq!(tt.frames[0].delay_ms, 80);
        assert_eq!(tt.frames[0].start_ms, 0);
        assert_eq!(tt.frames[1].delay_ms, 120);
        assert_eq!(tt.frames[1].start_ms, 80);
        assert_eq!(tt.frames[2].delay_ms, UGOIRA_MIN_DELAY_MS);
        assert_eq!(tt.total_duration_ms, 210);
    }

    #[test]
    fn playback_lifecycle_ticks_steps_and_pauses_when_hidden() {
        let mut model = UgoiraPlayerModel::new(42, sample_frames(), true, 0, 1.0);
        assert_eq!(model.revision(), 0);
        assert!(model.can_tick());

        let eff = model.update(UgoiraPlayerEvent::Tick);
        assert_eq!(model.current_frame, 1);
        assert_eq!(model.revision(), 1);
        assert_eq!(eff, UgoiraPlayerEffect::ScheduleTick { delay_ms: 120 });

        let eff = model.update(UgoiraPlayerEvent::SetVisible(false));
        assert_eq!(eff, UgoiraPlayerEffect::CancelTick);
        assert!(!model.can_tick());

        let rev_before = model.revision();
        assert_eq!(
            model.update(UgoiraPlayerEvent::Tick),
            UgoiraPlayerEffect::CancelTick
        );
        assert_eq!(model.revision(), rev_before);

        model.update(UgoiraPlayerEvent::SetVisible(true));
        model.update(UgoiraPlayerEvent::StepFrame(1));
        assert!(!model.playing);
        assert_eq!(model.current_frame, 2);
    }

    #[test]
    fn speed_cycle_and_delay_calculation() {
        assert_eq!(cycle_speed(0.5), 1.0);
        assert_eq!(cycle_speed(1.0), 1.5);
        assert_eq!(cycle_speed(1.5), 2.0);
        assert_eq!(cycle_speed(2.0), 0.5);
        assert_eq!(compute_frame_delay_ms(100, 2.0), 50);
        assert_eq!(compute_frame_delay_ms(100, 0.5), 200);
        assert_eq!(compute_frame_delay_ms(0, 1.0), UGOIRA_DEFAULT_FRAME_DELAY_MS);
    }

    #[test]
    fn retry_resets_state_and_requests_resolve() {
        let mut model = UgoiraPlayerModel::new(99, sample_frames(), false, 2, 2.0);
        let eff = model.update(UgoiraPlayerEvent::SetFailed(true));
        assert_eq!(eff, UgoiraPlayerEffect::InvalidateGif { illust_id: 99 });
        let retry_eff = model.update(UgoiraPlayerEvent::Retry);
        assert_eq!(retry_eff, UgoiraPlayerEffect::ResolveGif { illust_id: 99 });
        let vm = model.view_model().data;
        assert!(!vm.failed);
        assert!(vm.loading);
        assert!(vm.playing);
        assert_eq!(vm.speed, 1.0);
        assert_eq!(vm.current_frame, 0);
    }
}
