//! Read-only Rossi Crux projections exposed through `venire-state-nshm`
//! so NSH TSX stays a pure rendering shell without duplicating Dart rules
//! or bloating `VenireViewModel` with large lists.

use serde::Deserialize;
use serde_json::{Value, json};
use venire_state_core::domain::{
    rossi_download::{DownloadChapterRef, find_download_chapter},
    rossi_highlights::{Highlights, lookup_tag_translations},
    rossi_plugins::compare_version,
    rossi_policy::{
        ComicCardBadgePolicy, RossiCommentNode, filter_masked_comments, filter_search_history,
        is_restricted_source, match_chinese_translation, normalize_masked_keywords,
    },
    rossi_reader_session::{
        SuperResolutionConditionInput, evaluate_super_resolution_condition, resolve_quick_read,
    },
    rossi_shelf::{
        ContextMenuDefinition, ContextMenuScopeLayout, MAX_CONTEXT_MENU_STRIP_ITEMS,
        build_history_insights, export_portable_library, import_portable_library,
        resolve_context_menu, HistoryInsightEvent, PortableComicRecord,
    },
    rossi_sync_config::{PluginSyncItem, merge_plugin_sync_lists, merge_settings_lww},
    skwir_session::{SkwirPauseCacheInput, resolve_skwir_pause_cache_action},
};

#[derive(Deserialize)]
#[serde(tag = "op", rename_all = "snake_case")]
enum RossiQuery {
    ProjectCards {
        settings: Value,
        #[serde(default)]
        policy: ComicCardBadgePolicy,
        #[serde(default)]
        extra_translated_keywords: Vec<String>,
        items: Vec<Value>,
        #[serde(default = "default_true")]
        card_enabled: bool,
        #[serde(default)]
        selection_mode: bool,
    },
    FilterComments {
        comments: Vec<RossiCommentNode>,
        masked_keywords: Vec<String>,
    },
    FilterSearchHistory {
        history: Vec<String>,
        query: String,
    },
    IsRestrictedSource {
        uuid: String,
        #[serde(default)]
        name: String,
        #[serde(default)]
        describe: String,
        #[serde(default)]
        repo: String,
        #[serde(default)]
        declared_restricted: bool,
    },
    TranslateTag {
        tag: String,
    },
    ResolveContextMenu {
        definition: ContextMenuDefinition,
        layout: Option<ContextMenuScopeLayout>,
        max_strip_items: Option<usize>,
    },
    HistoryInsights {
        events: Vec<HistoryInsightEvent>,
        today_day_number: i64,
    },
    PortableExport {
        kind: String,
        records: Vec<PortableComicRecord>,
    },
    PortableImport {
        payload: Value,
    },
    CompareVersion {
        left: String,
        right: String,
    },
    EvalSrCondition {
        enabled: bool,
        input: SuperResolutionConditionInput,
    },
    ResolveQuickRead {
        last_read_chapter_id: Option<String>,
        last_read_page_index: u32,
        ordered_chapter_ids: Vec<String>,
        read_chapter_ids: Vec<String>,
        downloaded_chapter_ids: Vec<String>,
    },
    FindDownloadChapter {
        chapters: Vec<DownloadChapterRef>,
        target: String,
        #[serde(default)]
        fallback_to_first: bool,
    },
    MergeSettingsLww {
        local: serde_json::Map<String, Value>,
        local_ts: std::collections::BTreeMap<String, i64>,
        remote: serde_json::Map<String, Value>,
        remote_ts: std::collections::BTreeMap<String, i64>,
    },
    MergePluginSync {
        local: Vec<PluginSyncItem>,
        remote: Vec<PluginSyncItem>,
    },
    ResolveSkwirPauseCache {
        input: SkwirPauseCacheInput,
    },
}

fn default_true() -> bool {
    true
}

pub fn query(request_json: &str) -> Result<Value, String> {
    let req: RossiQuery = serde_json::from_str(request_json).map_err(|e| e.to_string())?;
    match req {
        RossiQuery::ProjectCards {
            settings,
            policy,
            extra_translated_keywords,
            items,
            card_enabled,
            selection_mode,
        } => {
            let hl = Highlights::new(&settings);
            let out: Vec<Value> = items
                .iter()
                .map(|item| {
                    let plugin_id = item["pluginId"].as_str().unwrap_or_default();
                    let comic_id = item["comicId"].as_str().unwrap_or_default();
                    let title = item["title"].as_str().unwrap_or_default();
                    let unread = item["unread"].as_bool().unwrap_or(false);
                    let tags: Vec<String> = item["tags"]
                        .as_array()
                        .into_iter()
                        .flatten()
                        .filter_map(Value::as_str)
                        .map(ToOwned::to_owned)
                        .collect();
                    let translation = if policy.show_translation_badge(card_enabled) {
                        match_chinese_translation(title, &tags, &extra_translated_keywords)
                    } else {
                        Default::default()
                    };
                    let highlights = hl.project(item);
                    json!({
                        "showDownload": policy.show_download_badge(plugin_id, comic_id, card_enabled, selection_mode),
                        "showRead": policy.show_read_button(plugin_id, comic_id, card_enabled, selection_mode),
                        "showUnread": policy.show_unread_indicator(unread, selection_mode),
                        "translation": translation,
                        "highlights": highlights,
                    })
                })
                .collect();
            Ok(Value::Array(out))
        }
        RossiQuery::FilterComments {
            comments,
            masked_keywords,
        } => {
            let kws = normalize_masked_keywords(&masked_keywords);
            serde_json::to_value(filter_masked_comments(&comments, &kws)).map_err(|e| e.to_string())
        }
        RossiQuery::FilterSearchHistory { history, query } => {
            Ok(json!(filter_search_history(&history, &query)))
        }
        RossiQuery::IsRestrictedSource {
            uuid,
            name,
            describe,
            repo,
            declared_restricted,
        } => Ok(json!({
            "restricted": is_restricted_source(&uuid, &name, &describe, &repo, declared_restricted)
        })),
        RossiQuery::TranslateTag { tag } => Ok(json!({
            "translations": lookup_tag_translations(&tag)
        })),
        RossiQuery::ResolveContextMenu {
            definition,
            layout,
            max_strip_items,
        } => serde_json::to_value(resolve_context_menu(
            &definition,
            layout.as_ref(),
            max_strip_items.unwrap_or(MAX_CONTEXT_MENU_STRIP_ITEMS),
        ))
        .map_err(|e| e.to_string()),
        RossiQuery::HistoryInsights {
            events,
            today_day_number,
        } => serde_json::to_value(build_history_insights(&events, today_day_number))
            .map_err(|e| e.to_string()),
        RossiQuery::PortableExport { kind, records } => Ok(export_portable_library(&kind, &records)),
        RossiQuery::PortableImport { payload } => {
            serde_json::to_value(import_portable_library(&payload)).map_err(|e| e.to_string())
        }
        RossiQuery::CompareVersion { left, right } => {
            let cmp = match compare_version(&left, &right) {
                std::cmp::Ordering::Less => -1,
                std::cmp::Ordering::Equal => 0,
                std::cmp::Ordering::Greater => 1,
            };
            Ok(json!({ "ordering": cmp }))
        }
        RossiQuery::EvalSrCondition { enabled, input } => {
            serde_json::to_value(evaluate_super_resolution_condition(enabled, &input))
                .map_err(|e| e.to_string())
        }
        RossiQuery::ResolveQuickRead {
            last_read_chapter_id,
            last_read_page_index,
            ordered_chapter_ids,
            read_chapter_ids,
            downloaded_chapter_ids,
        } => serde_json::to_value(resolve_quick_read(
            last_read_chapter_id.as_deref(),
            last_read_page_index,
            &ordered_chapter_ids,
            &read_chapter_ids,
            &downloaded_chapter_ids,
        ))
        .map_err(|e| e.to_string()),
        RossiQuery::FindDownloadChapter {
            chapters,
            target,
            fallback_to_first,
        } => Ok(json!({
            "chapter": find_download_chapter(&chapters, &target, fallback_to_first)
        })),
        RossiQuery::MergeSettingsLww {
            local,
            local_ts,
            remote,
            remote_ts,
        } => {
            let (merged, merged_ts, remote_wins) =
                merge_settings_lww(&local, &local_ts, &remote, &remote_ts);
            Ok(json!({
                "merged": merged,
                "timestamps": merged_ts,
                "remoteWins": remote_wins,
            }))
        }
        RossiQuery::MergePluginSync { local, remote } => {
            serde_json::to_value(merge_plugin_sync_lists(&local, &remote))
                .map_err(|e| e.to_string())
        }
        RossiQuery::ResolveSkwirPauseCache { input } => {
            serde_json::to_value(resolve_skwir_pause_cache_action(&input))
                .map_err(|e| e.to_string())
        }
    }
}
