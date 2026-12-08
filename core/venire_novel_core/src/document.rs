//! 对应 CMP `ReaderDocument`。

use crate::model::{Block, BlockKind, Chapter, ImageMarker, U16Off, Utterance};

const SENTENCE_END: &str = "。！？.!?；;\n";

#[derive(Clone, Debug)]
pub struct Document {
    pub source: Vec<u16>,
    pub blocks: Vec<Block>,
    pub page_starts: Vec<U16Off>,
}

impl Document {
    pub fn new(source: Vec<u16>, blocks: Vec<Block>) -> Self {
        let page_starts = std::iter::once(0)
            .chain(
                blocks
                    .iter()
                    .filter(|b| b.kind == BlockKind::PageBreak)
                    .map(|b| b.end),
            )
            .collect();
        Self {
            source,
            blocks,
            page_starts,
        }
    }

    pub fn image_markers(&self) -> Vec<ImageMarker> {
        let total = self.source.len().max(1) as f32;
        self.blocks
            .iter()
            .filter(|b| b.kind == BlockKind::Image && !b.target.trim().is_empty())
            .enumerate()
            .map(|(i, b)| ImageMarker {
                index: i as u32,
                offset: b.start,
                target: b.target.clone(),
                fraction: (b.start as f32 / total).clamp(0.0, 1.0),
            })
            .collect()
    }

    pub fn outline(&self) -> Vec<Chapter> {
        let mut out = Vec::new();
        let first = self
            .blocks
            .iter()
            .find(|b| !matches!(b.kind, BlockKind::Blank | BlockKind::PageBreak));
        if let Some(f) = first
            && f.kind != BlockKind::Chapter
        {
            out.push(Chapter {
                title: "开篇".into(),
                offset: f.start,
            });
        }
        for (i, b) in self.blocks.iter().enumerate() {
            if b.kind == BlockKind::Chapter {
                out.push(Chapter {
                    title: b.text_string(),
                    offset: b.start,
                });
            }
            if b.kind == BlockKind::PageBreak {
                let next = self.blocks[i + 1..]
                    .iter()
                    .find(|n| n.kind != BlockKind::Blank)
                    .map(|n| n.kind);
                if next != Some(BlockKind::Chapter) {
                    let idx = self
                        .page_starts
                        .iter()
                        .position(|&p| p == b.end)
                        .map_or(-1, |p| p as i64);
                    out.push(Chapter {
                        title: format!("分页 {}", idx + 1),
                        offset: b.end,
                    });
                }
            }
        }
        out
    }

    /// 1 起页码 → 源偏移。
    pub fn jump(&self, page: i64) -> Option<U16Off> {
        if page < 1 {
            return None;
        }
        self.page_starts.get((page - 1) as usize).copied()
    }

    pub fn cloud_page(&self, offset: U16Off) -> u32 {
        self.page_starts
            .iter()
            .rposition(|&p| p <= offset)
            .unwrap_or(0) as u32
            + 1
    }

    pub fn block_at(&self, offset: U16Off) -> usize {
        self.blocks
            .iter()
            .rposition(|b| b.start <= offset)
            .unwrap_or(0)
    }

    /// 句级 TTS 分段；代理对安全。`limit >= 2`。
    pub fn speech(&self, from: U16Off, limit: usize) -> Vec<Utterance> {
        assert!(limit >= 2, "speech limit must be >= 2");
        let ends: Vec<u16> = SENTENCE_END.encode_utf16().collect();
        let mut out = Vec::new();
        for b in self
            .blocks
            .iter()
            .filter(|b| matches!(b.kind, BlockKind::Text | BlockKind::Chapter))
        {
            if b.end <= from {
                continue;
            }
            let len = b.text.len();
            let mut at = b.display_offset(from);
            while at < len {
                let mut end = (at + limit).min(len);
                if end < len && (0xD800..=0xDBFF).contains(&b.text[end - 1]) {
                    end -= 1;
                }
                if let Some(k) = b.text[at..end].iter().rposition(|c| ends.contains(c))
                    && k >= limit / 2
                {
                    end = at + k + 1;
                }
                let text = String::from_utf16_lossy(&b.text[at..end]);
                if !text.trim().is_empty() {
                    out.push(Utterance {
                        text,
                        start: b.source_offset(at),
                        end: b.source_offset(end),
                    });
                }
                at = end;
            }
        }
        out
    }
}
