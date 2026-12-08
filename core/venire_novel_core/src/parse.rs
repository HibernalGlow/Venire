//! 对应 CMP `ReaderParser`。手写扫描器等价于 Kotlin 正则：
//! `\[\[(rb|jumpuri):([^>\n]+)>([^]\n]+)]]|\[(chapter|jump|pixivimage|uploadedimage):([^]\n]+)]|\[newpage]`
//! 不归一化 CRLF / BOM：每个偏移都指向原始源文本。

use crate::document::Document;
use crate::model::{Block, BlockKind, Span, U16Off};

const NL: u16 = b'\n' as u16;
const CR: u16 = b'\r' as u16;

fn u(s: &str) -> Vec<u16> {
    s.encode_utf16().collect()
}

fn starts_with(h: &[u16], at: usize, p: &[u16]) -> bool {
    h.len() >= at + p.len() && h[at..at + p.len()] == *p
}

fn find_from(h: &[u16], from: usize, c: u16) -> Option<usize> {
    h.get(from..)?
        .iter()
        .position(|&x| x == c)
        .map(|i| i + from)
}

enum Tag {
    Inline {
        kind: &'static str,
        text: (usize, usize),
        value: (usize, usize),
    },
    Typed {
        kind: &'static str,
        value: (usize, usize),
    },
    NewPage,
}

fn match_at(line: &[u16], i: usize) -> Option<(Tag, usize)> {
    for kind in ["rb", "jumpuri"] {
        let prefix = u(&format!("[[{kind}:"));
        if !starts_with(line, i, &prefix) {
            continue;
        }
        let ts = i + prefix.len();
        let Some(gt) = find_from(line, ts, b'>' as u16) else {
            continue;
        };
        if gt == ts {
            continue;
        }
        let vs = gt + 1;
        let Some(close) = find_from(line, vs, b']' as u16) else {
            continue;
        };
        if close > vs
            && line.get(close + 1) == Some(&(b']' as u16))
            && inline_valid(&line[ts..gt], &line[vs..close])
        {
            return Some((
                Tag::Inline {
                    kind,
                    text: (ts, gt),
                    value: (vs, close),
                },
                close + 2,
            ));
        }
    }
    for kind in ["chapter", "jump", "pixivimage", "uploadedimage"] {
        let prefix = u(&format!("[{kind}:"));
        if !starts_with(line, i, &prefix) {
            continue;
        }
        let vs = i + prefix.len();
        if let Some(close) = find_from(line, vs, b']' as u16)
            && close > vs
            && typed_valid(kind, &String::from_utf16_lossy(&line[vs..close]))
        {
            return Some((
                Tag::Typed {
                    kind,
                    value: (vs, close),
                },
                close + 1,
            ));
        }
    }
    if starts_with(line, i, &u("[newpage]")) {
        return Some((Tag::NewPage, i + 9));
    }
    None
}

/// freepiv 规则参考（仅规则，未复用代码）：rb 正文与读音须非空白。
fn inline_valid(text: &[u16], value: &[u16]) -> bool {
    !String::from_utf16_lossy(text).trim().is_empty()
        && !String::from_utf16_lossy(value).trim().is_empty()
}

fn positive(s: &str) -> bool {
    !s.is_empty() && s.bytes().all(|b| b.is_ascii_digit()) && s.parse::<u64>().is_ok_and(|n| n > 0)
}

/// freepiv 规则参考：非法标记按原文保留。
fn typed_valid(kind: &str, value: &str) -> bool {
    match kind {
        "jump" => positive(value),
        "pixivimage" => match value.split_once('-') {
            Some((id, page)) => positive(id) && positive(page),
            None => positive(value),
        },
        _ => !value.trim().is_empty(),
    }
}

fn is_heading(line: &str) -> bool {
    let t: Vec<char> = line.trim().chars().collect();
    if t.first() == Some(&'第') {
        for k in 1..=30usize {
            match t.get(k + 1) {
                None => break,
                Some(c) if "章节卷部篇".contains(*c) => return true,
                _ => {}
            }
            if t[k] == '\n' {
                break;
            }
        }
    }
    let lower: String = t.iter().collect::<String>().to_lowercase();
    if let Some(rest) = lower.strip_prefix("chapter") {
        let ws = rest
            .chars()
            .take_while(|c| c.is_ascii_whitespace() || *c == '\u{0B}')
            .count();
        return ws > 0 && rest.chars().nth(ws).is_some_and(|c| c.is_ascii_digit());
    }
    false
}

fn append_text(out: &mut Vec<Block>, text: &[u16], start: usize, kind: BlockKind) {
    let s = start as U16Off;
    if text.is_empty() {
        out.push(Block::new(s, s, BlockKind::Blank));
        return;
    }
    let mut b = Block::new(s, s + text.len() as U16Off, kind);
    b.text = text.to_vec();
    b.offsets = (0..=text.len()).map(|i| (start + i) as U16Off).collect();
    out.push(b);
}

pub fn parse_str(source: &str, local: bool) -> Document {
    parse(u(source), local)
}

pub fn parse(source: Vec<u16>, local: bool) -> Document {
    let mut blocks: Vec<Block> = Vec::new();
    let mut at = 0usize;
    for line in source.split(|&c| c == NL) {
        let clean = if line.last() == Some(&CR) {
            &line[..line.len() - 1]
        } else {
            line
        };
        let start = at;
        if local {
            let kind = if is_heading(&String::from_utf16_lossy(clean)) {
                BlockKind::Chapter
            } else {
                BlockKind::Text
            };
            append_text(&mut blocks, clean, start, kind);
        } else {
            let (mut cursor, mut i) = (0usize, 0usize);
            while i < clean.len() {
                let Some((tag, end)) = match_at(clean, i) else {
                    i += 1;
                    continue;
                };
                if i > cursor {
                    append_text(
                        &mut blocks,
                        &clean[cursor..i],
                        start + cursor,
                        BlockKind::Text,
                    );
                }
                let ts = (start + i) as U16Off;
                let te = (start + end) as U16Off;
                let mapped = |a: usize, b: usize| -> Vec<U16Off> {
                    (a..b)
                        .map(|x| (start + x) as U16Off)
                        .chain(std::iter::once(te))
                        .collect()
                };
                let str_of = |a: usize, b: usize| String::from_utf16_lossy(&clean[a..b]);
                let block = match tag {
                    Tag::Inline {
                        kind,
                        text: (a, b),
                        value: (c, d),
                    } => {
                        let mut bl = Block::new(ts, te, BlockKind::Text);
                        bl.text = clean[a..b].to_vec();
                        bl.offsets = mapped(a, b);
                        bl.spans = vec![Span {
                            start: 0,
                            end: (b - a) as U16Off,
                            kind: kind.into(),
                            value: str_of(c, d),
                        }];
                        bl
                    }
                    Tag::Typed {
                        kind: "chapter",
                        value: (c, d),
                    } => {
                        let mut bl = Block::new(ts, te, BlockKind::Chapter);
                        bl.text = clean[c..d].to_vec();
                        bl.offsets = mapped(c, d);
                        bl
                    }
                    Tag::Typed {
                        kind: "jump",
                        value: (c, d),
                    } => {
                        let mut bl = Block::new(ts, te, BlockKind::Jump);
                        bl.target = str_of(c, d);
                        bl
                    }
                    Tag::Typed {
                        kind,
                        value: (c, d),
                    } => {
                        let mut bl = Block::new(ts, te, BlockKind::Image);
                        bl.target = format!("{kind}:{}", str_of(c, d));
                        bl
                    }
                    Tag::NewPage => Block::new(ts, te, BlockKind::PageBreak),
                };
                blocks.push(block);
                cursor = end;
                i = end;
            }
            if cursor < clean.len() {
                append_text(
                    &mut blocks,
                    &clean[cursor..],
                    start + cursor,
                    BlockKind::Text,
                );
            }
            if clean.is_empty() {
                blocks.push(Block::new(
                    start as U16Off,
                    start as U16Off,
                    BlockKind::Blank,
                ));
            }
        }
        at += line.len() + 1;
    }

    // 合并同一源行上相邻的 TEXT 片段，保留精确源映射。
    let mut merged: Vec<Block> = Vec::with_capacity(blocks.len());
    for next in blocks {
        match merged.last_mut() {
            Some(prev)
                if next.kind == BlockKind::Text
                    && prev.kind == BlockKind::Text
                    && prev.end == next.start =>
            {
                let shift = prev.text.len() as U16Off;
                prev.end = next.end;
                prev.text.extend_from_slice(&next.text);
                prev.offsets.pop();
                prev.offsets.extend(next.offsets);
                prev.spans.extend(next.spans.into_iter().map(|mut s| {
                    s.start += shift;
                    s.end += shift;
                    s
                }));
            }
            _ => merged.push(next),
        }
    }
    Document::new(source, merged)
}
