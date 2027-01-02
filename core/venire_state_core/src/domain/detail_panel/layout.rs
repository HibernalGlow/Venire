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
    /// Project the persisted Flutter or NSH document into editor zones.
    Hydrate {
        #[serde(default)]
        legacy: Value,
    },
    Position {
        mode: Position,
    },
    Reorder {
        id: String,
        target: String,
        tool: bool,
    },
    Place {
        id: String,
        placement: Placement,
    },
    Pin,
    Patch {
        fields: Value,
    },
    Move {
        id: String,
        delta: i8,
        tool: bool,
    },
    Visibility {
        id: String,
        tool: bool,
    },
    Overflow {
        id: String,
    },
    Reset,
    Copy,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Placement {
    Visible,
    Overflow,
    Hidden,
}

pub fn context(nav: &str) -> &str {
    match nav.trim() {
        "recommend" | "discover" | "following" | "artist" | "search" | "ranking"
        | "quickReview" | "library" => nav.trim(),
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
    for (key, fallback) in [
        ("sidebarPinned", true),
        ("autoAdaptForNarrowWidth", true),
        ("compactButtons", false),
        ("showDragHandle", true),
        ("showDragOut", false),
        ("tabsShowCloseButton", false),
    ] {
        if !zone[key].is_boolean() {
            zone[key] = json!(fallback);
        }
    }
    zone["narrowWidthFallbackStyle"] = json!(match zone["narrowWidthFallbackStyle"].as_str() {
        Some("domeSheet" | "dome_expand") => "domeSheet",
        _ => "floatingCenter",
    });
    zone["sidebarSide"] = json!(if zone["sidebarSide"] == "left" {
        "left"
    } else {
        "right"
    });
    if !matches!(
        zone["tabsMode"].as_str(),
        Some("module" | "hover" | "belowImage" | "inline")
    ) {
        zone["tabsMode"] = json!("inline");
    }
    if !matches!(
        zone["tabsStyle"].as_str(),
        Some("compact" | "labelOnly" | "coverOnly" | "standard" | "auto" | "selectedOnly")
    ) {
        zone["tabsStyle"] = json!("standard");
    }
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
        rule["shaped"] = json!(t["shaped"] == true);
        tools.push(rule);
    }
    for (idx, id) in TOOLS.iter().enumerate() {
        if !tools.iter().any(|v| v["id"] == *id) {
            tools.push(json!({"id":id,"visible":true,"overflowOnly":idx>=3,"shaped":false}));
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
    // Missing in Flutter-era profiles. Keep sub-percent slider values intact.
    zone["moduleFrame"] = json!(zone["moduleFrame"].as_f64().unwrap_or(0.).clamp(0., 100.));
    zone["tabsMaxWidth"] = json!(
        zone["tabsMaxWidth"]
            .as_f64()
            .unwrap_or(176.)
            .clamp(120., 280.)
            .round() as u32
    );
    let mut hidden = Vec::new();
    for id in zone["hiddenModules"]
        .as_array()
        .into_iter()
        .flatten()
        .filter_map(Value::as_str)
    {
        if MODULES.contains(&id) && !hidden.contains(&id) {
            hidden.push(id);
        }
    }
    zone["hiddenModules"] = json!(hidden);
    let mode = position(zone);
    set_position(zone, mode);
    zone["position"] = json!(mode);
}

// Mirrors PtiloDetailZoneConfig.fromLegacyStore. The old scattered preferences
// are consulted only when a complete customization document is absent.
fn legacy_zone(raw: &Value) -> Value {
    let mut zone = json!({
        "sidebarSide":raw["side"], "sidebarPinned":raw["pinned"], "sidebarWidth":raw["width"],
        "autoAdaptForNarrowWidth":raw["auto"], "narrowWidthFallbackStyle":raw["fallback"],
        "compactButtons":raw["compact"], "moduleOrder":raw["order"],
    });
    normalize(&mut zone);
    let mode = match raw["style"].as_str() {
        Some("center" | "floatingCenter" | "floating_center") => Position::FloatingCenter,
        Some("domeSheet" | "dome_expand") => Position::DomeSheet,
        Some("fullFloating" | "floating") => Position::FullFloating,
        Some("floatingLeft") => Position::FloatingLeft,
        Some("floatingRight") => Position::FloatingRight,
        Some("dockedLeft" | "docked_left") => {
            zone["sidebarSide"] = json!("left");
            position(&zone)
        }
        _ => position(&zone),
    };
    if let Some(entries) = raw["modules"].as_array() {
        zone["moduleOrder"] = json!(entries.iter().map(|e| &e["id"]).collect::<Vec<_>>());
        zone["hiddenModules"] = json!(
            entries
                .iter()
                .filter(|e| e["visible"] == false)
                .map(|e| &e["id"])
                .collect::<Vec<_>>()
        );
    }
    for rule in zone["toolbarActions"].as_array_mut().unwrap() {
        if (rule["id"] == "bubble" && raw["bubble"] == false)
            || (rule["id"] == "layout" && raw["layout"] == false)
        {
            rule["overflowOnly"] = json!(true);
        }
    }
    set_position(&mut zone, mode);
    zone
}

fn hydrate(config: &Value, legacy: &Value) -> Value {
    let mut zone = config
        .get("default")
        .or_else(|| config.get("globalZone"))
        .filter(|z| z.is_object())
        .cloned()
        .unwrap_or_else(|| legacy_zone(legacy));
    let mut contexts = config
        .get("contexts")
        .or_else(|| config.get("contextOverrides"))
        .and_then(Value::as_object)
        .cloned()
        .unwrap_or_default();
    contexts.retain(|id, v| {
        if id.is_empty() || !v.is_object() {
            return false;
        }
        normalize(v);
        true
    });
    normalize(&mut zone);
    json!({"globalZone":zone,"contextOverrides":contexts})
}

fn patch_valid(fields: &Value) -> bool {
    fields.as_object().is_some_and(|map| {
        !map.is_empty()
            && map.iter().all(|(k, v)| match k.as_str() {
                "tabsMode" => matches!(
                    v.as_str(),
                    Some("inline" | "hover" | "belowImage" | "module")
                ),
                "tabsStyle" => matches!(
                    v.as_str(),
                    Some(
                        "compact"
                            | "labelOnly"
                            | "coverOnly"
                            | "standard"
                            | "auto"
                            | "selectedOnly"
                    )
                ),
                "sidebarSide" => matches!(v.as_str(), Some("left" | "right")),
                "presentationStyle" => matches!(
                    v.as_str(),
                    Some("sidePanel" | "floatingCenter" | "domeSheet")
                ),
                "narrowWidthFallbackStyle" => {
                    matches!(v.as_str(), Some("floatingCenter" | "domeSheet"))
                }
                "sidebarWidth" | "tabsMaxWidth" | "moduleFrame" => v.is_number(),
                "sidebarPinned"
                | "autoAdaptForNarrowWidth"
                | "showDragHandle"
                | "showDragOut"
                | "compactButtons"
                | "freeFloating"
                | "tabsShowCloseButton" => v.is_boolean(),
                "moduleOrder" | "hiddenModules" | "toolbarActions" => v.is_array(),
                _ => false,
            })
    })
}

pub fn edit(mut config: Value, scope: &str, change: Edit) -> Option<Value> {
    if !config.is_object() {
        return None;
    }
    let (scope, effective) = scope
        .strip_prefix("effective:")
        .map_or((scope, false), |s| (s, true));
    if scope != "global" && context(scope) != scope {
        return None;
    }
    if let Edit::Hydrate { legacy } = change {
        return Some(hydrate(&config, &legacy));
    }
    if !config["contextOverrides"].is_null() && !config["contextOverrides"].is_object() {
        return None;
    }
    let global = scope == "global" || (effective && !config["contextOverrides"][scope].is_object());
    let mut zone = if global {
        config["globalZone"].clone()
    } else {
        config["contextOverrides"][scope]
            .as_object()
            .cloned()
            .map(Value::Object)
            .unwrap_or_else(|| config["globalZone"].clone())
    };
    if !zone.is_object() {
        return None;
    }
    normalize(&mut zone);
    match change {
        Edit::Hydrate { .. } => unreachable!(),
        Edit::Copy => {
            zone = config["globalZone"].clone();
            if !zone.is_object() {
                return None;
            }
        }
        Edit::Reset if !global => {
            config["contextOverrides"].as_object_mut()?.remove(scope)?;
            return Some(config);
        }
        Edit::Reset => {
            zone = json!({});
            config["imageLoadFrame"] = json!({"enabled":true,"style":"auto","showCenterIndicator":true,
                "indicatorStyle":"circular_wavy","showPercentage":true});
            if let Some(interaction) = config["imageInteraction"].as_object_mut() {
                interaction.insert("wheelHorizontalScroll".into(), json!(true));
                interaction.insert("swipeSwitchArtwork".into(), json!(false));
            }
        }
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
            if !patch_valid(&fields) {
                return None;
            }
            let slot = zone["moduleOrder"]
                .as_array()?
                .iter()
                .position(|x| x == "tabs");
            // A compact editor omits dormant tabs from both its item and hidden lists.
            let hidden_tabs = zone["tabsMode"] != "module"
                && fields.get("hiddenModules").is_some()
                && zone["hiddenModules"]
                    .as_array()?
                    .iter()
                    .any(|id| id == "tabs");
            zone.as_object_mut()?.extend(fields.as_object()?.clone());
            if hidden_tabs {
                zone["hiddenModules"].as_array_mut()?.push(json!("tabs"));
            }
            if fields.get("moduleOrder").is_some()
                && zone["tabsMode"] != "module"
                && let Some(i) = slot
            {
                let list = zone["moduleOrder"].as_array_mut()?;
                list.retain(|x| x != "tabs");
                list.insert(i.min(list.len()), json!("tabs"));
            }
        }
        Edit::Place { id, placement } => {
            let rule = zone["toolbarActions"]
                .as_array_mut()?
                .iter_mut()
                .find(|x| x["id"] == id)?;
            rule["visible"] = json!(!matches!(placement, Placement::Hidden));
            rule["overflowOnly"] = json!(matches!(placement, Placement::Overflow));
        }
        Edit::Reorder { id, target, tool } => {
            if id == target {
                return None;
            }
            let skip = !tool && zone["tabsMode"] != "module";
            let list = zone[if tool {
                "toolbarActions"
            } else {
                "moduleOrder"
            }]
            .as_array_mut()?;
            let slot = list.iter().position(|x| skip && x == "tabs");
            if let Some(i) = slot {
                list.remove(i);
            }
            let locate = |id: &str| {
                list.iter()
                    .position(|x| if tool { x["id"] == id } else { x == id })
            };
            let from = locate(&id)?;
            let to = locate(&target)?;
            let moved = list.remove(from);
            list.insert(to, moved);
            if let Some(i) = slot {
                list.insert(i, json!("tabs"));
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
            if !MODULES.contains(&id.as_str()) || (id == "tabs" && zone["tabsMode"] != "module") {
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

#[cfg(test)]
#[path = "layout_tests.rs"]
mod layout_tests;
