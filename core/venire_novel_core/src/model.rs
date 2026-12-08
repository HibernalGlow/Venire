use serde::{Deserialize, Serialize};

/// UTF-16 码元偏移（与 Dart / Kotlin `String` 索引一致）。
pub type U16Off = u32;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub enum BlockKind {
    Text,
    Chapter,
    PageBreak,
    Image,
    Jump,
    Blank,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Span {
    pub start: U16Off,
    pub end: U16Off,
    pub kind: String,
    pub value: String,
}

/// `text` 为显示文本的 UTF-16 码元；`offsets[i]` 为显示位置 i 对应的源偏移。
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Block {
    pub start: U16Off,
    pub end: U16Off,
    pub kind: BlockKind,
    pub text: Vec<u16>,
    pub offsets: Vec<U16Off>,
    pub spans: Vec<Span>,
    pub target: String,
}

impl Block {
    pub fn new(start: U16Off, end: U16Off, kind: BlockKind) -> Self {
        Self {
            start,
            end,
            kind,
            text: Vec::new(),
            offsets: Vec::new(),
            spans: Vec::new(),
            target: String::new(),
        }
    }

    pub fn text_string(&self) -> String {
        String::from_utf16_lossy(&self.text)
    }

    pub fn source_offset(&self, display: usize) -> U16Off {
        self.offsets.get(display).copied().unwrap_or(self.end)
    }

    pub fn display_offset(&self, source: U16Off) -> usize {
        match self.offsets.iter().position(|&o| o >= source) {
            None => self.text.len(),
            Some(i) => i.min(self.text.len()),
        }
    }
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Chapter {
    pub title: String,
    pub offset: U16Off,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct ImageMarker {
    pub index: u32,
    pub offset: U16Off,
    pub target: String,
    pub fraction: f32,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Utterance {
    pub text: String,
    pub start: U16Off,
    pub end: U16Off,
}
