use std::{
    future::Future,
    pin::Pin,
    sync::{Arc, Mutex},
    time::Duration,
};

use venire_state_core::{
    AccountProfile, AccountSyncEvent, DownloadEvent, DownloadStatus, HostAck, HostEffectHandler,
    HostOperation, LibraryGuardEvent, RuntimeConfig, StateError, SyncStatus, VenireEvent,
    VenireStateRuntime,
};

struct RecordingHostHandler {
    ops: Mutex<Vec<HostOperation>>,
    fail_sync: Mutex<bool>,
}

impl RecordingHostHandler {
    fn new(fail_sync: bool) -> Self {
        Self {
            ops: Mutex::new(Vec::new()),
            fail_sync: Mutex::new(fail_sync),
        }
    }

    fn set_fail_sync(&self, fail: bool) {
        *self.fail_sync.lock().unwrap() = fail;
    }

    fn recorded(&self) -> Vec<HostOperation> {
        self.ops.lock().unwrap().clone()
    }
}

impl HostEffectHandler for RecordingHostHandler {
    fn handle(
        &self,
        operation: HostOperation,
    ) -> Pin<Box<dyn Future<Output = HostAck> + Send + '_>> {
        self.ops.lock().unwrap().push(operation.clone());
        let should_fail = matches!(operation, HostOperation::TriggerSync { .. })
            && *self.fail_sync.lock().unwrap();
        Box::pin(async move {
            tokio::time::sleep(Duration::from_millis(5)).await;
            if should_fail {
                HostAck::Failed {
                    message: "remote 503".into(),
                }
            } else {
                HostAck::Ok
            }
        })
    }
}

#[tokio::test]
async fn runtime_executes_host_effects_asynchronously_and_propagates_errors() {
    let handler = Arc::new(RecordingHostHandler::new(true));
    let runtime = VenireStateRuntime::new(
        handler.clone(),
        RuntimeConfig {
            progress_throttle: Duration::ZERO,
            ..RuntimeConfig::default()
        },
    );
    let mut rx = runtime.subscribe();

    runtime
        .dispatch(VenireEvent::AccountSync(
            AccountSyncEvent::RegisterAccount {
                profile: AccountProfile {
                    account_id: "u1".into(),
                    display_name: "Glow".into(),
                    provider: "pixiv".into(),
                },
                activate: true,
            },
        ))
        .unwrap();

    // RequestSync -> triggers async HostOperation::TriggerSync -> handler fails -> HostAck::Failed updates state.
    runtime
        .dispatch(VenireEvent::AccountSync(AccountSyncEvent::RequestSync))
        .unwrap();

    // Wait until async HostAck::Failed lands on watch channel.
    tokio::time::timeout(Duration::from_secs(2), async {
        loop {
            if matches!(
                rx.borrow().data.account_sync.sync_status,
                SyncStatus::Failed { .. }
            ) {
                break;
            }
            rx.changed().await.unwrap();
        }
    })
    .await
    .expect("timed out waiting for async HostAck::Failed");

    let snap = runtime.view();
    assert_eq!(snap.data.last_host_error.as_deref(), Some("remote 503"));
    assert_eq!(
        snap.data.account_sync.sync_status,
        SyncStatus::Failed {
            message: "remote 503".into()
        }
    );
    assert_eq!(
        handler.recorded(),
        vec![HostOperation::TriggerSync {
            account_id: "u1".into()
        }]
    );

    // Next successful host effect clears `last_host_error`.
    handler.set_fail_sync(false);
    runtime
        .dispatch(VenireEvent::LibraryGuard(LibraryGuardEvent::SetKept {
            key: "pixiv:42".into(),
            kept: true,
        }))
        .unwrap();

    tokio::time::timeout(Duration::from_secs(2), async {
        loop {
            if rx.borrow().data.last_host_error.is_none() {
                break;
            }
            rx.changed().await.unwrap();
        }
    })
    .await
    .expect("timed out waiting for last_host_error to clear");
}

#[tokio::test]
async fn runtime_throttles_high_frequency_progress_but_flushes_terminal_events_immediately() {
    let runtime = VenireStateRuntime::new(
        Arc::new(venire_state_core::NoopHostHandler),
        RuntimeConfig {
            progress_throttle: Duration::from_millis(200),
            ..RuntimeConfig::default()
        },
    );
    let rx = runtime.subscribe();

    runtime
        .dispatch(VenireEvent::Download(DownloadEvent::Enqueue {
            task_id: "t1".into(),
            source: "pixiv".into(),
            title: "Big Video".into(),
            target_path: "/tmp/big.mp4".into(),
        }))
        .unwrap();
    runtime
        .dispatch(VenireEvent::Download(DownloadEvent::MarkRunning {
            task_id: "t1".into(),
        }))
        .unwrap();

    let published_rev_after_start = rx.borrow().revision;

    // Rapid burst of 20 progress ticks within < 5ms should be throttled (not published immediately).
    for i in 1..=20u64 {
        runtime
            .dispatch(VenireEvent::Download(DownloadEvent::UpdateProgress {
                task_id: "t1".into(),
                progress: (i as f32) / 25.0,
                bytes_downloaded: i * 1024,
                total_bytes: Some(25 * 1024),
            }))
            .unwrap();
    }

    // Core model advanced all 20 revisions, while watch channel stayed throttled!
    assert_eq!(runtime.view().revision, published_rev_after_start + 20);
    assert_eq!(rx.borrow().revision, published_rev_after_start);

    // Manual flush publishes latest throttled snapshot immediately.
    assert!(runtime.flush_deferred_render());
    assert_eq!(rx.borrow().revision, published_rev_after_start + 20);
    assert!(!runtime.flush_deferred_render());

    // Another progress tick gets throttled, then terminal Complete bypasses throttling immediately!
    runtime
        .dispatch(VenireEvent::Download(DownloadEvent::UpdateProgress {
            task_id: "t1".into(),
            progress: 0.95,
            bytes_downloaded: 24 * 1024,
            total_bytes: Some(25 * 1024),
        }))
        .unwrap();
    assert_eq!(rx.borrow().revision, published_rev_after_start + 20);

    runtime
        .dispatch(VenireEvent::Download(DownloadEvent::Complete {
            task_id: "t1".into(),
            bytes_downloaded: Some(25 * 1024),
        }))
        .unwrap();

    // Terminal Complete MUST be visible immediately on watch channel without waiting for throttle window.
    let published = rx.borrow().clone();
    assert_eq!(published.revision, runtime.view().revision);
    assert_eq!(
        published.data.downloads.tasks[0].status,
        DownloadStatus::Completed
    );
    assert_eq!(published.data.downloads.tasks[0].progress, 1.0);
}

#[tokio::test]
async fn runtime_error_atomicity_and_concurrent_dispatch_safety() {
    let runtime = VenireStateRuntime::with_noop_handler();
    runtime
        .dispatch(VenireEvent::AccountSync(
            AccountSyncEvent::RegisterAccount {
                profile: AccountProfile {
                    account_id: "u1".into(),
                    display_name: "Glow".into(),
                    provider: "pixiv".into(),
                },
                activate: true,
            },
        ))
        .unwrap();

    // Invalid dispatch returns Err and keeps revision unchanged.
    let rev_before = runtime.view().revision;
    let err = runtime
        .dispatch(VenireEvent::Download(DownloadEvent::Pause {
            task_id: "missing".into(),
        }))
        .unwrap_err();
    assert_eq!(err, StateError::DownloadTaskNotFound("missing".into()));
    assert_eq!(runtime.view().revision, rev_before);

    // Spawn 16 concurrent tasks dispatching 25 unique kept keys + 1 download task each.
    let mut handles = Vec::new();
    for worker in 0..16usize {
        let rt = runtime.clone();
        handles.push(tokio::spawn(async move {
            let mut last_rev = 0u64;
            for idx in 0..25usize {
                let rev = rt
                    .dispatch(VenireEvent::LibraryGuard(LibraryGuardEvent::SetKept {
                        key: format!("w{worker}:item{idx}"),
                        kept: true,
                    }))
                    .unwrap();
                assert!(rev > last_rev, "revision must strictly advance per worker");
                last_rev = rev;
            }
            let dl_id = format!("dl_worker_{worker}");
            rt.dispatch(VenireEvent::Download(DownloadEvent::Enqueue {
                task_id: dl_id.clone(),
                source: "pixiv".into(),
                title: dl_id.clone(),
                target_path: format!("/tmp/{dl_id}.png"),
            }))
            .unwrap();
            rt.dispatch(VenireEvent::Download(DownloadEvent::MarkRunning {
                task_id: dl_id.clone(),
            }))
            .unwrap();
            rt.dispatch(VenireEvent::Download(DownloadEvent::Complete {
                task_id: dl_id,
                bytes_downloaded: Some(512),
            }))
            .unwrap();
        }));
    }

    for h in handles {
        h.await.unwrap();
    }

    let final_view = runtime.view();
    assert_eq!(final_view.data.library_guard.kept_count, 16 * 25);
    assert_eq!(final_view.data.downloads.summary.total, 16);
    assert_eq!(final_view.data.downloads.summary.completed, 16);
    assert!((final_view.data.downloads.summary.overall_progress - 1.0).abs() < 1e-6);
}
