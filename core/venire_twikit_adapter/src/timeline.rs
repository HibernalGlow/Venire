//! Bounded traversal. Only these instruction lists and explicit item slots can
//! contribute rows. Authors, related posts and unrelated metadata are opaque.
use serde_json::Value;

use super::{ParseError, ParseError::Invalid, Result, XPage, field};

const INSTRUCTIONS: &[&str] = &[
    "/data/search_by_raw_query/search_timeline/timeline/instructions",
    "/data/user/result/timeline_v2/timeline/instructions",
    "/data/user/result/timeline/timeline/instructions",
    "/data/user/result/timeline/instructions",
    "/data/home/home_timeline_urt/instructions",
    "/data/timeline/instructions",
];

fn instructions(raw: &Value) -> Result<&[Value]> {
    if let Some(errors) = raw.get("errors") {
        let errors = errors.as_array().ok_or(Invalid("errors"))?;
        if !errors.is_empty() {
            return Err(ParseError::Upstream(errors.len()));
        }
    }
    let mut roots = INSTRUCTIONS.iter().filter_map(|path| raw.pointer(path));
    let list = roots
        .next()
        .and_then(Value::as_array)
        .ok_or(Invalid("timeline instructions"))?;
    if roots.next().is_some() {
        return Err(Invalid("ambiguous timeline"));
    }
    Ok(list)
}

pub(super) fn parse<T>(
    raw: &Value,
    item_type: &'static str,
    results: &'static str,
    decode: impl Fn(&Value) -> Result<T>,
) -> Result<XPage<T>> {
    let mut slots = Slots::default();
    for instruction in instructions(raw)? {
        match field(instruction, "/type") {
            Some("TimelineAddEntries") => {
                for entry in array(instruction, "entries")? {
                    slots.entry(entry, false)?;
                }
            }
            Some("TimelinePinEntry") => slots.entry(&instruction["entry"], false)?,
            Some("TimelineReplaceEntry") => slots.entry(&instruction["entry"], true)?,
            Some("TimelineAddToModule") => slots.module(array(instruction, "moduleItems")?)?,
            Some("TimelineTerminateTimeline") => match field(instruction, "/direction") {
                Some("Bottom") => slots.next = None,
                Some("Top") => {}
                _ => return Err(Invalid("termination direction")),
            },
            Some(
                "TimelineClearCache"
                | "TimelineShowAlert"
                | "TimelineClearEntriesUnreadState"
                | "TimelineMarkEntriesUnreadGreaterThanSortIndex"
                | "TimelineRemoveEntries"
                | "TimelineShowEmptyState",
            ) => {}
            _ => return Err(Invalid("timeline instruction")),
        }
    }

    let items = slots
        .items
        .into_iter()
        .map(|item| {
            if item.get("itemType").is_some_and(|v| v != item_type) {
                return Err(Invalid("itemType"));
            }
            let raw = item
                .get(results)
                .and_then(|v| v.get("result"))
                .filter(|v| v.is_object())
                .ok_or(Invalid(results))?;
            decode(raw)
        })
        .collect::<Result<_>>()?;

    Ok(XPage {
        items,
        next_cursor: slots.next.map(str::to_owned),
        source: "x".into(),
    })
}

fn array<'a>(v: &'a Value, key: &'static str) -> Result<&'a [Value]> {
    v.get(key)
        .and_then(Value::as_array)
        .map(Vec::as_slice)
        .ok_or(Invalid(key))
}

#[derive(Default)]
struct Slots<'a> {
    items: Vec<&'a Value>,
    next: Option<&'a str>,
}

impl<'a> Slots<'a> {
    fn entry(&mut self, entry: &'a Value, replace: bool) -> Result<()> {
        let id = field(entry, "/entryId").unwrap_or_default();
        if id.starts_with("who-to-follow-") || id.starts_with("promoted-") {
            return Ok(());
        }
        let content = entry
            .get("content")
            .filter(|c| c.is_object())
            .ok_or(Invalid("entry content"))?;
        let kind = content
            .get("entryType")
            .or_else(|| content.get("__typename"));
        let cursor = match kind {
            Some(v) if v == "TimelineTimelineCursor" => true,
            Some(v) if v == "TimelineTimelineItem" || v == "TimelineTimelineModule" => false,
            Some(_) => return Err(Invalid("entryType")),
            None => {
                content.get("cursorType").is_some()
                    || content.pointer("/itemContent/cursorType").is_some()
                    || id.starts_with("cursor-")
            }
        };
        if cursor {
            return self.cursor(id, content, replace);
        }
        // A replacement of an arbitrary post needs state from earlier pages.
        if replace {
            return Err(Invalid("non-cursor replacement"));
        }
        match (content.get("itemContent"), content.get("items")) {
            (Some(item), None) if kind.is_none_or(|v| v == "TimelineTimelineItem") => {
                self.items.push(item);
                Ok(())
            }
            (None, Some(_)) if kind.is_none_or(|v| v == "TimelineTimelineModule") => {
                self.module(array(content, "items")?)
            }
            _ => Err(Invalid("item or module")),
        }
    }

    fn module(&mut self, items: &'a [Value]) -> Result<()> {
        for slot in items {
            let item = slot
                .pointer("/item/itemContent")
                .ok_or(Invalid("module item"))?;
            self.items.push(item);
        }
        Ok(())
    }

    fn cursor(&mut self, id: &str, content: &'a Value, replace: bool) -> Result<()> {
        let cursor = content.get("itemContent").unwrap_or(content);
        let value = field(cursor, "/value").ok_or(Invalid("cursor value"))?;
        let mut direction = match id.strip_prefix("cursor-").and_then(|s| s.split('-').next()) {
            Some("bottom") => Some("Bottom"),
            Some("top") => Some("Top"),
            _ => None,
        };
        for key in ["/cursorType", "/itemContent/cursorType"] {
            if let Some(kind) = content.pointer(key) {
                let name = kind.as_str().ok_or(Invalid("cursor direction"))?;
                if direction.is_some_and(|old| old != name) {
                    return Err(Invalid("conflicting cursor directions"));
                }
                direction = Some(name);
            }
        }
        match direction {
            Some("Top") => return Ok(()),
            Some("Bottom") => {}
            _ => return Err(Invalid("cursor direction")),
        }
        if !replace && self.next.is_some_and(|old| old != value) {
            return Err(Invalid("conflicting bottom cursors"));
        }
        self.next = Some(value);
        Ok(())
    }
}
