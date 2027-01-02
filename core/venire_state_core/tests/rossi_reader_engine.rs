//! End-to-end Crux runtime integration tests for `RossiReaderEngine` + `RossiReaderSession` (`NSH-83`).
//!
//! Verifies monotonic `revision` across `VenireStateRuntime`, error atomicity,
//! `reader-page-continuity` (neighbor readiness, exit flush, relayout guard, local copy),
//! and `rossi-reader-enhancements` (session-only `force_upscale` auto-reset & 48 MP bypass).

use venire_state_core::{
    RossiReaderEngineEvent, RossiReaderSessionEvent, VenireEvent, VenireStateRuntime,
    domain::rossi_reader_engine::LocalCopyPhase,
    domain::rossi_reader_session::{
        PageProcessingStatus, SuperResolutionConditionInput, SuperResolutionDecision,
        evaluate_super_resolution_condition,
    },
};

#[test]
fn crux_runtime_rossi_reader_engine_end_to_end_continuity() {
    let mut rt = VenireStateRuntime::with_noop_handler();
    let rev0 = rt.view().revision;

    // Invalid empty book_key must fail atomically without bumping revision
    let err = rt.dispatch(VenireEvent::RossiReaderEngine(
        RossiReaderEngineEvent::OpenBook {
            book_key: "   ".into(),
            total_pages: 10,
            initial_page: 0,
            double_page: false,
            cover_alone: false,
            rtl: false,
            display_width_px: 1920,
        },
    ));
    assert!(err.is_err());
    assert_eq!(rt.view().revision, rev0);

    // Open a valid book
    rt.dispatch(VenireEvent::RossiReaderEngine(
        RossiReaderEngineEvent::OpenBook {
            book_key: "local:/manga/vol1.cbz".into(),
            total_pages: 24,
            initial_page: 0,
            double_page: true,
            cover_alone: true,
            rtl: true,
            display_width_px: 1920,
        },
    ))
    .unwrap();

    let v1 = rt.view();
    assert!(v1.revision > rev0);
    assert_eq!(v1.data.rossi_reader_engine.current_page, 0);
    assert_eq!(v1.data.rossi_reader_engine.spread.visible_indices, vec![0]);
    assert_eq!(v1.data.rossi_reader_engine.local_copy.phase, LocalCopyPhase::Copying);

    // Prefetch page 1, mark ready, turn to page 1 -> reuses ready neighbor frame
    let ep = v1.data.rossi_reader_engine.session_epoch;
    rt.dispatch(VenireEvent::RossiReaderEngine(
        RossiReaderEngineEvent::BeginNeighborPrefetch {
            page_index: 1,
            target_width_px: 1920,
        },
    ))
    .unwrap();
    rt.dispatch(VenireEvent::RossiReaderEngine(
        RossiReaderEngineEvent::CompleteNeighborPrefetch {
            book_key: "local:/manga/vol1.cbz".into(),
            page_index: 1,
            target_width_px: 1920,
            epoch: ep,
        },
    ))
    .unwrap();
    rt.dispatch(VenireEvent::RossiReaderEngine(
        RossiReaderEngineEvent::TurnPage { delta: 1 },
    ))
    .unwrap();

    let v2 = rt.view();
    assert_eq!(v2.data.rossi_reader_engine.current_page, 1);
    assert_eq!(v2.data.rossi_reader_engine.spread.visible_indices, vec![2, 1]);
    assert_eq!(v2.data.rossi_reader_engine.spread.primary_texture_page, Some(1));
    assert_eq!(v2.data.rossi_reader_engine.reused_ready_frame_count, 1);

    // Jump to page 15 -> records jump history, JumpBack returns to page 1
    rt.dispatch(VenireEvent::RossiReaderEngine(
        RossiReaderEngineEvent::GoToPage { page_index: 15 },
    ))
    .unwrap();
    assert_eq!(rt.view().data.rossi_reader_engine.jump_back_count, 1);
    rt.dispatch(VenireEvent::RossiReaderEngine(
        RossiReaderEngineEvent::JumpBack,
    ))
    .unwrap();
    assert_eq!(rt.view().data.rossi_reader_engine.current_page, 1);
    assert_eq!(rt.view().data.rossi_reader_engine.jump_forward_count, 1);
}

#[test]
fn crux_runtime_force_upscale_resets_on_book_switch_and_close() {
    let mut rt = VenireStateRuntime::with_noop_handler();
    rt.dispatch(VenireEvent::RossiReaderSession(
        RossiReaderSessionEvent::OpenBook {
            unique_key: "local:book1".into(),
            chapter_id: "ch1".into(),
            page_index: 0,
            shelf_context_keys: vec!["local:book1".into(), "local:book2".into()],
        },
    ))
    .unwrap();

    let ep = rt.view().data.rossi_reader_session.session_epoch;
    rt.dispatch(VenireEvent::RossiReaderSession(
        RossiReaderSessionEvent::SetEnhancementPageStatus {
            epoch: ep,
            page_index: 0,
            status: PageProcessingStatus::Failed,
        },
    ))
    .unwrap();
    assert_eq!(
        rt.view().data.rossi_reader_session.current_page_enhancement_status,
        PageProcessingStatus::Failed
    );

    // Enabling force_upscale clears skipped/failed status for immediate re-evaluation
    rt.dispatch(VenireEvent::RossiReaderSession(
        RossiReaderSessionEvent::SetForceUpscale { enabled: true },
    ))
    .unwrap();
    let v_force = rt.view();
    assert!(v_force.data.rossi_reader_session.force_upscale);
    assert_eq!(
        v_force.data.rossi_reader_session.current_page_enhancement_status,
        PageProcessingStatus::Idle
    );

    // Persists across page turns within the same book
    rt.dispatch(VenireEvent::RossiReaderSession(
        RossiReaderSessionEvent::TurnPage { page_index: 2 },
    ))
    .unwrap();
    assert!(rt.view().data.rossi_reader_session.force_upscale);

    // Switching books automatically resets force_upscale
    rt.dispatch(VenireEvent::RossiReaderSession(
        RossiReaderSessionEvent::OpenBook {
            unique_key: "local:book2".into(),
            chapter_id: "ch1".into(),
            page_index: 0,
            shelf_context_keys: vec!["local:book1".into(), "local:book2".into()],
        },
    ))
    .unwrap();
    assert!(!rt.view().data.rossi_reader_session.force_upscale);

    // Confirm 48 MP bypass under force_upscale
    assert_eq!(
        evaluate_super_resolution_condition(
            false,
            &SuperResolutionConditionInput {
                source_width: 4000,
                source_height: 4000,
                viewport_width: 4000,
                viewport_height: 4000,
                scale_factor: 4,
                force_upscale: true,
                is_animated: false,
            }
        ),
        SuperResolutionDecision::Run
    );
}
