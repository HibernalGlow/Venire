//! Pure-Rust cloud media link extractor & HTML commentary cleaner (`NSH-47`).
//!
//! 1:1 Rust port of `flutter/modules/module_prisma/lib/src/prisma_cloud_link_extractor.dart`,
//! closing both gaps identified in the R80 audit:
//! 1. Supports `bunkr.` album/media detection.
//! 2. Extracts `<a href="...">anchor title</a>` custom titles before plain URL scans.

use std::collections::HashSet;

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum PrismaCloudServiceType {
    GoogleDrive,
    Mega,
    Dropbox,
    Pixeldrain,
    Catbox,
    Mediafire,
    Bunkr,
    Gofile,
    Terabox,
    GenericVideo,
    Other,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PrismaCloudMediaLink {
    pub url: String,
    pub service: PrismaCloudServiceType,
    pub title: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub direct_stream_url: Option<String>,
    pub is_folder: bool,
    pub is_streamable: bool,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub detected_password: Option<String>,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CloudLinkExtractInput {
    #[serde(default)]
    pub content: Option<String>,
    #[serde(default)]
    pub source: Option<String>,
    #[serde(default)]
    pub embed_url: Option<String>,
    #[serde(default)]
    pub embed_title: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CloudLinkExtractResult {
    pub links: Vec<PrismaCloudMediaLink>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub detected_password: Option<String>,
}

/// Extracts an archive/share password from commentary text (`pass`, `password`, `pw`, `пароль`, `пас`).
pub fn extract_password(text: Option<&str>) -> Option<String> {
    let raw = text?.trim();
    if raw.is_empty() {
        return None;
    }
    let lower = raw.to_ascii_lowercase();
    let prefixes = ["password", "pass", "pw", "пароль", "пас"];
    let mut best: Option<(usize, usize)> = None;

    for kw in prefixes {
        if let Some(pos) = lower.find(kw) {
            let end = pos + kw.len();
            if best.is_none_or(|(bpos, _)| pos < bpos) {
                best = Some((pos, end));
            }
        }
    }
    let (_, after_kw) = best?;
    let rest = &raw[after_kw..];
    let mut chars = rest.char_indices().peekable();

    // Must have at least one delimiter (`:`, `=`, `-`, `_`, or whitespace)
    let mut saw_sep = false;
    while let Some(&(_, ch)) = chars.peek() {
        if ch.is_whitespace() || matches!(ch, ':' | '=' | '_' | '-') {
            saw_sep = true;
            chars.next();
        } else {
            break;
        }
    }
    if !saw_sep {
        return None;
    }
    let start_idx = chars.peek().map(|&(idx, _)| idx)?;
    let token_slice = &rest[start_idx..];
    let end_idx = token_slice
        .find(|c: char| {
            c.is_whitespace() || matches!(c, ',' | ';' | '<' | '>' | '"' | '\n' | '\r')
        })
        .unwrap_or(token_slice.len());
    let candidate = token_slice[..end_idx].trim();
    if candidate.len() < 2 || candidate.len() > 50 {
        return None;
    }
    if candidate.starts_with("http") || candidate.eq_ignore_ascii_case("none") {
        return None;
    }
    Some(candidate.to_string())
}

fn strip_trailing_url_chars(raw: &str) -> &str {
    raw.trim()
        .trim_end_matches(|c: char| matches!(c, ')' | '.' | ',' | ';' | '>'))
}

fn strip_html_tags(raw: &str) -> String {
    let mut out = String::with_capacity(raw.len());
    let mut in_tag = false;
    for ch in raw.chars() {
        match ch {
            '<' => in_tag = true,
            '>' => in_tag = false,
            _ if !in_tag => out.push(ch),
            _ => {}
        }
    }
    out
}

/// Scans `<a ... href="..." ...>inner</a>` pairs without regex crate overhead.
fn extract_html_anchors(html: &str) -> Vec<(String, String)> {
    let mut results = Vec::new();
    let lower = html.to_ascii_lowercase();
    let mut cursor = 0usize;

    while let Some(rel_start) = lower[cursor..].find("<a") {
        let tag_start = cursor + rel_start;
        let next_char = lower[tag_start + 2..].chars().next();
        if !matches!(next_char, Some(c) if c.is_whitespace()) {
            cursor = tag_start + 2;
            continue;
        }
        let Some(rel_tag_end) = lower[tag_start..].find('>') else {
            break;
        };
        let tag_end = tag_start + rel_tag_end;
        let open_tag = &html[tag_start..tag_end];
        let open_tag_lower = &lower[tag_start..tag_end];

        let href = open_tag_lower.find("href=").and_then(|hpos| {
            let val_part = &open_tag[hpos + 5..];
            let mut chars = val_part.chars();
            let quote = chars.next()?;
            if quote == '"' || quote == '\'' {
                let inner = &val_part[1..];
                let qend = inner.find(quote)?;
                Some(inner[..qend].trim().to_string())
            } else {
                None
            }
        });

        if let Some(rel_close) = lower[tag_end + 1..].find("</a>") {
            let close_start = tag_end + 1 + rel_close;
            let inner = &html[tag_end + 1..close_start];
            if let Some(url) = href {
                let label = strip_html_tags(inner).trim().to_string();
                results.push((url, label));
            }
            cursor = close_start + 4;
        } else {
            cursor = tag_end + 1;
        }
    }
    results
}

fn extract_plain_urls(text: &str) -> Vec<String> {
    let mut urls = Vec::new();
    let mut cursor = 0usize;
    while cursor < text.len() {
        let rest = &text[cursor..];
        let next_http = rest.find("http://");
        let next_https = rest.find("https://");
        let rel = match (next_http, next_https) {
            (Some(a), Some(b)) => a.min(b),
            (Some(a), None) => a,
            (None, Some(b)) => b,
            (None, None) => break,
        };
        let start = cursor + rel;
        let slice = &text[start..];
        let end_rel = slice
            .find(|c: char| {
                c.is_whitespace()
                    || matches!(c, '<' | '>' | '"' | '{' | '}' | '|' | '\\' | '^' | '`' | '[' | ']')
            })
            .unwrap_or(slice.len());
        urls.push(slice[..end_rel].to_string());
        cursor = start + end_rel;
    }
    urls
}

struct ParsedHttpUrl {
    origin: String,
    host: String,
    path: String,
    query: String,
}

fn parse_http_url(raw: &str) -> Option<ParsedHttpUrl> {
    let scheme_end = if raw.starts_with("https://") {
        8
    } else if raw.starts_with("http://") {
        7
    } else {
        return None;
    };
    let scheme = &raw[..scheme_end];
    let after_scheme = &raw[scheme_end..];
    if after_scheme.is_empty() {
        return None;
    }
    let path_start = after_scheme
        .find(|c| matches!(c, '/' | '?' | '#'))
        .unwrap_or(after_scheme.len());
    let authority = &after_scheme[..path_start];
    if authority.is_empty() {
        return None;
    }
    let host = authority
        .split('@')
        .next_back()
        .unwrap_or(authority)
        .split(':')
        .next()
        .unwrap_or("")
        .to_ascii_lowercase();
    if host.is_empty() {
        return None;
    }
    let origin = format!("{scheme}{authority}");
    let remainder = &after_scheme[path_start..];
    let without_frag = remainder.split('#').next().unwrap_or(remainder);
    let (path, query) = match without_frag.split_once('?') {
        Some((p, q)) => (p.to_string(), q.to_string()),
        None => (without_frag.to_string(), String::new()),
    };
    Some(ParsedHttpUrl {
        origin,
        host,
        path,
        query,
    })
}

fn query_param<'a>(query: &'a str, key: &str) -> Option<&'a str> {
    for pair in query.split('&') {
        if let Some((k, v)) = pair.split_once('=') {
            if k == key && !v.is_empty() {
                return Some(v);
            }
        }
    }
    None
}

fn extract_path_segment_after<'a>(path: &'a str, marker: &str) -> Option<&'a str> {
    let pos = path.find(marker)?;
    let rest = &path[pos + marker.len()..];
    let seg = rest.split('/').next()?;
    if !seg.is_empty()
        && seg
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '-')
    {
        Some(seg)
    } else {
        None
    }
}

fn classify_link(
    url: &str,
    custom_title: Option<&str>,
    password: Option<&str>,
) -> Option<PrismaCloudMediaLink> {
    let uri = parse_http_url(url)?;
    let host = uri.host.as_str();
    let path_lower = uri.path.to_ascii_lowercase();

    let make = |service: PrismaCloudServiceType,
                default_title: &str,
                direct_stream_url: Option<String>,
                is_folder: bool,
                is_streamable: bool| PrismaCloudMediaLink {
        url: url.to_string(),
        service,
        title: custom_title
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .unwrap_or(default_title)
            .to_string(),
        direct_stream_url,
        is_folder,
        is_streamable,
        detected_password: password.map(ToOwned::to_owned),
    };

    if host.contains("drive.google.com") {
        let is_folder =
            path_lower.contains("/folders/") || query_param(&uri.query, "folder").is_some();
        let id_param = extract_path_segment_after(&uri.path, "/file/d/")
            .or_else(|| query_param(&uri.query, "id"));
        let direct = if !is_folder {
            id_param.map(|id| format!("{}/uc?export=download&id={id}", uri.origin))
        } else {
            None
        };
        let streamable = direct.is_some();
        return Some(make(
            PrismaCloudServiceType::GoogleDrive,
            if is_folder {
                "Google Drive Folder"
            } else {
                "Google Drive File"
            },
            direct,
            is_folder,
            streamable,
        ));
    }
    if host.contains("mega.nz") || host.contains("mega.co.nz") {
        let is_folder = url.contains("/folder/") || url.contains("/#F!") || url.contains("#F!");
        return Some(make(
            PrismaCloudServiceType::Mega,
            if is_folder {
                "MEGA Cloud Folder"
            } else {
                "MEGA Video / Archive"
            },
            None,
            is_folder,
            false,
        ));
    }
    if host.contains("dropbox.com") {
        let is_folder = path_lower.contains("/sh/") || path_lower.contains("/folder");
        let mut direct = url.replace("?dl=0", "?raw=1");
        if !direct.contains("?raw=1") && !is_folder {
            direct.push_str(if direct.contains('?') {
                "&raw=1"
            } else {
                "?raw=1"
            });
        }
        return Some(make(
            PrismaCloudServiceType::Dropbox,
            if is_folder {
                "Dropbox Folder"
            } else {
                "Dropbox Media"
            },
            if is_folder { None } else { Some(direct) },
            is_folder,
            !is_folder,
        ));
    }
    if host.contains("pixeldrain.com") {
        let file_id = extract_path_segment_after(&uri.path, "/u/");
        let is_list = path_lower.contains("/l/");
        let direct = file_id.map(|id| format!("{}/api/file/{id}", uri.origin));
        let streamable = direct.is_some();
        return Some(make(
            PrismaCloudServiceType::Pixeldrain,
            if is_list {
                "Pixeldrain Gallery/List"
            } else {
                "Pixeldrain Video"
            },
            direct,
            is_list,
            streamable,
        ));
    }
    if host.contains("catbox.moe") {
        let is_video = path_lower.ends_with(".mp4")
            || path_lower.ends_with(".webm")
            || path_lower.ends_with(".mov")
            || path_lower.ends_with(".m4v");
        return Some(make(
            PrismaCloudServiceType::Catbox,
            "Catbox Upload",
            Some(url.to_string()),
            false,
            is_video,
        ));
    }
    if host.contains("mediafire.com") {
        let is_folder = path_lower.contains("/folder/") || url.contains("/?");
        return Some(make(
            PrismaCloudServiceType::Mediafire,
            if is_folder {
                "MediaFire Folder"
            } else {
                "MediaFire Download"
            },
            None,
            is_folder,
            false,
        ));
    }
    if host.contains("bunkr.") {
        let is_album = path_lower.contains("/a/") || path_lower.contains("/v/");
        return Some(make(
            PrismaCloudServiceType::Bunkr,
            if is_album {
                "Bunkr Album"
            } else {
                "Bunkr Media"
            },
            None,
            is_album,
            false,
        ));
    }
    if host.contains("gofile.io") {
        return Some(make(
            PrismaCloudServiceType::Gofile,
            "GoFile Folder / Archive",
            None,
            true,
            false,
        ));
    }
    if host.contains("terabox") || host.contains("1024tera") || host.contains("dubox") {
        return Some(make(
            PrismaCloudServiceType::Terabox,
            "TeraBox Cloud Share",
            None,
            true,
            false,
        ));
    }
    if path_lower.ends_with(".mp4")
        || path_lower.ends_with(".webm")
        || path_lower.ends_with(".mov")
        || path_lower.ends_with(".m4v")
        || path_lower.ends_with(".mkv")
    {
        let fallback_title = uri
            .path
            .rsplit('/')
            .find(|s| !s.is_empty())
            .unwrap_or("Video Stream");
        return Some(make(
            PrismaCloudServiceType::GenericVideo,
            fallback_title,
            Some(url.to_string()),
            false,
            true,
        ));
    }
    None
}

pub fn extract_cloud_links(input: &CloudLinkExtractInput) -> CloudLinkExtractResult {
    let mut links = Vec::new();
    let mut seen = HashSet::new();
    let detected_password = extract_password(input.content.as_deref());

    let mut add_link = |raw_url: &str, custom_title: Option<&str>| {
        let clean = strip_trailing_url_chars(raw_url);
        if clean.is_empty() || seen.contains(clean) {
            return;
        }
        if let Some(link) = classify_link(clean, custom_title, detected_password.as_deref()) {
            seen.insert(clean.to_string());
            links.push(link);
        }
    };

    if let Some(ref content) = input.content {
        if content.contains("<a") || content.contains("<A") {
            for (href, label) in extract_html_anchors(content) {
                let title = if label.is_empty() {
                    None
                } else {
                    Some(label.as_str())
                };
                add_link(&href, title);
            }
        }
        for url in extract_plain_urls(content) {
            add_link(&url, None);
        }
    }
    if let Some(ref source) = input.source {
        for url in extract_plain_urls(source) {
            add_link(&url, None);
        }
    }
    if let Some(ref embed_url) = input.embed_url {
        if !embed_url.trim().is_empty() {
            add_link(embed_url, input.embed_title.as_deref());
        }
    }

    CloudLinkExtractResult {
        links,
        detected_password,
    }
}

/// Cleans HTML commentary into readable plain text while preserving `<a href>` labels and URLs.
pub fn clean_commentary(raw_html: Option<&str>) -> String {
    let Some(raw) = raw_html else {
        return String::new();
    };
    if raw.trim().is_empty() {
        return String::new();
    }

    // Replace <a href="...">label</a> with `label (href)` or `href`
    let mut rewritten = String::with_capacity(raw.len());
    let lower = raw.to_ascii_lowercase();
    let mut cursor = 0usize;
    while let Some(rel_start) = lower[cursor..].find("<a") {
        let tag_start = cursor + rel_start;
        rewritten.push_str(&raw[cursor..tag_start]);
        let next_ch = lower[tag_start + 2..].chars().next();
        if !matches!(next_ch, Some(c) if c.is_whitespace()) {
            rewritten.push_str(&raw[tag_start..tag_start + 2]);
            cursor = tag_start + 2;
            continue;
        }
        let Some(rel_tag_end) = lower[tag_start..].find('>') else {
            rewritten.push_str(&raw[tag_start..]);
            cursor = raw.len();
            break;
        };
        let tag_end = tag_start + rel_tag_end;
        let open_tag = &raw[tag_start..tag_end];
        let open_tag_lower = &lower[tag_start..tag_end];
        let href = open_tag_lower.find("href=").and_then(|hpos| {
            let val_part = &open_tag[hpos + 5..];
            let quote = val_part.chars().next()?;
            if quote == '"' || quote == '\'' {
                let inner = &val_part[1..];
                let qend = inner.find(quote)?;
                Some(inner[..qend].trim().to_string())
            } else {
                None
            }
        });
        if let Some(rel_close) = lower[tag_end + 1..].find("</a>") {
            let close_start = tag_end + 1 + rel_close;
            let inner = &raw[tag_end + 1..close_start];
            let label = strip_html_tags(inner).trim().to_string();
            if let Some(h) = href {
                if label.is_empty() || label == h || h.contains(&label) {
                    rewritten.push_str(&h);
                } else {
                    rewritten.push_str(&format!("{label} ({h})"));
                }
            } else {
                rewritten.push_str(&label);
            }
            cursor = close_start + 4;
        } else {
            rewritten.push_str(&raw[tag_start..tag_end + 1]);
            cursor = tag_end + 1;
        }
    }
    if cursor < raw.len() {
        rewritten.push_str(&raw[cursor..]);
    }

    let formatted = rewritten
        .replace("<br>", "\n")
        .replace("<br/>", "\n")
        .replace("<br />", "\n")
        .replace("<BR>", "\n")
        .replace("</p>", "\n\n")
        .replace("</P>", "\n\n")
        .replace("</div>", "\n")
        .replace("</DIV>", "\n")
        .replace("<li>", "• ")
        .replace("<LI>", "• ")
        .replace("</li>", "\n")
        .replace("</LI>", "\n");

    let unescaped = strip_html_tags(&formatted)
        .replace("&nbsp;", " ")
        .replace("&amp;", "&")
        .replace("&lt;", "<")
        .replace("&gt;", ">")
        .replace("&quot;", "\"")
        .replace("&#39;", "'")
        .replace("&apos;", "'");

    let mut collapsed = String::with_capacity(unescaped.len());
    let mut consecutive_newlines = 0usize;
    for ch in unescaped.chars() {
        if ch == '\n' {
            consecutive_newlines += 1;
            if consecutive_newlines <= 2 {
                collapsed.push(ch);
            }
        } else {
            consecutive_newlines = 0;
            collapsed.push(ch);
        }
    }
    collapsed.trim().to_string()
}
