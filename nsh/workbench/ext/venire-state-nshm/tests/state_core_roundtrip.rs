//! Cross-crate JSON & state-transition round-trip tests between
//! `venire-state-nshm` (thin NSH facade) and `venire_state_core` (Crux core, ADR-0028).
//!
//! Covers all four requested domains:
//! - `AccountSyncState`
//! - `LibraryGuardState`
//! - `DownloadQueueState`
//! - `NovelProgressState`

use std::collections::BTreeSet;

use serde_json::Value;
use venire_state_core::domain::{
    account_sync::{
        AccountProfile as CoreAccountProfile, AccountSyncEvent as CoreAccountSyncEvent,
        AccountSyncState, AccountSyncView as CoreAccountSyncView, SyncStatus as CoreSyncStatus,
    },
    download::{DownloadEvent, DownloadQueueState, DownloadQueueView, DownloadStatus},
    library_guard::{
        AccountLibraryState as CoreAccountLibraryState, ArtworkMuteQuery, ContentSource,
        LibraryGuardEvent as CoreLibraryGuardEvent, LibraryGuardState,
    },
    novel_progress::{NovelProgressEvent, NovelProgressState, NovelProgressView},
};
use venire_state_nshm::{
    AccountProfile as NshmAccountProfile, AccountSyncEvent as NshmAccountSyncEvent,
    LibraryGuardEvent as NshmLibraryGuardEvent, StateEvent, StateFacade, SyncStatus as NshmSyncStatus,
};

#[test]
fn account_sync_state_roundtrips_events_and_view_with_nshm_schema() {
    let mut core = AccountSyncState::default();

    let events: Vec<NshmAccountSyncEvent> = vec![
        NshmAccountSyncEvent::RegisterAccount {
            profile: NshmAccountProfile {
                account_id: "acct_a".to_string(),
                display_name: "Alice".to_string(),
                provider: "pixiv".to_string(),
            },
            activate: false,
        },
        NshmAccountSyncEvent::RegisterAccount {
            profile: NshmAccountProfile {
                account_id: "acct_b".to_string(),
                display_name: "Bob".to_string(),
                provider: "booru".to_string(),
            },
            activate: false,
        },
        NshmAccountSyncEvent::RequestSync,
        NshmAccountSyncEvent::UpdateSyncStatus {
            status: NshmSyncStatus::Syncing {
                progress: Some(1.5),
            },
        },
        NshmAccountSyncEvent::UpdateSyncStatus {
            status: NshmSyncStatus::Succeeded {
                synced_at_ms: 1_766_900_000_000,
            },
        },
        NshmAccountSyncEvent::SwitchAccount {
            account_id: "acct_b".to_string(),
        },
        NshmAccountSyncEvent::RemoveAccount {
            account_id: "acct_b".to_string(),
        },
    ];

    // Round-trip every event from NSH facade JSON into Core enum and back
    for ev in &events {
        let nshm_json = serde_json::to_string(ev).unwrap();
        let core_ev: CoreAccountSyncEvent = serde_json::from_str(&nshm_json).unwrap();
        let core_json = serde_json::to_string(&core_ev).unwrap();
        let back_nshm: NshmAccountSyncEvent = serde_json::from_str(&core_json).unwrap();
        assert_eq!(ev, &back_nshm);
        assert!(core.apply(core_ev).unwrap());
    }

    // Verify deterministic fallback to remaining account and Idle reset
    let view: CoreAccountSyncView = core.view();
    assert_eq!(view.active_account_id.as_deref(), Some("acct_a"));
    assert_eq!(view.accounts.len(), 1);
    assert_eq!(
        view.accounts[0],
        CoreAccountProfile {
            account_id: "acct_a".to_string(),
            display_name: "Alice".to_string(),
            provider: "pixiv".to_string(),
        }
    );
    assert_eq!(view.sync_status, CoreSyncStatus::Idle);

    // Non-finite progress is rejected atomically
    assert!(core
        .apply(CoreAccountSyncEvent::UpdateSyncStatus {
            status: CoreSyncStatus::Syncing {
                progress: Some(f32::NAN),
            },
        })
        .is_err());

    // View JSON round-trips cleanly
    let view_json = serde_json::to_string(&view).unwrap();
    let decoded_view: CoreAccountSyncView = serde_json::from_str(&view_json).unwrap();
    assert_eq!(view, decoded_view);
}

#[test]
fn library_guard_state_roundtrips_events_hydration_and_mute_isolation() {
    let mut core = LibraryGuardState::default();
    let active = Some("acct_a");

    let shared_events: Vec<NshmLibraryGuardEvent> = vec![
        NshmLibraryGuardEvent::SetKept {
            key: "  danbooru:42  ".to_string(),
            kept: true,
        },
        NshmLibraryGuardEvent::SetBookmarked {
            artwork_id: "  pixiv:1001  ".to_string(),
            bookmarked: true,
        },
        NshmLibraryGuardEvent::AddMutedTag {
            tag: "  R-18G  ".to_string(),
        },
    ];

    for ev in &shared_events {
        let json = serde_json::to_string(ev).unwrap();
        let core_ev: CoreLibraryGuardEvent = serde_json::from_str(&json).unwrap();
        let back_json = serde_json::to_string(&core_ev).unwrap();
        let back_nshm: NshmLibraryGuardEvent = serde_json::from_str(&back_json).unwrap();
        assert_eq!(ev, &back_nshm);
        assert!(core.apply(active, core_ev).unwrap());
    }

    // Core-only Pixiv vs External mute isolation + hydration normalization
    core.apply(
        active,
        CoreLibraryGuardEvent::AddMutedPixivWork {
            work_id: "999".to_string(),
        },
    )
    .unwrap();
    core.apply(
        None,
        CoreLibraryGuardEvent::HydrateAccountLibrary {
            account_id: "acct_b".to_string(),
            state: CoreAccountLibraryState {
                muted_tags: BTreeSet::from(["  SPOILER ".to_string(), "   ".to_string()]),
                ..CoreAccountLibraryState::default()
            },
        },
    )
    .unwrap();

    // Numeric Pixiv mute does NOT bleed into Gelbooru artwork with same numeric ID
    assert!(core.is_artwork_muted(
        active,
        &ArtworkMuteQuery {
            source: &ContentSource::Pixiv,
            work_id: "999",
            user_id: None,
            tags: &[],
        },
    ));
    assert!(!core.is_artwork_muted(
        active,
        &ArtworkMuteQuery {
            source: &ContentSource::External("gelbooru".to_string()),
            work_id: "999",
            user_id: None,
            tags: &[],
        },
    ));

    // Hydrated account B tags normalized to lowercase with blank entries dropped
    let view_b = core.view(Some("acct_b"));
    assert_eq!(view_b.muted_tags, vec!["spoiler".to_string()]);
    assert_eq!(view_b.muted_tag_count, 1);

    // Core view JSON round-trip preserves exact fields
    let view_a = core.view(active);
    let view_json = serde_json::to_string(&view_a).unwrap();
    let decoded: venire_state_core::domain::library_guard::LibraryGuardView =
        serde_json::from_str(&view_json).unwrap();
    assert_eq!(view_a, decoded);
    assert_eq!(decoded.kept_keys, vec!["danbooru:42".to_string()]);
    assert_eq!(decoded.bookmarked_ids, vec!["pixiv:1001".to_string()]);
    assert_eq!(decoded.muted_tags, vec!["r-18g".to_string()]);

    // Remove tag event round-trip
    let remove_ev = NshmLibraryGuardEvent::RemoveMutedTag {
        tag: "R-18G".to_string(),
    };
    let remove_core: CoreLibraryGuardEvent =
        serde_json::from_str(&serde_json::to_string(&remove_ev).unwrap()).unwrap();
    assert!(core.apply(active, remove_core).unwrap());
    assert_eq!(core.view(active).muted_tag_count, 0);
}

#[test]
fn download_queue_state_roundtrips_lifecycle_events_and_view() {
    let mut queue = DownloadQueueState::default();

    let lifecycle = vec![
        DownloadEvent::Enqueue {
            task_id: "dl_1".to_string(),
            source: "pixiv".to_string(),
            title: "Artwork 1".to_string(),
            target_path: "/tmp/dl_1.png".to_string(),
        },
        DownloadEvent::MarkRunning {
            task_id: "dl_1".to_string(),
        },
        DownloadEvent::UpdateProgress {
            task_id: "dl_1".to_string(),
            progress: 1.8, // clamped to 1.0
            bytes_downloaded: 512,
            total_bytes: Some(1024),
        },
        DownloadEvent::Pause {
            task_id: "dl_1".to_string(),
        },
        DownloadEvent::Resume {
            task_id: "dl_1".to_string(),
        },
        DownloadEvent::MarkRunning {
            task_id: "dl_1".to_string(),
        },
        DownloadEvent::Fail {
            task_id: "dl_1".to_string(),
            error: "timeout".to_string(),
        },
        DownloadEvent::Retry {
            task_id: "dl_1".to_string(),
        },
        DownloadEvent::MarkRunning {
            task_id: "dl_1".to_string(),
        },
        DownloadEvent::Complete {
            task_id: "dl_1".to_string(),
            bytes_downloaded: Some(1024),
        },
    ];

    for ev in &lifecycle {
        let json = serde_json::to_string(ev).unwrap();
        let decoded: DownloadEvent = serde_json::from_str(&json).unwrap();
        assert_eq!(ev, &decoded);
        assert!(queue.apply(decoded).unwrap());
    }

    // Invalid NaN progress rejected atomically after enqueueing a second task
    queue
        .apply(DownloadEvent::Enqueue {
            task_id: "dl_2".to_string(),
            source: "booru".to_string(),
            title: "".to_string(),
            target_path: "/tmp/dl_2.png".to_string(),
        })
        .unwrap();
    queue
        .apply(DownloadEvent::MarkRunning {
            task_id: "dl_2".to_string(),
        })
        .unwrap();
    assert!(queue
        .apply(DownloadEvent::UpdateProgress {
            task_id: "dl_2".to_string(),
            progress: f32::NAN,
            bytes_downloaded: 0,
            total_bytes: None,
        })
        .is_err());

    let view = queue.view();
    assert_eq!(view.summary.total, 2);
    assert_eq!(view.summary.completed, 1);
    assert_eq!(view.summary.running, 1);
    assert_eq!(view.tasks[0].status, DownloadStatus::Completed);
    assert_eq!(view.tasks[0].progress, 1.0);
    assert_eq!(view.tasks[0].attempt, 3);
    // Blank title falls back to task_id
    assert_eq!(view.tasks[1].title, "dl_2");

    // Round-trip DownloadQueueView JSON
    let view_json = serde_json::to_string(&view).unwrap();
    let decoded_view: DownloadQueueView = serde_json::from_str(&view_json).unwrap();
    assert_eq!(view, decoded_view);

    // ClearFinished removes only completed/cancelled tasks
    assert!(queue.apply(DownloadEvent::ClearFinished).unwrap());
    assert_eq!(queue.view().summary.total, 1);
    assert_eq!(queue.view().tasks[0].task_id, "dl_2");
}

#[test]
fn novel_progress_state_roundtrips_events_clamping_and_view() {
    let mut novel = NovelProgressState::default();

    let ev_update = NovelProgressEvent::UpdateProgress {
        novel_id: "  novel_42  ".to_string(),
        chapter_index: 3,
        char_offset: 1200,
        total_chars: Some(4000),
        progress: 1.4, // clamped to 1.0 => finished = true
    };
    let json = serde_json::to_string(&ev_update).unwrap();
    let decoded_ev: NovelProgressEvent = serde_json::from_str(&json).unwrap();
    assert_eq!(ev_update, decoded_ev);
    assert!(novel.apply(decoded_ev).unwrap());

    // Idempotent duplicate update returns Ok(false)
    assert!(!novel
        .apply(NovelProgressEvent::UpdateProgress {
            novel_id: "novel_42".to_string(),
            chapter_index: 3,
            char_offset: 1200,
            total_chars: Some(4000),
            progress: 1.0,
        })
        .unwrap());

    // Reject NaN progress and empty novel_id atomically
    assert!(novel
        .apply(NovelProgressEvent::UpdateProgress {
            novel_id: "novel_42".to_string(),
            chapter_index: 4,
            char_offset: 0,
            total_chars: None,
            progress: f32::NAN,
        })
        .is_err());
    assert!(novel
        .apply(NovelProgressEvent::MarkFinished {
            novel_id: "   ".to_string(),
        })
        .is_err());

    let view = novel.view();
    assert_eq!(view.last_read_novel_id.as_deref(), Some("novel_42"));
    assert_eq!(view.total_tracked, 1);
    assert_eq!(view.finished_count, 1);
    assert_eq!(view.entries[0].progress, 1.0);
    assert!(view.entries[0].finished);

    // JSON round-trip of NovelProgressView
    let view_json = serde_json::to_string(&view).unwrap();
    let decoded_view: NovelProgressView = serde_json::from_str(&view_json).unwrap();
    assert_eq!(view, decoded_view);

    // MarkFinished on a fresh novel & ResetProgress round-trip
    let finish_ev = NovelProgressEvent::MarkFinished {
        novel_id: "novel_99".to_string(),
    };
    let finish_decoded: NovelProgressEvent =
        serde_json::from_str(&serde_json::to_string(&finish_ev).unwrap()).unwrap();
    assert!(novel.apply(finish_decoded).unwrap());
    assert_eq!(novel.view().finished_count, 2);

    let reset_ev = NovelProgressEvent::ResetProgress {
        novel_id: "novel_99".to_string(),
    };
    let reset_decoded: NovelProgressEvent =
        serde_json::from_str(&serde_json::to_string(&reset_ev).unwrap()).unwrap();
    assert!(novel.apply(reset_decoded).unwrap());
    assert_eq!(novel.view().total_tracked, 1);
    assert_eq!(novel.view().last_read_novel_id, None);
}

#[test]
fn state_facade_dispatch_subscribe_and_view_model_json_roundtrip() {
    let register = StateEvent::AccountSync(NshmAccountSyncEvent::RegisterAccount {
        profile: NshmAccountProfile {
            account_id: "facade_a".to_string(),
            display_name: "Facade".to_string(),
            provider: "pixiv".to_string(),
        },
        activate: true,
    });
    let dispatch_raw = StateFacade::dispatch(serde_json::to_string(&register).unwrap());
    let dispatch_val: Value = serde_json::from_str(&dispatch_raw).unwrap();
    assert_eq!(dispatch_val["ok"], true);
    let rev = dispatch_val["revision"].as_u64().unwrap();
    assert!(rev >= 1);

    let vm_raw = StateFacade::get_view_model();
    let vm_val: Value = serde_json::from_str(&vm_raw).unwrap();
    assert_eq!(vm_val["revision"], rev);
    assert!(vm_val["data"]["account_sync"].is_object());
    assert!(vm_val["data"]["library_guard"].is_object());

    // Subscribe with current revision returns changed = false and omits view_model
    let sub_same: Value =
        serde_json::from_str(&StateFacade::subscribe(rev as u32)).unwrap();
    assert_eq!(sub_same["changed"], false);
    assert!(sub_same.get("view_model").is_none());

    // Subscribe with older revision returns changed = true and includes view_model
    let sub_old: Value =
        serde_json::from_str(&StateFacade::subscribe((rev - 1) as u32)).unwrap();
    assert_eq!(sub_old["changed"], true);
    assert_eq!(sub_old["view_model"]["revision"], rev);
}
