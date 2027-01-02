// Generated from Rust by tools/state-contracts. Edit the Rust contract and regenerate.
export type StateCommand = ({ readonly kind: "ping"; }
    | { readonly artwork_id: string; readonly bookmarked: boolean; readonly kind: "persist_bookmark"; }
    | { readonly kept: boolean; readonly key: string; readonly kind: "persist_keep"; }
    | { readonly account_id: string; readonly kind: "sync_account"; }
    | { readonly kind: "reset_for_test"; });
export type VenireEvent = ({ readonly domain: "bubbles"; readonly payload: BubbleEvent; }
    | { readonly domain: "account_sync"; readonly payload: AccountSyncEvent; }
    | { readonly domain: "library_guard"; readonly payload: LibraryGuardEvent; }
    | { readonly domain: "download"; readonly payload: DownloadEvent; }
    | { readonly domain: "novel_progress"; readonly payload: NovelProgressEvent; }
    | { readonly domain: "reader_progress"; readonly payload: ReaderProgressEvent; }
    | { readonly domain: "artist_workspace"; readonly payload: ArtistWorkspaceEvent; }
    | { readonly domain: "image_detail"; readonly payload: ImageDetailEvent; }
    | { readonly domain: "widget_board"; readonly payload: BoardEvent; }
    | { readonly domain: "reactions"; readonly payload: ReactionsEvent; }
    | { readonly domain: "feed_density"; readonly payload: FeedDensityEvent; }
    | { readonly domain: "rpc_cache"; readonly payload: RpcCacheEvent; }
    | { readonly domain: "rossi_policy"; readonly payload: RossiPolicyEvent; }
    | { readonly domain: "rossi_shelf"; readonly payload: RossiShelfEvent; }
    | { readonly domain: "rossi_pages"; readonly payload: PagesEvent; }
    | { readonly domain: "rossi_plugins"; readonly payload: RossiPluginsEvent; }
    | { readonly domain: "rossi_download"; readonly payload: RossiDownloadEvent; }
    | { readonly domain: "rossi_reader_session"; readonly payload: RossiReaderSessionEvent; }
    | { readonly domain: "rossi_reader_engine"; readonly payload: RossiReaderEngineEvent; }
    | { readonly domain: "rossi_sync_config"; readonly payload: RossiSyncConfigEvent; }
    | { readonly domain: "x_workspace"; readonly payload: XWorkspaceEvent; }
    | { readonly domain: "request_opaque_surface"; readonly payload: { readonly surface_key: string; }; }
    | { readonly domain: "notify_shell_toast"; readonly payload: { readonly message: string; }; }
    | { readonly domain: "host_ack"; readonly payload: { readonly ack: HostAck; readonly operation: HostOperation; }; }
    | { readonly domain: "opaque_surface_resolved"; readonly payload: { readonly handle_id?: (number | null); readonly surface_key: string; }; }
    | { readonly domain: "shell_bridge_ack"; readonly payload: { readonly ack: ShellBridgeAck; }; });
export type BubbleEvent = ({ readonly coldStart?: boolean; readonly op: "restore"; readonly retentionConfig?: WorkspaceRetentionConfig; readonly state: unknown; }
    | { readonly op: "configure"; readonly restoreOnStartup: boolean; readonly singleBubbleWindowMode: string; }
    | { readonly op: "openTagSearch"; readonly tag: string; }
    | { readonly artistId: string; readonly artistName: string; readonly avatarUrl?: string; readonly forceNew?: boolean; readonly op: "openArtist"; }
    | { readonly initialWindowMode?: (WorkspaceWindowMode | null); readonly op: "openSpecialPanel"; readonly panelKind: SpecialPanelKind; readonly singleInstance: boolean; }
    | { readonly coverUrl?: string; readonly novelTitle: string; readonly op: "openNovel"; readonly progress?: number; readonly workspaceId: string; }
    | { readonly chapterCount?: number; readonly coverUrl?: string; readonly op: "openNovelSeries"; readonly seriesId: string; readonly seriesTitle: string; }
    | { readonly item: WorkspaceBubbleItem; readonly op: "openOrFocus"; }
    | { readonly op: "selectWorkspace"; readonly workspaceId: string; }
    | { readonly op: "dismissWorkspace"; readonly workspaceId: string; }
    | { readonly op: "dismissWorkspaces"; readonly workspaceIds: readonly string[]; }
    | { readonly keepWorkspaceId: string; readonly op: "dismissOtherWorkspaces"; }
    | { readonly op: "dismissWorkspacesBefore"; readonly workspaceId: string; }
    | { readonly op: "dismissWorkspacesAfter"; readonly workspaceId: string; }
    | { readonly keepWorkspaceId?: (string | null); readonly op: "dismissDormantWorkspaces"; }
    | { readonly op: "consumeWakeupMessage"; }
    | { readonly op: "pinWorkspaceAsBubble"; readonly workspaceId: string; }
    | { readonly op: "swipeCycleWorkspace"; readonly step: number; }
    | { readonly op: "openLocalDetail"; readonly workId: string; readonly workspaceId: string; }
    | { readonly op: "closeAllLocalDetails"; readonly workspaceId: string; }
    | { readonly op: "navigateBackInWorkspace"; }
    | { readonly op: "setBarState"; readonly state: BubbleBarVisualState; }
    | { readonly mode: WorkspaceWindowMode; readonly op: "setWindowMode"; }
    | { readonly op: "toggleFloatingMode"; }
    | { readonly op: "toggleBarExpanded"; }
    | { readonly op: "toggleOverflow"; }
    | { readonly memorySnapshot?: (WorkspaceMemorySnapshot | null); readonly op: "trimUnderMemoryPressure"; }
    | { readonly estimatedBytes: number; readonly isLoading: boolean; readonly itemCount: number; readonly op: "reportWorkspaceUsage"; readonly workspaceId: string; }
    | { readonly op: "selectArtistTab"; readonly tab: ArtistWorkspaceTab; readonly workspaceId: string; }
    | { readonly next?: (number | null); readonly op: "contentPage"; readonly workspaceId: string; }
    | { readonly op: "clear"; });
export type WorkspaceWindowMode = ("collapsed" | "floating" | "fullscreen");
export type SpecialPanelKind = ("recommendedArtists" | "quickReview" | "search" | "localRanking" | "settings");
export type WorkspaceBubbleKind = ("artist" | "novel" | "novelSeries" | "manga" | "specialPanel" | "custom");
export type BubbleBarVisualState = ("stashed" | "collapsed" | "expanded");
export type ArtistWorkspaceTab = ("illusts" | "manga" | "novels" | "bookmarks");
export type AccountSyncEvent = ({ readonly activate: boolean; readonly profile: AccountProfile; readonly type: "register_account"; }
    | { readonly account_id: string; readonly type: "switch_account"; }
    | { readonly account_id: string; readonly type: "remove_account"; }
    | { readonly type: "request_sync"; }
    | { readonly status: SyncStatus; readonly type: "update_sync_status"; });
export type SyncStatus = ({ readonly kind: "idle"; }
    | { readonly kind: "syncing"; readonly progress?: (number | null); }
    | { readonly kind: "succeeded"; readonly synced_at_ms: number; }
    | { readonly kind: "failed"; readonly message: string; });
export type LibraryGuardEvent = ({ readonly kept: boolean; readonly key: string; readonly type: "set_kept"; }
    | { readonly artwork_id: string; readonly bookmarked: boolean; readonly type: "set_bookmarked"; }
    | { readonly tag: string; readonly type: "add_muted_tag"; }
    | { readonly tag: string; readonly type: "remove_muted_tag"; }
    | { readonly type: "add_muted_pixiv_user"; readonly user_id: string; }
    | { readonly type: "remove_muted_pixiv_user"; readonly user_id: string; }
    | { readonly type: "add_muted_pixiv_work"; readonly work_id: string; }
    | { readonly type: "remove_muted_pixiv_work"; readonly work_id: string; }
    | { readonly source: string; readonly type: "add_muted_external_work"; readonly work_id: string; }
    | { readonly source: string; readonly type: "remove_muted_external_work"; readonly work_id: string; }
    | { readonly account_id: string; readonly state: AccountLibraryState; readonly type: "hydrate_account_library"; });
export type DownloadEvent = ({ readonly source: string; readonly target_path: string; readonly task_id: string; readonly title: string; readonly type: "enqueue"; }
    | { readonly task_id: string; readonly type: "mark_running"; }
    | { readonly bytes_downloaded: number; readonly progress: number; readonly task_id: string; readonly total_bytes?: (number | null); readonly type: "update_progress"; }
    | { readonly task_id: string; readonly type: "pause"; }
    | { readonly task_id: string; readonly type: "resume"; }
    | { readonly bytes_downloaded?: (number | null); readonly task_id: string; readonly type: "complete"; }
    | { readonly error: string; readonly task_id: string; readonly type: "fail"; }
    | { readonly task_id: string; readonly type: "cancel"; }
    | { readonly task_id: string; readonly type: "retry"; }
    | { readonly type: "clear_finished"; });
export type NovelProgressEvent = ({ readonly chapter_index?: number; readonly char_offset?: number; readonly novel_id: string; readonly progress: number; readonly total_chars?: (number | null); readonly type: "update_progress"; }
    | { readonly novel_id: string; readonly type: "mark_finished"; }
    | { readonly novel_id: string; readonly type: "reset_progress"; });
export type ReaderProgressEvent = ({ readonly action: "open"; readonly count?: (number | null); readonly key: string; readonly preview?: (DetailPreviewSelection | null); readonly requested?: (number | null); readonly restored?: (string | null); }
    | { readonly action: "page"; readonly key: string; readonly page: number; }
    | { readonly action: "toggle_bookmark"; readonly key: string; readonly page: number; });
export type ArtistWorkspaceEvent = ({ readonly artist_id: string; readonly display_name: string; readonly source_id: string; readonly type: "open_artist"; }
    | { readonly tab: ArtistWorkspaceTab; readonly type: "select_tab"; }
    | { readonly tag?: (string | null); readonly type: "set_tag_filter"; }
    | { readonly artist_id: string; readonly following: boolean; readonly source_id: string; readonly type: "set_follow"; }
    | { readonly type: "close_artist"; });
export type ImageDetailEvent = ({ readonly count: number; readonly id: string; readonly op: "open"; }
    | { readonly count: number; readonly op: "resize"; }
    | { readonly index: number; readonly op: "select"; }
    | { readonly op: "toggle_tag"; readonly tag: string; }
    | { readonly initial_page?: (number | null); readonly limit: number; readonly op: "preview_start"; }
    | { readonly ended: boolean; readonly keys: readonly string[]; readonly op: "preview_batch"; readonly page: number; readonly pages: number; readonly request: number; }
    | { readonly bookmarked?: boolean; readonly id: string; readonly op: "reader_open"; readonly viewport: ReaderViewportSnapshot; }
    | { readonly op: "reader_transform"; readonly rotation_deg?: (number | null); readonly zoom?: (number | null); }
    | { readonly expanded?: (boolean | null); readonly mode?: (ReaderDetailSidebarMode | null); readonly op: "reader_sidebar"; }
    | { readonly image_id: string; readonly op: "reader_toggle_bookmark"; }
    | { readonly op: "reader_jump_to_page"; readonly page_index: number; }
    | { readonly collapse_before_close?: boolean; readonly is_mobile: boolean; readonly op: "reader_back"; }
    | { readonly op: "reader_close"; }
    | { readonly op: "close"; });
export type ReaderDetailSidebarMode = ("docked_left" | "docked_right" | "floating_center" | "full_floating");
export type BoardEvent = ({ readonly key: string; } & BoardEvent1);
export type BoardEvent1 = ({ readonly gesture: Gesture; readonly op: "gesture"; }
    | { readonly defaults: readonly Placement[]; readonly op: "open"; readonly saved?: (readonly Placement[] | null); }
    | { readonly columns: number; readonly id: string; readonly op: "cycle"; readonly spans?: (readonly (readonly [
    number,
    number
])[] | null); }
    | { readonly item: Placement; readonly op: "update"; }
    | { readonly item: Placement; readonly op: "add"; }
    | { readonly delta: number; readonly id: string; readonly op: "move"; }
    | { readonly id: string; readonly op: "drop"; readonly target: string; }
    | { readonly id: string; readonly op: "stack"; readonly target: string; }
    | { readonly id: string; readonly op: "unstack"; }
    | { readonly id: string; readonly op: "remove"; }
    | { readonly id: string; readonly op: "restore"; }
    | { readonly op: "shuffle"; readonly seed: number; readonly tokens: readonly string[]; }
    | { readonly op: "undo"; }
    | { readonly op: "redo"; }
    | { readonly op: "reset"; });
export type ReactionsEvent = ({ readonly type: "reset_subjects"; }
    | { readonly failed: boolean; readonly local_token: string; readonly type: "acknowledge_mutation"; readonly undo_token?: (string | null); }
    | { readonly auto_bookmark_on_react: boolean; readonly raw_wheel_json: string; readonly type: "hydrate_config"; }
    | { readonly items: readonly ReactionEmoji[]; readonly type: "hydrate_catalog"; }
    | { readonly state: SubjectReactionState; readonly type: "hydrate_subject_state"; }
    | { readonly emoji_ids: readonly string[]; readonly subject: ReactionSubject; readonly type: "hydrate_recent"; }
    | { readonly config: ReactionWheelConfig; readonly type: "update_wheel_config"; }
    | { readonly enabled: boolean; readonly option: string; readonly type: "set_wheel_option"; }
    | { readonly count: number; readonly is_outer: boolean; readonly type: "set_ring_slot_count"; }
    | { readonly emoji_id: string; readonly index: number; readonly is_outer: boolean; readonly type: "assign_ring_slot"; }
    | { readonly deadzone_radius?: (number | null); readonly inner_radius?: (number | null); readonly long_press_delay_ms?: (number | null); readonly outer_ring_offset?: (number | null); readonly slot_size?: (number | null); readonly type: "set_wheel_geometry"; }
    | { readonly type: "reset_wheel_config"; }
    | { readonly enabled: boolean; readonly type: "set_auto_bookmark_on_react"; }
    | { readonly emoji_id: string; readonly subject: ReactionSubject; readonly subject_key: string; readonly type: "toggle_reaction"; }
    | { readonly rating?: (number | null); readonly subject: ReactionSubject; readonly subject_key: string; readonly type: "set_rating"; }
    | { readonly kept: boolean; readonly subject_key: string; readonly type: "toggle_explicit_keep"; }
    | { readonly emoji_id?: (string | null); readonly equivalent_tag?: (string | null); readonly glyph: string; readonly group_key: string; readonly image_ref: string; readonly label: string; readonly sort_order?: (number | null); readonly type: "upsert_custom_emoji"; }
    | { readonly emoji_id: string; readonly type: "delete_custom_emoji"; }
    | { readonly ordered_ids: readonly string[]; readonly type: "reorder_catalog"; }
    | { readonly type: "undo_last"; });
export type ReactionSubject = ("artwork" | "artist");
export type FeedDensityEvent = ({ readonly settings: FeedDensityHydration; readonly type: "hydrate"; }
    | { readonly destination?: (string | null); readonly mode: FeedLayoutMode; readonly type: "set_layout_mode"; }
    | { readonly destination?: (string | null); readonly type: "toggle_layout_mode"; }
    | { readonly type: "set_masonry_min_width_dp"; readonly width_dp: number; }
    | { readonly spacing_dp: number; readonly type: "set_grid_spacing_dp"; }
    | { readonly radius_dp: number; readonly type: "set_corner_radius_dp"; }
    | { readonly offset: number; readonly type: "set_density_offset"; }
    | { readonly mode: CardAspectMode; readonly type: "set_aspect_mode"; }
    | { readonly style: CardInfoStyle; readonly type: "set_info_style"; }
    | { readonly enabled: boolean; readonly type: "set_masonry_multi_image_carousel"; }
    | { readonly enabled: boolean; readonly type: "set_card_drag_follow"; }
    | { readonly enabled: boolean; readonly type: "set_masonry_horizontal_mode"; }
    | { readonly enabled: boolean; readonly type: "set_masonry_magnifier"; }
    | { readonly enabled: boolean; readonly type: "set_masonry_step_paging"; }
    | { readonly enabled: boolean; readonly type: "set_masonry_weighted_wall"; }
    | { readonly type: "set_social_feed_min_width_dp"; readonly width_dp: number; }
    | { readonly threshold_dp: number; readonly type: "set_social_multi_column_threshold_dp"; }
    | { readonly arrangement: SocialArrangement; readonly type: "set_social_arrangement"; }
    | { readonly enabled: boolean; readonly type: "set_social_horizontal_mode"; }
    | { readonly enabled: boolean; readonly type: "set_social_step_paging"; }
    | { readonly mode: CardTagDisplayMode; readonly type: "set_card_tag_display_mode"; }
    | { readonly config: TimelineConfig; readonly destination: string; readonly type: "set_timeline_config"; }
    | { readonly destination: string; readonly preset: TimelinePreset; readonly type: "apply_timeline_preset"; }
    | { readonly destination?: (string | null); readonly reset_timeline?: boolean; readonly type: "reset"; });
export type TimelineAxis = ("publishedAt" | "bookmarkedAt" | "ingestedAt");
export type TimelineGranularity = ("smartRelative" | "day" | "week" | "month" | "quarter" | "year" | "burst");
export type TimelineIntraSort = ("preserveOrder" | "timeDesc" | "timeAsc" | "popularityDesc");
export type TimelineOrder = ("descending" | "ascending");
export type TimelineSubGroup = ("none" | "artist" | "source" | "mediaKind" | "series");
export type TimelineSubGroupLayout = ("inheritFeed" | "horizontalSwimlane");
export type FeedLayoutMode = ("masonry" | "stream");
export type CardAspectMode = ("masonry" | "square" | "portrait" | "landscape");
export type CardInfoStyle = ("overlay" | "below" | "minimal");
export type SocialArrangement = ("single" | "double" | "merged");
export type CardTagDisplayMode = ("off" | "favorites_only" | "all");
export type TimelinePreset = ("off" | "dailyFollow" | "artistChronicle" | "monthlyHighlights");
export type RpcCacheEvent = ({ readonly type: "request_refresh"; }
    | { readonly stats: RpcCacheStatsPayload; readonly type: "apply_stats"; }
    | { readonly scope_prefix?: (string | null); readonly type: "request_clear"; }
    | { readonly cleared_at_ms: number; readonly removed_entries?: number; readonly scope_prefix?: (string | null); readonly type: "clear_succeeded"; }
    | { readonly message: string; readonly type: "clear_failed"; }
    | { readonly message: string; readonly type: "mark_unavailable"; });
export type RossiPolicyEvent = ({ readonly op: "hydrate_from_settings"; readonly settings_json: unknown; }
    | { readonly op: "set_badge_policy"; readonly policy: ComicCardBadgePolicy; }
    | { readonly op: "set_show_restricted_sources"; readonly show: boolean; }
    | { readonly keywords: readonly string[]; readonly op: "set_masked_keywords"; }
    | { readonly keywords: readonly string[]; readonly op: "set_extra_translated_keywords"; }
    | { readonly keyword: string; readonly op: "record_search_history"; readonly plugin_id: string; }
    | { readonly op: "clear_search_history"; readonly plugin_id: string; });
export type RossiShelfEvent = ({ readonly folders: readonly ShelfFolderSummary[]; readonly op: "hydrate_folders"; }
    | { readonly folder_type: string; readonly name: string; readonly op: "create_folder"; readonly sync_id: string; }
    | { readonly name: string; readonly op: "rename_folder"; readonly sync_id: string; }
    | { readonly op: "delete_folder"; readonly sync_id: string; }
    | { readonly comic_unique_key: string; readonly folder_sync_id: string; readonly folder_type: string; readonly op: "link_comic_to_folder"; }
    | { readonly comic_unique_key: string; readonly folder_sync_id: string; readonly op: "unlink_comic_from_folder"; }
    | { readonly layout: ContextMenuScopeLayout; readonly op: "set_context_menu_layout"; readonly scope: string; }
    | { readonly events: readonly HistoryInsightEvent[]; readonly op: "update_insights"; readonly today_day_number: number; }
    | { readonly op: "request_local_import"; readonly paths: readonly string[]; }
    | { readonly destination_path: string; readonly format: string; readonly op: "request_comic_export"; readonly unique_key: string; }
    | { readonly author: string; readonly op: "save_comic_metadata_edit"; readonly tags: readonly string[]; readonly title: string; readonly unique_key: string; });
export type ContextMenuPin = ("none" | "top" | "bottom");
export type ContextMenuVisibility = ("normal" | "collapsed" | "hidden");
export type PagesEvent = ({ readonly op: "open"; readonly pluginId: string; readonly route: Destination; readonly title: string; }
    | { readonly id: string; readonly op: "select"; }
    | { readonly op: "cycleTabs"; readonly step: number; }
    | { readonly id: string; readonly op: "checkpoint"; readonly position: FeedPosition; }
    | { readonly op: "beginReading"; }
    | { readonly op: "startReader"; readonly ticket: number; readonly title: string; }
    | { readonly op: "suspendReader"; readonly page?: (number | null); }
    | { readonly op: "resumeReader"; }
    | { readonly op: "home"; }
    | { readonly op: "back"; }
    | { readonly id: string; readonly op: "close"; }
    | { readonly id: string; readonly op: "closeOthers"; }
    | { readonly after: boolean; readonly id: string; readonly op: "move"; readonly target: string; }
    | { readonly id: string; readonly op: "detach"; }
    | { readonly id: string; readonly op: "dock"; }
    | { readonly op: "collapse"; }
    | { readonly op: "toggleSize"; }
    | { readonly event: BubbleEvent; readonly op: "bubble"; }
    | { readonly id: string; readonly op: "cover"; readonly url: string; }
    | { readonly id: string; readonly op: "rename"; readonly title: string; }
    | { readonly enabled: readonly string[]; readonly op: "reconcile"; });
export type Destination = ({ readonly kind: "manage"; }
    | { readonly kind: "settings"; }
    | { readonly kind: "web"; readonly url: string; }
    | { readonly comicId: string; readonly cover?: { readonly [k: string]: unknown; }; readonly externArgs?: { readonly [k: string]: unknown; }; readonly kind: "comic"; }
    | { readonly kind: "bundle"; readonly tabId?: (string | null); }
    | { readonly action: unknown; readonly kind: "shortcut"; }
    | { readonly externArgs?: { readonly [k: string]: unknown; }; readonly keyword: string; readonly kind: "search"; });
export type RossiPluginsEvent = ({ readonly op: "hydrate_registry"; readonly plugins: readonly PluginRegistryEntry[]; }
    | { readonly items: readonly CloudPluginCatalogItem[]; readonly op: "apply_cloud_catalog"; }
    | { readonly enabled: boolean; readonly op: "set_plugin_enabled"; readonly uuid: string; }
    | { readonly op: "reorder_plugins"; readonly uuids: readonly string[]; }
    | { readonly op: "invalidate_bytecode_cache"; readonly uuid: string; }
    | { readonly fields: readonly DynamicFilterField[]; readonly op: "set_scene_filters"; readonly scene_key: string; }
    | { readonly op: "hydrate_subscriptions"; readonly subscriptions: readonly SearchSubscriptionRecord[]; }
    | { readonly first_chapter_count?: (number | null); readonly first_comic?: (SubscriptionFirstComic | null); readonly now_ms: number; readonly op: "apply_subscription_check"; readonly unique_key: string; }
    | { readonly now_ms: number; readonly op: "mark_subscription_read"; readonly unique_key: string; }
    | { readonly login_url: string; readonly op: "request_web_login"; readonly plugin_id: string; }
    | { readonly cookies_json: string; readonly op: "complete_web_login"; readonly plugin_id: string; }
    | { readonly message: string; readonly op: "fail_web_login"; readonly plugin_id: string; });
export type RossiDownloadEvent = ({ readonly chapter_ids: readonly string[]; readonly comic_id: string; readonly op: "enqueue"; readonly pinned: boolean; readonly source: string; readonly task_id: string; readonly title: string; }
    | { readonly max_concurrent: number; readonly op: "set_concurrency_limit"; }
    | { readonly active: boolean; readonly op: "set_reader_active"; }
    | { readonly op: "set_task_pinned"; readonly pinned: boolean; readonly task_id: string; }
    | { readonly op: "set_task_priority"; readonly priority: number; readonly task_id: string; }
    | { readonly op: "pause_task"; readonly task_id: string; }
    | { readonly op: "resume_task"; readonly task_id: string; }
    | { readonly op: "retry_task"; readonly task_id: string; }
    | { readonly op: "cancel_task"; readonly task_id: string; }
    | { readonly op: "clear_finished"; }
    | { readonly op: "pause_all"; }
    | { readonly op: "resume_all"; }
    | { readonly bytes_per_sec: number; readonly completed_pages: number; readonly op: "update_progress"; readonly task_id: string; readonly total_pages: number; }
    | { readonly op: "complete_task"; readonly task_id: string; }
    | { readonly error: string; readonly op: "fail_task"; readonly task_id: string; }
    | { readonly comic_id: string; readonly op: "delete_downloaded_comic"; readonly source: string; }
    | { readonly op: "update_storage_summary"; readonly summary: DownloadStorageSummary; });
export type RossiReaderSessionEvent = ({ readonly chapter_id: string; readonly op: "open_book"; readonly page_index: number; readonly shelf_context_keys: readonly string[]; readonly unique_key: string; }
    | { readonly op: "turn_page"; readonly page_index: number; }
    | { readonly op: "close_book"; }
    | { readonly op: "set_global_preference"; readonly preference: GlobalReadPreference; }
    | { readonly op: "set_book_preference_override"; readonly overrides: ComicReadPreferenceOverride; readonly unique_key: string; }
    | { readonly epoch: number; readonly op: "set_ocr_page_status"; readonly page_index: number; readonly status: PageProcessingStatus; }
    | { readonly epoch: number; readonly op: "set_enhancement_page_status"; readonly page_index: number; readonly status: PageProcessingStatus; }
    | { readonly enabled: boolean; readonly op: "toggle_original_compare"; }
    | { readonly enabled: boolean; readonly op: "set_force_upscale"; }
    | { readonly op: "update_video_state"; readonly video: VideoPageSessionState; });
export type PageProcessingStatus = ("idle" | "queued" | "running" | "ready" | "failed");
export type RossiReaderEngineEvent = ({ readonly book_key: string; readonly cover_alone?: boolean; readonly display_width_px?: number; readonly double_page?: boolean; readonly initial_page: number; readonly op: "open_book"; readonly rtl?: boolean; readonly total_pages: number; }
    | { readonly op: "reader_ready"; readonly restored_page?: (number | null); }
    | { readonly delta: number; readonly op: "turn_page"; }
    | { readonly op: "go_to_page"; readonly page_index: number; }
    | { readonly op: "jump_back"; }
    | { readonly op: "jump_forward"; }
    | { readonly cover_alone: boolean; readonly display_width_px: number; readonly double_page: boolean; readonly op: "set_layout_options"; readonly rtl: boolean; }
    | { readonly op: "begin_neighbor_prefetch"; readonly page_index: number; readonly target_width_px: number; }
    | { readonly book_key: string; readonly epoch: number; readonly op: "complete_neighbor_prefetch"; readonly page_index: number; readonly target_width_px: number; }
    | { readonly op: "update_neighbor_real_width"; readonly page_index: number; readonly required_width_px: number; }
    | { readonly op: "begin_relayout"; readonly remapped_page: number; }
    | { readonly op: "end_relayout"; }
    | { readonly op: "report_viewport_page"; readonly page_index: number; }
    | { readonly op: "begin_progress_save"; }
    | { readonly op: "complete_progress_save"; readonly saved_page: number; }
    | { readonly enabled: boolean; readonly op: "set_local_copy_enabled"; }
    | { readonly copy_epoch: number; readonly copy_path: string; readonly op: "complete_local_copy"; }
    | { readonly copy_epoch: number; readonly op: "fail_local_copy"; }
    | { readonly op: "close_book"; });
export type RossiSyncConfigEvent = ({ readonly auto_sync_enabled: boolean; readonly endpoint_display: string; readonly op: "configure_redacted_provider"; readonly provider: CloudSyncProviderKind; }
    | { readonly mode: string; readonly op: "trigger_cloud_sync"; }
    | { readonly completed_at_ms: number; readonly merged_records: number; readonly message: string; readonly ok: boolean; readonly op: "finish_cloud_sync"; }
    | { readonly destination_path: string; readonly op: "request_backup_export"; }
    | { readonly archive_path: string; readonly op: "request_backup_restore"; }
    | { readonly message: string; readonly ok: boolean; readonly op: "finish_backup"; }
    | { readonly op: "record_setting_field_timestamp"; readonly path: string; readonly updated_at_ms: number; });
export type CloudSyncProviderKind = ("none" | "web_dav" | "s3");
export type XWorkspaceEvent = ({ readonly mode: XLayoutMode; readonly type: "set_layout_mode"; }
    | { readonly mode: XSearchMode; readonly type: "set_search_mode"; }
    | { readonly product: XSearchProduct; readonly type: "set_search_product"; }
    | { readonly query: string; readonly type: "add_search_history"; }
    | { readonly query: string; readonly type: "remove_search_history"; }
    | { readonly type: "clear_search_history"; }
    | { readonly tab: XNotifTab; readonly type: "set_notif_tab"; }
    | { readonly dm_unread: number; readonly notifications_unread: number; readonly type: "set_badge_counts"; }
    | { readonly list_id?: (string | null); readonly type: "set_active_list"; }
    | { readonly room_id?: (string | null); readonly type: "set_active_dm_room"; }
    | { readonly entry: XNavEntry; readonly type: "push_overlay"; }
    | { readonly tab: string; readonly type: "set_profile_tab"; }
    | { readonly sort: XReplySort; readonly type: "set_reply_sort"; }
    | { readonly type: "pop_overlay"; }
    | { readonly type: "clear_overlays"; }
    | { readonly active: boolean; readonly kind: XPostReactionKind; readonly post_id: string; readonly type: "set_post_reaction"; }
    | { readonly active: boolean; readonly kind: XUserRelationKind; readonly type: "set_user_relation"; readonly user_id: string; }
    | { readonly post_id: string; readonly type: "mark_post_deleted"; }
    | { readonly type: "reset_session"; });
export type XLayoutMode = ("stream" | "masonry");
export type XSearchMode = ("posts" | "users" | "timeline");
export type XSearchProduct = ("top" | "latest" | "media");
export type XNotifTab = ("all" | "mentions");
export type XNavEntry = ({ readonly active_tab: string; readonly display_name: string; readonly handle: string; readonly kind: "profile"; readonly user_id: string; }
    | { readonly kind: "post_detail"; readonly post_id: string; readonly reply_sort: XReplySort; }
    | { readonly kind: "article"; readonly post_id: string; readonly title: string; });
export type XReplySort = ("relevance" | "latest" | "likes");
export type XPostReactionKind = ("like" | "retweet" | "bookmark");
export type XUserRelationKind = ("follow" | "mute" | "block");
export type HostAck = ({ readonly status: "ok"; }
    | { readonly message: string; readonly status: "failed"; }
    | { readonly status: "delegated"; });
export type HostOperation = ({ readonly op: "persist_bubbles"; readonly state?: unknown; }
    | { readonly account_id: string; readonly kept: boolean; readonly key: string; readonly op: "persist_keep_state"; }
    | { readonly account_id: string; readonly artwork_id: string; readonly bookmarked: boolean; readonly op: "persist_bookmark_state"; }
    | { readonly account_id: string; readonly muted_external_keys: readonly string[]; readonly muted_pixiv_user_ids: readonly string[]; readonly muted_pixiv_work_ids: readonly string[]; readonly muted_tags: readonly string[]; readonly op: "persist_mute_rules"; }
    | { readonly op: "schedule_download"; readonly source: string; readonly target_path: string; readonly task_id: string; }
    | { readonly op: "pause_download"; readonly task_id: string; }
    | { readonly op: "cancel_download"; readonly task_id: string; }
    | { readonly bytes_downloaded?: (number | null); readonly op: "complete_download"; readonly task_id: string; }
    | { readonly error: string; readonly op: "fail_download"; readonly task_id: string; }
    | { readonly op: "clear_finished_downloads"; }
    | { readonly account_id: string; readonly op: "trigger_sync"; }
    | { readonly chapter_index: number; readonly char_offset: number; readonly finished: boolean; readonly novel_id: string; readonly op: "persist_novel_progress"; readonly progress_bps: number; }
    | { readonly artist_id: string; readonly following: boolean; readonly op: "persist_artist_follow"; readonly source_id: string; }
    | { readonly masked_keywords: readonly string[]; readonly op: "persist_rossi_policy_settings"; readonly show_restricted_sources: boolean; }
    | { readonly keyword?: (string | null); readonly op: "persist_rossi_search_history"; readonly plugin_id: string; }
    | { readonly folder_op: string; readonly folder_type?: (string | null); readonly name?: (string | null); readonly op: "persist_rossi_folder_op"; readonly sync_id: string; }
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
    | { readonly is_kept: boolean; readonly op: "persist_reaction_rating"; readonly rating_tenths?: (number | null); readonly subject: string; readonly subject_key: string; }
    | { readonly emoji_id: string; readonly equivalent_tag?: (string | null); readonly glyph: string; readonly group_key: string; readonly image_ref: string; readonly label: string; readonly op: "persist_custom_reaction_emoji"; readonly sort_order: number; }
    | { readonly emoji_id: string; readonly op: "delete_custom_reaction_emoji"; }
    | { readonly op: "reorder_reaction_catalog"; readonly ordered_ids: readonly string[]; }
    | { readonly op: "undo_reaction"; readonly token: string; }
    | { readonly entries: { readonly [k: string]: unknown; }; readonly op: "persist_feed_density_settings"; }
    | { readonly config_json: string; readonly destination: string; readonly op: "persist_feed_timeline_config"; }
    | { readonly op: "refresh_rpc_cache_stats"; }
    | { readonly op: "clear_rpc_cache"; readonly scope_prefix?: (string | null); });
export type ShellBridgeAck = ({ readonly status: "delivered"; }
    | { readonly status: "dismissed"; });
export type SidebarGroupEdit = ({ readonly name: string; readonly op: "create"; }
    | { readonly group: string; readonly name: string; readonly op: "rename"; }
    | { readonly entry: string; readonly group: string; readonly op: "assign"; }
    | { readonly group: string; readonly op: "remove"; }
    | { readonly op: "reset"; });
export interface Inputs {
    readonly command: StateCommand;
    readonly event: VenireEvent;
    readonly sidebar_groups: SidebarGroupsRequest;
}
export interface WorkspaceRetentionConfig {
    readonly criticalMemoryTargetLiveCount?: number;
    readonly criticalMemoryUsageRatio?: number;
    readonly highMemoryTargetLiveCount?: number;
    readonly highMemoryUsageRatio?: number;
    readonly maxLiveWorkspaces?: number;
    readonly maxRetainedCacheBytes?: number;
}
export interface WorkspaceBubbleItem {
    readonly artistId?: string;
    readonly avatarUrl?: (string | null);
    readonly backgroundLoading?: boolean;
    readonly chapterCount?: number;
    readonly customKind?: (string | null);
    readonly displayTitle: string;
    readonly dormant?: boolean;
    readonly itemCount?: number;
    readonly kind: WorkspaceBubbleKind;
    readonly lastUsedAt?: number;
    readonly localDetailStack?: readonly string[];
    readonly metadata?: { readonly [k: string]: string; };
    readonly pinnedAsBubble?: boolean;
    readonly preferredWindowMode?: (WorkspaceWindowMode & string);
    readonly progress?: number;
    readonly specialPanelKind?: (SpecialPanelKind | null);
    readonly workspaceId: string;
}
export interface WorkspaceMemorySnapshot {
    readonly maxBytes: number;
    readonly usedBytes: number;
}
export interface AccountProfile {
    readonly account_id: string;
    readonly display_name: string;
    readonly provider: string;
}
export interface AccountLibraryState {
    readonly bookmarked_ids: readonly string[];
    readonly kept_keys: readonly string[];
    readonly muted_external_keys: readonly string[];
    readonly muted_pixiv_user_ids: readonly string[];
    readonly muted_pixiv_work_ids: readonly string[];
    readonly muted_tags: readonly string[];
}
export interface DetailPreviewSelection {
    readonly chapters: number;
    readonly covers: number;
    readonly declared: number;
    readonly slot: number;
    readonly slots: number;
}
export interface ReaderViewportSnapshot {
    readonly page_index: number;
    readonly pan_x: number;
    readonly pan_y: number;
    readonly rotation_deg: number;
    readonly total_pages: number;
    readonly zoom: number;
}
export interface Gesture {
    readonly columns: number;
    readonly dx: number;
    readonly dy: number;
    readonly frames: readonly Frame[];
    readonly id: string;
    readonly pitch: number;
    readonly resize: boolean;
}
export interface Frame {
    readonly contentHeight: number;
    readonly height: number;
    readonly id: string;
    readonly left: number;
    readonly top: number;
    readonly width: number;
}
export interface Placement {
    readonly cols?: number;
    readonly customHeightDp?: (number | null);
    readonly groupId?: (string | null);
    readonly id: string;
    readonly rows?: number;
    readonly visible?: boolean;
    readonly [k: string]: unknown;
}
export interface ReactionEmoji {
    readonly builtin?: boolean;
    readonly emojiId: string;
    readonly equivalentTag?: (string | null);
    readonly glyph: string;
    readonly groupKey: string;
    readonly imageRef?: string;
    readonly label: string;
    readonly sortOrder?: number;
    readonly updatedAt?: number;
}
export interface SubjectReactionState {
    readonly emojiIds?: readonly string[];
    readonly explicitKeep?: boolean;
    readonly isKept?: boolean;
    readonly rating?: (number | null);
    readonly subject: ReactionSubject;
    readonly subjectKey: string;
}
export interface ReactionWheelConfig {
    readonly deadzoneRadius?: number;
    readonly hapticsEnabled?: boolean;
    readonly innerRadius?: number;
    readonly innerSlotIds?: readonly string[];
    readonly longPressDelayMs?: number;
    readonly outerRingOffset?: number;
    readonly outerSlotIds?: readonly string[];
    readonly secondRingEnabled?: boolean;
    readonly showSlotLabels?: boolean;
    readonly slotSize?: number;
    readonly useTwitterEmojiFont?: boolean;
}
export interface FeedDensityHydration {
    readonly aspect_mode?: (string | null);
    readonly card_drag_follow?: (boolean | null);
    readonly card_show_tags?: (boolean | null);
    readonly card_tag_display_mode?: (string | null);
    readonly corner_radius_dp?: (number | null);
    readonly density_offset?: (number | null);
    readonly destination_layouts?: ({ readonly [k: string]: string; } | null);
    readonly grid_spacing_dp?: (number | null);
    readonly info_style?: (string | null);
    readonly layout_mode?: (string | null);
    readonly masonry_horizontal_mode?: (boolean | null);
    readonly masonry_magnifier?: (boolean | null);
    readonly masonry_min_width_dp?: (number | null);
    readonly masonry_multi_image_carousel?: (boolean | null);
    readonly masonry_step_paging?: (boolean | null);
    readonly masonry_weighted_wall?: (boolean | null);
    readonly merge_single_image_posts?: (boolean | null);
    readonly social_feed_min_width_dp?: (number | null);
    readonly social_horizontal_mode?: (boolean | null);
    readonly social_multi_column_threshold_dp?: (number | null);
    readonly social_post_column_mode?: (string | null);
    readonly social_step_paging?: (boolean | null);
    readonly timelines?: ({ readonly [k: string]: TimelineConfig; } | null);
}
export interface TimelineConfig {
    readonly axis?: (TimelineAxis & string);
    readonly collapseAfter?: (number | null);
    readonly enabled: boolean;
    readonly granularity?: (TimelineGranularity & string);
    readonly intraSort?: (TimelineIntraSort & string);
    readonly order?: (TimelineOrder & string);
    readonly subGroup?: (TimelineSubGroup & string);
    readonly subGroupLayout?: (TimelineSubGroupLayout & string);
}
export interface RpcCacheStatsPayload {
    readonly available?: boolean;
    readonly cache_dir?: string;
    readonly evictions?: number;
    readonly hits_l1?: number;
    readonly hits_l2?: number;
    readonly l1_entries?: number;
    readonly l2_bytes?: number;
    readonly l2_entries?: number;
    readonly misses?: number;
    readonly snapshot_at_ms?: (number | null);
    readonly stale_hits?: number;
    readonly writes?: number;
}
export interface ComicCardBadgePolicy {
    readonly download_badge_enabled?: boolean;
    readonly favorite_tag_badge_enabled?: boolean;
    readonly read_button_enabled?: boolean;
    readonly translation_badge_enabled?: boolean;
    readonly unread_indicator_enabled?: boolean;
}
export interface ShelfFolderSummary {
    readonly folder_type: string;
    readonly item_count: number;
    readonly name: string;
    readonly sort_order: number;
    readonly sync_id: string;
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
export interface PluginRegistryEntry {
    readonly available_update_version?: (string | null);
    readonly bytecode_hash?: (string | null);
    readonly declared_restricted: boolean;
    readonly enabled: boolean;
    readonly name: string;
    readonly repo?: string;
    readonly sort_order: number;
    readonly uuid: string;
    readonly version: string;
}
export interface CloudPluginCatalogItem {
    readonly channel: string;
    readonly uuid: string;
    readonly version: string;
}
export interface DynamicFilterField {
    readonly field_type: string;
    readonly key: string;
    readonly label: string;
    readonly value?: { readonly [k: string]: unknown; };
}
export interface SearchSubscriptionRecord {
    readonly deleted: boolean;
    readonly detected_first_chapter_count: number;
    readonly detected_first_comic_id: string;
    readonly detected_first_comic_title: string;
    readonly has_update: boolean;
    readonly keyword: string;
    readonly last_check_failed: boolean;
    readonly last_first_chapter_count: number;
    readonly last_first_comic_id: string;
    readonly last_first_comic_title: string;
    readonly plugin_id: string;
    readonly unique_key: string;
    readonly update_time_ms: number;
    readonly updated_at_ms: number;
}
export interface SubscriptionFirstComic {
    readonly id: string;
    readonly title: string;
}
export interface DownloadStorageSummary {
    readonly chapter_count: number;
    readonly comic_count: number;
    readonly total_bytes: number;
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
export interface ComicReadPreferenceOverride {
    readonly auto_trim_enabled?: (boolean | null);
    readonly colorize_enabled?: (boolean | null);
    readonly double_page_mode?: (boolean | null);
    readonly double_page_offset?: (boolean | null);
    readonly ocr_display_mode?: (string | null);
    readonly ocr_enabled?: (boolean | null);
    readonly read_mode?: (number | null);
    readonly sr_enabled?: (boolean | null);
    readonly sr_model?: (string | null);
    readonly trim_threshold?: (number | null);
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
export interface SidebarGroupsRequest {
    readonly defaults: { readonly [k: string]: string; };
    readonly edit?: (SidebarGroupEdit | null);
    readonly saved: string;
}
