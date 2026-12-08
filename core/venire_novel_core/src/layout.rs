//! 分页/连续布局逻辑（ADR-0025 §2.2）。
//! Rust 不做字形塑形：经增量测量协议向宿主索取行切点与行高，再决定分页切点、
//! 孤行与图片整页规则。所有位置均为源文本 UTF-16 码元偏移。

use std::collections::HashMap;

use serde::{Deserialize, Serialize};

use crate::document::Document;
use crate::model::{Block, BlockKind, U16Off};

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct MeasureRequest {
    pub block_index: u32,
    pub display_from: u32,
    pub width: f32,
    pub style_key: u64,
}

/// `line_breaks[i]` 为第 i 行起点的显示偏移（首项 = `display_from`），
/// `line_heights[i]` 为该行高度；`height` 为块总高（无行时使用）。
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct MeasureResult {
    pub line_breaks: Vec<u32>,
    pub line_heights: Vec<f32>,
    pub height: f32,
}

/// 宿主测量回调：Flutter `ui.Paragraph` / Compose `TextMeasurer` / 未来 `cosmic-text`。
pub trait Measurer {
    fn measure(&mut self, req: &MeasureRequest) -> MeasureResult;
}

#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize)]
pub struct Viewport {
    pub width: f32,
    pub height: f32,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Line {
    pub block_index: u32,
    pub start: U16Off,
    pub end: U16Off,
    pub height: f32,
}

/// 页覆盖源区间 `[start, end)`；相邻页首尾相接，覆盖整个源文本。
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Page {
    pub start: U16Off,
    pub end: U16Off,
    pub lines: Vec<Line>,
}

/// 稳定哈希（FNV-1a 64）：跨进程、跨 Rust 版本一致，可作磁盘缓存键。
pub fn fnv1a(bytes: impl IntoIterator<Item = u8>) -> u64 {
    let mut h: u64 = 0xcbf2_9ce4_8422_2325;
    for b in bytes {
        h ^= b as u64;
        h = h.wrapping_mul(0x0100_0000_01b3);
    }
    h
}

pub fn document_hash(doc: &Document) -> u64 {
    fnv1a(doc.source.iter().flat_map(|c| c.to_le_bytes()))
}

type MeasureKey = (u64, u64, u32, u32);
type PageKey = (u64, u64, u32, u32);

/// 布局缓存：测量结果按 (文档哈希, 版面参数哈希, 宽度, 块) 缓存，
/// 分页结果按 (文档哈希, 版面参数哈希, 视口) 缓存。
#[derive(Default, Debug)]
pub struct LayoutCache {
    measures: HashMap<MeasureKey, MeasureResult>,
    pages: HashMap<PageKey, Vec<Page>>,
    /// 累计发往宿主的测量请求数（用于验证增量性）。
    pub requests: usize,
}

impl LayoutCache {
    /// 该块在 (文档哈希, 版面参数, 宽度) 下是否已有测量结果。
    pub fn has_measure(
        &self,
        doc_hash: u64,
        style_key: u64,
        width: f32,
        block_index: usize,
    ) -> bool {
        self.measures
            .contains_key(&(doc_hash, style_key, width.to_bits(), block_index as u32))
    }

    pub fn clear(&mut self) {
        self.measures.clear();
        self.pages.clear();
    }
}

fn display_to_source(b: &Block, d: usize) -> U16Off {
    if d == 0 {
        b.start
    } else if d >= b.text.len() {
        b.end
    } else {
        b.source_offset(d)
    }
}

fn safe_height(h: Option<&f32>) -> f32 {
    match h {
        Some(v) if v.is_finite() && *v >= 0.0 => *v,
        _ => 0.0,
    }
}

/// 把宿主结果规整为单调、落在块内的行；宿主给出的非法值不会破坏覆盖性。
fn block_lines(bi: usize, b: &Block, m: &MeasureResult) -> Vec<Line> {
    let len = b.text.len();
    let mut breaks: Vec<usize> = Vec::new();
    let mut heights: Vec<f32> = Vec::new();
    for (i, &br) in m.line_breaks.iter().enumerate() {
        let br = (br as usize).min(len);
        if breaks.last().is_some_and(|&p| br <= p) || (breaks.is_empty() && br != 0) {
            if breaks.is_empty() {
                breaks.push(0);
                heights.push(safe_height(m.line_heights.get(i)));
            }
            continue;
        }
        breaks.push(br);
        heights.push(safe_height(m.line_heights.get(i)));
    }
    if breaks.is_empty() {
        breaks.push(0);
        heights.push(safe_height(Some(&m.height)));
    }
    (0..breaks.len())
        .map(|i| Line {
            block_index: bi as u32,
            start: display_to_source(b, breaks[i]),
            end: breaks
                .get(i + 1)
                .map_or(b.end, |&n| display_to_source(b, n)),
            height: heights[i],
        })
        .collect()
}

fn measured_lines(
    doc_hash: u64,
    style_key: u64,
    vp: Viewport,
    bi: usize,
    b: &Block,
    measurer: &mut dyn Measurer,
    cache: &mut LayoutCache,
) -> Vec<Line> {
    let key = (doc_hash, style_key, vp.width.to_bits(), bi as u32);
    if !cache.measures.contains_key(&key) {
        cache.requests += 1;
        let r = measurer.measure(&MeasureRequest {
            block_index: bi as u32,
            display_from: 0,
            width: vp.width,
            style_key,
        });
        cache.measures.insert(key, r);
    }
    block_lines(bi, b, &cache.measures[&key])
}

struct Pager {
    pages: Vec<Page>,
    cur: Vec<Line>,
    used: f32,
}

impl Pager {
    fn flush(&mut self) {
        if !self.cur.is_empty() {
            let lines = std::mem::take(&mut self.cur);
            self.pages.push(Page {
                start: lines[0].start,
                end: lines[lines.len() - 1].end,
                lines,
            });
        }
        self.used = 0.0;
    }

    fn push(&mut self, line: Line, limit: f32) {
        if !self.cur.is_empty() && self.used + line.height > limit {
            self.flush();
        }
        self.used += line.height;
        self.cur.push(line);
    }
}

/// 分页：`[newpage]` 强制换页；图片块独占整页；块首行不单独留在页底（孤行）。
pub fn paginate(
    doc: &Document,
    vp: Viewport,
    style_key: u64,
    measurer: &mut dyn Measurer,
    cache: &mut LayoutCache,
) -> Vec<Page> {
    let doc_hash = document_hash(doc);
    let page_key = (doc_hash, style_key, vp.width.to_bits(), vp.height.to_bits());
    if let Some(p) = cache.pages.get(&page_key) {
        return p.clone();
    }
    let limit = if vp.height.is_finite() && vp.height > 0.0 {
        vp.height
    } else {
        f32::MAX
    };
    let mut pg = Pager {
        pages: Vec::new(),
        cur: Vec::new(),
        used: 0.0,
    };
    for (bi, b) in doc.blocks.iter().enumerate() {
        match b.kind {
            BlockKind::PageBreak => pg.flush(),
            BlockKind::Image => {
                pg.flush();
                pg.cur.push(Line {
                    block_index: bi as u32,
                    start: b.start,
                    end: b.end,
                    height: limit,
                });
                pg.flush();
            }
            _ => {
                let lines = measured_lines(doc_hash, style_key, vp, bi, b, measurer, cache);
                if lines.len() > 1 && !pg.cur.is_empty() {
                    let first = pg.used + lines[0].height;
                    if first <= limit && first + lines[1].height > limit {
                        pg.flush();
                    }
                }
                for l in lines {
                    pg.push(l, limit);
                }
            }
        }
    }
    pg.flush();
    let mut pages = pg.pages;
    if pages.is_empty() {
        pages.push(Page {
            start: 0,
            end: 0,
            lines: Vec::new(),
        });
    }
    let total = doc.source.len() as U16Off;
    let n = pages.len();
    for i in 0..n {
        pages[i].start = if i == 0 { 0 } else { pages[i - 1].end };
        if i == n - 1 {
            pages[i].end = total;
        }
    }
    cache.pages.insert(page_key, pages.clone());
    pages
}

/// 偏移所在页（0 起）：`start <= offset` 的最后一页；页区间首尾相接，故误差恒为 0。
pub fn page_index_of(pages: &[Page], offset: U16Off) -> usize {
    pages.iter().rposition(|p| p.start <= offset).unwrap_or(0)
}

/// 宿主一次性提交的测量结果（两步协议第 2 步），缺失块按空测量处理。
pub struct HostResults(pub HashMap<u32, MeasureResult>);

impl Measurer for HostResults {
    fn measure(&mut self, req: &MeasureRequest) -> MeasureResult {
        self.0.remove(&req.block_index).unwrap_or(MeasureResult {
            line_breaks: Vec::new(),
            line_heights: Vec::new(),
            height: 0.0,
        })
    }
}
