use std::collections::{HashMap, HashSet};

use serde::{Deserialize, Serialize};

use crate::calendar::{CivilDate, MS_PER_SECOND};
use crate::config::{
    TimelineAxis, TimelineConfig, TimelineGranularity, TimelineIntraSort, TimelineOrder,
    TimelineSubGroup,
};

pub const UNDATED_BUCKET_KEY: &str = "undated";

/// Framework-agnostic feed item metadata supplied to [TimelineBucketer].
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TimelineItemInput {
    pub id: String,
    #[serde(default)]
    pub published_at_ms: Option<i64>,
    #[serde(default)]
    pub bookmarked_at_ms: Option<i64>,
    #[serde(default)]
    pub ingested_at_ms: Option<i64>,
    #[serde(default)]
    pub artist_key: Option<String>,
    #[serde(default)]
    pub artist_label: Option<String>,
    #[serde(default)]
    pub artist_avatar_url: Option<String>,
    #[serde(default)]
    pub source_key: Option<String>,
    #[serde(default)]
    pub source_label: Option<String>,
    #[serde(default)]
    pub media_kind_key: Option<String>,
    #[serde(default)]
    pub media_kind_label: Option<String>,
    #[serde(default)]
    pub series_key: Option<String>,
    #[serde(default)]
    pub series_label: Option<String>,
    #[serde(default)]
    pub popularity: i64,
}

impl TimelineItemInput {
    pub fn timestamp_for(&self, axis: TimelineAxis) -> Option<i64> {
        match axis {
            TimelineAxis::PublishedAt => self.published_at_ms,
            TimelineAxis::BookmarkedAt => self.bookmarked_at_ms,
            TimelineAxis::IngestedAt => self.ingested_at_ms,
        }
    }
}

/// Structured bucket descriptor so any UI frontend (Flutter, CMP, CLI, Web)
/// can render localized headers without coupling Rust to UI strings.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "camelCase")]
pub enum TimelineBucketKind {
    Today,
    Yesterday,
    ThisWeek,
    LastWeek,
    ThisMonth,
    Day { year: i32, month: u8, day: u8 },
    Week { iso_year: i32, iso_week: u8 },
    Month { year: i32, month: u8 },
    Quarter { year: i32, quarter: u8 },
    Year { year: i32 },
    Burst { start_ms: i64, end_ms: i64 },
    Undated,
}

/// Secondary bucket (artist / source / mediaKind / series) inside a section.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TimelineSubGroupBucket {
    pub group_key: String,
    pub sub_key: String,
    pub label: String,
    #[serde(default)]
    pub avatar_url: Option<String>,
    pub item_ids: Vec<String>,
}

/// A single time-sliced section produced by [TimelineBucketer].
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TimelineSection {
    pub bucket_key: String,
    pub bucket_kind: TimelineBucketKind,
    #[serde(default)]
    pub anchor_ms: Option<i64>,
    pub is_undated: bool,
    pub item_ids: Vec<String>,
    #[serde(default)]
    pub sub_groups: Vec<TimelineSubGroupBucket>,
}

/// Stateless + incremental streaming timeline bucketer.
pub struct TimelineBucketer;

impl TimelineBucketer {
    /// Builds complete timeline sections from [items].
    pub fn build(
        items: &[TimelineItemInput],
        config: &TimelineConfig,
        now_ms: i64,
        tz_offset_seconds: i32,
    ) -> Vec<TimelineSection> {
        if items.is_empty() {
            return Vec::new();
        }

        let entries: Vec<TimedEntry<'_>> = items
            .iter()
            .enumerate()
            .map(|(idx, item)| TimedEntry {
                item,
                original_index: idx,
                timestamp_ms: item.timestamp_for(config.axis),
            })
            .collect();

        if config.granularity == TimelineGranularity::Burst {
            return build_burst_sections(&entries, config);
        }

        let today = CivilDate::from_epoch_ms(now_ms, tz_offset_seconds);
        let mut bucket_order: Vec<String> = Vec::new();
        let mut bucket_meta: HashMap<String, BucketDescriptor> = HashMap::new();
        let mut bucket_entries: HashMap<String, Vec<TimedEntry<'_>>> = HashMap::new();

        for entry in entries {
            let desc = describe_bucket(
                entry.timestamp_ms,
                today,
                tz_offset_seconds,
                config.granularity,
            );
            if !bucket_entries.contains_key(&desc.key) {
                bucket_order.push(desc.key.clone());
                bucket_meta.insert(desc.key.clone(), desc.clone());
                bucket_entries.insert(desc.key.clone(), Vec::new());
            }
            bucket_entries.get_mut(&desc.key).unwrap().push(entry);
        }

        bucket_order.sort_by(|a, b| {
            let undated_a = a == UNDATED_BUCKET_KEY;
            let undated_b = b == UNDATED_BUCKET_KEY;
            if undated_a != undated_b {
                return if undated_a {
                    std::cmp::Ordering::Greater
                } else {
                    std::cmp::Ordering::Less
                };
            }
            let anchor_a = bucket_meta[a].anchor_ms;
            let anchor_b = bucket_meta[b].anchor_ms;
            match (anchor_a, anchor_b) {
                (None, None) => std::cmp::Ordering::Equal,
                (None, Some(_)) => std::cmp::Ordering::Greater,
                (Some(_), None) => std::cmp::Ordering::Less,
                (Some(ta), Some(tb)) => {
                    let cmp = ta.cmp(&tb);
                    if config.order == TimelineOrder::Descending {
                        cmp.reverse()
                    } else {
                        cmp
                    }
                }
            }
        });

        bucket_order
            .into_iter()
            .map(|key| {
                let meta = bucket_meta.remove(&key).unwrap();
                let entries = bucket_entries.remove(&key).unwrap();
                finalize_section(meta, entries, config)
            })
            .collect()
    }

    /// Incrementally appends [new_items] onto [existing_sections].
    ///
    /// Deduplicates incoming items whose `id` already exists in
    /// [existing_items] or [existing_sections] so overlapping pagination
    /// cursors never produce duplicate cards. When `intra_sort == PreserveOrder`
    /// and the incoming page continues monotonically from the tail section,
    /// merges into the tail section (and its sub-groups) without rebuilding
    /// earlier sections. Otherwise falls back to a full rebuild over
    /// deduplicated `existing_items + new_items`.
    pub fn append_page(
        existing_sections: &[TimelineSection],
        existing_items: &[TimelineItemInput],
        new_items: &[TimelineItemInput],
        config: &TimelineConfig,
        now_ms: i64,
        tz_offset_seconds: i32,
    ) -> Vec<TimelineSection> {
        if new_items.is_empty() {
            return existing_sections.to_vec();
        }
        if existing_sections.is_empty() {
            let mut seen: HashSet<&str> = HashSet::with_capacity(new_items.len());
            let unique: Vec<TimelineItemInput> = new_items
                .iter()
                .filter(|item| seen.insert(item.id.as_str()))
                .cloned()
                .collect();
            return Self::build(&unique, config, now_ms, tz_offset_seconds);
        }

        let mut seen_ids: HashSet<&str> =
            HashSet::with_capacity(existing_items.len() + new_items.len());
        for item in existing_items {
            seen_ids.insert(item.id.as_str());
        }
        for section in existing_sections {
            for id in &section.item_ids {
                seen_ids.insert(id.as_str());
            }
        }
        let deduped_new: Vec<TimelineItemInput> = new_items
            .iter()
            .filter(|item| seen_ids.insert(item.id.as_str()))
            .cloned()
            .collect();
        if deduped_new.is_empty() {
            return existing_sections.to_vec();
        }

        let today = CivilDate::from_epoch_ms(now_ms, tz_offset_seconds);
        let can_fast_append = config.intra_sort == TimelineIntraSort::PreserveOrder
            && config.granularity != TimelineGranularity::Burst
            && is_monotonic_continuation(
                existing_sections,
                &deduped_new,
                config,
                today,
                tz_offset_seconds,
            );

        if !can_fast_append {
            let mut combined = Vec::with_capacity(existing_items.len() + deduped_new.len());
            combined.extend_from_slice(existing_items);
            combined.extend(deduped_new);
            return Self::build(&combined, config, now_ms, tz_offset_seconds);
        }

        let mut result = existing_sections.to_vec();
        let tail_key = result.last().unwrap().bucket_key.clone();
        let mut tail_extensions: Vec<&TimelineItemInput> = Vec::new();
        let mut trailing_items: Vec<TimelineItemInput> = Vec::new();
        let mut still_in_tail = true;

        for item in &deduped_new {
            let desc = describe_bucket(
                item.timestamp_for(config.axis),
                today,
                tz_offset_seconds,
                config.granularity,
            );
            if still_in_tail && desc.key == tail_key {
                tail_extensions.push(item);
            } else {
                still_in_tail = false;
                trailing_items.push(item.clone());
            }
        }

        if !tail_extensions.is_empty() {
            let tail = result.last_mut().unwrap();
            tail.item_ids
                .extend(tail_extensions.iter().map(|i| i.id.clone()));
            if config.sub_group != TimelineSubGroup::None {
                merge_sub_groups(
                    &tail.bucket_key,
                    &mut tail.sub_groups,
                    &tail_extensions,
                    config.sub_group,
                );
            }
        }

        if !trailing_items.is_empty() {
            let trailing_sections = Self::build(&trailing_items, config, now_ms, tz_offset_seconds);
            result.extend(trailing_sections);
        }

        result
    }
}

#[derive(Clone, Copy)]
struct TimedEntry<'a> {
    item: &'a TimelineItemInput,
    original_index: usize,
    timestamp_ms: Option<i64>,
}

#[derive(Clone)]
struct BucketDescriptor {
    key: String,
    kind: TimelineBucketKind,
    anchor_ms: Option<i64>,
    is_undated: bool,
}

fn is_monotonic_continuation(
    existing: &[TimelineSection],
    new_items: &[TimelineItemInput],
    config: &TimelineConfig,
    today: CivilDate,
    tz_offset_seconds: i32,
) -> bool {
    let earlier_keys: HashSet<&str> = existing
        .iter()
        .take(existing.len().saturating_sub(1))
        .map(|s| s.bucket_key.as_str())
        .collect();
    let tail = existing.last().unwrap();
    let mut prev_anchor = tail.anchor_ms;
    let mut prev_undated = tail.is_undated;

    for item in new_items {
        let desc = describe_bucket(
            item.timestamp_for(config.axis),
            today,
            tz_offset_seconds,
            config.granularity,
        );
        if earlier_keys.contains(desc.key.as_str()) {
            return false;
        }
        if prev_undated && !desc.is_undated {
            return false;
        }
        if !desc.is_undated
            && let (Some(prev), Some(curr)) = (prev_anchor, desc.anchor_ms)
        {
            match config.order {
                TimelineOrder::Descending if curr > prev => return false,
                TimelineOrder::Ascending if curr < prev => return false,
                _ => {}
            }
        }
        prev_undated = desc.is_undated;
        if desc.anchor_ms.is_some() {
            prev_anchor = desc.anchor_ms;
        }
    }
    true
}

fn build_burst_sections(
    entries: &[TimedEntry<'_>],
    config: &TimelineConfig,
) -> Vec<TimelineSection> {
    let mut dated: Vec<TimedEntry<'_>> = Vec::new();
    let mut undated: Vec<TimedEntry<'_>> = Vec::new();
    for &entry in entries {
        if entry.timestamp_ms.is_some() {
            dated.push(entry);
        } else {
            undated.push(entry);
        }
    }

    dated.sort_by(|a, b| {
        let cmp = a.timestamp_ms.unwrap().cmp(&b.timestamp_ms.unwrap());
        let ordered = if config.order == TimelineOrder::Descending {
            cmp.reverse()
        } else {
            cmp
        };
        ordered.then_with(|| a.original_index.cmp(&b.original_index))
    });

    let max_gap_ms = i64::from(config.burst_gap_hours.max(1)) * 3600 * MS_PER_SECOND;
    let mut clusters: Vec<Vec<TimedEntry<'_>>> = Vec::new();
    for entry in dated {
        if let Some(last_cluster) = clusters.last_mut() {
            let prev_ts = last_cluster.last().unwrap().timestamp_ms.unwrap();
            let curr_ts = entry.timestamp_ms.unwrap();
            if (prev_ts - curr_ts).abs() <= max_gap_ms {
                last_cluster.push(entry);
                continue;
            }
        }
        clusters.push(vec![entry]);
    }

    let mut sections = Vec::with_capacity(clusters.len() + usize::from(!undated.is_empty()));
    for (idx, cluster) in clusters.into_iter().enumerate() {
        let mut earliest = cluster[0].timestamp_ms.unwrap();
        let mut latest = earliest;
        for e in &cluster {
            let t = e.timestamp_ms.unwrap();
            if t < earliest {
                earliest = t;
            }
            if t > latest {
                latest = t;
            }
        }
        let anchor_ms = if config.order == TimelineOrder::Descending {
            latest
        } else {
            earliest
        };
        let meta = BucketDescriptor {
            key: format!("burst:{earliest}_{latest}_{idx}"),
            kind: TimelineBucketKind::Burst {
                start_ms: earliest,
                end_ms: latest,
            },
            anchor_ms: Some(anchor_ms),
            is_undated: false,
        };
        sections.push(finalize_section(meta, cluster, config));
    }

    if !undated.is_empty() {
        let meta = BucketDescriptor {
            key: UNDATED_BUCKET_KEY.to_string(),
            kind: TimelineBucketKind::Undated,
            anchor_ms: None,
            is_undated: true,
        };
        sections.push(finalize_section(meta, undated, config));
    }

    sections
}

fn finalize_section(
    meta: BucketDescriptor,
    mut entries: Vec<TimedEntry<'_>>,
    config: &TimelineConfig,
) -> TimelineSection {
    sort_entries(&mut entries, config.intra_sort);
    let item_ids: Vec<String> = entries.iter().map(|e| e.item.id.clone()).collect();

    let sub_groups = if config.sub_group == TimelineSubGroup::None {
        Vec::new()
    } else {
        let mut groups: Vec<TimelineSubGroupBucket> = Vec::new();
        let refs: Vec<&TimelineItemInput> = entries.iter().map(|e| e.item).collect();
        merge_sub_groups(&meta.key, &mut groups, &refs, config.sub_group);
        groups
    };

    TimelineSection {
        bucket_key: meta.key,
        bucket_kind: meta.kind,
        anchor_ms: meta.anchor_ms,
        is_undated: meta.is_undated,
        item_ids,
        sub_groups,
    }
}

fn merge_sub_groups(
    section_key: &str,
    existing: &mut Vec<TimelineSubGroupBucket>,
    appended: &[&TimelineItemInput],
    sub_group: TimelineSubGroup,
) {
    let mut index_by_sub_key: HashMap<String, usize> = existing
        .iter()
        .enumerate()
        .map(|(i, g)| (g.sub_key.clone(), i))
        .collect();

    for item in appended {
        let (sub_key, label, avatar_url) = describe_sub_group(item, sub_group);
        if let Some(&idx) = index_by_sub_key.get(&sub_key) {
            existing[idx].item_ids.push(item.id.clone());
        } else {
            let idx = existing.len();
            index_by_sub_key.insert(sub_key.clone(), idx);
            existing.push(TimelineSubGroupBucket {
                group_key: format!("{section_key}::{sub_key}"),
                sub_key,
                label,
                avatar_url,
                item_ids: vec![item.id.clone()],
            });
        }
    }
}

fn sort_entries(entries: &mut [TimedEntry<'_>], sort: TimelineIntraSort) {
    match sort {
        TimelineIntraSort::PreserveOrder => {}
        TimelineIntraSort::TimeDesc => {
            entries.sort_by(|a, b| {
                compare_opt_time(a.timestamp_ms, b.timestamp_ms, true)
                    .then_with(|| a.original_index.cmp(&b.original_index))
            });
        }
        TimelineIntraSort::TimeAsc => {
            entries.sort_by(|a, b| {
                compare_opt_time(a.timestamp_ms, b.timestamp_ms, false)
                    .then_with(|| a.original_index.cmp(&b.original_index))
            });
        }
        TimelineIntraSort::PopularityDesc => {
            entries.sort_by(|a, b| {
                b.item
                    .popularity
                    .cmp(&a.item.popularity)
                    .then_with(|| a.original_index.cmp(&b.original_index))
            });
        }
    }
}

fn compare_opt_time(a: Option<i64>, b: Option<i64>, descending: bool) -> std::cmp::Ordering {
    match (a, b) {
        (None, None) => std::cmp::Ordering::Equal,
        (None, Some(_)) => std::cmp::Ordering::Greater,
        (Some(_), None) => std::cmp::Ordering::Less,
        (Some(ta), Some(tb)) => {
            let cmp = ta.cmp(&tb);
            if descending { cmp.reverse() } else { cmp }
        }
    }
}

fn describe_bucket(
    timestamp_ms: Option<i64>,
    today: CivilDate,
    tz_offset_seconds: i32,
    granularity: TimelineGranularity,
) -> BucketDescriptor {
    let Some(ts) = timestamp_ms else {
        return BucketDescriptor {
            key: UNDATED_BUCKET_KEY.to_string(),
            kind: TimelineBucketKind::Undated,
            anchor_ms: None,
            is_undated: true,
        };
    };

    let date = CivilDate::from_epoch_ms(ts, tz_offset_seconds);
    match granularity {
        TimelineGranularity::Day | TimelineGranularity::Burst => BucketDescriptor {
            key: format!("day:{:04}-{:02}-{:02}", date.year, date.month, date.day),
            kind: TimelineBucketKind::Day {
                year: date.year,
                month: date.month,
                day: date.day,
            },
            anchor_ms: Some(date.local_midnight_epoch_ms(tz_offset_seconds)),
            is_undated: false,
        },
        TimelineGranularity::Week => {
            let (iso_year, iso_week, monday) = date.iso_week();
            BucketDescriptor {
                key: format!("week:{iso_year:04}-W{iso_week:02}"),
                kind: TimelineBucketKind::Week { iso_year, iso_week },
                anchor_ms: Some(monday.local_midnight_epoch_ms(tz_offset_seconds)),
                is_undated: false,
            }
        }
        TimelineGranularity::Month => {
            let month_start = CivilDate {
                year: date.year,
                month: date.month,
                day: 1,
            };
            BucketDescriptor {
                key: format!("month:{:04}-{:02}", date.year, date.month),
                kind: TimelineBucketKind::Month {
                    year: date.year,
                    month: date.month,
                },
                anchor_ms: Some(month_start.local_midnight_epoch_ms(tz_offset_seconds)),
                is_undated: false,
            }
        }
        TimelineGranularity::Quarter => {
            let quarter = date.quarter();
            let q_start = CivilDate {
                year: date.year,
                month: (quarter - 1) * 3 + 1,
                day: 1,
            };
            BucketDescriptor {
                key: format!("quarter:{:04}-Q{quarter}", date.year),
                kind: TimelineBucketKind::Quarter {
                    year: date.year,
                    quarter,
                },
                anchor_ms: Some(q_start.local_midnight_epoch_ms(tz_offset_seconds)),
                is_undated: false,
            }
        }
        TimelineGranularity::Year => {
            let year_start = CivilDate {
                year: date.year,
                month: 1,
                day: 1,
            };
            BucketDescriptor {
                key: format!("year:{:04}", date.year),
                kind: TimelineBucketKind::Year { year: date.year },
                anchor_ms: Some(year_start.local_midnight_epoch_ms(tz_offset_seconds)),
                is_undated: false,
            }
        }
        TimelineGranularity::SmartRelative => {
            describe_smart_relative(date, today, tz_offset_seconds)
        }
    }
}

fn describe_smart_relative(
    date: CivilDate,
    today: CivilDate,
    tz_offset_seconds: i32,
) -> BucketDescriptor {
    let diff_days = today.days_since_epoch() - date.days_since_epoch();
    if diff_days <= 0 {
        return BucketDescriptor {
            key: "rel:today".to_string(),
            kind: TimelineBucketKind::Today,
            anchor_ms: Some(today.local_midnight_epoch_ms(tz_offset_seconds)),
            is_undated: false,
        };
    }
    if diff_days == 1 {
        let yesterday = CivilDate::from_days_since_epoch(today.days_since_epoch() - 1);
        return BucketDescriptor {
            key: "rel:yesterday".to_string(),
            kind: TimelineBucketKind::Yesterday,
            anchor_ms: Some(yesterday.local_midnight_epoch_ms(tz_offset_seconds)),
            is_undated: false,
        };
    }

    let this_week_start_days = today.days_since_epoch() - i64::from(today.iso_weekday() - 1);
    if date.days_since_epoch() >= this_week_start_days {
        let start = CivilDate::from_days_since_epoch(this_week_start_days);
        return BucketDescriptor {
            key: "rel:this_week".to_string(),
            kind: TimelineBucketKind::ThisWeek,
            anchor_ms: Some(start.local_midnight_epoch_ms(tz_offset_seconds)),
            is_undated: false,
        };
    }

    let last_week_start_days = this_week_start_days - 7;
    if date.days_since_epoch() >= last_week_start_days {
        let start = CivilDate::from_days_since_epoch(last_week_start_days);
        return BucketDescriptor {
            key: "rel:last_week".to_string(),
            kind: TimelineBucketKind::LastWeek,
            anchor_ms: Some(start.local_midnight_epoch_ms(tz_offset_seconds)),
            is_undated: false,
        };
    }

    let this_month_start = CivilDate {
        year: today.year,
        month: today.month,
        day: 1,
    };
    if date.days_since_epoch() >= this_month_start.days_since_epoch() {
        return BucketDescriptor {
            key: "rel:this_month".to_string(),
            kind: TimelineBucketKind::ThisMonth,
            anchor_ms: Some(this_month_start.local_midnight_epoch_ms(tz_offset_seconds)),
            is_undated: false,
        };
    }

    if date.year == today.year || diff_days < 365 {
        let month_start = CivilDate {
            year: date.year,
            month: date.month,
            day: 1,
        };
        return BucketDescriptor {
            key: format!("month:{:04}-{:02}", date.year, date.month),
            kind: TimelineBucketKind::Month {
                year: date.year,
                month: date.month,
            },
            anchor_ms: Some(month_start.local_midnight_epoch_ms(tz_offset_seconds)),
            is_undated: false,
        };
    }

    let year_start = CivilDate {
        year: date.year,
        month: 1,
        day: 1,
    };
    BucketDescriptor {
        key: format!("year:{:04}", date.year),
        kind: TimelineBucketKind::Year { year: date.year },
        anchor_ms: Some(year_start.local_midnight_epoch_ms(tz_offset_seconds)),
        is_undated: false,
    }
}

fn describe_sub_group(
    item: &TimelineItemInput,
    sub_group: TimelineSubGroup,
) -> (String, String, Option<String>) {
    let (raw_key, raw_label, raw_avatar) = match sub_group {
        TimelineSubGroup::None => (None, None, None),
        TimelineSubGroup::Artist => (
            item.artist_key.as_deref(),
            item.artist_label.as_deref(),
            item.artist_avatar_url.as_deref(),
        ),
        TimelineSubGroup::Source => (
            item.source_key.as_deref(),
            item.source_label.as_deref(),
            None,
        ),
        TimelineSubGroup::MediaKind => (
            item.media_kind_key.as_deref(),
            item.media_kind_label.as_deref(),
            None,
        ),
        TimelineSubGroup::Series => (
            item.series_key.as_deref(),
            item.series_label.as_deref(),
            None,
        ),
    };

    let key = raw_key
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .unwrap_or("_unknown")
        .to_string();
    let label = raw_label
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(ToString::to_string)
        .unwrap_or_else(|| {
            if key == "_unknown" {
                String::new()
            } else {
                key.clone()
            }
        });
    let avatar = raw_avatar
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(ToString::to_string);

    (key, label, avatar)
}
