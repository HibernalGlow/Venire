use nsh_gpu::{GpuFrame, wgpu::*};
use rossi_reader_engine::{
    FrameSet, PagePixels,
    layout::{Rect, anti_bleed_pad},
};
use std::sync::Arc;

const BYTES: u32 = 8 * 1024 * 1024;
const RING: usize = 3;

pub struct Gpu {
    format: TextureFormat,
    pipeline: RenderPipeline,
    sampler: Sampler,
    ring: [Buffer; RING],
    cursor: usize,
}

impl Gpu {
    pub fn compatible(&self, f: &GpuFrame) -> bool {
        self.format == f.format()
    }
    pub fn new(f: &GpuFrame) -> Self {
        let d = f.device();
        let shader=d.create_shader_module(ShaderModuleDescriptor{label:Some("Reader"),source:ShaderSource::Wgsl(r#"
        struct Vertex { @builtin(position) pos: vec4f, @location(0) uv: vec2f, @location(1) opacity:f32 }
        @vertex fn vs(@location(0) v:vec4f,@location(1) a:f32)->Vertex {
            return Vertex(vec4f(v.xy,0,1),v.zw,a);
        }
        @group(0) @binding(0) var tex:texture_2d<f32>;
        @group(0) @binding(1) var s:sampler;
        @fragment fn fs(i:Vertex)->@location(0) vec4f {
            let c=textureSample(tex,s,i.uv);
            return vec4f(c.rgb,c.a*i.opacity);
        }
    "#.into())});
        let format = f.format();
        let pipeline = d.create_render_pipeline(&RenderPipelineDescriptor {
            label: Some("Reader"),
            layout: None,
            vertex: VertexState {
                module: &shader,
                entry_point: Some("vs"),
                buffers: &[Some(VertexBufferLayout {
                    array_stride: 20,
                    step_mode: VertexStepMode::Vertex,
                    attributes: &vertex_attr_array![0=>Float32x4,1=>Float32],
                })],
                compilation_options: Default::default(),
            },
            fragment: Some(FragmentState {
                module: &shader,
                entry_point: Some("fs"),
                targets: &[Some(ColorTargetState {
                    format,
                    blend: Some(BlendState::ALPHA_BLENDING),
                    write_mask: ColorWrites::ALL,
                })],
                compilation_options: Default::default(),
            }),
            primitive: Default::default(),
            depth_stencil: None,
            multisample: Default::default(),
            multiview_mask: None,
            cache: None,
        });
        let sampler = d.create_sampler(&SamplerDescriptor {
            mag_filter: FilterMode::Nearest,
            min_filter: FilterMode::Linear,
            ..Default::default()
        });
        let ring = std::array::from_fn(|_| {
            d.create_buffer(&BufferDescriptor {
                label: Some("Reader upload"),
                size: BYTES as u64,
                usage: BufferUsages::COPY_SRC | BufferUsages::COPY_DST,
                mapped_at_creation: false,
            })
        });
        Self {
            pipeline,
            sampler,
            format,
            ring,
            cursor: 0,
        }
    }

    // Each staging slot can be written only once before queue submission.
    pub fn upload_frame(&mut self, f: &mut GpuFrame, p: &mut Pending) -> bool {
        let started = std::time::Instant::now();
        for _ in 0..RING {
            let before = self.cursor;
            if self.step(f, p) {
                return true;
            }
            if self.cursor == before || started.elapsed() >= std::time::Duration::from_millis(3) {
                break;
            }
        }
        false
    }

    pub fn step(&mut self, f: &mut GpuFrame, p: &mut Pending) -> bool {
        let Some(layer) = p.layers.last_mut() else {
            return true;
        };
        let px = &layer.pixels;
        let tile = *layer.tiles.last().unwrap();
        let [x, y, w, h] = tile.pixels;
        let tex = p.texture.get_or_insert_with(|| {
            f.device().create_texture(&TextureDescriptor {
                label: Some("Reader page tile"),
                size: Extent3d {
                    width: w,
                    height: h,
                    depth_or_array_layers: 1,
                },
                mip_level_count: 1,
                sample_count: 1,
                dimension: TextureDimension::D2,
                format: if self.format.is_srgb() {
                    TextureFormat::Rgba8UnormSrgb
                } else {
                    TextureFormat::Rgba8Unorm
                },
                usage: TextureUsages::COPY_DST | TextureUsages::TEXTURE_BINDING,
                view_formats: &[],
            })
        });
        let pitch = (w * 4).next_multiple_of(COPY_BYTES_PER_ROW_ALIGNMENT);
        let rows = (BYTES / pitch).min(h - p.row);
        let buffer = &self.ring[self.cursor];
        self.cursor = (self.cursor + 1) % RING;
        let bytes = (pitch * rows) as u64;
        let Some(mut mapped) =
            f.queue()
                .write_buffer_with(buffer, 0, BufferSize::new(bytes).unwrap())
        else {
            return false;
        };
        for i in 0..rows as usize {
            let start = (((y + p.row) as usize + i) * px.width as usize + x as usize) * 4;
            let offset = i * pitch as usize;
            mapped
                .slice(offset..offset + w as usize * 4)
                .copy_from_slice(&px.rgba[start..start + w as usize * 4]);
        }
        drop(mapped);
        f.encoder().copy_buffer_to_texture(
            TexelCopyBufferInfo {
                buffer,
                layout: TexelCopyBufferLayout {
                    offset: 0,
                    bytes_per_row: Some(pitch),
                    rows_per_image: Some(rows),
                },
            },
            TexelCopyTextureInfo {
                texture: tex,
                mip_level: 0,
                aspect: TextureAspect::All,
                origin: Origin3d {
                    x: 0,
                    y: p.row,
                    z: 0,
                },
            },
            Extent3d {
                width: w,
                height: rows,
                depth_or_array_layers: 1,
            },
        );
        p.row += rows;
        if p.row == h {
            let view = tex.create_view(&Default::default());
            let group = f.device().create_bind_group(&BindGroupDescriptor {
                label: Some("Reader image"),
                layout: &self.pipeline.get_bind_group_layout(0),
                entries: &[
                    BindGroupEntry {
                        binding: 0,
                        resource: BindingResource::TextureView(&view),
                    },
                    BindGroupEntry {
                        binding: 1,
                        resource: BindingResource::Sampler(&self.sampler),
                    },
                ],
            });
            p.image.tiles.push((tile, group));
            p.image.bytes += w as u64 * h as u64 * 4;
            p.texture = None;
            p.row = 0;
            layer.tiles.pop();
            if layer.tiles.is_empty() {
                p.layers.pop();
            }
        }
        p.layers.is_empty()
    }

    pub fn draw(&self, f: &mut GpuFrame, draws: &[Draw]) {
        let (w, h) = (f.width(), f.height());
        let mut vertices = Vec::<[f32; 5]>::new();
        let mut groups = vec![];
        for draw in draws {
            let clip = draw.clip;
            let x = clip.x.max(0.) as u32;
            let y = clip.y.max(0.) as u32;
            let r = ((clip.x + clip.width) as u32).min(w);
            let b = ((clip.y + clip.height) as u32).min(h);
            if r <= x || b <= y {
                continue;
            }
            for (tile, group) in &draw.image.tiles {
                let [x0, y0, x1, y1] = tile.rect;
                let [u, v, s, t] = tile.uv;
                for (a, b, c, d) in [
                    (x0, y0, u, v),
                    (x1, y0, s, v),
                    (x0, y1, u, t),
                    (x0, y1, u, t),
                    (x1, y0, s, v),
                    (x1, y1, s, t),
                ] {
                    let (a, b) = rotate(a, b, draw.turn);
                    let dx = draw.rect.x + a * draw.rect.width;
                    let dy = draw.rect.y + b * draw.rect.height;
                    vertices.push([
                        2. * dx / w as f32 - 1.,
                        1. - 2. * dy / h as f32,
                        c,
                        d,
                        draw.alpha,
                    ]);
                }
                groups.push((group, (x, y, r - x, b - y)));
            }
        }
        use util::DeviceExt;
        let buffer = (!vertices.is_empty()).then(|| {
            f.device().create_buffer_init(&util::BufferInitDescriptor {
                label: Some("Reader quads"),
                contents: bytemuck::cast_slice(&vertices),
                usage: BufferUsages::VERTEX,
            })
        });
        let target = f.target().clone();
        let mut pass = f.encoder().begin_render_pass(&RenderPassDescriptor {
            label: Some("Reader composition"),
            color_attachments: &[Some(RenderPassColorAttachment {
                view: &target,
                depth_slice: None,
                resolve_target: None,
                ops: Operations {
                    load: LoadOp::Clear(Color::TRANSPARENT),
                    store: StoreOp::Store,
                },
            })],
            ..Default::default()
        });
        if let Some(buffer) = buffer {
            pass.set_pipeline(&self.pipeline);
            pass.set_vertex_buffer(0, buffer.slice(..));
            for (i, (group, (x, y, w, h))) in groups.into_iter().enumerate() {
                pass.set_scissor_rect(x, y, w, h);
                pass.set_bind_group(0, group, &[]);
                pass.draw((i as u32 * 6)..(i as u32 * 6 + 6), 0..1);
            }
        }
    }
}

pub fn rotate(x: f32, y: f32, turn: u8) -> (f32, f32) {
    match turn % 4 {
        1 => (1. - y, x),
        2 => (1. - x, 1. - y),
        3 => (y, 1. - x),
        _ => (x, y),
    }
}

pub struct Draw<'a> {
    pub image: &'a Image,
    pub rect: Rect,
    pub clip: Rect,
    pub turn: u8,
    pub alpha: f32,
}
pub struct Image {
    tiles: Vec<(Tile, BindGroup)>,
    pub bytes: u64,
}
#[derive(Clone, Copy)]
struct Tile {
    pixels: [u32; 4],
    rect: [f32; 4],
    uv: [f32; 4],
}
struct Layer {
    pixels: Arc<PagePixels>,
    tiles: Vec<Tile>,
}
pub struct Pending {
    layers: Vec<Layer>,
    texture: Option<Texture>,
    row: u32,
    pub image: Image,
}
impl Pending {
    pub fn new(frame: FrameSet, limit: u32) -> Self {
        let mut layers = vec![];
        if let Some(detail) = frame.detail {
            layers.push(Layer::new(detail.pixels, detail.rect, limit))
        }
        layers.push(Layer::new(frame.base, [0., 0., 1., 1.], limit));
        Self {
            layers,
            texture: None,
            row: 0,
            image: Image {
                tiles: vec![],
                bytes: 0,
            },
        }
    }
}

impl Layer {
    fn new(pixels: Arc<PagePixels>, [l, t, r, b]: [f32; 4], limit: u32) -> Self {
        let (w, h) = (pixels.width, pixels.height);
        // Convert Rosier screen padding back to source texels for a bilinear gutter.
        // Each quad covers only its interior. Its texture overlaps its neighbours.
        let pad = anti_bleed_pad(w as f32, w).max(anti_bleed_pad(h as f32, h)) as u32;
        let stride = limit - 2 * pad;
        let mut tiles = vec![];
        let fx = |x: u32| l + (r - l) * x as f32 / w as f32;
        let fy = |y: u32| t + (b - t) * y as f32 / h as f32;
        for y in (0..h).step_by(stride as usize) {
            for x in (0..w).step_by(stride as usize) {
                let (x1, y1) = ((x + stride).min(w), (y + stride).min(h));
                let (sx, sy) = (x.saturating_sub(pad), y.saturating_sub(pad));
                let (tw, th) = ((x1 + pad).min(w) - sx, (y1 + pad).min(h) - sy);
                let u = |a: u32| (a - sx) as f32 / tw as f32;
                let v = |a: u32| (a - sy) as f32 / th as f32;
                tiles.push(Tile {
                    pixels: [sx, sy, tw, th],
                    rect: [fx(x), fy(y), fx(x1), fy(y1)],
                    uv: [u(x), v(y), u(x1), v(y1)],
                });
            }
        }
        Self { pixels, tiles }
    }
}
