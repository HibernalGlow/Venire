//! Read-only projection over the persistent Ptilo and Rossi queues.
//! A page is a viewport response, not another copy of the queue in app state.
use serde::Deserialize;
use serde_json::{Value, json};
use std::collections::HashSet;

pub const PAGE: usize = 24;

#[derive(Default, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Query {
    pub source: String,
    pub tab: String,
    pub status: String,
    pub grouping: String,
    pub page: usize,
    pub search: String,
    pub file_status: String,
}

pub fn field<'a>(row: &'a Value, key: &str) -> &'a str {
    row[key].as_str().unwrap_or_default()
}

pub fn active(row: &Value) -> bool {
    matches!(field(row, "status"), "queued" | "downloading" | "running")
}

pub fn can_repeat(row: &Value) -> bool {
    let id = field(row, "nativeId");
    if field(row, "sourceId") == "pixiv" {
        return id
            .strip_prefix("novel:")
            .unwrap_or(id)
            .parse::<u64>()
            .is_ok_and(|v| v > 0);
    }
    let url = field(row, "mediaUrl");
    (url.starts_with("https://") || url.starts_with("http://")) && !id.is_empty()
}

fn rossi_owned(row: &Value) -> bool {
    row["isFromRossi"] == true || field(row, "downloadedBy").eq_ignore_ascii_case("rossi")
}

fn in_scope(row: &Value, q: &Query) -> bool {
    q.source.is_empty()
        || field(row, "sourceId").eq_ignore_ascii_case(&q.source)
        || (q.source == "rossi" && rossi_owned(row))
}

pub fn command_targets<'a>(rows: &'a [Value], q: &Query, op: &str) -> Vec<&'a Value> {
    rows.iter()
        .filter(|row| {
            in_scope(row, q)
                && match op {
                    "pauseAll" => active(row),
                    "resumeAll" => row["status"] == "paused",
                    "cancelAll" => active(row) || row["status"] == "paused",
                    "retryAll" => {
                        matches!(field(row, "status"), "failed" | "cancelled")
                            && (row["isFromRossi"] == true || can_repeat(row))
                    }
                    "clearCompleted" => row["status"] == "completed" && !rossi_owned(row),
                    _ => false,
                }
        })
        .collect()
}

fn matches_tab(row: &Value, q: &Query) -> bool {
    match q.tab.as_str() {
        "active" => match q.status.as_str() {
            "running" => matches!(field(row, "status"), "running" | "downloading"),
            "paused" | "queued" => row["status"] == q.status,
            _ => active(row) || row["status"] == "paused",
        },
        "completed" => row["status"] == "completed",
        "failed" => matches!(field(row, "status"), "failed" | "cancelled"),
        _ => true,
    }
}

pub fn project(mut rows: Vec<Value>, q: &Query, history: Value) -> Value {
    let mut seen = HashSet::new();
    rows.retain(|r| {
        in_scope(r, q)
            && !field(r, "taskId").is_empty()
            && seen.insert(field(r, "taskId").to_owned())
    });
    let all = rows.len();
    let count = |status: &str| rows.iter().filter(|r| r["status"] == status).count();
    let running = rows.iter().filter(|r| active(r)).count();
    let paused = count("paused");
    let completed = count("completed");
    let failed = count("failed") + count("cancelled");
    let mut paths = HashSet::new();
    let bytes: u64 = rows
        .iter()
        .filter(|r| {
            let path = field(r, "outputPath");
            path.is_empty() || paths.insert((path, field(r, "chapterId")))
        })
        .map(|r| r["downloadedBytes"].as_u64().unwrap_or(0))
        .sum();
    let transferred = rows
        .iter()
        .filter(|r| active(r))
        .map(|r| r["downloadedBytes"].as_u64().unwrap_or(0))
        .sum::<u64>();
    let clearable = command_targets(&rows, q, "clearCompleted").len();
    let retryable = command_targets(&rows, q, "retryAll").len();
    let history_total = history["totalCount"].as_u64().unwrap_or(0);
    let mut result = json!({"all":all,"active":running+paused,"running":running,"queued":count("queued"),
        "paused":paused,"failed":failed,"completed":completed,"bytes":bytes,"clearable":clearable,
        "retryable":retryable,"transferred":transferred,"history":history_total,"existing":history["existingCount"].as_u64().unwrap_or(0),
        "missing":history["missingCount"].as_u64().unwrap_or(0)});
    let history_mode = q.tab == "history";
    let (total, mut items) = if history_mode {
        let n = match q.file_status.as_str() {
            "exists" => result["existing"].as_u64().unwrap_or(0),
            "missing" => result["missing"].as_u64().unwrap_or(0),
            _ => history_total,
        };
        (
            n as usize,
            history["items"].as_array().cloned().unwrap_or_default(),
        )
    } else {
        rows.retain(|r| matches_tab(r, q));
        rows.sort_by(|a, b| {
            let group = match q.grouping.as_str() {
                "source" => field(a, "sourceId").cmp(field(b, "sourceId")),
                "work" => (field(a, "sourceId"), field(a, "nativeId"))
                    .cmp(&(field(b, "sourceId"), field(b, "nativeId"))),
                _ => std::cmp::Ordering::Equal,
            };
            group.then_with(|| b["updatedAt"].as_i64().cmp(&a["updatedAt"].as_i64()))
        });
        (
            rows.len(),
            rows.into_iter()
                .skip(q.page.saturating_mul(PAGE))
                .take(PAGE)
                .collect(),
        )
    };
    for row in &mut items {
        let shared_rossi = rossi_owned(row) && row["isFromRossi"] != true;
        row["canRedownload"] = json!(!shared_rossi && can_repeat(row));
        if shared_rossi {
            row["sharedRossi"] = json!(true);
        }
        if let Some(map) = row.as_object_mut() {
            map.remove("mediaReferer");
            map.remove("tags");
        }
    }
    result["matched"] = json!(total);
    result["pages"] = json!(total.div_ceil(PAGE).max(1));
    result["items"] = json!(items);
    result
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn rossi_includes_shared_records_without_routing_them_to_plugin_controls() {
        let rows = vec![
            json!({"taskId":"site:2","sourceId":"site","nativeId":"2","status":"completed","downloadedBy":"rossi","mediaUrl":"https://example.test/cover"}),
            json!({"taskId":"rossi:4","sourceId":"rossi","status":"completed","isFromRossi":true}),
            json!({"taskId":"site:5","sourceId":"site","status":"completed"}),
        ];
        let q = Query {
            source: "rossi".into(),
            ..Default::default()
        };
        let p = project(rows, &q, Value::Null);
        assert_eq!(p["all"], 2);
        assert_eq!(p["clearable"], 0);
        assert_eq!(p["items"][0]["sharedRossi"], true);
        assert_eq!(p["items"][0]["canRedownload"], false);
        assert!(p["items"][0].get("isFromRossi").is_none());
    }
    #[test]
    fn mixed_sources_keep_opaque_ids_and_batch_scope() {
        let rows = vec![
            json!({"taskId":"rossi:4","sourceId":"rossi","status":"failed","isFromRossi":true}),
            json!({"taskId":"pixiv:novel:12","sourceId":"pixiv","nativeId":"novel:12","status":"failed"}),
            json!({"taskId":"site:8:x","sourceId":"site","status":"paused"}),
        ];
        let mut q = Query {
            source: "pixiv".into(),
            ..Default::default()
        };
        assert_eq!(
            command_targets(&rows, &q, "retryAll")[0]["taskId"],
            "pixiv:novel:12"
        );
        assert_eq!(project(rows.clone(), &q, Value::Null)["failed"], 1);
        q.source.clear();
        q.tab = "active".into();
        let p = project(rows, &q, Value::Null);
        assert_eq!(p["active"], 1);
        assert_eq!(p["running"], 0);
        assert_eq!(p["items"][0]["taskId"], "site:8:x");
    }
    #[test]
    fn cancelled_is_retryable_and_published_chapters_are_protected() {
        let rows = vec![
            json!({"taskId":"pixiv:8","nativeId":"8","sourceId":"pixiv","status":"cancelled"}),
            json!({"taskId":"rossi:a","sourceId":"rossi","status":"completed","isFromRossi":true}),
            json!({"taskId":"other:x","sourceId":"other","status":"completed"}),
        ];
        let q = Query {
            tab: "failed".into(),
            ..Default::default()
        };
        assert_eq!(
            command_targets(&rows, &q, "clearCompleted")[0]["taskId"],
            "other:x"
        );
        let p = project(rows, &q, Value::Null);
        for field in ["failed", "retryable", "clearable", "matched"] {
            assert_eq!(p[field], 1);
        }
        assert_eq!(p["items"][0]["status"], "cancelled");
    }

    #[test]
    fn filtered_history_uses_matching_total_and_keeps_destination() {
        let q = Query {
            tab: "history".into(),
            file_status: "missing".into(),
            ..Default::default()
        };
        let p = project(
            vec![],
            &q,
            json!({"totalCount":99,"missingCount":25,"existingCount":74,
            "items":[{"sourceId":"pixiv","nativeId":"novel:4","outputPath":"/tmp/book.txt","mediaReferer":"secret"}]}),
        );
        assert_eq!(p["matched"], 25);
        assert_eq!(p["pages"], 2);
        assert_eq!(p["items"][0]["canRedownload"], true);
        assert_eq!(p["items"][0]["outputPath"], "/tmp/book.txt");
        assert!(p["items"][0].get("mediaReferer").is_none());
    }
    #[test]
    fn bounded_page_for_large_queue() {
        let rows=(0..10000).map(|i|json!({"taskId":i.to_string(),"updatedAt":i,"status":"completed","downloadedBytes":25})).collect();
        let p = project(
            rows,
            &Query {
                page: 1,
                ..Default::default()
            },
            Value::Null,
        );
        assert_eq!(p["items"].as_array().unwrap().len(), PAGE);
        assert_eq!(p["items"][0]["updatedAt"], 9999 - PAGE);
        assert_eq!(p["bytes"], 250000);
    }
}
