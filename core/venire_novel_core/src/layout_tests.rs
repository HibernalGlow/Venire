use crate::anchor::Anchor;
use crate::document::Document;
use crate::layout::{self, LayoutCache, MeasureRequest, MeasureResult, Measurer, Viewport};
use crate::parse::parse_str;

/// 等宽假测量器：每行 floor(width / font) 个码元，行高 font * 1.5。
struct Mono {
    lens: Vec<usize>,
    font: f32,
}

impl Mono {
    fn new(doc: &Document, font: f32) -> Self {
        Self {
            lens: doc.blocks.iter().map(|b| b.text.len()).collect(),
            font,
        }
    }
}

impl Measurer for Mono {
    fn measure(&mut self, r: &MeasureRequest) -> MeasureResult {
        let len = self.lens[r.block_index as usize];
        let cpl = ((r.width / self.font).floor() as usize).max(1);
        let breaks: Vec<u32> = (r.display_from as usize..len.max(1))
            .step_by(cpl)
            .map(|d| d as u32)
            .collect();
        let h = self.font * 1.5;
        MeasureResult {
            line_heights: vec![h; breaks.len()],
            height: h * breaks.len() as f32,
            line_breaks: breaks,
        }
    }
}

fn sample() -> Document {
    let para = "春江潮水连海平，海上明月共潮生。滟滟随波千万里，何处春江无月明！";
    let mut s = String::from("[chapter:第一章]\n");
    for i in 0..12 {
        s.push_str(&format!("{i}{para}\n\n"));
    }
    s.push_str("[newpage]\n[pixivimage:123]\n[chapter:第二章]\n");
    for i in 0..6 {
        s.push_str(&format!("{i}{para}\n"));
    }
    parse_str(&s, false)
}

const VP: Viewport = Viewport {
    width: 360.0,
    height: 640.0,
};

fn pages_for(doc: &Document, font: f32, cache: &mut LayoutCache) -> Vec<layout::Page> {
    layout::paginate(
        doc,
        VP,
        font.to_bits() as u64,
        &mut Mono::new(doc, font),
        cache,
    )
}

#[test]
fn pages_cover_source_contiguously() {
    let doc = sample();
    let pages = pages_for(&doc, 20.0, &mut LayoutCache::default());
    assert_eq!(pages[0].start, 0);
    assert_eq!(pages.last().unwrap().end as usize, doc.source.len());
    for w in pages.windows(2) {
        assert_eq!(w[0].end, w[1].start);
        assert!(w[0].start < w[0].end);
    }
}

#[test]
fn anchor_recovers_with_zero_error_after_font_change() {
    let doc = sample();
    let mut cache = LayoutCache::default();
    for off in (0..doc.source.len() as u32).step_by(7) {
        let anchor = Anchor::at(&doc.source, off);
        for font in [14.0, 20.0, 28.0, 40.0] {
            let pages = pages_for(&doc, font, &mut cache);
            let resolved = anchor.resolve(&doc.source);
            assert_eq!(resolved, off, "anchor drift at {off}");
            let p = &pages[layout::page_index_of(&pages, resolved)];
            assert!(
                p.start <= off && (off < p.end || p.end as usize == doc.source.len()),
                "offset {off} font {font}"
            );
        }
    }
}

#[test]
fn newpage_breaks_and_image_takes_whole_page() {
    let doc = sample();
    let pages = pages_for(&doc, 20.0, &mut LayoutCache::default());
    let img = doc
        .blocks
        .iter()
        .position(|b| b.kind == crate::model::BlockKind::Image)
        .unwrap() as u32;
    let page = pages
        .iter()
        .find(|p| p.lines.iter().any(|l| l.block_index == img))
        .unwrap();
    assert_eq!(page.lines.len(), 1);
}

#[test]
fn cache_makes_relayout_incremental() {
    let doc = sample();
    let mut cache = LayoutCache::default();
    let a = pages_for(&doc, 20.0, &mut cache);
    let first = cache.requests;
    assert!(first > 0);
    assert_eq!(pages_for(&doc, 20.0, &mut cache), a);
    assert_eq!(cache.requests, first);
    pages_for(&doc, 28.0, &mut cache);
    assert_eq!(cache.requests, first * 2);
    assert_eq!(
        layout::document_hash(&doc),
        layout::document_hash(&sample())
    );
}

#[test]
fn hostile_measure_results_keep_coverage() {
    struct Bad;
    impl Measurer for Bad {
        fn measure(&mut self, _: &MeasureRequest) -> MeasureResult {
            MeasureResult {
                line_breaks: vec![5, 3, 9999, 2],
                line_heights: vec![f32::NAN, -1.0],
                height: f32::INFINITY,
            }
        }
    }
    let doc = sample();
    let pages = layout::paginate(&doc, VP, 1, &mut Bad, &mut LayoutCache::default());
    assert_eq!(pages.last().unwrap().end as usize, doc.source.len());
    for w in pages.windows(2) {
        assert_eq!(w[0].end, w[1].start);
    }
}

#[test]
fn pagination_snapshot() {
    let doc = sample();
    let pages = pages_for(&doc, 20.0, &mut LayoutCache::default());
    let summary: Vec<String> = pages
        .iter()
        .map(|p| format!("[{}, {}) lines={}", p.start, p.end, p.lines.len()))
        .collect();
    insta::assert_debug_snapshot!(summary);
}
