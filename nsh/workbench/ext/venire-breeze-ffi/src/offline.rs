//! NSH chapter downloads. Keep the queue and page manifests out of Breeze's
//! Flutter-only DownloadTask payload. A completed chapter is readable offline.
use crate::{BreezeFacade, image_cache, storage};
use anyhow::{Context, Result, bail};
use base64::{Engine as _, engine::general_purpose::URL_SAFE_NO_PAD};
use breeze_core::db::row::now_millis;
use serde_json::{Value, json};
use std::{
    collections::BTreeMap,
    path::{Path, PathBuf},
    sync::{Mutex, OnceLock},
};
use tokio::sync::Semaphore;
use xxhash_rust::xxh3::xxh3_128;

static SLOTS: Semaphore = Semaphore::const_new(2);
static QUEUE: OnceLock<Mutex<BTreeMap<PathBuf, Value>>> = OnceLock::new();

fn queue() -> &'static Mutex<BTreeMap<PathBuf, Value>> {
    QUEUE.get_or_init(Default::default)
}

fn root() -> Result<PathBuf> {
    Ok(storage::current()?.downloads_dir.join("venire-chapters"))
}

fn task_dir(base: &Path, task: &Value) -> Result<PathBuf> {
    let mut parts = Vec::new();
    for field in ["source", "comicId", "chapterId"] {
        parts.push(
            task[field]
                .as_str()
                .filter(|s| !s.is_empty())
                .context("missing chapter identity")?,
        );
    }
    let hash = xxh3_128(&serde_json::to_vec(&parts)?);
    Ok(base.join(format!("{hash:032x}")))
}

fn save(dir: &Path, task: &mut Value) -> Result<()> {
    task["updatedAt"] = json!(now_millis());
    std::fs::create_dir_all(dir)?;
    let tmp = dir.join("task.tmp");
    std::fs::write(&tmp, serde_json::to_vec(&task)?)?;
    std::fs::rename(tmp, dir.join("task.json"))?;
    Ok(())
}

fn load(base: &Path, tasks: &mut BTreeMap<PathBuf, Value>) -> Result<()> {
    if tasks.contains_key(base) {
        return Ok(());
    }
    std::fs::create_dir_all(base)?;
    for file in std::fs::read_dir(base)?.flatten() {
        let dir = file.path();
        if !file.file_type()?.is_dir() {
            continue;
        }
        let Ok(raw) = std::fs::read(dir.join("task.json")) else {
            continue;
        };
        let Ok(mut task) = serde_json::from_slice::<Value>(&raw) else {
            continue;
        };
        if task_dir(base, &task).ok().as_ref() != Some(&dir) {
            continue;
        }
        if task["status"] == "completed" {
            let valid = task["files"].as_array().is_some_and(|files| {
                !files.is_empty()
                    && files.iter().enumerate().all(|(i, file)| {
                        let Some(path) = file.as_str().map(Path::new) else {
                            return false;
                        };
                        path.parent() == Some(dir.as_path())
                            && path.file_stem().and_then(|s| s.to_str()) == Some(&format!("{i:06}"))
                            && path
                                .symlink_metadata()
                                .is_ok_and(|m| m.is_file() && m.len() > 0)
                    })
            });
            if !valid {
                task["status"] = json!("failed");
                task["error"] = json!("离线图片已丢失，请重新下载");
                task["files"] = json!([]);
            }
        }
        if matches!(task["status"].as_str(), Some("downloading" | "queued")) {
            task["status"] = json!("paused");
        }
        tasks.insert(dir, task);
    }
    tasks.insert(base.to_owned(), Value::Null);
    Ok(())
}

pub fn list() -> Result<Value> {
    let base = root()?;
    let mut tasks = queue().lock().unwrap_or_else(|e| e.into_inner());
    load(&base, &mut tasks)?;
    let mut rows: Vec<_> = tasks
        .iter()
        .filter(|(dir, _)| dir.parent() == Some(base.as_path()))
        .map(|(dir, task)| {
            let mut item = task.clone();
            if let Some(map) = item.as_object_mut() {
                map.remove("extern");
            }
            item["path"] = json!(dir);
            item["key"] = json!(dir.file_name().unwrap().to_string_lossy());
            item
        })
        .collect();
    rows.sort_by_key(|v| std::cmp::Reverse(v["updatedAt"].as_i64().unwrap_or_default()));
    Ok(json!(rows))
}

pub fn change(input: &Value) -> Result<Value> {
    let base = root()?;
    let dir = task_dir(&base, input)?;
    let mut tasks = queue().lock().unwrap_or_else(|e| e.into_inner());
    load(&base, &mut tasks)?;
    let action = input["action"].as_str().unwrap_or("enqueue");
    let mut task = tasks.get(&dir).cloned().unwrap_or_else(|| {
        json!({
            "source":input["source"],"comicId":input["comicId"],"chapterId":input["chapterId"],
            "title":input["title"],"chapterTitle":input["chapterTitle"],"order":input["order"],
            "requestId":input["requestId"],"extern":input["extern"],"done":0,"total":0
        })
    });
    if task["status"] == "completed" {
        return Ok(json!(true));
    }
    if action == "enqueue" && matches!(task["status"].as_str(), Some("queued" | "downloading")) {
        return Ok(json!(true));
    }
    let status = match action {
        "pause" => "paused",
        "cancel" => "cancelled",
        "enqueue" | "resume" | "retry" => "queued",
        _ => bail!("invalid download command"),
    };
    let revision = task["revision"].as_u64().unwrap_or(0) + 1;
    task["revision"] = json!(revision);
    task["status"] = json!(status);
    task["error"] = Value::Null;
    save(&dir, &mut task)?;
    tasks.insert(dir.clone(), task.clone());
    drop(tasks);
    if status == "queued" {
        let runtime = crate::RUNTIME
            .get()
            .and_then(|r| r.as_ref().ok())
            .context("Breeze runtime unavailable")?;
        runtime.spawn(async move {
            let _permit = SLOTS.acquire().await;
            if let Err(err) = download(&dir, &mut task).await {
                task["error"] = json!(
                    err.to_string()
                        .lines()
                        .next()
                        .unwrap_or("download failed")
                        .chars()
                        .take(150)
                        .collect::<String>()
                );
                let _ = update(&dir, &mut task, "failed");
            }
        });
    }
    Ok(json!(true))
}

fn update(dir: &Path, task: &mut Value, status: &str) -> Result<()> {
    let mut tasks = queue().lock().unwrap_or_else(|e| e.into_inner());
    let previous = tasks.get(dir).context("missing task")?;
    if previous["revision"] != task["revision"] {
        bail!("download superseded")
    }
    task["status"] = json!(status);
    save(dir, task)?;
    tasks.insert(dir.to_owned(), task.clone());
    Ok(())
}

async fn download(dir: &Path, task: &mut Value) -> Result<()> {
    update(dir, task, "downloading")?;
    let source = task["source"]
        .as_str()
        .context("missing source")?
        .to_owned();
    let id = task["requestId"]
        .as_str()
        .filter(|v| !v.is_empty())
        .unwrap_or(task["chapterId"].as_str().unwrap_or_default())
        .to_owned();
    let args = json!({"comicId":task["comicId"],"chapterId":id,"extern":task["extern"]});
    let reply: Value = serde_json::from_str(
        &BreezeFacade::call_plugin(
            source.clone(),
            "getChapter".into(),
            args.to_string(),
            format!("download:{source}:{id}"),
        )
        .await,
    )?;
    if reply["ok"] != true {
        bail!("章节请求失败")
    }
    let payload = &reply["data"];
    let body = payload.get("data").unwrap_or(payload);
    let chapter = body.get("chapter").unwrap_or(body);
    let pages = chapter["pages"]
        .as_array()
        .filter(|a| !a.is_empty())
        .or_else(|| chapter["docs"].as_array())
        .filter(|a| !a.is_empty())
        .context("章节没有图片")?;
    task["total"] = json!(pages.len());
    task["done"] = json!(0);
    let mut files = Vec::new();
    for (i, page) in pages.iter().enumerate() {
        update(dir, task, "downloading")?;
        let url = page
            .as_str()
            .or_else(|| page["url"].as_str())
            .or_else(|| page["fileServer"].as_str())
            .unwrap_or("");
        let pic = json!({"p":source,"u":url,"k":page["path"].as_str().unwrap_or(""),"c":task["comicId"],"e":id,"t":"comic","x":page.get("extern").cloned().unwrap_or(json!({}))});
        let uri = format!(
            "venire-breeze://pic?d={}",
            URL_SAFE_NO_PAD.encode(pic.to_string())
        );
        let src = image_cache::resolve_breeze_picture_async(&uri).await?;
        let ext = src.extension().and_then(|s| s.to_str()).unwrap_or("jpg");
        let dest = dir.join(format!("{i:06}.{ext}"));
        let tmp = dir.join(format!("{i:06}-{}.part", task["revision"]));
        tokio::fs::copy(src, &tmp).await?;
        {
            let tasks = queue().lock().unwrap_or_else(|e| e.into_inner());
            if tasks.get(dir).map(|v| &v["revision"]) != Some(&task["revision"]) {
                let _ = std::fs::remove_file(tmp);
                bail!("download superseded")
            }
            std::fs::rename(tmp, &dest)?;
        }
        files.push(dest);
        task["done"] = json!(i + 1);
    }
    task["files"] = json!(files);
    if let Some(map) = task.as_object_mut() {
        map.remove("extern");
    }
    update(dir, task, "completed")
}
