//! Venire 小说阅读器 Rust Core（ADR-0025）。
//! 所有对外位置均为未归一化源文本中的 UTF-16 码元偏移，绝不使用页码或 `str` 字节索引。

pub mod anchor;
pub mod document;
#[cfg(feature = "frb")]
pub mod frb_api;
#[cfg(feature = "frb")]
mod frb_generated;
pub mod layout;
pub mod marks;
pub mod model;
pub mod parse;
pub mod prefs;
pub mod search;

pub use anchor::Anchor;
pub use document::Document;
pub use layout::{LayoutCache, Line, MeasureRequest, MeasureResult, Measurer, Page, Viewport};
pub use marks::Mark;
pub use model::{Block, BlockKind, Chapter, ImageMarker, Span, U16Off, Utterance};
pub use parse::{parse, parse_str};
pub use prefs::Preferences;
pub use search::{SearchHit, SearchResult};

#[cfg(test)]
mod layout_tests;
#[cfg(test)]
mod tests;
