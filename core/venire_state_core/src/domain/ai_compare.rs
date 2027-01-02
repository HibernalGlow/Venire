//! Pure Rust Crux domain slice for Ptilo AI Compare Viewer (`NSH-73`).
//!
//! Owns split-fraction clamping, drag gesture judgment, geometry projection,
//! preset matching, nudge/reset transitions, persistence intents, and monotonic
//! `revision` snapshots. The UI shell only paints the clipped layers and forwards
//! pointer/layout events.

use crate::revision::Revisioned;
use serde::{Deserialize, Serialize};

pub const AI_COMPARE_SPLIT_MIN: f64 = 0.05;
pub const AI_COMPARE_SPLIT_MAX: f64 = 0.95;
pub const AI_COMPARE_SPLIT_DEFAULT: f64 = 0.5;
pub const AI_COMPARE_PRESET_TOLERANCE: f64 = 0.03;
pub const AI_COMPARE_DIVIDER_WIDTH: f64 = 3.0;
pub const AI_COMPARE_HANDLE_SIZE: f64 = 36.0;
pub const AI_COMPARE_SPLIT_PRESETS: [f64; 3] = [0.25, 0.5, 0.75];

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AiCompareGeometry {
    pub split: f64,
    pub split_x: f64,
    pub clip_width: f64,
    pub divider_left: f64,
    pub handle_left: f64,
}

#[derive(Debug, Clone, PartialEq)]
pub enum AiCompareEvent {
    SetStageWidth(f64),
    SetImages {
        original_loaded: bool,
        enhanced_loaded: bool,
        task_label: Option<String>,
    },
    SetSplit {
        fraction: f64,
        persist: bool,
    },
    DragStart {
        local_x: f64,
        page_x: f64,
    },
    DragMove {
        page_x: f64,
    },
    DragRelease,
    Nudge(f64),
    SelectPreset(f64),
    Reset,
}

#[derive(Debug, Clone, PartialEq)]
pub enum AiCompareEffect {
    None,
    PersistSplit { fraction: f64 },
    NotifyReset,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AiCompareViewModel {
    pub split: f64,
    pub percentage: i32,
    pub enhanced_percentage: i32,
    pub active_preset: Option<f64>,
    pub is_default_split: bool,
    pub can_nudge_left: bool,
    pub can_nudge_right: bool,
    pub dragging: bool,
    pub has_original: bool,
    pub has_enhanced: bool,
    pub has_any_image: bool,
    pub has_both_images: bool,
    pub task_label: String,
    pub geometry: AiCompareGeometry,
    pub status_hint: String,
    pub stage_accessibility_label: String,
}

#[derive(Debug, Clone, PartialEq)]
pub struct AiCompareModel {
    revision: u64,
    pub split: f64,
    pub stage_width: f64,
    drag_start_x: f64,
    drag_start_page_x: f64,
    pub dragging: bool,
    pub original_loaded: bool,
    pub enhanced_loaded: bool,
    pub task_label: String,
}

impl Default for AiCompareModel {
    fn default() -> Self {
        Self {
            revision: 0,
            split: AI_COMPARE_SPLIT_DEFAULT,
            stage_width: 0.0,
            drag_start_x: 0.0,
            drag_start_page_x: 0.0,
            dragging: false,
            original_loaded: false,
            enhanced_loaded: false,
            task_label: String::new(),
        }
    }
}

impl AiCompareModel {
    pub fn new(
        initial_split: f64,
        original_loaded: bool,
        enhanced_loaded: bool,
        task_label: String,
    ) -> Self {
        Self {
            revision: 0,
            split: clamp_split(initial_split),
            stage_width: 0.0,
            drag_start_x: 0.0,
            drag_start_page_x: 0.0,
            dragging: false,
            original_loaded,
            enhanced_loaded,
            task_label: task_label.trim().to_string(),
        }
    }

    pub fn revision(&self) -> u64 {
        self.revision
    }

    pub fn update(&mut self, event: AiCompareEvent) -> AiCompareEffect {
        let mut changed = false;
        let effect = match event {
            AiCompareEvent::SetStageWidth(width) => {
                if width.is_finite()
                    && width > 0.0
                    && (self.stage_width - width).abs() > f64::EPSILON
                {
                    self.stage_width = width;
                    changed = true;
                }
                AiCompareEffect::None
            }
            AiCompareEvent::SetImages {
                original_loaded,
                enhanced_loaded,
                task_label,
            } => {
                let next_label = task_label
                    .map(|s| s.trim().to_string())
                    .unwrap_or_else(|| self.task_label.clone());
                if self.original_loaded != original_loaded
                    || self.enhanced_loaded != enhanced_loaded
                    || self.task_label != next_label
                {
                    self.original_loaded = original_loaded;
                    self.enhanced_loaded = enhanced_loaded;
                    self.task_label = next_label;
                    changed = true;
                }
                AiCompareEffect::None
            }
            AiCompareEvent::SetSplit { fraction, persist } => {
                let next = clamp_split(fraction);
                if (self.split - next).abs() > f64::EPSILON {
                    self.split = next;
                    changed = true;
                }
                if persist {
                    AiCompareEffect::PersistSplit {
                        fraction: self.split,
                    }
                } else {
                    AiCompareEffect::None
                }
            }
            AiCompareEvent::DragStart { local_x, page_x } => {
                let fallback_x = self.split * self.stage_width;
                self.drag_start_x = if local_x.is_finite() {
                    local_x
                } else {
                    fallback_x
                };
                self.drag_start_page_x = if page_x.is_finite() { page_x } else { 0.0 };
                self.dragging = true;
                if self.stage_width > 0.0 {
                    let next = compute_split_from_drag(self.drag_start_x, 0.0, self.stage_width);
                    self.split = next;
                }
                changed = true;
                AiCompareEffect::None
            }
            AiCompareEvent::DragMove { page_x } => {
                if self.stage_width <= 0.0 || !page_x.is_finite() {
                    return AiCompareEffect::None;
                }
                let delta_x = page_x - self.drag_start_page_x;
                let next = compute_split_from_drag(self.drag_start_x, delta_x, self.stage_width);
                if (self.split - next).abs() > f64::EPSILON {
                    self.split = next;
                    changed = true;
                }
                AiCompareEffect::None
            }
            AiCompareEvent::DragRelease => {
                if self.dragging {
                    self.dragging = false;
                    changed = true;
                }
                AiCompareEffect::PersistSplit {
                    fraction: self.split,
                }
            }
            AiCompareEvent::Nudge(delta) => {
                if !delta.is_finite() {
                    return AiCompareEffect::None;
                }
                let next = clamp_split(self.split + delta);
                if (self.split - next).abs() > f64::EPSILON {
                    self.split = next;
                    changed = true;
                }
                AiCompareEffect::PersistSplit {
                    fraction: self.split,
                }
            }
            AiCompareEvent::SelectPreset(preset) => {
                let next = clamp_split(preset);
                if (self.split - next).abs() > f64::EPSILON {
                    self.split = next;
                    changed = true;
                }
                AiCompareEffect::PersistSplit {
                    fraction: self.split,
                }
            }
            AiCompareEvent::Reset => {
                if (self.split - AI_COMPARE_SPLIT_DEFAULT).abs() > f64::EPSILON || self.dragging {
                    self.split = AI_COMPARE_SPLIT_DEFAULT;
                    self.dragging = false;
                    changed = true;
                }
                AiCompareEffect::NotifyReset
            }
        };

        if changed {
            self.revision = self.revision.saturating_add(1);
        }
        effect
    }

    pub fn view_model(&self) -> Revisioned<AiCompareViewModel> {
        let split = clamp_split(self.split);
        let percentage = (split * 100.0).round() as i32;
        let enhanced_percentage = 100 - percentage;
        let has_original = self.original_loaded;
        let has_enhanced = self.enhanced_loaded;
        let has_any_image = has_original || has_enhanced;
        let has_both_images = has_original && has_enhanced;

        let status_hint = if !has_any_image {
            "等待原图与 AI 增强图加载完成后自动呈现".to_string()
        } else if !has_original {
            "原图待加载 · 当前仅展示 AI 增强图".to_string()
        } else if !has_enhanced {
            "AI 增强图待加载 · 当前仅展示原图".to_string()
        } else {
            "拖动分割线或点击比例快捷对比细节".to_string()
        };

        let stage_accessibility_label = if !has_any_image {
            "AI 双图对比画布，暂无原图与 AI 增强图".to_string()
        } else if !has_original {
            format!("AI 双图对比画布，原图未加载，AI 增强占比 {enhanced_percentage}%")
        } else if !has_enhanced {
            format!("AI 双图对比画布，AI 增强图未加载，原图占比 {percentage}%")
        } else {
            format!(
                "AI 双图对比画布，原图占比 {percentage}%，AI 增强占比 {enhanced_percentage}%"
            )
        };

        Revisioned::new(
            self.revision,
            AiCompareViewModel {
                split,
                percentage,
                enhanced_percentage,
                active_preset: match_active_preset(split),
                is_default_split: (split - AI_COMPARE_SPLIT_DEFAULT).abs()
                    < AI_COMPARE_PRESET_TOLERANCE,
                can_nudge_left: split > AI_COMPARE_SPLIT_MIN + 0.001,
                can_nudge_right: split < AI_COMPARE_SPLIT_MAX - 0.001,
                dragging: self.dragging,
                has_original,
                has_enhanced,
                has_any_image,
                has_both_images,
                task_label: self.task_label.clone(),
                geometry: compute_geometry(split, self.stage_width),
                status_hint,
                stage_accessibility_label,
            },
        )
    }
}

pub fn clamp_split(fraction: f64) -> f64 {
    if !fraction.is_finite() {
        return AI_COMPARE_SPLIT_DEFAULT;
    }
    fraction.clamp(AI_COMPARE_SPLIT_MIN, AI_COMPARE_SPLIT_MAX)
}

pub fn compute_split_from_drag(start_x: f64, delta_x: f64, width: f64) -> f64 {
    if !width.is_finite() || width <= 0.0 || !start_x.is_finite() || !delta_x.is_finite() {
        return AI_COMPARE_SPLIT_DEFAULT;
    }
    clamp_split((start_x + delta_x) / width)
}

pub fn compute_geometry(split_fraction: f64, container_width: f64) -> AiCompareGeometry {
    let split = clamp_split(split_fraction);
    let safe_width = if container_width.is_finite() && container_width > 0.0 {
        container_width
    } else {
        0.0
    };
    let split_x = split * safe_width;
    let divider_left = split_x - AI_COMPARE_DIVIDER_WIDTH / 2.0;
    let max_handle_left = (safe_width - AI_COMPARE_HANDLE_SIZE).max(0.0);
    let handle_left = (split_x - AI_COMPARE_HANDLE_SIZE / 2.0).clamp(0.0, max_handle_left);
    AiCompareGeometry {
        split,
        split_x,
        clip_width: split_x,
        divider_left,
        handle_left,
    }
}

pub fn match_active_preset(split_fraction: f64) -> Option<f64> {
    let split = clamp_split(split_fraction);
    AI_COMPARE_SPLIT_PRESETS
        .iter()
        .copied()
        .find(|preset| (split - preset).abs() < AI_COMPARE_PRESET_TOLERANCE)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn drag_and_clamp_respect_bounds_and_revision() {
        let mut model = AiCompareModel::new(0.5, true, true, "Real-ESRGAN 4×".into());
        assert_eq!(model.revision(), 0);
        model.update(AiCompareEvent::SetStageWidth(400.0));
        assert_eq!(model.revision(), 1);

        model.update(AiCompareEvent::DragStart {
            local_x: 200.0,
            page_x: 300.0,
        });
        assert!(model.dragging);
        model.update(AiCompareEvent::DragMove { page_x: 400.0 });
        assert!((model.split - 0.75).abs() < 1e-6);

        let eff = model.update(AiCompareEvent::DragRelease);
        assert!(!model.dragging);
        assert_eq!(eff, AiCompareEffect::PersistSplit { fraction: 0.75 });

        let vm = model.view_model().data;
        assert_eq!(vm.percentage, 75);
        assert_eq!(vm.active_preset, Some(0.75));
        assert!((vm.geometry.split_x - 300.0).abs() < 1e-6);
    }

    #[test]
    fn nudge_bounds_and_reset() {
        let mut model = AiCompareModel::new(0.95, true, true, "".into());
        let vm = model.view_model().data;
        assert!(!vm.can_nudge_right);
        assert!(vm.can_nudge_left);

        let rev_before = model.revision();
        model.update(AiCompareEvent::Nudge(0.05));
        assert_eq!(model.revision(), rev_before);

        let eff = model.update(AiCompareEvent::Reset);
        assert_eq!(eff, AiCompareEffect::NotifyReset);
        assert_eq!(model.view_model().data.percentage, 50);
    }

    #[test]
    fn non_finite_inputs_fall_back_safely() {
        assert_eq!(clamp_split(f64::NAN), AI_COMPARE_SPLIT_DEFAULT);
        assert_eq!(
            compute_split_from_drag(100.0, f64::INFINITY, 400.0),
            AI_COMPARE_SPLIT_DEFAULT
        );
        assert_eq!(compute_geometry(0.5, -10.0).split_x, 0.0);
    }
}
