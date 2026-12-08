//! 对应 CMP `ReaderAnchor`：偏移 + 上下文（前 16 / 后 32 码元），按最近候选恢复。
//! `context` 以 UTF-16 码元保存，避免截断代理对时丢失信息；契约层再决定 JSON 形状。

use serde::{Deserialize, Serialize};

use crate::model::U16Off;

#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct Anchor {
    pub offset: U16Off,
    pub context: Vec<u16>,
    pub context_offset: U16Off,
}

impl Anchor {
    pub fn at(source: &[u16], offset: U16Off) -> Self {
        let safe = (offset as usize).min(source.len());
        let start = safe.saturating_sub(16);
        let end = (safe + 32).min(source.len());
        Self {
            offset: safe as U16Off,
            context: source[start..end].to_vec(),
            context_offset: (safe - start) as U16Off,
        }
    }

    pub fn resolve(&self, source: &[u16]) -> U16Off {
        let clamped = (self.offset as usize).min(source.len());
        let ctx = &self.context;
        if ctx.is_empty() {
            return clamped as U16Off;
        }
        let start = clamped.saturating_sub(self.context_offset as usize);
        if source.get(start..start + ctx.len()) == Some(ctx.as_slice()) {
            return clamped as U16Off;
        }
        let mut best: Option<usize> = None;
        let mut count = 0;
        if source.len() >= ctx.len() {
            for at in 0..=source.len() - ctx.len() {
                if count >= 1000 {
                    break;
                }
                if source[at..at + ctx.len()] == *ctx {
                    count += 1;
                    let cand = at + self.context_offset as usize;
                    if best.is_none_or(|b| cand.abs_diff(clamped) < b.abs_diff(clamped)) {
                        best = Some(cand);
                    }
                }
            }
        }
        best.unwrap_or(clamped) as U16Off
    }
}
