//! Framework-agnostic filtering, sorting, active-artist aggregation, and
//! unified pagination cursor engine for Venire search & timeline feeds (`NSH-49`).
//!
//! Keeps all filter/sort/dedupe/cursor state transitions in Rust Core so NSH TSX
//! (and future Flutter/CMP callers) only render results and forward events.

use std::collections::{HashMap, HashSet};

use serde::{Deserialize, Serialize};

use crate::bucketer::{
    TimelineBucketer, TimelineItemInput, TimelineSection, TimelineSubGroupBucket,
};
use crate::config::TimelineConfig;

/// Extended timeline item with optional search/filter attributes.
///
/// Flattens [`TimelineItemInput`] so existing timeline payloads deserialize
/// cleanly while search/following callers can attach `title`, `tags`, `isAi`,
/// and `isNovel`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TimelineQueryItem {
    #[serde(flatten)]
    pub base: TimelineItemInput,
    #[serde(default)]
    pub title: Option<String>,
    #[serde(default)]
    pub tags: Vec<String>,
    #[serde(default)]
    pub is_ai: bool,
    #[serde(default)]
    pub is_novel: bool,
}

/// Filter criteria evaluated deterministically in Rust Core.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TimelineQueryFilter {
    /// Optional media lens: `"all"`, `"illust"`, or `"novel"`.
    #[serde(default)]
    pub media_lens: Option<String>,
    /// Optional exact artist key filter (matches `base.artist_key` or `base.artist_label`).
    #[serde(default)]
    pub artist_key: Option<String>,
    /// Item IDs to exclude (e.g. already-bookmarked IDs when `hideBookmarked` is enabled).
    #[serde(default)]
    pub exclude_ids: Vec<String>,
    /// When `true`, filters out AI-generated items (`is_ai == true`).
    #[serde(default)]
    pub hide_ai: bool,
    /// Optional minimum popularity / bookmark threshold (inclusive).
    #[serde(default)]
    pub min_popularity: Option<i64>,
    /// Optional case-insensitive text filter matched against title, artist label, or tags.
    #[serde(default)]
    pub query_text: Option<String>,
}

/// Sort mode applied after filtering.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum TimelineQuerySort {
    #[default]
    PreserveOrder,
    Newest,
    Oldest,
    PopularityDesc,
}

/// Unified pagination cursor across Pixiv (`offset` + `opaque_cursor`),
/// Booru (`page`), and Local Ranking / Following (`offset`).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TimelinePaginationCursor {
    pub source_kind: String,
    #[serde(default)]
    pub offset: Option<u64>,
    #[serde(default)]
    pub page: Option<u64>,
    #[serde(default)]
    pub opaque_cursor: Option<String>,
    #[serde(default)]
    pub has_more: bool,
    #[serde(default)]
    pub loaded_count: usize,
    #[serde(default)]
    pub generation: u64,
}

impl TimelinePaginationCursor {
    pub fn initial(source_kind: impl Into<String>, generation: u64) -> Self {
        let kind = source_kind.into();
        let is_booru = kind.eq_ignore_ascii_case("booru");
        Self {
            source_kind: kind,
            offset: if is_booru { None } else { Some(0) },
            page: if is_booru { Some(1) } else { None },
            opaque_cursor: None,
            has_more: true,
            loaded_count: 0,
            generation,
        }
    }

    pub fn reset(&self, next_source_kind: Option<&str>) -> Self {
        let kind = next_source_kind.unwrap_or(&self.source_kind).to_string();
        Self::initial(kind, self.generation.saturating_add(1))
    }

    /// Advances the cursor deterministically from a backend page response.
    pub fn advance(&self, input: &TimelineCursorAdvanceInput) -> Self {
        let incoming = input.incoming_count;
        let raw = input.raw_count.unwrap_or(incoming);
        let next_loaded = self.loaded_count.saturating_add(incoming);

        let clean_cursor = input
            .next_cursor
            .as_deref()
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .map(ToString::to_string);

        let is_booru = self.source_kind.eq_ignore_ascii_case("booru");

        let (next_offset, next_page, next_opaque, inferred_has_more) = if is_booru {
            let computed_page = input.next_page.or_else(|| {
                if raw == 0 {
                    self.page
                } else {
                    Some(self.page.unwrap_or(1).saturating_add(1))
                }
            });
            let more = if raw == 0 {
                false
            } else if let Some(page_size) = input.page_size {
                raw >= page_size
            } else {
                input.next_page.is_some()
            };
            (None, computed_page, clean_cursor, more)
        } else {
            let computed_offset = input.next_offset.or_else(|| {
                if raw == 0 {
                    self.offset
                } else {
                    Some(self.offset.unwrap_or(0).saturating_add(raw as u64))
                }
            });
            let more = if raw == 0 {
                false
            } else if clean_cursor.is_some() {
                true
            } else if let Some(page_size) = input.page_size {
                raw >= page_size
            } else {
                input.next_offset.is_some()
            };
            (computed_offset, None, clean_cursor, more)
        };

        let final_has_more = match input.has_more {
            Some(explicit) => explicit && raw > 0,
            None => inferred_has_more,
        };

        Self {
            source_kind: self.source_kind.clone(),
            offset: next_offset,
            page: next_page,
            opaque_cursor: next_opaque,
            has_more: final_has_more,
            loaded_count: next_loaded,
            generation: self.generation,
        }
    }
}

/// Backend page metadata used to advance [`TimelinePaginationCursor`].
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TimelineCursorAdvanceInput {
    #[serde(default)]
    pub incoming_count: usize,
    #[serde(default)]
    pub raw_count: Option<usize>,
    #[serde(default)]
    pub next_offset: Option<u64>,
    #[serde(default)]
    pub next_page: Option<u64>,
    #[serde(default)]
    pub next_cursor: Option<String>,
    #[serde(default)]
    pub has_more: Option<bool>,
    #[serde(default)]
    pub page_size: Option<usize>,
}

/// Active artist summary sorted descending by item count.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TimelineArtistSummary {
    pub artist_key: String,
    pub label: String,
    #[serde(default)]
    pub avatar_url: Option<String>,
    pub count: usize,
}

/// Result of running [`TimelineQueryEngine::evaluate`].
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TimelineQueryResult {
    pub matched_ids: Vec<String>,
    pub total_input: usize,
    pub total_matched: usize,
    pub duplicate_count: usize,
    pub sections: Vec<TimelineSection>,
    pub active_artists: Vec<TimelineArtistSummary>,
    pub artist_groups: Vec<TimelineSubGroupBucket>,
}

/// Result of running [`TimelineQueryEngine::merge_page`].
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TimelinePageMergeResult {
    pub merged_ids: Vec<String>,
    pub added_ids: Vec<String>,
    pub duplicate_count: usize,
    pub total_matched: usize,
    pub sections: Vec<TimelineSection>,
    pub active_artists: Vec<TimelineArtistSummary>,
    pub artist_groups: Vec<TimelineSubGroupBucket>,
    pub cursor: TimelinePaginationCursor,
}

/// Stateless Rust Core engine for search/timeline filtering, sorting,
/// active-artist aggregation, and deduplicated cursor page merging.
pub struct TimelineQueryEngine;

impl TimelineQueryEngine {
    /// Deduplicates, filters, sorts, buckets, and aggregates artists in one pass.
    pub fn evaluate(
        items: &[TimelineQueryItem],
        filter: &TimelineQueryFilter,
        sort: TimelineQuerySort,
        timeline_config: &TimelineConfig,
        now_ms: i64,
        tz_offset_seconds: i32,
    ) -> TimelineQueryResult {
        let total_input = items.len();
        let mut seen_ids: HashSet<&str> = HashSet::with_capacity(items.len());
        let mut deduped: Vec<(usize, &TimelineQueryItem)> = Vec::with_capacity(items.len());
        let mut duplicate_count = 0usize;

        for (idx, item) in items.iter().enumerate() {
            if seen_ids.insert(item.base.id.as_str()) {
                deduped.push((idx, item));
            } else {
                duplicate_count += 1;
            }
        }

        let exclude_set: HashSet<&str> = filter.exclude_ids.iter().map(String::as_str).collect();
        let normalized_query = filter
            .query_text
            .as_deref()
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .map(str::to_lowercase);
        let normalized_artist = filter
            .artist_key
            .as_deref()
            .map(str::trim)
            .filter(|s| !s.is_empty());
        let normalized_lens = filter
            .media_lens
            .as_deref()
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .map(str::to_lowercase);

        // Compute active artists on the media-lens-scoped items before single-artist filtering
        // so the artist rail stays populated when a single artist chip is selected.
        let lens_items: Vec<&TimelineQueryItem> = deduped
            .iter()
            .filter(|(_, item)| matches_media_lens(item, normalized_lens.as_deref()))
            .map(|(_, item)| *item)
            .collect();
        let active_artists = aggregate_active_artists(&lens_items);

        let mut filtered: Vec<(usize, &TimelineQueryItem)> = deduped
            .into_iter()
            .filter(|(_, item)| {
                if !matches_media_lens(item, normalized_lens.as_deref()) {
                    return false;
                }
                if let Some(target_artist) = normalized_artist {
                    let key_match = item
                        .base
                        .artist_key
                        .as_deref()
                        .map(str::trim)
                        == Some(target_artist);
                    let label_match = item
                        .base
                        .artist_label
                        .as_deref()
                        .map(str::trim)
                        == Some(target_artist);
                    if !key_match && !label_match {
                        return false;
                    }
                }
                if !exclude_set.is_empty() && exclude_set.contains(item.base.id.as_str()) {
                    return false;
                }
                if filter.hide_ai && item.is_ai {
                    return false;
                }
                if let Some(min_pop) = filter.min_popularity {
                    if item.base.popularity < min_pop {
                        return false;
                    }
                }
                if let Some(q) = normalized_query.as_deref() {
                    if !matches_query_text(item, q) {
                        return false;
                    }
                }
                true
            })
            .collect();

        match sort {
            TimelineQuerySort::PreserveOrder => {}
            TimelineQuerySort::Newest => {
                filtered.sort_by(|(idx_a, a), (idx_b, b)| {
                    compare_opt_desc(a.base.published_at_ms, b.base.published_at_ms)
                        .then_with(|| idx_a.cmp(idx_b))
                });
            }
            TimelineQuerySort::Oldest => {
                filtered.sort_by(|(idx_a, a), (idx_b, b)| {
                    compare_opt_asc(a.base.published_at_ms, b.base.published_at_ms)
                        .then_with(|| idx_a.cmp(idx_b))
                });
            }
            TimelineQuerySort::PopularityDesc => {
                filtered.sort_by(|(idx_a, a), (idx_b, b)| {
                    b.base
                        .popularity
                        .cmp(&a.base.popularity)
                        .then_with(|| idx_a.cmp(idx_b))
                });
            }
        }

        let matched_ids: Vec<String> = filtered.iter().map(|(_, i)| i.base.id.clone()).collect();
        let total_matched = matched_ids.len();

        let base_inputs: Vec<TimelineItemInput> =
            filtered.iter().map(|(_, i)| i.base.clone()).collect();
        let sections = if timeline_config.enabled {
            TimelineBucketer::build(&base_inputs, timeline_config, now_ms, tz_offset_seconds)
        } else {
            Vec::new()
        };

        let artist_groups = build_artist_groups(&filtered);

        TimelineQueryResult {
            matched_ids,
            total_input,
            total_matched,
            duplicate_count,
            sections,
            active_artists,
            artist_groups,
        }
    }

    /// Merges a newly fetched page into existing items with ID deduplication,
    /// advances the pagination cursor, and evaluates filter/sort/timeline sections.
    #[allow(clippy::too_many_arguments)]
    pub fn merge_page(
        existing_items: &[TimelineQueryItem],
        new_items: &[TimelineQueryItem],
        filter: &TimelineQueryFilter,
        sort: TimelineQuerySort,
        timeline_config: &TimelineConfig,
        cursor: &TimelinePaginationCursor,
        advance_input: &TimelineCursorAdvanceInput,
        now_ms: i64,
        tz_offset_seconds: i32,
    ) -> TimelinePageMergeResult {
        let mut seen: HashSet<&str> = HashSet::with_capacity(existing_items.len() + new_items.len());
        let mut combined: Vec<TimelineQueryItem> =
            Vec::with_capacity(existing_items.len() + new_items.len());

        for item in existing_items {
            if seen.insert(item.base.id.as_str()) {
                combined.push(item.clone());
            }
        }

        let mut added_ids: Vec<String> = Vec::new();
        let mut duplicate_count = 0usize;
        for item in new_items {
            if seen.insert(item.base.id.as_str()) {
                added_ids.push(item.base.id.clone());
                combined.push(item.clone());
            } else {
                duplicate_count += 1;
            }
        }

        let mut effective_advance = advance_input.clone();
        if effective_advance.incoming_count == 0 {
            effective_advance.incoming_count = added_ids.len();
        }
        if effective_advance.raw_count.is_none() {
            effective_advance.raw_count = Some(new_items.len());
        }
        let next_cursor = cursor.advance(&effective_advance);

        let eval = Self::evaluate(
            &combined,
            filter,
            sort,
            timeline_config,
            now_ms,
            tz_offset_seconds,
        );

        TimelinePageMergeResult {
            merged_ids: eval.matched_ids,
            added_ids,
            duplicate_count,
            total_matched: eval.total_matched,
            sections: eval.sections,
            active_artists: eval.active_artists,
            artist_groups: eval.artist_groups,
            cursor: next_cursor,
        }
    }
}

fn matches_media_lens(item: &TimelineQueryItem, lens: Option<&str>) -> bool {
    match lens {
        None | Some("all") => true,
        Some("novel") => item.is_novel,
        Some("illust") => !item.is_novel,
        Some(other) => item
            .base
            .media_kind_key
            .as_deref()
            .map(|k| k.eq_ignore_ascii_case(other))
            .unwrap_or(false),
    }
}

fn matches_query_text(item: &TimelineQueryItem, needle_lower: &str) -> bool {
    if let Some(title) = item.title.as_deref() {
        if title.to_lowercase().contains(needle_lower) {
            return true;
        }
    }
    if let Some(artist) = item.base.artist_label.as_deref() {
        if artist.to_lowercase().contains(needle_lower) {
            return true;
        }
    }
    item.tags
        .iter()
        .any(|tag| tag.to_lowercase().contains(needle_lower))
}

fn compare_opt_desc(a: Option<i64>, b: Option<i64>) -> std::cmp::Ordering {
    match (a, b) {
        (None, None) => std::cmp::Ordering::Equal,
        (None, Some(_)) => std::cmp::Ordering::Greater,
        (Some(_), None) => std::cmp::Ordering::Less,
        (Some(ta), Some(tb)) => tb.cmp(&ta),
    }
}

fn compare_opt_asc(a: Option<i64>, b: Option<i64>) -> std::cmp::Ordering {
    match (a, b) {
        (None, None) => std::cmp::Ordering::Equal,
        (None, Some(_)) => std::cmp::Ordering::Greater,
        (Some(_), None) => std::cmp::Ordering::Less,
        (Some(ta), Some(tb)) => ta.cmp(&tb),
    }
}

fn aggregate_active_artists(items: &[&TimelineQueryItem]) -> Vec<TimelineArtistSummary> {
    let mut index_by_key: HashMap<String, usize> = HashMap::new();
    let mut summaries: Vec<TimelineArtistSummary> = Vec::new();

    for item in items {
        let key = item
            .base
            .artist_key
            .as_deref()
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .or_else(|| {
                item.base
                    .artist_label
                    .as_deref()
                    .map(str::trim)
                    .filter(|s| !s.is_empty())
            })
            .unwrap_or("_unknown")
            .to_string();
        if let Some(&idx) = index_by_key.get(&key) {
            summaries[idx].count += 1;
        } else {
            let idx = summaries.len();
            index_by_key.insert(key.clone(), idx);
            let label = item
                .base
                .artist_label
                .as_deref()
                .map(str::trim)
                .filter(|s| !s.is_empty())
                .unwrap_or(&key)
                .to_string();
            summaries.push(TimelineArtistSummary {
                artist_key: key,
                label,
                avatar_url: item.base.artist_avatar_url.clone(),
                count: 1,
            });
        }
    }

    summaries.sort_by(|a, b| b.count.cmp(&a.count).then_with(|| a.artist_key.cmp(&b.artist_key)));
    summaries
}

fn build_artist_groups(items: &[(usize, &TimelineQueryItem)]) -> Vec<TimelineSubGroupBucket> {
    let mut index_by_key: HashMap<String, usize> = HashMap::new();
    let mut groups: Vec<TimelineSubGroupBucket> = Vec::new();

    for (_, item) in items {
        let key = item
            .base
            .artist_key
            .as_deref()
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .or_else(|| {
                item.base
                    .artist_label
                    .as_deref()
                    .map(str::trim)
                    .filter(|s| !s.is_empty())
            })
            .unwrap_or("_unknown")
            .to_string();
        if let Some(&idx) = index_by_key.get(&key) {
            groups[idx].item_ids.push(item.base.id.clone());
        } else {
            let idx = groups.len();
            index_by_key.insert(key.clone(), idx);
            let label = item
                .base
                .artist_label
                .as_deref()
                .map(str::trim)
                .filter(|s| !s.is_empty())
                .unwrap_or(&key)
                .to_string();
            groups.push(TimelineSubGroupBucket {
                group_key: format!("artist::{key}"),
                sub_key: key,
                label,
                avatar_url: item.base.artist_avatar_url.clone(),
                item_ids: vec![item.base.id.clone()],
            });
        }
    }

    groups
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::calendar::parse_iso8601_to_epoch_ms;
    use crate::config::TimelineGranularity;

    fn qitem(
        id: &str,
        iso: Option<&str>,
        artist_key: &str,
        artist_label: &str,
        popularity: i64,
        is_ai: bool,
        is_novel: bool,
        tags: &[&str],
    ) -> TimelineQueryItem {
        TimelineQueryItem {
            base: TimelineItemInput {
                id: id.to_string(),
                published_at_ms: iso.and_then(parse_iso8601_to_epoch_ms),
                bookmarked_at_ms: None,
                ingested_at_ms: None,
                artist_key: Some(artist_key.to_string()),
                artist_label: Some(artist_label.to_string()),
                artist_avatar_url: None,
                source_key: Some("pixiv".to_string()),
                source_label: Some("Pixiv".to_string()),
                media_kind_key: Some(if is_novel { "novel" } else { "illust" }.to_string()),
                media_kind_label: Some(if is_novel { "Novel" } else { "Illust" }.to_string()),
                series_key: None,
                series_label: None,
                popularity,
            },
            title: Some(format!("Work {id}")),
            tags: tags.iter().map(|s| s.to_string()).collect(),
            is_ai,
            is_novel,
        }
    }

    #[test]
    fn evaluates_filters_sorting_and_buckets_deterministically() {
        let now_ms = parse_iso8601_to_epoch_ms("2026-12-30T12:00:00Z").unwrap();
        let items = vec![
            qitem("1", Some("2026-12-30T08:00:00Z"), "a1", "Alice", 500, false, false, &["scenery"]),
            qitem("2", Some("2026-12-29T08:00:00Z"), "a2", "Bob", 1200, true, false, &["ai", "city"]),
            qitem("3", Some("2026-12-29T06:00:00Z"), "a1", "Alice", 900, false, false, &["scenery"]),
            qitem("4", Some("2026-12-20T06:00:00Z"), "a3", "Carol", 300, false, true, &["novel"]),
            // Duplicate ID should be ignored
            qitem("1", Some("2026-12-30T08:00:00Z"), "a1", "Alice", 500, false, false, &["scenery"]),
        ];

        let filter = TimelineQueryFilter {
            media_lens: Some("illust".to_string()),
            hide_ai: true,
            min_popularity: Some(400),
            exclude_ids: vec![],
            artist_key: None,
            query_text: Some("SCENERY".to_string()),
        };
        let cfg = TimelineConfig {
            enabled: true,
            granularity: TimelineGranularity::SmartRelative,
            ..TimelineConfig::disabled()
        };

        let res = TimelineQueryEngine::evaluate(
            &items,
            &filter,
            TimelineQuerySort::PopularityDesc,
            &cfg,
            now_ms,
            0,
        );

        assert_eq!(res.total_input, 5);
        assert_eq!(res.duplicate_count, 1);
        assert_eq!(res.matched_ids, vec!["3", "1"]);
        assert_eq!(res.sections.len(), 2);
        assert_eq!(res.sections[0].bucket_key, "rel:today");
        assert_eq!(res.sections[1].bucket_key, "rel:yesterday");
        assert_eq!(res.active_artists[0].artist_key, "a1");
        assert_eq!(res.active_artists[0].count, 2);
        assert_eq!(res.artist_groups.len(), 1);
        assert_eq!(res.artist_groups[0].item_ids, vec!["3", "1"]);
    }

    #[test]
    fn merges_overlapping_cursor_pages_and_advances_pixiv_booru_and_local_cursors() {
        let now_ms = parse_iso8601_to_epoch_ms("2026-12-30T12:00:00Z").unwrap();
        let cfg = TimelineConfig {
            enabled: true,
            granularity: TimelineGranularity::Day,
            ..TimelineConfig::disabled()
        };
        let page1 = vec![
            qitem("10", Some("2026-12-30T10:00:00Z"), "a1", "Alice", 100, false, false, &[]),
            qitem("11", Some("2026-12-29T10:00:00Z"), "a2", "Bob", 200, false, false, &[]),
        ];
        let page2_overlap = vec![
            qitem("11", Some("2026-12-29T10:00:00Z"), "a2", "Bob", 200, false, false, &[]),
            qitem("12", Some("2026-12-28T10:00:00Z"), "a3", "Carol", 300, false, false, &[]),
        ];

        // Pixiv cursor with opaque next_cursor token
        let pixiv_cursor = TimelinePaginationCursor::initial("pixiv", 1);
        let merged = TimelineQueryEngine::merge_page(
            &page1,
            &page2_overlap,
            &TimelineQueryFilter::default(),
            TimelineQuerySort::PreserveOrder,
            &cfg,
            &pixiv_cursor,
            &TimelineCursorAdvanceInput {
                incoming_count: 0,
                raw_count: Some(2),
                next_offset: Some(30),
                next_page: None,
                next_cursor: Some("cursor:offset=30".to_string()),
                has_more: Some(true),
                page_size: Some(30),
            },
            now_ms,
            0,
        );
        assert_eq!(merged.added_ids, vec!["12"]);
        assert_eq!(merged.duplicate_count, 1);
        assert_eq!(merged.merged_ids, vec!["10", "11", "12"]);
        assert_eq!(merged.cursor.offset, Some(30));
        assert!(merged.cursor.has_more);
        assert_eq!(merged.cursor.loaded_count, 1);

        // Booru page cursor reaches end when raw_count < page_size
        let booru_cursor = TimelinePaginationCursor::initial("booru", 2);
        let booru_next = booru_cursor.advance(&TimelineCursorAdvanceInput {
            incoming_count: 10,
            raw_count: Some(10),
            next_offset: None,
            next_page: Some(2),
            next_cursor: None,
            has_more: None,
            page_size: Some(30),
        });
        assert_eq!(booru_next.page, Some(2));
        assert!(!booru_next.has_more);

        // Reset bumps generation so stale requests can be discarded
        let reset = booru_next.reset(Some("local_ranking"));
        assert_eq!(reset.generation, 3);
        assert_eq!(reset.source_kind, "local_ranking");
        assert_eq!(reset.offset, Some(0));
        assert_eq!(reset.page, None);
    }
}
