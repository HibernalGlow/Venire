//! 对应 CMP `ReaderSearch`。Rust `regex` 为线性时间引擎；`unsafe_pattern` 预检保留以与 CMP 文案/行为一致。
//! 命中偏移为源文本 UTF-16 码元；预览窗口为命中前 24 / 后 48 码元。

use std::sync::atomic::{AtomicBool, Ordering};

use serde::{Deserialize, Serialize};

use crate::document::Document;
use crate::model::{BlockKind, U16Off};

pub const MAX_QUERY: usize = 256;
pub const MAX_REGEX_BLOCK: usize = 8192;
pub const MAX_HITS: usize = 5000;

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct SearchHit {
    pub start: U16Off,
    pub end: U16Off,
    pub preview: String,
}

#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct SearchResult {
    pub hits: Vec<SearchHit>,
    pub error: Option<String>,
    pub truncated: bool,
}

fn err(msg: impl Into<String>) -> SearchResult {
    SearchResult {
        error: Some(msg.into()),
        ..Default::default()
    }
}

pub fn find(
    doc: &Document,
    query: &str,
    regex: bool,
    match_case: bool,
    cancel: Option<&AtomicBool>,
) -> SearchResult {
    if query.is_empty() {
        return SearchResult::default();
    }
    if query.encode_utf16().count() > MAX_QUERY {
        return err("搜索表达式最多 256 字符");
    }
    if regex && unsafe_pattern(query) {
        return err("为避免阻塞，请勿使用嵌套重复、回溯引用或环视表达式");
    }
    let pattern = if regex {
        query.to_string()
    } else {
        regex::escape(query)
    };
    let re = match regex::RegexBuilder::new(&pattern)
        .case_insensitive(!match_case)
        .build()
    {
        Ok(r) => r,
        Err(e) => return err(format!("无效正则表达式：{e}")),
    };
    let cancelled = || cancel.is_some_and(|c| c.load(Ordering::Relaxed));
    let mut hits = Vec::new();
    for b in doc
        .blocks
        .iter()
        .filter(|b| matches!(b.kind, BlockKind::Text | BlockKind::Chapter))
    {
        if cancelled() {
            return err("搜索已取消");
        }
        if regex && b.text.len() > MAX_REGEX_BLOCK {
            return err("正则搜索要求单段不超过 8192 字；请使用普通搜索");
        }
        let s = String::from_utf16_lossy(&b.text);
        // 字节偏移 → UTF-16 显示偏移（孤立代理被替换为 U+FFFD，仍占 1 码元，映射不漂移）。
        let mut map = vec![0usize; s.len() + 1];
        let mut u = 0usize;
        for (bi, c) in s.char_indices() {
            map[bi] = u;
            u += c.len_utf16();
        }
        map[s.len()] = u;
        for m in re.find_iter(&s) {
            if cancelled() {
                return err("搜索已取消");
            }
            if m.as_str().is_empty() {
                continue;
            }
            let (a, z) = (map[m.start()], map[m.end()]);
            let preview =
                String::from_utf16_lossy(&b.text[a.saturating_sub(24)..(z + 48).min(b.text.len())]);
            hits.push(SearchHit {
                start: b.source_offset(a),
                end: b.source_offset(z),
                preview,
            });
            if hits.len() == MAX_HITS {
                return SearchResult {
                    hits,
                    error: None,
                    truncated: true,
                };
            }
        }
    }
    SearchResult {
        hits,
        error: None,
        truncated: false,
    }
}

/// 与 CMP 相同的保守子集：拒绝 `(?`、`\1-9`、分组内重复/分支、多于一个无界重复。
fn unsafe_pattern(q: &str) -> bool {
    let cs: Vec<char> = q.chars().collect();
    if q.contains("(?")
        || cs
            .windows(2)
            .any(|w| w[0] == '\\' && ('1'..='9').contains(&w[1]))
    {
        return true;
    }
    let (mut escaped, mut in_class, mut depth, mut unbounded) = (false, false, 0i32, 0u32);
    for c in cs {
        if escaped {
            escaped = false;
            continue;
        }
        if c == '\\' {
            escaped = true;
            continue;
        }
        if c == '[' {
            in_class = true;
        }
        if c == ']' {
            in_class = false;
        }
        if in_class {
            continue;
        }
        match c {
            '(' => depth += 1,
            ')' => depth -= 1,
            '*' | '+' | '{' => {
                if depth > 0 {
                    return true;
                }
                unbounded += 1;
            }
            '|' if depth > 0 => return true,
            _ => {}
        }
    }
    unbounded > 1
}
