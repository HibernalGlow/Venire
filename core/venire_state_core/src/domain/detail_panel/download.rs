//! Same artwork lookup as Flutter findPtiloArtworkDownloadTask. Keep the
//! unbounded queue, task descriptions and source URLs off the UI bridge.
use serde_json::{Value, json};

pub fn project(rows: &[Value], source: &str, native: &str) -> Value {
    if source.trim().is_empty() || native.trim().is_empty() {
        return Value::Null;
    }
    let key = format!("{source}:{native}");
    let task = rows.iter().find(|t| t["taskId"] == key).or_else(|| {
        let number = native.parse::<u64>().ok().filter(|&n| n > 0)?;
        rows.iter().find(|t| {
            t["workId"].as_u64() == Some(number)
                && t["sourceId"]
                    .as_str()
                    .is_none_or(|s| s.is_empty() || s == source)
                && t["taskId"]
                    .as_str()
                    .is_some_and(|id| !id.is_empty() && !id.contains(":novel:"))
        })
    });
    let Some(row) = task else { return Value::Null };
    let state = match row["status"].as_str() {
        Some("queued" | "running" | "downloading") => "pending",
        Some("completed") => "ready",
        Some("failed" | "cancelled") => "failed",
        _ => return Value::Null,
    };
    let progress = row["progress"].as_f64().unwrap_or_default().clamp(0., 1.);
    json!({
        "state":state,"taskId":row["taskId"],
        "progress":if state == "pending" && progress > 0.12 && progress < 1. {
            Some(progress)
        } else {None},
        "outputPath":if state == "ready" {row["outputPath"].as_str()} else {None},
        "error":if state == "failed" {row["errorMessage"].as_str()} else {None},
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn exact_precedes_numeric_and_other_sites_never_match() {
        let fallback = json!({"taskId":"old","workId":42,"status":"failed","errorMessage":"io"});
        let task = json!({"taskId":"pixiv:42","status":"downloading","progress":0.615,"outputPath":"/partial"});
        let result = project(&[fallback.clone(), task], "pixiv", "42");
        assert_eq!(result["state"], "pending");
        assert_eq!(result["progress"], 0.615);
        assert!(result["outputPath"].is_null());
        assert_eq!(project(&[fallback], "pixiv", "42")["error"], "io");
        for (id, source) in [("site:42", "site"), ("pixiv:novel:42", "pixiv")] {
            assert!(
                project(
                    &[json!({"taskId":id,"workId":42,"sourceId":source,"status":"completed"})],
                    "pixiv",
                    "42"
                )
                .is_null()
            );
        }
    }
    #[test]
    fn threshold_and_terminal_states() {
        let row = |status: &str| {
            project(
                &[json!({"taskId":"site:a","progress":0.12,"status":status,"outputPath":"out"})],
                "site",
                "a",
            )
        };
        assert!(row("queued")["progress"].is_null());
        assert_eq!(row("cancelled")["state"], "failed");
        assert_eq!(row("completed")["outputPath"], "out");
        assert!(row("paused").is_null());
    }
}
