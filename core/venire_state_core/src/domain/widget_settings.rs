//! Setting IDs are shared with Flutter. Ptilo aggregates edits by these key sets.
use serde_json::{Value, json};

pub fn catalog() -> Value {
    json!([
        {"id": "cards.surface", "keys": ["cards.cardInfoStyle", "cards.cardCornerRadiusDp", "cards.cardBorderWidthDp", "cards.cardElevationDp"], "key": "cards.cardInfoStyle", "choices": ["overlay", "classic", "pure"]},
        {"id": "cards.title", "keys": ["cards.cardShowTitle", "cards.booruTitleMode", "cards.preferSampleThumbnail", "cards.cardShowBookmarks", "cards.cardCompactBookmarkCount"], "key": "cards.cardShowTitle"},
        {"id": "cards.author", "keys": ["cards.cardShowAuthor", "cards.cardShowAuthorAvatar", "cards.followCheck", "cards.followTint"], "key": "cards.cardShowAuthor"},
        {"id": "cards.tags", "keys": ["cards.cardTagDisplayMode", "cards.cardShowTags", "cards.cardMaxVisibleTags"], "key": "cards.cardShowTags"},
        {"id": "cards.badges", "keys": ["cards.cardShowBadges", "cards.cardShowPageBadge", "cards.cardShowAiBadge", "cards.cardShowRankBadge", "cards.cardShowR18Badge"], "key": "cards.cardShowBadges"},
        {"id": "cards.quick_dl", "keys": ["cards.cardShowQuickDownload"], "key": "cards.cardShowQuickDownload"},
        {"id": "cards.feed_density_component", "keys": ["cards.cardAspectMode", "cards.cardMinWidthDp", "cards.cardGridSpacingDp", "cards.masonryHoverMagnifier", "cards.masonryMultiImageCarousel", "cards.masonryHorizontalMode", "cards.socialHorizontalMode", "cards.cardDragFollow"], "key": "cards.cardMinWidthDp", "range": [140, 320, 10, 210]},
        {"id": "cards.spotlight", "keys": ["cards.detailMediaSpotlightDefault", "cards.detailMediaSpotlightOverflowSidebar", "cards.detailMediaSpotlightToolbarDock"], "key": "cards.detailMediaSpotlightDefault", "fallback": false},
        {"id": "cards.recommended_artists", "keys": ["cards.recommendedArtistPreviewCount"], "key": "cards.recommendedArtistPreviewCount", "range": [1, 12, 1, 6]},
        {"id": "cards.reactions", "keys": ["reactions.wheelConfig", "reactions.autoBookmarkOnReact"], "key": "reactions.autoBookmarkOnReact", "fallback": false},
        {"id": "cards.masonry_horizontal", "keys": ["cards.masonryHorizontalMode"], "key": "cards.masonryHorizontalMode", "fallback": false},
        {"id": "appearance.black_theme", "keys": ["appearance.blackTheme"], "key": "appearance.blackTheme", "fallback": false},
        {"id": "network.direct_connect", "keys": ["network.directConnect"], "key": "network.directConnect"},
        {"id": "network.secure_dns", "keys": ["network.useSecureDns"], "key": "network.useSecureDns"},
        {"id": "danmaku.enabled", "keys": ["danmaku.enabled"], "key": "danmaku.enabled"}
    ])
}

#[test]
fn entries_have_a_unique_id_and_an_editable_key() {
    let entries = catalog();
    let mut ids = std::collections::BTreeSet::new();
    for entry in entries.as_array().unwrap() {
        assert!(ids.insert(entry["id"].as_str().unwrap()));
        assert!(entry["keys"].as_array().unwrap().contains(&entry["key"]));
    }
    assert_eq!(ids.len(), 15);
}

/// A missing string key is a legacy two-state profile. Both representations
/// must agree after the next tap so older clients can still show tags.
pub fn tag_control(mode: Option<&str>, legacy: bool) -> Value {
    let mode = match mode
        .unwrap_or_default()
        .trim()
        .to_ascii_uppercase()
        .as_str()
    {
        "ALL" => "ALL",
        "FAVORITES_ONLY" => "FAVORITES_ONLY",
        "OFF" => "OFF",
        _ if legacy => "ALL",
        _ => "OFF",
    };
    let next = match mode {
        "OFF" => "FAVORITES_ONLY",
        "FAVORITES_ONLY" => "ALL",
        _ => "OFF",
    };
    json!({"mode": mode, "next": next, "enabled": next != "OFF"})
}

#[test]
fn tag_control_preserves_legacy_modes_and_cycles() {
    assert_eq!(tag_control(None, true)["next"], "OFF");
    assert_eq!(tag_control(None, false)["next"], "FAVORITES_ONLY");
    assert_eq!(tag_control(Some(" favorites_only "), false)["next"], "ALL");
    assert_eq!(tag_control(Some("ALL"), true)["enabled"], false);
}

/// Flutter stores the wheel as JSON text. Preserve unrecognized fields and slots.
/// Reject unreadable input instead of replacing personalized wheels with defaults.
pub fn wheel(raw: &str, patch: Option<(&str, bool)>) -> Result<Value, String> {
    let mut value: Value = if raw.trim().is_empty() {
        json!({})
    } else {
        serde_json::from_str(raw).map_err(|e| e.to_string())?
    };
    if !value.is_object() {
        return Err("Invalid wheel config".into());
    }
    if let Some((name, enabled)) = patch {
        if !matches!(
            name,
            "secondRingEnabled" | "showSlotLabels" | "useTwitterEmojiFont" | "hapticsEnabled"
        ) {
            return Err("Unsupported wheel option".into());
        }
        value[name] = json!(enabled);
    }
    let count = |key: &str| value[key].as_array().map_or(6, |v| v.len());
    let second = value["secondRingEnabled"].as_bool().unwrap_or(false);
    Ok(json!({
        "encoded": value.to_string(),
        "secondRingEnabled": second,
        "showSlotLabels": value["showSlotLabels"].as_bool().unwrap_or(true),
        "useTwitterEmojiFont": value["useTwitterEmojiFont"].as_bool().unwrap_or(true),
        "hapticsEnabled": value["hapticsEnabled"].as_bool().unwrap_or(true),
        "slots": count("innerSlotIds") + if second { count("outerSlotIds") } else { 0 }
    }))
}

#[test]
fn wheel_options_preserve_custom_slots() {
    let patched = wheel(
        r#"{"innerSlotIds":["a","b","c","d"],"future":true}"#,
        Some(("secondRingEnabled", true)),
    )
    .unwrap();
    assert_eq!(patched["slots"], 10);
    let stored: Value = serde_json::from_str(patched["encoded"].as_str().unwrap()).unwrap();
    assert_eq!(stored["future"], true);
    assert_eq!(stored["innerSlotIds"][0], "a");
    assert!(wheel("[]", None).is_err());
    assert!(wheel("bad", None).is_err());
    assert!(wheel("{}", Some(("unsupported", true))).is_err());
}
