//! Flutter zone compatibility and scoped edits. Preserve unrelated extension fields.
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
const MODULES: [&str; 7] = [
    "tabs",
    "identity",
    "tags",
    "comments",
    "artistMore",
    "related",
    "stats",
];
const TOOLS: [&str; 6] = ["pin", "bubble", "layout", "danmaku", "close", "customize"];
#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub enum Position {
    DockedLeft,
    DockedRight,
    FloatingLeft,
    FloatingRight,
    FloatingCenter,
    DomeSheet,
    FullFloating,
}

#[derive(Debug, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum Edit {
    Position { mode: Position },
    Pin,
    Patch { fields: Value },
    Move { id: String, delta: i8, tool: bool },
    Visibility { id: String, tool: bool },
    Overflow { id: String },
    Reset,
    Copy,
}

pub fn context(nav: &str) -> &str {
    match nav {
        "recommend" | "discover" | "following" | "artist" | "search" | "ranking"
        | "quickReview" | "library" => nav,
        "keep" | "watchLater" | "watch_later" => "library",
        "rossi:search" | "search_query" | "localRanking" => "search",
        "recommendedArtists" => "following",
        _ => "other",
    }
}

fn position(zone: &Value) -> Position {
    use Position::*;
    match zone["presentationStyle"].as_str() {
        Some("floating_center" | "floatingCenter") => FloatingCenter,
        Some("dome_expand" | "domeSheet") => DomeSheet,
        _ => match (
            zone["sidebarSide"] == "left",
            zone["sidebarPinned"] != false,
        ) {
            (true, true) => DockedLeft,
            (false, true) => DockedRight,
            (_, false) if zone["freeFloating"] == true => FullFloating,
            (true, false) => FloatingLeft,
            (false, false) => FloatingRight,
        },
    }
}

fn set_position(zone: &mut Value, mode: Position) {
    use Position::*;
    zone["presentationStyle"] = json!(match mode {
        FloatingCenter => "floatingCenter",
        DomeSheet => "domeSheet",
        _ => "sidePanel",
    });
    zone["freeFloating"] = json!(mode == FullFloating);
    if !matches!(mode, FloatingCenter | DomeSheet) {
        zone["sidebarSide"] = json!(if matches!(mode, DockedLeft | FloatingLeft) {
            "left"
        } else {
            "right"
        });
        zone["sidebarPinned"] = json!(matches!(mode, DockedLeft | DockedRight));
    }
}

fn normalize(zone: &mut Value) {
    let mut order = Vec::new();
    for id in zone["moduleOrder"]
        .as_array()
        .into_iter()
        .flatten()
        .filter_map(Value::as_str)
    {
        if MODULES.contains(&id) && !order.contains(&id) {
            order.push(id)
        }
    }
    if zone["tabsMode"] == "module" && !order.contains(&"tabs") {
        order.insert(0, "tabs");
    }
    for id in &MODULES[1..] {
        if !order.contains(id) {
            order.push(id)
        }
    }
    zone["moduleOrder"] = json!(order);
    let mut tools = Vec::new();
    for t in zone["toolbarActions"].as_array().into_iter().flatten() {
        if !TOOLS.contains(&t["id"].as_str().unwrap_or(""))
            || tools.iter().any(|v: &Value| v["id"] == t["id"])
        {
            continue;
        }
        let mut rule = t.clone();
        rule["visible"] = json!(t["visible"].as_bool().unwrap_or(t["placement"] != "hidden"));
        rule["overflowOnly"] = json!(
            t["overflowOnly"]
                .as_bool()
                .unwrap_or(t["placement"] == "overflow")
        );
        tools.push(rule);
    }
    for (idx, id) in TOOLS.iter().enumerate() {
        if !tools.iter().any(|v| v["id"] == *id) {
            tools.push(json!({"id":id,"visible":true,"overflowOnly":idx>=3}));
        }
    }
    for t in &mut tools {
        t["placement"] = json!(if t["visible"] == false {
            "hidden"
        } else if t["overflowOnly"] == true {
            "overflow"
        } else {
            "visible"
        });
    }
    zone["toolbarActions"] = json!(tools);
    zone["sidebarWidth"] = json!(
        zone["sidebarWidth"]
            .as_f64()
            .unwrap_or(420.)
            .clamp(280., 820.)
            .round() as u32
    );
    zone["tabsMaxWidth"] = json!(
        zone["tabsMaxWidth"]
            .as_f64()
            .unwrap_or(176.)
            .clamp(120., 280.)
            .round() as u32
    );
    if !zone["hiddenModules"].is_array() {
        zone["hiddenModules"] = json!([])
    }
    let mode = position(zone);
    set_position(zone, mode);
    zone["position"] = json!(mode);
}

pub fn edit(mut config: Value, scope: &str, change: Edit) -> Option<Value> {
    if !config.is_object() || (scope != "global" && context(scope) != scope) {
        return None;
    }
    let global = scope == "global";
    let mut zone = config["contextOverrides"][scope]
        .as_object()
        .cloned()
        .map(Value::Object)
        .unwrap_or_else(|| config["globalZone"].clone());
    if !zone.is_object() {
        return None;
    }
    normalize(&mut zone);
    match change {
        Edit::Copy => {}
        Edit::Reset if !global => {
            config["contextOverrides"].as_object_mut()?.remove(scope)?;
            return Some(config);
        }
        Edit::Reset => zone = json!({"tabsMode":"inline","tabsStyle":"standard"}),
        Edit::Position { mode } => set_position(&mut zone, mode),
        Edit::Pin => {
            use Position::*;
            let next = match position(&zone) {
                DockedLeft => FloatingLeft,
                DockedRight => FloatingRight,
                FloatingLeft => DockedLeft,
                _ if zone["sidebarSide"] == "left" => DockedLeft,
                _ => DockedRight,
            };
            set_position(&mut zone, next)
        }
        Edit::Patch { fields } => {
            let slot = zone["moduleOrder"]
                .as_array()?
                .iter()
                .position(|x| x == "tabs");
            zone.as_object_mut()?.extend(fields.as_object()?.clone());
            if zone["tabsMode"] != "module"
                && let Some(i) = slot
            {
                let list = zone["moduleOrder"].as_array_mut()?;
                list.retain(|x| x != "tabs");
                list.insert(i.min(list.len()), json!("tabs"));
            }
        }
        Edit::Move { id, delta, tool } => {
            if !matches!(delta, -1 | 1) {
                return None;
            }
            let skip = !tool && zone["tabsMode"] != "module";
            let list = zone[if tool {
                "toolbarActions"
            } else {
                "moduleOrder"
            }]
            .as_array_mut()?;
            let i = list
                .iter()
                .position(|x| if tool { x["id"] == id } else { x == &id })?;
            if skip && id == "tabs" {
                return None;
            }
            let mut j = i.checked_add_signed(delta as isize)?;
            if skip && list.get(j)? == "tabs" {
                j = j.checked_add_signed(delta as isize)?
            }
            list.get(j)?;
            list.swap(i, j);
        }
        Edit::Visibility { id, tool: false } => {
            if !MODULES.contains(&id.as_str()) {
                return None;
            }
            let list = zone["hiddenModules"].as_array_mut()?;
            if list.iter().any(|x| x == &id) {
                list.retain(|x| x != &id)
            } else {
                list.push(json!(id))
            }
        }
        ref e @ (Edit::Visibility { tool: true, .. } | Edit::Overflow { .. }) => {
            let (id, key) = match e {
                Edit::Overflow { id } => (id, "overflowOnly"),
                Edit::Visibility { id, .. } => (id, "visible"),
                _ => unreachable!(),
            };
            let rule = zone["toolbarActions"]
                .as_array_mut()?
                .iter_mut()
                .find(|x| x["id"] == *id)?;
            rule[key] = json!(rule[key] != true);
            if key == "overflowOnly" {
                rule["visible"] = json!(true)
            }
        }
    }
    normalize(&mut zone);
    if global {
        config["globalZone"] = zone
    } else {
        config["contextOverrides"][scope] = zone
    }
    Some(config)
}
