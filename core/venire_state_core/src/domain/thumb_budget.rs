//! Pure framework-agnostic thumbnail scheduling & memory-budget state slice
//! for NSH-69 (modeled on Rosier `thumbcache.rs` + `thumbpool.rs`).
//!
//! Zero UI framework, FFI, GPUI, or `vendor/` dependencies.
//! Follows the Venire Crux `Event -> State -> Effect -> View` contract with
//! monotonic `epoch` guards and bounded 96 MiB / 24 MiB memory budgets.

use serde::{Deserialize, Serialize};

use crate::revision::StateError;

/// Desktop default thumbnail cache memory budget (96 MiB).
pub const DESKTOP_BUDGET_BYTES: u64 = 96 << 20;
/// Low-memory / mobile thumbnail cache memory budget (24 MiB).
pub const LOW_MEMORY_BUDGET_BYTES: u64 = 24 << 20;
/// Desktop default concurrent whole-file read budget (512 MiB).
pub const DESKTOP_READ_BUDGET_BYTES: u64 = 512 << 20;
/// Low-memory concurrent whole-file read budget (128 MiB).
pub const LOW_MEMORY_READ_BUDGET_BYTES: u64 = 128 << 20;
/// Minimum heavy worker count matching Rosier `heavy_workers(light) = light.max(4)`.
pub const MIN_HEAVY_WORKERS: u32 = 4;
/// Worker cap per pool in low-memory mode.
pub const LOW_MEMORY_WORKER_CAP: u32 = 4;
/// File size threshold at or above which even JPEG thumbnails are routed to the heavy pool (8 MiB).
pub const HEAVY_FILE_THRESHOLD_BYTES: u64 = 8 << 20;

/// High-bit flag marking aspect-preserving ("whole") thumbnails.
pub const WHOLE_FLAG: u32 = 1 << 31;

/// Pure scheduling class separating fast disk-hit / JPEG work from heavy decoders.
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum ThumbJobClass {
    #[default]
    Light,
    Heavy,
}

/// Classifies a thumbnail decode request into `Light` or `Heavy` based on file extension and size.
/// Heavy formats (PNG, TIFF, AVIF, JXL, WebP, HEIC/HEIF, GIF, PSD, PDF, CBZ/CBR/CB7/CBT/ZIP/RAR/7z/TAR)
/// and any file at or above `HEAVY_FILE_THRESHOLD_BYTES` route to the heavy worker pool.
pub fn classify_thumb_job(path: &str, byte_size: u64) -> ThumbJobClass {
    if byte_size >= HEAVY_FILE_THRESHOLD_BYTES {
        return ThumbJobClass::Heavy;
    }
    let trimmed = path.trim();
    let Some(ext) = trimmed.rsplit('.').next() else {
        return ThumbJobClass::Light;
    };
    if !trimmed.contains('.') {
        return ThumbJobClass::Light;
    }
    match ext.to_ascii_lowercase().as_str() {
        "png" | "tif" | "tiff" | "avif" | "jxl" | "webp" | "heic" | "heif" | "gif" | "psd"
        | "pdf" | "cbz" | "cbr" | "cb7" | "cbt" | "zip" | "rar" | "7z" | "tar" => {
            ThumbJobClass::Heavy
        }
        _ => ThumbJobClass::Light,
    }
}

/// Counts `(light, heavy)` thumbnail jobs across a batch of `(path, byte_size)` entries.
pub fn summarize_job_classes(entries: &[(&str, u64)]) -> (u32, u32) {
    let mut light = 0u32;
    let mut heavy = 0u32;
    for &(path, byte_size) in entries {
        match classify_thumb_job(path, byte_size) {
            ThumbJobClass::Light => light = light.saturating_add(1),
            ThumbJobClass::Heavy => heavy = heavy.saturating_add(1),
        }
    }
    (light, heavy)
}

/// Scroll direction reported by virtualized `<List>` / grid viewports.
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum ThumbScrollDir {
    #[default]
    Idle,
    Down,
    Up,
}

/// Pure policy descriptor for a single thumbnail viewport frame.
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ThumbViewportPlan {
    pub source_key: String,
    pub side: u32,
    pub first: u32,
    pub last: u32,
    pub total: u32,
    pub cols: u32,
    pub page_rows: u32,
    pub dir: ThumbScrollDir,
    pub epoch: u64,
    pub capacity: u32,
    pub budget_bytes: u64,
    pub read_budget_bytes: u64,
    pub ahead_down: u32,
    pub ahead_up: u32,
    pub light_workers: u32,
    pub heavy_workers: u32,
}

/// Events driving the thumbnail scheduling & memory budget state machine.
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum ThumbBudgetEvent {
    SwitchSource {
        source_key: String,
    },
    SetSide {
        side: u32,
    },
    SetLowMemory {
        low_memory: bool,
    },
    ReportViewport {
        source_key: String,
        side: u32,
        first: u32,
        last: u32,
        total: u32,
        cols: u32,
        page_rows: u32,
        dir: ThumbScrollDir,
    },
    ReportTelemetry {
        epoch: u64,
        cached_entries: u32,
        stale_entries: u32,
        used_bytes: u64,
        light_queued: u32,
        heavy_queued: u32,
        running: u32,
        cancelled_before_io: u64,
        handed_to_heavy: u64,
    },
    RemapDirectory,
    Clear,
}

/// Side-effect intents emitted to the native Rust thumbnail pool / host runner.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum ThumbBudgetEffect {
    ClearCache { epoch: u64 },
    ApplyBudget {
        low_memory: bool,
        budget_bytes: u64,
        read_budget_bytes: u64,
        capacity: u32,
    },
    ScheduleViewport { plan: ThumbViewportPlan },
    RemapCache { epoch: u64 },
}

/// Immutable state owned by the pure Rust Crux core.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ThumbBudgetState {
    pub source_key: Option<String>,
    pub side: u32,
    pub epoch: u64,
    pub low_memory: bool,
    pub light_workers: u32,
    pub heavy_workers: u32,
    pub last_plan: Option<ThumbViewportPlan>,
    pub cached_entries: u32,
    pub stale_entries: u32,
    pub used_bytes: u64,
    pub light_queued: u32,
    pub heavy_queued: u32,
    pub running: u32,
    pub cancelled_before_io: u64,
    pub handed_to_heavy: u64,
    pub last_frame_signature: Option<String>,
}

impl Default for ThumbBudgetState {
    fn default() -> Self {
        Self {
            source_key: None,
            side: 320,
            epoch: 0,
            low_memory: false,
            light_workers: 4,
            heavy_workers: MIN_HEAVY_WORKERS,
            last_plan: None,
            cached_entries: 0,
            stale_entries: 0,
            used_bytes: 0,
            light_queued: 0,
            heavy_queued: 0,
            running: 0,
            cancelled_before_io: 0,
            handed_to_heavy: 0,
            last_frame_signature: None,
        }
    }
}

/// Read-only projection rendered by NSH UI telemetry & viewport hooks.
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ThumbBudgetView {
    pub source_key: Option<String>,
    pub side: u32,
    pub epoch: u64,
    pub low_memory: bool,
    pub budget_bytes: u64,
    pub read_budget_bytes: u64,
    pub capacity: u32,
    pub cached_entries: u32,
    pub stale_entries: u32,
    pub used_bytes: u64,
    pub pressure_bps: u16,
    pub light_workers: u32,
    pub heavy_workers: u32,
    pub light_queued: u32,
    pub heavy_queued: u32,
    pub running: u32,
    pub cancelled_before_io: u64,
    pub handed_to_heavy: u64,
    pub last_plan: Option<ThumbViewportPlan>,
}

/// Calculates thumbnail capacity for a given encoded `side` and memory mode.
pub const fn compute_capacity(side: u32, low_memory: bool) -> u32 {
    let whole = (side & WHOLE_FLAG) != 0;
    let raw_px = side & !WHOLE_FLAG;
    let px = if raw_px == 0 { 1 } else { raw_px } as u64;
    let bpp = if whole { 8u64 } else { 4u64 };
    let per_tile = px.saturating_mul(px).saturating_mul(bpp);
    let per = if per_tile == 0 { 1 } else { per_tile };
    let floor = if whole { 48u64 } else { 96u64 };
    let budget = if low_memory {
        LOW_MEMORY_BUDGET_BYTES
    } else {
        DESKTOP_BUDGET_BYTES
    };
    let min_floor = if low_memory { floor / 4 } else { floor };
    let count = budget / per;
    if count < min_floor {
        min_floor as u32
    } else {
        count as u32
    }
}

/// Computes directional prefetch window sizes (`(ahead_down, ahead_up)`).
/// - `Idle`: 2 screens down + 1 screen up.
/// - `Down`: travel-direction only (2 screens down).
/// - `Up`: travel-direction only (2 screens up).
pub const fn compute_prefetch_counts(
    cols: u32,
    page_rows: u32,
    dir: ThumbScrollDir,
) -> (u32, u32) {
    let safe_cols = if cols == 0 { 1 } else { cols };
    let safe_rows = if page_rows == 0 { 1 } else { page_rows };
    let page = safe_cols.saturating_mul(safe_rows);
    match dir {
        ThumbScrollDir::Idle => (page.saturating_mul(2), page),
        ThumbScrollDir::Down => (page.saturating_mul(2), 0),
        ThumbScrollDir::Up => (0, page.saturating_mul(2)),
    }
}

/// Computes budget utilization in basis points (`0..=10000`).
pub fn compute_pressure_bps(used_bytes: u64, budget_bytes: u64) -> u16 {
    if budget_bytes == 0 {
        return 0;
    }
    let bps = (u128::from(used_bytes).saturating_mul(10_000)) / u128::from(budget_bytes);
    bps.min(10_000) as u16
}

impl ThumbBudgetState {
    pub fn budget_bytes(&self) -> u64 {
        if self.low_memory {
            LOW_MEMORY_BUDGET_BYTES
        } else {
            DESKTOP_BUDGET_BYTES
        }
    }

    pub fn read_budget_bytes(&self) -> u64 {
        if self.low_memory {
            LOW_MEMORY_READ_BUDGET_BYTES
        } else {
            DESKTOP_READ_BUDGET_BYTES
        }
    }

    pub fn capacity(&self) -> u32 {
        compute_capacity(self.side, self.low_memory)
    }

    pub fn validate(&self, event: &ThumbBudgetEvent) -> Result<(), StateError> {
        match event {
            ThumbBudgetEvent::SwitchSource { source_key }
            | ThumbBudgetEvent::ReportViewport { source_key, .. } => {
                if source_key.trim().is_empty() {
                    Err(StateError::EmptyIdentifier {
                        field: "source_key".into(),
                    })
                } else {
                    Ok(())
                }
            }
            _ => Ok(()),
        }
    }

    pub fn apply(
        &mut self,
        event: ThumbBudgetEvent,
    ) -> Result<(bool, Option<ThumbBudgetEffect>), StateError> {
        self.validate(&event)?;
        match event {
            ThumbBudgetEvent::SwitchSource { source_key } => {
                let normalized = source_key.trim().to_string();
                if self.source_key.as_deref() == Some(normalized.as_str()) {
                    return Ok((false, None));
                }
                self.source_key = Some(normalized);
                self.epoch = self.epoch.wrapping_add(1);
                self.cached_entries = 0;
                self.stale_entries = 0;
                self.used_bytes = 0;
                self.last_plan = None;
                self.last_frame_signature = None;
                Ok((
                    true,
                    Some(ThumbBudgetEffect::ClearCache { epoch: self.epoch }),
                ))
            }
            ThumbBudgetEvent::SetSide { side } => {
                let next_side = if (side & !WHOLE_FLAG) == 0 {
                    side | 1
                } else {
                    side
                };
                if self.side == next_side {
                    return Ok((false, None));
                }
                self.side = next_side;
                self.epoch = self.epoch.wrapping_add(1);
                self.last_frame_signature = None;
                Ok((
                    true,
                    Some(ThumbBudgetEffect::ApplyBudget {
                        low_memory: self.low_memory,
                        budget_bytes: self.budget_bytes(),
                        read_budget_bytes: self.read_budget_bytes(),
                        capacity: self.capacity(),
                    }),
                ))
            }
            ThumbBudgetEvent::SetLowMemory { low_memory } => {
                if self.low_memory == low_memory {
                    return Ok((false, None));
                }
                self.low_memory = low_memory;
                if low_memory {
                    self.light_workers = self.light_workers.min(LOW_MEMORY_WORKER_CAP);
                    self.heavy_workers = self.heavy_workers.min(LOW_MEMORY_WORKER_CAP);
                } else {
                    self.heavy_workers = self.light_workers.max(MIN_HEAVY_WORKERS);
                }
                self.last_frame_signature = None;
                Ok((
                    true,
                    Some(ThumbBudgetEffect::ApplyBudget {
                        low_memory,
                        budget_bytes: self.budget_bytes(),
                        read_budget_bytes: self.read_budget_bytes(),
                        capacity: self.capacity(),
                    }),
                ))
            }
            ThumbBudgetEvent::ReportViewport {
                source_key,
                side,
                first,
                last,
                total,
                cols,
                page_rows,
                dir,
            } => {
                let normalized = source_key.trim().to_string();
                let source_changed = self.source_key.as_deref() != Some(normalized.as_str());
                if source_changed {
                    self.source_key = Some(normalized.clone());
                    self.epoch = self.epoch.wrapping_add(1);
                    self.cached_entries = 0;
                    self.stale_entries = 0;
                    self.used_bytes = 0;
                    self.last_frame_signature = None;
                }
                let next_side = if (side & !WHOLE_FLAG) == 0 {
                    side | 1
                } else {
                    side
                };
                if self.side != next_side {
                    self.side = next_side;
                    self.epoch = self.epoch.wrapping_add(1);
                    self.last_frame_signature = None;
                }
                let sig = format!(
                    "{normalized}\0{next_side}\0{first}\0{last}\0{total}\0{cols}\0{page_rows}\0{dir:?}\0{}",
                    self.epoch
                );
                if self.last_frame_signature.as_deref() == Some(sig.as_str()) {
                    return Ok((false, None));
                }
                let (ahead_down, ahead_up) = compute_prefetch_counts(cols, page_rows, dir);
                let plan = ThumbViewportPlan {
                    source_key: normalized,
                    side: next_side,
                    first,
                    last: last.max(first),
                    total,
                    cols: cols.max(1),
                    page_rows: page_rows.max(1),
                    dir,
                    epoch: self.epoch,
                    capacity: self.capacity(),
                    budget_bytes: self.budget_bytes(),
                    read_budget_bytes: self.read_budget_bytes(),
                    ahead_down,
                    ahead_up,
                    light_workers: self.light_workers,
                    heavy_workers: self.heavy_workers,
                };
                self.last_frame_signature = Some(sig);
                self.last_plan = Some(plan.clone());
                Ok((true, Some(ThumbBudgetEffect::ScheduleViewport { plan })))
            }
            ThumbBudgetEvent::ReportTelemetry {
                epoch,
                cached_entries,
                stale_entries,
                used_bytes,
                light_queued,
                heavy_queued,
                running,
                cancelled_before_io,
                handed_to_heavy,
            } => {
                // Reject stale telemetry snapshots from superseded epochs.
                if epoch < self.epoch {
                    return Ok((false, None));
                }
                self.cached_entries = cached_entries;
                self.stale_entries = stale_entries;
                self.used_bytes = used_bytes;
                self.light_queued = light_queued;
                self.heavy_queued = heavy_queued;
                self.running = running;
                self.cancelled_before_io = cancelled_before_io;
                self.handed_to_heavy = handed_to_heavy;
                Ok((true, None))
            }
            ThumbBudgetEvent::RemapDirectory => {
                self.epoch = self.epoch.wrapping_add(1);
                self.last_frame_signature = None;
                Ok((
                    true,
                    Some(ThumbBudgetEffect::RemapCache { epoch: self.epoch }),
                ))
            }
            ThumbBudgetEvent::Clear => {
                self.epoch = self.epoch.wrapping_add(1);
                self.cached_entries = 0;
                self.stale_entries = 0;
                self.used_bytes = 0;
                self.light_queued = 0;
                self.heavy_queued = 0;
                self.running = 0;
                self.last_plan = None;
                self.last_frame_signature = None;
                Ok((
                    true,
                    Some(ThumbBudgetEffect::ClearCache { epoch: self.epoch }),
                ))
            }
        }
    }

    pub fn view(&self) -> ThumbBudgetView {
        let budget = self.budget_bytes();
        ThumbBudgetView {
            source_key: self.source_key.clone(),
            side: self.side,
            epoch: self.epoch,
            low_memory: self.low_memory,
            budget_bytes: budget,
            read_budget_bytes: self.read_budget_bytes(),
            capacity: self.capacity(),
            cached_entries: self.cached_entries,
            stale_entries: self.stale_entries,
            used_bytes: self.used_bytes,
            pressure_bps: compute_pressure_bps(self.used_bytes, budget),
            light_workers: self.light_workers,
            heavy_workers: self.heavy_workers,
            light_queued: self.light_queued,
            heavy_queued: self.heavy_queued,
            running: self.running,
            cancelled_before_io: self.cancelled_before_io,
            handed_to_heavy: self.handed_to_heavy,
            last_plan: self.last_plan.clone(),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn budget_and_capacity_formulas_match_rosier_contract() {
        assert_eq!(compute_capacity(320, false), 245);
        assert_eq!(compute_capacity(512, false), 96);
        assert_eq!(compute_capacity(768, false), 96);
        assert_eq!(compute_capacity(768 | WHOLE_FLAG, false), 48);
        assert_eq!(compute_capacity(768 | WHOLE_FLAG, true), 12);
        assert_eq!(compute_capacity(320, true), 61);
        assert_eq!(compute_pressure_bps(48 << 20, 96 << 20), 5_000);
        assert_eq!(compute_pressure_bps(0, 0), 0);
    }

    #[test]
    fn viewport_dedups_identical_frames_and_switches_direction() {
        let mut state = ThumbBudgetState::default();
        let (changed, eff) = state
            .apply(ThumbBudgetEvent::ReportViewport {
                source_key: "dir:/photos".into(),
                side: 512,
                first: 0,
                last: 15,
                total: 20_000,
                cols: 4,
                page_rows: 4,
                dir: ThumbScrollDir::Idle,
            })
            .unwrap();
        assert!(changed);
        let Some(ThumbBudgetEffect::ScheduleViewport { plan }) = eff else {
            panic!("expected ScheduleViewport effect");
        };
        assert_eq!(plan.ahead_down, 32);
        assert_eq!(plan.ahead_up, 16);
        assert_eq!(plan.capacity, 96);

        // Identical frame is deduplicated.
        let (dup_changed, dup_eff) = state
            .apply(ThumbBudgetEvent::ReportViewport {
                source_key: "dir:/photos".into(),
                side: 512,
                first: 0,
                last: 15,
                total: 20_000,
                cols: 4,
                page_rows: 4,
                dir: ThumbScrollDir::Idle,
            })
            .unwrap();
        assert!(!dup_changed);
        assert!(dup_eff.is_none());

        // Scrolling down restricts prefetch strictly to downward direction.
        let (down_changed, down_eff) = state
            .apply(ThumbBudgetEvent::ReportViewport {
                source_key: "dir:/photos".into(),
                side: 512,
                first: 16,
                last: 31,
                total: 20_000,
                cols: 4,
                page_rows: 4,
                dir: ThumbScrollDir::Down,
            })
            .unwrap();
        assert!(down_changed);
        let Some(ThumbBudgetEffect::ScheduleViewport { plan: down_plan }) = down_eff else {
            panic!("expected downward ScheduleViewport");
        };
        assert_eq!(down_plan.ahead_down, 32);
        assert_eq!(down_plan.ahead_up, 0);
    }

    #[test]
    fn source_switch_remap_low_memory_and_stale_telemetry_guards() {
        let mut state = ThumbBudgetState::default();
        state
            .apply(ThumbBudgetEvent::SwitchSource {
                source_key: "zip:/a.cbz".into(),
            })
            .unwrap();
        let e1 = state.epoch;
        assert_eq!(e1, 1);

        // Stale telemetry from epoch 0 is ignored.
        let (stale_ok, _) = state
            .apply(ThumbBudgetEvent::ReportTelemetry {
                epoch: 0,
                cached_entries: 99,
                stale_entries: 0,
                used_bytes: 99 << 20,
                light_queued: 0,
                heavy_queued: 0,
                running: 0,
                cancelled_before_io: 0,
                handed_to_heavy: 0,
            })
            .unwrap();
        assert!(!stale_ok);

        // Low-memory mode shrinks budgets and caps workers.
        let (lm_changed, lm_eff) = state
            .apply(ThumbBudgetEvent::SetLowMemory { low_memory: true })
            .unwrap();
        assert!(lm_changed);
        assert_eq!(
            lm_eff,
            Some(ThumbBudgetEffect::ApplyBudget {
                low_memory: true,
                budget_bytes: LOW_MEMORY_BUDGET_BYTES,
                read_budget_bytes: LOW_MEMORY_READ_BUDGET_BYTES,
                capacity: 61,
            })
        );
        assert_eq!(state.view().budget_bytes, 24 << 20);
        assert_eq!(state.view().heavy_workers, LOW_MEMORY_WORKER_CAP);

        // Remap increments epoch.
        let (_, remap_eff) = state.apply(ThumbBudgetEvent::RemapDirectory).unwrap();
        assert_eq!(remap_eff, Some(ThumbBudgetEffect::RemapCache { epoch: e1 + 1 }));

        // Blank source_key is rejected.
        assert!(state
            .apply(ThumbBudgetEvent::SwitchSource {
                source_key: "   ".into(),
            })
            .is_err());
    }

    #[test]
    fn classifies_light_and_heavy_jobs_by_extension_and_size() {
        assert_eq!(classify_thumb_job("page_01.jpg", 120_000), ThumbJobClass::Light);
        assert_eq!(classify_thumb_job("page_02.JPEG", 4 << 20), ThumbJobClass::Light);
        assert_eq!(classify_thumb_job("no_extension", 1024), ThumbJobClass::Light);
        assert_eq!(classify_thumb_job("huge.jpg", HEAVY_FILE_THRESHOLD_BYTES), ThumbJobClass::Heavy);
        assert_eq!(classify_thumb_job("cover.png", 1024), ThumbJobClass::Heavy);
        assert_eq!(classify_thumb_job("scan.tiff", 1024), ThumbJobClass::Heavy);
        assert_eq!(classify_thumb_job("photo.avif", 1024), ThumbJobClass::Heavy);
        assert_eq!(classify_thumb_job("book.pdf", 1024), ThumbJobClass::Heavy);
        assert_eq!(classify_thumb_job("volume.cbz", 1024), ThumbJobClass::Heavy);
    }

    #[test]
    fn summarize_job_classes_counts_light_and_heavy_entries() {
        let entries = [
            ("a.jpg", 100_000u64),
            ("b.jpeg", 2 << 20),
            ("c.jpg", HEAVY_FILE_THRESHOLD_BYTES),
            ("d.png", 1024),
            ("e.cbz", 4096),
        ];
        assert_eq!(summarize_job_classes(&entries), (2, 3));
    }
}
