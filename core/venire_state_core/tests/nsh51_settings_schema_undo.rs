//! Integration & unit tests for NSH-51:
//! - Framework-agnostic `SettingDefinition` schema, serde round-trip, `extra` lossless passthrough
//! - Value validation & numeric clamping (`min`/`max`/`clamp_on_write`)
//! - Sensitive key filtering (`__*`, `token`, `password`, `secret`, `cookie`, `authorization`)
//! - Multi-token, tiered-scoring `SettingSearchIndex` with `max_field_hits` cap
//! - Workspace-isolated `UndoHistoryState` with capacity eviction, redo clear, and `UndoActionKind`
//! - Existing `widget_board` + `widget_settings` interoperability

use serde_json::{Value, json};
use venire_state_core::domain::settings_schema::{
    ChoiceOptionDef, NumericType, SecretPolicy, SettingCatalog, SettingDefinition, SettingDomain,
    SettingValueConstraints, StorageTarget, WidgetSpanDef, is_sensitive_key,
};
use venire_state_core::domain::settings_search::{
    DEFAULT_MAX_FIELD_HITS, SearchTier, SearchableEntry, SettingSearchIndex,
};
use venire_state_core::domain::undo_history::{
    DEFAULT_UNDO_CAPACITY, UndoActionKind, UndoCommand, UndoHistoryState,
};

#[test]
fn setting_definition_serde_round_trip_preserves_extra_fields() {
    let raw = json!({
        "id": "cards.cardCornerRadiusDp",
        "domain": "cards",
        "sectionId": "cards",
        "storageTarget": "ptilo_settings_kv",
        "keys": ["cards.cardCornerRadiusDp"],
        "legacyAliases": ["cards.cornerRadiusLegacy"],
        "defaultValue": 18,
        "constraints": {
            "kind": "number",
            "numeric_type": "int",
            "min": 0,
            "max": 28,
            "step": 1,
            "clamp_on_write": true
        },
        "labelFallback": "卡片圆角",
        "keywords": ["圆角", "radius"],
        "futureFlagFromV2": {"enabled": true, "level": 3}
    });

    let def: SettingDefinition = serde_json::from_value(raw.clone()).unwrap();
    assert_eq!(def.id, "cards.cardCornerRadiusDp");
    assert_eq!(def.domain, SettingDomain::Cards);
    assert_eq!(def.storage_target, StorageTarget::PtiloSettingsKv);
    assert_eq!(def.legacy_aliases, vec!["cards.cornerRadiusLegacy"]);
    assert!(def.extra.contains_key("futureFlagFromV2"));

    let encoded = serde_json::to_value(&def).unwrap();
    assert_eq!(encoded["futureFlagFromV2"]["enabled"], true);
    assert_eq!(encoded["futureFlagFromV2"]["level"], 3);
}

#[test]
fn setting_validation_clamps_numbers_and_rejects_invalid_types() {
    let num_def = SettingDefinition {
        id: "sync.intervalMinutes".into(),
        domain: SettingDomain::Sync,
        section_id: Some("sync".into()),
        storage_target: StorageTarget::SyncConfig,
        keys: vec!["sync.intervalMinutes".into()],
        legacy_aliases: vec![],
        mirror_kv_key: Some("cloudSync.syncIntervalMinutes".into()),
        default_value: json!(60),
        constraints: SettingValueConstraints::Number {
            numeric_type: Some(NumericType::Int),
            min: Some(15.0),
            max: Some(360.0),
            step: Some(15.0),
            divisions: None,
            unit: "min".into(),
            clamp_on_write: true,
        },
        label_key: None,
        label_fallback: None,
        subtitle_key: None,
        icon_token: None,
        keywords: vec![],
        default_span: WidgetSpanDef::default(),
        importance: 1,
        track_activity: true,
        read_only: false,
        secret_policy: SecretPolicy::None,
        extra: serde_json::Map::new(),
    };

    assert_eq!(num_def.validate_and_clamp(&json!(5)).unwrap(), json!(15));
    assert_eq!(num_def.validate_and_clamp(&json!(999)).unwrap(), json!(360));
    assert_eq!(num_def.validate_and_clamp(&json!(42.4)).unwrap(), json!(42));
    assert!(num_def.validate_and_clamp(&json!("60")).is_err());

    let choice_def = SettingDefinition {
        id: "cards.cardInfoStyle".into(),
        domain: SettingDomain::Cards,
        section_id: Some("cards".into()),
        storage_target: StorageTarget::PtiloSettingsKv,
        keys: vec!["cards.cardInfoStyle".into()],
        legacy_aliases: vec![],
        mirror_kv_key: None,
        default_value: json!("overlay"),
        constraints: SettingValueConstraints::Choice {
            enum_type: Some("CardInfoStyle".into()),
            options: vec![
                ChoiceOptionDef {
                    value: "overlay".into(),
                    label_key: None,
                    label_fallback: "Overlay".into(),
                    icon_token: None,
                },
                ChoiceOptionDef {
                    value: "classic".into(),
                    label_key: None,
                    label_fallback: "Classic".into(),
                    icon_token: None,
                },
            ],
        },
        label_key: None,
        label_fallback: None,
        subtitle_key: None,
        icon_token: None,
        keywords: vec![],
        default_span: WidgetSpanDef::default(),
        importance: 1,
        track_activity: true,
        read_only: false,
        secret_policy: SecretPolicy::None,
        extra: serde_json::Map::new(),
    };

    assert_eq!(
        choice_def.validate_and_clamp(&json!("classic")).unwrap(),
        json!("classic")
    );
    assert!(choice_def.validate_and_clamp(&json!("unknown")).is_err());
}

#[test]
fn sensitive_keys_are_excluded_from_activity_tracking() {
    assert!(is_sensitive_key("__sync_secrets__"));
    assert!(is_sensitive_key("sync.webDavPassword"));
    assert!(is_sensitive_key("sync.githubToken"));
    assert!(is_sensitive_key("auth.apiSecret"));
    assert!(is_sensitive_key("session.cookie"));
    assert!(is_sensitive_key("headers.Authorization"));
    assert!(!is_sensitive_key("cards.cardCornerRadiusDp"));
    assert!(!is_sensitive_key("appearance.blackTheme"));

    let catalog = SettingCatalog::from_widget_defaults();
    assert_eq!(catalog.len(), 15);
    assert!(catalog.resolve("cards.cardInfoStyle").is_some());
    assert!(catalog.resolve("cards.surface").is_some());
    for def in catalog.all() {
        assert!(def.allows_activity_tracking());
    }
}

#[test]
fn settings_search_tiers_scores_and_caps_field_hits() {
    let mut index = SettingSearchIndex::new(vec![
        SearchableEntry {
            id: "sec.theme".into(),
            section_id: "appearance".into(),
            title: "Theme & Appearance".into(),
            subtitle: "Colors and dark mode".into(),
            keywords: vec!["theme".into(), "dark".into()],
            keys: vec![],
            tier: SearchTier::Featured,
        },
        SearchableEntry {
            id: "cards.themeHint".into(),
            section_id: "cards".into(),
            title: "Card Theme Hint".into(),
            subtitle: "".into(),
            keywords: vec!["theme".into()],
            keys: vec!["cards.themeHint".into()],
            tier: SearchTier::Field,
        },
    ]);
    for i in 0..40 {
        index.push(SearchableEntry {
            id: format!("field.item_{i}"),
            section_id: "cards".into(),
            title: format!("Field theme option {i}"),
            subtitle: "".into(),
            keywords: vec!["theme".into()],
            keys: vec![],
            tier: SearchTier::Field,
        });
    }

    let hits = index.search("theme");
    assert_eq!(hits[0].id, "sec.theme");
    assert!(hits[0].score >= 82 && hits[0].score <= 120);

    let field_hits = hits.iter().filter(|h| h.tier == SearchTier::Field).count();
    assert_eq!(field_hits, DEFAULT_MAX_FIELD_HITS);

    // Multi-token AND filtering
    let narrow = index.search("theme dark");
    assert_eq!(narrow.len(), 1);
    assert_eq!(narrow[0].id, "sec.theme");

    // Empty query returns no results
    assert!(index.search("   ").is_empty());
}

#[test]
fn undo_history_isolates_workspaces_evicts_capacity_and_tags_kind() {
    let mut history = UndoHistoryState::default();
    assert_eq!(history.capacity(), DEFAULT_UNDO_CAPACITY);

    let make_cmd = |id: usize, before: Value, after: Value| UndoCommand {
        id: format!("cmd-{id}"),
        domain: "settings".into(),
        key: "cards.cardMinWidthDp".into(),
        label: "调整卡片最小宽度".into(),
        kind: UndoActionKind::UserEdit,
        before,
        after,
        timestamp_ms: 1_700_000_000_000 + id as u64,
    };

    // No-op edits are ignored
    assert!(!history.push("ws-a", make_cmd(0, json!(210), json!(210))));
    assert_eq!(history.undo_len("ws-a"), 0);

    // Push past capacity (50) and verify FIFO eviction
    for i in 1..=55 {
        assert!(history.push("ws-a", make_cmd(i, json!(i), json!(i + 1))));
    }
    assert_eq!(history.undo_len("ws-a"), 50);
    assert_eq!(history.undo_len("ws-b"), 0);

    // Independent workspace
    assert!(history.push("ws-b", make_cmd(100, json!(18), json!(24))));
    assert_eq!(history.undo_len("ws-b"), 1);

    // Undo returns inverted command tagged `Undo` (never pollutes activity stats)
    let undone = history.undo("ws-a").unwrap();
    assert_eq!(undone.kind, UndoActionKind::Undo);
    assert!(!undone.kind.should_track_activity());
    assert_eq!(undone.before, json!(56));
    assert_eq!(undone.after, json!(55));
    assert_eq!(history.redo_len("ws-a"), 1);
    assert_eq!(history.undo_len("ws-b"), 1);

    // Redo replays with `Redo` tag
    let redone = history.redo("ws-a").unwrap();
    assert_eq!(redone.kind, UndoActionKind::Redo);
    assert!(!redone.kind.should_track_activity());
    assert_eq!(redone.before, json!(55));
    assert_eq!(redone.after, json!(56));
    assert_eq!(history.redo_len("ws-a"), 0);

    // Pushing a new command clears redo stack
    assert!(history.undo("ws-a").is_some());
    assert_eq!(history.redo_len("ws-a"), 1);
    assert!(history.push("ws-a", make_cmd(200, json!(200), json!(210))));
    assert_eq!(history.redo_len("ws-a"), 0);

    // Clear workspace only affects target workspace
    history.clear_workspace("ws-a");
    assert_eq!(history.undo_len("ws-a"), 0);
    assert_eq!(history.undo_len("ws-b"), 1);
}
