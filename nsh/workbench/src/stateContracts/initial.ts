// Generated from Rust by tools/state-contracts. Edit the Rust contract and regenerate.
import type { Revisioned } from "./outputs";

export const EMPTY_VENIRE_VIEW_MODEL: Revisioned = {
  "data": {
    "account_sync": {
      "accounts": [],
      "active_account_id": null,
      "sync_status": {
        "kind": "idle"
      }
    },
    "active_opaque_surface_handle": null,
    "artist_workspace": {
      "active": null,
      "followed_artist_keys": [],
      "recent_artist_keys": []
    },
    "bubbles": {
      "barState": "collapsed",
      "detailId": null,
      "detailPage": 0,
      "detailTabIds": [],
      "estimatedRetainedCacheBytes": 0,
      "focusStack": [],
      "lastWakeupMessage": null,
      "liveWorkspaceCount": 0,
      "mountedIds": [],
      "overflowOpen": false,
      "selectedWorkspaceId": null,
      "windowMode": "collapsed",
      "workspaces": []
    },
    "downloads": {
      "summary": {
        "cancelled": 0,
        "completed": 0,
        "failed": 0,
        "overall_progress": 0,
        "paused": 0,
        "queued": 0,
        "running": 0,
        "total": 0
      },
      "tasks": []
    },
    "feed_density": {
      "aspect_mode": "masonry",
      "card_drag_follow": true,
      "card_show_tags": false,
      "card_tag_display_mode": "off",
      "corner_radius_dp": 8,
      "density_offset": 0,
      "destination_layouts": {},
      "grid_spacing_dp": 12,
      "info_style": "overlay",
      "layout_mode": "masonry",
      "masonry_horizontal_mode": false,
      "masonry_magnifier": false,
      "masonry_min_width_dp": 210,
      "masonry_multi_image_carousel": true,
      "masonry_step_paging": false,
      "masonry_tier": "medium",
      "masonry_weighted_wall": false,
      "social_arrangement": "single",
      "social_feed_min_width_dp": 460,
      "social_horizontal_mode": false,
      "social_multi_column_threshold_dp": 600,
      "social_step_paging": false,
      "social_tier": "medium",
      "timelines": {}
    },
    "image_detail": {
      "count": 0,
      "id": "",
      "page": 0,
      "preload": [],
      "tags": []
    },
    "last_host_error": null,
    "last_shell_ack": null,
    "library_guard": {
      "account_id": null,
      "bookmarked_count": 0,
      "bookmarked_ids": [],
      "kept_count": 0,
      "kept_keys": [],
      "muted_external_keys": [],
      "muted_pixiv_user_ids": [],
      "muted_pixiv_work_ids": [],
      "muted_tag_count": 0,
      "muted_tags": []
    },
    "novel_progress": {
      "entries": [],
      "finished_count": 0,
      "last_read_novel_id": null,
      "total_tracked": 0
    },
    "reactions": {
      "activeSlotCount": 6,
      "autoBookmarkOnReact": false,
      "catalog": [
        {
          "builtin": true,
          "emojiId": "heart",
          "glyph": "❤️",
          "groupKey": "favorite",
          "imageRef": "",
          "label": "喜欢",
          "sortOrder": 0,
          "updatedAt": 0
        },
        {
          "builtin": true,
          "emojiId": "fire",
          "glyph": "🔥",
          "groupKey": "favorite",
          "imageRef": "",
          "label": "强烈",
          "sortOrder": 1,
          "updatedAt": 0
        },
        {
          "builtin": true,
          "emojiId": "style",
          "glyph": "🎨",
          "groupKey": "style",
          "imageRef": "",
          "label": "画风",
          "sortOrder": 2,
          "updatedAt": 0
        },
        {
          "builtin": true,
          "emojiId": "comp",
          "glyph": "✨",
          "groupKey": "composition",
          "imageRef": "",
          "label": "构图",
          "sortOrder": 3,
          "updatedAt": 0
        },
        {
          "builtin": true,
          "emojiId": "color",
          "glyph": "🌸",
          "groupKey": "color",
          "imageRef": "",
          "label": "色彩",
          "sortOrder": 4,
          "updatedAt": 0
        },
        {
          "builtin": true,
          "emojiId": "pin",
          "glyph": "📌",
          "groupKey": "use",
          "imageRef": "",
          "label": "重看",
          "sortOrder": 5,
          "updatedAt": 0
        },
        {
          "builtin": true,
          "emojiId": "laugh",
          "glyph": "😂",
          "groupKey": "mood",
          "imageRef": "",
          "label": "好笑",
          "sortOrder": 6,
          "updatedAt": 0
        },
        {
          "builtin": true,
          "emojiId": "touch",
          "glyph": "😢",
          "groupKey": "mood",
          "imageRef": "",
          "label": "触动",
          "sortOrder": 7,
          "updatedAt": 0
        },
        {
          "builtin": true,
          "emojiId": "dark",
          "glyph": "🖤",
          "groupKey": "color",
          "imageRef": "",
          "label": "暗黑",
          "sortOrder": 8,
          "updatedAt": 0
        },
        {
          "builtin": true,
          "emojiId": "world",
          "glyph": "🧠",
          "groupKey": "other",
          "imageRef": "",
          "label": "设定",
          "sortOrder": 9,
          "updatedAt": 0
        },
        {
          "builtin": true,
          "emojiId": "story",
          "glyph": "📖",
          "groupKey": "other",
          "imageRef": "",
          "label": "剧情",
          "sortOrder": 10,
          "updatedAt": 0
        },
        {
          "builtin": true,
          "emojiId": "later",
          "glyph": "⏳",
          "groupKey": "use",
          "imageRef": "",
          "label": "待定",
          "sortOrder": 11,
          "updatedAt": 0
        }
      ],
      "recentArtistIds": [],
      "recentArtworkIds": [],
      "trackedSubjectCount": 0,
      "wheelConfig": {
        "deadzoneRadius": 26,
        "hapticsEnabled": true,
        "innerRadius": 78,
        "innerSlotIds": [
          "heart",
          "fire",
          "style",
          "comp",
          "pin",
          "later"
        ],
        "longPressDelayMs": 160,
        "outerRingOffset": 54,
        "outerSlotIds": [
          "color",
          "dark",
          "laugh",
          "touch",
          "world",
          "story"
        ],
        "secondRingEnabled": false,
        "showSlotLabels": true,
        "slotSize": 44,
        "useTwitterEmojiFont": true
      },
      "wheelConfigJson": "{\"innerSlotIds\":[\"heart\",\"fire\",\"style\",\"comp\",\"pin\",\"later\"],\"secondRingEnabled\":false,\"outerSlotIds\":[\"color\",\"dark\",\"laugh\",\"touch\",\"world\",\"story\"],\"innerRadius\":78.0,\"outerRingOffset\":54.0,\"slotSize\":44.0,\"deadzoneRadius\":26.0,\"longPressDelayMs\":160,\"hapticsEnabled\":true,\"showSlotLabels\":true,\"useTwitterEmojiFont\":true}"
    },
    "reader_progress": {
      "bookmarks": [],
      "count": null,
      "key": "",
      "page": 0
    },
    "rossi_download": {
      "active_count": 0,
      "bytes_per_sec": 0,
      "cancelled_count": 0,
      "completed_count": 0,
      "effective_concurrency": 3,
      "failed_count": 0,
      "ordered_task_ids": [],
      "paused_count": 0,
      "queued_count": 0,
      "reader_active": false,
      "storage_summary": {
        "chapter_count": 0,
        "comic_count": 0,
        "total_bytes": 0
      },
      "yielded_count": 0
    },
    "rossi_pages": {
      "active": null,
      "barState": "collapsed",
      "bubbles": [],
      "floating": null,
      "fullscreen": false,
      "mounted": [],
      "overflowOpen": false,
      "readerActive": false,
      "readerPage": null,
      "readerTicket": 0,
      "readerTitle": null,
      "tabs": []
    },
    "rossi_plugins": {
      "plugins": [],
      "unread_subscription_count": 0,
      "updatable_count": 0,
      "web_login": "idle"
    },
    "rossi_policy": {
      "badge_policy": {
        "download_badge_enabled": true,
        "favorite_tag_badge_enabled": true,
        "read_button_enabled": true,
        "translation_badge_enabled": true,
        "unread_indicator_enabled": true
      },
      "favorite_artist_highlight_enabled": true,
      "favorite_tag_highlight_enabled": true,
      "masked_keyword_count": 0,
      "search_history_counts": {},
      "show_restricted_sources": false
    },
    "rossi_reader_engine": {
      "coverAlone": false,
      "currentPage": 0,
      "displayWidthPx": 0,
      "doublePage": false,
      "edgeProgressRatio": 0,
      "jumpBackCount": 0,
      "jumpForwardCount": 0,
      "localCopy": {
        "copyEpoch": 0,
        "enabled": true,
        "phase": "idle"
      },
      "progress": {
        "dirtyPage": null,
        "exitFlushPending": false,
        "lastSavedPage": null,
        "relayoutSuppressing": false,
        "saveInFlight": false,
        "userTurned": false
      },
      "progressRatio": 0,
      "readyNeighborPages": [],
      "reusedReadyFrameCount": 0,
      "revision": 0,
      "rtl": false,
      "sessionEpoch": 0,
      "showSliderTicks": false,
      "spread": {
        "primaryTexturePage": null,
        "visibleIndices": []
      },
      "totalPages": 0,
      "trackPositionPercent": 0
    },
    "rossi_reader_session": {
      "current_page_enhancement_status": "idle",
      "current_page_index": 0,
      "current_page_ocr_status": "idle",
      "effective_preference": {
        "auto_trim_enabled": false,
        "colorize_enabled": false,
        "double_page_mode": false,
        "double_page_offset": false,
        "ocr_display_mode": "overlay",
        "ocr_enabled": false,
        "read_mode": 0,
        "sr_enabled": false,
        "sr_model": "real_cugan",
        "trim_threshold": 16
      },
      "force_upscale": false,
      "original_compare": false,
      "session_epoch": 0,
      "video": {
        "active": false,
        "duration_ms": 0,
        "muted": false,
        "page_index": 0,
        "paused": false,
        "position_ms": 0
      }
    },
    "rossi_shelf": {
      "folders": [],
      "insights": {
        "daily_trend": {
          "current_week": 0,
          "delta_percent": 0,
          "last_7_days": [],
          "max_count": 0,
          "previous_week": 0
        },
        "heatmap": {
          "cells": [],
          "max_count": 0,
          "top_slot_index": null
        },
        "source_breakdown": [],
        "streak": {
          "current_streak": 0,
          "last_active_day": null,
          "longest_streak": 0
        }
      },
      "menu_scopes": []
    },
    "rossi_sync_config": {
      "auto_sync_enabled": false,
      "backup_phase": "idle",
      "endpoint_display": "",
      "last_merged_records": 0,
      "provider": "none",
      "sync_phase": "idle",
      "tracked_setting_timestamps": 0
    },
    "rpc_cache": {
      "available": false,
      "cache_dir": "",
      "evictions": 0,
      "hit_rate_bps": 0,
      "hits_l1": 0,
      "hits_l2": 0,
      "l1_entries": 0,
      "l2_bytes": 0,
      "l2_entries": 0,
      "last_cleared_at_ms": null,
      "last_cleared_count": null,
      "last_cleared_scope": null,
      "last_error": null,
      "misses": 0,
      "snapshot_at_ms": null,
      "stale_hits": 0,
      "status": "idle",
      "writes": 0
    },
    "widget_boards": {},
    "x_workspace": {
      "active_dm_room_id": null,
      "active_list_id": null,
      "blocked_overrides": {},
      "bookmarked_overrides": {},
      "deleted_post_ids": [],
      "dm_unread": 0,
      "followed_overrides": {},
      "layout_mode": "stream",
      "liked_overrides": {},
      "muted_overrides": {},
      "nav_stack": [],
      "notif_tab": "all",
      "notifications_unread": 0,
      "retweeted_overrides": {},
      "search_history": [],
      "search_mode": "posts",
      "search_product": "top"
    }
  },
  "revision": 0
};
