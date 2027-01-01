//! Framework-agnostic structured search query parser for `venire_timeline_core` (`NSH-49`).
//!
//! Parses user-entered search text into deterministic positive/negative tokens,
//! quoted phrases, and optional field qualifiers (`artist:`, `tag:`, `title:`,
//! `min:`, `ai:`, `type:`) with zero UI, IO, or external crate dependencies.

use serde::{Deserialize, Serialize};

use crate::query::TimelineQueryItem;

/// Structured representation of a search query string.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ParsedSearchQuery {
    /// Free-text terms that must ALL match title, artist label, or tags.
    #[serde(default)]
    pub include_terms: Vec<String>,
    /// Free-text terms that must NOT match title, artist label, or tags.
    #[serde(default)]
    pub exclude_terms: Vec<String>,
    /// Values for `artist:` qualifiers (case-insensitive substring match).
    #[serde(default)]
    pub artist_terms: Vec<String>,
    /// Values for `tag:` qualifiers (case-insensitive substring match).
    #[serde(default)]
    pub tag_terms: Vec<String>,
    /// Values for `title:` qualifiers (case-insensitive substring match).
    #[serde(default)]
    pub title_terms: Vec<String>,
    /// Minimum popularity threshold parsed from `min:` / `bookmarks:` qualifiers.
    #[serde(default)]
    pub min_popularity: Option<i64>,
    /// True when the query explicitly excludes AI works (`-ai`, `ai:off`, `ai:false`).
    #[serde(default)]
    pub hide_ai: bool,
    /// Optional media lens parsed from `type:` (`illust`, `novel`, `all`).
    #[serde(default)]
    pub media_lens: Option<String>,
}

impl ParsedSearchQuery {
    pub fn is_empty(&self) -> bool {
        self.include_terms.is_empty()
            && self.exclude_terms.is_empty()
            && self.artist_terms.is_empty()
            && self.tag_terms.is_empty()
            && self.title_terms.is_empty()
            && self.min_popularity.is_none()
            && !self.hide_ai
            && self.media_lens.is_none()
    }
}

/// Tokenizes raw search input preserving double-quoted phrases.
fn tokenize_query(raw: &str) -> Vec<(bool, String)> {
    let mut tokens = Vec::new();
    let mut chars = raw.chars().peekable();

    while let Some(&ch) = chars.peek() {
        if ch.is_whitespace() {
            chars.next();
            continue;
        }

        let mut negated = false;
        if ch == '-' {
            let mut look = chars.clone();
            look.next();
            if let Some(&next_ch) = look.peek()
                && !next_ch.is_whitespace()
            {
                negated = true;
                chars.next();
            }
        }

        let mut buf = String::new();
        if chars.peek() == Some(&'"') {
            chars.next(); // consume opening quote
            while let Some(c) = chars.next() {
                if c == '"' {
                    break;
                }
                if c == '\\'
                    && let Some(escaped) = chars.next()
                {
                    buf.push(escaped);
                    continue;
                }
                buf.push(c);
            }
        } else {
            while let Some(&c) = chars.peek() {
                if c.is_whitespace() {
                    break;
                }
                chars.next();
                buf.push(c);
            }
        }

        let trimmed = buf.trim().to_lowercase();
        if !trimmed.is_empty() {
            tokens.push((negated, trimmed));
        }
    }

    tokens
}

/// Parses a search string into a deterministic [`ParsedSearchQuery`].
///
/// Supports:
/// - Multi-term AND matching: `sky cloud`
/// - Quoted phrases: `"blue sky"`
/// - Negation: `-draft`, `-"low res"`, `-ai`
/// - Qualifiers: `artist:alice`, `tag:scenery`, `title:sunset`,
///   `min:500` / `bookmarks:>=500`, `ai:off`, `type:novel`
pub fn parse_search_query(raw: &str) -> ParsedSearchQuery {
    let mut parsed = ParsedSearchQuery::default();

    for (negated, token) in tokenize_query(raw) {
        if negated && token == "ai" {
            parsed.hide_ai = true;
            continue;
        }

        if !negated
            && let Some((key, value)) = token.split_once(':')
        {
            let value = value.trim().trim_matches('"');
            if !value.is_empty() {
                match key {
                    "artist" => {
                        parsed.artist_terms.push(value.to_string());
                        continue;
                    }
                    "tag" => {
                        parsed.tag_terms.push(value.to_string());
                        continue;
                    }
                    "title" => {
                        parsed.title_terms.push(value.to_string());
                        continue;
                    }
                    "min" | "bookmarks" | "pop" => {
                        let digits = value.trim_start_matches(">=").trim_start_matches('>');
                        if let Ok(n) = digits.parse::<i64>() {
                            parsed.min_popularity = Some(
                                parsed
                                    .min_popularity
                                    .map_or(n, |prev| prev.max(n)),
                            );
                            continue;
                        }
                    }
                    "ai" => {
                        if matches!(value, "off" | "false" | "0" | "no" | "hide") {
                            parsed.hide_ai = true;
                            continue;
                        }
                    }
                    "type" | "media" => {
                        if matches!(value, "all" | "illust" | "novel") {
                            parsed.media_lens = Some(value.to_string());
                            continue;
                        }
                    }
                    _ => {}
                }
            }
        }

        if negated {
            parsed.exclude_terms.push(token);
        } else {
            parsed.include_terms.push(token);
        }
    }

    parsed
}

fn any_field_contains(item: &TimelineQueryItem, needle: &str) -> bool {
    if let Some(title) = item.title.as_deref()
        && title.to_lowercase().contains(needle)
    {
        return true;
    }
    if let Some(artist) = item.base.artist_label.as_deref()
        && artist.to_lowercase().contains(needle)
    {
        return true;
    }
    item.tags
        .iter()
        .any(|tag| tag.to_lowercase().contains(needle))
}

/// Evaluates a parsed query against a single [`TimelineQueryItem`].
pub fn matches_parsed_query(item: &TimelineQueryItem, parsed: &ParsedSearchQuery) -> bool {
    if parsed.hide_ai && item.is_ai {
        return false;
    }
    if let Some(min_pop) = parsed.min_popularity
        && item.base.popularity < min_pop
    {
        return false;
    }
    if let Some(lens) = parsed.media_lens.as_deref() {
        let ok = match lens {
            "all" => true,
            "novel" => item.is_novel,
            "illust" => !item.is_novel,
            _ => true,
        };
        if !ok {
            return false;
        }
    }
    for term in &parsed.artist_terms {
        let hit = item
            .base
            .artist_label
            .as_deref()
            .is_some_and(|a| a.to_lowercase().contains(term))
            || item
                .base
                .artist_key
                .as_deref()
                .is_some_and(|k| k.to_lowercase().contains(term));
        if !hit {
            return false;
        }
    }
    for term in &parsed.title_terms {
        let hit = item
            .title
            .as_deref()
            .is_some_and(|t| t.to_lowercase().contains(term));
        if !hit {
            return false;
        }
    }
    for term in &parsed.tag_terms {
        let hit = item
            .tags
            .iter()
            .any(|tag| tag.to_lowercase().contains(term));
        if !hit {
            return false;
        }
    }
    for term in &parsed.include_terms {
        if !any_field_contains(item, term) {
            return false;
        }
    }
    for term in &parsed.exclude_terms {
        if any_field_contains(item, term) {
            return false;
        }
    }
    true
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::bucketer::TimelineItemInput;

    fn sample_item(
        id: &str,
        title: &str,
        artist: &str,
        tags: &[&str],
        popularity: i64,
        is_ai: bool,
        is_novel: bool,
    ) -> TimelineQueryItem {
        TimelineQueryItem {
            base: TimelineItemInput {
                id: id.to_string(),
                published_at_ms: None,
                bookmarked_at_ms: None,
                ingested_at_ms: None,
                artist_key: Some(artist.to_lowercase()),
                artist_label: Some(artist.to_string()),
                artist_avatar_url: None,
                source_key: Some("pixiv".to_string()),
                source_label: Some("Pixiv".to_string()),
                media_kind_key: Some(if is_novel { "novel" } else { "illust" }.to_string()),
                media_kind_label: Some(if is_novel { "Novel" } else { "Illust" }.to_string()),
                series_key: None,
                series_label: None,
                popularity,
            },
            title: Some(title.to_string()),
            tags: tags.iter().map(|s| s.to_string()).collect(),
            is_ai,
            is_novel,
        }
    }

    #[test]
    fn parses_plain_terms_phrases_negations_and_qualifiers() {
        let parsed = parse_search_query(
            r#"SKY "blue cloud" -draft -ai artist:Alice tag:scenery min:>=500 type:illust"#,
        );
        assert_eq!(parsed.include_terms, vec!["sky", "blue cloud"]);
        assert_eq!(parsed.exclude_terms, vec!["draft"]);
        assert_eq!(parsed.artist_terms, vec!["alice"]);
        assert_eq!(parsed.tag_terms, vec!["scenery"]);
        assert!(parsed.hide_ai);
        assert_eq!(parsed.min_popularity, Some(500));
        assert_eq!(parsed.media_lens.as_deref(), Some("illust"));
    }

    #[test]
    fn matches_structured_query_deterministically() {
        let item_ok = sample_item(
            "1",
            "Blue Cloud Sunset",
            "Alice",
            &["sky", "scenery"],
            800,
            false,
            false,
        );
        let item_ai = sample_item(
            "2",
            "Blue Cloud AI",
            "Alice",
            &["sky", "scenery"],
            1200,
            true,
            false,
        );
        let item_low = sample_item(
            "3",
            "Blue Cloud Draft",
            "Alice",
            &["sky", "scenery"],
            900,
            false,
            false,
        );

        let parsed = parse_search_query(r#"sky "blue cloud" -draft -ai artist:alice min:500"#);
        assert!(matches_parsed_query(&item_ok, &parsed));
        assert!(!matches_parsed_query(&item_ai, &parsed));
        assert!(!matches_parsed_query(&item_low, &parsed));
    }

    #[test]
    fn empty_and_whitespace_queries_match_everything() {
        let parsed = parse_search_query("   \t  ");
        assert!(parsed.is_empty());
        let item = sample_item("1", "Title", "Artist", &[], 0, false, false);
        assert!(matches_parsed_query(&item, &parsed));
    }
}
