# rust 原版文件入口

| 原版文件 | 功能名、动作文案或声明（节选） | 交互信号（节选） | Flutter 线索来源 |
|---|---|---|---|
| [api.rs](../../../../vendor/ptilo/rust/bindings/ptilo-frb/src/api.rs) | facade, init_ptilo_frb, ptilo_frb_dispatch_json, ptilo_frb_ping, ptilo_frb_recognize_gesture_json, ptilo_frb_secondary_filter_json | — | 未建立映射 |
| [lib.rs](../../../../vendor/ptilo/rust/bindings/ptilo-frb/src/lib.rs) | 见文件 | — | 未建立映射 |
| [ptilo_uniffi.android.kt](../../../../vendor/ptilo/rust/bindings/ptilo-uniffi/generated/androidMain/kotlin/org/ptilo/bindings/rust/ptilo_uniffi.android.kt) | ByteBuffer, RustBufferHelper, RustBufferStruct, ByValue, ByReference, ForeignBytesStruct | — | 未建立映射 |
| [ptilo_uniffi.common.kt](../../../../vendor/ptilo/rust/bindings/ptilo-uniffi/generated/commonMain/kotlin/org/ptilo/bindings/rust/ptilo_uniffi.common.kt) | InternalException, Disposable, NoPointer, destroy, close, use | — | 未建立映射 |
| [ptilo_uniffi.jvm.kt](../../../../vendor/ptilo/rust/bindings/ptilo-uniffi/generated/jvmMain/kotlin/org/ptilo/bindings/rust/ptilo_uniffi.jvm.kt) | ByteBuffer, RustBufferHelper, RustBufferStruct, ByValue, ByReference, ForeignBytesStruct | — | 未建立映射 |
| [android_tls.rs](../../../../vendor/ptilo/rust/bindings/ptilo-uniffi/src/android_tls.rs) | initializePlatformVerifier | — | 未建立映射 |
| [lib.rs](../../../../vendor/ptilo/rust/bindings/ptilo-uniffi/src/lib.rs) | facade, ptilo_uniffi_ping, ptilo_uniffi_dispatch_json, ptilo_uniffi_recognize_gesture_json, ptilo_uniffi_inspect_sqlite_json, ptilo_uniffi_c_dispatch_json | — | 未建立映射 |
| [lib.rs](../../../../vendor/ptilo/rust/crates/ptilo-contracts/src/lib.rs) | default_response_type, default_event_type, new, bridge_event_serializes_v1_1_shape, legacy_bridge_response_without_type_still_deserializes | — | 未建立映射 |
| [lib.rs](../../../../vendor/ptilo/rust/crates/ptilo-core/src/lib.rs) | default, new, ping, subscribe_events, recognize_gesture, filter_secondary_ranking | — | 未建立映射 |
| [downloads.rs](../../../../vendor/ptilo/rust/crates/ptilo-domain/src/downloads.rs) | is_novel, normalized_state, summarize_download_queue | — | 未建立映射 |
| [filter.rs](../../../../vendor/ptilo/rust/crates/ptilo-domain/src/filter.rs) | active_count, is_active, matches, filter_works, has_ai_tag, extract_users_iri_bucket | — | 未建立映射 |
| [layout.rs](../../../../vendor/ptilo/rust/crates/ptilo-domain/src/layout.rs) | default_cols, default_rows, default_visible, pack_widget_slots, resolve_widget_board, cycle_widget_span | — | 未建立映射 |
| [lib.rs](../../../../vendor/ptilo/rust/crates/ptilo-domain/src/lib.rs) | shared_domain_parity_fixtures_match_kotlin_rules, extracts_users_iri_bucket_without_corrupting_other_tags, twelve_ranking_dimensions_cover_all_shaft_modes, download_path_planner_sanitizes_and_plans_reversible_migration, pack_widget_slots_ma | — | 未建立映射 |
| [library.rs](../../../../vendor/ptilo/rust/crates/ptilo-domain/src/library.rs) | default_work_type, filter_library_items, matches_media_lens, item_matches_r18 | — | 未建立映射 |
| [models.rs](../../../../vendor/ptilo/rust/crates/ptilo-domain/src/models.rs) | new, pixiv, api_mode, is_r18, accepts | — | 未建立映射 |
| [path_planner.rs](../../../../vendor/ptilo/rust/crates/ptilo-domain/src/path_planner.rs) | default, new, plan_relative_path, plan_migration, sanitize_segment, sanitize_ext | — | 未建立映射 |
| [stats.rs](../../../../vendor/ptilo/rust/crates/ptilo-domain/src/stats.rs) | default_range, compute_stats_overview | — | 未建立映射 |
| [bookmark_mirror.rs](../../../../vendor/ptilo/rust/crates/ptilo-engine/src/bookmark_mirror.rs) | try_dispatch_bookmark_mirror, from_json, active_condition_count, build_where, order_clause, upsert_mirror_batch | — | 未建立映射 |
| [booru_client.rs](../../../../vendor/ptilo/rust/crates/ptilo-engine/src/booru_client.rs) | parse_booru_engine, search_booru_posts, normalize_booru_response, normalize_single_post, post_to_summary_json, post_to_storage_row | — | 未建立映射 |
| [booru_download_and_diag.rs](../../../../vendor/ptilo/rust/crates/ptilo-engine/src/booru_download_and_diag.rs) | part_file_for, resolve_destination_path, plan_http_range_resume, build_probe_url, classify_diagnostic_status, try_dispatch_booru_download_local | — | 未建立映射 |
| [cloud_and_oauth.rs](../../../../vendor/ptilo/rust/crates/ptilo-engine/src/cloud_and_oauth.rs) | extract_pkce_code, exchange_pkce_code, test_cloud_sync, push_cloud_sync, create_github_private_repo | — | 未建立映射 |
| [dart_migrated.rs](../../../../vendor/ptilo/rust/crates/ptilo-engine/src/dart_migrated.rs) | try_dispatch_migrated, parse_smart_route, is_digits, probe_image_dimensions, non_zero, probe_jpeg | — | 未建立映射 |
| [desktop_storage_ext.rs](../../../../vendor/ptilo/rust/crates/ptilo-engine/src/desktop_storage_ext.rs) | try_dispatch_desktop_storage_ext, prune_feed_progress, task_row_to_json, upsert_blob, get_blob, req_str | — | 未建立映射 |
| [discovery_and_tags.rs](../../../../vendor/ptilo/rust/crates/ptilo-engine/src/discovery_and_tags.rs) | action_deltas, record_discovery_feedback, rank_discovery_for_you, map_query_for_source, analyze_tag_hints, compute_next_subscription_interval | — | 未建立映射 |
| [ffi.rs](../../../../vendor/ptilo/rust/crates/ptilo-engine/src/ffi.rs) | runtime, service, initialize_service_at, dispatch_json_string, dispatch_cmp_json_string, dispatch_payload | — | 未建立映射 |
| [lib.rs](../../../../vendor/ptilo/rust/crates/ptilo-engine/src/lib.rs) | make_png_bytes, maps_pixiv_illust_into_ptilo_core_client_contract, builds_search_options_from_ptilo_bridge_params, unpacks_ugoira_zip_and_encodes_valid_animated_gif, service_reports_unauthenticated_status_without_network, single_rust_engine | — | 未建立映射 |
| [local_extended.rs](../../../../vendor/ptilo/rust/crates/ptilo-engine/src/local_extended.rs) | load_account_profile, save_account_full, save_account, load_active_account, switch_account_in_db, try_dispatch_extended | — | 未建立映射 |
| [local_store.rs](../../../../vendor/ptilo/rust/crates/ptilo-engine/src/local_store.rs) | default, new, open, save_account_session, load_account_profile, save_account_session_full | — | 未建立映射 |
| [mapper.rs](../../../../vendor/ptilo/rust/crates/ptilo-engine/src/mapper.rs) | first_non_empty, preview_url_from_image_urls, extract_page_urls, map_illust_summary, map_illust_detail, map_paged_illusts | — | 未建立映射 |
| [network_diag.rs](../../../../vendor/ptilo/rust/crates/ptilo-engine/src/network_diag.rs) | run_pixiv_diagnostics, probe_app_api, probe_head, probe_throughput, extract_sample_medium_url, format_speed_text | — | 未建立映射 |
| [novel_merge_engine.rs](../../../../vendor/ptilo/rust/crates/ptilo-engine/src/novel_merge_engine.rs) | numeric_id, effective_length, cmp_key, sort_candidates, suggest_book_title, summarize_authors | — | 未建立映射 |
| [parity_and_domain.rs](../../../../vendor/ptilo/rust/crates/ptilo-engine/src/parity_and_domain.rs) | try_dispatch_parity, compile_secondary_filter, compile_local_pool_query, rank_discovery_candidates, analyze_tag_workspace | — | 未建立映射 |
| [pixiv_extras.rs](../../../../vendor/ptilo/rust/crates/ptilo-engine/src/pixiv_extras.rs) | search_autocomplete, spotlight_articles, map_spotlight_articles, post_illust_comment | — | 未建立映射 |
| [pixiv_feed_reads.rs](../../../../vendor/ptilo/rust/crates/ptilo-engine/src/pixiv_feed_reads.rs) | read_illust_feed, read_trending_tags, continuation | — | 未建立映射 |
| [pixiv_regression_tests.rs](../../../../vendor/ptilo/rust/crates/ptilo-engine/src/pixiv_regression_tests.rs) | launch, service, verify, drop, ok, data | — | 未建立映射 |
| [pixiv_session.rs](../../../../vendor/ptilo/rust/crates/ptilo-engine/src/pixiv_session.rs) | new, revision, prepared, inspect, mutate, config | — | 未建立映射 |
| [pixiv_web_reads.rs](../../../../vendor/ptilo/rust/crates/ptilo-engine/src/pixiv_web_reads.rs) | new, exchange_pkce, get, read_json, novel, comments | — | 未建立映射 |
| [reader_and_mute.rs](../../../../vendor/ptilo/rust/crates/ptilo-engine/src/reader_and_mute.rs) | default, step_wheel_inertia, try_dispatch_reader_and_mute, load_browsing_mute_settings, is_context_mute_enabled, load_mute_sets | — | 未建立映射 |
| [service.rs](../../../../vendor/ptilo/rust/crates/ptilo-engine/src/service.rs) | default, new, with_db_path, with_proxy, with_config, account_revision | — | 未建立映射 |
| [source_and_search.rs](../../../../vendor/ptilo/rust/crates/ptilo-engine/src/source_and_search.rs) | classify_media_kind, translate_media_filter, infer_mime_from_url_or_ext, try_dispatch_source_and_search, provider_id, load_terms | — | 未建立映射 |
| [ugoira.rs](../../../../vendor/ptilo/rust/crates/ptilo-engine/src/ugoira.rs) | unpack_ugoira_zip, encode_frames_to_gif, ugoira_zip_to_gif | — | 未建立映射 |
| [workspace_and_query.rs](../../../../vendor/ptilo/rust/crates/ptilo-engine/src/workspace_and_query.rs) | default_true, default, parse_query_expression, parse_atom, plan_query_execution, evaluate_query_expr | — | 未建立映射 |
| [builtin.rs](../../../../vendor/ptilo/rust/crates/ptilo-gesture/src/builtin.rs) | built_in_templates, circle_stroke, polyline_stroke | — | 未建立映射 |
| [direction.rs](../../../../vendor/ptilo/rust/crates/ptilo-gesture/src/direction.rs) | symbol, extract_default, extract, quantize, rdp_simplify, perpendicular_distance | — | 未建立映射 |
| [lib.rs](../../../../vendor/ptilo/rust/crates/ptilo-gesture/src/lib.rs) | assert_matched, shared_parity_fixtures_match_kotlin_baseline, rejects_open_half_arc_for_closed_circle, supports_custom_templates_scope_overrides_and_json_round_trip | — | 未建立映射 |
| [protractor.rs](../../../../vendor/ptilo/rust/crates/ptilo-gesture/src/protractor.rs) | resample, vectorize, similarity | — | 未建立映射 |
| [recognizer.rs](../../../../vendor/ptilo/rust/crates/ptilo-gesture/src/recognizer.rs) | default, new, templates, update_templates, preview, recognize | — | 未建立映射 |
| [registry.rs](../../../../vendor/ptilo/rust/crates/ptilo-gesture/src/registry.rs) | default_scope, default_enabled, default_format_version, default_min_score_threshold, default, new | — | 未建立映射 |
| [types.rs](../../../../vendor/ptilo/rust/crates/ptilo-gesture/src/types.rs) | new, with_timestamp, distance_to, width, height, diagonal | — | 未建立映射 |
| [booru.rs](../../../../vendor/ptilo/rust/crates/ptilo-network/src/booru.rs) | max_query_tags, capabilities, plan_booru_query, normalize_danbooru_post | — | 未建立映射 |
| [downloader.rs](../../../../vendor/ptilo/rust/crates/ptilo-network/src/downloader.rs) | default, pause, resume, cancel, is_paused, is_cancelled | — | 未建立映射 |
| [lib.rs](../../../../vendor/ptilo/rust/crates/ptilo-network/src/lib.rs) | danbooru_splits_overflow_tags_for_local_pool_emulation, normalizes_danbooru_post_and_builds_pixiv_endpoints, download_scheduler_supports_range_resume_pause_and_completion | — | 未建立映射 |
| [pixiv_auth.rs](../../../../vendor/ptilo/rust/crates/ptilo-network/src/pixiv_auth.rs) | new, build_pkce_login_request, build_ranking_endpoint, is_spam_comment | — | 未建立映射 |
| [policy.rs](../../../../vendor/ptilo/rust/crates/ptilo-network/src/policy.rs) | default_pixiv, default_booru | — | 未建立映射 |
| [keep_repo.rs](../../../../vendor/ptilo/rust/crates/ptilo-storage/src/keep_repo.rs) | new, add, remove, is_kept, toggle, list | — | 未建立映射 |
| [lib.rs](../../../../vendor/ptilo/rust/crates/ptilo-storage/src/lib.rs) | new, authority, acquire_rust_write_lease, release_rust_write_lease, backup_database_files, inspect_existing_database | — | 未建立映射 |
| [local_pool_repo.rs](../../../../vendor/ptilo/rust/crates/ptilo-storage/src/local_pool_repo.rs) | new, upsert_pool, upsert_artwork_with_tags, query_pool_native_ids, count_pool_artworks, sql_err | — | 未建立映射 |
| [takeover.rs](../../../../vendor/ptilo/rust/crates/ptilo-storage/src/takeover.rs) | execute_in_place_takeover | — | 未建立映射 |
