//! CBZ-backed NSH reader probe. TSX owns the controls while Wulfperl owns
//! archive ordering/decoding and the Rust GPU renderer owns the page texture.

use std::path::PathBuf;

use nsh_core::{JsonValue, prelude::*};
use nsh_gpu::{GpuContext, GpuFrame, GpuRenderer, GpuRegistry};
use wulfperl::rosier_adapter::{MediaPage, MediaSource, RosierMediaBackend, decode_page_pixels};

const CBZ_PATH: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/../../fixtures/demo.cbz");

#[native_module("reader-gpu-spike-native")]
fn native(registry: &mut Registry) {
    registry.module::<ReaderSession>();
    registry.gpu_renderer("reader-gpu-spike/page", ReaderPageRenderer::new);
}

/// A small synchronous control surface over the Rust-owned local source.
#[module]
pub struct ReaderSession;

#[module]
impl ReaderSession {
    /// The number of pages in the checked-in CBZ fixture, or zero on open error.
    pub fn page_count() -> u32 {
        open_fixture().map_or(0, |(_, _, pages)| pages.len() as u32)
    }

    /// Clamp a requested one-based page to the fixture's available pages.
    pub fn clamp_page(page: u32) -> u32 {
        page.clamp(1, Self::page_count().max(1))
    }

    /// Report the ordered page name for the visible status line.
    pub fn page_name(page: u32) -> String {
        open_fixture()
            .ok()
            .and_then(|(_, _, pages)| pages.get(page.saturating_sub(1) as usize).cloned())
            .map_or_else(|| "CBZ unavailable".to_owned(), |entry| entry.display_name)
    }
}

fn open_fixture() -> anyhow::Result<(RosierMediaBackend, MediaSource, Vec<MediaPage>)> {
    let backend = RosierMediaBackend::new();
    let source = MediaSource::from_path(PathBuf::from(CBZ_PATH));
    let pages = backend.list_pages(&source).map_err(|error| anyhow::anyhow!(error.to_string()))?;
    Ok((backend, source, pages))
}

struct ReaderPageRenderer {
    page: u32,
    backend: RosierMediaBackend,
    source: MediaSource,
    pages: Vec<MediaPage>,
    pixels: Option<wulfperl::decode::PagePixels>,
    uploaded_page: Option<u32>,
    pipeline: Option<nsh_gpu::wgpu::RenderPipeline>,
    sampler: Option<nsh_gpu::wgpu::Sampler>,
    bind_group_layout: Option<nsh_gpu::wgpu::BindGroupLayout>,
    bind_group: Option<nsh_gpu::wgpu::BindGroup>,
    texture: Option<nsh_gpu::wgpu::Texture>,
    decode_error: bool,
}

impl ReaderPageRenderer {
    fn new() -> Self {
        let (backend, source, pages) = open_fixture().expect("reader GPU spike CBZ fixture must open");
        let pixels = decode_page_pixels(&backend, &source, &pages[0], Some(1024)).ok();
        Self {
            page: 1,
            backend,
            source,
            pages,
            pixels,
            uploaded_page: None,
            pipeline: None,
            sampler: None,
            bind_group_layout: None,
            bind_group: None,
            texture: None,
            decode_error: false,
        }
    }

    fn decode_selected_page(&mut self) {
        let Some(index) = self.page.checked_sub(1).map(|page| page as usize) else {
            self.pixels = None;
            self.decode_error = true;
            return;
        };
        let Some(page) = self.pages.get(index) else {
            self.pixels = None;
            self.decode_error = true;
            self.uploaded_page = None;
            return;
        };
        match decode_page_pixels(&self.backend, &self.source, page, Some(1024)) {
            Ok(pixels) => {
                self.pixels = Some(pixels);
                self.decode_error = false;
            }
            Err(_) => {
                self.pixels = None;
                self.decode_error = true;
            }
        }
        self.uploaded_page = None;
    }
}

impl GpuRenderer for ReaderPageRenderer {
    fn prepare(&mut self, cx: &GpuContext<'_>) {
        let device = cx.device();
        let shader = device.create_shader_module(nsh_gpu::wgpu::ShaderModuleDescriptor {
            label: Some("reader-gpu-spike-texture-shader"),
            source: nsh_gpu::wgpu::ShaderSource::Wgsl(
                r#"
                struct VertexOut {
                    @builtin(position) position: vec4<f32>,
                    @location(0) uv: vec2<f32>,
                };

                @vertex
                fn vs(@builtin(vertex_index) index: u32) -> VertexOut {
                    var positions = array<vec2<f32>, 6>(
                        vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
                        vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
                    );
                    var uvs = array<vec2<f32>, 6>(
                        vec2<f32>(0.0, 1.0), vec2<f32>(1.0, 1.0), vec2<f32>(1.0, 0.0),
                        vec2<f32>(0.0, 1.0), vec2<f32>(1.0, 0.0), vec2<f32>(0.0, 0.0)
                    );
                    var out: VertexOut;
                    out.position = vec4<f32>(positions[index], 0.0, 1.0);
                    out.uv = uvs[index];
                    return out;
                }

                @group(0) @binding(0) var page_texture: texture_2d<f32>;
                @group(0) @binding(1) var page_sampler: sampler;

                @fragment
                fn fs(input: VertexOut) -> @location(0) vec4<f32> {
                    return textureSample(page_texture, page_sampler, input.uv);
                }
                "#
                .into(),
            ),
        });
        let bind_group_layout = device.create_bind_group_layout(&nsh_gpu::wgpu::BindGroupLayoutDescriptor {
            label: Some("reader-gpu-spike-page-layout"),
            entries: &[
                nsh_gpu::wgpu::BindGroupLayoutEntry {
                    binding: 0,
                    visibility: nsh_gpu::wgpu::ShaderStages::FRAGMENT,
                    ty: nsh_gpu::wgpu::BindingType::Texture {
                        sample_type: nsh_gpu::wgpu::TextureSampleType::Float { filterable: true },
                        view_dimension: nsh_gpu::wgpu::TextureViewDimension::D2,
                        multisampled: false,
                    },
                    count: None,
                },
                nsh_gpu::wgpu::BindGroupLayoutEntry {
                    binding: 1,
                    visibility: nsh_gpu::wgpu::ShaderStages::FRAGMENT,
                    ty: nsh_gpu::wgpu::BindingType::Sampler(nsh_gpu::wgpu::SamplerBindingType::Filtering),
                    count: None,
                },
            ],
        });
        let pipeline_layout = device.create_pipeline_layout(&nsh_gpu::wgpu::PipelineLayoutDescriptor {
            label: Some("reader-gpu-spike-page-pipeline-layout"),
            bind_group_layouts: &[Some(&bind_group_layout)],
            immediate_size: 0,
        });
        self.pipeline = Some(device.create_render_pipeline(&nsh_gpu::wgpu::RenderPipelineDescriptor {
            label: Some("reader-gpu-spike-page-pipeline"),
            layout: Some(&pipeline_layout),
            vertex: nsh_gpu::wgpu::VertexState {
                module: &shader,
                entry_point: Some("vs"),
                buffers: &[],
                compilation_options: Default::default(),
            },
            fragment: Some(nsh_gpu::wgpu::FragmentState {
                module: &shader,
                entry_point: Some("fs"),
                targets: &[Some(nsh_gpu::wgpu::ColorTargetState {
                    format: nsh_gpu::wgpu::TextureFormat::Rgba8Unorm,
                    blend: None,
                    write_mask: nsh_gpu::wgpu::ColorWrites::ALL,
                })],
                compilation_options: Default::default(),
            }),
            primitive: Default::default(),
            depth_stencil: None,
            multisample: Default::default(),
            multiview_mask: None,
            cache: None,
        }));
        self.sampler = Some(device.create_sampler(&nsh_gpu::wgpu::SamplerDescriptor {
            label: Some("reader-gpu-spike-page-sampler"),
            mag_filter: nsh_gpu::wgpu::FilterMode::Linear,
            min_filter: nsh_gpu::wgpu::FilterMode::Linear,
            ..Default::default()
        }));
        self.bind_group_layout = Some(bind_group_layout);
    }

    fn set_prop(&mut self, name: &str, value: Option<&JsonValue>) {
        if name == "page" {
            if let Some(page) = value.and_then(JsonValue::as_u64) {
                let count = self.pages.len().max(1) as u32;
                let next_page = (page as u32).clamp(1, count);
                if next_page != self.page {
                    self.page = next_page;
                    self.decode_selected_page();
                }
            }
        }
    }

    fn render(&mut self, frame: &mut GpuFrame<'_>) {
        let Some(pixels) = self.pixels.as_ref() else {
            self.decode_error = true;
            return;
        };
        if self.uploaded_page != Some(self.page) {
            let texture = frame.device().create_texture(&nsh_gpu::wgpu::TextureDescriptor {
                label: Some("reader-gpu-spike-decoded-cbz-page"),
                size: nsh_gpu::wgpu::Extent3d {
                    width: pixels.width,
                    height: pixels.height,
                    depth_or_array_layers: 1,
                },
                mip_level_count: 1,
                sample_count: 1,
                dimension: nsh_gpu::wgpu::TextureDimension::D2,
                format: nsh_gpu::wgpu::TextureFormat::Rgba8Unorm,
                usage: nsh_gpu::wgpu::TextureUsages::TEXTURE_BINDING | nsh_gpu::wgpu::TextureUsages::COPY_DST,
                view_formats: &[],
            });
            frame.queue().write_texture(
                nsh_gpu::wgpu::TexelCopyTextureInfo {
                    texture: &texture,
                    mip_level: 0,
                    origin: nsh_gpu::wgpu::Origin3d::ZERO,
                    aspect: nsh_gpu::wgpu::TextureAspect::All,
                },
                &pixels.rgba,
                nsh_gpu::wgpu::TexelCopyBufferLayout {
                    offset: 0,
                    bytes_per_row: Some(pixels.width * 4),
                    rows_per_image: Some(pixels.height),
                },
                nsh_gpu::wgpu::Extent3d {
                    width: pixels.width,
                    height: pixels.height,
                    depth_or_array_layers: 1,
                },
            );
            let view = texture.create_view(&Default::default());
            let layout = self.bind_group_layout.as_ref().expect("renderer prepared");
            let sampler = self.sampler.as_ref().expect("renderer prepared");
            self.bind_group = Some(frame.device().create_bind_group(&nsh_gpu::wgpu::BindGroupDescriptor {
                label: Some("reader-gpu-spike-page-bind-group"),
                layout,
                entries: &[
                    nsh_gpu::wgpu::BindGroupEntry { binding: 0, resource: nsh_gpu::wgpu::BindingResource::TextureView(&view) },
                    nsh_gpu::wgpu::BindGroupEntry { binding: 1, resource: nsh_gpu::wgpu::BindingResource::Sampler(sampler) },
                ],
            }));
            self.texture = Some(texture);
            self.uploaded_page = Some(self.page);
        }
        let target = frame.target().clone();
        let attachment = Some(nsh_gpu::wgpu::RenderPassColorAttachment {
            view: &target,
            depth_slice: None,
            resolve_target: None,
            ops: nsh_gpu::wgpu::Operations {
                load: nsh_gpu::wgpu::LoadOp::Clear(nsh_gpu::wgpu::Color::BLACK),
                store: nsh_gpu::wgpu::StoreOp::Store,
            },
        });
        let mut pass = frame.encoder().begin_render_pass(&nsh_gpu::wgpu::RenderPassDescriptor {
            label: Some("reader-gpu-spike-texture-pass"),
            color_attachments: &[attachment],
            depth_stencil_attachment: None,
            timestamp_writes: None,
            occlusion_query_set: None,
            multiview_mask: None,
        });
        pass.set_pipeline(self.pipeline.as_ref().expect("renderer prepared"));
        pass.set_bind_group(0, self.bind_group.as_ref().expect("page texture uploaded"), &[]);
        pass.draw(0..6, 0..1);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn opens_real_cbz_in_natural_page_order_and_decodes_distinct_pages() {
        let (backend, source, pages) = open_fixture().expect("checked-in CBZ opens");
        assert_eq!(pages.len(), 2);
        assert_eq!(pages[0].member_name, "pages/001.png");
        assert_eq!(pages[1].member_name, "pages/002.png");

        let first = decode_page_pixels(&backend, &source, &pages[0], Some(1024)).unwrap();
        let second = decode_page_pixels(&backend, &source, &pages[1], Some(1024)).unwrap();
        assert_eq!((first.width, first.height), (128, 192));
        assert_eq!((second.width, second.height), (128, 192));
        assert_ne!(first.rgba, second.rgba);
    }

    #[test]
    fn navigation_clamps_to_real_archive_pages() {
        assert_eq!(ReaderSession::clamp_page(0), 1);
        assert_eq!(ReaderSession::clamp_page(1), 1);
        assert_eq!(ReaderSession::clamp_page(2), 2);
        assert_eq!(ReaderSession::clamp_page(3), 2);
    }
}
