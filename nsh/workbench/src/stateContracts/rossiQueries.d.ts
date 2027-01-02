// Generated from Rust by tools/state-contracts. Edit the Rust contract and regenerate.
export type RossiQuery = ({ readonly input: SkwirPauseCacheInput; readonly op: "resolve_skwir_pause_cache"; }
    | { readonly card_enabled?: boolean; readonly extra_translated_keywords?: readonly string[]; readonly items: readonly unknown[]; readonly op: "project_cards"; readonly policy?: ComicCardBadgePolicy; readonly selection_mode?: boolean; readonly settings: unknown; }
    | { readonly comments: readonly RossiCommentNode[]; readonly masked_keywords: readonly string[]; readonly op: "filter_comments"; }
    | { readonly history: readonly string[]; readonly op: "filter_search_history"; readonly query: string; }
    | { readonly declared_restricted?: boolean; readonly describe?: string; readonly name?: string; readonly op: "is_restricted_source"; readonly repo?: string; readonly uuid: string; }
    | { readonly op: "translate_tag"; readonly tag: string; }
    | { readonly definition: ContextMenuDefinition; readonly layout?: (ContextMenuScopeLayout | null); readonly max_strip_items?: (number | null); readonly op: "resolve_context_menu"; }
    | { readonly events: readonly HistoryInsightEvent[]; readonly op: "history_insights"; readonly today_day_number: number; }
    | { readonly kind: string; readonly op: "portable_export"; readonly records: readonly PortableComicRecord[]; }
    | { readonly op: "portable_import"; readonly payload: unknown; }
    | { readonly left: string; readonly op: "compare_version"; readonly right: string; }
    | { readonly enabled: boolean; readonly input: SuperResolutionConditionInput; readonly op: "eval_sr_condition"; }
    | { readonly downloaded_chapter_ids: readonly string[]; readonly last_read_chapter_id?: (string | null); readonly last_read_page_index: number; readonly op: "resolve_quick_read"; readonly ordered_chapter_ids: readonly string[]; readonly read_chapter_ids: readonly string[]; }
    | { readonly chapters: readonly DownloadChapterRef[]; readonly fallback_to_first?: boolean; readonly op: "find_download_chapter"; readonly target: string; }
    | { readonly local: { readonly [k: string]: unknown; }; readonly local_ts: { readonly [k: string]: number; }; readonly op: "merge_settings_lww"; readonly remote: { readonly [k: string]: unknown; }; readonly remote_ts: { readonly [k: string]: number; }; }
    | { readonly local: readonly PluginSyncItem[]; readonly op: "merge_plugin_sync"; readonly remote: readonly PluginSyncItem[]; }
    | { readonly op: "detail_layout_resolve"; readonly plugin_id: string; readonly revision?: number; readonly site_raw?: (string | null); readonly source_raw?: (string | null); }
    | { readonly op: "detail_layout_clamp_percent"; readonly value: number; }
    | { readonly height: number; readonly op: "detail_layout_preview_height"; readonly percent: number; readonly strip: number; }
    | { readonly op: "detail_layout_source_key"; readonly plugin_id: string; }
    | { readonly enabled: boolean; readonly op: "detail_layout_set_independent"; readonly plugin_id: string; readonly revision?: number; readonly site_raw?: (string | null); readonly source_raw?: (string | null); }
    | { readonly op: "detail_layout_update"; readonly patch: RossiDetailLayoutPatch; readonly plugin_id: string; readonly revision?: number; readonly site_raw?: (string | null); readonly source_raw?: (string | null); }
    | { readonly detached?: boolean; readonly op: "detail_layout_reset"; readonly plugin_id: string; readonly revision?: number; readonly site_raw?: (string | null); readonly source_raw?: (string | null); }
    | { readonly cover_alone?: boolean; readonly current_index: number; readonly double_page?: boolean; readonly op: "reader_resolve_spread"; readonly rtl?: boolean; readonly total_pages: number; }
    | { readonly cover_alone?: boolean; readonly current_index: number; readonly delta: number; readonly double_page?: boolean; readonly op: "reader_step_page_turn"; readonly total_pages: number; }
    | { readonly current_index: number; readonly op: "reader_compute_prefetch_window"; readonly options?: PrefetchWindowOptions; readonly total_pages: number; }
    | { readonly op: "reader_compute_virtualized_viewport"; readonly options?: VirtualizedViewportOptions; readonly pages: readonly PageDimensions[]; readonly scroll_y: number; readonly viewport_height: number; }
    | { readonly op: "reader_progress_metrics"; readonly page_index: number; readonly rtl?: boolean; readonly total_pages: number; });
export type SkwirRootsBootState = ("idle" | "loading" | "ready");
export type ContextMenuPin = ("none" | "top" | "bottom");
export type ContextMenuVisibility = ("normal" | "collapsed" | "hidden");
export interface SkwirPauseCacheInput {
    readonly current_dir: string;
    readonly entry_count: number;
    readonly has_reader_launch: boolean;
    readonly max_entries?: (number | null);
    readonly native_mode: boolean;
    readonly pending_directory?: (string | null);
    readonly roots_boot_state?: (SkwirRootsBootState & string);
    readonly suspended: boolean;
}
export interface ComicCardBadgePolicy {
    readonly download_badge_enabled?: boolean;
    readonly favorite_tag_badge_enabled?: boolean;
    readonly read_button_enabled?: boolean;
    readonly translation_badge_enabled?: boolean;
    readonly unread_indicator_enabled?: boolean;
}
export interface RossiCommentNode {
    readonly content: string;
    readonly id: string;
    readonly replies?: readonly RossiCommentNode[];
}
export interface ContextMenuDefinition {
    readonly entries: readonly ContextMenuEntryDefinition[];
    readonly scope: string;
    readonly supports_icon_strip: boolean;
}
export interface ContextMenuEntryDefinition {
    readonly available: boolean;
    readonly capabilities?: ContextMenuCapabilities;
    readonly id: string;
    readonly persistent: boolean;
}
export interface ContextMenuCapabilities {
    readonly can_collapse: boolean;
    readonly can_hide: boolean;
    readonly can_icon_only: boolean;
    readonly can_pin: boolean;
}
export interface ContextMenuScopeLayout {
    readonly order?: readonly string[];
    readonly overrides?: { readonly [k: string]: ContextMenuItemOverride; };
}
export interface ContextMenuItemOverride {
    readonly icon_only?: boolean;
    readonly pin?: (ContextMenuPin & string);
    readonly visibility?: (ContextMenuVisibility & string);
}
export interface HistoryInsightEvent {
    readonly comic_id?: string;
    readonly day_number: number;
    readonly hour: number;
    readonly source: string;
    readonly weekday: number;
}
export interface PortableComicRecord {
    readonly comic_id: string;
    readonly source: string;
    readonly title: string;
    readonly unique_key: string;
    readonly updated_at_ms?: number;
}
export interface SuperResolutionConditionInput {
    readonly force_upscale: boolean;
    readonly is_animated: boolean;
    readonly scale_factor: number;
    readonly source_height: number;
    readonly source_width: number;
    readonly viewport_height: number;
    readonly viewport_width: number;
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
export interface RossiDetailLayoutPatch {
    readonly fullscreen?: (boolean | null);
    readonly previewPercent?: (number | null);
    readonly showCloudCollectAction?: (boolean | null);
    readonly showCommentAction?: (boolean | null);
    readonly showLikeAction?: (boolean | null);
    readonly showLocalCollectAction?: (boolean | null);
    readonly tagsFirst?: (boolean | null);
}
export interface PrefetchWindowOptions {
    readonly backwardWindow?: (number | null);
    readonly epoch?: (number | null);
    readonly forwardWindow?: (number | null);
    readonly includeCurrent?: (boolean | null);
}
export interface VirtualizedViewportOptions {
    readonly estimatedPageHeight?: (number | null);
    readonly overscanPx?: (number | null);
    readonly pageGapPx?: (number | null);
    readonly viewportWidth?: (number | null);
}
export interface PageDimensions {
    readonly height?: (number | null);
    readonly width?: (number | null);
}
