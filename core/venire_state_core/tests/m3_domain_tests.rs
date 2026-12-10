use std::sync::Arc;

use venire_state_core::{
    ArtistWorkspaceEvent, ArtistWorkspaceTab, NoopHostHandler, NovelProgressEvent, RuntimeConfig,
    StateError, VenireEvent, VenireStateRuntime,
};

#[tokio::test]
async fn novel_progress_clamping_nan_rejection_and_finish_reset() {
    let runtime = VenireStateRuntime::new(Arc::new(NoopHostHandler), RuntimeConfig::default());

    let bad_nan = runtime.dispatch(VenireEvent::NovelProgress(
        NovelProgressEvent::UpdateProgress {
            novel_id: "novel:1".into(),
            chapter_index: 0,
            char_offset: 10,
            total_chars: Some(100),
            progress: f32::NAN,
        },
    ));
    assert!(matches!(bad_nan, Err(StateError::NonFiniteProgress)));
    assert_eq!(runtime.view().revision, 0);

    let r1 = runtime
        .dispatch(VenireEvent::NovelProgress(
            NovelProgressEvent::UpdateProgress {
                novel_id: "novel:1".into(),
                chapter_index: 2,
                char_offset: 540,
                total_chars: Some(1000),
                progress: 1.4,
            },
        ))
        .expect("update clamps to 1.0");
    assert_eq!(r1, 1);

    let view = runtime.view();
    assert_eq!(
        view.data.novel_progress.last_read_novel_id.as_deref(),
        Some("novel:1")
    );
    assert_eq!(view.data.novel_progress.total_tracked, 1);
    assert_eq!(view.data.novel_progress.finished_count, 1);
    assert!((view.data.novel_progress.entries[0].progress - 1.0).abs() < f32::EPSILON);

    // Reset clears tracking and bumps revision.
    let r2 = runtime
        .dispatch(VenireEvent::NovelProgress(
            NovelProgressEvent::ResetProgress {
                novel_id: "novel:1".into(),
            },
        ))
        .expect("reset");
    assert_eq!(r2, 2);
    let view2 = runtime.view();
    assert_eq!(view2.data.novel_progress.total_tracked, 0);
    assert_eq!(view2.data.novel_progress.last_read_novel_id, None);
}

#[tokio::test]
async fn artist_workspace_multi_site_isolation_tabs_and_follow_state() {
    let runtime = VenireStateRuntime::new(Arc::new(NoopHostHandler), RuntimeConfig::default());

    runtime
        .dispatch(VenireEvent::ArtistWorkspace(
            ArtistWorkspaceEvent::SetFollow {
                source_id: "Danbooru".into(),
                artist_id: "ptilopsis".into(),
                following: true,
            },
        ))
        .expect("follow external artist");

    runtime
        .dispatch(VenireEvent::ArtistWorkspace(
            ArtistWorkspaceEvent::OpenArtist {
                source_id: "Danbooru".into(),
                artist_id: "ptilopsis".into(),
                display_name: "Ptilopsis".into(),
            },
        ))
        .expect("open external artist");

    runtime
        .dispatch(VenireEvent::ArtistWorkspace(
            ArtistWorkspaceEvent::SelectTab {
                tab: ArtistWorkspaceTab::Bookmarks,
            },
        ))
        .expect("select tab");

    runtime
        .dispatch(VenireEvent::ArtistWorkspace(
            ArtistWorkspaceEvent::SetTagFilter {
                tag: Some("  arknights  ".into()),
            },
        ))
        .expect("set tag filter");

    let snap = runtime.view();
    let active = snap.data.artist_workspace.active.expect("active artist");
    assert_eq!(active.source_id, "danbooru");
    assert_eq!(active.artist_id, "ptilopsis");
    assert_eq!(active.active_tab, ArtistWorkspaceTab::Bookmarks);
    assert_eq!(active.tag_filter.as_deref(), Some("arknights"));
    assert!(active.is_following);
    assert_eq!(
        snap.data.artist_workspace.recent_artist_keys,
        vec!["danbooru:ptilopsis".to_string()]
    );

    runtime
        .dispatch(VenireEvent::ArtistWorkspace(
            ArtistWorkspaceEvent::CloseArtist,
        ))
        .expect("close artist");
    assert!(runtime.view().data.artist_workspace.active.is_none());
}
