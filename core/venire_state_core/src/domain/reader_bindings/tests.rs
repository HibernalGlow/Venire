//! Pure-Rust Crux unit tests for `reader_bindings` (`NSH-94`).

use super::*;

    use super::*;

    fn sample_catalog() -> Vec<ActionCatalogItem> {
        vec![
            ActionCatalogItem {
                id: "reader.next-page".into(),
                label: "下一页".into(),
                category: "navigation".into(),
                category_label: "导航".into(),
                implemented: true,
            },
            ActionCatalogItem {
                id: "reader.zoom-in".into(),
                label: "放大".into(),
                category: "view".into(),
                category_label: "视图".into(),
                implemented: true,
            },
            ActionCatalogItem {
                id: "reader.toggle-controls".into(),
                label: "唤出/收起上下栏".into(),
                category: "reader".into(),
                category_label: "阅读器".into(),
                implemented: true,
            },
        ]
    }

    #[test]
    fn crux_revision_monotonic_and_conflict_blocks_save_atomically() {
        let mut state = ReaderBindingsState::default();
        state
            .apply(ReaderBindingsEvent::Hydrate {
                bindings: vec![json!({
                    "id": "b1",
                    "action": "reader.next-page",
                    "context": "reader",
                    "enabled": true,
                    "input": { "device": "keyboard", "code": "KeyJ" }
                })],
                radial_config: default_radial_value(),
                catalog: sample_catalog(),
                bindings_runtime: true,
                invert_wheel_direction: false,
                wheel_paging: WheelPaging::default(),
                conflicts: vec![BindingConflictItem {
                    context: "reader".into(),
                    input_key: "keyboard:KeyJ".into(),
                    binding_ids: vec!["b1".into(), "b2".into()],
                }],
            })
            .unwrap();
        let rev_before = state.revision();
        let err = state.apply(ReaderBindingsEvent::MarkSaved);
        assert!(err.is_err());
        assert_eq!(state.revision(), rev_before, "error must keep revision unchanged");

        state
            .apply(ReaderBindingsEvent::SetConflicts { conflicts: vec![] })
            .unwrap();
        let effects = state.apply(ReaderBindingsEvent::MarkSaved).unwrap();
        assert_eq!(effects.len(), 2);
        assert!(state.revision() > rev_before);
        assert!(!state.view().data.dirty);
    }

    #[test]
    fn nine_grid_assign_and_device_isolation() {
        let mut state = ReaderBindingsState::default();
        state
            .apply(ReaderBindingsEvent::Hydrate {
                bindings: vec![],
                radial_config: default_radial_value(),
                catalog: sample_catalog(),
                bindings_runtime: true,
                invert_wheel_direction: false,
                wheel_paging: WheelPaging::default(),
                conflicts: vec![],
            })
            .unwrap();

        state
            .apply(ReaderBindingsEvent::AssignNineGridCell {
                area: "top-left".into(),
                action_id: Some("reader.zoom-in".into()),
                conflicts: vec![],
            })
            .unwrap();
        assert_eq!(
            state.view().data.nine_grid_map.get("top-left").cloned().flatten(),
            Some("reader.zoom-in".into())
        );

        state
            .apply(ReaderBindingsEvent::SetGridDevice {
                device: GridDevice::Touch,
            })
            .unwrap();
        assert_eq!(
            state.view().data.nine_grid_map.get("top-left").cloned().flatten(),
            None
        );
    }

    #[test]
    fn follow_up_actions_enforce_limit_and_reorder() {
        let mut state = ReaderBindingsState::default();
        state
            .apply(ReaderBindingsEvent::Hydrate {
                bindings: vec![json!({
                    "id": "b1",
                    "action": "reader.next-page",
                    "context": "reader",
                    "enabled": true,
                    "input": { "device": "keyboard", "code": "Space" }
                })],
                radial_config: default_radial_value(),
                catalog: sample_catalog(),
                bindings_runtime: true,
                invert_wheel_direction: false,
                wheel_paging: WheelPaging::default(),
                conflicts: vec![],
            })
            .unwrap();

        for i in 0..MAX_FOLLOW_UP_ACTIONS {
            state
                .apply(ReaderBindingsEvent::AddFollowUpAction {
                    binding_id: "b1".into(),
                    action_id: format!("reader.act-{i}"),
                })
                .unwrap();
        }
        let rev = state.revision();
        assert!(
            state
                .apply(ReaderBindingsEvent::AddFollowUpAction {
                    binding_id: "b1".into(),
                    action_id: "reader.overflow".into(),
                })
                .is_err()
        );
        assert_eq!(state.revision(), rev);

        state
            .apply(ReaderBindingsEvent::MoveFollowUpAction {
                binding_id: "b1".into(),
                index: 0,
                delta: 1,
            })
            .unwrap();
        assert_eq!(state.bindings[0]["followUpActions"][0], "reader.act-1");
        assert_eq!(state.bindings[0]["followUpActions"][1], "reader.act-0");
    }

    #[test]
    fn radial_menu_crud_and_last_menu_guard() {
        let mut state = ReaderBindingsState::default();
        state
            .apply(ReaderBindingsEvent::Hydrate {
                bindings: vec![],
                radial_config: default_radial_value(),
                catalog: sample_catalog(),
                bindings_runtime: true,
                invert_wheel_direction: false,
                wheel_paging: WheelPaging::default(),
                conflicts: vec![],
            })
            .unwrap();
        assert!(
            state
                .apply(ReaderBindingsEvent::DeleteRadialMenu {
                    menu_id: "default".into()
                })
                .is_err()
        );
        state
            .apply(ReaderBindingsEvent::AddRadialMenu {
                menu_id: "menu-2".into(),
                name: "阅读快捷".into(),
            })
            .unwrap();
        assert_eq!(state.view().data.radial_menus.len(), 2);
        state
            .apply(ReaderBindingsEvent::AddRadialItemAtSlot {
                level: 1,
                slot_index: 0,
                item_id: "item-1".into(),
                label: "下一页".into(),
                action_id: "reader.next-page".into(),
                conflicts: vec![],
            })
            .unwrap();
        assert!(state.view().data.selected_radial_item.is_some());
        state
            .apply(ReaderBindingsEvent::DeleteRadialMenu {
                menu_id: "menu-2".into(),
            })
            .unwrap();
        assert_eq!(state.view().data.radial_menus.len(), 1);
    }

    #[test]
    fn discard_changes_restores_persisted_snapshot() {
        let mut state = ReaderBindingsState::default();
        state
            .apply(ReaderBindingsEvent::Hydrate {
                bindings: vec![json!({
                    "id": "orig",
                    "action": "reader.next-page",
                    "context": "reader",
                    "enabled": true,
                    "input": { "device": "keyboard", "code": "KeyN" }
                })],
                radial_config: default_radial_value(),
                catalog: sample_catalog(),
                bindings_runtime: true,
                invert_wheel_direction: false,
                wheel_paging: WheelPaging::default(),
                conflicts: vec![],
            })
            .unwrap();
        state
            .apply(ReaderBindingsEvent::RemoveBinding {
                binding_id: "orig".into(),
                conflicts: vec![],
            })
            .unwrap();
        assert_eq!(state.bindings.len(), 0);
        assert!(state.view().data.dirty);

        state.apply(ReaderBindingsEvent::DiscardChanges).unwrap();
        assert_eq!(state.bindings.len(), 1);
        assert!(!state.view().data.dirty);
    }
