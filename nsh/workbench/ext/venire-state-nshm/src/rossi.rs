//! Read-only Rossi Crux projections exposed through `venire-state-nshm`
//! so NSH TSX stays a pure rendering shell without duplicating Dart rules
//! or bloating `VenireViewModel` with large lists.

use serde::{Deserialize, Serialize};
use serde_json::Value;
use venire_state_core::domain::{
    rossi_detail_layout::{
        RossiDetailLayoutPatch, clamp_preview_percent, plan_reset_layout, plan_set_independent,
        plan_update_layout, resolve_detail_layout_from_raw, rossi_preview_height, rossi_source_key,
    },
    rossi_download::{DownloadChapterRef, find_download_chapter},
    rossi_highlights::{Highlights, lookup_tag_translations},
    rossi_plugins::compare_version,
    rossi_policy::{
        ComicCardBadgePolicy, RossiCommentNode, filter_masked_comments, filter_search_history,
        is_restricted_source, match_chinese_translation, normalize_masked_keywords,
    },
    rossi_reader_engine::{
        PageDimensions, PrefetchWindowOptions, VirtualizedViewportOptions,
        compute_edge_progress_ratio, compute_prefetch_window, compute_progress_ratio,
        compute_track_position_percent, compute_virtualized_viewport, resolve_visible_spread,
        should_show_slider_ticks, step_page_turn,
    },
    rossi_reader_session::{
        SuperResolutionConditionInput, evaluate_super_resolution_condition, resolve_quick_read,
    },
    rossi_shelf::{
        ContextMenuDefinition, ContextMenuScopeLayout, HistoryInsightEvent,
        MAX_CONTEXT_MENU_STRIP_ITEMS, PortableComicRecord, build_history_insights,
        export_portable_library, import_portable_library, resolve_context_menu,
    },
    rossi_sync_config::{PluginSyncItem, merge_plugin_sync_lists, merge_settings_lww},
};

use venire_state_core::domain::{
    rossi_detail_layout::{RossiDetailLayoutSnapshot, RossiDetailWritePlan},
    rossi_policy::ChineseTranslationMatch,
    rossi_reader_engine::{PrefetchTask, SpreadDecision, VirtualizedViewportResult},
    rossi_reader_session::{QuickReadDecision, SuperResolutionDecision},
    rossi_shelf::{ContextMenuPlan, HistoryInsightsBundle, PortableImportReport},
    skwir_session::{
        SkwirPauseCacheDecision, SkwirPauseCacheInput, resolve_skwir_pause_cache_action,
    },
};

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Deserialize)]
#[serde(tag = "op", rename_all = "snake_case")]
pub enum RossiQuery {
    ResolveSkwirPauseCache {
        input: SkwirPauseCacheInput,
    },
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
    DetailLayoutResolve {
        plugin_id: String,
        #[serde(default)]
        site_raw: Option<String>,
        #[serde(default)]
        source_raw: Option<String>,
        #[serde(default)]
        revision: u64,
    },
    DetailLayoutClampPercent {
        value: f64,
    },
    DetailLayoutPreviewHeight {
        height: f64,
        strip: f64,
        percent: f64,
    },
    DetailLayoutSourceKey {
        plugin_id: String,
    },
    DetailLayoutSetIndependent {
        plugin_id: String,
        #[serde(default)]
        site_raw: Option<String>,
        #[serde(default)]
        source_raw: Option<String>,
        enabled: bool,
        #[serde(default)]
        revision: u64,
    },
    DetailLayoutUpdate {
        plugin_id: String,
        #[serde(default)]
        site_raw: Option<String>,
        #[serde(default)]
        source_raw: Option<String>,
        patch: RossiDetailLayoutPatch,
        #[serde(default)]
        revision: u64,
    },
    DetailLayoutReset {
        plugin_id: String,
        #[serde(default)]
        site_raw: Option<String>,
        #[serde(default)]
        source_raw: Option<String>,
        #[serde(default)]
        detached: bool,
        #[serde(default)]
        revision: u64,
    },
    ReaderResolveSpread {
        current_index: isize,
        total_pages: isize,
        #[serde(default)]
        double_page: bool,
        #[serde(default)]
        cover_alone: bool,
        #[serde(default)]
        rtl: bool,
    },
    ReaderStepPageTurn {
        current_index: usize,
        total_pages: usize,
        #[serde(default)]
        double_page: bool,
        #[serde(default)]
        cover_alone: bool,
        delta: i32,
    },
    ReaderComputePrefetchWindow {
        current_index: isize,
        total_pages: isize,
        #[serde(default)]
        options: PrefetchWindowOptions,
    },
    ReaderComputeVirtualizedViewport {
        pages: Vec<PageDimensions>,
        scroll_y: f64,
        viewport_height: f64,
        #[serde(default)]
        options: VirtualizedViewportOptions,
    },
    ReaderProgressMetrics {
        page_index: usize,
        total_pages: usize,
        #[serde(default)]
        rtl: bool,
    },
}

fn default_true() -> bool {
    true
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CardProjection {
    show_download: bool,
    show_read: bool,
    show_unread: bool,
    translation: ChineseTranslationMatch,
    highlights: CardHighlights,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Serialize, Deserialize)]
pub struct CardHighlights {
    tags: Vec<String>,
    artist: Option<String>,
    #[serde(default, skip_serializing_if = "std::collections::BTreeMap::is_empty")]
    labels: std::collections::BTreeMap<String, String>,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Serialize)]
#[serde(tag = "op", content = "data", rename_all = "snake_case")]
pub enum RossiResult {
    ResolveSkwirPauseCache(SkwirPauseCacheDecision),
    ProjectCards(Vec<CardProjection>),
    FilterComments(Vec<RossiCommentNode>),
    FilterSearchHistory(Vec<String>),
    IsRestrictedSource {
        restricted: bool,
    },
    TranslateTag {
        translations: Vec<String>,
    },
    ResolveContextMenu(ContextMenuPlan),
    HistoryInsights(HistoryInsightsBundle),
    PortableExport {
        format: String,
        version: u32,
        entries: Vec<PortableComicRecord>,
    },
    PortableImport(PortableImportReport),
    CompareVersion {
        ordering: i8,
    },
    EvalSrCondition(SuperResolutionDecision),
    ResolveQuickRead(Option<QuickReadDecision>),
    FindDownloadChapter {
        chapter: Option<DownloadChapterRef>,
    },
    MergeSettingsLww {
        merged: serde_json::Map<String, Value>,
        timestamps: std::collections::BTreeMap<String, i64>,
        #[serde(rename = "remoteWins")]
        remote_wins: usize,
    },
    MergePluginSync(Vec<PluginSyncItem>),
    DetailLayoutResolve(RossiDetailLayoutSnapshot),
    DetailLayoutClampPercent {
        #[serde(rename = "previewPercent")]
        preview_percent: u32,
    },
    DetailLayoutPreviewHeight {
        height: i64,
    },
    DetailLayoutSourceKey {
        key: String,
    },
    DetailLayoutSetIndependent(RossiDetailWritePlan),
    DetailLayoutUpdate(RossiDetailWritePlan),
    DetailLayoutReset(RossiDetailWritePlan),
    ReaderResolveSpread(SpreadDecision),
    ReaderStepPageTurn {
        #[serde(rename = "nextPage")]
        next_page: usize,
    },
    ReaderComputePrefetchWindow(Vec<PrefetchTask>),
    ReaderComputeVirtualizedViewport(VirtualizedViewportResult),
    #[serde(rename_all = "camelCase")]
    ReaderProgressMetrics {
        progress_ratio: f64,
        edge_progress_ratio: f64,
        track_position_percent: f64,
        show_slider_ticks: bool,
    },
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Serialize)]
#[serde(untagged)]
pub enum RossiResponse {
    Success {
        ok: bool,
        #[serde(flatten)]
        result: RossiResult,
    },
    Failure {
        ok: bool,
        error: String,
    },
}

pub fn response(raw: &str) -> String {
    let response = match crate::wire::decode(raw).and_then(query) {
        Ok(result) => RossiResponse::Success { ok: true, result },
        Err(error) => RossiResponse::Failure { ok: false, error },
    };
    crate::wire::encode(&response)
}

fn query(req: RossiQuery) -> Result<RossiResult, String> {
    use RossiResult as R;
    Ok(match req {
        RossiQuery::ResolveSkwirPauseCache { input } => {
            R::ResolveSkwirPauseCache(resolve_skwir_pause_cache_action(&input))
        }
        RossiQuery::ProjectCards {
            settings,
            policy,
            extra_translated_keywords,
            items,
            card_enabled,
            selection_mode,
        } => {
            let hl = Highlights::new(&settings);
            let out: Result<Vec<_>, String> = items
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
                    let highlights =
                        serde_json::from_value(hl.project(item)).map_err(|e| e.to_string())?;
                    Ok(CardProjection {
                        show_download: policy.show_download_badge(
                            plugin_id,
                            comic_id,
                            card_enabled,
                            selection_mode,
                        ),
                        show_read: policy.show_read_button(
                            plugin_id,
                            comic_id,
                            card_enabled,
                            selection_mode,
                        ),
                        show_unread: policy.show_unread_indicator(unread, selection_mode),
                        translation,
                        highlights,
                    })
                })
                .collect();
            R::ProjectCards(out?)
        }
        RossiQuery::FilterComments {
            comments,
            masked_keywords,
        } => {
            let kws = normalize_masked_keywords(&masked_keywords);
            R::FilterComments(filter_masked_comments(&comments, &kws))
        }
        RossiQuery::FilterSearchHistory { history, query } => {
            R::FilterSearchHistory(filter_search_history(&history, &query))
        }
        RossiQuery::IsRestrictedSource {
            uuid,
            name,
            describe,
            repo,
            declared_restricted,
        } => R::IsRestrictedSource {
            restricted: is_restricted_source(&uuid, &name, &describe, &repo, declared_restricted),
        },
        RossiQuery::TranslateTag { tag } => R::TranslateTag {
            translations: lookup_tag_translations(&tag),
        },
        RossiQuery::ResolveContextMenu {
            definition,
            layout,
            max_strip_items,
        } => R::ResolveContextMenu(resolve_context_menu(
            &definition,
            layout.as_ref(),
            max_strip_items.unwrap_or(MAX_CONTEXT_MENU_STRIP_ITEMS),
        )),
        RossiQuery::HistoryInsights {
            events,
            today_day_number,
        } => R::HistoryInsights(build_history_insights(&events, today_day_number)),
        RossiQuery::PortableExport { kind, records } => {
            let data = export_portable_library(&kind, &records);
            R::PortableExport {
                format: data["format"].as_str().ok_or("invalid format")?.into(),
                version: data["version"].as_u64().ok_or("invalid version")? as u32,
                entries: records,
            }
        }
        RossiQuery::PortableImport { payload } => {
            R::PortableImport(import_portable_library(&payload))
        }
        RossiQuery::CompareVersion { left, right } => {
            let cmp = match compare_version(&left, &right) {
                std::cmp::Ordering::Less => -1,
                std::cmp::Ordering::Equal => 0,
                std::cmp::Ordering::Greater => 1,
            };
            R::CompareVersion { ordering: cmp }
        }
        RossiQuery::EvalSrCondition { enabled, input } => {
            R::EvalSrCondition(evaluate_super_resolution_condition(enabled, &input))
        }
        RossiQuery::ResolveQuickRead {
            last_read_chapter_id,
            last_read_page_index,
            ordered_chapter_ids,
            read_chapter_ids,
            downloaded_chapter_ids,
        } => R::ResolveQuickRead(resolve_quick_read(
            last_read_chapter_id.as_deref(),
            last_read_page_index,
            &ordered_chapter_ids,
            &read_chapter_ids,
            &downloaded_chapter_ids,
        )),
        RossiQuery::FindDownloadChapter {
            chapters,
            target,
            fallback_to_first,
        } => R::FindDownloadChapter {
            chapter: find_download_chapter(&chapters, &target, fallback_to_first).cloned(),
        },
        RossiQuery::MergeSettingsLww {
            local,
            local_ts,
            remote,
            remote_ts,
        } => {
            let (merged, merged_ts, remote_wins) =
                merge_settings_lww(&local, &local_ts, &remote, &remote_ts);
            R::MergeSettingsLww {
                merged,
                timestamps: merged_ts,
                remote_wins,
            }
        }
        RossiQuery::MergePluginSync { local, remote } => {
            R::MergePluginSync(merge_plugin_sync_lists(&local, &remote))
        }
        RossiQuery::DetailLayoutResolve {
            plugin_id,
            site_raw,
            source_raw,
            revision,
        } => R::DetailLayoutResolve(resolve_detail_layout_from_raw(
            &plugin_id,
            site_raw.as_deref(),
            source_raw.as_deref(),
            revision,
        )),
        RossiQuery::DetailLayoutClampPercent { value } => R::DetailLayoutClampPercent {
            preview_percent: clamp_preview_percent(value),
        },
        RossiQuery::DetailLayoutPreviewHeight {
            height,
            strip,
            percent,
        } => R::DetailLayoutPreviewHeight {
            height: rossi_preview_height(height, strip, percent),
        },
        RossiQuery::DetailLayoutSourceKey { plugin_id } => R::DetailLayoutSourceKey {
            key: rossi_source_key(&plugin_id),
        },
        RossiQuery::DetailLayoutSetIndependent {
            plugin_id,
            site_raw,
            source_raw,
            enabled,
            revision,
        } => R::DetailLayoutSetIndependent(plan_set_independent(
            &plugin_id,
            site_raw.as_deref(),
            source_raw.as_deref(),
            enabled,
            revision,
        )),
        RossiQuery::DetailLayoutUpdate {
            plugin_id,
            site_raw,
            source_raw,
            patch,
            revision,
        } => R::DetailLayoutUpdate(plan_update_layout(
            &plugin_id,
            site_raw.as_deref(),
            source_raw.as_deref(),
            patch,
            revision,
        )),
        RossiQuery::DetailLayoutReset {
            plugin_id,
            site_raw,
            source_raw,
            detached,
            revision,
        } => R::DetailLayoutReset(plan_reset_layout(
            &plugin_id,
            site_raw.as_deref(),
            source_raw.as_deref(),
            detached,
            revision,
        )),
        RossiQuery::ReaderResolveSpread {
            current_index,
            total_pages,
            double_page,
            cover_alone,
            rtl,
        } => R::ReaderResolveSpread(resolve_visible_spread(
            current_index,
            total_pages,
            double_page,
            cover_alone,
            rtl,
        )),
        RossiQuery::ReaderStepPageTurn {
            current_index,
            total_pages,
            double_page,
            cover_alone,
            delta,
        } => R::ReaderStepPageTurn {
            next_page: step_page_turn(current_index, total_pages, double_page, cover_alone, delta),
        },
        RossiQuery::ReaderComputePrefetchWindow {
            current_index,
            total_pages,
            options,
        } => R::ReaderComputePrefetchWindow(compute_prefetch_window(
            current_index,
            total_pages,
            options,
        )),
        RossiQuery::ReaderComputeVirtualizedViewport {
            pages,
            scroll_y,
            viewport_height,
            options,
        } => R::ReaderComputeVirtualizedViewport(compute_virtualized_viewport(
            &pages,
            scroll_y,
            viewport_height,
            &options,
        )),
        RossiQuery::ReaderProgressMetrics {
            page_index,
            total_pages,
            rtl,
        } => R::ReaderProgressMetrics {
            progress_ratio: compute_progress_ratio(page_index, total_pages),
            edge_progress_ratio: compute_edge_progress_ratio(page_index, total_pages),
            track_position_percent: compute_track_position_percent(page_index, total_pages, rtl),
            show_slider_ticks: should_show_slider_ticks(total_pages),
        },
    })
}
