//! Application adapter. Read the same queue and archive as Flutter, keeping
//! credentials, local paths and unbounded result sets on the native side.
use crate::{dispatch_blocking, facades::normalize_rpc_envelope};
use serde_json::{Value, json};
use std::collections::HashSet;
use std::sync::{LazyLock, Mutex};
use std::time::{Duration, Instant};
use venire_state_core::domain::download::center::{self, Query, field};

type Reply = Result<Value, String>;

fn rpc(method: &str, params: Value) -> Reply {
    let raw = normalize_rpc_envelope(dispatch_blocking(method, &params.to_string()));
    let mut response: Value = serde_json::from_str(&raw).map_err(|e| format!("{method}: {e}"))?;
    if response["ok"] != true {
        return Err(response["error"]["message"]
            .as_str()
            .or_else(|| response["error"].as_str())
            .unwrap_or(method)
            .into());
    }
    Ok(response["data"].take())
}

fn tasks() -> Result<Vec<Value>, String> {
    match rpc("tasks.list", json!({}))? {
        Value::Array(rows) => Ok(rows),
        _ => Err("Invalid tasks.list response".into()),
    }
}

fn history(q: &Query) -> Reply {
    if q.source == "rossi" {
        return Ok(json!({"items":[]}));
    }
    let viewing = q.tab == "history";
    let fetch = |offset: usize, limit: usize| {
        rpc(
            "tasks.history.list",
            json!({
                "sourceId":q.source,"query":if viewing {q.search.as_str()}else{""},
                "fileStatus":q.file_status,"offset":offset,"limit":limit
            }),
        )
    };
    if !viewing {
        return fetch(0, 1);
    }
    if !q.oldest_first {
        return fetch(q.page.saturating_mul(center::PAGE), center::PAGE);
    }
    let mut head = fetch(0, center::PAGE)?;
    let (offset, limit) = center::oldest_history_window(q, &head);
    if offset == 0 {
        if let Some(items) = head["items"].as_array_mut() {
            items.truncate(limit);
        }
        return Ok(head);
    }
    fetch(offset, limit)
}

fn command(op: &str, id: &str) -> Reply {
    let (method, flag) = match op {
        "pause" => ("tasks.pause", "paused"),
        "cancel" => ("tasks.cancel", "cancelled"),
        "delete" => ("tasks.delete", "deleted"),
        "deleteHistory" => ("tasks.history.delete", "deleted"),
        _ => return Err("Unknown download command".into()),
    };
    let response = rpc(method, json!({"taskId":id}))?;
    if response[flag] != true {
        return Err(format!("{method}: {id}"));
    }
    Ok(response)
}

static IN_FLIGHT: LazyLock<Mutex<HashSet<String>>> = LazyLock::new(Default::default);
struct Claim(String);
impl Drop for Claim {
    fn drop(&mut self) {
        IN_FLIGHT
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .remove(&self.0);
    }
}
fn claim(id: &str) -> Result<Claim, String> {
    if id.trim().is_empty()
        || !IN_FLIGHT
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .insert(id.to_owned())
    {
        return Err("Task already running".into());
    }
    Ok(Claim(id.to_owned()))
}

fn repeat(row: &Value, force: bool) -> Reply {
    let id = field(row, "taskId");
    let _claim = claim(id)?;
    if !center::can_repeat(row) {
        return Err("Original unavailable".into());
    }
    if field(row, "sourceId") == "pixiv" {
        let native = field(row, "nativeId");
        if let Some(novel) = native.strip_prefix("novel:") {
            return rpc(
                "download.novel",
                json!({"novelId":novel.parse::<u64>().ok(),"title":row["title"],
                "destPath":row["outputPath"],"managedTaskId":id}),
            );
        }
        let mut args =
            json!({"illustId":native.parse::<u64>().ok(),"title":row["title"],"managedTaskId":id});
        args["pathTemplate"] = illustration_template()?;
        return rpc("download.illust", args);
    }
    let mut args = json!({"canonicalKey":id,"sourceId":row["sourceId"],"nativeId":row["nativeId"],
        "sourceDisplayName":row["sourceDisplayName"],"title":row["title"],"mediaUrl":row["mediaUrl"],
        "destFilePath":row["outputPath"],"forceRedownload":force});
    if let Some(referer) = row["mediaReferer"].as_str() {
        args["mediaHeaders"] = json!({"Referer":referer});
    }
    external(args)
}

fn external(args: Value) -> Reply {
    let queued = rpc("booru_download.enqueue", args)?;
    let task = &queued["task"];
    let id = field(task, "canonicalKey");
    if id.is_empty() || field(task, "destFilePath").is_empty() {
        return Err("Missing queued destination".into());
    }
    if queued["added"] != true {
        match field(task, "state") {
            "COMPLETED" if std::path::Path::new(field(task, "destFilePath")).is_file() => {
                return Ok(task.clone());
            }
            "PAUSED" | "RUNNING" => {
                rpc("tasks.resume", json!({"taskId":id}))?;
            }
            _ => {}
        }
    }
    let slot = id
        .rsplit_once(':')
        .map(|(_, slot)| slot)
        .filter(|s| s.starts_with("file-") || (s.starts_with('p') && s[1..].parse::<u32>().is_ok()))
        .unwrap_or("p0");
    rpc(
        "booru_download.execute_one",
        json!({
            "canonicalKey":id,"managedTaskId":id,"sourceId":task["sourceId"],"nativeId":task["nativeId"],
            "destFilePath":task["destFilePath"],"mediaUrl":task["mediaUrl"],"referer":task["mediaReferer"],"slot":slot
        }),
    )
}

fn illustration_template() -> Reply {
    let setting = rpc("settings.get", json!({"key":"download.pathTemplate"}))?;
    Ok(json!(
        setting["value"]
            .as_str()
            .filter(|v| !v.trim().is_empty())
            .unwrap_or("{source}/{artist}/{id}_{title}_p{page}.{ext}")
    ))
}

fn submit(input: &Value) -> Reply {
    let source = field(input, "sourceId");
    let native = field(input, "nativeId");
    if native.is_empty() || source.is_empty() || source == "rossi" {
        return Err("Missing media identity".into());
    }
    let id = format!("{source}:{native}");
    let _claim = claim(&id)?;
    if source == "pixiv" {
        let number = native
            .parse::<u64>()
            .ok()
            .filter(|n| *n > 0)
            .ok_or("Invalid illustration ID")?;
        let result = rpc(
            "download.illust",
            json!({"illustId":number,"title":input["title"],"pathTemplate":illustration_template()?,"managedTaskId":id}),
        )?;
        if result["illustId"] != number || result["files"].as_array().is_none_or(|v| v.is_empty()) {
            return Err("Incomplete artwork download".into());
        }
        return Ok(json!({"count":result["files"].as_array().unwrap().len()}));
    }
    let files = input["files"]
        .as_array()
        .filter(|v| !v.is_empty())
        .ok_or("Missing original")?;
    let mut errors = Vec::new();
    for (index, file) in files.iter().enumerate() {
        let url = field(file, "url");
        if !(url.starts_with("https://") || url.starts_with("http://")) {
            return Err("Invalid media URL".into());
        }
        let key = if index == 0 {
            id.clone()
        } else {
            format!("{id}:p{index}")
        };
        let mut args = json!({"sourceId":source,"nativeId":native,"sourceDisplayName":input["display"],
            "canonicalKey":key,"mediaUrl":url,"title":input["title"],"videoAttachment":file["video"]==true,
            "fileAttachment":index>0});
        if let Some(referer) = file["referer"].as_str() {
            args["mediaHeaders"] = json!({"Referer":referer});
        }
        if let Err(e) = external(args) {
            errors.push(e)
        }
    }
    if let Some(err) = errors.first() {
        return Err(err.clone());
    }
    Ok(json!({"count":files.len()}))
}

fn breeze(op: &str, params: Value) -> Reply {
    use venire_breeze_native::BreezeFacade;
    let raw = if op == "offline.center" {
        BreezeFacade::bookshelf_query(op.into(), params.to_string())
    } else {
        BreezeFacade::bookshelf_mutate(op.into(), params.to_string())
    };
    let mut result: Value = serde_json::from_str(&raw).map_err(|e| e.to_string())?;
    if result["ok"] != true {
        return Err(result["error"].to_string());
    }
    Ok(result["data"].take())
}

// Sample the current scope only. Changing sites or resuming a sleeping
// workspace establishes a fresh baseline, without charging existing files.
#[derive(Default)]
struct Rate {
    sample: Option<(String, Instant, u64, u64)>,
}
impl Rate {
    fn measure(&mut self, source: &str, now: Instant, bytes: u64) -> u64 {
        let mut speed = 0;
        if let Some((site, last, previous, previous_speed)) = &self.sample
            && site == source
        {
            let elapsed = now.saturating_duration_since(*last);
            if elapsed < Duration::from_millis(200) {
                return *previous_speed;
            }
            if elapsed <= Duration::from_secs(5) {
                speed = (bytes.saturating_sub(*previous) as f64 / elapsed.as_secs_f64()) as u64;
            }
        }
        self.sample = Some((source.into(), now, bytes, speed));
        speed
    }
}
static RATE: LazyLock<Mutex<Rate>> = LazyLock::new(Default::default);

fn novels(input: &Value, export: bool) -> Reply {
    let selection: venire_state_core::domain::download::novels::Selection =
        serde_json::from_value(input["selection"].clone()).map_err(|e| e.to_string())?;
    let mut data = if let Some(id) = input["seriesId"].as_u64().filter(|id| *id > 0) {
        let series = rpc("novel.series", json!({"seriesId":id}))?;
        selection.project_series(&series, &tasks()?, export)?
    } else {
        selection.project(&tasks()?, export)
    };
    if !export {
        return Ok(data);
    }
    let _claim = claim("export:novels")?;
    let mut items = data["items"].take();
    for item in items.as_array_mut().into_iter().flatten() {
        let path = item["path"].take();
        if input["mode"] == "merge"
            && let Some(file) = path.as_str().filter(|s| s.ends_with(".txt"))
            && let Ok(raw) = std::fs::read_to_string(file)
            && let Some((header, body)) = raw.split_once("\n================================\n\n")
            && header
                .lines()
                .any(|line| line.strip_prefix("ID: ") == item["id"].as_str())
        {
            item["content"] = json!(body.trim_end());
            if let Some(author) = header.lines().find_map(|s| s.strip_prefix("作者: ")) {
                item["authorName"] = json!(author);
            }
        }
    }
    let res = rpc(
        "download.novels",
        json!({"items":items,"mode":input["mode"],"format":input["format"],
        "bookTitle":input["outputTitle"],"outputDir":input["outputFolder"],"skipFailed":input["skipFailed"],"concurrency":3}),
    )?;
    Ok(
        json!({"count":res["completedCount"],"failed":res["failed"].as_array().map_or(0, Vec::len),
        "path":res["files"][0]}),
    )
}

// The desktop host owns the system trash. Re-read the persisted row before
// granting a single file, never a directory, plugin archive or arbitrary input.
fn trash_target(id: &str, expected: &str) -> Reply {
    use std::path::Path;
    let all = tasks()?;
    let row = all
        .iter()
        .find(|row| {
            row["taskId"] == id
                && row["status"] == "completed"
                && row["outputPath"] == expected
                && row["sourceId"] != "rossi"
                && !field(row, "downloadedBy").eq_ignore_ascii_case("rossi")
        })
        .ok_or("Download changed")?;
    let file = Path::new(field(row, "outputPath"));
    let root = rpc("download.default_dir", json!({}))?;
    let dir = Path::new(field(&root, "path"));
    if !dir.is_absolute()
        || !file.is_absolute()
        || !file.symlink_metadata().is_ok_and(|m| m.is_file())
        || !file
            .canonicalize()
            .map_err(|e| e.to_string())?
            .starts_with(dir.canonicalize().map_err(|e| e.to_string())?)
        || all
            .iter()
            .any(|other| other["taskId"] != id && other["outputPath"] == expected)
    {
        return Err("Expected one unshared download file in the current folder".into());
    }
    Ok(json!({"path":file}))
}

fn handle(mut args: Value) -> Reply {
    let op = field(&args, "op").to_owned();
    let id = field(&args, "id").to_owned();
    match op.as_str() {
        "trashTarget" => return trash_target(&id, field(&args, "expected")),
        "submitNovel" => {
            let novel = args["novelId"]
                .as_u64()
                .filter(|v| *v > 0)
                .ok_or("Invalid novel ID")?;
            let id = format!("pixiv:novel:{novel}");
            let _claim = claim(&id)?;
            rpc(
                "download.novel",
                json!({"novelId":novel,"title":args["title"],"managedTaskId":id}),
            )?;
            return Ok(json!({"count":1}));
        }
        "novelPage" | "exportNovels" => return novels(&args, op == "exportNovels"),
        "chapters" => return breeze("offline.enqueue", args),
        "control" => return breeze("offline.control", args),
        "artworkStatus" => {
            return Ok(venire_state_core::domain::detail_panel::download::project(
                &tasks()?, field(&args, "sourceId"), field(&args, "nativeId"),
            ));
        }
        "submit" => return submit(&args),
        "pause" | "cancel" | "delete" | "deleteHistory" => return command(&op, &id),
        "retry" | "resume" | "redownload" => {
            let mut list = rpc("booru_download.list", json!({}))?;
            let row = list["items"]
                .as_array_mut()
                .and_then(|v| v.iter_mut().find(|r| r["canonicalKey"] == id));
            if let Some(row) = row {
                row["taskId"] = json!(id);
                row["outputPath"] = row["destFilePath"].clone();
                return repeat(row, op == "redownload");
            }
            let data = rpc("tasks.history.list", json!({"query":id,"limit":1000}))?;
            let old = data["items"]
                .as_array()
                .and_then(|v| v.iter().find(|r| r["taskId"] == id))
                .ok_or("Task not found")?;
            return repeat(old, true);
        }
        _ => {}
    }
    let q: Query = serde_json::from_value(args["query"].take()).map_err(|e| e.to_string())?;
    let ptilo = args["ptilo"] != false;
    let mut rows = if ptilo { tasks()? } else { vec![] };
    if args["breeze"] == true && (q.source.is_empty() || q.source == "rossi") {
        if let Value::Array(rossi) = breeze("offline.center", json!({}))? {
            rows.extend(rossi);
        }
    }
    match op.as_str() {
        "page" => {
            let archive = if !ptilo {
                json!({"items":[]})
            } else {
                history(&q)?
            };
            let mut page = center::project(rows, &q, archive);
            let bytes = page["transferred"].take().as_u64().unwrap_or_default();
            let mut rate = RATE.lock().unwrap_or_else(|e| e.into_inner());
            if page["running"] == 0 {
                rate.sample = None;
                page["speed"] = json!(0);
            } else {
                page["speed"] = json!(rate.measure(&q.source, Instant::now(), bytes));
            }
            Ok(page)
        }
        "clearCompleted" => {
            let ids: Vec<_> = center::command_targets(&rows, &q, &op)
                .iter()
                .map(|r| field(r, "taskId"))
                .collect();
            if ids.is_empty() {
                return Ok(Value::Null);
            }
            rpc("tasks.clear_completed", json!({"taskIds":ids}))
        }
        "clearHistory" => {
            if q.tab != "history" || q.source == "rossi" {
                return Err("Invalid history scope".into());
            }
            let mut page = Query {
                page: 0,
                oldest_first: false,
                ..q
            };
            let mut ids = vec![];
            loop {
                let h = history(&page)?;
                let items = h["items"].as_array().ok_or("Missing history")?;
                ids.extend(
                    items
                        .iter()
                        .map(|r| field(r, "taskId").to_owned())
                        .filter(|s| !s.is_empty()),
                );
                if items.len() < center::PAGE {
                    break;
                }
                page.page += 1;
            }
            if ids.is_empty() {
                return Ok(Value::Null);
            }
            rpc("tasks.history.clear", json!({"taskIds":ids}))
        }
        "pauseAll" | "resumeAll" | "retryAll" | "cancelAll" => {
            let mut errors = vec![];

            for row in center::command_targets(&rows, &q, &op) {
                let id = field(row, "taskId");
                if row["isFromRossi"] == true {
                    let action = match op.as_str() {
                        "pauseAll" => "pause",
                        "cancelAll" => "cancel",
                        "resumeAll" => "resume",
                        _ => "retry",
                    };
                    if let Err(e) = breeze("offline.control", json!({"id":id,"action":action})) {
                        errors.push(e)
                    }
                    continue;
                }
                let result = match op.as_str() {
                    "pauseAll" => command("pause", id),
                    "cancelAll" => command("cancel", id),
                    _ => repeat(row, false),
                };
                if let Err(e) = result {
                    errors.push(e)
                }
            }
            Ok(json!({"errors":errors}))
        }
        _ => Err("Unknown center operation".into()),
    }
}

pub(super) async fn request(raw: String) -> String {
    match nsh_core::prelude::blocking(move || {
        let result = serde_json::from_str(&raw)
            .map_err(|e| e.to_string())
            .and_then(handle);
        match result {
            Ok(data) => json!({"ok":true,"data":data}),
            Err(message) => json!({"ok":false,"error":{"message":message}}),
        }
        .to_string()
    })
    .await
    {
        Ok(value) => value,
        Err(error) => json!({"ok":false,"error":{"message":error.to_string()}}).to_string(),
    }
}

#[test]
fn rate_resets_on_site_changes_and_idle_periods() {
    let mut rate = Rate::default();
    let start = Instant::now();
    let at = |n| start + Duration::from_secs(n);
    assert_eq!(rate.measure("pixiv", start, 4000), 0);
    assert_eq!(rate.measure("pixiv", at(2), 8000), 2000);
    assert_eq!(rate.measure("rossi", at(3), 16000), 0);
    assert_eq!(rate.measure("rossi", at(4), 0), 0);
    assert_eq!(rate.measure("rossi", at(11), 9000), 0);
}

#[cfg(test)]
mod tests;
