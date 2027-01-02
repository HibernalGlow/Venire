//! Rolling 7-day search history & preset timeline bucketing (`NSH-49`).
//!
//! Mirrors `vendor/ptilo/flutter/lib/features/search/ptilo_search_grouping_widgets.dart`
//! (`ptiloGroupSearchItemsByTimeline`) in pure Rust so search history and preset
//! cards delegate sorting and bucketing to `venire_timeline_core` with exact key
//! parity (`today`, `yesterday`, `last_7_days`, `this_month`, `earlier`, `unknown`).

use std::collections::HashMap;

use serde::{Deserialize, Serialize};

use crate::calendar::{CivilDate, MS_PER_DAY};

const SEARCH_TIMELINE_BUCKET_META: [(&str, &str); 6] = [
    ("today", "今天"),
    ("yesterday", "昨天"),
    ("last_7_days", "近 7 天"),
    ("this_month", "本月"),
    ("earlier", "更早"),
    ("unknown", "未记录时间"),
];

/// Lightweight input record for rolling 7-day search timeline bucketing.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SearchTimelineEntryInput {
    pub id: String,
    #[serde(default)]
    pub timestamp_ms: i64,
}

/// Output bucket matching `PtiloSearchTimelineBucket` in Dart/TSX.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SearchTimelineBucket {
    pub key: String,
    pub label: String,
    pub item_ids: Vec<String>,
}

/// Groups search history / preset items into rolling 7-day timeline buckets.
///
/// Sorting rules:
/// - Items with `timestamp_ms > 0` are ordered descending by timestamp,
///   breaking ties by original input index ascending.
/// - Items with `timestamp_ms <= 0` are placed last in original input order
///   under the `"unknown"` (`"未记录时间"`) bucket.
pub fn group_search_timeline(
    items: &[SearchTimelineEntryInput],
    now_ms: i64,
    tz_offset_seconds: i32,
) -> Vec<SearchTimelineBucket> {
    if items.is_empty() {
        return Vec::new();
    }

    let today = CivilDate::from_epoch_ms(now_ms, tz_offset_seconds);
    let today_start_ms = today.local_midnight_epoch_ms(tz_offset_seconds);
    let yesterday_start_ms = today_start_ms.saturating_sub(MS_PER_DAY);
    let last_7_days_start_ms = today_start_ms.saturating_sub(6 * MS_PER_DAY);
    let month_start = CivilDate {
        year: today.year,
        month: today.month,
        day: 1,
    };
    let month_start_ms = month_start.local_midnight_epoch_ms(tz_offset_seconds);

    let mut indexed: Vec<(usize, &SearchTimelineEntryInput)> =
        items.iter().enumerate().collect();
    indexed.sort_by(|(idx_a, a), (idx_b, b)| {
        let und_a = a.timestamp_ms <= 0;
        let und_b = b.timestamp_ms <= 0;
        match (und_a, und_b) {
            (true, true) => idx_a.cmp(idx_b),
            (true, false) => std::cmp::Ordering::Greater,
            (false, true) => std::cmp::Ordering::Less,
            (false, false) => b
                .timestamp_ms
                .cmp(&a.timestamp_ms)
                .then_with(|| idx_a.cmp(idx_b)),
        }
    });

    let mut buckets: HashMap<&'static str, Vec<String>> = HashMap::new();
    for (_, entry) in indexed {
        let key: &'static str = if entry.timestamp_ms <= 0 {
            "unknown"
        } else if entry.timestamp_ms >= today_start_ms {
            "today"
        } else if entry.timestamp_ms >= yesterday_start_ms {
            "yesterday"
        } else if entry.timestamp_ms >= last_7_days_start_ms {
            "last_7_days"
        } else if entry.timestamp_ms >= month_start_ms {
            "this_month"
        } else {
            "earlier"
        };
        buckets
            .entry(key)
            .or_default()
            .push(entry.id.clone());
    }

    SEARCH_TIMELINE_BUCKET_META
        .iter()
        .filter_map(|(key, label)| {
            buckets.remove(key).map(|item_ids| SearchTimelineBucket {
                key: (*key).to_string(),
                label: (*label).to_string(),
                item_ids,
            })
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::calendar::parse_iso8601_to_epoch_ms;

    fn entry(id: &str, iso: Option<&str>) -> SearchTimelineEntryInput {
        SearchTimelineEntryInput {
            id: id.to_string(),
            timestamp_ms: iso.and_then(parse_iso8601_to_epoch_ms).unwrap_or(0),
        }
    }

    #[test]
    fn groups_all_six_rolling_buckets_and_preserves_order() {
        let now_ms = parse_iso8601_to_epoch_ms("2026-12-20T15:00:00Z").unwrap();
        let items = vec![
            entry("undated_1", None),
            entry("earlier", Some("2026-11-30T23:59:59Z")),
            entry("this_month", Some("2026-12-05T10:00:00Z")),
            entry("last_7_days", Some("2026-12-14T00:00:00Z")),
            entry("yesterday", Some("2026-12-19T23:59:59Z")),
            entry("today_early", Some("2026-12-20T01:00:00Z")),
            entry("today_late", Some("2026-12-20T12:00:00Z")),
            entry("undated_2", None),
        ];

        let result = group_search_timeline(&items, now_ms, 0);
        let keys: Vec<&str> = result.iter().map(|b| b.key.as_str()).collect();
        assert_eq!(
            keys,
            vec![
                "today",
                "yesterday",
                "last_7_days",
                "this_month",
                "earlier",
                "unknown"
            ]
        );
        assert_eq!(result[0].item_ids, vec!["today_late", "today_early"]);
        assert_eq!(result[1].item_ids, vec!["yesterday"]);
        assert_eq!(result[2].item_ids, vec!["last_7_days"]);
        assert_eq!(result[3].item_ids, vec!["this_month"]);
        assert_eq!(result[4].item_ids, vec!["earlier"]);
        assert_eq!(result[5].item_ids, vec!["undated_1", "undated_2"]);
    }

    #[test]
    fn handles_empty_input_and_timezone_day_boundary() {
        assert!(group_search_timeline(&[], 1_798_635_600_000, 0).is_empty());

        // 2026-12-19T16:30:00Z is 2026-12-20T00:30:00+08:00 (today in CST, yesterday in UTC).
        let now_ms = parse_iso8601_to_epoch_ms("2026-12-20T02:00:00Z").unwrap();
        let items = vec![entry("edge", Some("2026-12-19T16:30:00Z"))];
        let utc = group_search_timeline(&items, now_ms, 0);
        let cst = group_search_timeline(&items, now_ms, 8 * 3600);
        assert_eq!(utc[0].key, "yesterday");
        assert_eq!(cst[0].key, "today");
    }
}
