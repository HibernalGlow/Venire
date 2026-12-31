//! Upstream Breeze catalog. The UI selects an entry from a fetched snapshot.
//! Never accept a download URL or script from a catalog install command.
use crate::{BreezeFacade, storage, sync_ops};
use anyhow::{Context, Result, bail, ensure};
use breeze_core::db::repos::plugins;
use serde_json::{Value, json};
use std::{io::Read, sync::Mutex, time::Duration};

const LIST: &str = "https://raw.githubusercontent.com/breeze-project-org/Breeze-plugin-list/main/plugins_data.json";
static SNAPSHOT: Mutex<Vec<Value>> = Mutex::new(Vec::new());

// Same presentation filter as Rossi's source_visibility_policy.dart.
fn visible(item: &Value, show_restricted: bool) -> bool {
    let m = &item["manifest"];
    let Some(uuid) = m["uuid"].as_str().filter(|s| !s.trim().is_empty()) else {
        return false;
    };
    if show_restricted {
        return true;
    }
    let marked = m["breeze-plugin-restricted"]
        .to_string()
        .trim_matches('"')
        .to_lowercase();
    let label = format!("{} {} {}", m["name"], m["describe"], item["repo"]).to_lowercase();
    !matches!(marked.as_str(), "true" | "1" | "yes")
        && !matches!(
            uuid.to_lowercase().as_str(),
            "0a0e5858-a467-4702-994a-79e608a4589d"
                | "bf99008d-010b-4f17-ac7c-61a9b57dc3d9"
                | "6886291b-f524-441c-844b-c2efae9899a9"
                | "dba2a6cf-c495-4416-accf-c29263ab4016"
                | "c8f3a1e2-7b4d-4e9a-8f2c-1d5a7b9e3f6a8"
                | "416598d0-84d0-4de9-8ec5-e74816e768f2"
                | "7166a5fc-b66c-4146-8c40-0f999b592a0a"
                | "babe7021-2df8-4abc-bba8-00bbfd7a0f75"
        )
        && ![
            "禁漫",
            "哔咔",
            "绅士",
            "jmcomic",
            "bikacomic",
            "nhentai",
            "e-hentai",
            "ehentai",
            "hitomi",
            "noyacg",
            "18comic",
            "r18",
        ]
        .iter()
        .any(|term| label.contains(term))
}

async fn download(url: &str) -> Result<Vec<u8>> {
    ensure!(!breeze_core::qjs::is_http_requests_blocked(), "offline");
    let client = reqwest::Client::builder()
        .https_only(true)
        .user_agent("Venire-Breeze")
        .timeout(Duration::from_secs(25))
        .build()?;
    let mut res = client.get(url).send().await?.error_for_status()?;
    let mut data = Vec::new();
    while let Some(chunk) = res.chunk().await? {
        ensure!(
            data.len() + chunk.len() <= 16 * 1024 * 1024,
            "file too large"
        );
        data.extend_from_slice(&chunk);
    }
    Ok(data)
}

fn slug(raw: &str) -> bool {
    !raw.is_empty()
        && raw != "."
        && raw != ".."
        && raw
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || b"._-".contains(&b))
}

async fn script(item: &Value) -> Result<String> {
    let m = &item["manifest"];
    let npm = m["npmName"].as_str().unwrap_or("");
    let version = m["version"].as_str().unwrap_or("");
    if slug(npm) && slug(version) {
        let url = format!("https://cdn.jsdelivr.net/npm/{npm}@{version}/dist/{npm}.bundle.cjs");
        if let Ok(data) = download(&url).await
            && let Ok(code) = String::from_utf8(data)
            && !code.trim().is_empty()
            && !code.trim_start().starts_with('<')
        {
            return Ok(code);
        }
    }
    let repo = item["repo"].as_str().context("missing repo")?;
    ensure!(
        repo.split('/').count() == 2 && repo.split('/').all(slug),
        "invalid repo"
    );
    let release: Value = serde_json::from_slice(
        &download(&format!(
            "https://api.github.com/repos/{repo}/releases/latest"
        ))
        .await?,
    )?;
    if slug(version) {
        ensure!(
            release["tag_name"]
                .as_str()
                .unwrap_or("")
                .trim_start_matches('v')
                == version.trim_start_matches('v'),
            "catalog version changed"
        );
    }
    for asset in release["assets"].as_array().context("missing release")? {
        let url = asset["browser_download_url"].as_str().unwrap_or("");
        if !url.starts_with(&format!("https://github.com/{repo}/releases/download/"))
            || !(url.ends_with(".cjs") || url.ends_with(".cjs.br"))
        {
            continue;
        }
        let mut data = download(url).await?;
        if url.ends_with(".br") {
            let mut out = Vec::new();
            brotli::Decompressor::new(data.as_slice(), 4096)
                .take(16777217)
                .read_to_end(&mut out)?;
            ensure!(out.len() <= 16777216, "bundle too large");
            data = out;
        }
        return Ok(String::from_utf8(data)?);
    }
    bail!("no CJS release")
}

pub async fn run(uuid: &str) -> Result<Value> {
    let handle = storage::handle()?;
    let show = sync_ops::global_settings(handle)?["showRestrictedSources"] == true;
    if uuid.is_empty() {
        let mut rows: Vec<Value> = serde_json::from_slice(&download(LIST).await?)?;
        rows.retain(|r| visible(r, show));
        let result = json!({"items":rows});
        *SNAPSHOT.lock().unwrap_or_else(|e| e.into_inner()) = rows;
        return Ok(result);
    }
    let item = SNAPSHOT
        .lock()
        .unwrap_or_else(|e| e.into_inner())
        .iter()
        .find(|r| r["manifest"]["uuid"] == uuid && visible(r, show))
        .cloned()
        .context("refresh the catalog")?;
    let script = script(&item).await?;
    let m = &item["manifest"];
    ensure!(
        plugins::get_info_by_uuid(handle, uuid)?.is_none_or(|r| r["isDeleted"] == true),
        "already installed"
    );
    let request = json!({"uuid":uuid,"originScript":script,"version":m["version"],"getInfoJson":m.to_string(),
        "isEnabled":true,"isDeleted":false,"debug":false});
    let result: Value =
        serde_json::from_str(&BreezeFacade::install_plugin(request.to_string()).await)?;
    ensure!(
        result["ok"] == true && result["data"]["loaded"] == true,
        "plugin installation failed"
    );
    Ok(json!(true))
}

#[test]
fn catalog_validates_paths_and_respects_visibility() {
    assert!(slug("plugin-1.2"));
    for bad in ["..", "", "a/b", "a?x", "@x"] {
        assert!(!slug(bad));
    }
    let marked = json!({"manifest":{"uuid":"demo","breeze-plugin-restricted":true}});
    assert!(!visible(&marked, false));
    assert!(visible(&marked, true));
    assert!(!visible(&json!({}), true));
}
