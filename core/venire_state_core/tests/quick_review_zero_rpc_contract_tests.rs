//! Pure-Rust contract tests for Quick Review zero-per-frame RPC invariants
//! in `core/venire_state_core` (NSH-71 Track B / R71 -> R74).
//!
//! Architectural boundaries verified here:
//! - Discrete commit-only cross-page domain mutations (`AccountSync` + `LibraryGuard`)
//!   bump `revision` by 1 and emit exactly 1 in-process `Buffer<HostOperation>` effect
//!   with zero `Serialized` / `Parked` FFI crossings.
//! - Idempotent re-commits (including whitespace/case variants) and rejected invalid
//!   events produce 0 revision bumps, 0 `Render` effects, and 0 `HostOperation`s.
//! - Discrete Quick Review commits bypass `progress_throttle` for immediate snapshot
//!   delivery even while background download progress ticks are actively throttled.
//! - `HydrateAccountLibrary` normalizes all guard sets and never bounces persistence RPCs.
//! - `Revisioned<VenireViewModel>` stays lightweight and never leaks batch history or
//!   per-frame UI gesture/dial transients.

use std::{
    collections::BTreeSet,
    sync::Arc,
    time::Duration,
};

use crux_core::{App, Core};
use venire_state_core::{
    AccountLibraryState, AccountProfile, AccountSyncEvent, ArtworkMuteQuery, ContentSource,
    DownloadEvent, HostAck, HostDispatchMode, HostOperation, LibraryGuardEvent, NoopHostHandler,
    Revisioned, RuntimeConfig, StateError, VenireApp, VenireEffect, VenireEvent, VenireModel,
    VenireStateRuntime, VenireViewModel,
};

fn profile(id: &str, name: &str, provider: &str) -> AccountProfile {
    AccountProfile {
        account_id: id.to_string(),
        display_name: name.to_string(),
        provider: provider.to_string(),
    }
}

fn register_active_account(rt: &VenireStateRuntime, id: &str) {
    rt.dispatch(VenireEvent::AccountSync(
        AccountSyncEvent::RegisterAccount {
            profile: profile(id, id, "pixiv"),
            activate: true,
        },
    ))
    .expect("register active account");
}

#[test]
fn qr_discrete_commit_emits_single_host_effect_and_idempotent_recommit_is_zero_rpc() {
    let rt = VenireStateRuntime::buffered();
    register_active_account(&rt, "pixiv:1001");
    assert!(rt.drain_host_buffer().is_empty());
    assert!(rt.drain_serialized_effects().is_empty());
    assert!(rt.drain_parked_effects().is_empty());

    // 1. Bookmark commit on gesture/dial release -> 1 revision bump + 1 in-process Buffer effect.
    let rev_after_bm = rt
        .dispatch(VenireEvent::LibraryGuard(LibraryGuardEvent::SetBookmarked {
            artwork_id: "  9001  ".into(),
            bookmarked: true,
        }))
        .expect("bookmark commit");
    assert_eq!(rev_after_bm, 2);
    assert!(rt.drain_serialized_effects().is_empty());
    assert!(rt.drain_parked_effects().is_empty());
    let mut bm_reqs = rt.drain_host_buffer();
    assert_eq!(bm_reqs.len(), 1);
    assert_eq!(
        bm_reqs[0].operation,
        HostOperation::PersistBookmarkState {
            account_id: "pixiv:1001".into(),
            artwork_id: "9001".into(),
            bookmarked: true,
        }
    );
    rt.resolve_buffered_host(&mut bm_reqs[0], HostAck::Ok)
        .expect("resolve bookmark host ack");

    // 2. Idempotent re-commit (trimmed equivalent) -> 0 revision bump, 0 host effects, 0 FFI.
    let rev_dup_bm = rt
        .dispatch(VenireEvent::LibraryGuard(LibraryGuardEvent::SetBookmarked {
            artwork_id: "9001".into(),
            bookmarked: true,
        }))
        .expect("idempotent bookmark");
    assert_eq!(rev_dup_bm, 2);
    assert!(rt.drain_host_buffer().is_empty());
    assert!(rt.drain_serialized_effects().is_empty());

    // 3. Keep commit + idempotent re-commit.
    let rev_after_keep = rt
        .dispatch(VenireEvent::LibraryGuard(LibraryGuardEvent::SetKept {
            key: " pixiv:9001 ".into(),
            kept: true,
        }))
        .expect("keep commit");
    assert_eq!(rev_after_keep, 3);
    let mut keep_reqs = rt.drain_host_buffer();
    assert_eq!(keep_reqs.len(), 1);
    assert_eq!(
        keep_reqs[0].operation,
        HostOperation::PersistKeepState {
            account_id: "pixiv:1001".into(),
            key: "pixiv:9001".into(),
            kept: true,
        }
    );
    rt.resolve_buffered_host(&mut keep_reqs[0], HostAck::Ok)
        .expect("resolve keep host ack");

    let rev_dup_keep = rt
        .dispatch(VenireEvent::LibraryGuard(LibraryGuardEvent::SetKept {
            key: "pixiv:9001".into(),
            kept: true,
        }))
        .expect("idempotent keep");
    assert_eq!(rev_dup_keep, 3);
    assert!(rt.drain_host_buffer().is_empty());

    // 4. Mute tag & external work commits + case/whitespace idempotency.
    rt.dispatch(VenireEvent::LibraryGuard(LibraryGuardEvent::AddMutedTag {
        tag: "  R-18G  ".into(),
    }))
    .expect("mute tag");
    assert_eq!(rt.drain_host_buffer().len(), 1);
    let rev_after_tag = rt.view().revision;

    let rev_dup_tag = rt
        .dispatch(VenireEvent::LibraryGuard(LibraryGuardEvent::AddMutedTag {
            tag: "r-18g".into(),
        }))
        .expect("idempotent mute tag");
    assert_eq!(rev_dup_tag, rev_after_tag);
    assert!(rt.drain_host_buffer().is_empty());

    rt.dispatch(VenireEvent::LibraryGuard(
        LibraryGuardEvent::AddMutedExternalWork {
            source: "Gelbooru".into(),
            work_id: " 555 ".into(),
        },
    ))
    .expect("mute external work");
    assert_eq!(rt.drain_host_buffer().len(), 1);
    let rev_after_ext = rt.view().revision;

    let rev_dup_ext = rt
        .dispatch(VenireEvent::LibraryGuard(
            LibraryGuardEvent::AddMutedExternalWork {
                source: "GELBOORU".into(),
                work_id: "555".into(),
            },
        ))
        .expect("idempotent external mute");
    assert_eq!(rev_dup_ext, rev_after_ext);
    assert!(rt.drain_host_buffer().is_empty());

    // 5. Verify pure Crux Core emits zero Render & zero Host effects on idempotent re-commit.
    let core = Core::<VenireApp>::new();
    core.process_event(VenireEvent::AccountSync(
        AccountSyncEvent::RegisterAccount {
            profile: profile("pixiv:1001", "Glow", "pixiv"),
            activate: true,
        },
    ));
    let first_eff = core.process_event(VenireEvent::LibraryGuard(
        LibraryGuardEvent::SetBookmarked {
            artwork_id: "9001".into(),
            bookmarked: true,
        },
    ));
    assert!(first_eff.iter().any(|e| matches!(e, VenireEffect::Render(_))));
    assert!(first_eff.iter().any(|e| matches!(e, VenireEffect::Host(_))));
    let dup_eff = core.process_event(VenireEvent::LibraryGuard(
        LibraryGuardEvent::SetBookmarked {
            artwork_id: "9001".into(),
            bookmarked: true,
        },
    ));
    assert!(dup_eff.is_empty());
}

#[test]
fn qr_rejected_commits_preserve_error_atomicity_with_zero_rpc() {
    let rt = VenireStateRuntime::buffered();

    // No active account -> every LibraryGuard mutation is rejected atomically with 0 RPC.
    for ev in [
        LibraryGuardEvent::SetBookmarked {
            artwork_id: "100".into(),
            bookmarked: true,
        },
        LibraryGuardEvent::SetKept {
            key: "pixiv:100".into(),
            kept: true,
        },
        LibraryGuardEvent::AddMutedTag { tag: "ai".into() },
        LibraryGuardEvent::AddMutedPixivWork {
            work_id: "100".into(),
        },
        LibraryGuardEvent::AddMutedPixivUser {
            user_id: "77".into(),
        },
        LibraryGuardEvent::AddMutedExternalWork {
            source: "danbooru".into(),
            work_id: "100".into(),
        },
    ] {
        assert_eq!(
            rt.dispatch(VenireEvent::LibraryGuard(ev)),
            Err(StateError::NoActiveAccount)
        );
    }
    assert_eq!(rt.view().revision, 0);
    assert!(rt.drain_host_buffer().is_empty());
    assert!(rt.drain_serialized_effects().is_empty());

    // Blank identifiers with an active account -> rejected atomically with 0 RPC.
    register_active_account(&rt, "pixiv:1001");
    let rev_base = rt.view().revision;

    let blank_cases = [
        (
            LibraryGuardEvent::SetBookmarked {
                artwork_id: "   ".into(),
                bookmarked: true,
            },
            "artwork_id",
        ),
        (
            LibraryGuardEvent::SetKept {
                key: "\t ".into(),
                kept: true,
            },
            "key",
        ),
        (
            LibraryGuardEvent::AddMutedTag { tag: " ".into() },
            "tag",
        ),
        (
            LibraryGuardEvent::AddMutedPixivWork {
                work_id: "".into(),
            },
            "work_id",
        ),
        (
            LibraryGuardEvent::AddMutedPixivUser {
                user_id: "  ".into(),
            },
            "user_id",
        ),
        (
            LibraryGuardEvent::AddMutedExternalWork {
                source: " ".into(),
                work_id: "42".into(),
            },
            "source",
        ),
        (
            LibraryGuardEvent::AddMutedExternalWork {
                source: "gelbooru".into(),
                work_id: " ".into(),
            },
            "work_id",
        ),
    ];

    for (ev, expected_field) in blank_cases {
        assert_eq!(
            rt.dispatch(VenireEvent::LibraryGuard(ev)),
            Err(StateError::EmptyIdentifier {
                field: expected_field.into(),
            })
        );
    }
    assert_eq!(
        rt.dispatch(VenireEvent::LibraryGuard(
            LibraryGuardEvent::HydrateAccountLibrary {
                account_id: "   ".into(),
                state: AccountLibraryState::default(),
            }
        )),
        Err(StateError::EmptyAccountId)
    );
    assert_eq!(rt.view().revision, rev_base);
    assert!(rt.drain_host_buffer().is_empty());
    assert!(rt.drain_serialized_effects().is_empty());
}

#[tokio::test]
async fn qr_discrete_commits_bypass_progress_throttle_for_immediate_render() {
    let rt = VenireStateRuntime::new(
        Arc::new(NoopHostHandler),
        RuntimeConfig {
            progress_throttle: Duration::from_millis(250),
            host_mode: HostDispatchMode::Buffered,
        },
    );
    let rx = rt.subscribe();

    register_active_account(&rt, "pixiv:1001");
    rt.dispatch(VenireEvent::Download(DownloadEvent::Enqueue {
        task_id: "bg_dl".into(),
        source: "pixiv".into(),
        title: "Background".into(),
        target_path: "/tmp/bg.png".into(),
    }))
    .expect("enqueue bg download");
    rt.dispatch(VenireEvent::Download(DownloadEvent::MarkRunning {
        task_id: "bg_dl".into(),
    }))
    .expect("mark running");

    let published_before_burst = rx.borrow().revision;

    // 60 rapid background progress ticks are throttled on the watch channel.
    for frame in 1..=60u64 {
        let ev = VenireEvent::Download(DownloadEvent::UpdateProgress {
            task_id: "bg_dl".into(),
            progress: (frame as f32) / 100.0,
            bytes_downloaded: frame * 1024,
            total_bytes: Some(100 * 1024),
        });
        assert!(ev.is_throttlable_progress());
        rt.dispatch(ev).expect("progress tick");
    }
    assert_eq!(rx.borrow().revision, published_before_burst);
    assert_eq!(rt.view().revision, published_before_burst + 60);

    // Discrete Quick Review bookmark commit MUST NOT be throttled -> publishes immediately.
    let qr_bookmark = VenireEvent::LibraryGuard(LibraryGuardEvent::SetBookmarked {
        artwork_id: "777001".into(),
        bookmarked: true,
    });
    assert!(!qr_bookmark.is_throttlable_progress());
    let rev_bm = rt.dispatch(qr_bookmark).expect("qr bookmark commit");

    let snap_bm = rx.borrow().clone();
    assert_eq!(snap_bm.revision, rev_bm);
    assert_eq!(snap_bm.data.library_guard.bookmarked_count, 1);
    assert_eq!(
        snap_bm.data.library_guard.bookmarked_ids,
        vec!["777001".to_string()]
    );

    // Immediate subsequent Quick Review keep commit also bypasses throttle window.
    let qr_keep = VenireEvent::LibraryGuard(LibraryGuardEvent::SetKept {
        key: "pixiv:777001".into(),
        kept: true,
    });
    assert!(!qr_keep.is_throttlable_progress());
    let rev_keep = rt.dispatch(qr_keep).expect("qr keep commit");

    let snap_keep = rx.borrow().clone();
    assert_eq!(snap_keep.revision, rev_keep);
    assert_eq!(snap_keep.data.library_guard.kept_count, 1);
}

#[test]
fn qr_hydration_is_zero_host_rpc_and_normalizes_all_guard_sets() {
    let rt = VenireStateRuntime::buffered();
    register_active_account(&rt, "pixiv:1001");
    let rev_before = rt.view().revision;

    let dirty_state = AccountLibraryState {
        kept_keys: BTreeSet::from(["  pixiv:42  ".into(), "".into(), "   ".into()]),
        bookmarked_ids: BTreeSet::from([" 9001 ".into(), "".into()]),
        muted_tags: BTreeSet::from(["  AI-Generated ".into(), "NSFW".into(), "".into()]),
        muted_pixiv_user_ids: BTreeSet::from([" 888 ".into(), "".into()]),
        muted_pixiv_work_ids: BTreeSet::from([" 12345 ".into(), "".into()]),
        muted_external_keys: BTreeSet::from([
            " Gelbooru : 555 ".into(),
            " :123".into(),
            "danbooru: ".into(),
            "".into(),
        ]),
    };

    let rev_hydrated = rt
        .dispatch(VenireEvent::LibraryGuard(
            LibraryGuardEvent::HydrateAccountLibrary {
                account_id: "  pixiv:1001  ".into(),
                state: dirty_state.clone(),
            },
        ))
        .expect("hydrate");
    assert_eq!(rev_hydrated, rev_before + 1);
    // Hydration MUST NOT bounce Persist* HostOperations back to SQLite.
    assert!(rt.drain_host_buffer().is_empty());
    assert!(rt.drain_serialized_effects().is_empty());

    let guard = &rt.view().data.library_guard;
    assert_eq!(guard.kept_keys, vec!["pixiv:42"]);
    assert_eq!(guard.bookmarked_ids, vec!["9001"]);
    assert_eq!(guard.muted_tags, vec!["ai-generated", "nsfw"]);
    assert_eq!(guard.muted_pixiv_user_ids, vec!["888"]);
    assert_eq!(guard.muted_pixiv_work_ids, vec!["12345"]);
    assert_eq!(guard.muted_external_keys, vec!["gelbooru:555"]);

    // Re-hydrating with the same unnormalized payload is a strict 0-RPC no-op.
    let rev_rehydrate = rt
        .dispatch(VenireEvent::LibraryGuard(
            LibraryGuardEvent::HydrateAccountLibrary {
                account_id: "pixiv:1001".into(),
                state: dirty_state,
            },
        ))
        .expect("idempotent rehydrate");
    assert_eq!(rev_rehydrate, rev_hydrated);
    assert!(rt.drain_host_buffer().is_empty());

    // Subsequent discrete commits matching already-hydrated entries are 0-RPC no-ops.
    assert_eq!(
        rt.dispatch(VenireEvent::LibraryGuard(LibraryGuardEvent::SetBookmarked {
            artwork_id: "9001".into(),
            bookmarked: true,
        }))
        .unwrap(),
        rev_hydrated
    );
    assert_eq!(
        rt.dispatch(VenireEvent::LibraryGuard(LibraryGuardEvent::SetKept {
            key: "pixiv:42".into(),
            kept: true,
        }))
        .unwrap(),
        rev_hydrated
    );
    assert!(rt.drain_host_buffer().is_empty());
}

#[test]
fn qr_account_switch_and_removal_isolate_library_guard_and_mute_queries() {
    let mut model = VenireModel::default();
    let app = VenireApp;

    for (id, activate) in [("pixiv:1", true), ("pixiv:2", false)] {
        let _ = app.update(
            VenireEvent::AccountSync(AccountSyncEvent::RegisterAccount {
                profile: profile(id, id, "pixiv"),
                activate,
            }),
            &mut model,
        );
    }

    for ev in [
        LibraryGuardEvent::SetBookmarked {
            artwork_id: "12345".into(),
            bookmarked: true,
        },
        LibraryGuardEvent::AddMutedPixivWork {
            work_id: "12345".into(),
        },
        LibraryGuardEvent::AddMutedPixivUser {
            user_id: "999".into(),
        },
        LibraryGuardEvent::AddMutedTag {
            tag: "R-18G".into(),
        },
        LibraryGuardEvent::AddMutedExternalWork {
            source: "Gelbooru".into(),
            work_id: "555".into(),
        },
    ] {
        let _ = app.update(VenireEvent::LibraryGuard(ev), &mut model);
    }

    // Account 1 mute rules: Pixiv vs External strict isolation.
    assert!(model.is_artwork_muted(&ArtworkMuteQuery {
        source: &ContentSource::Pixiv,
        work_id: "12345",
        user_id: Some("1"),
        tags: &[],
    }));
    assert!(!model.is_artwork_muted(&ArtworkMuteQuery {
        source: &ContentSource::External("gelbooru".into()),
        work_id: "12345",
        user_id: Some("999"),
        tags: &[],
    }));
    assert!(model.is_artwork_muted(&ArtworkMuteQuery {
        source: &ContentSource::External("GELBOORU".into()),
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

    // Switch to Account 2 -> clean isolation.
    let _ = app.update(
        VenireEvent::AccountSync(AccountSyncEvent::SwitchAccount {
            account_id: "pixiv:2".into(),
        }),
        &mut model,
    );
    assert_eq!(app.view(&model).data.library_guard.bookmarked_count, 0);
    assert!(!model.is_artwork_muted(&ArtworkMuteQuery {
        source: &ContentSource::Pixiv,
        work_id: "12345",
        user_id: Some("999"),
        tags: &["r-18g"],
    }));

    // Switch back to Account 1, then remove Account 1 -> fallback to Account 2 and purge Account 1.
    let _ = app.update(
        VenireEvent::AccountSync(AccountSyncEvent::SwitchAccount {
            account_id: "pixiv:1".into(),
        }),
        &mut model,
    );
    assert_eq!(app.view(&model).data.library_guard.bookmarked_count, 1);

    let _ = app.update(
        VenireEvent::AccountSync(AccountSyncEvent::RemoveAccount {
            account_id: "pixiv:1".into(),
        }),
        &mut model,
    );
    let view_after = app.view(&model);
    assert_eq!(
        view_after.data.account_sync.active_account_id.as_deref(),
        Some("pixiv:2")
    );
    assert!(model.library_guard.account_state("pixiv:1").is_none());
}

#[test]
fn qr_host_ack_failure_and_recovery_preserves_model_consistency() {
    let rt = VenireStateRuntime::buffered();
    register_active_account(&rt, "pixiv:1001");

    rt.dispatch(VenireEvent::LibraryGuard(LibraryGuardEvent::SetBookmarked {
        artwork_id: "500".into(),
        bookmarked: true,
    }))
    .expect("bookmark");
    let mut reqs = rt.drain_host_buffer();
    assert_eq!(reqs.len(), 1);

    let rev_before_fail = rt.view().revision;
    rt.resolve_buffered_host(
        &mut reqs[0],
        HostAck::Failed {
            message: "sqlite busy".into(),
        },
    )
    .expect("resolve failed ack");

    let snap_fail = rt.view();
    assert_eq!(snap_fail.revision, rev_before_fail + 1);
    assert_eq!(snap_fail.data.last_host_error.as_deref(), Some("sqlite busy"));
    assert_eq!(snap_fail.data.library_guard.bookmarked_ids, vec!["500"]);

    // Subsequent successful host ack clears last_host_error and bumps revision.
    rt.dispatch(VenireEvent::LibraryGuard(LibraryGuardEvent::SetKept {
        key: "pixiv:500".into(),
        kept: true,
    }))
    .expect("keep");
    let mut keep_reqs = rt.drain_host_buffer();
    assert_eq!(keep_reqs.len(), 1);
    let rev_before_ok = rt.view().revision;
    rt.resolve_buffered_host(&mut keep_reqs[0], HostAck::Ok)
        .expect("resolve ok ack");
    let snap_ok = rt.view();
    assert_eq!(snap_ok.revision, rev_before_ok + 1);
    assert_eq!(snap_ok.data.last_host_error, None);

    // Another HostAck::Ok when last_host_error is already None produces no redundant revision bump.
    rt.dispatch(VenireEvent::LibraryGuard(LibraryGuardEvent::SetKept {
        key: "pixiv:501".into(),
        kept: true,
    }))
    .expect("keep 501");
    let mut keep2_reqs = rt.drain_host_buffer();
    let rev_before_noop_ack = rt.view().revision;
    rt.resolve_buffered_host(&mut keep2_reqs[0], HostAck::Ok)
        .expect("resolve ok noop ack");
    assert_eq!(rt.view().revision, rev_before_noop_ack);
}

#[test]
fn qr_viewmodel_projection_stays_lightweight_and_forbids_transient_or_batch_leaks() {
    let rt = VenireStateRuntime::buffered();
    register_active_account(&rt, "pixiv:1001");
    rt.dispatch(VenireEvent::LibraryGuard(LibraryGuardEvent::SetBookmarked {
        artwork_id: "8080".into(),
        bookmarked: true,
    }))
    .expect("bookmark");
    rt.dispatch(VenireEvent::LibraryGuard(LibraryGuardEvent::SetKept {
        key: "pixiv:8080".into(),
        kept: true,
    }))
    .expect("keep");

    let snap: Revisioned<VenireViewModel> = rt.view();
    let value = serde_json::to_value(&snap).expect("serialize to Value");

    let root_keys: BTreeSet<&str> = value
        .as_object()
        .expect("root object")
        .keys()
        .map(String::as_str)
        .collect();
    assert_eq!(root_keys, BTreeSet::from(["revision", "data"]));

    let data_keys: BTreeSet<&str> = value["data"]
        .as_object()
        .expect("data object")
        .keys()
        .map(String::as_str)
        .collect();
    assert_eq!(
        data_keys,
        BTreeSet::from([
            "account_sync",
            "library_guard",
            "downloads",
            "novel_progress",
            "reader_progress",
            "image_detail",
            "widget_boards",
            "reactions",
            "feed_density",
            "rpc_cache",
            "rossi_pages",
            "rossi_policy",
            "rossi_shelf",
            "rossi_plugins",
            "rossi_download",
            "rossi_reader_session",
            "rossi_sync_config",
            "artist_workspace",
            "bubbles",
            "last_host_error",
            "active_opaque_surface_handle",
            "last_shell_ack",
        ])
    );

    let json = serde_json::to_string(&snap).expect("serialize to JSON");
    for forbidden in [
        "workIds",
        "work_ids",
        "batchHistory",
        "batch_history",
        "dragOffsetY",
        "drag_offset_y",
        "dragProgress",
        "drag_progress",
        "hoveredPetalIndex",
        "hovered_petal_index",
        "hover",
        "scroll",
        "popover",
        "draft_input",
        "waterfall",
        "items",
    ] {
        assert!(
            !json.contains(&format!("\"{forbidden}\":")),
            "VenireViewModel must not leak transient or batch field: {forbidden}"
        );
    }

    let decoded: Revisioned<VenireViewModel> =
        serde_json::from_str(&json).expect("roundtrip ViewModel");
    assert_eq!(snap, decoded);

    // Lossless JSON roundtrip for Quick Review-relevant events & host operations.
    let qr_events = [
        VenireEvent::LibraryGuard(LibraryGuardEvent::SetBookmarked {
            artwork_id: "8080".into(),
            bookmarked: false,
        }),
        VenireEvent::LibraryGuard(LibraryGuardEvent::SetKept {
            key: "pixiv:8080".into(),
            kept: false,
        }),
        VenireEvent::LibraryGuard(LibraryGuardEvent::AddMutedExternalWork {
            source: "gelbooru".into(),
            work_id: "99".into(),
        }),
        VenireEvent::AccountSync(AccountSyncEvent::SwitchAccount {
            account_id: "pixiv:1001".into(),
        }),
    ];
    for ev in qr_events {
        let encoded = serde_json::to_string(&ev).expect("encode event");
        let back: VenireEvent = serde_json::from_str(&encoded).expect("decode event");
        assert_eq!(ev, back);
    }
}

#[test]
fn qr_mute_removal_and_bookmark_toggle_emit_exact_delta_effects() {
    let rt = VenireStateRuntime::buffered();
    register_active_account(&rt, "pixiv:1001");

    // Toggle bookmark on -> off -> off (no-op).
    rt.dispatch(VenireEvent::LibraryGuard(LibraryGuardEvent::SetBookmarked {
        artwork_id: "300".into(),
        bookmarked: true,
    }))
    .unwrap();
    assert_eq!(rt.drain_host_buffer().len(), 1);

    rt.dispatch(VenireEvent::LibraryGuard(LibraryGuardEvent::SetBookmarked {
        artwork_id: "300".into(),
        bookmarked: false,
    }))
    .unwrap();
    let off_reqs = rt.drain_host_buffer();
    assert_eq!(off_reqs.len(), 1);
    assert_eq!(
        off_reqs[0].operation,
        HostOperation::PersistBookmarkState {
            account_id: "pixiv:1001".into(),
            artwork_id: "300".into(),
            bookmarked: false,
        }
    );

    let rev_after_off = rt.view().revision;
    rt.dispatch(VenireEvent::LibraryGuard(LibraryGuardEvent::SetBookmarked {
        artwork_id: "300".into(),
        bookmarked: false,
    }))
    .unwrap();
    assert_eq!(rt.view().revision, rev_after_off);
    assert!(rt.drain_host_buffer().is_empty());

    // Add two mute tags -> remove one -> verify PersistMuteRules carries exact remaining sorted set.
    rt.dispatch(VenireEvent::LibraryGuard(LibraryGuardEvent::AddMutedTag {
        tag: "beta".into(),
    }))
    .unwrap();
    rt.dispatch(VenireEvent::LibraryGuard(LibraryGuardEvent::AddMutedTag {
        tag: "alpha".into(),
    }))
    .unwrap();
    let _ = rt.drain_host_buffer();

    rt.dispatch(VenireEvent::LibraryGuard(
        LibraryGuardEvent::RemoveMutedTag {
            tag: "  BETA ".into(),
        },
    ))
    .unwrap();
    let rm_reqs = rt.drain_host_buffer();
    assert_eq!(rm_reqs.len(), 1);
    assert_eq!(
        rm_reqs[0].operation,
        HostOperation::PersistMuteRules {
            account_id: "pixiv:1001".into(),
            muted_tags: vec!["alpha".into()],
            muted_pixiv_user_ids: vec![],
            muted_pixiv_work_ids: vec![],
            muted_external_keys: vec![],
        }
    );

    // Removing an already-absent tag is a 0-RPC no-op.
    let rev_after_rm = rt.view().revision;
    rt.dispatch(VenireEvent::LibraryGuard(
        LibraryGuardEvent::RemoveMutedTag {
            tag: "beta".into(),
        },
    ))
    .unwrap();
    assert_eq!(rt.view().revision, rev_after_rm);
    assert!(rt.drain_host_buffer().is_empty());
}
