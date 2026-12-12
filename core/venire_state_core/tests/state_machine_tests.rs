use std::collections::BTreeSet;

use crux_core::{App, Core};
use venire_state_core::{
    AccountLibraryState, AccountProfile, AccountSyncEvent, ArtworkMuteQuery, ContentSource,
    DownloadEvent, DownloadStatus, HostAck, HostOperation, LibraryGuardEvent, Revisioned,
    StateError, SyncStatus, VenireApp, VenireEffect, VenireEvent, VenireModel, VenireViewModel,
};

fn register_account(
    core: &mut Core<VenireApp>,
    id: &str,
    name: &str,
    activate: bool,
) -> Vec<VenireEffect> {
    core.process_event(VenireEvent::AccountSync(
        AccountSyncEvent::RegisterAccount {
            profile: AccountProfile {
                account_id: id.into(),
                display_name: name.into(),
                provider: "pixiv".into(),
            },
            activate,
        },
    ))
}

#[test]
fn account_lifecycle_isolation_and_deterministic_fallback() {
    let mut core = Core::<VenireApp>::new();
    assert_eq!(core.view().revision, 0);
    assert_eq!(core.view().data.account_sync.active_account_id, None);

    // Register first account -> auto-activated, revision 1.
    let effects = register_account(&mut core, "acc_b", "Account B", false);
    assert_eq!(effects.len(), 1);
    assert!(matches!(effects[0], VenireEffect::Render(_)));
    assert_eq!(core.view().revision, 1);
    assert_eq!(
        core.view().data.account_sync.active_account_id.as_deref(),
        Some("acc_b")
    );

    // Register second account without activating -> stays on acc_b, revision 2.
    register_account(&mut core, "acc_a", "Account A", false);
    assert_eq!(core.view().revision, 2);
    assert_eq!(
        core.view().data.account_sync.active_account_id.as_deref(),
        Some("acc_b")
    );

    // Switching to already-active account is a strict no-op (no revision bump, no effects).
    let noop_effects =
        core.process_event(VenireEvent::AccountSync(AccountSyncEvent::SwitchAccount {
            account_id: "acc_b".into(),
        }));
    assert!(noop_effects.is_empty());
    assert_eq!(core.view().revision, 2);

    // Add kept item under acc_b.
    core.process_event(VenireEvent::LibraryGuard(LibraryGuardEvent::SetKept {
        key: "pixiv:1001".into(),
        kept: true,
    }));
    assert_eq!(core.view().data.library_guard.kept_count, 1);

    // Switch to acc_a -> library view isolates cleanly to acc_a (empty).
    core.process_event(VenireEvent::AccountSync(AccountSyncEvent::SwitchAccount {
        account_id: "acc_a".into(),
    }));
    assert_eq!(
        core.view().data.account_sync.active_account_id.as_deref(),
        Some("acc_a")
    );
    assert_eq!(core.view().data.library_guard.kept_count, 0);

    // Switch back to acc_b -> acc_b's kept item is still intact.
    core.process_event(VenireEvent::AccountSync(AccountSyncEvent::SwitchAccount {
        account_id: "acc_b".into(),
    }));
    assert_eq!(core.view().data.library_guard.kept_keys, vec!["pixiv:1001"]);

    // Remove active acc_b -> deterministically falls back to acc_a and purges acc_b library state.
    core.process_event(VenireEvent::AccountSync(AccountSyncEvent::RemoveAccount {
        account_id: "acc_b".into(),
    }));
    assert_eq!(
        core.view().data.account_sync.active_account_id.as_deref(),
        Some("acc_a")
    );
    assert_eq!(core.view().data.account_sync.accounts.len(), 1);

    // Re-register acc_b -> its old kept_keys were purged when removed.
    register_account(&mut core, "acc_b", "Account B Reborn", true);
    assert_eq!(core.view().data.library_guard.kept_count, 0);
}

#[test]
fn mute_isolation_preserves_pixiv_vs_external_contract_and_case_insensitivity() {
    let mut model = VenireModel::default();
    let app = VenireApp;

    let _ = app.update(
        VenireEvent::AccountSync(AccountSyncEvent::RegisterAccount {
            profile: AccountProfile {
                account_id: "u1".into(),
                display_name: "Glow".into(),
                provider: "pixiv".into(),
            },
            activate: true,
        }),
        &mut model,
    );

    // Mute Pixiv work "12345", Pixiv user "999", tag "R-18G", and external gelbooru work "555".
    for ev in [
        LibraryGuardEvent::AddMutedPixivWork {
            work_id: "12345".into(),
        },
        LibraryGuardEvent::AddMutedPixivUser {
            user_id: "999".into(),
        },
        LibraryGuardEvent::AddMutedTag {
            tag: "  R-18G ".into(),
        },
        LibraryGuardEvent::AddMutedExternalWork {
            source: "Gelbooru".into(),
            work_id: "555".into(),
        },
    ] {
        let _ = app.update(VenireEvent::LibraryGuard(ev), &mut model);
    }

    // 1. Pixiv work "12345" is muted.
    assert!(model.is_artwork_muted(&ArtworkMuteQuery {
        source: &ContentSource::Pixiv,
        work_id: "12345",
        user_id: Some("1"),
        tags: &[],
    }));

    // 2. Pixiv user "999" is muted.
    assert!(model.is_artwork_muted(&ArtworkMuteQuery {
        source: &ContentSource::Pixiv,
        work_id: "77777",
        user_id: Some("999"),
        tags: &[],
    }));

    // 3. CRITICAL INVARIANT: External source (Gelbooru / Danbooru) with colliding
    // numeric work_id "12345" and user_id "999" MUST NOT be muted by Pixiv rules!
    assert!(!model.is_artwork_muted(&ArtworkMuteQuery {
        source: &ContentSource::External("gelbooru".into()),
        work_id: "12345",
        user_id: Some("999"),
        tags: &["landscape"],
    }));
    assert!(!model.is_artwork_muted(&ArtworkMuteQuery {
        source: &ContentSource::External("danbooru".into()),
        work_id: "12345",
        user_id: Some("999"),
        tags: &["scenery"],
    }));

    // 4. External scoped mute matches case-insensitively on source name, and does NOT leak to Pixiv or Danbooru.
    assert!(model.is_artwork_muted(&ArtworkMuteQuery {
        source: &ContentSource::External("GELBOORU".into()),
        work_id: "555",
        user_id: None,
        tags: &[],
    }));
    assert!(!model.is_artwork_muted(&ArtworkMuteQuery {
        source: &ContentSource::Pixiv,
        work_id: "555",
        user_id: None,
        tags: &[],
    }));
    assert!(!model.is_artwork_muted(&ArtworkMuteQuery {
        source: &ContentSource::External("danbooru".into()),
        work_id: "555",
        user_id: None,
        tags: &[],
    }));

    // 5. Muted tags match case-insensitively across BOTH Pixiv and External sources.
    assert!(model.is_artwork_muted(&ArtworkMuteQuery {
        source: &ContentSource::External("danbooru".into()),
        work_id: "8888",
        user_id: None,
        tags: &["original", "r-18g"],
    }));
    assert!(model.is_artwork_muted(&ArtworkMuteQuery {
        source: &ContentSource::Pixiv,
        work_id: "8888",
        user_id: None,
        tags: &["  r-18G  "],
    }));
}

#[test]
fn library_guard_idempotency_and_hydration_normalization() {
    let mut core = Core::<VenireApp>::new();
    register_account(&mut core, "u1", "User 1", true);
    let rev0 = core.view().revision;

    // First SetKept emits Render + Host(PersistKeepState).
    let effects = core.process_event(VenireEvent::LibraryGuard(LibraryGuardEvent::SetKept {
        key: "k1".into(),
        kept: true,
    }));
    assert_eq!(core.view().revision, rev0 + 1);
    assert!(effects.iter().any(|e| matches!(e, VenireEffect::Render(_))));
    assert!(effects.iter().any(|e| matches!(
        e,
        VenireEffect::Host(req) if req.operation == HostOperation::PersistKeepState {
            account_id: "u1".into(),
            key: "k1".into(),
            kept: true,
        }
    )));

    // Repeating SetKept(true) is a strict no-op (no revision bump, no host effect).
    let dup = core.process_event(VenireEvent::LibraryGuard(LibraryGuardEvent::SetKept {
        key: "k1".into(),
        kept: true,
    }));
    assert!(dup.is_empty());
    assert_eq!(core.view().revision, rev0 + 1);

    // Hydration normalizes uppercase muted tags to lowercase.
    let raw = AccountLibraryState {
        muted_tags: BTreeSet::from(["  AI-Generated ".into(), "".into(), "NSFW".into()]),
        ..Default::default()
    };
    let hyd_effects = core.process_event(VenireEvent::LibraryGuard(
        LibraryGuardEvent::HydrateAccountLibrary {
            account_id: "u1".into(),
            state: raw,
        },
    ));
    assert_eq!(hyd_effects.len(), 1);
    assert!(matches!(hyd_effects[0], VenireEffect::Render(_)));
    assert_eq!(
        core.view().data.library_guard.muted_tags,
        vec!["ai-generated", "nsfw"]
    );
}

#[test]
fn download_queue_full_lifecycle_and_summary_math() {
    let core = Core::<VenireApp>::new();

    // Enqueue task 1 -> emits Render + ScheduleDownload.
    let effects = core.process_event(VenireEvent::Download(DownloadEvent::Enqueue {
        task_id: "t1".into(),
        source: "pixiv".into(),
        title: "Artwork 1".into(),
        target_path: "/tmp/a1.png".into(),
    }));
    assert!(effects.iter().any(|e| matches!(e, VenireEffect::Render(_))));
    assert!(effects.iter().any(|e| matches!(
        e,
        VenireEffect::Host(req) if matches!(
            &req.operation,
            HostOperation::ScheduleDownload { task_id, .. } if task_id == "t1"
        )
    )));

    // Enqueue task 2.
    core.process_event(VenireEvent::Download(DownloadEvent::Enqueue {
        task_id: "t2".into(),
        source: "booru".into(),
        title: "".into(), // blank title falls back to task_id
        target_path: "/tmp/a2.png".into(),
    }));
    assert_eq!(core.view().data.downloads.tasks[1].title, "t2");

    // Start t1 -> attempt = 1.
    core.process_event(VenireEvent::Download(DownloadEvent::MarkRunning {
        task_id: "t1".into(),
    }));
    assert_eq!(core.view().data.downloads.tasks[0].attempt, 1);

    // Update progress with clamping (> 1.0 clamps to 1.0, < 0.0 clamps to 0.0).
    core.process_event(VenireEvent::Download(DownloadEvent::UpdateProgress {
        task_id: "t1".into(),
        progress: 1.5,
        bytes_downloaded: 1000,
        total_bytes: Some(1000),
    }));
    assert_eq!(core.view().data.downloads.tasks[0].progress, 1.0);

    core.process_event(VenireEvent::Download(DownloadEvent::UpdateProgress {
        task_id: "t1".into(),
        progress: -0.25,
        bytes_downloaded: 0,
        total_bytes: Some(1000),
    }));
    assert_eq!(core.view().data.downloads.tasks[0].progress, 0.0);

    core.process_event(VenireEvent::Download(DownloadEvent::UpdateProgress {
        task_id: "t1".into(),
        progress: 0.5,
        bytes_downloaded: 500,
        total_bytes: Some(1000),
    }));

    // Pause -> Resume -> MarkRunning (attempt = 2) -> Complete.
    let pause_eff = core.process_event(VenireEvent::Download(DownloadEvent::Pause {
        task_id: "t1".into(),
    }));
    assert!(pause_eff.iter().any(|e| matches!(
        e,
        VenireEffect::Host(req) if req.operation == HostOperation::PauseDownload { task_id: "t1".into() }
    )));
    assert_eq!(
        core.view().data.downloads.tasks[0].status,
        DownloadStatus::Paused
    );

    let resume_eff = core.process_event(VenireEvent::Download(DownloadEvent::Resume {
        task_id: "t1".into(),
    }));
    assert!(resume_eff.iter().any(|e| matches!(
        e,
        VenireEffect::Host(req) if matches!(&req.operation, HostOperation::ScheduleDownload { task_id, .. } if task_id == "t1")
    )));
    assert_eq!(
        core.view().data.downloads.tasks[0].status,
        DownloadStatus::Queued
    );

    core.process_event(VenireEvent::Download(DownloadEvent::MarkRunning {
        task_id: "t1".into(),
    }));
    assert_eq!(core.view().data.downloads.tasks[0].attempt, 2);

    core.process_event(VenireEvent::Download(DownloadEvent::Complete {
        task_id: "t1".into(),
        bytes_downloaded: Some(1000),
    }));

    // Summary check: t1 Completed (1.0) + t2 Queued (0.0) -> overall_progress = 0.5.
    let summary = &core.view().data.downloads.summary;
    assert_eq!(summary.total, 2);
    assert_eq!(summary.completed, 1);
    assert_eq!(summary.queued, 1);
    assert!((summary.overall_progress - 0.5).abs() < 1e-6);

    // Fail t2 -> Retry -> resets progress and emits ScheduleDownload.
    core.process_event(VenireEvent::Download(DownloadEvent::Fail {
        task_id: "t2".into(),
        error: "network timeout".into(),
    }));
    assert_eq!(
        core.view().data.downloads.tasks[1].status,
        DownloadStatus::Failed
    );

    let retry_eff = core.process_event(VenireEvent::Download(DownloadEvent::Retry {
        task_id: "t2".into(),
    }));
    assert!(retry_eff.iter().any(|e| matches!(
        e,
        VenireEffect::Host(req) if matches!(&req.operation, HostOperation::ScheduleDownload { task_id, .. } if task_id == "t2")
    )));
    assert_eq!(
        core.view().data.downloads.tasks[1].status,
        DownloadStatus::Queued
    );
    assert_eq!(core.view().data.downloads.tasks[1].error, None);

    // ClearFinished removes t1 (Completed) and keeps t2 (Queued).
    core.process_event(VenireEvent::Download(DownloadEvent::ClearFinished));
    assert_eq!(core.view().data.downloads.tasks.len(), 1);
    assert_eq!(core.view().data.downloads.tasks[0].task_id, "t2");

    // Second ClearFinished is a no-op (zero revision bump).
    let rev_before = core.view().revision;
    let noop = core.process_event(VenireEvent::Download(DownloadEvent::ClearFinished));
    assert!(noop.is_empty());
    assert_eq!(core.view().revision, rev_before);
}

#[test]
fn invalid_transitions_and_bad_inputs_preserve_error_atomicity() {
    let mut model = VenireModel::default();
    let app = VenireApp;

    // Without active account, LibraryGuard and RequestSync fail validation.
    assert_eq!(
        VenireApp::validate_event(
            &model,
            &VenireEvent::LibraryGuard(LibraryGuardEvent::SetKept {
                key: "k1".into(),
                kept: true,
            })
        ),
        Err(StateError::NoActiveAccount)
    );
    assert_eq!(
        VenireApp::validate_event(
            &model,
            &VenireEvent::AccountSync(AccountSyncEvent::RequestSync)
        ),
        Err(StateError::NoActiveAccount)
    );

    // Enqueue a valid task, run it, complete it.
    let _ = app.update(
        VenireEvent::Download(DownloadEvent::Enqueue {
            task_id: "t1".into(),
            source: "pixiv".into(),
            title: "T1".into(),
            target_path: "/tmp/t1.png".into(),
        }),
        &mut model,
    );

    // Duplicate enqueue rejected atomically.
    let rev_before = model.revision();
    let dup = VenireEvent::Download(DownloadEvent::Enqueue {
        task_id: "t1".into(),
        source: "pixiv".into(),
        title: "Dup".into(),
        target_path: "/tmp/dup.png".into(),
    });
    assert_eq!(
        VenireApp::validate_event(&model, &dup),
        Err(StateError::DuplicateDownloadTask("t1".into()))
    );
    let _ = app.update(dup, &mut model);
    assert_eq!(model.revision(), rev_before);

    // Non-finite progress rejected atomically.
    let _ = app.update(
        VenireEvent::Download(DownloadEvent::MarkRunning {
            task_id: "t1".into(),
        }),
        &mut model,
    );
    let rev_running = model.revision();
    for bad in [f32::NAN, f32::INFINITY, f32::NEG_INFINITY] {
        let ev = VenireEvent::Download(DownloadEvent::UpdateProgress {
            task_id: "t1".into(),
            progress: bad,
            bytes_downloaded: 10,
            total_bytes: Some(100),
        });
        assert_eq!(
            VenireApp::validate_event(&model, &ev),
            Err(StateError::NonFiniteProgress)
        );
        let _ = app.update(ev, &mut model);
        assert_eq!(model.revision(), rev_running);
    }

    // Complete t1 -> Pause / Cancel / Resume / Retry / UpdateProgress all forbidden.
    let _ = app.update(
        VenireEvent::Download(DownloadEvent::Complete {
            task_id: "t1".into(),
            bytes_downloaded: Some(100),
        }),
        &mut model,
    );
    let rev_completed = model.revision();
    for forbidden in [
        DownloadEvent::Pause {
            task_id: "t1".into(),
        },
        DownloadEvent::Cancel {
            task_id: "t1".into(),
        },
        DownloadEvent::Resume {
            task_id: "t1".into(),
        },
        DownloadEvent::Retry {
            task_id: "t1".into(),
        },
        DownloadEvent::UpdateProgress {
            task_id: "t1".into(),
            progress: 0.5,
            bytes_downloaded: 50,
            total_bytes: Some(100),
        },
    ] {
        let ev = VenireEvent::Download(forbidden);
        assert!(matches!(
            VenireApp::validate_event(&model, &ev),
            Err(StateError::InvalidDownloadTransition { .. })
        ));
        let _ = app.update(ev, &mut model);
        assert_eq!(model.revision(), rev_completed);
    }
    assert_eq!(
        model.downloads.task("t1").unwrap().status,
        DownloadStatus::Completed
    );
}

#[test]
fn events_and_revisioned_viewmodel_json_roundtrip() {
    let mut core = Core::<VenireApp>::new();
    register_account(&mut core, "u1", "Glow", true);
    core.process_event(VenireEvent::LibraryGuard(
        LibraryGuardEvent::SetBookmarked {
            artwork_id: "9001".into(),
            bookmarked: true,
        },
    ));
    core.process_event(VenireEvent::Download(DownloadEvent::Enqueue {
        task_id: "dl_1".into(),
        source: "pixiv".into(),
        title: "Sample".into(),
        target_path: "/tmp/sample.jpg".into(),
    }));
    core.process_event(VenireEvent::AccountSync(
        AccountSyncEvent::UpdateSyncStatus {
            status: SyncStatus::Succeeded {
                synced_at_ms: 1_765_000_000_000,
            },
        },
    ));

    let view: Revisioned<VenireViewModel> = core.view();
    let json = serde_json::to_string(&view).expect("serialize viewmodel");
    let decoded: Revisioned<VenireViewModel> =
        serde_json::from_str(&json).expect("deserialize viewmodel");
    assert_eq!(view, decoded);

    // Event roundtrip across all domains.
    let events = vec![
        VenireEvent::AccountSync(AccountSyncEvent::RequestSync),
        VenireEvent::LibraryGuard(LibraryGuardEvent::AddMutedTag { tag: "ai".into() }),
        VenireEvent::Download(DownloadEvent::ClearFinished),
        VenireEvent::HostAck {
            operation: HostOperation::TriggerSync {
                account_id: "u1".into(),
            },
            ack: HostAck::Ok,
        },
    ];
    for ev in events {
        let s = serde_json::to_string(&ev).expect("serialize event");
        let back: VenireEvent = serde_json::from_str(&s).expect("deserialize event");
        assert_eq!(ev, back);
    }
}
