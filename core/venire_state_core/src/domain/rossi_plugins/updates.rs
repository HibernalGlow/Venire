//! Pure domain logic for Rossi Updates (追更列表) and Plugin Store filtering (`NSH-95`).
//!
//! 1:1 port of:
//! - `vendor/rossi/lib/page/comic_follow/view/comic_follow_page.dart`
//! - `vendor/rossi/lib/page/comic_follow/view/follow_display.dart`
//! - `vendor/rossi/lib/page/plugin_store/view/plugin_store_page.dart`
//!
//! Framework-agnostic Rust Core: zero UI or runtime dependencies.

use serde::{Deserialize, Serialize};

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum FollowFilter {
    #[default]
    All,
    Unread,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum FollowSort {
    #[default]
    LastRead,
    LastUpdate,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct FollowItemInput {
    pub unique_key: String,
    pub source: String,
    pub comic_id: String,
    pub title: String,
    #[serde(default)]
    pub creator_name: String,
    #[serde(default)]
    pub detected_chapter_count: i32,
    #[serde(default)]
    pub detected_chapter_title: String,
    #[serde(default)]
    pub read_chapter_order: i32,
    #[serde(default)]
    pub read_chapter_title: String,
    #[serde(default)]
    pub has_update: bool,
    #[serde(default)]
    pub last_check_failed: bool,
    #[serde(default)]
    pub update_time_ms: i64,
    #[serde(default)]
    pub last_read_at_ms: i64,
    #[serde(default)]
    pub deleted: bool,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct FollowItemProjection {
    pub unique_key: String,
    pub unread_chapter_diff: i32,
    pub progress_ratio: f64,
    pub has_unread_update: bool,
    pub creator_label: Option<String>,
    pub update_time_ms: i64,
    pub last_read_at_ms: i64,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
pub struct FollowBoardSummary {
    pub total_count: usize,
    pub unread_count: usize,
    pub failed_count: usize,
    pub latest_check_ms: i64,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
pub struct FollowBoardProjection {
    pub summary: FollowBoardSummary,
    pub visible: Vec<FollowItemProjection>,
}

/// Port of `followReadProgress` in `follow_display.dart`:
/// returns `0.0..=1.0`, clamped when data is missing or out of bounds.
pub fn follow_read_progress(read_order: i32, detected_total: i32) -> f64 {
    if read_order <= 0 || detected_total <= 0 {
        return 0.0;
    }
    (read_order as f64 / detected_total as f64).clamp(0.0, 1.0)
}

/// Port of `parseFollowCreatorName` in `follow_display.dart`.
pub fn parse_follow_creator_name(raw: &str) -> Option<String> {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        None
    } else {
        Some(trimmed.to_string())
    }
}

/// Computes summary metrics, search/unread filtering, and sort order
/// for Rossi's `ComicFollowPage` (`NSH-95`).
pub fn project_follow_board(
    items: &[FollowItemInput],
    filter: FollowFilter,
    sort: FollowSort,
    query: &str,
) -> FollowBoardProjection {
    let needle = query.trim().to_lowercase();
    let mut summary = FollowBoardSummary::default();
    let mut visible: Vec<(FollowItemProjection, &FollowItemInput)> = Vec::new();

    for item in items {
        if item.deleted {
            continue;
        }
        summary.total_count += 1;
        if item.has_update {
            summary.unread_count += 1;
        }
        if item.last_check_failed {
            summary.failed_count += 1;
        }
        if item.update_time_ms > summary.latest_check_ms {
            summary.latest_check_ms = item.update_time_ms;
        }

        if filter == FollowFilter::Unread && !item.has_update {
            continue;
        }

        if !needle.is_empty() {
            let hit = item.title.to_lowercase().contains(&needle)
                || item.source.to_lowercase().contains(&needle)
                || item.creator_name.to_lowercase().contains(&needle)
                || item.detected_chapter_title.to_lowercase().contains(&needle);
            if !hit {
                continue;
            }
        }

        let unread_chapter_diff = if item.has_update {
            (item.detected_chapter_count - item.read_chapter_order).max(1)
        } else {
            0
        };

        visible.push((
            FollowItemProjection {
                unique_key: item.unique_key.clone(),
                unread_chapter_diff,
                progress_ratio: follow_read_progress(
                    item.read_chapter_order,
                    item.detected_chapter_count,
                ),
                has_unread_update: item.has_update,
                creator_label: parse_follow_creator_name(&item.creator_name),
                update_time_ms: item.update_time_ms,
                last_read_at_ms: item.last_read_at_ms,
            },
            item,
        ));
    }

    visible.sort_by(|(a, ai), (b, bi)| match sort {
        FollowSort::LastRead => b
            .last_read_at_ms
            .cmp(&a.last_read_at_ms)
            .then_with(|| b.update_time_ms.cmp(&a.update_time_ms))
            .then_with(|| ai.title.cmp(&bi.title)),
        FollowSort::LastUpdate => b
            .has_unread_update
            .cmp(&a.has_unread_update)
            .then_with(|| b.update_time_ms.cmp(&a.update_time_ms))
            .then_with(|| ai.title.cmp(&bi.title)),
    });

    FollowBoardProjection {
        summary,
        visible: visible.into_iter().map(|(p, _)| p).collect(),
    }
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct PluginStoreEntryInput {
    pub uuid: String,
    pub name: String,
    pub repo: String,
    pub version: String,
    #[serde(default)]
    pub restricted: bool,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
pub struct PluginStoreFilterResult {
    pub visible_uuids: Vec<String>,
    pub hidden_restricted_count: usize,
}

/// Filters Rossi plugin store catalog by search query and `show_restricted`.
pub fn filter_plugin_store_items(
    items: &[PluginStoreEntryInput],
    query: &str,
    show_restricted: bool,
) -> PluginStoreFilterResult {
    let needle = query.trim().to_lowercase();
    let mut visible_uuids = Vec::new();
    let mut hidden_restricted_count = 0;

    for item in items {
        if item.restricted && !show_restricted {
            hidden_restricted_count += 1;
            continue;
        }
        if !needle.is_empty() {
            let hit = item.name.to_lowercase().contains(&needle)
                || item.repo.to_lowercase().contains(&needle)
                || item.uuid.to_lowercase().contains(&needle);
            if !hit {
                continue;
            }
        }
        visible_uuids.push(item.uuid.clone());
    }

    PluginStoreFilterResult {
        visible_uuids,
        hidden_restricted_count,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sample_follow(
        key: &str,
        title: &str,
        has_update: bool,
        failed: bool,
        read_order: i32,
        total: i32,
        update_ms: i64,
        read_ms: i64,
    ) -> FollowItemInput {
        FollowItemInput {
            unique_key: key.into(),
            source: "wnacg".into(),
            comic_id: key.into(),
            title: title.into(),
            creator_name: "Author A".into(),
            detected_chapter_count: total,
            detected_chapter_title: format!("Ch {total}"),
            read_chapter_order: read_order,
            read_chapter_title: format!("Ch {read_order}"),
            has_update,
            last_check_failed: failed,
            update_time_ms: update_ms,
            last_read_at_ms: read_ms,
            deleted: false,
        }
    }

    #[test]
    fn follow_progress_clamps_missing_and_overflow() {
        assert_eq!(follow_read_progress(0, 10), 0.0);
        assert_eq!(follow_read_progress(5, 0), 0.0);
        assert_eq!(follow_read_progress(5, 10), 0.5);
        assert_eq!(follow_read_progress(15, 10), 1.0);
    }

    #[test]
    fn follow_board_filters_sorts_and_summarizes() {
        let mut deleted = sample_follow("d", "Deleted", true, false, 1, 5, 999, 999);
        deleted.deleted = true;
        let items = vec![
            sample_follow("a", "Alpha", false, false, 5, 5, 100, 500),
            sample_follow("b", "Beta", true, false, 3, 7, 300, 200),
            sample_follow("c", "Gamma", true, true, 10, 10, 200, 400),
            deleted,
        ];

        // Summary excludes deleted items
        let all_read = project_follow_board(&items, FollowFilter::All, FollowSort::LastRead, "");
        assert_eq!(all_read.summary.total_count, 3);
        assert_eq!(all_read.summary.unread_count, 2);
        assert_eq!(all_read.summary.failed_count, 1);
        assert_eq!(all_read.summary.latest_check_ms, 300);
        assert_eq!(
            all_read
                .visible
                .iter()
                .map(|x| x.unique_key.as_str())
                .collect::<Vec<_>>(),
            vec!["a", "c", "b"]
        );

        // Unread filter + LastUpdate sort prioritizes unread & newest
        let unread_upd =
            project_follow_board(&items, FollowFilter::Unread, FollowSort::LastUpdate, "");
        assert_eq!(
            unread_upd
                .visible
                .iter()
                .map(|x| x.unique_key.as_str())
                .collect::<Vec<_>>(),
            vec!["b", "c"]
        );
        assert_eq!(unread_upd.visible[0].unread_chapter_diff, 4);
        assert_eq!(unread_upd.visible[1].unread_chapter_diff, 1);

        // Query search matches title case-insensitively
        let searched =
            project_follow_board(&items, FollowFilter::All, FollowSort::LastRead, "bet");
        assert_eq!(searched.visible.len(), 1);
        assert_eq!(searched.visible[0].unique_key, "b");
    }

    #[test]
    fn plugin_store_filter_hides_restricted_and_matches_query() {
        let items = vec![
            PluginStoreEntryInput {
                uuid: "wnacg".into(),
                name: "WNACG".into(),
                repo: "owner/wnacg".into(),
                version: "1.0.0".into(),
                restricted: false,
            },
            PluginStoreEntryInput {
                uuid: "r18".into(),
                name: "Restricted Source".into(),
                repo: "owner/r18".into(),
                version: "0.2.0".into(),
                restricted: true,
            },
        ];

        let hidden = filter_plugin_store_items(&items, "", false);
        assert_eq!(hidden.visible_uuids, vec!["wnacg"]);
        assert_eq!(hidden.hidden_restricted_count, 1);

        let shown = filter_plugin_store_items(&items, "r18", true);
        assert_eq!(shown.visible_uuids, vec!["r18"]);
        assert_eq!(shown.hidden_restricted_count, 0);
    }
}
