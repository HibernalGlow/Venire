// Generated from Rust by tools/state-contracts. Edit the Rust contract and regenerate.
export type RossiResponse = (({ readonly ok: true; } & RossiResult) | { readonly error: string; readonly ok: false; });
export type RossiResult = ({ readonly data: SkwirPauseCacheDecision; readonly op: "resolve_skwir_pause_cache"; }
    | { readonly data: readonly CardProjection[]; readonly op: "project_cards"; }
    | { readonly data: readonly RossiCommentNode[]; readonly op: "filter_comments"; }
    | { readonly data: readonly string[]; readonly op: "filter_search_history"; }
    | { readonly data: { readonly restricted: boolean; }; readonly op: "is_restricted_source"; }
    | { readonly data: { readonly translations: readonly string[]; }; readonly op: "translate_tag"; }
    | { readonly data: ContextMenuPlan; readonly op: "resolve_context_menu"; }
    | { readonly data: HistoryInsightsBundle; readonly op: "history_insights"; }
    | { readonly data: { readonly entries: readonly PortableComicRecord[]; readonly format: string; readonly version: number; }; readonly op: "portable_export"; }
    | { readonly data: PortableImportReport; readonly op: "portable_import"; }
    | { readonly data: { readonly ordering: number; }; readonly op: "compare_version"; }
    | { readonly data: SuperResolutionDecision; readonly op: "eval_sr_condition"; }
    | { readonly data: (QuickReadDecision | null); readonly op: "resolve_quick_read"; }
    | { readonly data: { readonly chapter: (DownloadChapterRef | null); }; readonly op: "find_download_chapter"; }
    | { readonly data: { readonly merged: { readonly [k: string]: unknown; }; readonly remoteWins: number; readonly timestamps: { readonly [k: string]: number; }; }; readonly op: "merge_settings_lww"; }
    | { readonly data: readonly PluginSyncItem[]; readonly op: "merge_plugin_sync"; }
    | { readonly data: RossiDetailLayoutSnapshot; readonly op: "detail_layout_resolve"; }
    | { readonly data: { readonly previewPercent: number; }; readonly op: "detail_layout_clamp_percent"; }
    | { readonly data: { readonly height: number; }; readonly op: "detail_layout_preview_height"; }
    | { readonly data: { readonly key: string; }; readonly op: "detail_layout_source_key"; }
    | { readonly data: RossiDetailWritePlan; readonly op: "detail_layout_set_independent"; }
    | { readonly data: RossiDetailWritePlan; readonly op: "detail_layout_update"; }
    | { readonly data: RossiDetailWritePlan; readonly op: "detail_layout_reset"; }
    | { readonly data: SpreadDecision; readonly op: "reader_resolve_spread"; }
    | { readonly data: { readonly nextPage: number; }; readonly op: "reader_step_page_turn"; }
    | { readonly data: readonly PrefetchTask[]; readonly op: "reader_compute_prefetch_window"; }
    | { readonly data: VirtualizedViewportResult; readonly op: "reader_compute_virtualized_viewport"; }
    | { readonly data: { readonly edgeProgressRatio: number; readonly progressRatio: number; readonly showSliderTicks: boolean; readonly trackPositionPercent: number; }; readonly op: "reader_progress_metrics"; });
export type SkwirRootsBootState = ("idle" | "loading" | "ready");
export type ChineseTranslationKind = ("none" | "translated" | "chinese" | "raw");
export type ContextMenuPin = ("none" | "top" | "bottom");
export type ContextMenuVisibility = ("normal" | "collapsed" | "hidden");
export type SuperResolutionDecision = ("run" | "skip_animated" | "skip_gain_too_small" | "skip_exceeds_output_budget" | "skip_disabled");
export type PrefetchDirection = ("current" | "forward" | "backward");
export interface RossiOutputs {
    readonly response: RossiResponse;
    readonly result: RossiResult;
}
export interface SkwirPauseCacheDecision {
    readonly keep_booted: boolean;
    readonly keep_entries: boolean;
    readonly keep_tag_index: boolean;
    readonly next_pending_directory: (string | null);
    readonly next_roots_boot_state: SkwirRootsBootState;
}
export interface CardProjection {
    readonly highlights: CardHighlights;
    readonly showDownload: boolean;
    readonly showRead: boolean;
    readonly showUnread: boolean;
    readonly translation: ChineseTranslationMatch;
}
export interface CardHighlights {
    readonly artist: (string | null);
    readonly labels?: { readonly [k: string]: string; };
    readonly tags: readonly string[];
}
export interface ChineseTranslationMatch {
    readonly kind: ChineseTranslationKind;
    readonly matched_in_title: boolean;
    readonly matched_text?: (string | null);
}
export interface RossiCommentNode {
    readonly content: string;
    readonly id: string;
    readonly replies: readonly RossiCommentNode[];
}
export interface ContextMenuPlan {
    readonly bottom_rows: readonly ContextMenuPlannedEntry[];
    readonly bottom_strip: readonly ContextMenuPlannedEntry[];
    readonly collapsed: readonly ContextMenuPlannedEntry[];
    readonly ephemeral: readonly ContextMenuPlannedEntry[];
    readonly list: readonly ContextMenuPlannedEntry[];
    readonly top_rows: readonly ContextMenuPlannedEntry[];
    readonly top_strip: readonly ContextMenuPlannedEntry[];
}
export interface ContextMenuPlannedEntry {
    readonly icon_only: boolean;
    readonly id: string;
    readonly pin: ContextMenuPin;
    readonly visibility: ContextMenuVisibility;
}
export interface HistoryInsightsBundle {
    readonly daily_trend: DailyTrendSummary;
    readonly heatmap: ReadingHeatmapSummary;
    readonly source_breakdown: readonly SourceBreakdownItem[];
    readonly streak: ReadingStreakSummary;
}
export interface DailyTrendSummary {
    readonly current_week: number;
    readonly delta_percent: number;
    readonly last_7_days: readonly number[];
    readonly max_count: number;
    readonly previous_week: number;
}
export interface ReadingHeatmapSummary {
    readonly cells: readonly number[];
    readonly max_count: number;
    readonly top_slot_index: (number | null);
}
export interface SourceBreakdownItem {
    readonly count: number;
    readonly percent: number;
    readonly source: string;
}
export interface ReadingStreakSummary {
    readonly current_streak: number;
    readonly last_active_day: (number | null);
    readonly longest_streak: number;
}
export interface PortableComicRecord {
    readonly comic_id: string;
    readonly source: string;
    readonly title: string;
    readonly unique_key: string;
    readonly updated_at_ms: number;
}
export interface PortableImportReport {
    readonly imported: readonly PortableComicRecord[];
    readonly skipped: readonly string[];
}
export interface QuickReadDecision {
    readonly chapter_id: string;
    readonly page_index: number;
    readonly use_offline: boolean;
}
export interface DownloadChapterRef {
    readonly id: string;
    readonly order: number;
    readonly request_id: string;
}
export interface PluginSyncItem {
    readonly deleted: boolean;
    readonly enabled: boolean;
    readonly sort_order: number;
    readonly updated_at_ms: number;
    readonly uuid: string;
}
export interface RossiDetailLayoutSnapshot {
    readonly independent: boolean;
    readonly layout: RossiDetailLayout;
    readonly pluginId: string;
    readonly revision: number;
    readonly storageKey: string;
}
export interface RossiDetailLayout {
    readonly fullscreen: boolean;
    readonly previewPercent: number;
    readonly showCloudCollectAction: boolean;
    readonly showCommentAction: boolean;
    readonly showLikeAction: boolean;
    readonly showLocalCollectAction: boolean;
    readonly tagsFirst: boolean;
}
export interface RossiDetailWritePlan {
    readonly key: string;
    readonly snapshot: RossiDetailLayoutSnapshot;
    readonly value: unknown;
}
export interface SpreadDecision {
    readonly primaryTexturePage: (number | null);
    readonly secondaryPage?: (number | null);
    readonly visibleIndices: readonly number[];
}
export interface PrefetchTask {
    readonly direction: PrefetchDirection;
    readonly distance: number;
    readonly epoch: number;
    readonly pageIndex: number;
    readonly priority: number;
}
export interface VirtualizedViewportResult {
    readonly endIndex: number;
    readonly heights: readonly number[];
    readonly offsetBottomPx: number;
    readonly offsetTopPx: number;
    readonly startIndex: number;
    readonly totalHeight: number;
    readonly visibleIndices: readonly number[];
}
