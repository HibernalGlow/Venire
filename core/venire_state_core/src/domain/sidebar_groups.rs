//! Desktop navigation preferences. The settings store owns the saved value.
//! A dialog can discard its returned draft without changing another workspace.
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

#[derive(Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
pub struct SidebarGroupsRequest {
    /// Destination id -> original section, including temporarily hidden entries.
    pub defaults: BTreeMap<String, String>,
    pub saved: String,
    pub edit: Option<SidebarGroupEdit>,
}

#[derive(Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[serde(tag = "op", rename_all = "camelCase")]
pub enum SidebarGroupEdit {
    Create { name: String },
    Rename { group: String, name: String },
    Assign { entry: String, group: String },
    Remove { group: String },
    Reset,
}

#[derive(Default, Deserialize, Serialize, PartialEq, Clone)]
#[serde(default)]
struct Preferences {
    revision: u64,
    names: BTreeMap<String, String>,
    members: BTreeMap<String, String>,
}

#[derive(Serialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
pub struct SidebarGroup {
    pub id: String,
    pub name: String,
    pub custom: bool,
}

#[derive(Serialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
pub struct SidebarGroupsView {
    pub saved: String,
    pub groups: Vec<SidebarGroup>,
    pub members: BTreeMap<String, String>,
    pub created: Option<String>,
}

fn builtin(label: &str) -> String {
    if label.is_empty() {
        String::new()
    } else {
        format!("builtin:{label}")
    }
}

fn valid_name(raw: &str) -> bool {
    !raw.is_empty() && raw.chars().count() <= 32 && !raw.chars().any(char::is_control)
}

fn sections(defaults: &BTreeMap<String, String>, prefs: &Preferences) -> BTreeMap<String, String> {
    let mut names: BTreeMap<_, _> = defaults
        .values()
        .filter(|s| !s.is_empty())
        .map(|name| (builtin(name), name.clone()))
        .collect();
    for (id, name) in &prefs.names {
        if (names.contains_key(id) || id.starts_with("custom:")) && valid_name(name.trim()) {
            names.insert(id.clone(), name.trim().into());
        }
    }
    names
}

pub fn resolve(req: SidebarGroupsRequest) -> Result<SidebarGroupsView, String> {
    let mut prefs: Preferences = serde_json::from_str(&req.saved).unwrap_or_default();
    let mut groups = sections(&req.defaults, &prefs);
    let mut created = None;
    if let Some(edit) = req.edit {
        let before = prefs.clone();
        let check = |id: &str, name: &str| -> Result<(), String> {
            if !valid_name(name) {
                return Err("invalidName".into());
            }
            if groups
                .iter()
                .any(|(key, value)| key != id && value.to_lowercase() == name.to_lowercase())
            {
                return Err("duplicateName".into());
            }
            Ok(())
        };
        match edit {
            SidebarGroupEdit::Create { name } => {
                let name = name.trim();
                check("", name)?;
                let id = (1_u64..)
                    .map(|i| format!("custom:{i}"))
                    .find(|id| !prefs.names.contains_key(id))
                    .unwrap();
                prefs.names.insert(id.clone(), name.into());
                created = Some(id);
            }
            SidebarGroupEdit::Rename { group, name } => {
                if !groups.contains_key(&group) {
                    return Err("unknownGroup".into());
                }
                let name = name.trim();
                check(&group, name)?;
                if builtin(name) == group {
                    prefs.names.remove(&group);
                } else {
                    prefs.names.insert(group, name.into());
                }
            }
            SidebarGroupEdit::Assign { entry, group } => {
                let original = req.defaults.get(&entry).ok_or("unknownEntry")?;
                if !group.is_empty() && !groups.contains_key(&group) {
                    return Err("unknownGroup".into());
                }
                if builtin(original) == group {
                    prefs.members.remove(&entry);
                } else {
                    prefs.members.insert(entry, group);
                }
            }
            SidebarGroupEdit::Remove { group } => {
                if !group.starts_with("custom:") || prefs.names.remove(&group).is_none() {
                    return Err("unknownGroup".into());
                }
                prefs.members.retain(|_, id| *id != group);
            }
            SidebarGroupEdit::Reset => {
                prefs.members.clear();
                prefs.names.clear();
            }
        }
        if before != prefs {
            prefs.revision = before.revision.saturating_add(1);
            groups = sections(&req.defaults, &prefs);
        }
    }
    let members = req
        .defaults
        .into_iter()
        .map(|(entry, label)| {
            let id = prefs
                .members
                .get(&entry)
                .filter(|id| id.is_empty() || groups.contains_key(*id))
                .cloned()
                .unwrap_or_else(|| builtin(&label));
            (entry, id)
        })
        .collect();
    let groups = groups
        .into_iter()
        .map(|(id, name)| SidebarGroup {
            custom: id.starts_with("custom:"),
            id,
            name,
        })
        .collect();
    Ok(SidebarGroupsView {
        saved: serde_json::to_string(&prefs).map_err(|e| e.to_string())?,
        groups,
        members,
        created,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::{Value, json};

    fn run(saved: &str, edit: Value) -> Result<SidebarGroupsView, String> {
        resolve(
            serde_json::from_value(json!({
                "defaults": {"search":"探索", "downloads":"工具","settings":"工具"},
                "saved":saved, "edit":edit
            }))
            .unwrap(),
        )
    }

    #[test]
    fn rename_and_move_survive_reload_without_renaming_new_entries() {
        let view = run("", json!({"op":"create","name":"  常用  "})).unwrap();
        let id = view.created.unwrap();
        let view = run(
            &view.saved,
            json!({"op":"assign","entry":"downloads","group":id}),
        )
        .unwrap();
        let view = run(&view.saved, json!({"op":"rename","group":id,"name":"归档"})).unwrap();
        let view = run(&view.saved, Value::Null).unwrap();
        assert_eq!(view.members["downloads"], id);
        assert_eq!(
            view.groups.iter().find(|g| g.id == id).unwrap().name,
            "归档"
        );
        assert_ne!(view.members["settings"], id);
        let view = run(&view.saved, json!({"op":"remove","group":id})).unwrap();
        assert_eq!(view.members["downloads"], view.members["settings"]);
        assert_eq!(view.groups.len(), 2);
    }

    #[test]
    fn default_name_ungroup_reset_and_atomic_validation() {
        let initial = run("broken", Value::Null).unwrap();
        let tools = &initial.members["settings"];
        let rename = json!({"op":"rename","group":tools,"name":"Work"});
        let view = run(&initial.saved, rename.clone()).unwrap();
        assert_eq!(view.members, initial.members);
        assert_eq!(run(&view.saved, rename).unwrap().saved, view.saved);
        for bad in ["", "    ", "line\nbreak", &"名".repeat(33)] {
            assert_eq!(
                run(&view.saved, json!({"op":"create","name":bad}))
                    .err()
                    .unwrap(),
                "invalidName"
            );
        }
        assert_eq!(
            run(&view.saved, json!({"op":"create","name":" work "}))
                .err()
                .unwrap(),
            "duplicateName"
        );
        assert!(run(&view.saved, json!({"op":"remove","group":tools})).is_err());
        assert!(
            run(
                &view.saved,
                json!({"op":"assign","entry":"search","group":"missing"})
            )
            .is_err()
        );
        let view = run(
            &view.saved,
            json!({"op":"assign","entry":"search","group":""}),
        )
        .unwrap();
        assert_eq!(view.members["search"], "");
        let view = run(&view.saved, json!({"op":"reset"})).unwrap();
        assert_eq!(view.members, initial.members);
        assert!(view.groups.iter().any(|g| g.name == "工具"));
    }
}
