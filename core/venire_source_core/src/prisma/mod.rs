//! Framework-agnostic Prisma external-site domain core (`NSH-47` / ADR-0032).
//!
//! Converges pure business logic previously living in `flutter/modules/module_prisma`:
//! - Canonical source normalization & artwork IDs (`pawchive_models.dart`, `prisma_site_catalog.dart`)
//! - Site query dialect translation & structured post filtering (`prisma_query_dialect.dart`, `prisma_site_adapter.dart`)
//! - Cloud media link extraction & commentary HTML cleaning (`prisma_cloud_link_extractor.dart`)
//! - Pawchive post mapping, atomic creators disk cache, and credential security auditing
//!   (`pawchive_post_mapper.dart`, `pawchive_creators_disk_cache.dart`, `pawchive_account_service.dart`)
//!
//! Zero NSH, zero FRB, and zero UI framework dependencies.

pub mod cloud_links;
pub mod creators_cache;
pub mod dialect;

use serde::{Deserialize, Serialize};
use serde_json::Value;

pub use cloud_links::{
    CloudLinkExtractInput, CloudLinkExtractResult, PrismaCloudMediaLink, PrismaCloudServiceType,
    clean_commentary, extract_cloud_links, extract_password,
};
pub use creators_cache::{
    CredentialSecurityAudit, PawchiveCreatorRecord, PawchiveCreatorSortOrder,
    PawchiveCreatorsCacheReadResult, PawchiveCreatorsCacheWriteResult, PawchivePostMappingResult,
    audit_credentials_security, map_pawchive_post_json, read_creators_cache,
    sort_pawchive_creators, write_creators_cache,
};
pub use dialect::{
    PrismaApiDialect, PrismaPostFilter, PrismaPostItem, PrismaQueryInput, TranslatedPrismaQuery,
    dialect_for_source, filter_and_sort_posts, translate_prisma_query,
};

/// Canonicalizes Booru/Prisma source names and labels so `Yande.re`, `booru.danbooru`,
/// `Konachan.net`, and `prisma.pawchive` map to stable lowercase keys matching
/// `ptilo-engine::external_sites`.
pub fn normalize_source_key(raw: &str) -> String {
    let lowered = raw.trim().to_ascii_lowercase();
    let lowered = lowered.strip_prefix("site:").unwrap_or(&lowered);
    match lowered {
        "yande.re" | "yandere" | "booru.yandere" => "yandere".to_string(),
        "konachan.net" | "konachan" | "booru.konachan" => "konachan".to_string(),
        "konachan.com" | "konachan_com" | "booru.konachan_com" => "konachan_com".to_string(),
        "e-shuushuu" | "e_shuushuu" | "eshuushuu" | "booru.eshuushuu" => "eshuushuu".to_string(),
        "are.na" | "are_na" | "arena" | "booru.arena" | "prisma.arena" => "arena".to_string(),
        "pawarchive" | "pawchive" | "prisma.pawchive" => "pawchive".to_string(),
        "anime-pictures" | "anime_pictures" | "booru.anime_pictures" => "anime_pictures".to_string(),
        "derpibooru" | "philomena" | "booru.derpibooru" | "booru.philomena" => "philomena".to_string(),
        "rule34_us" | "rule34us" | "booru.rule34_us" | "booru.rule34us" => "rule34us".to_string(),
        "rule34_paheal" | "paheal" | "booru.rule34_paheal" | "booru.paheal" => "paheal".to_string(),
        "shimmie" | "shimmie2" | "booru.shimmie2" => "shimmie2".to_string(),
        "e926" | "e621" | "booru.e621" => "e621".to_string(),
        other => other
            .strip_prefix("booru.")
            .or_else(|| other.strip_prefix("prisma."))
            .unwrap_or(other)
            .to_string(),
    }
}

/// Builds the canonical artwork ID aligned with `ptilo-engine` and `venire_source_core`:
/// `booru:<canonical_source>:<native_id>`.
pub fn canonical_artwork_id(source: &str, native_id: &str) -> String {
    format!(
        "booru:{}:{}",
        normalize_source_key(source),
        native_id.trim()
    )
}

/// Canonical R18 predicate aligned 1:1 with `ExternalPostItem::to_summary_json()`.
pub fn is_rating_r18(rating: &str, explicit_r18: Option<bool>) -> bool {
    if let Some(flag) = explicit_r18 {
        return flag;
    }
    matches!(
        rating.trim().to_ascii_lowercase().as_str(),
        "e" | "explicit" | "nsfw" | "r18"
    )
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum PawchiveMediaKind {
    Photo,
    Gif,
    Video,
    Audio,
    Archive,
    Swf,
    Unknown,
}

impl PawchiveMediaKind {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Photo => "photo",
            Self::Gif => "gif",
            Self::Video => "video",
            Self::Audio => "audio",
            Self::Archive => "archive",
            Self::Swf => "swf",
            Self::Unknown => "unknown",
        }
    }
}

/// Extracts a lowercase file extension (including leading `.`, max 6 chars) ignoring query/fragment.
pub fn extract_extension(value: &str) -> String {
    let trimmed = value.trim();
    if trimmed.is_empty() {
        return String::new();
    }
    let clean = trimmed
        .split('?')
        .next()
        .unwrap_or(trimmed)
        .split('#')
        .next()
        .unwrap_or(trimmed)
        .trim();
    if let Some(dot) = clean.rfind('.') {
        if dot + 1 < clean.len() {
            let ext = clean[dot..].to_ascii_lowercase();
            if ext.len() <= 6 {
                return ext;
            }
        }
    }
    String::new()
}

pub fn classify_media_type(path: &str, file_name: &str) -> PawchiveMediaKind {
    let ext_name = extract_extension(file_name);
    let ext = if !ext_name.is_empty() {
        ext_name
    } else {
        extract_extension(path)
    };
    match ext.as_str() {
        ".webm" | ".mp4" | ".mov" | ".mkv" | ".avi" | ".flv" | ".wmv" | ".m4v" | ".ts" => {
            PawchiveMediaKind::Video
        }
        ".mp3" | ".m4a" | ".wav" | ".ogg" | ".flac" | ".aac" | ".opus" | ".wma" => {
            PawchiveMediaKind::Audio
        }
        ".gif" => PawchiveMediaKind::Gif,
        ".swf" => PawchiveMediaKind::Swf,
        ".zip" | ".rar" | ".7z" | ".tar" | ".gz" | ".pdf" | ".txt" => PawchiveMediaKind::Archive,
        ".png" | ".jpg" | ".jpeg" | ".webp" | ".avif" | ".bmp" | ".heic" | ".tiff" => {
            PawchiveMediaKind::Photo
        }
        _ => PawchiveMediaKind::Unknown,
    }
}

/// Normalizes a Pawchive data path into `/aa/bb/<filename>` when filename >= 4 chars.
pub fn normalize_thumbnail_path(path: &str) -> String {
    let trimmed = path.trim();
    if trimmed.is_empty() {
        return String::new();
    }
    let clean = trimmed
        .split('?')
        .next()
        .unwrap_or(trimmed)
        .split('#')
        .next()
        .unwrap_or(trimmed)
        .trim();
    let filename = clean.rsplit('/').next().unwrap_or("");
    if filename.len() >= 4 {
        let mut chars = filename.chars();
        let p1: String = chars.by_ref().take(2).collect();
        let p2: String = chars.by_ref().take(2).collect();
        if p1.len() == 2 && p2.len() == 2 {
            return format!("/{p1}/{p2}/{filename}");
        }
    }
    if clean.starts_with('/') {
        clean.to_string()
    } else {
        format!("/{clean}")
    }
}

/// Normalizes numeric timestamps (epoch seconds vs milliseconds) into epoch milliseconds.
pub fn parse_timestamp_ms(value: &Value) -> Option<i64> {
    if let Some(n) = value.as_i64() {
        return Some(if n.abs() > 9_999_999_999 { n } else { n * 1000 });
    }
    if let Some(f) = value.as_f64() {
        if f.is_finite() {
            let n = f.trunc() as i64;
            return Some(if n.abs() > 9_999_999_999 { n } else { n * 1000 });
        }
    }
    if let Some(s) = value.as_str() {
        let trimmed = s.trim();
        if let Ok(n) = trimmed.parse::<i64>() {
            return Some(if n.abs() > 9_999_999_999 { n } else { n * 1000 });
        }
    }
    None
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PrismaSiteCatalogEntry {
    pub id: String,
    pub display_name: String,
    pub dialect: PrismaApiDialect,
    pub engine_key: String,
    pub zero_based_pagination: bool,
    pub requires_credentials: bool,
    pub supports_nsfw: bool,
    pub rust_engine_backed: bool,
    pub migration_status: String,
}

/// Canonical site catalog mirroring `prisma_site_catalog.dart` (13 sites),
/// explicitly recording which sites are already backed by `ptilo-engine` vs pending routing.
/// Base URLs are resolved dynamically from `ptilo-engine::source.capabilities` or site credentials.
pub fn default_site_catalog() -> Vec<PrismaSiteCatalogEntry> {
    let entry = |id: &str,
                 display_name: &str,
                 dialect: PrismaApiDialect,
                 engine_key: &str,
                 zero_based_pagination: bool,
                 requires_credentials: bool,
                 supports_nsfw: bool,
                 rust_engine_backed: bool,
                 migration_status: &str| PrismaSiteCatalogEntry {
        id: id.to_string(),
        display_name: display_name.to_string(),
        dialect,
        engine_key: engine_key.to_string(),
        zero_based_pagination,
        requires_credentials,
        supports_nsfw,
        rust_engine_backed,
        migration_status: migration_status.to_string(),
    };
    vec![
        entry("danbooru", "Danbooru", PrismaApiDialect::DanbooruV2, "danbooru", false, false, true, true, "ptilo_rust"),
        entry("gelbooru", "Gelbooru", PrismaApiDialect::GelbooruV02, "gelbooru", false, true, true, true, "ptilo_rust"),
        entry("safebooru", "Safebooru", PrismaApiDialect::GelbooruV02, "gelbooru", false, false, false, true, "ptilo_rust"),
        entry("e621", "e621 / e926", PrismaApiDialect::E621Json, "e621", false, false, true, true, "ptilo_rust"),
        entry("yandere", "Yande.re", PrismaApiDialect::MoebooruJson, "moebooru", false, false, true, true, "ptilo_rust"),
        entry("konachan", "Konachan", PrismaApiDialect::MoebooruJson, "moebooru", false, false, true, true, "ptilo_rust"),
        entry("pawchive", "Pawchive", PrismaApiDialect::CreatorArchiveRest, "pawchive", true, false, true, true, "ptilo_rust"),
        entry("kemono", "Kemono", PrismaApiDialect::CreatorArchiveRest, "creator_archive", true, false, true, true, "ptilo_rust"),
        entry("coomer", "Coomer", PrismaApiDialect::CreatorArchiveRest, "creator_archive", true, false, true, true, "ptilo_rust"),
        entry("wallhaven", "Wallhaven", PrismaApiDialect::DanbooruV2, "wallhaven", false, false, true, true, "ptilo_rust"),
        entry("aibooru", "AIBooru", PrismaApiDialect::DanbooruV2, "danbooru", false, false, true, true, "ptilo_rust"),
        entry("rule34", "Rule34", PrismaApiDialect::GelbooruV02, "gelbooru", false, false, true, true, "ptilo_rust"),
        entry("realbooru", "Realbooru", PrismaApiDialect::GelbooruV02, "gelbooru", false, false, true, true, "ptilo_rust"),
        entry("tbib", "TBIB", PrismaApiDialect::GelbooruV02, "gelbooru", false, false, true, true, "ptilo_rust"),
        entry("anime_pictures", "Anime-Pictures", PrismaApiDialect::DanbooruV2, "anime_pictures", false, false, true, true, "ptilo_rust"),
        entry("zerochan", "Zerochan", PrismaApiDialect::DanbooruV2, "zerochan", false, false, false, true, "ptilo_rust"),
        entry("sankaku", "Sankaku", PrismaApiDialect::DanbooruV2, "sankaku", false, false, true, true, "ptilo_rust"),
        entry("philomena", "Derpibooru", PrismaApiDialect::DanbooruV2, "philomena", false, false, true, true, "ptilo_rust"),
        entry("szurubooru", "Szurubooru", PrismaApiDialect::DanbooruV2, "szurubooru", true, true, true, true, "ptilo_rust"),
        entry("hydrus", "Hydrus", PrismaApiDialect::DanbooruV2, "hydrus", false, true, true, true, "ptilo_rust"),
        entry("shimmie2", "Shimmie2", PrismaApiDialect::GelbooruV02, "shimmie2", false, false, true, true, "ptilo_rust"),
        entry("eshuushuu", "E-Shuushuu", PrismaApiDialect::DanbooruV2, "eshuushuu", false, false, false, true, "ptilo_rust"),
        entry("nozomi", "Nozomi", PrismaApiDialect::DanbooruV2, "nozomi", false, false, true, true, "ptilo_rust"),
        entry("hybooru", "Hybooru", PrismaApiDialect::DanbooruV2, "hybooru", false, false, true, true, "ptilo_rust"),
        entry("rule34us", "Rule34.us", PrismaApiDialect::GelbooruV02, "rule34us", false, false, true, true, "ptilo_rust"),
        entry("paheal", "Paheal", PrismaApiDialect::GelbooruV02, "paheal", false, false, true, true, "ptilo_rust"),
        entry("arena", "Are.na", PrismaApiDialect::CreatorArchiveRest, "arena", false, false, false, true, "ptilo_rust"),
        entry("fapello", "Fapello", PrismaApiDialect::CreatorArchiveRest, "fapello", false, false, true, true, "ptilo_rust"),
        entry("mangadex", "MangaDex", PrismaApiDialect::MangaDexV5, "mangadex", false, false, true, false, "pending_manga_routing"),
        entry("mangalib", "MangaLib", PrismaApiDialect::LibMeApi, "lib_me", false, false, true, false, "pending_manga_routing"),
        entry("ranobelib", "RanobeLib", PrismaApiDialect::LibMeApi, "lib_me", false, false, true, false, "pending_novel_routing"),
    ]
}
