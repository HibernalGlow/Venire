//! Centralized GraphQL `features` and `fieldToggles` presets mirroring Flare's `social/xqt`.
//!
//! When X requires a new feature flag in GraphQL requests, update only this file.

use serde_json::{Value, json};

/// Standard timeline & tweet consumption features (matches Flare `TweetApi.kt` & `HomeTimelineApi.kt`).
pub fn timeline_features() -> Value {
    json!({
        "rweb_video_screen_enabled": false,
        "rweb_cashtags_enabled": true,
        "profile_label_improvements_pcf_label_in_post_enabled": true,
        "responsive_web_profile_redirect_enabled": false,
        "rweb_tipjar_consumption_enabled": false,
        "verified_phone_label_enabled": false,
        "creator_subscriptions_tweet_preview_api_enabled": true,
        "responsive_web_graphql_timeline_navigation_enabled": true,
        "responsive_web_graphql_skip_user_profile_image_extensions_enabled": false,
        "premium_content_api_read_enabled": false,
        "communities_web_enable_tweet_community_results_fetch": true,
        "c9s_tweet_anatomy_moderator_badge_enabled": true,
        "responsive_web_grok_analyze_button_fetch_trends_enabled": false,
        "responsive_web_grok_analyze_post_followups_enabled": true,
        "rweb_cashtags_composer_attachment_enabled": true,
        "responsive_web_jetfuel_frame": true,
        "responsive_web_grok_share_attachment_enabled": true,
        "responsive_web_grok_annotations_enabled": true,
        "articles_preview_enabled": true,
        "responsive_web_edit_tweet_api_enabled": true,
        "rweb_conversational_replies_downvote_enabled": false,
        "graphql_is_translatable_rweb_tweet_is_translatable_enabled": true,
        "view_counts_everywhere_api_enabled": true,
        "longform_notetweets_consumption_enabled": true,
        "responsive_web_twitter_article_tweet_consumption_enabled": true,
        "content_disclosure_indicator_enabled": true,
        "content_disclosure_ai_generated_indicator_enabled": true,
        "responsive_web_grok_show_grok_translated_post": true,
        "responsive_web_grok_analysis_button_from_backend": true,
        "post_ctas_fetch_enabled": true,
        "freedom_of_speech_not_reach_fetch_enabled": true,
        "standardized_nudges_misinfo": true,
        "tweet_with_visibility_results_prefer_gql_limited_actions_policy_enabled": true,
        "longform_notetweets_rich_text_read_enabled": true,
        "longform_notetweets_inline_media_enabled": false,
        "responsive_web_grok_image_annotation_enabled": true,
        "responsive_web_grok_imagine_annotation_enabled": true,
        "responsive_web_grok_community_note_auto_translation_is_enabled": true,
        "responsive_web_enhance_cards_enabled": false
    })
}

/// User lookup features (matches Flare `UserApi.kt`).
pub fn user_features() -> Value {
    json!({
        "hidden_profile_subscriptions_enabled": true,
        "payments_enabled": false,
        "profile_label_improvements_pcf_label_in_post_enabled": true,
        "responsive_web_profile_redirect_enabled": false,
        "rweb_tipjar_consumption_enabled": true,
        "responsive_web_graphql_exclude_directive_enabled": true,
        "verified_phone_label_enabled": false,
        "subscriptions_verification_info_is_identity_verified_enabled": true,
        "subscriptions_verification_info_verified_since_enabled": true,
        "highlights_tweets_tab_ui_enabled": true,
        "responsive_web_twitter_article_notes_tab_enabled": true,
        "subscriptions_feature_can_gift_premium": true,
        "creator_subscriptions_tweet_preview_api_enabled": true,
        "responsive_web_graphql_skip_user_profile_image_extensions_enabled": false,
        "responsive_web_graphql_timeline_navigation_enabled": true
    })
}

/// Profile timeline features (matches Flare `TweetApi.kt` `getUserProfileTimeline`).
pub fn user_profile_timeline_features() -> Value {
    let mut features = timeline_features();
    if let Some(map) = features.as_object_mut() {
        map.insert(
            "responsive_web_profile_redirect_enabled".to_string(),
            json!(true),
        );
        map.insert("post_ctas_fetch_enabled".to_string(), json!(false));
    }
    features
}

/// Field toggles for `UserByScreenName` (matches Flare `UserApi.kt`).
pub fn user_screen_name_field_toggles() -> Value {
    json!({
        "withPayments": false,
        "withAuxiliaryUserLabels": true
    })
}

/// Field toggles for user profile timelines (matches Flare `TweetApi.kt`).
pub fn user_timeline_field_toggles() -> Value {
    json!({
        "withArticlePlainText": false
    })
}

/// Field toggles for TweetDetail & Article consumption.
pub fn tweet_detail_field_toggles() -> Value {
    json!({
        "withArticleRichContentState": true,
        "withArticlePlainText": false,
        "withArticleSummaryText": true,
        "withArticleVoiceOver": true,
        "withGrokAnalyze": false,
        "withDisallowedReplyControls": false
    })
}
