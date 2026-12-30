//! Pure-Rust Prisma query dialect translator & structured post filter (`NSH-47`).
//!
//! Replaces Dart `prisma_query_dialect.dart` and `prisma_site_adapter.dart` filtering logic,
//! eliminating UI-side `seedWorks` filtering and closing `min_score`/`hide_ai`/SFW gaps.

use std::collections::HashSet;

use serde::{Deserialize, Serialize};

use super::{canonical_artwork_id, default_site_catalog, is_rating_r18, normalize_source_key};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum PrismaApiDialect {
    DanbooruV2,
    GelbooruV02,
    E621Json,
    MoebooruJson,
    CreatorArchiveRest,
    MangaDexV5,
    LibMeApi,
}

pub fn dialect_for_source(source_id: &str) -> PrismaApiDialect {
    let key = normalize_source_key(source_id);
    for item in default_site_catalog() {
        if item.id == key {
            return item.dialect;
        }
    }
    match key.as_str() {
        "rule34" | "realbooru" | "tbib" => PrismaApiDialect::GelbooruV02,
        "e926" => PrismaApiDialect::E621Json,
        "konachan_com" => PrismaApiDialect::MoebooruJson,
        "aibooru" => PrismaApiDialect::DanbooruV2,
        _ => PrismaApiDialect::DanbooruV2,
    }
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PrismaQueryInput {
    pub source_id: String,
    #[serde(default)]
    pub display_name: Option<String>,
    #[serde(default)]
    pub dialect: Option<PrismaApiDialect>,
    #[serde(default)]
    pub base_url: Option<String>,
    #[serde(default)]
    pub custom_base_url: Option<String>,
    #[serde(default)]
    pub query: String,
    #[serde(default = "default_page")]
    pub page: u32,
    #[serde(default = "default_limit")]
    pub limit: u32,
    #[serde(default)]
    pub sort: String,
    #[serde(default)]
    pub include_r18: bool,
    #[serde(default)]
    pub allow_nsfw: bool,
    #[serde(default)]
    pub min_score: Option<i32>,
    #[serde(default)]
    pub hide_ai: bool,
    #[serde(default)]
    pub creator_service: Option<String>,
    #[serde(default)]
    pub language: Option<String>,
    #[serde(default)]
    pub zero_based_pagination: Option<bool>,
    #[serde(default)]
    pub requires_credentials: Option<bool>,
    #[serde(default)]
    pub has_credentials: bool,
    #[serde(default)]
    pub user_id: Option<String>,
}

fn default_page() -> u32 {
    1
}

fn default_limit() -> u32 {
    24
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TranslatedPrismaQuery {
    pub source_id: String,
    pub dialect: PrismaApiDialect,
    pub effective_base_url: String,
    pub wire_query: String,
    pub request_preview: String,
    pub notes: Vec<String>,
}

fn encode_query_component(raw: &str) -> String {
    let mut out = String::with_capacity(raw.len() + 8);
    for b in raw.bytes() {
        match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => {
                out.push(b as char);
            }
            b' ' => out.push('+'),
            other => {
                out.push_str(&format!("%{other:02X}"));
            }
        }
    }
    out
}

pub fn translate_prisma_query(input: &PrismaQueryInput) -> TranslatedPrismaQuery {
    let source_key = normalize_source_key(&input.source_id);
    let catalog_entry = default_site_catalog()
        .into_iter()
        .find(|entry| entry.id == source_key);

    let dialect = input
        .dialect
        .or_else(|| catalog_entry.as_ref().map(|e| e.dialect))
        .unwrap_or_else(|| dialect_for_source(&source_key));

    let display_name = input
        .display_name
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(ToOwned::to_owned)
        .or_else(|| catalog_entry.as_ref().map(|e| e.display_name.clone()))
        .unwrap_or_else(|| source_key.clone());

    let effective_base = input
        .custom_base_url
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .or_else(|| {
            input
                .base_url
                .as_deref()
                .map(str::trim)
                .filter(|s| !s.is_empty())
        })
        .unwrap_or("")
        .trim_end_matches('/')
        .to_string();

    let zero_based = input
        .zero_based_pagination
        .or_else(|| catalog_entry.as_ref().map(|e| e.zero_based_pagination))
        .unwrap_or(false);
    let requires_credentials = input
        .requires_credentials
        .or_else(|| catalog_entry.as_ref().map(|e| e.requires_credentials))
        .unwrap_or(false);

    let allow_nsfw = input.include_r18 || input.allow_nsfw;
    let raw_tokens: Vec<String> = input
        .query
        .split_whitespace()
        .filter(|t| !t.is_empty())
        .map(ToOwned::to_owned)
        .collect();
    let limit = input.limit.clamp(1, 200);
    let mut notes = Vec::new();

    match dialect {
        PrismaApiDialect::DanbooruV2 => {
            let mut tags = raw_tokens;
            if !allow_nsfw && !tags.iter().any(|t| t.starts_with("rating:")) {
                tags.push("rating:general".to_string());
                notes.push("Danbooru v2 自动附加 rating:general（SFW 保护）".to_string());
            }
            if let Some(min_score) = input.min_score {
                if !tags.iter().any(|t| t.starts_with("score:")) {
                    tags.push(format!("score:>={min_score}"));
                }
            }
            if input.hide_ai && !tags.iter().any(|t| t == "-ai-generated") {
                tags.push("-ai-generated".to_string());
            }
            if input.sort == "popular_desc" && !tags.iter().any(|t| t.starts_with("order:")) {
                tags.push("order:score".to_string());
            }
            let wire = tags.join(" ");
            let encoded = encode_query_component(&wire);
            TranslatedPrismaQuery {
                source_id: source_key,
                dialect,
                request_preview: format!(
                    "{effective_base}/posts.json?page={}&limit={limit}&tags={encoded}",
                    input.page
                ),
                effective_base_url: effective_base,
                wire_query: wire,
                notes,
            }
        }
        PrismaApiDialect::GelbooruV02 => {
            let mut tags = raw_tokens;
            if !allow_nsfw && !tags.iter().any(|t| t.starts_with("rating:")) {
                tags.push("rating:general".to_string());
                notes.push(format!("{display_name} v0.2 已附加 rating:general"));
            }
            if let Some(min_score) = input.min_score {
                if !tags.iter().any(|t| t.starts_with("score:")) {
                    tags.push(format!("score:>={min_score}"));
                }
            }
            if input.hide_ai && !tags.iter().any(|t| t == "-ai_generated") {
                tags.push("-ai_generated".to_string());
            }
            if input.sort == "popular_desc" && !tags.iter().any(|t| t.starts_with("sort:")) {
                tags.push("sort:score:desc".to_string());
            }
            let wire = tags.join(" ");
            let auth_suffix = if input.has_credentials {
                let uid = input.user_id.as_deref().unwrap_or("").trim();
                format!("&api_key=***&user_id={}", encode_query_component(uid))
            } else {
                String::new()
            };
            if requires_credentials && !input.has_credentials {
                notes.push(format!(
                    "提示：{display_name} 建议配置 API Key + User ID 以解除速率限制"
                ));
            }
            let pid = input.page.saturating_sub(1);
            TranslatedPrismaQuery {
                source_id: source_key,
                dialect,
                request_preview: format!(
                    "{effective_base}/index.php?page=dapi&s=post&q=index&json=1&pid={pid}&limit={limit}&tags={}{auth_suffix}",
                    encode_query_component(&wire)
                ),
                effective_base_url: effective_base,
                wire_query: wire,
                notes,
            }
        }
        PrismaApiDialect::E621Json => {
            let mut tags = raw_tokens;
            if !allow_nsfw && !tags.iter().any(|t| t.starts_with("rating:")) {
                tags.push("rating:s".to_string());
                notes.push("e621 使用 rating:s 映射全年龄筛选".to_string());
            }
            if let Some(min_score) = input.min_score {
                if !tags.iter().any(|t| t.starts_with("score:")) {
                    tags.push(format!("score:>={min_score}"));
                }
            }
            if input.sort == "popular_desc" && !tags.iter().any(|t| t.starts_with("order:")) {
                tags.push("order:favcount".to_string());
            }
            let wire = tags.join(" ");
            TranslatedPrismaQuery {
                source_id: source_key,
                dialect,
                request_preview: format!(
                    "{effective_base}/posts.json?page={}&limit={limit}&tags={}",
                    input.page,
                    encode_query_component(&wire)
                ),
                effective_base_url: effective_base,
                wire_query: wire,
                notes,
            }
        }
        PrismaApiDialect::MoebooruJson => {
            let mut tags = raw_tokens;
            if !allow_nsfw && !tags.iter().any(|t| t.starts_with("rating:")) {
                tags.push("rating:safe".to_string());
                notes.push("Moebooru (Yande.re) 自动附加 rating:safe".to_string());
            }
            if let Some(min_score) = input.min_score {
                if !tags.iter().any(|t| t.starts_with("score:")) {
                    tags.push(format!("score:>={min_score}"));
                }
            }
            if input.sort == "popular_desc" && !tags.iter().any(|t| t.starts_with("order:")) {
                tags.push("order:score".to_string());
            }
            let wire = tags.join(" ");
            TranslatedPrismaQuery {
                source_id: source_key,
                dialect,
                request_preview: format!(
                    "{effective_base}/post.json?page={}&limit={limit}&tags={}",
                    input.page,
                    encode_query_component(&wire)
                ),
                effective_base_url: effective_base,
                wire_query: wire,
                notes,
            }
        }
        PrismaApiDialect::CreatorArchiveRest => {
            let q = input.query.trim();
            let svc = input
                .creator_service
                .as_deref()
                .map(str::trim)
                .filter(|s| !s.is_empty() && !s.eq_ignore_ascii_case("all"));
            let is_pawchive = source_key == "pawchive";
            let service_segment = match svc {
                Some(s) if !is_pawchive => format!("&service={}", encode_query_component(s)),
                _ => String::new(),
            };
            if let Some(s) = svc {
                if is_pawchive {
                    notes.push(format!(
                        "已按平台筛选：{s}（/api/v1/posts 响应后按 service 过滤）"
                    ));
                } else {
                    notes.push(format!("已锁定创作者归档平台：{s}"));
                }
            }
            let page_idx = if zero_based {
                input.page.min(999_999)
            } else {
                input.page.saturating_sub(1).min(999_999)
            };
            let offset = u64::from(page_idx) * u64::from(limit);
            let mut wire_parts = Vec::new();
            if let Some(s) = svc {
                wire_parts.push(format!("service:{s}"));
            }
            if !q.is_empty() {
                wire_parts.push(q.to_string());
            }
            let wire = wire_parts.join(" ");
            let mut preview = format!("{effective_base}/api/v1/posts?o={offset}");
            if !q.is_empty() {
                preview.push_str(&format!("&q={}", encode_query_component(q)));
            }
            preview.push_str(&service_segment);
            TranslatedPrismaQuery {
                source_id: source_key,
                dialect,
                effective_base_url: effective_base,
                wire_query: wire,
                request_preview: preview,
                notes,
            }
        }
        PrismaApiDialect::MangaDexV5 => {
            let q = input.query.trim();
            let ratings = if allow_nsfw {
                "contentRating[]=safe&contentRating[]=suggestive&contentRating[]=erotica"
            } else {
                "contentRating[]=safe&contentRating[]=suggestive"
            };
            if let Some(lang) = input
                .language
                .as_deref()
                .map(str::trim)
                .filter(|s| !s.is_empty() && !s.eq_ignore_ascii_case("all"))
            {
                notes.push(format!("已按译文语言筛选：{lang}"));
            }
            let offset = u64::from(input.page.saturating_sub(1)) * u64::from(limit);
            TranslatedPrismaQuery {
                source_id: source_key,
                dialect,
                request_preview: format!(
                    "{effective_base}/manga?title={}&limit={limit}&offset={offset}&{ratings}",
                    encode_query_component(q)
                ),
                effective_base_url: effective_base,
                wire_query: q.to_string(),
                notes,
            }
        }
        PrismaApiDialect::LibMeApi => {
            let q = input.query.trim();
            let site_id = if source_key == "ranobelib" { "3" } else { "1" };
            notes.push(if source_key == "ranobelib" {
                "RanobeLib 轻小说 API（支持移交 Fushi 小说阅读器或气泡阅读）".to_string()
            } else {
                "MangaLib 漫画 API（支持章节目录直通 Rossi 阅读器）".to_string()
            });
            TranslatedPrismaQuery {
                source_id: source_key,
                dialect,
                request_preview: format!(
                    "{effective_base}/api/manga?site_id[]={site_id}&page={}&q={}",
                    input.page,
                    encode_query_component(q)
                ),
                effective_base_url: effective_base,
                wire_query: q.to_string(),
                notes,
            }
        }
    }
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PrismaPostItem {
    #[serde(default)]
    pub id: String,
    #[serde(default)]
    pub native_id: String,
    #[serde(default)]
    pub source_id: String,
    #[serde(default)]
    pub title: String,
    #[serde(default)]
    pub translated_title: Option<String>,
    #[serde(default)]
    pub author_name: String,
    #[serde(default)]
    pub translated_author_name: Option<String>,
    #[serde(default)]
    pub rating: String,
    #[serde(default)]
    pub is_r18: Option<bool>,
    #[serde(default)]
    pub is_ai: bool,
    #[serde(default)]
    pub score: i32,
    #[serde(default)]
    pub total_bookmarks: Option<i32>,
    #[serde(default)]
    pub creator_service: Option<String>,
    #[serde(default)]
    pub tags: Vec<String>,
    #[serde(default)]
    pub preview_url: String,
    #[serde(default)]
    pub sample_url: String,
    #[serde(default)]
    pub original_url: String,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PrismaPostFilter {
    #[serde(default)]
    pub query: String,
    #[serde(default)]
    pub allow_nsfw: bool,
    #[serde(default)]
    pub hide_ai: bool,
    #[serde(default)]
    pub min_score: Option<i32>,
    #[serde(default)]
    pub creator_service: Option<String>,
    #[serde(default)]
    pub sort: String,
    #[serde(default = "default_dedup")]
    pub deduplicate: bool,
}

fn default_dedup() -> bool {
    true
}

/// Pure-Rust structured post filter & canonicalizer replacing Dart `PrismaSiteAdapter.search`
/// and TS UI-side post filtering.
pub fn filter_and_sort_posts(
    posts: Vec<PrismaPostItem>,
    filter: &PrismaPostFilter,
) -> Vec<PrismaPostItem> {
    let mut include_tokens = Vec::new();
    let mut exclude_tokens = Vec::new();

    for token in filter
        .query
        .split_whitespace()
        .map(|s| s.to_ascii_lowercase())
        .filter(|s| !s.is_empty())
    {
        if token.starts_with("rating:")
            || token.starts_with("score:")
            || token.starts_with("order:")
            || token.starts_with("sort:")
            || token.starts_with("service:")
        {
            continue;
        }
        if let Some(ex) = token.strip_prefix('-') {
            if !ex.is_empty() {
                exclude_tokens.push(ex.to_string());
            }
        } else {
            include_tokens.push(token);
        }
    }

    let target_service = filter
        .creator_service
        .as_deref()
        .map(|s| s.trim().to_ascii_lowercase())
        .filter(|s| !s.is_empty() && s != "all");

    let mut seen = HashSet::new();
    let mut out = Vec::with_capacity(posts.len());

    for mut item in posts {
        let canonical_source = normalize_source_key(&item.source_id);
        let native_id = if !item.native_id.trim().is_empty() {
            item.native_id.trim().to_string()
        } else {
            item.id.trim().to_string()
        };
        let canonical_id = if !canonical_source.is_empty() && !native_id.is_empty() {
            canonical_artwork_id(&canonical_source, &native_id)
        } else {
            item.id.clone()
        };

        if filter.deduplicate && !canonical_id.is_empty() && !seen.insert(canonical_id.clone()) {
            continue;
        }

        let r18 = is_rating_r18(&item.rating, item.is_r18);
        if !filter.allow_nsfw && r18 {
            continue;
        }
        if filter.hide_ai && item.is_ai {
            continue;
        }
        let effective_score = item.total_bookmarks.unwrap_or(item.score).max(item.score);
        if let Some(min_score) = filter.min_score {
            if effective_score < min_score {
                continue;
            }
        }
        if let Some(ref svc) = target_service {
            if let Some(ref item_svc) = item.creator_service {
                if !item_svc.trim().eq_ignore_ascii_case(svc) {
                    continue;
                }
            }
        }

        if !include_tokens.is_empty() || !exclude_tokens.is_empty() {
            let mut haystack = String::new();
            haystack.push_str(&item.title);
            haystack.push(' ');
            if let Some(ref tt) = item.translated_title {
                haystack.push_str(tt);
                haystack.push(' ');
            }
            haystack.push_str(&item.author_name);
            haystack.push(' ');
            if let Some(ref ta) = item.translated_author_name {
                haystack.push_str(ta);
                haystack.push(' ');
            }
            for tag in &item.tags {
                haystack.push_str(tag);
                haystack.push(' ');
            }
            let haystack_lower = haystack.to_ascii_lowercase();
            if exclude_tokens.iter().any(|ex| haystack_lower.contains(ex)) {
                continue;
            }
            if !include_tokens.iter().all(|inc| haystack_lower.contains(inc)) {
                continue;
            }
        }

        item.source_id = canonical_source;
        item.native_id = native_id;
        item.id = canonical_id;
        item.is_r18 = Some(r18);
        item.total_bookmarks = Some(effective_score);
        out.push(item);
    }

    if filter.sort == "popular_desc" {
        out.sort_by(|a, b| {
            let sb = b.total_bookmarks.unwrap_or(b.score);
            let sa = a.total_bookmarks.unwrap_or(a.score);
            sb.cmp(&sa)
        });
    }

    out
}
