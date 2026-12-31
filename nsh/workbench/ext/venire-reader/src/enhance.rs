//! Reader engine policy with a hard host allocation limit, including force mode.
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
    if force && decision.output_pixels > MAX_UPSCALE_OUTPUT_PIXELS {
        return UpscaleGateDecision::Skip("exceeds_48mp_cap");
    }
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

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn gate_skips_high_res_unless_forced_and_enforces_48mp_cap() {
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
            evaluate_upscale_gate(3000, 3000, 4000, 4000, 4, true),
            UpscaleGateDecision::Skip("exceeds_48mp_cap")
        );
    }
}
