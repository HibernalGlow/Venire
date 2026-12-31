//! Read-only adapter for the installed 绅士漫画 plugin. No changes to its
//! script, login, or SQLite records. The public comment list is separate from
//! the plugin's allowComments flag (posting remains unsupported).
use anyhow::{Context, Result, ensure};
use rquickjs_playground::web_runtime::{
    BuildHttpClientOptions, build_http_client_ex, current_http_client_config,
};
use scraper::{Html, Selector};
use serde_json::{Value, json};
use std::time::Duration;
pub const PLUGIN: &str = "7166a5fc-b66c-4146-8c40-0f999b592a0a";

fn site(url: &str) -> Option<&'static str> {
    match reqwest::Url::parse(url).ok()?.host_str()? {
        "www.wnadult.shop" => Some("www.wnadult.shop"),
        "www.wnacg.com" => Some("www.wnacg.com"),
        _ => None,
    }
}

pub fn detail(value: &mut Value) {
    let Some(info) = value.pointer_mut("/data/normal/comicInfo") else {
        return;
    };
    let tags: Vec<_> = info["metadata"]
        .as_array()
        .into_iter()
        .flatten()
        .filter(|m| m["type"] == "tags")
        .flat_map(|m| m["value"].as_array().into_iter().flatten())
        .filter_map(|t| t["name"].as_str())
        .map(str::trim)
        .filter(|t| !t.is_empty())
        .collect();
    // The site has no dedicated author field. Only accept a bracketed credit
    // corroborated by a site tag. Translation groups and language flags often
    // occupy the first bracket. Never treat the first arbitrary tag as author.
    let credit = info["title"]
        .as_str()
        .unwrap_or_default()
        .split('[')
        .skip(1)
        .filter_map(|part| part.split_once(']').map(|(name, _)| name.trim()))
        .find(|name| tags.contains(name))
        .map(str::to_owned);
    if info["creator"].is_null()
        && info["author"].is_null()
        && let Some(name) = credit
    {
        info["author"] = json!(name);
    }
    if let Some(host) = info["extern"]["detailUrl"].as_str().and_then(site) {
        info["venireCommentHost"] = json!(host);
    }
}

fn parse(html: &str) -> Result<Value> {
    let doc = Html::parse_document(html);
    let select = |s| Selector::parse(s).expect("static selector");
    let root = doc
        .select(&select("#plList"))
        .next()
        .context("missing comment list")?;
    let mut items = Vec::new();
    let mut seen = std::collections::HashSet::new();
    for row in root.select(&select(".plItem")) {
        let Some(id) = row.attr("data-id") else {
            continue;
        };
        let text = |selector| {
            row.select(&select(selector))
                .next()
                .map(|e| e.text().collect::<String>().trim().to_owned())
                .unwrap_or_default()
        };
        let body = text(".plText");
        if body.is_empty() || !seen.insert(id) {
            continue;
        }
        items.push(
            json!({"id":id,"author":text(".plName"),"timestamp":text(".plTime"),"text":body}),
        );
    }
    ensure!(
        !items.is_empty() || root.select(&select(".plEmpty")).next().is_some(),
        "invalid comment layout"
    );
    Ok(json!({"items":items}))
}

pub async fn comments(args: &str) -> Result<Value> {
    let input: Value = serde_json::from_str(args)?;
    let id = input["comicId"].as_str().context("missing comic id")?;
    ensure!(
        !id.is_empty() && id.len() <= 18 && id.bytes().all(|b| b.is_ascii_digit()),
        "invalid comic id"
    );
    let host = input["host"].as_str().context("missing site")?;
    ensure!(
        site(&format!("https://{host}/")) == Some(host),
        "unsupported comment site"
    );
    ensure!(!breeze_core::qjs::is_http_requests_blocked(), "offline");
    let client = build_http_client_ex(
        &current_http_client_config(),
        BuildHttpClientOptions {
            follow_redirects: Some(false),
            timeout: Some(Duration::from_secs(12)),
            ..Default::default()
        },
    )?;
    let mut response = client
        .get(format!("https://{host}/comment-index-aid-{id}.html"))
        .send()
        .await?
        .error_for_status()?;
    let mut bytes = Vec::new();
    while let Some(chunk) = response.chunk().await? {
        ensure!(
            bytes.len() + chunk.len() <= 2 * 1024 * 1024,
            "oversized comment page"
        );
        bytes.extend_from_slice(&chunk);
    }
    parse(std::str::from_utf8(&bytes)?)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn verified_credit_only() {
        let mut v = json!({"data":{"normal":{"comicInfo":{"title":"[group] [author] work",
            "metadata":[{"type":"tags","value":[{"name":"author"}]}],
            "extern":{"detailUrl":"https://www.wnadult.shop/photos-index-aid-123.html"}}}}});
        detail(&mut v);
        let info = &v["data"]["normal"]["comicInfo"];
        assert_eq!(info["author"], "author");
        assert_eq!(info["venireCommentHost"], "www.wnadult.shop");
        assert!(site("https://www.wnadult.shop.example.org/").is_none());
    }
    #[test]
    fn comment_rows_distinguish_empty_from_failure() {
        assert!(parse("<html>unavailable</html>").is_err());
        assert_eq!(
            parse("<div id=plList><div class=plEmpty></div></div>").unwrap()["items"],
            json!([])
        );
        let v = parse("<div id=plList><div class=plItem data-id=1><span class=plName>A</span><span class=plTime>T</span><div class=plText>Hello &amp; <b>world</b></div></div></div>").unwrap();
        assert_eq!(
            v["items"][0],
            json!({"id":"1","author":"A","timestamp":"T","text":"Hello & world"})
        );
    }
}
