//! Per-navigation artwork tab stacks. The shell owns decoded covers only.
use serde::Deserialize;
use serde_json::{Value, json};
use std::collections::BTreeMap;

#[derive(Debug, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum Change {
    Resume,
    Open {
        id: String,
        page: u32,
    },
    Linked {
        id: String,
        page: u32,
    },
    Page {
        id: String,
        page: u32,
    },
    Select {
        id: String,
    },
    Close {
        id: String,
    },
    Others {
        id: String,
    },
    Right {
        id: String,
    },
    Move {
        id: String,
        target: String,
        after: bool,
    },
    Clear,
}

#[derive(Default, Clone)]
pub(super) struct Stack {
    tabs: Vec<(String, u32)>,
    active: usize,
    touched: u64,
}

#[derive(Default)]
pub(super) struct Sessions(BTreeMap<String, Stack>);

impl Sessions {
    pub fn apply(&mut self, scope: String, change: Change, revision: u64) -> Option<Value> {
        if scope.is_empty() || scope.len() > 256 {
            return None;
        }
        let mut stack = self.0.get(&scope).cloned().unwrap_or_default();
        let index = |id: &str| stack.tabs.iter().position(|t| t.0 == id);
        // _openDetailInTab: a feed click replaces a singleton. Following a
        // related work creates a stack, which stays open until reduced to one.
        let linked = matches!(change, Change::Linked { .. });
        match change {
            // Never append the previous navigation's artwork to a new stack.
            Change::Resume => {
                stack.tabs.get(stack.active)?;
            }
            Change::Open { id, page } | Change::Linked { id, page } => {
                if id.trim().is_empty() || id.len() > 512 {
                    return None;
                }
                if !linked && stack.tabs.len() == 1 {
                    stack.tabs[0] = (id, page);
                } else if let Some(i) = index(&id) {
                    stack.active = i;
                    if page != 0 {
                        stack.tabs[i].1 = page;
                    }
                } else {
                    // Retain NSH's bounded tab cache.
                    if stack.tabs.len() == 12 {
                        stack.tabs.remove(0);
                    }
                    stack.active = stack.tabs.len();
                    stack.tabs.push((id, page));
                }
            }
            Change::Page { id, page } => {
                if stack.tabs.get(stack.active)?.0 != id || stack.tabs[stack.active].1 == page {
                    return None;
                }
                stack.tabs[stack.active].1 = page;
            }
            Change::Select { id } => stack.active = index(&id)?,
            Change::Close { id } => {
                let i = index(&id)?;
                stack.tabs.remove(i);
                if i < stack.active || stack.active == stack.tabs.len() {
                    stack.active = stack.active.saturating_sub(1);
                }
            }
            Change::Others { id } => {
                let i = index(&id)?;
                stack.tabs = vec![stack.tabs[i].clone()];
                stack.active = 0;
            }
            Change::Right { id } => {
                let i = index(&id)?;
                if i + 1 == stack.tabs.len() {
                    return None;
                }
                stack.tabs.truncate(i + 1);
                stack.active = stack.active.min(i);
            }
            Change::Move { id, target, after } => {
                let (from, to) = (index(&id)?, index(&target)?);
                if from == to {
                    return None;
                }
                let pos = to + usize::from(after) - usize::from(from < to);
                if pos == from {
                    return None;
                }
                let active = stack.tabs[stack.active].0.clone();
                let entry = stack.tabs.remove(from);
                stack.tabs.insert(pos, entry);
                stack.active = stack.tabs.iter().position(|t| t.0 == active)?;
            }
            Change::Clear => stack.tabs.clear(),
        }
        let selected = stack.tabs.get(stack.active);
        let output = json!({
            "ids": stack.tabs.iter().map(|t| &t.0).collect::<Vec<_>>(),
            "active": selected.map(|t| &t.0),
            "page": selected.map_or(0, |t| t.1)
        });
        if stack.tabs.is_empty() {
            self.0.remove(&scope)?;
        } else {
            stack.touched = revision;
            self.0.insert(scope, stack);
            if self.0.len() > 16 {
                let key = self.0.iter().min_by_key(|(_, s)| s.touched)?.0.clone();
                self.0.remove(&key);
            }
        }
        Some(output)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::domain::detail_panel::Runtime;

    #[test]
    fn scoped_tab_stack_reuses_page_and_preserves_selection_on_move() {
        let mut rt = Runtime::default();
        let mut send = |scope: &str, change: Value| {
            rt.dispatch(
                serde_json::from_value(json!({"op":"tabs","scope":scope,"change":change})).unwrap(),
            )
        };
        let open = |id: &str, page: u32| json!({"kind":"linked","id":id,"page":page});
        send("a", open("1", 7));
        send("a", open("2", 9));
        send("a", open("3", 3));
        assert!(send("b", json!({"kind":"resume"}))["output"].is_null());
        let restored = send("a", json!({"kind":"resume"}));
        assert_eq!(
            restored["output"],
            json!({"ids":["1","2","3"],"active":"3","page":3})
        );
        assert_eq!(send("b", open("1", 0))["output"]["page"], 0);
        assert_eq!(send("a", open("1", 0))["output"]["page"], 7);
        let moved = send(
            "a",
            json!({"kind":"move","id":"1","target":"2","after":true}),
        );
        assert_eq!(moved["output"]["ids"], json!(["2", "1", "3"]));
        assert_eq!(moved["output"]["active"], "1");
        let invalid = send("a", json!({"kind":"page","id":"2","page":0}));
        assert_eq!(
            invalid["snapshot"]["revision"],
            moved["snapshot"]["revision"]
        );
        assert_eq!(
            send("a", json!({"kind":"right","id":"2"}))["output"]["page"],
            9
        );
        assert!(send("a", json!({"kind":"close","id":"2"}))["output"]["active"].is_null());
    }

    #[test]
    fn bounded_previews_and_closing_non_active_tab() {
        let mut stacks = Sessions::default();
        for i in 0..40 {
            stacks.apply(
                "a".into(),
                Change::Linked {
                    id: i.to_string(),
                    page: i as u32,
                },
                i,
            );
        }
        let out = stacks
            .apply("a".into(), Change::Close { id: "33".into() }, 41)
            .unwrap();
        assert_eq!(out["ids"].as_array().unwrap().len(), 11);
        assert_eq!(out["active"], "39");
        let out = stacks
            .apply("a".into(), Change::Others { id: "35".into() }, 42)
            .unwrap();
        assert_eq!(out["ids"], json!(["35"]));
        assert_eq!(out["page"], 35);
    }
}

#[test]
fn list_replaces_singletons_and_linked_navigation_preserves_per_source_pages() {
    let mut sessions = Sessions::default();
    let mut rev = 0;
    let mut send = |scope: &str, kind: &str, id: &str, page: u32| {
        rev += 1;
        let event = serde_json::from_value(json!({"kind":kind,"id":id,"page":page})).unwrap();
        sessions.apply(scope.into(), event, rev).unwrap()
    };
    for scope in [
        "following",
        "recommend",
        "quickReview",
        "artist",
        "discover",
        "search",
        "ranking",
        "library",
        "other",
    ] {
        send(scope, "open", "pixiv:1", 7);
        let replaced = send(scope, "open", "pixiv:2", 4);
        assert_eq!(replaced["ids"], json!(["pixiv:2"]));
        let linked = send(scope, "linked", "site:2", 6);
        assert_eq!(linked["ids"], json!(["pixiv:2", "site:2"]));
        assert_eq!(
            send(scope, "open", "pixiv:3", 0)["ids"]
                .as_array()
                .unwrap()
                .len(),
            3
        );
        assert_eq!(send(scope, "linked", "pixiv:2", 0)["page"], 4);
        send(scope, "others", "pixiv:2", 0);
        assert_eq!(send(scope, "open", "pixiv:2", 0)["page"], 0);
        assert_eq!(send(scope, "open", "pixiv:4", 2)["ids"], json!(["pixiv:4"]));
    }
    assert_eq!(send("following", "resume", "", 0)["page"], 2);
}
