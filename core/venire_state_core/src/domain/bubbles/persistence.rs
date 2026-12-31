//! Preserve extension fields from Flutter without exposing them to renderers.
use super::*;
use serde_json::{Map, json};

#[derive(Clone, Debug, Default, PartialEq)]
pub(super) struct Extensions {
    root: Map<String, Value>,
    items: HashMap<String, Map<String, Value>>,
}

pub(super) fn decode(
    raw: &Value,
) -> Result<(Option<PersistedBubbleState>, Extensions), StateError> {
    let state = raw.get("state").unwrap_or(raw);
    let mut extras = Extensions::default();
    if state.is_null() {
        return Ok((None, extras));
    }
    let mut obj = state
        .as_object()
        .cloned()
        .ok_or_else(|| invalid("invalid persisted state"))?;
    let entries = obj
        .remove("workspaces")
        .ok_or_else(|| invalid("missing workspaces"))?;
    let entries = entries
        .as_array()
        .ok_or_else(|| invalid("invalid workspaces"))?;
    let mut items = vec![];
    for entry in entries {
        let Some(mut row) = entry.as_object().cloned() else {
            continue;
        };
        let Some(id) = row
            .get("workspaceId")
            .or_else(|| row.get("id"))
            .and_then(Value::as_str)
            .map(|v| v.trim().to_owned())
        else {
            continue;
        };
        if id.is_empty() || extras.items.contains_key(&id) {
            continue;
        }
        row.insert("workspaceId".into(), json!(id));
        row.entry("displayTitle").or_insert(json!(id));
        if row.get("customKind").and_then(Value::as_str) == Some("search_query") {
            row.insert("kind".into(), json!("custom"));
            row.remove("specialPanelKind");
        }
        row.remove("dormant");
        row.remove("backgroundLoading");
        let item: PersistedWorkspaceItem =
            serde_json::from_value(json!(row)).map_err(|err| invalid(&err.to_string()))?;
        if item.last_used_at > i64::MAX / 2 {
            return Err(invalid("invalid usage timestamp"));
        }
        for key in serde_json::to_value(&item)
            .unwrap()
            .as_object()
            .unwrap()
            .keys()
        {
            row.remove(key);
        }
        extras.items.insert(id, row);
        items.push(item);
    }
    let selected_workspace_id = obj
        .remove("selectedWorkspaceId")
        .and_then(|v| v.as_str().map(str::to_owned));
    let mut focus_stack: Vec<String> = obj
        .remove("focusStack")
        .and_then(|v| serde_json::from_value(v).ok())
        .unwrap_or_default();
    let window_mode = obj
        .remove("windowMode")
        .and_then(|v| serde_json::from_value(v).ok())
        .unwrap_or_default();
    let bar_state = obj
        .remove("barState")
        .and_then(|v| serde_json::from_value(v).ok())
        .unwrap_or_default();
    if window_mode == WorkspaceWindowMode::Collapsed
        || !selected_workspace_id
            .as_ref()
            .is_some_and(|id| extras.items.contains_key(id))
    {
        focus_stack.clear();
    }
    extras.root = obj;
    Ok((
        Some(PersistedBubbleState {
            workspaces: items,
            selected_workspace_id,
            focus_stack,
            window_mode,
            bar_state,
        }),
        extras,
    ))
}

impl Extensions {
    pub fn retain(&mut self, items: &[WorkspaceBubbleItem]) {
        self.items
            .retain(|id, _| items.iter().any(|w| &w.workspace_id == id));
    }
    pub fn encode(&self, state: PersistedBubbleState) -> Value {
        let mut out = json!(state);
        out.as_object_mut().unwrap().extend(self.root.clone());
        for item in out["workspaces"].as_array_mut().unwrap() {
            // Ptilo's sanitizer whitelists specialPanel and drops custom.
            // Store a search-compatible fallback while preserving the tag identity.
            if item["customKind"] == "search_query" {
                item["kind"] = json!("specialPanel");
                item["specialPanelKind"] = json!("search");
            }
            if let Some(extra) = item["workspaceId"]
                .as_str()
                .and_then(|id| self.items.get(id))
            {
                for (key, value) in extra {
                    item.as_object_mut()
                        .unwrap()
                        .entry(key.clone())
                        .or_insert_with(|| value.clone());
                }
            }
        }
        out
    }
}
