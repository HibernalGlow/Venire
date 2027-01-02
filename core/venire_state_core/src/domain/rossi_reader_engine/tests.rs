use super::*;
use std::collections::HashSet;

/// Rosier `viewer/pages.rs` + `reader-page-continuity`: single/double/cover-alone/RTL spread & primary texture owner.
#[test]
fn spread_decision_and_step_turn_matrix() {
    let s = resolve_visible_spread(0, 6, true, true, false);
    assert_eq!(s.visible_indices, vec![0]);
    assert_eq!(s.primary_texture_page, Some(0));
    assert_eq!(s.secondary_page, None);

    let pair_rtl = resolve_visible_spread(1, 6, true, true, true);
    assert_eq!(pair_rtl.visible_indices, vec![2, 1]);
    assert_eq!(pair_rtl.primary_texture_page, Some(1));
    assert_eq!(pair_rtl.secondary_page, Some(2));

    assert_eq!(step_page_turn(0, 6, true, true, 1), 1);
    assert_eq!(step_page_turn(1, 6, true, true, 1), 3);
    assert_eq!(step_page_turn(3, 6, true, true, -1), 1);
    assert_eq!(step_page_turn(1, 6, true, true, -1), 0);
}

/// `reader-page-continuity`: neighbor prefetch reuse on sharp turn, stale epoch/width rejection, real-width preservation.
#[test]
fn neighbor_prefetch_continuity_and_stale_fencing() {
    let mut st = RossiReaderEngineState::default();
    let (changed, _) = st.apply(RossiReaderEngineEvent::OpenBook {
        book_key: "local:/a.cbz".into(),
        total_pages: 10,
        initial_page: 2,
        double_page: false,
        cover_alone: false,
        rtl: false,
        display_width_px: 1920,
    });
    assert!(changed);
    let ep1 = st.view().session_epoch;

    st.apply(RossiReaderEngineEvent::BeginNeighborPrefetch {
        page_index: 3,
        target_width_px: 1920,
    });
    // Real width arrives and does NOT exceed target_width_px -> slot preserved
    let (invalidated, _) = st.apply(RossiReaderEngineEvent::UpdateNeighborRealWidth {
        page_index: 3,
        required_width_px: 1600,
    });
    assert!(!invalidated);

    // Stale epoch completion rejected
    let (accepted_stale, _) = st.apply(RossiReaderEngineEvent::CompleteNeighborPrefetch {
        book_key: "local:/a.cbz".into(),
        page_index: 3,
        target_width_px: 1920,
        epoch: ep1 + 99,
    });
    assert!(!accepted_stale);

    // Matching completion marks neighbor ready
    let (accepted, _) = st.apply(RossiReaderEngineEvent::CompleteNeighborPrefetch {
        book_key: "local:/a.cbz".into(),
        page_index: 3,
        target_width_px: 1920,
        epoch: ep1,
    });
    assert!(accepted);
    assert_eq!(st.view().ready_neighbor_pages, vec![3]);

    // Turning to page 3 reuses the ready neighbor frame without re-decoding
    st.apply(RossiReaderEngineEvent::TurnPage { delta: 1 });
    assert_eq!(st.view().current_page, 3);
    assert_eq!(st.view().reused_ready_frame_count, 1);
}

/// `reader-page-continuity`: repeated ReaderReady idempotency, in-flight save + exit flush, webtoon relayout suppression.
#[test]
fn progress_continuity_exit_flush_and_relayout_guard() {
    let mut st = RossiReaderEngineState::default();
    st.apply(RossiReaderEngineEvent::OpenBook {
        book_key: "local:/b.cbz".into(),
        total_pages: 20,
        initial_page: 0,
        double_page: false,
        cover_alone: false,
        rtl: false,
        display_width_px: 1200,
    });
    // Initial restore works before user turns
    assert!(st.apply(RossiReaderEngineEvent::ReaderReady { restored_page: Some(4) }).0);
    assert_eq!(st.view().current_page, 4);

    // User turns to page 5 -> repeated ReaderReady must NOT overwrite page 5
    st.apply(RossiReaderEngineEvent::TurnPage { delta: 1 });
    assert_eq!(st.view().current_page, 5);
    assert!(!st.apply(RossiReaderEngineEvent::ReaderReady { restored_page: Some(4) }).0);
    assert_eq!(st.view().current_page, 5);

    // Start periodic save at page 5, user turns to page 7 and closes before save finishes
    let (_, eff1) = st.apply(RossiReaderEngineEvent::BeginProgressSave);
    assert_eq!(
        eff1,
        vec![RossiReaderEngineEffect::PersistProgress {
            book_key: "local:/b.cbz".into(),
            page_index: 5,
            is_exit_flush: false,
        }]
    );
    st.apply(RossiReaderEngineEvent::GoToPage { page_index: 7 });
    let (_, eff_close) = st.apply(RossiReaderEngineEvent::CloseBook);
    assert!(eff_close.is_empty());
    assert!(st.view().progress.exit_flush_pending);

    // Completing save for page 5 immediately triggers exit flush for page 7
    let (_, eff_flush) = st.apply(RossiReaderEngineEvent::CompleteProgressSave { saved_page: 5 });
    assert_eq!(
        eff_flush,
        vec![RossiReaderEngineEffect::PersistProgress {
            book_key: "local:/b.cbz".into(),
            page_index: 7,
            is_exit_flush: true,
        }]
    );

    // Completing exit flush finishes closing the book
    let (_, _) = st.apply(RossiReaderEngineEvent::CompleteProgressSave { saved_page: 7 });
    assert_eq!(st.view().book_key, None);

    // Relayout suppression test
    st.apply(RossiReaderEngineEvent::OpenBook {
        book_key: "local:/webtoon.cbz".into(),
        total_pages: 30,
        initial_page: 10,
        double_page: false,
        cover_alone: false,
        rtl: false,
        display_width_px: 1080,
    });
    st.apply(RossiReaderEngineEvent::BeginRelayout { remapped_page: 12 });
    assert!(!st.apply(RossiReaderEngineEvent::ReportViewportPage { page_index: 9 }).0);
    assert_eq!(st.view().current_page, 12);
    st.apply(RossiReaderEngineEvent::EndRelayout);
    assert!(st.apply(RossiReaderEngineEvent::ReportViewportPage { page_index: 13 }).0);
    assert_eq!(st.view().current_page, 13);
}

/// `reader-page-continuity`: local read temp copy default enabled + mid-copy book switch cleanup.
#[test]
fn local_copy_lifecycle_and_stale_cleanup() {
    let mut st = RossiReaderEngineState::default();
    assert!(st.view().local_copy.enabled);

    let (_, eff_open) = st.apply(RossiReaderEngineEvent::OpenBook {
        book_key: "local:/slow_usb.cbz".into(),
        total_pages: 5,
        initial_page: 0,
        double_page: false,
        cover_alone: false,
        rtl: false,
        display_width_px: 1280,
    });
    let ep1 = st.view().local_copy.copy_epoch;
    assert_eq!(
        eff_open,
        vec![RossiReaderEngineEffect::StartLocalCopy {
            book_key: "local:/slow_usb.cbz".into(),
            copy_epoch: ep1,
        }]
    );

    // Leave book mid-copy; stale completion must emit cleanup and never attach to session
    st.apply(RossiReaderEngineEvent::CloseBook);
    let (accepted, eff_stale) = st.apply(RossiReaderEngineEvent::CompleteLocalCopy {
        copy_epoch: ep1,
        copy_path: "/tmp/session-1/slow_usb.cbz".into(),
    });
    assert!(!accepted);
    assert_eq!(
        eff_stale,
        vec![RossiReaderEngineEffect::CleanupLocalCopy {
            copy_path: "/tmp/session-1/slow_usb.cbz".into(),
        }]
    );
}

/// Jump history stack + RTL track marks + prefetch batching + virtualized viewport.
#[test]
fn jump_history_prefetch_and_virtualized_viewport() {
    let mut jh = JumpHistoryState::default();
    assert!(!jh.record_jump(0, 1, 20)); // adjacent ignored
    assert!(jh.record_jump(0, 10, 20));
    assert!(jh.record_jump(10, 18, 20));
    let marks_rtl = jh.collect_marks(18, 20, true);
    assert_eq!(marks_rtl.len(), 2);
    assert_eq!(marks_rtl[0].page_index, 10);
    assert_eq!(jh.step_back(18, 20), Some(10));
    assert_eq!(jh.step_forward(10, 20), Some(18));

    let tasks = compute_prefetch_window(
        5,
        20,
        PrefetchWindowOptions {
            epoch: Some(3),
            include_current: Some(true),
            ..Default::default()
        },
    );
    assert_eq!(tasks.len(), 1 + ROSSI_PREFETCH_FORWARD_WINDOW + ROSSI_PREFETCH_BACKWARD_WINDOW);
    let mut req = HashSet::new();
    req.insert((3, 5));
    let batch = select_next_prefetch_batch(&tasks, &req, ROSSI_PREFETCH_MAX_ONLINE_CONCURRENCY);
    assert_eq!(batch.len(), 3);
    assert!(is_stale_prefetch_result(2, 3));
    assert!(!is_stale_prefetch_result(3, 3));

    let empty_vp = compute_virtualized_viewport(&[], 0.0, 800.0, &VirtualizedViewportOptions::default());
    assert_eq!(empty_vp.end_index, -1);
}
