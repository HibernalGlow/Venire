//! 对应 CMP `ReaderMark`：书签 / 高亮 / 批注。持久化归内容源（ADR-0025 §2.5）。

use serde::{Deserialize, Serialize};

use crate::anchor::Anchor;
use crate::model::U16Off;

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Mark {
    pub id: String,
    pub anchor: Anchor,
    pub end: U16Off,
    pub quote: String,
    pub note: String,
    pub color: i64,
    pub bookmark: bool,
}

impl Mark {
    pub const DEFAULT_COLOR: i64 = 0x66F1C453;

    /// 在新源文本上恢复 `[start, end)`，保持原选区长度。
    pub fn resolve(&self, source: &[u16]) -> (U16Off, U16Off) {
        let start = self.anchor.resolve(source);
        let len = self.end.saturating_sub(self.anchor.offset);
        (start, (start + len).min(source.len() as U16Off))
    }
}
