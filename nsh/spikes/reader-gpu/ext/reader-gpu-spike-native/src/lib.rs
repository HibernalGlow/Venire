//! Minimal NSH reader viewport spike. TSX owns the chrome while this crate
//! registers the GPU renderer and owns the current-page signal.

use nsh_core::{JsonValue, prelude::*};
use nsh_gpu::{GpuContext, GpuFrame, GpuRenderer, GpuRegistry};

const PAGE_COUNT: u32 = 12;

#[native_module("reader-gpu-spike-native")]
fn native(registry: &mut Registry) {
    registry.module::<ReaderSession>();
    registry.gpu_renderer("reader-gpu-spike/page", ReaderPageRenderer::new);
}

/// A tiny reader session used to prove that TSX controls can drive Rust-owned
/// reader state and a mounted NSH GPU view.
#[module]
pub struct ReaderSession;

#[module]
impl ReaderSession {
    /// The number of synthetic pages in this spike.
    pub fn page_count() -> u32 {
        PAGE_COUNT
    }

    /// Clamp a requested page to the valid range.
    pub fn clamp_page(page: u32) -> u32 {
        page.clamp(1, PAGE_COUNT)
    }
}

struct ReaderPageRenderer {
    page: u32,
}

impl ReaderPageRenderer {
    fn new() -> Self {
        Self { page: 1 }
    }
}

impl GpuRenderer for ReaderPageRenderer {
    fn prepare(&mut self, _cx: &GpuContext<'_>) {}

    fn set_prop(&mut self, name: &str, value: Option<&JsonValue>) {
        if name == "page" {
            if let Some(page) = value.and_then(JsonValue::as_u64) {
                self.page = ReaderSession::clamp_page(page as u32);
            }
        }
    }

    fn render(&mut self, frame: &mut GpuFrame<'_>) {
        // Distinct page colors make page changes, GPU composition and resize
        // behavior observable without involving a decoder or external texture.
        let hue = (self.page - 1) as f64 / PAGE_COUNT as f64;
        let color = page_color(hue);
        let target = frame.target().clone();
        let attachment = Some(nsh_gpu::wgpu::RenderPassColorAttachment {
            view: &target,
            depth_slice: None,
            resolve_target: None,
            ops: nsh_gpu::wgpu::Operations {
                load: nsh_gpu::wgpu::LoadOp::Clear(color),
                store: nsh_gpu::wgpu::StoreOp::Store,
            },
        });
        let _pass = frame.encoder().begin_render_pass(&nsh_gpu::wgpu::RenderPassDescriptor {
            label: Some("reader-gpu-spike-page"),
            color_attachments: &[attachment],
            depth_stencil_attachment: None,
            timestamp_writes: None,
            occlusion_query_set: None,
            multiview_mask: None,
        });
    }
}

fn page_color(hue: f64) -> nsh_gpu::wgpu::Color {
    // A bounded, page-dependent palette with enough separation to spot a stale
    // texture. Values are test data rather than application theme colors.
    let phase = hue * std::f64::consts::TAU;
    nsh_gpu::wgpu::Color {
        r: 0.18 + 0.48 * (phase.cos() * 0.5 + 0.5),
        g: 0.18 + 0.48 * ((phase - 2.1).cos() * 0.5 + 0.5),
        b: 0.18 + 0.48 * ((phase - 4.2).cos() * 0.5 + 0.5),
        a: 1.0,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn page_range_is_clamped() {
        assert_eq!(ReaderSession::clamp_page(0), 1);
        assert_eq!(ReaderSession::clamp_page(1), 1);
        assert_eq!(ReaderSession::clamp_page(PAGE_COUNT), PAGE_COUNT);
        assert_eq!(ReaderSession::clamp_page(PAGE_COUNT + 1), PAGE_COUNT);
    }

    #[test]
    fn page_palette_changes_between_pages() {
        assert_ne!(page_color(0.0), page_color(0.5));
        assert_eq!(page_color(0.0).a, 1.0);
    }
}
