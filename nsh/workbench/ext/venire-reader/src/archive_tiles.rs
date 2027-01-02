//! GPUI's image atlas uploads each RenderImage in full on first paint.
//! Keep ordinary fitted frames contiguous and split large originals before
//! promotion. Only tiles intersecting the current clip enter the atlas.
use image::RgbaImage;
use rossi_reader_engine::PagePixels;

pub struct Tile {
    pub bgra: RgbaImage,
    // Edges as fractions of the complete, oriented image.
    pub rect: [f32; 4],
}

impl Tile {
    pub fn rotate(self, rotation: u64) -> Self {
        let [l, t, r, b] = self.rect;
        let (bgra, rect) = match rotation {
            90 => (
                image::imageops::rotate90(&self.bgra),
                [1. - b, l, 1. - t, r],
            ),
            180 => (
                image::imageops::rotate180(&self.bgra),
                [1. - r, 1. - b, 1. - l, 1. - t],
            ),
            270 => (
                image::imageops::rotate270(&self.bgra),
                [t, 1. - r, b, 1. - l],
            ),
            _ => return self,
        };
        Self { bgra, rect }
    }
}

pub(super) fn split(pixels: PagePixels) -> Option<Vec<Tile>> {
    let (w, h) = (pixels.width, pixels.height);
    if w == 0 || h == 0 || pixels.rgba.len() as u64 != u64::from(w) * u64::from(h) * 4 {
        return None;
    }
    if pixels.rgba.len() <= super::AHEAD_BYTES && w.max(h) <= 8192 {
        let mut data = pixels.rgba;
        for p in data.as_chunks_mut::<4>().0 {
            let [r, g, b, a] = *p;
            *p = [b, g, r, a];
        }
        return Some(vec![Tile {
            bgra: RgbaImage::from_raw(w, h, data)?,
            rect: [0., 0., 1., 1.],
        }]);
    }
    Some(partition(w, h, &pixels.rgba, 1024))
}

pub(super) fn from_bgra(w: u32, h: u32, edge: u32, tiles: Vec<Vec<u8>>) -> Option<Vec<Tile>> {
    let cols = w.div_ceil(edge);
    if tiles.len() != (cols * h.div_ceil(edge)) as usize {
        return None;
    }
    tiles
        .into_iter()
        .enumerate()
        .map(|(i, bytes)| {
            let (x, y) = (i as u32 % cols * edge, i as u32 / cols * edge);
            let (tw, th) = ((w - x).min(edge), (h - y).min(edge));
            let fx = |n: u32| n as f32 / w as f32;
            let fy = |n: u32| n as f32 / h as f32;
            Some(Tile {
                bgra: RgbaImage::from_raw(tw, th, bytes)?,
                rect: [fx(x), fy(y), fx(x + tw), fy(y + th)],
            })
        })
        .collect()
}

fn partition(w: u32, h: u32, rgba: &[u8], edge: u32) -> Vec<Tile> {
    let mut tiles = Vec::new();
    let fx = |x: u32| x as f32 / w as f32;
    let fy = |y: u32| y as f32 / h as f32;
    for y in (0..h).step_by(edge as usize) {
        for x in (0..w).step_by(edge as usize) {
            let (tw, th) = ((w - x).min(edge), (h - y).min(edge));
            let mut bgra = RgbaImage::new(tw, th);
            for (dy, line) in bgra.chunks_exact_mut(tw as usize * 4).enumerate() {
                let start = ((y as usize + dy) * w as usize + x as usize) * 4;
                let src = &rgba[start..start + line.len()];
                for (p, q) in line
                    .as_chunks_mut::<4>()
                    .0
                    .iter_mut()
                    .zip(src.as_chunks::<4>().0)
                {
                    *p = [q[2], q[1], q[0], q[3]];
                }
            }
            tiles.push(Tile {
                bgra,
                rect: [fx(x), fy(y), fx(x + tw), fy(y + th)],
            });
        }
    }
    tiles
}

#[test]
fn archive_tiles_reassemble_odd_edges_after_each_turn() {
    let src = RgbaImage::from_fn(7, 5, |x, y| image::Rgba([x as u8, y as u8, 77, 255]));
    for angle in [0, 90, 180, 270] {
        let (w, h) = if angle % 180 == 0 { (7, 5) } else { (5, 7) };
        let mut dst = RgbaImage::new(w, h);
        let packed = partition(7, 5, src.as_raw(), 3)
            .into_iter()
            .map(|tile| tile.bgra.into_raw())
            .collect();
        for tile in from_bgra(7, 5, 3, packed).unwrap() {
            let tile = tile.rotate(angle);
            let [l, t, r, b] = tile.rect;
            let x = |a: f32| (a * w as f32).round() as u32;
            let y = |a: f32| (a * h as f32).round() as u32;
            assert_eq!((x(r) - x(l), y(b) - y(t)), tile.bgra.dimensions());
            image::imageops::replace(&mut dst, &tile.bgra, x(l).into(), y(t).into());
        }
        for (x, y, p) in dst.enumerate_pixels() {
            let (sx, sy) = match angle {
                90 => (y, 4 - x),
                180 => (6 - x, 4 - y),
                270 => (6 - y, x),
                _ => (x, y),
            };
            assert_eq!(p.0, [77, sy as u8, sx as u8, 255]);
        }
    }
}

#[test]
fn archive_tiles_split_swaps_rb_for_contiguous_frames() {
    let w = 4u32;
    let h = 2u32;
    let mut rgba = Vec::with_capacity((w * h * 4) as usize);
    for i in 0..(w * h) {
        rgba.extend_from_slice(&[i as u8, 100, 200 + i as u8, 255]);
    }
    let tiles = split(PagePixels {
        width: w,
        height: h,
        rgba,
    })
    .unwrap();
    assert_eq!(tiles.len(), 1);
    assert_eq!(tiles[0].rect, [0., 0., 1., 1.]);
    let raw = tiles[0].bgra.as_raw();
    for i in 0..(w * h) as usize {
        let base = i * 4;
        assert_eq!(&raw[base..base + 4], &[200 + i as u8, 100, i as u8, 255]);
    }
}
