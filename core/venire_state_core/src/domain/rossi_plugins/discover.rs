//! Project the installed Breeze manifest without evaluating a plugin or requesting
//! its home bundle. Keep the original action payload (including filters and extern).
use serde_json::{Value, json};

pub fn shortcuts(raw: &str) -> Vec<Value> {
    let Ok(info) = serde_json::from_str::<Value>(raw) else {
        return vec![];
    };
    let Some(entries) = info["functions"]
        .as_array()
        .or_else(|| info["function"].as_array())
    else {
        return vec![];
    };
    entries.iter().filter_map(shortcut).collect()
}

fn shortcut(entry: &Value) -> Option<Value> {
    let id = entry["id"].as_str().unwrap_or_default().trim();
    let title = entry["title"]
        .as_str()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .unwrap_or(id);
    if title.is_empty() {
        return None;
    }
    let action = &entry["action"];
    let payload = &action["payload"];
    let action = match action["type"].as_str() {
        Some("openComicList") if payload["scene"].is_object() => action.clone(),
        Some("openPluginFunction")
            if payload["id"].as_str().is_some_and(|v| !v.trim().is_empty()) =>
        {
            action.clone()
        }
        Some("openWeb")
            if payload["url"]
                .as_str()
                .is_some_and(crate::domain::rossi_pages::is_web_url) =>
        {
            action.clone()
        }
        Some("openCloudFavorite" | "openSearch" | "openComicInfo") => action.clone(),
        // Legacy PluginFunctionChips treats an id-only entry as a function page.
        None if !id.is_empty() && action.as_object().is_none_or(|v| v.is_empty()) => {
            json!({"type":"openPluginFunction","payload":{"id":id,"title":title,"presentation":"page"}})
        }
        _ => return None,
    };
    Some(json!({"id": id, "title": title, "action": action}))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn discover_keeps_order_and_full_scene_without_running_the_plugin() {
        let scene = json!({"body":{"request":{"fnPath":"recent","extern":{"mode":"all"}}}});
        let info = json!({"function":[
            {"id":"recent","title":"最新","action":{"type":"openComicList","payload":{"scene":scene}}},
            {"id":"custom","title":"分类"},
            {"id":"unused","action":{"type":"notSupported"}},
            {"id":"cloud","action":{"type":"openCloudFavorite"}},
        ]});
        let rows = shortcuts(&info.to_string());
        assert_eq!(rows.len(), 3);
        assert_eq!(rows[0]["action"]["payload"]["scene"], scene);
        assert_eq!(rows[1]["action"]["payload"]["id"], "custom");
        assert_eq!(rows[2]["title"], "cloud");
    }

    #[test]
    fn discover_keeps_only_web_links_for_the_web_page() {
        let rows = shortcuts(
            r#"{"functions":[
          {"id":"site","action":{"type":"openWeb","payload":{"url":"https://example.org"}}},
          {"id":"file","action":{"type":"openWeb","payload":{"url":"file:///test"}}}
        ]}"#,
        );
        assert_eq!(rows.len(), 1);
        assert_eq!(rows[0]["id"], "site");
    }

    #[test]
    fn discover_accepts_plural_and_skips_broken_entries() {
        assert!(shortcuts("bad json").is_empty());
        let rows = shortcuts(
            r#"{"functions":[null,{},{"title":"X","action":{"type":"openComicList"}},{"title":"Y","action":{"type":"openSearch"}}]}"#,
        );
        assert_eq!(rows.len(), 1);
        assert_eq!(rows[0]["title"], "Y");
    }
}
