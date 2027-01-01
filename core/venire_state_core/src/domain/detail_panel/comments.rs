//! Pixiv only returns an array. The server offset counts raw rows, including
//! overlaps. The shell owns the text cache and receives only new row indices.
use serde::Deserialize;
use serde_json::{Value, json};
use std::collections::{BTreeMap, HashSet};

#[derive(Debug, Deserialize)]
pub struct Row {
    id: String,
    text: bool,
}

#[derive(Default)]
struct Page {
    work: u64,
    offset: u64,
    seen: HashSet<String>,
    text_count: usize,
}

#[derive(Default)]
pub(super) struct Pages(BTreeMap<u64, Page>);

impl Pages {
    pub(super) fn release(&mut self, cursor: u64) -> Option<Value> {
        self.0.remove(&cursor).map(|_| json!({"released":true}))
    }

    pub(super) fn merge(
        &mut self,
        ticket: u64,
        work: u64,
        cursor: Option<u64>,
        offset: u64,
        rows: Vec<Row>,
    ) -> Option<Value> {
        if work == 0 || rows.len() > 512 || rows.iter().any(|r| r.id.is_empty() || r.id.len() > 128)
        {
            return None;
        }
        let mut page = match cursor {
            Some(c) => {
                let current = self.0.get(&c)?;
                if current.work != work || offset != current.offset {
                    return None;
                }
                self.0.remove(&c)?
            }
            None if offset == 0 => Page {
                work,
                ..Default::default()
            },
            None => return None,
        };
        let mut added = vec![];
        let mut text = vec![];
        let mut stamps = vec![];
        let insert_at = page.text_count;
        page.offset += rows.len() as u64;
        for (index, row) in rows.into_iter().enumerate() {
            let position = page.seen.len();
            if !page.seen.insert(row.id) {
                continue;
            }
            added.push(index);
            if row.text {
                text.push(position);
            } else {
                stamps.push(position);
            }
        }
        page.text_count += text.len();
        let offset = page.offset;
        // A repeated/empty page terminates pagination, even if the server
        // ignores offset. Keep dormant sessions and identity memory bounded.
        let next = if !added.is_empty() && page.seen.len() < 10_000 {
            if self.0.len() >= 256 {
                self.0.pop_first();
            }
            self.0.insert(ticket, page);
            Some(ticket)
        } else {
            None
        };
        Some(
            json!({"cursor":next,"offset":offset,"added":added,"insertAt":insert_at,
            "text":text,"stamps":stamps}),
        )
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    fn row(id: &str, text: bool) -> Row {
        Row {
            id: id.into(),
            text,
        }
    }

    #[test]
    fn overlap_and_empty_pages_preserve_full_order_and_text_first_preview() {
        let mut p = Pages::default();
        let start = p
            .merge(1, 42, None, 0, vec![row("b", false), row("a", true)])
            .unwrap();
        assert_eq!(start["text"], json!([1]));
        assert_eq!(start["stamps"], json!([0]));
        assert!(p.merge(2, 41, Some(1), 2, vec![]).is_none());
        assert!(p.merge(2, 42, Some(1), 1, vec![]).is_none());
        let next = p
            .merge(
                2,
                42,
                Some(1),
                2,
                vec![row("a", true), row("c", true), row("d", false)],
            )
            .unwrap();
        assert_eq!(next["added"], json!([1, 2]));
        assert_eq!(next["offset"], 5);
        assert_eq!(next["insertAt"], 1);
        assert_eq!(next["text"], json!([2]));
        assert_eq!(next["stamps"], json!([3]));
        assert!(p.release(1).is_none());
        let last = p.merge(3, 42, Some(2), 5, vec![row("c", true)]).unwrap();
        assert!(last["cursor"].is_null());
        assert!(p.0.is_empty());
    }
}
