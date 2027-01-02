//! Stateful `MediaPlayerSession` with 100ms position coalescing throttle and
//! deterministic `MediaTransportCommand` execution over any `MpvDriver`.

use crate::contracts::{
    MediaLoopMode, MediaOpenOptions, MediaTransportCommand, PROGRESS_THROTTLE_MS, PlaybackSnapshot,
    VOLUME_BOOST_MAX_PERCENT, VOLUME_MIN_PERCENT, VideoEnginePhase,
};
use crate::mpv_commands::{
    MpvOp, build_open_ops, clamp_playback_rate, translate_transport_command,
};
use crate::mpv_ffi::MpvDriver;

pub struct MediaPlayerSession<D: MpvDriver> {
    driver: D,
    snapshot: PlaybackSnapshot,
    last_emitted_tick_ms: Option<u64>,
}

impl<D: MpvDriver> MediaPlayerSession<D> {
    pub fn new(driver: D) -> Self {
        let mut snapshot = PlaybackSnapshot::default();
        snapshot.backend_id = driver.backend_id().to_string();
        Self {
            driver,
            snapshot,
            last_emitted_tick_ms: None,
        }
    }

    pub fn driver(&self) -> &D {
        &self.driver
    }

    pub fn driver_mut(&mut self) -> &mut D {
        &mut self.driver
    }

    pub fn snapshot(&self) -> &PlaybackSnapshot {
        &self.snapshot
    }

    pub fn bind_wid(&mut self, wid: i64) -> Result<(), String> {
        self.driver.bind_wid(wid)
    }

    pub fn open(&mut self, options: &MediaOpenOptions) -> Result<Vec<MpvOp>, String> {
        if options.uri.trim().is_empty() {
            return Err("media uri must not be empty".to_string());
        }
        self.snapshot.uri = Some(options.uri.clone());
        self.snapshot.phase = VideoEnginePhase::Opening;
        self.snapshot.failure_reason = None;
        self.snapshot.position_ms = options.start_position_ms.unwrap_or(0);
        self.last_emitted_tick_ms = None;

        let ops = build_open_ops(options);
        for op in &ops {
            if let Err(err) = self.driver.apply_op(op) {
                self.snapshot.phase = VideoEnginePhase::Failed;
                self.snapshot.failure_reason = Some(err.clone());
                return Err(err);
            }
        }
        self.snapshot.phase = VideoEnginePhase::Ready;
        self.snapshot.playing = true;
        Ok(ops)
    }

    pub fn close(&mut self) -> Result<(), String> {
        self.driver.close_media()?;
        self.snapshot.playing = false;
        self.snapshot.phase = VideoEnginePhase::Idle;
        self.snapshot.position_ms = 0;
        self.snapshot.ab_loop = None;
        self.last_emitted_tick_ms = None;
        Ok(())
    }

    /// Executes a `MediaTransportCommand` on the underlying `MpvDriver` and updates `PlaybackSnapshot`.
    pub fn dispatch(&mut self, cmd: &MediaTransportCommand) -> Result<Vec<MpvOp>, String> {
        let ops = translate_transport_command(cmd);
        for op in &ops {
            if let Err(err) = self.driver.apply_op(op) {
                self.snapshot.failure_reason = Some(err.clone());
                return Err(err);
            }
        }
        self.apply_snapshot_update(cmd);
        Ok(ops)
    }

    /// Applies a `time-pos` update with `PROGRESS_THROTTLE_MS` (100ms) coalescing
    /// so high-frequency MPV events never flood the JS/NSH bridge.
    pub fn apply_position_tick(
        &mut self,
        position_ms: u64,
        now_monotonic_ms: u64,
    ) -> Option<PlaybackSnapshot> {
        let clamped = if self.snapshot.duration_ms > 0 {
            position_ms.min(self.snapshot.duration_ms)
        } else {
            position_ms
        };
        self.snapshot.position_ms = clamped;

        let should_emit = match self.last_emitted_tick_ms {
            None => true,
            Some(prev) => now_monotonic_ms.saturating_sub(prev) >= PROGRESS_THROTTLE_MS,
        };
        if should_emit {
            self.last_emitted_tick_ms = Some(now_monotonic_ms);
            Some(self.snapshot.clone())
        } else {
            None
        }
    }

    pub fn set_duration_ms(&mut self, duration_ms: u64) {
        self.snapshot.duration_ms = duration_ms;
    }

    fn apply_snapshot_update(&mut self, cmd: &MediaTransportCommand) {
        match cmd {
            MediaTransportCommand::Play => self.snapshot.playing = true,
            MediaTransportCommand::Pause => self.snapshot.playing = false,
            MediaTransportCommand::Seek { position_ms } => {
                self.snapshot.position_ms = if self.snapshot.duration_ms > 0 {
                    (*position_ms).min(self.snapshot.duration_ms)
                } else {
                    *position_ms
                };
                // Force next tick to emit immediately after explicit seek.
                self.last_emitted_tick_ms = None;
            }
            MediaTransportCommand::SeekRelative { delta_ms } => {
                let next = (self.snapshot.position_ms as i128) + (*delta_ms as i128);
                let clamped = next.max(0) as u64;
                self.snapshot.position_ms = if self.snapshot.duration_ms > 0 {
                    clamped.min(self.snapshot.duration_ms)
                } else {
                    clamped
                };
                self.last_emitted_tick_ms = None;
            }
            MediaTransportCommand::SetRate { rate } => {
                self.snapshot.playback_rate = clamp_playback_rate(*rate);
            }
            MediaTransportCommand::SetVolume { percent } => {
                let clamped = (*percent).clamp(VOLUME_MIN_PERCENT, VOLUME_BOOST_MAX_PERCENT);
                self.snapshot.volume_percent = clamped;
                if clamped == 0 {
                    self.snapshot.muted = true;
                }
            }
            MediaTransportCommand::SetMuted { muted } => {
                self.snapshot.muted = *muted;
            }
            MediaTransportCommand::SetLoopFile { enabled } => {
                self.snapshot.loop_mode = if *enabled {
                    MediaLoopMode::Single
                } else {
                    MediaLoopMode::List
                };
            }
            MediaTransportCommand::SetAbLoop { range } => {
                self.snapshot.ab_loop = range.filter(|ab| ab.b_ms > ab.a_ms);
            }
            MediaTransportCommand::SetFilter { filter } => {
                self.snapshot.filter = *filter;
            }
            MediaTransportCommand::SetSubtitleStyle { style } => {
                self.snapshot.subtitle_style = style.clone();
            }
            MediaTransportCommand::SetSubtitleDelay { delay_ms } => {
                self.snapshot.subtitle_delay_ms = *delay_ms;
            }
            MediaTransportCommand::SelectSubtitleTrack { track_id } => {
                self.snapshot.selected_subtitle_track_id = track_id.clone();
            }
            MediaTransportCommand::SelectAudioTrack { track_id } => {
                self.snapshot.selected_audio_track_id = track_id.clone();
            }
            MediaTransportCommand::SetVideoEnabled { enabled } => {
                self.snapshot.audio_only = !*enabled;
            }
            MediaTransportCommand::SetGlslShaders { paths } => {
                self.snapshot.active_glsl_shaders = paths.clone();
            }
            MediaTransportCommand::ClearGlslShaders => {
                self.snapshot.active_glsl_shaders.clear();
            }
            MediaTransportCommand::StepFrame { .. }
            | MediaTransportCommand::JumpChapter { .. }
            | MediaTransportCommand::AddSubtitleFile { .. }
            | MediaTransportCommand::Screenshot => {}
        }
    }
}
