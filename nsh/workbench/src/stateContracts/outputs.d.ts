// Generated from Rust by tools/state-contracts. Edit the Rust contract and regenerate.
export type DeltaResult = ({ readonly cursor: string; readonly kind: "snapshot"; readonly snapshot: Revisioned; }
    | { readonly cursor: string; readonly data: ViewDelta; readonly kind: "delta"; readonly revision: number; }
    | { readonly cursor: string; readonly kind: "unchanged"; readonly revision: number; });
export type SyncStatus = ({ readonly kind: "idle"; }
    | { readonly kind: "syncing"; readonly progress: (number | null); }
    | { readonly kind: "succeeded"; readonly synced_at_ms: number; }
    | { readonly kind: "failed"; readonly message: string; });
export type ArtistWorkspaceTab = ("illusts" | "manga" | "novels" | "bookmarks");
export type BubbleBarVisualState = ("stashed" | "collapsed" | "expanded");
export type WorkspaceWindowMode = ("collapsed" | "floating" | "fullscreen");
export type WorkspaceBubbleKind = ("artist" | "novel" | "novelSeries" | "manga" | "specialPanel" | "custom");
export type SpecialPanelKind = ("recommendedArtists" | "quickReview" | "search" | "localRanking" | "settings");
export type DownloadStatus = ("queued" | "running" | "paused" | "completed" | "failed" | "cancelled");
export type CardAspectMode = ("masonry" | "square" | "portrait" | "landscape");
export type CardTagDisplayMode = ("off" | "favorites_only" | "all");
export type FeedLayoutMode = ("masonry" | "stream");
export type CardInfoStyle = ("overlay" | "below" | "minimal");
export type DensityTier = ("compact" | "medium" | "loose");
export type SocialArrangement = ("single" | "double" | "merged");
export type TimelineAxis = ("publishedAt" | "bookmarkedAt" | "ingestedAt");
export type TimelineGranularity = ("smartRelative" | "day" | "week" | "month" | "quarter" | "year" | "burst");
export type TimelineIntraSort = ("preserveOrder" | "timeDesc" | "timeAsc" | "popularityDesc");
export type TimelineOrder = ("descending" | "ascending");
export type TimelineSubGroup = ("none" | "artist" | "source" | "mediaKind" | "series");
export type TimelineSubGroupLayout = ("inheritFeed" | "horizontalSwimlane");
export type ReaderDetailBackAction = ("close_mobile_fullscreen" | "collapse_sidebar" | "close_detail" | "yield_to_reader");
export type ReaderDetailSidebarMode = ("docked_left" | "docked_right" | "floating_center" | "full_floating");
export type ShellBridgeAck = ({ readonly status: "delivered"; }
    | { readonly status: "dismissed"; });
export type ReactionSubject = ("artwork" | "artist");
export type PageBadge = ("book" | "ranking" | "recent" | "latest" | "favorite" | "search" | "site" | "settings" | "manage" | "web");
export type WebLoginStatus = ("idle" | { readonly awaiting_web_view: { readonly login_url: string; readonly plugin_id: string; }; }
    | { readonly completed: { readonly plugin_id: string; }; }
    | { readonly failed: { readonly message: string; readonly plugin_id: string; }; });
export type LocalCopyPhase = ("idle" | "copying" | "ready" | "fallback_original");
export type PageProcessingStatus = ("idle" | "queued" | "running" | "ready" | "failed");
export type BackupPhase = ("idle" | "exporting" | "restoring" | "succeeded" | "failed");
export type CloudSyncProviderKind = ("none" | "web_dav" | "s3");
export type CloudSyncRunPhase = ("idle" | "testing" | "syncing" | "succeeded" | "failed");
export type RpcCacheStatus = ("idle" | "refreshing" | "clearing" | "unavailable");
export type XLayoutMode = ("stream" | "masonry");
export type XNavEntry = ({ readonly active_tab: string; readonly display_name: string; readonly handle: string; readonly kind: "profile"; readonly user_id: string; }
    | { readonly kind: "post_detail"; readonly post_id: string; readonly reply_sort: XReplySort; }
    | { readonly kind: "article"; readonly post_id: string; readonly title: string; });
export type XReplySort = ("relevance" | "latest" | "likes");
export type XNotifTab = ("all" | "mentions");
export type XSearchMode = ("posts" | "users" | "timeline");
export type XSearchProduct = ("top" | "latest" | "media");
export type HostOperation = ({ readonly op: "persist_bubbles"; readonly state: unknown; }
    | { readonly account_id: string; readonly kept: boolean; readonly key: string; readonly op: "persist_keep_state"; }
    | { readonly account_id: string; readonly artwork_id: string; readonly bookmarked: boolean; readonly op: "persist_bookmark_state"; }
    | { readonly account_id: string; readonly muted_external_keys: readonly string[]; readonly muted_pixiv_user_ids: readonly string[]; readonly muted_pixiv_work_ids: readonly string[]; readonly muted_tags: readonly string[]; readonly op: "persist_mute_rules"; }
    | { readonly op: "schedule_download"; readonly source: string; readonly target_path: string; readonly task_id: string; }
    | { readonly op: "pause_download"; readonly task_id: string; }
    | { readonly op: "cancel_download"; readonly task_id: string; }
    | { readonly bytes_downloaded: (number | null); readonly op: "complete_download"; readonly task_id: string; }
    | { readonly error: string; readonly op: "fail_download"; readonly task_id: string; }
    | { readonly op: "clear_finished_downloads"; }
    | { readonly account_id: string; readonly op: "trigger_sync"; }
    | { readonly chapter_index: number; readonly char_offset: number; readonly finished: boolean; readonly novel_id: string; readonly op: "persist_novel_progress"; readonly progress_bps: number; }
    | { readonly artist_id: string; readonly following: boolean; readonly op: "persist_artist_follow"; readonly source_id: string; }
    | { readonly masked_keywords: readonly string[]; readonly op: "persist_rossi_policy_settings"; readonly show_restricted_sources: boolean; }
    | { readonly keyword: (string | null); readonly op: "persist_rossi_search_history"; readonly plugin_id: string; }
    | { readonly folder_op: string; readonly folder_type: (string | null); readonly name: (string | null); readonly op: "persist_rossi_folder_op"; readonly sync_id: string; }
    | { readonly comic_unique_key: string; readonly folder_sync_id: string; readonly linked: boolean; readonly op: "persist_rossi_folder_link"; }
    | { readonly op: "run_rossi_local_import"; readonly paths: readonly string[]; }
    | { readonly destination_path: string; readonly format: string; readonly op: "run_rossi_comic_export"; readonly unique_key: string; }
    | { readonly author: string; readonly op: "persist_rossi_comic_metadata"; readonly tags: readonly string[]; readonly title: string; readonly unique_key: string; }
    | { readonly enabled: boolean; readonly op: "persist_rossi_plugin_state"; readonly uuid: string; }
    | { readonly op: "invalidate_rossi_plugin_bytecode"; readonly uuid: string; }
    | { readonly cookies_json: string; readonly op: "persist_rossi_plugin_cookies"; readonly plugin_id: string; }
    | { readonly chapter_ids: readonly string[]; readonly comic_id: string; readonly op: "schedule_rossi_download"; readonly source: string; readonly task_id: string; }
    | { readonly comic_id: string; readonly op: "delete_rossi_downloaded_comic"; readonly source: string; }
    | { readonly op: "persist_rossi_book_preference"; readonly unique_key: string; }
    | { readonly mode: string; readonly op: "run_rossi_cloud_sync"; }
    | { readonly destination_path: string; readonly op: "run_rossi_backup_export"; }
    | { readonly archive_path: string; readonly op: "run_rossi_backup_restore"; }
    | { readonly encoded_json: string; readonly op: "persist_reaction_wheel_config"; }
    | { readonly enabled: boolean; readonly op: "persist_reaction_auto_bookmark"; }
    | { readonly active: boolean; readonly auto_bookmark: boolean; readonly emoji_id: string; readonly is_kept: boolean; readonly op: "persist_reaction_toggle"; readonly subject: string; readonly subject_key: string; }
    | { readonly is_kept: boolean; readonly op: "persist_reaction_rating"; readonly rating_tenths: (number | null); readonly subject: string; readonly subject_key: string; }
    | { readonly emoji_id: string; readonly equivalent_tag: (string | null); readonly glyph: string; readonly group_key: string; readonly image_ref: string; readonly label: string; readonly op: "persist_custom_reaction_emoji"; readonly sort_order: number; }
    | { readonly emoji_id: string; readonly op: "delete_custom_reaction_emoji"; }
    | { readonly op: "reorder_reaction_catalog"; readonly ordered_ids: readonly string[]; }
    | { readonly op: "undo_reaction"; readonly token: string; }
    | { readonly entries: { readonly [k: string]: unknown; }; readonly op: "persist_feed_density_settings"; }
    | { readonly config_json: string; readonly destination: string; readonly op: "persist_feed_timeline_config"; }
    | { readonly op: "refresh_rpc_cache_stats"; }
    | { readonly op: "clear_rpc_cache"; readonly scope_prefix: (string | null); });
export interface Outputs {
    readonly delta: DeltaResult;
    readonly dispatch: DispatchResult;
    readonly execute: ExecuteResult;
    readonly sidebar_groups: SidebarGroupsView;
    readonly snapshot: Revisioned;
    readonly subscribe: SubscribeResult;
}
export interface Revisioned {
    readonly data: VenireViewModel;
    readonly revision: number;
}
export interface VenireViewModel {
    readonly account_sync: AccountSyncView;
    readonly active_opaque_surface_handle: (number | null);
    readonly artist_workspace: ArtistWorkspaceView;
    readonly bubbles: BubbleView;
    readonly downloads: DownloadQueueView;
    readonly feed_density: FeedDensityView;
    readonly image_detail: ImageDetailView;
    readonly last_host_error: (string | null);
    readonly last_shell_ack: (ShellBridgeAck | null);
    readonly library_guard: LibraryGuardView;
    readonly novel_progress: NovelProgressView;
    readonly reactions: ReactionsView;
    readonly reader_progress: ReaderProgressView;
    readonly rossi_download: RossiDownloadView;
    readonly rossi_pages: PagesView;
    readonly rossi_plugins: RossiPluginsView;
    readonly rossi_policy: RossiPolicyView;
    readonly rossi_reader_engine: RossiReaderEngineView;
    readonly rossi_reader_session: RossiReaderSessionView;
    readonly rossi_shelf: RossiShelfView;
    readonly rossi_sync_config: RossiSyncConfigView;
    readonly rpc_cache: RpcCacheView;
    readonly widget_boards: { readonly [k: string]: BoardView; };
    readonly x_workspace: XWorkspaceView;
}
export interface AccountSyncView {
    readonly accounts: readonly AccountProfile[];
    readonly active_account_id: (string | null);
    readonly sync_status: SyncStatus;
}
export interface AccountProfile {
    readonly account_id: string;
    readonly display_name: string;
    readonly provider: string;
}
export interface ArtistWorkspaceView {
    readonly active: (ActiveArtistSummary | null);
    readonly followed_artist_keys: readonly string[];
    readonly recent_artist_keys: readonly string[];
}
export interface ActiveArtistSummary {
    readonly active_tab: ArtistWorkspaceTab;
    readonly artist_id: string;
    readonly display_name: string;
    readonly is_following: boolean;
    readonly source_id: string;
    readonly tag_filter: (string | null);
}
export interface BubbleView {
    readonly barState: BubbleBarVisualState;
    readonly detailId: (string | null);
    readonly detailPage: number;
    readonly detailTabIds: readonly string[];
    readonly estimatedRetainedCacheBytes: number;
    readonly focusStack: readonly string[];
    readonly lastWakeupMessage: (string | null);
    readonly liveWorkspaceCount: number;
    readonly mountedIds: readonly string[];
    readonly overflowOpen: boolean;
    readonly selectedWorkspaceId: (string | null);
    readonly windowMode: WorkspaceWindowMode;
    readonly workspaces: readonly BubbleSummary[];
}
export interface BubbleSummary {
    readonly artistId: string;
    readonly avatarUrl: (string | null);
    readonly backgroundLoading: boolean;
    readonly chapterCount: number;
    readonly contentId: (number | null);
    readonly customKind: (string | null);
    readonly displayTitle: string;
    readonly dormant: boolean;
    readonly itemCount: number;
    readonly kind: WorkspaceBubbleKind;
    readonly mounted: boolean;
    readonly offset: number;
    readonly ordinal: (number | null);
    readonly progress: number;
    readonly route: (string | null);
    readonly searchQuery: (string | null);
    readonly specialPanelKind: (SpecialPanelKind | null);
    readonly tab: ArtistWorkspaceTab;
    readonly workspaceId: string;
}
export interface DownloadQueueView {
    readonly summary: DownloadSummary;
    readonly tasks: readonly DownloadTask[];
}
export interface DownloadSummary {
    readonly cancelled: number;
    readonly completed: number;
    readonly failed: number;
    readonly overall_progress: number;
    readonly paused: number;
    readonly queued: number;
    readonly running: number;
    readonly total: number;
}
export interface DownloadTask {
    readonly attempt: number;
    readonly bytes_downloaded: number;
    readonly error: (string | null);
    readonly progress: number;
    readonly source: string;
    readonly status: DownloadStatus;
    readonly target_path: string;
    readonly task_id: string;
    readonly title: string;
    readonly total_bytes: (number | null);
}
export interface FeedDensityView {
    readonly aspect_mode: CardAspectMode;
    readonly card_drag_follow: boolean;
    readonly card_show_tags: boolean;
    readonly card_tag_display_mode: CardTagDisplayMode;
    readonly corner_radius_dp: number;
    readonly density_offset: number;
    readonly destination_layouts: { readonly [k: string]: FeedLayoutMode; };
    readonly grid_spacing_dp: number;
    readonly info_style: CardInfoStyle;
    readonly layout_mode: FeedLayoutMode;
    readonly masonry_horizontal_mode: boolean;
    readonly masonry_magnifier: boolean;
    readonly masonry_min_width_dp: number;
    readonly masonry_multi_image_carousel: boolean;
    readonly masonry_step_paging: boolean;
    readonly masonry_tier: DensityTier;
    readonly masonry_weighted_wall: boolean;
    readonly social_arrangement: SocialArrangement;
    readonly social_feed_min_width_dp: number;
    readonly social_horizontal_mode: boolean;
    readonly social_multi_column_threshold_dp: number;
    readonly social_step_paging: boolean;
    readonly social_tier: DensityTier;
    readonly timelines: { readonly [k: string]: TimelineConfig; };
}
export interface TimelineConfig {
    readonly axis: (TimelineAxis & string);
    readonly collapseAfter: (number | null);
    readonly enabled: boolean;
    readonly granularity: (TimelineGranularity & string);
    readonly intraSort: (TimelineIntraSort & string);
    readonly order: (TimelineOrder & string);
    readonly subGroup: (TimelineSubGroup & string);
    readonly subGroupLayout: (TimelineSubGroupLayout & string);
}
export interface ImageDetailView {
    readonly count: number;
    readonly id: string;
    readonly page: number;
    readonly preload: readonly number[];
    readonly preview?: (PreviewWindow | null);
    readonly reader_session?: (ReaderDetailSession | null);
    readonly tags: readonly string[];
}
export interface PreviewWindow {
    readonly added: readonly number[];
    readonly pending_slot?: (number | null);
    readonly request: (number | null);
}
export interface ReaderDetailSession {
    readonly bookmarked_ids: readonly string[];
    readonly detail_rotation_deg: number;
    readonly detail_zoom: number;
    readonly last_back_action: ReaderDetailBackAction;
    readonly open: boolean;
    readonly restored_viewport?: (ReaderViewportSnapshot | null);
    readonly saved_viewport?: (ReaderViewportSnapshot | null);
    readonly sidebar_expanded: boolean;
    readonly sidebar_mode: ReaderDetailSidebarMode;
}
export interface ReaderViewportSnapshot {
    readonly page_index: number;
    readonly pan_x: number;
    readonly pan_y: number;
    readonly rotation_deg: number;
    readonly total_pages: number;
    readonly zoom: number;
}
export interface LibraryGuardView {
    readonly account_id: (string | null);
    readonly bookmarked_count: number;
    readonly bookmarked_ids: readonly string[];
    readonly kept_count: number;
    readonly kept_keys: readonly string[];
    readonly muted_external_keys: readonly string[];
    readonly muted_pixiv_user_ids: readonly string[];
    readonly muted_pixiv_work_ids: readonly string[];
    readonly muted_tag_count: number;
    readonly muted_tags: readonly string[];
}
export interface NovelProgressView {
    readonly entries: readonly NovelProgressEntry[];
    readonly finished_count: number;
    readonly last_read_novel_id: (string | null);
    readonly total_tracked: number;
}
export interface NovelProgressEntry {
    readonly chapter_index: number;
    readonly char_offset: number;
    readonly finished: boolean;
    readonly novel_id: string;
    readonly progress: number;
    readonly total_chars: (number | null);
}
export interface ReactionsView {
    readonly activeSlotCount: number;
    readonly autoBookmarkOnReact: boolean;
    readonly catalog: readonly ReactionEmoji[];
    readonly lastUndo?: (ReactionUndoEntry | null);
    readonly recentArtistIds: readonly string[];
    readonly recentArtworkIds: readonly string[];
    readonly trackedSubjectCount: number;
    readonly wheelConfig: ReactionWheelConfig;
    readonly wheelConfigJson: string;
}
export interface ReactionEmoji {
    readonly builtin: boolean;
    readonly emojiId: string;
    readonly equivalentTag?: (string | null);
    readonly glyph: string;
    readonly groupKey: string;
    readonly imageRef: string;
    readonly label: string;
    readonly sortOrder: number;
    readonly updatedAt: number;
}
export interface ReactionUndoEntry {
    readonly autoExitedKeep: boolean;
    readonly previous: SubjectReactionState;
    readonly subject: ReactionSubject;
    readonly subjectKey: string;
    readonly summary: string;
    readonly token: string;
}
export interface SubjectReactionState {
    readonly emojiIds: readonly string[];
    readonly explicitKeep: boolean;
    readonly isKept: boolean;
    readonly rating?: (number | null);
    readonly subject: ReactionSubject;
    readonly subjectKey: string;
}
export interface ReactionWheelConfig {
    readonly deadzoneRadius: number;
    readonly hapticsEnabled: boolean;
    readonly innerRadius: number;
    readonly innerSlotIds: readonly string[];
    readonly longPressDelayMs: number;
    readonly outerRingOffset: number;
    readonly outerSlotIds: readonly string[];
    readonly secondRingEnabled: boolean;
    readonly showSlotLabels: boolean;
    readonly slotSize: number;
    readonly useTwitterEmojiFont: boolean;
}
export interface ReaderProgressView {
    readonly bookmarks: readonly number[];
    readonly count: (number | null);
    readonly key: string;
    readonly page: number;
}
export interface RossiDownloadView {
    readonly active_count: number;
    readonly bytes_per_sec: number;
    readonly cancelled_count: number;
    readonly completed_count: number;
    readonly effective_concurrency: number;
    readonly failed_count: number;
    readonly ordered_task_ids: readonly string[];
    readonly paused_count: number;
    readonly queued_count: number;
    readonly reader_active: boolean;
    readonly storage_summary: DownloadStorageSummary;
    readonly yielded_count: number;
}
export interface DownloadStorageSummary {
    readonly chapter_count: number;
    readonly comic_count: number;
    readonly total_bytes: number;
}
export interface PagesView {
    readonly active: (string | null);
    readonly barState: BubbleBarVisualState;
    readonly bubbles: readonly Page[];
    readonly floating: (string | null);
    readonly fullscreen: boolean;
    readonly homePosition?: (FeedPosition | null);
    readonly mounted: readonly string[];
    readonly overflowOpen: boolean;
    readonly readerActive: boolean;
    readonly readerPage: (number | null);
    readonly readerTicket: number;
    readonly readerTitle: (string | null);
    readonly tabs: readonly Page[];
}
export interface Page {
    readonly badge: PageBadge;
    readonly cover: (string | null);
    readonly detached: boolean;
    readonly id: string;
    readonly pluginId: string;
    readonly position?: (FeedPosition | null);
    readonly title: string;
}
export interface FeedPosition {
    readonly anchor?: (CardAnchor | null);
    readonly first: number;
    readonly height: number;
    readonly last: number;
    readonly width: number;
    readonly y: number;
}
export interface CardAnchor {
    readonly inset: number;
    readonly key: string;
}
export interface RossiPluginsView {
    readonly plugins: readonly PluginRegistryEntry[];
    readonly unread_subscription_count: number;
    readonly updatable_count: number;
    readonly web_login: WebLoginStatus;
}
export interface PluginRegistryEntry {
    readonly available_update_version: (string | null);
    readonly bytecode_hash: (string | null);
    readonly declared_restricted: boolean;
    readonly enabled: boolean;
    readonly name: string;
    readonly repo: string;
    readonly sort_order: number;
    readonly uuid: string;
    readonly version: string;
}
export interface RossiPolicyView {
    readonly badge_policy: ComicCardBadgePolicy;
    readonly favorite_artist_highlight_enabled: boolean;
    readonly favorite_tag_highlight_enabled: boolean;
    readonly masked_keyword_count: number;
    readonly search_history_counts: { readonly [k: string]: number; };
    readonly show_restricted_sources: boolean;
}
export interface ComicCardBadgePolicy {
    readonly download_badge_enabled: boolean;
    readonly favorite_tag_badge_enabled: boolean;
    readonly read_button_enabled: boolean;
    readonly translation_badge_enabled: boolean;
    readonly unread_indicator_enabled: boolean;
}
export interface RossiReaderEngineView {
    readonly bookKey?: (string | null);
    readonly coverAlone: boolean;
    readonly currentPage: number;
    readonly displayWidthPx: number;
    readonly doublePage: boolean;
    readonly edgeProgressRatio: number;
    readonly jumpBackCount: number;
    readonly jumpForwardCount: number;
    readonly localCopy: LocalReadCopyState;
    readonly progress: ProgressContinuityState;
    readonly progressRatio: number;
    readonly readyNeighborPages: readonly number[];
    readonly reusedReadyFrameCount: number;
    readonly revision: number;
    readonly rtl: boolean;
    readonly sessionEpoch: number;
    readonly showSliderTicks: boolean;
    readonly spread: SpreadDecision;
    readonly totalPages: number;
    readonly trackPositionPercent: number;
}
export interface LocalReadCopyState {
    readonly activeCopyPath?: (string | null);
    readonly copyEpoch: number;
    readonly enabled: boolean;
    readonly phase: LocalCopyPhase;
}
export interface ProgressContinuityState {
    readonly dirtyPage: (number | null);
    readonly exitFlushPending: boolean;
    readonly lastSavedPage: (number | null);
    readonly relayoutSuppressing: boolean;
    readonly saveInFlight: boolean;
    readonly userTurned: boolean;
}
export interface SpreadDecision {
    readonly primaryTexturePage: (number | null);
    readonly secondaryPage?: (number | null);
    readonly visibleIndices: readonly number[];
}
export interface RossiReaderSessionView {
    readonly active_book_key?: (string | null);
    readonly active_chapter_id?: (string | null);
    readonly current_page_enhancement_status: PageProcessingStatus;
    readonly current_page_index: number;
    readonly current_page_ocr_status: PageProcessingStatus;
    readonly effective_preference: GlobalReadPreference;
    readonly force_upscale: boolean;
    readonly next_book_key?: (string | null);
    readonly original_compare: boolean;
    readonly prev_book_key?: (string | null);
    readonly session_epoch: number;
    readonly video: VideoPageSessionState;
}
export interface GlobalReadPreference {
    readonly auto_trim_enabled: boolean;
    readonly colorize_enabled: boolean;
    readonly double_page_mode: boolean;
    readonly double_page_offset: boolean;
    readonly ocr_display_mode: string;
    readonly ocr_enabled: boolean;
    readonly read_mode: number;
    readonly sr_enabled: boolean;
    readonly sr_model: string;
    readonly trim_threshold: number;
}
export interface VideoPageSessionState {
    readonly active: boolean;
    readonly duration_ms: number;
    readonly muted: boolean;
    readonly page_index: number;
    readonly paused: boolean;
    readonly position_ms: number;
    readonly subtitle_track?: (string | null);
}
export interface RossiShelfView {
    readonly active_job?: (string | null);
    readonly folders: readonly ShelfFolderSummary[];
    readonly insights: HistoryInsightsBundle;
    readonly menu_scopes: readonly string[];
}
export interface ShelfFolderSummary {
    readonly folder_type: string;
    readonly item_count: number;
    readonly name: string;
    readonly sort_order: number;
    readonly sync_id: string;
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
export interface RossiSyncConfigView {
    readonly auto_sync_enabled: boolean;
    readonly backup_phase: BackupPhase;
    readonly endpoint_display: string;
    readonly last_backup_message?: (string | null);
    readonly last_merged_records: number;
    readonly last_sync_at_ms?: (number | null);
    readonly last_sync_message?: (string | null);
    readonly provider: CloudSyncProviderKind;
    readonly sync_phase: CloudSyncRunPhase;
    readonly tracked_setting_timestamps: number;
}
export interface RpcCacheView {
    readonly available: boolean;
    readonly cache_dir: string;
    readonly evictions: number;
    readonly hit_rate_bps: number;
    readonly hits_l1: number;
    readonly hits_l2: number;
    readonly l1_entries: number;
    readonly l2_bytes: number;
    readonly l2_entries: number;
    readonly last_cleared_at_ms: (number | null);
    readonly last_cleared_count: (number | null);
    readonly last_cleared_scope: (string | null);
    readonly last_error: (string | null);
    readonly misses: number;
    readonly snapshot_at_ms: (number | null);
    readonly stale_hits: number;
    readonly status: RpcCacheStatus;
    readonly writes: number;
}
export interface BoardView {
    readonly items: readonly Placement[];
    readonly redo: number;
    readonly undo: number;
}
export interface Placement {
    readonly cols: number;
    readonly customHeightDp?: (number | null);
    readonly groupId?: (string | null);
    readonly id: string;
    readonly rows: number;
    readonly visible: boolean;
    readonly [k: string]: unknown;
}
export interface XWorkspaceView {
    readonly active_dm_room_id: (string | null);
    readonly active_list_id: (string | null);
    readonly blocked_overrides: { readonly [k: string]: boolean; };
    readonly bookmarked_overrides: { readonly [k: string]: boolean; };
    readonly deleted_post_ids: readonly string[];
    readonly dm_unread: number;
    readonly followed_overrides: { readonly [k: string]: boolean; };
    readonly layout_mode: XLayoutMode;
    readonly liked_overrides: { readonly [k: string]: boolean; };
    readonly muted_overrides: { readonly [k: string]: boolean; };
    readonly nav_stack: readonly XNavEntry[];
    readonly notif_tab: XNotifTab;
    readonly notifications_unread: number;
    readonly retweeted_overrides: { readonly [k: string]: boolean; };
    readonly search_history: readonly string[];
    readonly search_mode: XSearchMode;
    readonly search_product: XSearchProduct;
}
export interface ViewDelta {
    readonly account_sync?: AccountSyncView;
    readonly active_opaque_surface_handle?: (number | null);
    readonly artist_workspace?: ArtistWorkspaceView;
    readonly bubbles?: BubbleView;
    readonly downloads?: DownloadQueueView;
    readonly feed_density?: FeedDensityView;
    readonly image_detail?: ImageDetailView;
    readonly last_host_error?: (string | null);
    readonly last_shell_ack?: (ShellBridgeAck | null);
    readonly library_guard?: LibraryGuardView;
    readonly novel_progress?: NovelProgressView;
    readonly reactions?: ReactionsView;
    readonly reader_progress?: ReaderProgressView;
    readonly rossi_download?: RossiDownloadView;
    readonly rossi_pages?: PagesView;
    readonly rossi_plugins?: RossiPluginsView;
    readonly rossi_policy?: RossiPolicyView;
    readonly rossi_reader_engine?: RossiReaderEngineView;
    readonly rossi_reader_session?: RossiReaderSessionView;
    readonly rossi_shelf?: RossiShelfView;
    readonly rossi_sync_config?: RossiSyncConfigView;
    readonly rpc_cache?: RpcCacheView;
    readonly widget_boards?: { readonly [k: string]: BoardView; };
    readonly x_workspace?: XWorkspaceView;
}
export interface DispatchResult {
    readonly changed: boolean;
    readonly effects?: readonly HostOperation[];
    readonly error?: (string | null);
    readonly ok: boolean;
    readonly revision: number;
}
export interface ExecuteResult {
    readonly command: string;
    readonly detail?: (string | null);
    readonly effects?: readonly HostOperation[];
    readonly error?: (string | null);
    readonly ok: boolean;
    readonly revision: number;
}
export interface SidebarGroupsView {
    readonly created: (string | null);
    readonly groups: readonly SidebarGroup[];
    readonly members: { readonly [k: string]: string; };
    readonly saved: string;
}
export interface SidebarGroup {
    readonly custom: boolean;
    readonly id: string;
    readonly name: string;
}
export interface SubscribeResult {
    readonly changed: boolean;
    readonly revision: number;
    readonly view_model?: (Revisioned | null);
}
