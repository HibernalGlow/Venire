//! Framework-agnostic Rust timeline bucketing, streaming pagination, and
//! per-scope configuration engine for Venire (reusable across Flutter,
//! Compose Multiplatform, CLI, and Rust services).

pub mod bucketer;
pub mod calendar;
pub mod config;
pub mod query;
pub mod search_parser;
pub mod search_timeline;

pub use bucketer::{
    TimelineBucketKind, TimelineBucketer, TimelineItemInput, TimelineSection,
    TimelineSubGroupBucket, UNDATED_BUCKET_KEY,
};
pub use calendar::{CivilDate, parse_iso8601_to_epoch_ms};
pub use config::{
    TimelineAxis, TimelineConfig, TimelineGranularity, TimelineIntraSort, TimelineOrder,
    TimelinePreset, TimelineScopeCapabilities, TimelineScopeConfigs, TimelineSubGroup,
    TimelineSubGroupLayout,
};
pub use query::{
    TimelineArtistSummary, TimelineCursorAdvanceInput, TimelinePageMergeResult,
    TimelinePaginationCursor, TimelineQueryEngine, TimelineQueryFilter, TimelineQueryItem,
    TimelineQueryResult, TimelineQuerySort,
};
pub use search_parser::{ParsedSearchQuery, matches_parsed_query, parse_search_query};
pub use search_timeline::{
    SearchTimelineBucket, SearchTimelineEntryInput, group_search_timeline,
};

#[cfg(test)]
mod tests {
    use super::*;

    fn item(id: &str, iso: Option<&str>, artist: &str, pop: i64) -> TimelineItemInput {
        TimelineItemInput {
            id: id.to_string(),
            published_at_ms: iso.and_then(parse_iso8601_to_epoch_ms),
            bookmarked_at_ms: None,
            ingested_at_ms: None,
            artist_key: Some(format!("artist:{artist}")),
            artist_label: Some(artist.to_string()),
            artist_avatar_url: None,
            source_key: Some("pixiv".to_string()),
            source_label: Some("Pixiv".to_string()),
            media_kind_key: Some("illust".to_string()),
            media_kind_label: Some("Illust".to_string()),
            series_key: None,
            series_label: None,
            popularity: pop,
        }
    }

    #[test]
    fn presets_round_trip_and_scope_normalization() {
        for preset in [
            TimelinePreset::Off,
            TimelinePreset::DailyFollow,
            TimelinePreset::ArtistChronicle,
            TimelinePreset::MonthlyHighlights,
        ] {
            let cfg = TimelineConfig::from_preset(preset);
            assert_eq!(cfg.matched_preset(), Some(preset));
            let decoded = TimelineConfig::decode_json_or_default(&cfg.encode_json());
            assert_eq!(decoded, cfg);
        }

        let mut follow = TimelineConfig::from_preset(TimelinePreset::DailyFollow);
        follow.sub_group_layout = TimelineSubGroupLayout::HorizontalSwimlane;
        let clamped = follow.normalize_for(&TimelineScopeCapabilities::artist_profile());
        assert_eq!(clamped.sub_group, TimelineSubGroup::None);
        assert_eq!(
            clamped.sub_group_layout,
            TimelineSubGroupLayout::InheritFeed
        );
        assert_eq!(clamped.collapse_after, None);
    }

    #[test]
    fn iso8601_and_timezone_day_boundary() {
        // 2026-12-12T00:30:00+09:00 is 2026-12-11T15:30:00Z.
        let ts = parse_iso8601_to_epoch_ms("2026-12-12T00:30:00+09:00").unwrap();
        let utc_date = CivilDate::from_epoch_ms(ts, 0);
        let jst_date = CivilDate::from_epoch_ms(ts, 9 * 3600);
        assert_eq!(
            utc_date,
            CivilDate {
                year: 2026,
                month: 12,
                day: 11
            }
        );
        assert_eq!(
            jst_date,
            CivilDate {
                year: 2026,
                month: 12,
                day: 12
            }
        );
    }

    #[test]
    fn smart_relative_and_undated_buckets() {
        let now_ms = parse_iso8601_to_epoch_ms("2026-12-12T18:00:00Z").unwrap();
        let items = vec![
            item("today", Some("2026-12-12T10:00:00Z"), "a1", 10),
            item("yesterday", Some("2026-12-11T20:00:00Z"), "a1", 20),
            item("this_week", Some("2026-12-08T09:00:00Z"), "a2", 30),
            item("last_week", Some("2026-12-02T09:00:00Z"), "a2", 40),
            item("older_month", Some("2026-09-15T12:00:00Z"), "a3", 50),
            item("older_year", Some("2024-05-01T12:00:00Z"), "a3", 60),
            item("undated", None, "a4", 0),
        ];

        let cfg = TimelineConfig {
            enabled: true,
            granularity: TimelineGranularity::SmartRelative,
            ..TimelineConfig::disabled()
        };
        let sections = TimelineBucketer::build(&items, &cfg, now_ms, 0);
        let keys: Vec<&str> = sections.iter().map(|s| s.bucket_key.as_str()).collect();
        assert_eq!(
            keys,
            vec![
                "rel:today",
                "rel:yesterday",
                "rel:this_week",
                "rel:last_week",
                "month:2026-09",
                "year:2024",
                UNDATED_BUCKET_KEY,
            ]
        );
    }

    #[test]
    fn burst_clustering_and_popularity_sort() {
        let now_ms = parse_iso8601_to_epoch_ms("2026-12-12T18:00:00Z").unwrap();
        let items = vec![
            item("b1", Some("2026-12-12T15:00:00Z"), "a1", 100),
            item("b2", Some("2026-12-12T11:00:00Z"), "a1", 5000),
            item("b3", Some("2026-12-10T10:00:00Z"), "a1", 300),
        ];
        let cfg = TimelineConfig {
            enabled: true,
            granularity: TimelineGranularity::Burst,
            intra_sort: TimelineIntraSort::PopularityDesc,
            burst_gap_hours: 6,
            ..TimelineConfig::disabled()
        };
        let sections = TimelineBucketer::build(&items, &cfg, now_ms, 0);
        assert_eq!(sections.len(), 2);
        assert_eq!(sections[0].item_ids, vec!["b2", "b1"]);
        assert_eq!(sections[1].item_ids, vec!["b3"]);
    }

    #[test]
    fn incremental_append_page_merges_tail_artist_subgroup_and_handles_out_of_order() {
        let now_ms = parse_iso8601_to_epoch_ms("2026-12-12T18:00:00Z").unwrap();
        let cfg = TimelineConfig {
            enabled: true,
            granularity: TimelineGranularity::Day,
            sub_group: TimelineSubGroup::Artist,
            intra_sort: TimelineIntraSort::PreserveOrder,
            ..TimelineConfig::disabled()
        };

        let page1 = vec![
            item("p1_1", Some("2026-12-12T14:00:00Z"), "alice", 10),
            item("p1_2", Some("2026-12-11T22:00:00Z"), "bob", 20),
        ];
        let initial = TimelineBucketer::build(&page1, &cfg, now_ms, 0);

        let page2 = vec![
            item("p2_1", Some("2026-12-11T18:00:00Z"), "bob", 30),
            item("p2_2", Some("2026-12-10T09:00:00Z"), "carol", 40),
        ];
        let merged = TimelineBucketer::append_page(&initial, &page1, &page2, &cfg, now_ms, 0);
        assert_eq!(merged.len(), 3);
        assert_eq!(merged[0].bucket_key, "day:2026-12-12");
        assert_eq!(merged[1].bucket_key, "day:2026-12-11");
        assert_eq!(merged[1].sub_groups.len(), 1);
        assert_eq!(merged[1].sub_groups[0].item_ids, vec!["p1_2", "p2_1"]);
        assert_eq!(merged[2].bucket_key, "day:2026-12-10");

        // Out-of-order page falls back cleanly to full rebuild.
        let mut all_so_far = page1;
        all_so_far.extend(page2);
        let out_of_order = vec![item("late_new", Some("2026-12-12T16:00:00Z"), "alice", 50)];
        let rebuilt =
            TimelineBucketer::append_page(&merged, &all_so_far, &out_of_order, &cfg, now_ms, 0);
        assert_eq!(rebuilt[0].bucket_key, "day:2026-12-12");
        assert_eq!(rebuilt[0].sub_groups[0].item_ids, vec!["p1_1", "late_new"]);
    }

    #[test]
    fn scope_configs_persist_and_clamp_per_destination() {
        let mut store = TimelineScopeConfigs::default();
        store.set_for(
            "following",
            TimelineConfig::from_preset(TimelinePreset::DailyFollow),
        );
        store.set_for(
            "artist",
            TimelineConfig::from_preset(TimelinePreset::DailyFollow),
        );

        let round_trip = TimelineScopeConfigs::decode_json_or_default(&store.encode_json());
        assert_eq!(
            round_trip.get_for("following").sub_group,
            TimelineSubGroup::Artist
        );
        assert_eq!(
            round_trip.get_for("artist").sub_group,
            TimelineSubGroup::None
        );
    }
}
