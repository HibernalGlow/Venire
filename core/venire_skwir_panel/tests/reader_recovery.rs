use venire_skwir_panel::{
    ReaderDirection, ReaderRecoveryController, ReaderViewportState, RecoveryAction, RecoveryFault,
};

fn sample_viewport() -> ReaderViewportState {
    ReaderViewportState {
        session_id: "sess-47".to_string(),
        page_index: 14,
        direction: ReaderDirection::DoubleRtl,
        zoom_percent: 175,
        focus_x: 0.32,
        focus_y: 0.68,
        generation: 1,
    }
}

#[test]
fn all_four_faults_trigger_at_most_one_rebuild_and_preserve_viewport() {
    for fault in [
        RecoveryFault::DeviceLost,
        RecoveryFault::FirstFrameTimeout,
        RecoveryFault::BackgroundRebuild,
        RecoveryFault::BlackFrame,
    ] {
        let mut ctrl = ReaderRecoveryController::new(sample_viewport());

        let action = ctrl.inject_fault(fault, 1);
        match action {
            RecoveryAction::RebuildCanvas {
                next_generation,
                restore,
                close_stale_generation,
            } => {
                assert_eq!(next_generation, 2);
                assert_eq!(close_stale_generation, Some(1));
                assert_eq!(restore.session_id, "sess-47");
                assert_eq!(restore.page_index, 14);
                assert_eq!(restore.direction, ReaderDirection::DoubleRtl);
                assert_eq!(restore.zoom_percent, 175);
                assert!((restore.focus_x - 0.32).abs() < 1e-6);
                assert!((restore.focus_y - 0.68).abs() < 1e-6);
                assert_eq!(restore.generation, 2);
            }
            other => panic!("expected RebuildCanvas for {fault:?}, got {other:?}"),
        }

        assert_eq!(ctrl.rebuild_attempts(), 1);
        assert_eq!(ctrl.pending_rebuild_generation(), Some(2));
        assert_eq!(ctrl.close_count(1), 1);

        // Stale frame from generation 1 is rejected; generation 2 confirms cleanly.
        assert!(!ctrl.confirm_first_frame(1));
        assert!(ctrl.confirm_first_frame(2));
        assert_eq!(ctrl.pending_rebuild_generation(), None);
    }
}

#[test]
fn second_fault_falls_back_to_legacy_route_with_single_close_semantics() {
    let mut ctrl = ReaderRecoveryController::new(sample_viewport());

    // First fault: DeviceLost -> single rebuild to generation 2.
    assert!(matches!(
        ctrl.inject_fault(RecoveryFault::DeviceLost, 1),
        RecoveryAction::RebuildCanvas {
            next_generation: 2,
            close_stale_generation: Some(1),
            ..
        }
    ));
    // Redundant manual close on generation 1 must be a no-op (single close).
    assert!(!ctrl.close_stale_reference(1));
    assert_eq!(ctrl.close_count(1), 1);

    // User zooms/pans slightly on generation 2 before a second fault hits.
    ctrl.update_viewport(15, ReaderDirection::Rtl, 200, 0.75, 0.25);

    // Second fault: BlackFrame on generation 2 -> fallback to legacy route.
    let fallback = ctrl.inject_fault(RecoveryFault::BlackFrame, 2);
    match fallback {
        RecoveryAction::FallbackToLegacyRoute {
            restore,
            reason,
            close_stale_generation,
        } => {
            assert_eq!(reason, RecoveryFault::BlackFrame);
            assert_eq!(close_stale_generation, Some(2));
            assert_eq!(restore.page_index, 15);
            assert_eq!(restore.direction, ReaderDirection::Rtl);
            assert_eq!(restore.zoom_percent, 200);
            assert!((restore.focus_x - 0.75).abs() < 1e-6);
            assert!((restore.focus_y - 0.25).abs() < 1e-6);
        }
        other => panic!("expected FallbackToLegacyRoute, got {other:?}"),
    }

    assert!(ctrl.is_fallen_back());
    assert_eq!(ctrl.rebuild_attempts(), 1);
    assert_eq!(ctrl.close_count(2), 1);
    assert!(!ctrl.close_stale_reference(2));
    assert_eq!(ctrl.close_count(2), 1);

    // Subsequent faults and frame confirmations after fallback are ignored.
    assert_eq!(
        ctrl.inject_fault(RecoveryFault::FirstFrameTimeout, 2),
        RecoveryAction::NoOp
    );
    assert!(!ctrl.confirm_first_frame(2));
}

#[test]
fn stale_generation_faults_are_ignored() {
    let mut ctrl = ReaderRecoveryController::new(sample_viewport());
    assert_eq!(
        ctrl.inject_fault(RecoveryFault::BackgroundRebuild, 99),
        RecoveryAction::NoOp
    );
    assert_eq!(ctrl.rebuild_attempts(), 0);
    assert_eq!(ctrl.close_count(1), 0);
    assert!(!ctrl.is_fallen_back());
}
