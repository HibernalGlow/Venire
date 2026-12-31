//! Keep Breeze's acknowledged and most recently detected results separate.
//! Network calls run outside transactions, then re-read the row before saving.
use crate::{bookshelf::transaction, search, storage};
use anyhow::{Context, Result, ensure};
use breeze_core::db::{
    repos::{bookmarks, follows, plugins, search_subscriptions as subs},
    row::now_millis,
};
use serde_json::{Value, json};
use std::time::Duration;

fn text<'a>(row: &'a Value, field: &str) -> Result<&'a str> {
    row[field]
        .as_str()
        .filter(|s| !s.trim().is_empty())
        .context("missing field")
}

pub fn save(tx: i64, record: &Value, sub: bool) -> Result<Value> {
    let source = text(record, "source")?;
    let keyword = text(record, "keyword")?.trim();
    let key = format!("{source}:{keyword}");
    let now = now_millis();
    let mut row = if sub { subs::get_by_key(tx,&key)? } else { bookmarks::get_by_key(tx,&key)? }
        .unwrap_or_else(|| json!({"uniqueKey":key,"source":source,"keyword":keyword,"externJson":{},
            "createdAt":now,"schemaVersion":1,"deleted":false,"hasUpdate":false,
            "lastFirstComicId":"","lastFirstComicTitle":"","detectedFirstComicId":"",
            "detectedFirstComicTitle":"","lastFirstChapterCount":0,"detectedFirstChapterCount":0,
            "cover":{},"updateTime":now,"anchorComicId":"","anchorTitle":"","anchorCover":{},"anchorIndex":0,"anchorPage":1}));
    row["updatedAt"] = json!(now);
    if sub {
        row["deleted"] = json!(false);
    }
    if let Some(id) = record["anchorComicId"].as_str().filter(|id| !id.is_empty()) {
        let title = record["anchorTitle"].as_str().unwrap_or("");
        if sub {
            row["detectedFirstComicId"] = json!(id);
            row["detectedFirstComicTitle"] = json!(title);
            row["cover"] = record["anchorCover"].clone();
            acknowledge(&mut row, true);
        } else {
            row["anchorComicId"] = json!(id);
            row["anchorTitle"] = json!(title);
            row["anchorCover"] = record["anchorCover"].clone();
            row["anchorPage"] = json!(record["anchorPage"].as_u64().unwrap_or(1).max(1));
        }
    }
    let id = if sub {
        subs::put(tx, &row)?
    } else {
        bookmarks::put(tx, &row)?
    };
    Ok(json!({"id":id}))
}

fn acknowledge(row: &mut Value, sub: bool) {
    if sub {
        for field in ["FirstComicId", "FirstComicTitle", "FirstChapterCount"] {
            row[format!("last{field}")] = row[format!("detected{field}")].clone();
        }
    } else {
        row["lastChapterCount"] = row["detectedChapterCount"].clone();
    }
    row["hasUpdate"] = json!(false);
    row["updatedAt"] = json!(now_millis());
}

fn active(tx: i64, key: &str, sub: bool) -> Result<Value> {
    let row = if sub {
        subs::get_by_key(tx, key)?
    } else {
        follows::get_by_key(tx, key)?
    };
    row.filter(|r| r["deleted"] != true)
        .context("entry removed")
}

pub fn mark_read(tx: i64, key: &str, sub: bool) -> Result<Value> {
    let mut row = active(tx, key, sub)?;
    acknowledge(&mut row, sub);
    if sub {
        subs::put(tx, &row)?;
    } else {
        follows::put(tx, &row)?;
    }
    Ok(json!(true))
}

async fn check(handle: i64, row: Value, sub: bool) -> Result<()> {
    let source = text(&row, "source")?;
    let key = text(&row, "uniqueKey")?;
    let plugin = plugins::get_info_by_uuid(handle, source)?.context("missing plugin")?;
    ensure!(
        plugin["isEnabled"] == true && plugin["isDeleted"] != true,
        "disabled"
    );
    if sub {
        let extra = row["externJson"]
            .as_str()
            .and_then(|s| serde_json::from_str::<Value>(s).ok())
            .unwrap_or_else(|| row["externJson"].clone());
        let req = serde_json::from_value(
            json!({"keyword":text(&row,"keyword")?,"pluginIds":[source],"extraArgs":extra}),
        )?;
        let result = search::run_aggregate_search(req).await?;
        let first = result
            .outcomes
            .first()
            .filter(|o| o.ok)
            .context("search failed")?
            .items
            .first();
        let Some(first) = first else { return Ok(()) };
        let id = first
            .get("comicId")
            .or_else(|| first.get("id"))
            .context("missing id")?;
        let id = id
            .as_str()
            .map(str::to_owned)
            .or_else(|| id.as_i64().map(|n| n.to_string()))
            .context("invalid id")?;
        ensure!(!id.is_empty(), "empty id");
        transaction(handle, |tx| {
            let mut r = active(tx, key, true)?;
            r["detectedFirstComicId"] = json!(id);
            r["detectedFirstComicTitle"] = json!(first["title"].as_str().unwrap_or(""));
            r["detectedFirstChapterCount"] =
                json!(first["chapterCount"].as_u64().unwrap_or_default());
            r["cover"] = first["cover"].clone();
            if r["lastFirstComicId"].as_str().unwrap_or("").is_empty() {
                acknowledge(&mut r, true);
            }
            r["hasUpdate"] = json!(
                r["lastFirstComicId"] != id
                    || r["detectedFirstChapterCount"].as_u64()
                        > r["lastFirstChapterCount"].as_u64()
            );
            r["updateTime"] = json!(now_millis());
            r["updatedAt"] = r["updateTime"].clone();
            Ok(json!(subs::put(tx, &r)?))
        })?;
    } else {
        let args = json!({"comicId":text(&row,"comicId")?,"extern":{}});
        crate::ensure_runtime_loaded(source).await?;
        let bytes = breeze_core::qjs::qjs_task_call(
            source.to_owned(),
            format!("follow:{key}"),
            false,
            None,
            None,
            "getComicDetail".to_owned(),
            args.to_string(),
        )
        .await?;
        let response: Value = serde_json::from_slice(&bytes)?;
        let data = response.get("data").unwrap_or(&response);
        let eps = data.get("normal").unwrap_or(data)["eps"]
            .as_array()
            .filter(|v| !v.is_empty())
            .context("no chapters")?;
        let latest = eps
            .iter()
            .max_by_key(|ep| ep["order"].as_i64().unwrap_or_default())
            .unwrap();
        transaction(handle, |tx| {
            let mut r = active(tx, key, false)?;
            r["detectedChapterTitle"] = json!(
                latest["name"]
                    .as_str()
                    .or_else(|| latest["title"].as_str())
                    .unwrap_or("")
            );
            r["detectedChapterCount"] = json!(eps.len());
            r["hasUpdate"] =
                json!(eps.len() as u64 > r["lastChapterCount"].as_u64().unwrap_or_default());
            r["updateTime"] = json!(now_millis());
            r["updatedAt"] = r["updateTime"].clone();
            Ok(json!(follows::put(tx, &r)?))
        })?;
    }
    Ok(())
}

pub async fn refresh() -> Result<Value> {
    let handle = storage::handle()?;
    let rows = follows::list_active(handle)?
        .into_iter()
        .map(|r| (r, false))
        .chain(subs::list_active(handle)?.into_iter().map(|r| (r, true)));
    let mut jobs = tokio::task::JoinSet::new();
    let mut failed = 0;
    let mut total = 0;
    for (row, sub) in rows {
        if jobs.len() >= 4 && !matches!(jobs.join_next().await, Some(Ok(true))) {
            failed += 1;
        }
        total += 1;
        jobs.spawn(async move {
            matches!(
                tokio::time::timeout(Duration::from_secs(20), check(handle, row, sub)).await,
                Ok(Ok(()))
            )
        });
    }
    while let Some(job) = jobs.join_next().await {
        if !matches!(job, Ok(true)) {
            failed += 1;
        }
    }
    Ok(json!({"total":total,"failed":failed}))
}
