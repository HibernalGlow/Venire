use std::collections::BTreeSet;

use super::*;

fn profile(id: &str, name: &str, provider: &str) -> AccountProfile {
    AccountProfile {
        account_id: id.to_string(),
        display_name: name.to_string(),
        provider: provider.to_string(),
    }
}

#[test]
fn bookmark_projection_tracks_trimmed_ids_idempotency_and_host_effects() {
    let rt = VenireStateRuntime::buffered();
    assert_eq!(rt.view().revision, 0);

    // Reject before active account
    assert!(
        dispatch_and_resolve(
            &rt,
            VenireEvent::LibraryGuard(LibraryGuardEvent::SetBookmarked {
                artwork_id: "pixiv:101".to_string(),
                bookmarked: true,
            }),
        )
        .is_err()
    );
    assert_eq!(rt.view().revision, 0);

    let (changed, rev, effects) = dispatch_and_resolve(
        &rt,
        VenireEvent::AccountSync(AccountSyncEvent::RegisterAccount {
            profile: profile("acct_a", "Alice", "pixiv"),
            activate: true,
        }),
    )
    .unwrap();
    assert!(changed);
    assert_eq!(rev, 1);
    assert!(effects.is_empty());

    // Reject blank identifier atomically
    assert!(
        dispatch_and_resolve(
            &rt,
            VenireEvent::LibraryGuard(LibraryGuardEvent::SetBookmarked {
                artwork_id: "   ".to_string(),
                bookmarked: true,
            }),
        )
        .is_err()
    );
    assert_eq!(rt.view().revision, 1);

    // Add with surrounding whitespace -> trimmed & emits PersistBookmarkState effect
    let (changed, rev, effects) = dispatch_and_resolve(
        &rt,
        VenireEvent::LibraryGuard(LibraryGuardEvent::SetBookmarked {
            artwork_id: "  pixiv:202  ".to_string(),
            bookmarked: true,
        }),
    )
    .unwrap();
    assert!(changed);
    assert_eq!(rev, 2);
    assert_eq!(
        effects,
        vec![HostOperation::PersistBookmarkState {
            account_id: "acct_a".to_string(),
            artwork_id: "pixiv:202".to_string(),
            bookmarked: true,
        }]
    );

    let (changed, rev, _) = dispatch_and_resolve(
        &rt,
        VenireEvent::LibraryGuard(LibraryGuardEvent::SetBookmarked {
            artwork_id: "booru:10".to_string(),
            bookmarked: true,
        }),
    )
    .unwrap();
    assert!(changed);
    assert_eq!(rev, 3);

    // Duplicate insert is a no-op, preserves revision, emits zero effects
    let (changed, rev, effects) = dispatch_and_resolve(
        &rt,
        VenireEvent::LibraryGuard(LibraryGuardEvent::SetBookmarked {
            artwork_id: "pixiv:202".to_string(),
            bookmarked: true,
        }),
    )
    .unwrap();
    assert!(!changed);
    assert_eq!(rev, 3);
    assert!(effects.is_empty());

    let snap = rt.view();
    assert_eq!(snap.data.library_guard.bookmarked_count, 2);
    assert_eq!(
        snap.data.library_guard.bookmarked_ids,
        vec!["booru:10".to_string(), "pixiv:202".to_string()]
    );

    // Remove existing & duplicate remove no-op
    let (changed, rev, effects) = dispatch_and_resolve(
        &rt,
        VenireEvent::LibraryGuard(LibraryGuardEvent::SetBookmarked {
            artwork_id: "pixiv:202".to_string(),
            bookmarked: false,
        }),
    )
    .unwrap();
    assert!(changed);
    assert_eq!(rev, 4);
    assert_eq!(effects.len(), 1);

    let (changed, rev, effects) = dispatch_and_resolve(
        &rt,
        VenireEvent::LibraryGuard(LibraryGuardEvent::SetBookmarked {
            artwork_id: "pixiv:202".to_string(),
            bookmarked: false,
        }),
    )
    .unwrap();
    assert!(!changed);
    assert_eq!(rev, 4);
    assert!(effects.is_empty());
    assert_eq!(rt.view().data.library_guard.bookmarked_count, 1);
}

#[test]
fn keep_projection_tracks_trimmed_keys_idempotency_and_removal() {
    let rt = VenireStateRuntime::buffered();
    dispatch_and_resolve(
        &rt,
        VenireEvent::AccountSync(AccountSyncEvent::RegisterAccount {
            profile: profile("acct_k", "Kai", "booru"),
            activate: true,
        }),
    )
    .unwrap();

    assert!(
        dispatch_and_resolve(
            &rt,
            VenireEvent::LibraryGuard(LibraryGuardEvent::SetKept {
                key: " ".to_string(),
                kept: true,
            }),
        )
        .is_err()
    );
    assert_eq!(rt.view().revision, 1);

    let (changed, rev, effects) = dispatch_and_resolve(
        &rt,
        VenireEvent::LibraryGuard(LibraryGuardEvent::SetKept {
            key: " danbooru:42 ".to_string(),
            kept: true,
        }),
    )
    .unwrap();
    assert!(changed);
    assert_eq!(rev, 2);
    assert_eq!(
        effects,
        vec![HostOperation::PersistKeepState {
            account_id: "acct_k".to_string(),
            key: "danbooru:42".to_string(),
            kept: true,
        }]
    );

    // Idempotent duplicate
    let (changed, rev, effects) = dispatch_and_resolve(
        &rt,
        VenireEvent::LibraryGuard(LibraryGuardEvent::SetKept {
            key: "danbooru:42".to_string(),
            kept: true,
        }),
    )
    .unwrap();
    assert!(!changed);
    assert_eq!(rev, 2);
    assert!(effects.is_empty());

    let snap = rt.view();
    assert_eq!(snap.data.library_guard.kept_count, 1);
    assert_eq!(
        snap.data.library_guard.kept_keys,
        vec!["danbooru:42".to_string()]
    );

    // Remove key
    let (changed, rev, _) = dispatch_and_resolve(
        &rt,
        VenireEvent::LibraryGuard(LibraryGuardEvent::SetKept {
            key: "danbooru:42".to_string(),
            kept: false,
        }),
    )
    .unwrap();
    assert!(changed);
    assert_eq!(rev, 3);
    assert_eq!(rt.view().data.library_guard.kept_count, 0);
}

#[test]
fn account_isolation_switch_remove_and_sync_status_clamping() {
    let rt = VenireStateRuntime::buffered();

    assert!(
        dispatch_and_resolve(
            &rt,
            VenireEvent::AccountSync(AccountSyncEvent::RegisterAccount {
                profile: profile("acct_a", "Alice", "pixiv"),
                activate: false,
            }),
        )
        .unwrap()
        .0
    );
    assert!(
        dispatch_and_resolve(
            &rt,
            VenireEvent::AccountSync(AccountSyncEvent::RegisterAccount {
                profile: profile("acct_b", "Bob", "booru"),
                activate: false,
            }),
        )
        .unwrap()
        .0
    );
    assert_eq!(
        rt.view().data.account_sync.active_account_id.as_deref(),
        Some("acct_a")
    );

    // Empty or unknown account switch fails without bumping revision
    let rev = rt.view().revision;
    assert!(
        dispatch_and_resolve(
            &rt,
            VenireEvent::AccountSync(AccountSyncEvent::SwitchAccount {
                account_id: "   ".to_string(),
            }),
        )
        .is_err()
    );
    assert!(
        dispatch_and_resolve(
            &rt,
            VenireEvent::AccountSync(AccountSyncEvent::SwitchAccount {
                account_id: "missing".to_string(),
            }),
        )
        .is_err()
    );
    assert_eq!(rt.view().revision, rev);

    // Mutate A library & sync status
    dispatch_and_resolve(
        &rt,
        VenireEvent::LibraryGuard(LibraryGuardEvent::SetBookmarked {
            artwork_id: "pixiv:1".to_string(),
            bookmarked: true,
        }),
    )
    .unwrap();
    dispatch_and_resolve(
        &rt,
        VenireEvent::LibraryGuard(LibraryGuardEvent::AddMutedTag {
            tag: "  NSFW  ".to_string(),
        }),
    )
    .unwrap();
    let (changed, _, sync_effects) =
        dispatch_and_resolve(&rt, VenireEvent::AccountSync(AccountSyncEvent::RequestSync)).unwrap();
    assert!(changed);
    assert_eq!(
        sync_effects,
        vec![HostOperation::TriggerSync {
            account_id: "acct_a".to_string(),
        }]
    );

    // Duplicate RequestSync while syncing is no-op
    assert!(
        !dispatch_and_resolve(&rt, VenireEvent::AccountSync(AccountSyncEvent::RequestSync))
            .unwrap()
            .0
    );

    // Non-finite progress rejected
    assert!(
        dispatch_and_resolve(
            &rt,
            VenireEvent::AccountSync(AccountSyncEvent::UpdateSyncStatus {
                status: SyncStatus::Syncing {
                    progress: Some(f32::NAN),
                },
            }),
        )
        .is_err()
    );

    // Progress clamped to [0.0, 1.0]
    assert!(
        dispatch_and_resolve(
            &rt,
            VenireEvent::AccountSync(AccountSyncEvent::UpdateSyncStatus {
                status: SyncStatus::Syncing {
                    progress: Some(1.75),
                },
            }),
        )
        .unwrap()
        .0
    );
    assert_eq!(
        rt.view().data.account_sync.sync_status,
        SyncStatus::Syncing {
            progress: Some(1.0),
        }
    );

    // Switch to B -> resets sync_status to Idle and isolates library guard
    assert!(
        dispatch_and_resolve(
            &rt,
            VenireEvent::AccountSync(AccountSyncEvent::SwitchAccount {
                account_id: "acct_b".to_string(),
            }),
        )
        .unwrap()
        .0
    );
    let snap_b = rt.view();
    assert_eq!(snap_b.data.account_sync.sync_status, SyncStatus::Idle);
    assert_eq!(
        snap_b.data.library_guard.account_id.as_deref(),
        Some("acct_b")
    );
    assert_eq!(snap_b.data.library_guard.bookmarked_count, 0);
    assert_eq!(snap_b.data.library_guard.muted_tag_count, 0);

    // Switch back to A -> preserves normalized muted tag and bookmark
    assert!(
        dispatch_and_resolve(
            &rt,
            VenireEvent::AccountSync(AccountSyncEvent::SwitchAccount {
                account_id: "acct_a".to_string(),
            }),
        )
        .unwrap()
        .0
    );
    let snap_a = rt.view();
    assert_eq!(snap_a.data.library_guard.bookmarked_count, 1);
    assert_eq!(
        snap_a.data.library_guard.muted_tags,
        vec!["nsfw".to_string()]
    );

    // Removing active account A falls back to B and clears A's library
    assert!(
        dispatch_and_resolve(
            &rt,
            VenireEvent::AccountSync(AccountSyncEvent::RemoveAccount {
                account_id: "acct_a".to_string(),
            }),
        )
        .unwrap()
        .0
    );
    let snap_after = rt.view();
    assert_eq!(
        snap_after.data.account_sync.active_account_id.as_deref(),
        Some("acct_b")
    );
    assert_eq!(snap_after.data.account_sync.accounts.len(), 1);
}

#[test]
fn crux_event_model_effect_viewmodel_covers_all_five_domains_and_stays_lightweight() {
    let rt = VenireStateRuntime::buffered();

    // 1. AccountSync
    dispatch_and_resolve(
        &rt,
        VenireEvent::AccountSync(AccountSyncEvent::RegisterAccount {
            profile: profile("acct_r", "Ren", "pixiv"),
            activate: true,
        }),
    )
    .unwrap();

    // 2. Download
    let (changed, _, dl_effects) = dispatch_and_resolve(
        &rt,
        VenireEvent::Download(DownloadEvent::Enqueue {
            task_id: "dl_1".to_string(),
            source: "pixiv".to_string(),
            title: "Cover".to_string(),
            target_path: "/tmp/cover.png".to_string(),
        }),
    )
    .unwrap();
    assert!(changed);
    assert_eq!(
        dl_effects,
        vec![HostOperation::ScheduleDownload {
            task_id: "dl_1".to_string(),
            source: "pixiv".to_string(),
            target_path: "/tmp/cover.png".to_string(),
        }]
    );

    // 3. NovelProgress
    let (changed, _, novel_effects) = dispatch_and_resolve(
        &rt,
        VenireEvent::NovelProgress(NovelProgressEvent::UpdateProgress {
            novel_id: "novel_7".to_string(),
            chapter_index: 2,
            char_offset: 640,
            total_chars: Some(2000),
            progress: 0.32,
        }),
    )
    .unwrap();
    assert!(changed);
    assert_eq!(
        novel_effects,
        vec![HostOperation::PersistNovelProgress {
            novel_id: "novel_7".to_string(),
            chapter_index: 2,
            char_offset: 640,
            progress_bps: 3200,
            finished: false,
        }]
    );

    // 4. ArtistWorkspace
    let (changed, _, artist_effects) = dispatch_and_resolve(
        &rt,
        VenireEvent::ArtistWorkspace(ArtistWorkspaceEvent::SetFollow {
            source_id: "Pixiv".to_string(),
            artist_id: "4200".to_string(),
            following: true,
        }),
    )
    .unwrap();
    assert!(changed);
    assert_eq!(
        artist_effects,
        vec![HostOperation::PersistArtistFollow {
            source_id: "pixiv".to_string(),
            artist_id: "4200".to_string(),
            following: true,
        }]
    );

    // 5. Verify lightweight Revisioned<VenireViewModel> JSON projection
    let snap = rt.view();
    assert_eq!(snap.revision, 4);
    assert_eq!(snap.data.downloads.summary.total, 1);
    assert_eq!(
        snap.data.novel_progress.last_read_novel_id.as_deref(),
        Some("novel_7")
    );
    assert_eq!(snap.data.artist_workspace.followed_artist_keys.len(), 1);
    assert_eq!(
        snap.data.artist_workspace.followed_artist_keys,
        vec!["pixiv:4200".to_string()]
    );

    let value = serde_json::to_value(&snap).unwrap();
    let root_keys: BTreeSet<&str> = value
        .as_object()
        .unwrap()
        .keys()
        .map(String::as_str)
        .collect();
    assert_eq!(root_keys, BTreeSet::from(["revision", "data"]));

    let data_keys: BTreeSet<&str> = value["data"]
        .as_object()
        .unwrap()
        .keys()
        .map(String::as_str)
        .collect();
    assert_eq!(
        data_keys,
        BTreeSet::from([
            "account_sync",
            "library_guard",
            "bubbles",
            "downloads",
            "novel_progress",
            "reader_progress",
            "image_detail",
            "widget_boards",
            "reactions",
            "feed_density",
            "rossi_pages",
            "rossi_policy",
            "rossi_shelf",
            "rossi_plugins",
            "rossi_download",
            "rossi_reader_session",
            "rossi_reader_engine",
            "rossi_sync_config",
            "rpc_cache",
            "artist_workspace",
            "last_host_error",
            "active_opaque_surface_handle",
            "last_shell_ack",
        ])
    );

    let json = serde_json::to_string(&snap).unwrap();
    for forbidden in [
        "items",
        "waterfall",
        "hover",
        "popover",
        "scroll",
        "draft_input",
    ] {
        assert!(
            !json.contains(forbidden),
            "unexpected field leak: {forbidden}"
        );
    }
}

#[test]
fn rossi_domains_and_query_facade_round_trip() {
    let rt = VenireStateRuntime::buffered();
    let (changed, _, effects) = dispatch_and_resolve(
        &rt,
        VenireEvent::RossiPolicy(RossiPolicyEvent::SetShowRestrictedSources { show: true }),
    )
    .unwrap();
    assert!(changed);
    assert_eq!(effects.len(), 1);
    assert!(rt.view().data.rossi_policy.show_restricted_sources);

    let (changed, _, effects) = dispatch_and_resolve(
        &rt,
        VenireEvent::RossiDownload(RossiDownloadEvent::Enqueue {
            task_id: "dl_r1".into(),
            source: "bika".into(),
            comic_id: "99".into(),
            title: "Test".into(),
            chapter_ids: vec!["c1".into()],
            pinned: true,
        }),
    )
    .unwrap();
    assert!(changed);
    assert_eq!(effects.len(), 1);
    assert_eq!(rt.view().data.rossi_download.active_count, 1);

    let (changed, _, effects) = dispatch_and_resolve(
        &rt,
        VenireEvent::RossiSyncConfig(RossiSyncConfigEvent::TriggerCloudSync {
            mode: "auto".into(),
        }),
    )
    .unwrap();
    assert!(changed);
    assert_eq!(effects.len(), 1);

    let q: serde_json::Value = serde_json::from_str(&StateFacade::rossi_query(
        r#"{"op":"is_restricted_source","uuid":"0a0e5858-a467-4702-994a-79e608a4589d"}"#
            .to_string(),
    ))
    .unwrap();
    assert_eq!(q["restricted"], true);

    let ver: serde_json::Value = serde_json::from_str(&StateFacade::rossi_query(
        r#"{"op":"compare_version","left":"v2.1.0","right":"2.0.9"}"#.to_string(),
    ))
    .unwrap();
    assert_eq!(ver["ordering"], 1);
}
