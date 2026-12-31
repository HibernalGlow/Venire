//! The Flutter shelf enumerates ComicLink, so an upsert of just the comic
//! would leave the item invisible to Rossi. Write both in the same transaction.
use crate::{storage, sync_ops};
use anyhow::{Context, Result, bail};
use breeze_core::db::{repos::links, row::now_millis, sql};
use serde_json::{Value, json};

fn bump(row: &mut Value) -> Result<()> {
    let config = storage::current()?
        .downloads_dir
        .parent()
        .context("Rossi root")?
        .join("config");
    let device = sync_ops::device_id(&config)?;
    let mut vector: Value =
        serde_json::from_str(row["versionVectorJson"].as_str().unwrap_or("{}"))?;
    let counters = vector.as_object_mut().context("invalid version vector")?;
    let n = counters
        .get(&device)
        .and_then(Value::as_u64)
        .unwrap_or_default();
    counters.insert(device, json!(n.saturating_add(1)));
    row["versionVectorJson"] = json!(vector.to_string());
    row["updatedAt"] = json!(now_millis());
    Ok(())
}

pub fn ensure_link(handle: i64, key: &str, kind: &str) -> Result<()> {
    if !links::list_active_by_comic(handle, key, kind)?.is_empty() {
        return Ok(());
    }
    let id = format!("{key}||{kind}");
    let mut link = links::get_by_unique_key(handle, &id)?.unwrap_or_else(|| {
        json!({
            "uniqueKey":id, "comicUniqueKey":key, "typeData":kind, "folderSyncId":null
        })
    });
    link["deletedAt"] = Value::Null;
    link["createdAt"] = json!(now_millis());
    bump(&mut link)?;
    links::put(handle, &link)?;
    Ok(())
}

pub fn remove_favorite_links(handle: i64, key: &str) -> Result<()> {
    for mut link in links::list_active_by_comic(handle, key, "favorite")? {
        link["deletedAt"] = json!(now_millis());
        bump(&mut link)?;
        links::put(handle, &link)?;
    }
    Ok(())
}

// Only the rows currently displayed cross the JS bridge. Never load the full
// chapter list, plugin metadata, or cover payload for every book on the shelf.
pub fn page(handle: i64, params: &Value) -> Result<Value> {
    let settings = sync_ops::global_settings(handle)?;
    let shelf = &settings["bookshelfSetting"];
    let (table, kind, name, time) = match params["tab"].as_str() {
        Some("history") => ("UnifiedComicHistory", "history", "History", "lastReadAt"),
        Some("favorites") => ("UnifiedComicFavorite", "favorite", "Favorite", "createdAt"),
        Some("downloads") => (
            "UnifiedComicDownload",
            "download",
            "Download",
            "downloadedAt",
        ),
        _ => bail!("unknown shelf tab"),
    };
    let sort = if shelf[format!("remember{name}Sort")] == true {
        shelf[format!("{kind}Sort")].as_str().unwrap_or("dd")
    } else {
        "dd"
    };
    let dir = if matches!(sort, "da" | "va") {
        "ASC"
    } else {
        "DESC"
    };
    let mut order = format!("m.{time} {dir}, m.id {dir}");
    let mut join = String::new();
    if kind != "history" && matches!(sort, "vd" | "va") {
        join = "LEFT JOIN UnifiedComicHistory h ON h.uniqueKey=m.uniqueKey AND h.deleted=0".into();
        order = format!("(h.lastReadAt IS NULL), h.lastReadAt {dir}, {order}");
    }
    let title = if kind == "download" {
        "COALESCE(NULLIF(m.titleOverride,''),m.title)"
    } else {
        "m.title"
    };
    let chapter = if kind == "history" {
        "m.chapterTitle,m.pageIndex"
    } else {
        "NULL,NULL"
    };
    let folder = params["folder"].as_str().unwrap_or_default();
    let query = params["query"].as_str().unwrap_or_default().trim();
    let limit = params["limit"].as_i64().unwrap_or(40).clamp(1, 100_000);
    let root_only = shelf[format!("hide{name}FolderComics")] == true;
    let statement = format!(
        "SELECT m.uniqueKey,m.source,m.comicId,{title},{chapter},count(*) OVER()
        FROM {table} m {join} WHERE m.deleted=0
        AND (?1='' OR instr(lower({title}),lower(?1)) OR instr(lower(m.source),lower(?1)))
        AND (?2='' OR EXISTS (SELECT 1 FROM ComicLink l WHERE l.comicUniqueKey=m.uniqueKey
            AND l.typeData=?3 AND l.deletedAt IS NULL AND l.folderSyncId=?2))
        AND (?4=0 OR NOT EXISTS (SELECT 1 FROM ComicLink l WHERE l.comicUniqueKey=m.uniqueKey
            AND l.typeData=?3 AND l.deletedAt IS NULL AND coalesce(l.folderSyncId,'')<>''))
        ORDER BY {order} LIMIT ?5"
    );
    sql::with_conn_read(handle, |conn| {
        let mut stmt = conn.prepare_cached(&statement)?;
        let mut cursor = stmt.query((query, folder, kind, root_only, limit))?;
        let mut rows = vec![];
        let mut count = 0i64;
        while let Some(row) = cursor.next()? {
            count = row.get(6)?;
            rows.push(json!({"uniqueKey":row.get::<_,String>(0)?, "source":row.get::<_,String>(1)?,
                "comicId":row.get::<_,String>(2)?, "title":row.get::<_,Option<String>>(3)?,
                "chapterTitle":row.get::<_,Option<String>>(4)?, "pageIndex":row.get::<_,Option<i64>>(5)?,
                "offline":kind=="download"}));
        }
        Ok(json!({"rows":rows,"count":count}))
    })
}
