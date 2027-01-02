pub mod engine;
mod engine_persistence;
mod engine_projection;
pub mod ffi;
pub mod model;
pub mod placement;
pub mod retention;

pub use engine::{BubbleEngine, MAX_VISIBLE_COLLAPSED, MAX_VISIBLE_EXPANDED};
pub use model::{
    BubbleBarVisualState, BubbleEngineSnapshot, PersistedBubbleState, PersistedWorkspaceItem,
    SpecialPanelKind, WorkspaceBubbleItem, WorkspaceBubbleKind, WorkspaceWindowMode,
};
pub use placement::{
    MobileBubblePlacement, MobileBubblePlacementDecision, MobileBubblePlacementInput,
    resolve_mobile_bubble_placement,
};
pub use retention::{
    DEFAULT_CRITICAL_MEMORY_LIVE_COUNT, DEFAULT_CRITICAL_MEMORY_RATIO,
    DEFAULT_HIGH_MEMORY_LIVE_COUNT, DEFAULT_HIGH_MEMORY_RATIO, DEFAULT_MAX_RETAINED_CACHE_BYTES,
    DEFAULT_WORKSPACE_BASE_BYTES, LRU_ACTIVE_LIMIT, WorkspaceMemorySnapshot,
    WorkspaceResourceUsage, WorkspaceRetentionConfig, compute_dormant_workspace_ids,
    estimate_artist_workspace_bytes, estimate_novel_workspace_bytes, estimate_special_panel_bytes,
};

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::BTreeMap;

    #[test]
    fn artist_window_controls_distinguish_back_collapse_and_close() {
        let mut engine = BubbleEngine::new(Vec::new(), None, WorkspaceRetentionConfig::default());
        let search = engine.open_special_panel(
            SpecialPanelKind::Search,
            true,
            true,
            Some(WorkspaceWindowMode::Fullscreen),
            None,
        );
        let artist = engine.open_artist(
            "1001".into(), "Artist".into(), String::new(), false, true, None, None,
        );
        assert!(artist.pinned_as_bubble);
        engine.toggle_floating_mode(None);
        assert_eq!(engine.snapshot().window_mode, WorkspaceWindowMode::Floating);
        engine.toggle_floating_mode(None);
        assert_eq!(engine.snapshot().window_mode, WorkspaceWindowMode::Fullscreen);
        assert!(engine.navigate_back_in_workspace(None));
        assert_eq!(engine.effective_selected_id(), Some(search.workspace_id.as_str()));

        assert!(engine.select_workspace(&artist.workspace_id, true, true, None));
        engine.set_window_mode(WorkspaceWindowMode::Collapsed, None);
        assert_eq!(engine.effective_selected_id(), None);
        assert_eq!(engine.workspaces().len(), 2);
        assert!(engine.select_workspace(&artist.workspace_id, true, true, None));
        assert!(engine.dismiss_workspace(&artist.workspace_id, None));
        assert_eq!(engine.workspaces().len(), 1);
        assert_eq!(engine.workspaces()[0].workspace_id, search.workspace_id);
    }

    #[test]
    fn back_stack_unwinds_local_detail_then_previous_bubble_then_feed() {
        let mut engine = BubbleEngine::new(Vec::new(), None, WorkspaceRetentionConfig::default());
        let artist = engine.open_artist(
            "1001".into(),
            "白面鸮画师".into(),
            "".into(),
            false,
            true,
            None,
            None,
        );
        let search = engine.open_special_panel(
            SpecialPanelKind::Search,
            true,
            true,
            Some(WorkspaceWindowMode::Floating),
            None,
        );

        assert_eq!(engine.effective_selected_id(), Some(search.workspace_id.as_str()));
        assert!(engine.open_local_detail(&search.workspace_id, "illust-401".into(), None));
        assert!(engine.open_local_detail(&search.workspace_id, "illust-402".into(), None));

        // 1. 弹出局部详情 402
        assert!(engine.navigate_back_in_workspace(None));
        assert_eq!(
            engine.active_workspace().unwrap().local_detail_stack,
            vec!["illust-401"]
        );
        // 2. 弹出局部详情 401
        assert!(engine.navigate_back_in_workspace(None));
        assert!(engine.active_workspace().unwrap().local_detail_stack.is_empty());
        // 3. 退回上一层画师气泡
        assert!(engine.navigate_back_in_workspace(None));
        assert_eq!(engine.effective_selected_id(), Some(artist.workspace_id.as_str()));
        assert!(engine.is_workspace_focused());
        // 4. 退回主界面（气泡仍保留）
        assert!(engine.navigate_back_in_workspace(None));
        assert!(!engine.is_workspace_focused());
        assert_eq!(engine.workspaces().len(), 2);
    }

    #[test]
    fn unpinned_novel_auto_dismisses_on_back_while_pinned_stays() {
        let mut engine = BubbleEngine::new(Vec::new(), None, WorkspaceRetentionConfig::default());
        engine.open_novel(
            "novel:10".into(),
            "直开小说".into(),
            "".into(),
            0.25,
            true,
            None,
            false,
            None,
        );
        assert_eq!(engine.workspaces().len(), 1);
        assert!(engine.navigate_back_in_workspace(None));
        assert!(engine.workspaces().is_empty());

        engine.open_novel(
            "novel:20".into(),
            "固定小说".into(),
            "".into(),
            0.5,
            true,
            None,
            false,
            None,
        );
        engine.pin_workspace_as_bubble("novel:20", None);
        assert_eq!(engine.workspaces().len(), 1);
        assert!(!engine.is_workspace_focused());
        assert!(engine.workspaces()[0].pinned_as_bubble);
    }

    #[test]
    fn lru_dormancy_and_critical_memory_pressure_trim() {
        let mut engine = BubbleEngine::new(Vec::new(), None, WorkspaceRetentionConfig::default());
        for i in 1..=7 {
            engine.open_artist(
                i.to_string(),
                format!("画师{i}"),
                "".into(),
                false,
                true,
                None,
                None,
            );
        }

        assert_eq!(engine.visible_collapsed_bubbles().len(), 2);
        assert_eq!(engine.visible_expanded_bubbles().len(), 5);
        assert_eq!(engine.overflow_workspaces().len(), 2);
        assert!(engine.live_workspace_count() <= LRU_ACTIVE_LIMIT);

        let recycled = engine.trim_under_memory_pressure(Some(WorkspaceMemorySnapshot {
            used_bytes: 950,
            max_bytes: 1000,
        }));
        assert!(recycled > 0);
        assert_eq!(engine.live_workspace_count(), DEFAULT_CRITICAL_MEMORY_LIVE_COUNT);
    }

    #[test]
    fn swipe_cycle_and_generic_rossi_custom_workspace() {
        let mut engine = BubbleEngine::new(Vec::new(), None, WorkspaceRetentionConfig::default());
        let manga = WorkspaceBubbleItem {
            workspace_id: "manga:42".into(),
            display_title: "迷宫饭".into(),
            kind: WorkspaceBubbleKind::Manga,
            custom_kind: Some("rossi_reader".into()),
            artist_id: String::new(),
            avatar_url: None,
            item_count: 97,
            progress: 0.68,
            chapter_count: 97,
            special_panel_kind: None,
            last_used_at: 0,
            dormant: false,
            background_loading: false,
            pinned_as_bubble: true,
            preferred_window_mode: WorkspaceWindowMode::Fullscreen,
            local_detail_stack: Vec::new(),
            metadata: BTreeMap::from([("source".into(), "rossi".into())]),
        };
        engine.open_or_focus(manga, true, None);
        engine.open_artist("2".into(), "A".into(), "".into(), false, true, None, None);

        assert_eq!(engine.effective_selected_id(), Some("ws-1"));
        assert!(engine.swipe_cycle_workspace(1, None));
        assert_eq!(engine.effective_selected_id(), Some("manga:42"));

        let persisted = engine.to_persisted_state();
        let mut restored = BubbleEngine::new(Vec::new(), None, WorkspaceRetentionConfig::default());
        restored.restore_from_persisted(Some(persisted), None);
        assert_eq!(restored.workspaces().len(), 2);
        assert_eq!(restored.effective_selected_id(), Some("manga:42"));
    }

    #[test]
    fn mobile_placement_is_strictly_mutually_exclusive() {
        for placement in [
            MobileBubblePlacement::InTopBar,
            MobileBubblePlacement::InBottomDock,
            MobileBubblePlacement::FloatingAboveDock,
        ] {
            for collapsed in [false, true] {
                let d = resolve_mobile_bubble_placement(MobileBubblePlacementInput {
                    is_phone: true,
                    has_workspaces: true,
                    placement,
                    bar_state: BubbleBarVisualState::Collapsed,
                    top_bar_collapsed: collapsed,
                    workspace_bubbles_in_bottom_dock: false,
                    is_workspace_focused: false,
                });
                let active = (d.show_in_top_bar as u8)
                    + (d.show_in_bottom_dock as u8)
                    + (d.show_floating_capsule as u8);
                assert_eq!(active, 1);
            }
        }
    }

    #[test]
    fn file_persistence_roundtrip_and_restore_toggle() {
        let dir = std::env::temp_dir().join(format!(
            "venire_bubbles_test_{}",
            std::process::id()
        ));
        let file_path = dir.join("bubbles_state.json");
        let _ = BubbleEngine::clear_persisted_file(&file_path);

        let mut engine = BubbleEngine::new(Vec::new(), None, WorkspaceRetentionConfig::default());
        engine.open_artist(
            "3001".into(),
            "画师持久化".into(),
            "https://example.com/a.jpg".into(),
            false,
            true,
            Some(WorkspaceWindowMode::Fullscreen),
            None,
        );
        engine.open_novel(
            "novel:99".into(),
            "持久化小说".into(),
            "".into(),
            0.42,
            true,
            Some(WorkspaceWindowMode::Floating),
            true,
            None,
        );
        engine.save_to_file(&file_path).expect("save_to_file should succeed");
        assert!(file_path.exists());

        // 1. 开关关闭时跳过恢复，保持空态
        let mut disabled_engine =
            BubbleEngine::new(Vec::new(), None, WorkspaceRetentionConfig::default());
        let loaded_disabled = disabled_engine
            .load_from_file(&file_path, false, true, None)
            .expect("load disabled should succeed");
        assert!(!loaded_disabled);
        assert!(disabled_engine.workspaces().is_empty());

        // 2. 开关开启 + collapse_window_on_restore = true：恢复气泡但不抢占首页
        let mut restored =
            BubbleEngine::new(Vec::new(), None, WorkspaceRetentionConfig::default());
        let loaded = restored
            .load_from_file(&file_path, true, true, None)
            .expect("load enabled should succeed");
        assert!(loaded);
        assert_eq!(restored.workspaces().len(), 2);
        assert_eq!(restored.snapshot().window_mode, WorkspaceWindowMode::Collapsed);
        assert_eq!(restored.snapshot().bar_state, BubbleBarVisualState::Collapsed);
        assert!(!restored.is_workspace_focused());

        // 3. 清理快照文件后再次加载返回 false
        BubbleEngine::clear_persisted_file(&file_path).expect("clear should succeed");
        assert!(!file_path.exists());
        let mut after_clear =
            BubbleEngine::new(Vec::new(), None, WorkspaceRetentionConfig::default());
        assert!(!after_clear.load_from_file(&file_path, true, true, None).unwrap());
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn multi_bubble_to_single_defaults_to_fullscreen_and_updates_preference() {
        let mut engine = BubbleEngine::new(Vec::new(), None, WorkspaceRetentionConfig::default());
        let first = engine.open_special_panel(
            SpecialPanelKind::Search,
            false,
            true,
            Some(WorkspaceWindowMode::Floating),
            None,
        );
        engine.open_special_panel(
            SpecialPanelKind::Settings,
            false,
            true,
            Some(WorkspaceWindowMode::Floating),
            None,
        );
        assert_eq!(engine.snapshot().window_mode, WorkspaceWindowMode::Floating);

        assert!(engine.dismiss_workspace(&format!("ws-2"), None));
        assert_eq!(engine.workspaces().len(), 1);
        assert_eq!(engine.snapshot().window_mode, WorkspaceWindowMode::Fullscreen);
        assert_eq!(
            engine.workspaces()[0].preferred_window_mode,
            WorkspaceWindowMode::Fullscreen
        );
        assert_eq!(engine.effective_selected_id(), Some(first.workspace_id.as_str()));

        // 收起后重新进入仍保持全屏默认
        engine.collapse_to_feed();
        assert!(engine.select_workspace(&first.workspace_id, true, true, None));
        assert_eq!(engine.snapshot().window_mode, WorkspaceWindowMode::Fullscreen);
    }

    #[test]
    fn multi_bubble_to_single_honors_configured_floating_mode() {
        let mut engine = BubbleEngine::new(Vec::new(), None, WorkspaceRetentionConfig::default());
        engine.set_single_bubble_window_mode(WorkspaceWindowMode::Floating);
        engine.open_special_panel(
            SpecialPanelKind::Search,
            false,
            true,
            Some(WorkspaceWindowMode::Floating),
            None,
        );
        engine.open_special_panel(
            SpecialPanelKind::Search,
            false,
            true,
            Some(WorkspaceWindowMode::Floating),
            None,
        );

        assert!(engine.dismiss_workspace("ws-2", None));
        assert_eq!(engine.workspaces().len(), 1);
        assert_eq!(engine.snapshot().window_mode, WorkspaceWindowMode::Floating);
        assert_eq!(
            engine.workspaces()[0].preferred_window_mode,
            WorkspaceWindowMode::Floating
        );
    }

    #[test]
    fn single_bubble_dismiss_does_not_trigger_single_bubble_switch() {
        let mut engine = BubbleEngine::new(Vec::new(), None, WorkspaceRetentionConfig::default());
        engine.open_special_panel(
            SpecialPanelKind::Search,
            false,
            true,
            Some(WorkspaceWindowMode::Floating),
            None,
        );
        assert!(engine.dismiss_workspace("ws-1", None));
        assert!(engine.workspaces().is_empty());
        assert_eq!(engine.snapshot().window_mode, WorkspaceWindowMode::Collapsed);
    }

    #[test]
    fn fullscreen_jumps_ignore_old_windows_and_keep_explicit_mode_switches() {
        use WorkspaceWindowMode::{Floating, Fullscreen};
        let mut engine = BubbleEngine::new(Vec::new(), None, WorkspaceRetentionConfig::default());
        let search = engine.open_special_panel(SpecialPanelKind::Search, true, true, Some(Floating), None);
        engine.collapse_to_feed();
        let artist = engine.open_artist("42".into(), "Artist".into(), "".into(), false, true, None, None);
        assert_eq!(engine.snapshot().window_mode, Fullscreen);
        engine.select_workspace(&search.workspace_id, true, true, None);
        assert_eq!(engine.snapshot().window_mode, Fullscreen);
        engine.open_special_panel(SpecialPanelKind::Search, true, true, Some(Floating), None);
        assert_eq!(engine.snapshot().window_mode, Floating);
        engine.select_workspace(&artist.workspace_id, true, true, None);
        assert_eq!(engine.snapshot().window_mode, Floating);
        engine.collapse_to_feed();
        engine.select_workspace(&artist.workspace_id, true, true, None);
        assert_eq!(engine.snapshot().window_mode, Fullscreen);
    }

    #[test]
    fn public_ffi_json_contract_helpers_work_without_frb() {
        let mut engine = ffi::create_engine_from_json("{}");
        let resp = ffi::dispatch_engine_json(
            &mut engine,
            r#"{"op":"openArtist","artistId":"501","artistName":"纯Core画师"}"#,
        );
        assert!(resp.contains("\"ok\":true"));
        assert!(resp.contains("纯Core画师"));

        let snap = ffi::snapshot_engine_json(&engine);
        assert!(snap.contains("\"artistId\":\"501\""));

        let placement = ffi::resolve_placement_json(
            r#"{"isPhone":true,"hasWorkspaces":true,"placement":"inTopBar","barState":"collapsed","topBarCollapsed":false,"workspaceBubblesInBottomDock":false,"isWorkspaceFocused":false}"#,
        );
        assert!(placement.contains("\"showInTopBar\":true"));

        let bytes = ffi::estimate_bytes_json(
            r#"{"kind":"novel","textChars":10000,"imageCount":3}"#,
        );
        assert!(bytes > 0);
    }
}
