//! A selection is the user's default plus toggled IDs, independent of the
//! current page. Only the visible chapter labels cross the UI boundary.
use super::center::{PAGE, field};
use serde::Deserialize;
use serde_json::{Value, json};
use std::collections::HashSet;

#[derive(Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Selection {
    pub page: usize,
    pub excluded_by_default: bool,
    pub toggles: HashSet<String>,
    pub ascending: bool,
}

fn novel_id(task: &Value) -> Option<&str> {
    if task["sourceId"] != "pixiv" {
        return None;
    }
    field(task, "nativeId")
        .strip_prefix("novel:")
        .filter(|s| s.parse::<u64>().is_ok_and(|id| id > 0))
}

impl Selection {
    /// Pixiv presents chapters in series order, which may differ from ID order.
    /// Keep that order and reuse already downloaded text where available.
    pub fn project_series(
        &self,
        series: &Value,
        tasks: &[Value],
        export: bool,
    ) -> Result<Value, &'static str> {
        if series["fullyLoaded"] != true {
            return Err("Incomplete series");
        }
        let paths: std::collections::HashMap<_, _> = tasks
            .iter()
            .filter(|r| r["status"] == "completed")
            .filter_map(|r| Some((novel_id(r)?.parse::<u64>().ok()?, field(r, "outputPath"))))
            .collect();
        let chapters: Vec<Value> = series["items"]
            .as_array()
            .ok_or("Missing chapters")?
            .iter()
            .map(|r| {
                let id = r["id"]
                    .as_u64()
                    .filter(|id| *id > 0)
                    .ok_or("Invalid chapter")?;
                Ok(
                    json!({"sourceId":"pixiv","nativeId":format!("novel:{id}"),"title":r["title"],
                    "outputPath":paths.get(&id), "authorName":r["authorName"]}),
                )
            })
            .collect::<Result<_, &str>>()?;
        Ok(self.project(&chapters, export))
    }

    pub fn project(&self, rows: &[Value], export: bool) -> Value {
        let mut seen = HashSet::new();
        let mut entries: Vec<_> = rows
            .iter()
            .filter_map(|r| {
                let id = novel_id(r)?;
                if !seen.insert(id) {
                    return None;
                }
                let selected = self.excluded_by_default == self.toggles.contains(id);
                Some((id, r, selected))
            })
            .collect();
        if self.ascending {
            entries.sort_by_key(|(id, _, _)| id.parse::<u64>().unwrap_or_default());
        }
        let total = entries.len();
        let count = entries.iter().filter(|e| e.2).count();
        let pages = total.div_ceil(PAGE).max(1);
        let page = self.page.min(pages - 1);
        let items: Vec<_> = entries
            .into_iter()
            .enumerate()
            .filter_map(|(index, (id, r, selected))| {
                if export {
                    return selected
                        .then(|| json!({"id":id,"title":r["title"],"path":r["outputPath"],"authorName":field(r,"authorName")}));
                }
                (index / PAGE == page)
                    .then(|| json!({"id":id,"title":r["title"],"selected":selected}))
            })
            .collect();
        json!({"total":total,"count":count,"page":page,"pages":pages,"items":items})
    }
}

#[test]
fn series_preserves_chapter_order_and_reuses_only_complete_downloads() {
    let mut series = json!({"fullyLoaded":false,"items":[{"id":20,"title":"one"},{"id":9,"title":"two"},{"id":20}]});
    let selection = Selection::default();
    assert!(selection.project_series(&series, &[], true).is_err());
    series["fullyLoaded"] = json!(true);
    let tasks = vec![
        json!({"sourceId":"pixiv","nativeId":"novel:20","status":"completed","outputPath":"20.txt"}),
        json!({"sourceId":"pixiv","nativeId":"novel:9","status":"failed","outputPath":"9.txt"}),
    ];
    let page = selection.project_series(&series, &tasks, true).unwrap();
    assert_eq!(page["count"], 2);
    assert_eq!(page["items"][0]["id"], "20");
    assert_eq!(page["items"][0]["path"], "20.txt");
    assert!(page["items"][1]["path"].is_null());
}

#[test]
fn cross_page_selection_preserves_order_and_rejects_unknown_ids() {
    let rows: Vec<_> = (1..=30)
        .rev()
        .map(|n| json!({"sourceId":"pixiv","nativeId":format!("novel:{n}"),"outputPath":"/book"}))
        .collect();
    let sel: Selection = serde_json::from_value(
        json!({"page":1,"toggles":["2","30","31"],"ascending":true,"excludedByDefault":true}),
    )
    .unwrap();
    let p = sel.project(&rows, false);
    assert_eq!(p["count"], 2);
    assert_eq!(p["items"].as_array().unwrap().len(), 6);
    assert!(p["items"][0].get("path").is_none());
    let items = sel.project(&rows, true);
    assert_eq!(items["items"][0]["id"], "2");
    assert_eq!(items["items"][1]["id"], "30");
}
