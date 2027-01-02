//! Lightweight reader enhancement selection and presentation feedback.
//! Pixel buffers, worker queues and GPU objects never enter the view model.
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum UpscalePhase {
    #[default]
    Disabled,
    Idle,
    Queued,
    Processing,
    Applied,
    Skipped,
    OriginalPreview,
    Failed,
}

/// Rossi CoreMLModelConfig. Each family currently has one fixed variant.
/// Engine-qualified ids also identify cached pixels across engine switches.
#[derive(Debug, Clone, Copy)]
pub struct CoreMlVariant {
    pub id: &'static str,
    pub family: &'static str,
    pub file: &'static str,
    pub scale: u8,
    pub block: usize,
    pub shrink: usize,
    pub crop: usize,
}

pub const COREML_VARIANTS: [CoreMlVariant; 3] = [
    CoreMlVariant {
        id: "coreml_waifu2x",
        family: "waifu2x",
        file: "waifu2x_photo_noise0_scale2x.mlmodel",
        scale: 2,
        block: 156,
        shrink: 7,
        crop: 0,
    },
    CoreMlVariant {
        id: "coreml_realcugan",
        family: "realcugan",
        file: "RealCUGAN_2x_no-denoise_block156.mlpackage",
        scale: 2,
        block: 192,
        shrink: 18,
        crop: 0,
    },
    CoreMlVariant {
        id: "coreml_realesrgan",
        family: "realesrgan",
        file: "RealESRGAN-x4plus.mlpackage",
        scale: 4,
        block: 256,
        shrink: 16,
        crop: 64,
    },
];

pub fn coreml_variant(id: &str) -> Option<CoreMlVariant> {
    COREML_VARIANTS.into_iter().find(|v| v.id == id)
}

pub fn coreml_selection(family: &str, file: &str) -> CoreMlVariant {
    let mut variants = COREML_VARIANTS.into_iter().filter(|v| v.family == family);
    variants
        .clone()
        .find(|v| v.file == file)
        .or_else(|| variants.next())
        .unwrap_or(COREML_VARIANTS[0])
}

pub fn model_scale(model_id: &str) -> u8 {
    if let Some(model) = coreml_variant(model_id) {
        return model.scale;
    }
    match model_id {
        "mangajanai_2x" | "realesrgan_2x" => 2,
        _ => 4,
    }
}

pub fn is_supported_model(model_id: &str) -> bool {
    coreml_variant(model_id).is_some()
        || matches!(
            model_id,
            "realcugan_4x"
                | "realesrgan_anime6b"
                | "realesrgan_x4plus"
                | "realesr_general_v3"
                | "nmkd_siax_4x"
                | "mangajanai_2x"
                | "mangajanai_4x"
        )
}

/// Canonicalize a Rossi resolution threshold (`"p720"` / `"720P"` / `"p2160"` / `"不限"`).
pub fn normalize_resolution_threshold(raw: &str) -> Option<&'static str> {
    match raw.trim() {
        "720P" | "720p" | "p720" | "p540" => Some("720P"),
        "1080P" | "1080p" | "p1080" => Some("1080P"),
        "1440P" | "1440p" | "p1440" => Some("1440P"),
        "不限" | "unlimited" | "p2160" | "2160P" | "2160p" => Some("不限"),
        _ => None,
    }
}

/// Convert canonical UI threshold to Rossi `RealSrResolutionThreshold.name` for `prefs.json`.
pub fn threshold_to_rossi_pref(raw: &str) -> Option<&'static str> {
    match normalize_resolution_threshold(raw)? {
        "720P" => Some("p720"),
        "1080P" => Some("p1080"),
        "1440P" => Some("p1440"),
        "不限" => Some("p2160"),
        _ => None,
    }
}

/// Width threshold (in source pixels) for conditional super-resolution.
/// `"不限"` (mapped to `p2160` in Rossi `prefs.json`) disables the width cap.
pub fn resolution_threshold_max_width(raw: &str) -> Option<u32> {
    match normalize_resolution_threshold(raw)? {
        "720P" => Some(720),
        "1080P" => Some(1080),
        "1440P" => Some(1440),
        "不限" => None,
        _ => None,
    }
}

fn default_resolution_threshold() -> String {
    "720P".to_string()
}

/// Lightweight UI-facing super-resolution & denoise telemetry.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpscaleState {
    pub book_enabled: bool,
    pub force_upscale: bool,
    pub denoise_enabled: bool,
    pub original_preview: bool,
    #[serde(default)]
    pub auto_enabled: bool,
    #[serde(default = "default_resolution_threshold")]
    pub resolution_threshold: String,
    #[serde(default)]
    pub conditional_enabled: bool,
    pub phase: UpscalePhase,
    pub model_id: String,
    pub scale: u8,
    pub source_width: u32,
    pub source_height: u32,
    pub enhanced_width: u32,
    pub enhanced_height: u32,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub skip_reason: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<String>,
}

impl Default for UpscaleState {
    fn default() -> Self {
        Self {
            book_enabled: false,
            force_upscale: false,
            denoise_enabled: false,
            original_preview: false,
            auto_enabled: false,
            resolution_threshold: default_resolution_threshold(),
            conditional_enabled: false,
            phase: UpscalePhase::Disabled,
            model_id: "realcugan_4x".to_string(),
            scale: 4,
            source_width: 0,
            source_height: 0,
            enhanced_width: 0,
            enhanced_height: 0,
            skip_reason: None,
            error: None,
        }
    }
}

impl UpscaleState {
    pub fn effective_enabled(&self) -> bool {
        self.book_enabled || self.force_upscale || self.denoise_enabled
    }

    pub fn options(&self) -> Options {
        Options {
            model: (self.book_enabled || self.force_upscale).then(|| self.model_id.clone()),
            force: self.force_upscale,
            denoise: self.denoise_enabled,
            threshold_max_width: self
                .conditional_enabled
                .then(|| resolution_threshold_max_width(&self.resolution_threshold))
                .flatten(),
            conditional_enabled: self.conditional_enabled,
        }
    }

    pub fn reset_page(&mut self, size: (u32, u32)) {
        let phase = if self.effective_enabled() {
            UpscalePhase::Queued
        } else {
            UpscalePhase::Disabled
        };
        self.present(size, phase, None, None);
    }

    pub fn present(
        &mut self,
        source: (u32, u32),
        phase: UpscalePhase,
        size: Option<(u32, u32)>,
        reason: Option<&str>,
    ) {
        (self.source_width, self.source_height) = source;
        self.phase = if self.original_preview {
            UpscalePhase::OriginalPreview
        } else {
            phase
        };
        (self.enhanced_width, self.enhanced_height) = if self.phase == UpscalePhase::Applied {
            size.unwrap_or_default()
        } else {
            (0, 0)
        };
        self.skip_reason = reason
            .filter(|_| self.phase == UpscalePhase::Skipped)
            .map(str::to_owned);
        self.error = reason
            .filter(|_| self.phase == UpscalePhase::Failed)
            .map(str::to_owned);
    }
}

#[derive(Clone, Debug, PartialEq, Eq, Default)]
pub struct Options {
    pub model: Option<String>,
    pub force: bool,
    pub denoise: bool,
    pub threshold_max_width: Option<u32>,
    pub conditional_enabled: bool,
}

// ── Manga Colorization & Enhancement Task Queue (NSH-99) ────────────────────

pub const DEFAULT_COLORIZE_MODEL_ID: &str = "manga_light_colorizer_v6";

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ColorizePhase {
    #[default]
    Disabled,
    Idle,
    Queued,
    Processing,
    Applied,
    Skipped,
    OriginalPreview,
    Failed,
}

/// Mirrors Rossi `MangaColorOptions` (`mlc.enabled`, `mlc.mono`, `mlc.chroma`, `mlc.light`).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ColorizeOptions {
    pub enabled: bool,
    pub monochrome_only: bool,
    /// Clamped to `0..=100` (percent).
    pub chroma: u8,
    /// Clamped to `0..=25` (percent).
    pub light: u8,
}

impl Default for ColorizeOptions {
    fn default() -> Self {
        Self {
            enabled: false,
            monochrome_only: true,
            chroma: 100,
            light: 0,
        }
    }
}

impl ColorizeOptions {
    pub fn sanitized(&self) -> Self {
        Self {
            enabled: self.enabled,
            monochrome_only: self.monochrome_only,
            chroma: self.chroma.min(100),
            light: self.light.min(25),
        }
    }

    /// Matches Rossi `MangaColorOptions.cacheKey`.
    pub fn cache_key(&self, revision: &str) -> String {
        let safe = self.sanitized();
        format!(
            "mlc512_lab1_{revision}_{}_{}_{}",
            if safe.monochrome_only { 1 } else { 0 },
            safe.chroma,
            safe.light
        )
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ColorizeState {
    pub options: ColorizeOptions,
    pub phase: ColorizePhase,
    pub progress_percent: u8,
    pub model_id: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub skip_reason: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<String>,
}

impl Default for ColorizeState {
    fn default() -> Self {
        Self {
            options: ColorizeOptions::default(),
            phase: ColorizePhase::Disabled,
            progress_percent: 0,
            model_id: DEFAULT_COLORIZE_MODEL_ID.to_string(),
            skip_reason: None,
            error: None,
        }
    }
}

impl ColorizeState {
    pub fn apply_options(&mut self, options: ColorizeOptions) {
        self.options = options.sanitized();
        if !self.options.enabled {
            self.phase = ColorizePhase::Disabled;
            self.progress_percent = 0;
            self.skip_reason = None;
            self.error = None;
        } else if self.phase == ColorizePhase::Disabled {
            self.phase = ColorizePhase::Queued;
            self.progress_percent = 0;
        }
    }

    pub fn reset_page(&mut self, original_preview: bool) {
        let phase = if !self.options.enabled {
            ColorizePhase::Disabled
        } else if original_preview {
            ColorizePhase::OriginalPreview
        } else {
            ColorizePhase::Queued
        };
        self.present(phase, 0, None);
    }

    pub fn present(&mut self, phase: ColorizePhase, progress_percent: u8, reason: Option<&str>) {
        self.phase = phase;
        self.progress_percent = match phase {
            ColorizePhase::Applied => 100,
            ColorizePhase::Disabled | ColorizePhase::Idle | ColorizePhase::Failed => 0,
            _ => progress_percent.min(100),
        };
        self.skip_reason = reason
            .filter(|_| self.phase == ColorizePhase::Skipped)
            .map(str::to_owned);
        self.error = reason
            .filter(|_| self.phase == ColorizePhase::Failed)
            .map(str::to_owned);
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum EnhancementTaskKind {
    SuperResolution,
    Denoise,
    Colorize,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum EnhancementTaskStatus {
    Queued,
    Processing,
    Completed,
    Skipped,
    Failed,
    Cancelled,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EnhancementTaskEntry {
    pub id: u64,
    pub epoch: u64,
    pub page_index: u32,
    pub kind: EnhancementTaskKind,
    pub status: EnhancementTaskStatus,
    pub progress_percent: u8,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub reason: Option<String>,
}

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EnhancementQueueSummary {
    pub pending: usize,
    pub processing: usize,
    pub completed: usize,
    pub skipped: usize,
    pub failed: usize,
    pub cancelled: usize,
    pub total: usize,
    pub overall_progress_percent: u8,
}

/// Framework-agnostic enhancement task queue & state machine with monotonic revision.
/// Pixel buffers and GPU handles never enter this state slice.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EnhancementQueueState {
    pub revision: u64,
    pub session_epoch: u64,
    pub next_task_id: u64,
    pub compare_original: bool,
    pub colorize: ColorizeState,
    pub tasks: Vec<EnhancementTaskEntry>,
}

impl EnhancementQueueState {
    fn bump_revision(&mut self) {
        self.revision = self.revision.saturating_add(1);
    }

    pub fn bump_session(&mut self) -> u64 {
        self.session_epoch = self.session_epoch.saturating_add(1);
        for task in &mut self.tasks {
            if matches!(
                task.status,
                EnhancementTaskStatus::Queued | EnhancementTaskStatus::Processing
            ) {
                task.status = EnhancementTaskStatus::Cancelled;
                task.reason = Some("session_changed".to_string());
            }
        }
        self.compare_original = false;
        self.colorize.reset_page(false);
        self.bump_revision();
        self.session_epoch
    }

    pub fn enqueue(&mut self, page_index: u32, kind: EnhancementTaskKind) -> u64 {
        if let Some(existing) = self.tasks.iter().find(|t| {
            t.epoch == self.session_epoch
                && t.page_index == page_index
                && t.kind == kind
                && matches!(
                    t.status,
                    EnhancementTaskStatus::Queued | EnhancementTaskStatus::Processing
                )
        }) {
            return existing.id;
        }
        self.next_task_id = self.next_task_id.saturating_add(1);
        let id = self.next_task_id;
        self.tasks.push(EnhancementTaskEntry {
            id,
            epoch: self.session_epoch,
            page_index,
            kind,
            status: EnhancementTaskStatus::Queued,
            progress_percent: 0,
            reason: None,
        });
        if kind == EnhancementTaskKind::Colorize && self.colorize.options.enabled {
            self.colorize.present(
                if self.compare_original {
                    ColorizePhase::OriginalPreview
                } else {
                    ColorizePhase::Queued
                },
                0,
                None,
            );
        }
        self.bump_revision();
        id
    }

    pub fn update_task(
        &mut self,
        epoch: u64,
        task_id: u64,
        status: EnhancementTaskStatus,
        progress_percent: u8,
        reason: Option<&str>,
    ) -> bool {
        if epoch != self.session_epoch {
            return false;
        }
        let Some(task) = self.tasks.iter_mut().find(|t| t.id == task_id) else {
            return false;
        };
        if task.epoch != self.session_epoch || task.status == EnhancementTaskStatus::Cancelled {
            return false;
        }
        task.status = status;
        task.progress_percent = match status {
            EnhancementTaskStatus::Completed => 100,
            EnhancementTaskStatus::Queued | EnhancementTaskStatus::Cancelled => 0,
            _ => progress_percent.min(100),
        };
        task.reason = reason.map(str::to_owned);
        if task.kind == EnhancementTaskKind::Colorize {
            let phase = match status {
                EnhancementTaskStatus::Queued => ColorizePhase::Queued,
                EnhancementTaskStatus::Processing => ColorizePhase::Processing,
                EnhancementTaskStatus::Completed => ColorizePhase::Applied,
                EnhancementTaskStatus::Skipped => ColorizePhase::Skipped,
                EnhancementTaskStatus::Failed => ColorizePhase::Failed,
                EnhancementTaskStatus::Cancelled => ColorizePhase::Idle,
            };
            self.colorize.present(
                if self.compare_original {
                    ColorizePhase::OriginalPreview
                } else {
                    phase
                },
                task.progress_percent,
                reason,
            );
        }
        self.bump_revision();
        true
    }

    /// Cancels queued/processing tasks outside `[keep_start, keep_end]`.
    pub fn cancel_outside_window(&mut self, keep_start: u32, keep_end: u32) -> usize {
        let mut cancelled = 0usize;
        for task in &mut self.tasks {
            if task.epoch == self.session_epoch
                && matches!(
                    task.status,
                    EnhancementTaskStatus::Queued | EnhancementTaskStatus::Processing
                )
                && (task.page_index < keep_start || task.page_index > keep_end)
            {
                task.status = EnhancementTaskStatus::Cancelled;
                task.reason = Some("out_of_window".to_string());
                cancelled += 1;
            }
        }
        if cancelled > 0 {
            self.bump_revision();
        }
        cancelled
    }

    pub fn set_compare_original(&mut self, enabled: bool) -> bool {
        if self.compare_original == enabled {
            return false;
        }
        self.compare_original = enabled;
        if enabled && self.colorize.options.enabled {
            self.colorize.present(
                ColorizePhase::OriginalPreview,
                self.colorize.progress_percent,
                None,
            );
        } else if !enabled && self.colorize.options.enabled {
            let latest = self
                .tasks
                .iter()
                .rev()
                .find(|t| t.epoch == self.session_epoch && t.kind == EnhancementTaskKind::Colorize);
            match latest.map(|t| (t.status, t.progress_percent, t.reason.as_deref())) {
                Some((EnhancementTaskStatus::Completed, p, _)) => {
                    self.colorize.present(ColorizePhase::Applied, p, None);
                }
                Some((EnhancementTaskStatus::Processing, p, _)) => {
                    self.colorize.present(ColorizePhase::Processing, p, None);
                }
                Some((EnhancementTaskStatus::Queued, p, _)) => {
                    self.colorize.present(ColorizePhase::Queued, p, None);
                }
                Some((EnhancementTaskStatus::Skipped, p, r)) => {
                    self.colorize.present(ColorizePhase::Skipped, p, r);
                }
                Some((EnhancementTaskStatus::Failed, p, r)) => {
                    self.colorize.present(ColorizePhase::Failed, p, r);
                }
                _ => self.colorize.present(ColorizePhase::Idle, 0, None),
            }
        }
        self.bump_revision();
        true
    }

    pub fn set_colorize_options(&mut self, options: ColorizeOptions) -> bool {
        let next = options.sanitized();
        if self.colorize.options == next {
            return false;
        }
        let was_enabled = self.colorize.options.enabled;
        self.colorize.apply_options(next.clone());
        if was_enabled && !next.enabled {
            for task in &mut self.tasks {
                if task.kind == EnhancementTaskKind::Colorize
                    && matches!(
                        task.status,
                        EnhancementTaskStatus::Queued | EnhancementTaskStatus::Processing
                    )
                {
                    task.status = EnhancementTaskStatus::Cancelled;
                    task.reason = Some("colorize_disabled".to_string());
                }
            }
        }
        self.bump_revision();
        true
    }

    pub fn summary(&self) -> EnhancementQueueSummary {
        let mut s = EnhancementQueueSummary::default();
        let mut progress_sum = 0u64;
        for t in self.tasks.iter().filter(|t| t.epoch == self.session_epoch) {
            s.total += 1;
            match t.status {
                EnhancementTaskStatus::Queued => s.pending += 1,
                EnhancementTaskStatus::Processing => {
                    s.processing += 1;
                    progress_sum += u64::from(t.progress_percent);
                }
                EnhancementTaskStatus::Completed => {
                    s.completed += 1;
                    progress_sum += 100;
                }
                EnhancementTaskStatus::Skipped => {
                    s.skipped += 1;
                    progress_sum += 100;
                }
                EnhancementTaskStatus::Failed => s.failed += 1,
                EnhancementTaskStatus::Cancelled => s.cancelled += 1,
            }
        }
        let active_total = (s.pending + s.processing + s.completed + s.skipped + s.failed) as u64;
        s.overall_progress_percent = if active_total == 0 {
            0
        } else {
            (progress_sum / active_total).min(100) as u8
        };
        s
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn coreml_selection_obeys_family_and_actual_output_scale() {
        for model in COREML_VARIANTS {
            assert!(is_supported_model(model.id));
            assert_eq!(model_scale(model.id), model.scale);
            assert_eq!(coreml_selection(model.family, "stale").id, model.id);
        }
        assert_eq!(coreml_selection("", "").id, "coreml_waifu2x");
        assert_eq!(
            coreml_selection("realcugan", COREML_VARIANTS[0].file).scale,
            2
        );
        assert_eq!(model_scale("coreml_realesrgan"), 4);
        assert!(!is_supported_model("coreml_unknown"));
    }

    #[test]
    fn comparison_is_a_bypass_and_cannot_report_stale_dimensions() {
        let mut s = UpscaleState {
            book_enabled: true,
            ..Default::default()
        };
        s.reset_page((80, 90));
        assert_eq!(s.phase, UpscalePhase::Queued);
        let recipe = s.options();
        s.present((80, 90), UpscalePhase::Applied, Some((320, 360)), None);
        assert_eq!(s.enhanced_width, 320);
        s.original_preview = true;
        s.present((80, 90), UpscalePhase::Applied, Some((320, 360)), None);
        assert_eq!(s.options(), recipe);
        assert_eq!(s.phase, UpscalePhase::OriginalPreview);
        assert_eq!(s.enhanced_width, 0);
        s.original_preview = false;
        s.reset_page((0, 0));
        assert_eq!(s.enhanced_height, 0);
    }

    #[test]
    fn colorize_options_clamp_and_cache_key_match_rossi() {
        let opts = ColorizeOptions {
            enabled: true,
            monochrome_only: false,
            chroma: 150,
            light: 80,
        };
        let safe = opts.sanitized();
        assert_eq!(safe.chroma, 100);
        assert_eq!(safe.light, 25);
        assert_eq!(opts.cache_key("v6"), "mlc512_lab1_v6_0_100_25");
        assert_eq!(
            ColorizeOptions::default().cache_key("v6"),
            "mlc512_lab1_v6_1_100_0"
        );
    }

    #[test]
    fn queue_tracks_progress_cancels_stale_and_preserves_colorize_on_compare() {
        let mut q = EnhancementQueueState::default();
        let rev0 = q.revision;
        let ep1 = q.bump_session();
        assert!(q.revision > rev0);

        q.set_colorize_options(ColorizeOptions {
            enabled: true,
            monochrome_only: true,
            chroma: 90,
            light: 10,
        });
        let t_sr = q.enqueue(5, EnhancementTaskKind::SuperResolution);
        let t_col = q.enqueue(5, EnhancementTaskKind::Colorize);
        let t_far = q.enqueue(20, EnhancementTaskKind::SuperResolution);
        assert_eq!(q.enqueue(5, EnhancementTaskKind::SuperResolution), t_sr);

        assert!(q.update_task(ep1, t_sr, EnhancementTaskStatus::Processing, 50, None));
        assert!(q.update_task(ep1, t_col, EnhancementTaskStatus::Completed, 100, None));
        assert_eq!(q.colorize.phase, ColorizePhase::Applied);
        assert_eq!(q.colorize.progress_percent, 100);

        assert_eq!(q.cancel_outside_window(4, 6), 1);
        assert_eq!(
            q.tasks.iter().find(|t| t.id == t_far).unwrap().status,
            EnhancementTaskStatus::Cancelled
        );

        let sum = q.summary();
        assert_eq!(sum.processing, 1);
        assert_eq!(sum.completed, 1);
        assert_eq!(sum.cancelled, 1);
        assert_eq!(sum.overall_progress_percent, 75);

        assert!(q.set_compare_original(true));
        assert_eq!(q.colorize.phase, ColorizePhase::OriginalPreview);
        assert!(q.set_compare_original(false));
        assert_eq!(q.colorize.phase, ColorizePhase::Applied);

        let ep2 = q.bump_session();
        assert!(!q.update_task(ep1, t_sr, EnhancementTaskStatus::Completed, 100, None));
        assert!(ep2 > ep1);
    }
}
