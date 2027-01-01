//! Reader engine upscale gate policy.
//!
//! Per latest OpenSpec (`add-reader-force-upscale-and-quick-settings`), when
//! `force = true` the gate bypasses the 1.1x display-gain threshold, 48MP output
//! pixel cap, resolution threshold, and conditional skip rules, while keeping
//! invalid-dimension protection (`<= 0`).
pub use policy::MAX_UPSCALE_OUTPUT_PIXELS;
use rossi_reader_engine::enhance as policy;
pub use venire_state_core::reader_enhancement::*;

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum UpscaleGateDecision {
    Run { scale: u8, out_w: u32, out_h: u32 },
    Skip(&'static str),
}

/// Evaluates whether a page of `(src_w, src_h)` should be upscaled for a
/// presentation target `(dst_w, dst_h)` under the configured `scale` factor.
pub fn evaluate_upscale_gate(
    src_w: u32,
    src_h: u32,
    dst_w: u32,
    dst_h: u32,
    scale: u8,
    force: bool,
) -> UpscaleGateDecision {
    let scale = scale.clamp(2, 4);
    let decision =
        policy::evaluate_upscale_gate(src_w, src_h, dst_w, dst_h, u32::from(scale), force);
    match decision.decision {
        policy::UpscaleGateDecision::Run => UpscaleGateDecision::Run {
            scale,
            out_w: src_w * u32::from(scale),
            out_h: src_h * u32::from(scale),
        },
        policy::UpscaleGateDecision::SkipInvalidDimensions => {
            UpscaleGateDecision::Skip("empty_source")
        }
        policy::UpscaleGateDecision::SkipInsufficientDisplayGain => {
            UpscaleGateDecision::Skip("already_high_res")
        }
        policy::UpscaleGateDecision::SkipOutputExceedsPixelCap => {
            UpscaleGateDecision::Skip("exceeds_48mp_cap")
        }
    }
}

/// Evaluates display gain, the 48MP hard cap, and Rossi's conditional
/// resolution threshold (`src_w >= max_w` skips unless `force` is enabled).
#[allow(clippy::too_many_arguments)]
pub fn evaluate_upscale_policy_gate(
    src_w: u32,
    src_h: u32,
    dst_w: u32,
    dst_h: u32,
    scale: u8,
    force: bool,
    threshold_max_width: Option<u32>,
    conditional_enabled: bool,
) -> UpscaleGateDecision {
    let decision = evaluate_upscale_gate(src_w, src_h, dst_w, dst_h, scale, force);
    if matches!(decision, UpscaleGateDecision::Run { .. })
        && !force
        && conditional_enabled
        && let Some(max_w) = threshold_max_width
        && src_w >= max_w
    {
        return UpscaleGateDecision::Skip("exceeds_resolution_threshold");
    }
    decision
}

/// Rossi pads both axes to the content tile before allocating the canvas.
pub fn native_canvas_fits(model: CoreMlVariant, w: u32, h: u32) -> bool {
    let tile = (model.block - 2 * model.shrink) as u64;
    let tiles = u64::from(w).div_ceil(tile) * u64::from(h).div_ceil(tile);
    tiles <= MAX_UPSCALE_OUTPUT_PIXELS / (tile * u64::from(model.scale)).pow(2)
}

pub fn supported_here(id: &str) -> bool {
    is_supported_model(id) && (cfg!(target_os = "macos") || coreml_variant(id).is_none())
}

pub fn initial_state() -> UpscaleState {
    if cfg!(target_os = "macos") {
        let variant = COREML_VARIANTS[0];
        UpscaleState {
            model_id: variant.id.into(),
            scale: variant.scale,
            ..Default::default()
        }
    } else {
        UpscaleState::default()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn gate_skips_high_res_unless_forced_and_enforces_48mp_only_when_unforced() {
        assert_eq!(
            evaluate_upscale_gate(0, 1000, 1280, 800, 4, true),
            UpscaleGateDecision::Skip("empty_source")
        );
        assert_eq!(
            evaluate_upscale_gate(2000, 3000, 1280, 800, 4, false),
            UpscaleGateDecision::Skip("already_high_res")
        );
        assert_eq!(
            evaluate_upscale_gate(1000, 1000, 1280, 800, 4, true),
            UpscaleGateDecision::Run {
                scale: 4,
                out_w: 4000,
                out_h: 4000
            }
        );
        assert_eq!(
            evaluate_upscale_gate(3000, 3000, 4000, 4000, 4, false),
            UpscaleGateDecision::Skip("exceeds_48mp_cap")
        );
        assert_eq!(
            evaluate_upscale_gate(3000, 3000, 4000, 4000, 4, true),
            UpscaleGateDecision::Run {
                scale: 4,
                out_w: 12000,
                out_h: 12000
            }
        );
    }

    #[test]
    fn policy_gate_enforces_conditional_threshold_unless_forced() {
        assert_eq!(
            evaluate_upscale_policy_gate(800, 1200, 1600, 2400, 2, false, Some(720), true),
            UpscaleGateDecision::Skip("exceeds_resolution_threshold")
        );
        assert_eq!(
            evaluate_upscale_policy_gate(719, 1080, 1438, 2160, 2, false, Some(720), true),
            UpscaleGateDecision::Run {
                scale: 2,
                out_w: 1438,
                out_h: 2160,
            }
        );
        assert_eq!(
            evaluate_upscale_policy_gate(800, 1200, 1600, 2400, 2, false, Some(720), false),
            UpscaleGateDecision::Run {
                scale: 2,
                out_w: 1600,
                out_h: 2400,
            }
        );
        assert_eq!(
            evaluate_upscale_policy_gate(800, 1200, 1600, 2400, 2, true, Some(720), true),
            UpscaleGateDecision::Run {
                scale: 2,
                out_w: 1600,
                out_h: 2400,
            }
        );
        assert_eq!(
            evaluate_upscale_policy_gate(2000, 3000, 4000, 6000, 2, false, None, true),
            UpscaleGateDecision::Run {
                scale: 2,
                out_w: 4000,
                out_h: 6000,
            }
        );
    }
}
