use super::*;

#[test]
fn context_menu_resolver_enforces_strip_cap_and_ephemeral() {
    let def = ContextMenuDefinition {
        scope: "shelf_entry".into(),
        supports_icon_strip: true,
        entries: vec![
            ContextMenuEntryDefinition {
                id: "open".into(),
                available: true,
                persistent: true,
                capabilities: ContextMenuCapabilities::default(),
            },
            ContextMenuEntryDefinition {
                id: "download".into(),
                available: true,
                persistent: true,
                capabilities: ContextMenuCapabilities::default(),
            },
            ContextMenuEntryDefinition {
                id: "hidden_item".into(),
                available: true,
                persistent: true,
                capabilities: ContextMenuCapabilities::default(),
            },
            ContextMenuEntryDefinition {
                id: "ephemeral_tag".into(),
                available: true,
                persistent: false,
                capabilities: ContextMenuCapabilities::default(),
            },
        ],
    };
    let mut overrides = BTreeMap::new();
    overrides.insert(
        "open".into(),
        ContextMenuItemOverride {
            visibility: ContextMenuVisibility::Normal,
            pin: ContextMenuPin::Top,
            icon_only: true,
        },
    );
    overrides.insert(
        "download".into(),
        ContextMenuItemOverride {
            visibility: ContextMenuVisibility::Normal,
            pin: ContextMenuPin::Top,
            icon_only: true,
        },
    );
    overrides.insert(
        "hidden_item".into(),
        ContextMenuItemOverride {
            visibility: ContextMenuVisibility::Hidden,
            pin: ContextMenuPin::None,
            icon_only: false,
        },
    );
    let plan = resolve_context_menu(
        &def,
        Some(&ContextMenuScopeLayout {
            order: vec!["open".into(), "download".into(), "hidden_item".into()],
            overrides,
        }),
        1,
    );
    assert_eq!(plan.top_strip.len(), 1);
    assert_eq!(plan.top_rows.len(), 1);
    assert_eq!(plan.ephemeral.len(), 1);
    assert!(plan.list.is_empty());
}

#[test]
fn history_insights_and_portable_import_work() {
    let events = vec![
        HistoryInsightEvent {
            day_number: 100,
            weekday: 1,
            hour: 22,
            source: "bika".into(),
            comic_id: "1".into(),
        },
        HistoryInsightEvent {
            day_number: 101,
            weekday: 2,
            hour: 22,
            source: "local".into(),
            comic_id: "/a.cbz".into(),
        },
    ];
    let bundle = build_history_insights(&events, 102);
    assert_eq!(bundle.streak.current_streak, 2);
    assert_eq!(bundle.streak.longest_streak, 2);
    assert_eq!(bundle.daily_trend.current_week, 2);
    assert_eq!(bundle.heatmap.cells[2 * 24 + 22], 1);

    let doc = export_portable_library(
        "bookmarks",
        &[PortableComicRecord {
            unique_key: "bika:1".into(),
            source: "bika".into(),
            comic_id: "1".into(),
            title: "Test".into(),
            updated_at_ms: 123,
        }],
    );
    let report = import_portable_library(&doc);
    assert_eq!(report.imported.len(), 1);
    assert!(report.skipped.is_empty());
}

#[test]
fn context_menu_resolver_handles_bad_config_capabilities_and_no_strip() {
    let def = ContextMenuDefinition {
        scope: "shelf".into(),
        supports_icon_strip: false,
        entries: vec![
            ContextMenuEntryDefinition {
                id: "fixed".into(),
                available: true,
                persistent: true,
                capabilities: ContextMenuCapabilities {
                    can_hide: false,
                    can_collapse: false,
                    can_pin: false,
                    can_icon_only: false,
                },
            },
            ContextMenuEntryDefinition {
                id: "pinned".into(),
                available: true,
                persistent: true,
                capabilities: ContextMenuCapabilities::default(),
            },
            ContextMenuEntryDefinition {
                id: "offline".into(),
                available: false,
                persistent: true,
                capabilities: ContextMenuCapabilities::default(),
            },
        ],
    };
    let mut overrides = BTreeMap::new();
    overrides.insert("fixed".into(), ContextMenuItemOverride {
        visibility: ContextMenuVisibility::Hidden,
        pin: ContextMenuPin::Bottom,
        icon_only: true,
    });
    overrides.insert("pinned".into(), ContextMenuItemOverride {
        visibility: ContextMenuVisibility::Collapsed,
        pin: ContextMenuPin::Bottom,
        icon_only: true,
    });
    overrides.insert("unknown".into(), ContextMenuItemOverride::default());
    let stored = ContextMenuScopeLayout {
        order: vec![" unknown ".into(), "pinned".into(), "pinned".into()],
        overrides,
    };
    let mat = materialize_context_menu_layout(&def, Some(&stored));
    assert_eq!(mat.order, vec!["pinned", "fixed", "offline"]);
    assert!(!mat.overrides.contains_key("unknown"));
    let plan = resolve_context_menu(&def, Some(&stored), MAX_CONTEXT_MENU_STRIP_ITEMS);
    assert!(plan.top_strip.is_empty() && plan.bottom_strip.is_empty());
    assert_eq!(plan.bottom_rows.len(), 1);
    assert_eq!(plan.bottom_rows[0].id, "pinned");
    assert_eq!(plan.list.len(), 1);
    assert_eq!(plan.list[0].id, "fixed");
}

#[test]
fn history_insights_empty_broken_streak_and_source_sorting() {
    let empty = build_history_insights(&[], 100);
    assert_eq!(empty.streak.current_streak, 0);
    assert_eq!(empty.streak.longest_streak, 0);
    assert_eq!(empty.daily_trend.delta_percent, 0);
    assert_eq!(empty.heatmap.cells.len(), 168);
    assert!(empty.heatmap.top_slot_index.is_none());

    let ev = |day, src: &str, id: &str| HistoryInsightEvent {
        day_number: day,
        weekday: 0,
        hour: 1,
        source: src.into(),
        comic_id: id.into(),
    };
    let events = vec![
        ev(90, "bika", "1"), ev(91, "bika", "2"), ev(92, "  ", "3"),
        ev(95, "jm", "4"), ev(100, "local", "/x.cbz"),
    ];
    let b = build_history_insights(&events, 102);
    assert_eq!(b.streak.longest_streak, 3);
    assert_eq!(b.streak.current_streak, 0);
    assert_eq!(b.daily_trend.current_week, 1);
    assert_eq!(b.daily_trend.previous_week, 4);
    assert_eq!(b.source_breakdown[0].source, "bika");
    assert_eq!(b.source_breakdown[0].count, 2);
    assert_eq!(b.source_breakdown.len(), 4);
}

#[test]
fn portable_import_reports_missing_and_duplicate_keys() {
    assert_eq!(import_portable_library(&json!({})).skipped, vec!["missing_entries_array"]);
    let raw = json!({
        "entries": [
            { "uniqueKey": "k1", "source": "eh", "comicId": "10", "title": "Camel", "updatedAt": 7 },
            { "unique_key": "k1", "source": "eh", "comic_id": "10", "title": "Dup" },
            { "unique_key": "k2", "source": "eh", "comic_id": "", "title": "Bad" }
        ]
    });
    let report = import_portable_library(&raw);
    assert_eq!(report.imported.len(), 1);
    assert_eq!(report.imported[0].updated_at_ms, 7);
    assert_eq!(report.skipped.len(), 2);
    assert!(report.skipped[0].contains("duplicate unique_key 'k1'"));
    assert!(report.skipped[1].contains("missing required fields"));
}

#[test]
fn shelf_query_matches_case_and_zh_folded() {
    assert!(matches_shelf_query("Title", "Author", "bika", "  "));
    assert!(matches_shelf_query("Hello World", "Jane", "eh", "hello"));
    assert!(matches_shelf_query("漫畫", "作者", "local", "漫画"));
    assert!(!matches_shelf_query("Alpha", "Beta", "eh", "gamma"));
}

#[test]
fn validation_and_state_invariants_hold() {
    let mut s = RossiShelfState::default();
    assert!(s.validate(&RossiShelfEvent::CreateFolder {
        sync_id: " ".into(), name: "A".into(), folder_type: "local".into(),
    }).is_err());
    assert!(s.validate(&RossiShelfEvent::RenameFolder {
        sync_id: "f1".into(), name: "".into(),
    }).is_err());
    assert!(s.validate(&RossiShelfEvent::DeleteFolder { sync_id: "".into() }).is_err());
    assert!(s.validate(&RossiShelfEvent::SaveComicMetadataEdit {
        unique_key: "k".into(), title: " ".into(), author: "".into(), tags: vec![],
    }).is_err());
    assert!(s.apply(RossiShelfEvent::CreateFolder {
        sync_id: " f1 ".into(), name: " Z ".into(), folder_type: "custom".into(),
    }));
    assert!(!s.apply(RossiShelfEvent::RenameFolder { sync_id: "f1".into(), name: "Z".into() }));
    assert!(s.apply(RossiShelfEvent::LinkComicToFolder {
        comic_unique_key: "k1".into(), folder_sync_id: "f1".into(), folder_type: "custom".into(),
    }));
    assert_eq!(s.view().folders[0].item_count, 1);
    assert!(s.apply(RossiShelfEvent::UnlinkComicFromFolder {
        comic_unique_key: "k1".into(), folder_sync_id: "f1".into(),
    }));
    assert!(s.apply(RossiShelfEvent::UnlinkComicFromFolder {
        comic_unique_key: "k1".into(), folder_sync_id: "f1".into(),
    }));
    assert_eq!(s.view().folders[0].item_count, 0);
    assert!(!s.apply(RossiShelfEvent::DeleteFolder { sync_id: "missing".into() }));
    assert!(s.apply(RossiShelfEvent::DeleteFolder { sync_id: "f1".into() }));
}

#[test]
fn crux_app_revision_is_monotonic_and_emits_host_effects() {
    use crate::app::{VenireApp, VenireEvent, VenireModel};
    use crate::effect::{HostOperation, VenireEffect};
    use crux_core::App;
    let app = VenireApp;
    let mut model = VenireModel::default();
    assert_eq!(model.revision(), 0);
    let mut cmd = app.update(
        VenireEvent::RossiShelf(RossiShelfEvent::CreateFolder {
            sync_id: "f1".into(),
            name: "Shelf".into(),
            folder_type: "custom".into(),
        }),
        &mut model,
    );
    assert_eq!(model.revision(), 1);
    let effects: Vec<VenireEffect> = cmd.effects().collect();
    assert!(effects.iter().any(|e| matches!(
        e,
        VenireEffect::Host(req) if matches!(
            req.operation,
            HostOperation::PersistRossiFolderOp { .. }
        )
    )));
    let r1 = model.revision();
    let mut cmd_noop = app.update(
        VenireEvent::RossiShelf(RossiShelfEvent::RenameFolder {
            sync_id: "f1".into(),
            name: "Shelf".into(),
        }),
        &mut model,
    );
    assert_eq!(model.revision(), r1);
    assert!(cmd_noop.is_done());
    let _ = app.update(
        VenireEvent::RossiShelf(RossiShelfEvent::RequestLocalImport {
            paths: vec!["/a.cbz".into()],
        }),
        &mut model,
    );
    assert_eq!(model.revision(), r1 + 1);
    assert_eq!(
        app.view(&model).data.rossi_shelf.active_job.as_deref(),
        Some("import:1")
    );
}
