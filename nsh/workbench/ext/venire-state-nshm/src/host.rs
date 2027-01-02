//! The NSH worker shares Breeze's existing RTLD_LOCAL storage handle.
//! Breeze reads the saved provider settings. Credentials never enter this module.
use super::*;
use crux_core::Request;
use futures_channel::oneshot;
use serde_json::{Value, json};
use std::{
    panic::{AssertUnwindSafe, catch_unwind},
    sync::{LazyLock, mpsc},
    time::SystemTime,
};
use venire_state_core::domain::rossi_sync_config::{BackupPhase, CloudSyncRunPhase};

#[derive(Default, Debug)]
struct Outcome {
    merged: u32,
    uploaded: bool,
}
type Completion = Result<Outcome, &'static str>;
type Reply = oneshot::Sender<Completion>;

trait HostExecutor {
    fn execute(&self, op: &HostOperation) -> Completion;
}

struct Breeze;
impl HostExecutor for Breeze {
    fn execute(&self, op: &HostOperation) -> Completion {
        use HostOperation::*;
        // Never copy raw provider errors (possibly containing userinfo) into state.
        let call = |method, params: Value| {
            let reply = venire_breeze_native::dispatch_json_sync(method, &params.to_string());
            let mut frame: Value =
                serde_json::from_str(&reply).map_err(|_| "invalid_breeze_response")?;
            if frame["ok"] != true || !frame["data"].is_object() {
                return Err(match method {
                    "run_cloud_sync" => "rossi_sync_failed",
                    "rossi_backup_export" => "rossi_backup_export_failed",
                    _ => "rossi_backup_restore_failed",
                });
            }
            Ok(frame["data"].take())
        };
        match op {
            RunRossiCloudSync { mode } => {
                let data = call("run_cloud_sync", json!({"mode":mode}))?;
                Ok(Outcome {
                    merged: data["comicMergedRecords"]
                        .as_u64()
                        .and_then(|n| n.try_into().ok())
                        .ok_or("invalid_sync_result")?,
                    uploaded: data["comicUploaded"]
                        .as_bool()
                        .ok_or("invalid_sync_result")?,
                })
            }
            RunRossiBackupExport { destination_path } => {
                let data = call("rossi_backup_export", json!({}))?;
                backup::export(destination_path.as_ref(), &data)
                    .map_err(|_| "backup_write_failed")?;
                Ok(Outcome::default())
            }
            RunRossiBackupRestore { archive_path } => {
                let data =
                    backup::read(archive_path.as_ref()).map_err(|_| "invalid_rossi_backup")?;
                if call("rossi_backup_restore", data)?["restored"] != true {
                    return Err("backup_restore_failed");
                }
                Ok(Outcome::default())
            }
            _ => Err("unsupported_host_operation"),
        }
    }
}

struct Job {
    request: Request<HostOperation>,
    generation: u64,
    reply: Option<Reply>,
}

static WORKER: LazyLock<Option<mpsc::SyncSender<Job>>> = LazyLock::new(|| {
    let (tx, rx) = mpsc::sync_channel::<Job>(1);
    std::thread::Builder::new()
        .name("rossi-state-host".into())
        .spawn(move || {
            for job in rx {
                job.run(&Breeze);
            }
        })
        .ok()
        .map(|_| tx)
});

impl Job {
    fn run(mut self, executor: &impl HostExecutor) {
        let result = catch_unwind(AssertUnwindSafe(|| {
            executor.execute(&self.request.operation)
        }))
        .unwrap_or(Err("rossi_worker_failed"));
        let result = {
            let guard = write_runtime();
            if self.generation == GENERATION.load(Ordering::Relaxed) {
                complete(&guard, &mut self.request, result)
            } else {
                Err("stale_runtime")
            }
        };
        if let Some(reply) = self.reply {
            let _ = reply.send(result);
        }
    }
}

fn complete(
    runtime: &VenireStateRuntime,
    request: &mut Request<HostOperation>,
    result: Completion,
) -> Completion {
    let (ok, message, ack) = match &result {
        Ok(_) => (true, "completed".to_owned(), HostAck::Ok),
        Err(code) => (
            false,
            code.to_string(),
            HostAck::Failed {
                message: code.to_string(),
            },
        ),
    };
    let event = match request.operation {
        HostOperation::RunRossiCloudSync { .. } => RossiSyncConfigEvent::FinishCloudSync {
            ok,
            message,
            merged_records: result.as_ref().map_or(0, |out| out.merged),
            completed_at_ms: SystemTime::now()
                .duration_since(SystemTime::UNIX_EPOCH)
                .unwrap_or_default()
                .as_millis() as i64,
        },
        _ => RossiSyncConfigEvent::FinishBackup { ok, message },
    };
    runtime
        .resolve_buffered_host(request, ack)
        .map_err(|_| "resolve_failed")?;
    runtime
        .dispatch(VenireEvent::RossiSyncConfig(event))
        .map_err(|_| "finish_failed")?;
    result
}

pub(super) fn busy(runtime: &VenireStateRuntime) -> bool {
    let view = runtime
        .view_domain("rossi_sync_config")
        .data
        .rossi_sync_config
        .unwrap();
    view.sync_phase == CloudSyncRunPhase::Syncing
        || matches!(
            view.backup_phase,
            BackupPhase::Exporting | BackupPhase::Restoring
        )
}

pub(super) fn dispatch_and_resolve(
    runtime: &VenireStateRuntime,
    event: VenireEvent,
) -> Result<(bool, u64, Vec<HostOperation>), StateError> {
    dispatch(runtime, event, None)
}

fn dispatch(
    runtime: &VenireStateRuntime,
    event: VenireEvent,
    mut reply: Option<Reply>,
) -> Result<(bool, u64, Vec<HostOperation>), StateError> {
    use RossiSyncConfigEvent::*;
    if matches!(
        event,
        VenireEvent::HostAck { .. }
            | VenireEvent::RossiSyncConfig(FinishCloudSync { .. } | FinishBackup { .. })
    ) {
        return Err(StateError::InvalidArgument {
            message: "internal_host_event".into(),
        });
    }
    if matches!(
        event,
        VenireEvent::RossiSyncConfig(
            TriggerCloudSync { .. } | RequestBackupExport { .. } | RequestBackupRestore { .. }
        )
    ) && busy(runtime)
    {
        return Err(StateError::InvalidArgument {
            message: "rossi_host_busy".into(),
        });
    }
    let prev = runtime.revision();
    runtime.dispatch(event)?;
    let mut effects = Vec::new();
    for mut req in runtime.drain_host_buffer() {
        effects.push(req.operation.clone());
        match req.operation {
            HostOperation::RunRossiCloudSync { .. }
            | HostOperation::RunRossiBackupExport { .. }
            | HostOperation::RunRossiBackupRestore { .. } => {
                let job = Job {
                    request: req,
                    generation: GENERATION.load(Ordering::Relaxed),
                    reply: reply.take(),
                };
                let mut failed = match WORKER.as_ref() {
                    Some(tx) => match tx.try_send(job) {
                        Ok(()) => continue,
                        Err(
                            mpsc::TrySendError::Full(job) | mpsc::TrySendError::Disconnected(job),
                        ) => job,
                    },
                    None => job,
                };
                let result = complete(runtime, &mut failed.request, Err("worker_unavailable"));
                if let Some(reply) = failed.reply {
                    let _ = reply.send(result);
                }
                return Err(StateError::InvalidArgument {
                    message: "worker_unavailable".into(),
                });
            }
            // Existing domain adapters consume the effects in DispatchResult.
            // A handoff must never erase a previous host failure.
            _ => runtime
                .resolve_buffered_host(&mut req, HostAck::Delegated)
                .map_err(|_| StateError::InvalidArgument {
                    message: "handoff_failed".into(),
                })?,
        }
    }
    let revision = runtime.revision();
    Ok((revision > prev, revision, effects))
}

pub(super) async fn cloud_sync(mode: String) -> String {
    let (tx, rx) = oneshot::channel();
    let event = VenireEvent::RossiSyncConfig(RossiSyncConfigEvent::TriggerCloudSync { mode });
    let dispatched = dispatch(&write_runtime(), event, Some(tx));
    if let Err(e) = dispatched {
        return wire::error(&e.to_string());
    }
    match rx.await.unwrap_or(Err("worker_unavailable")) {
        Ok(out) => wire::encode(
            &json!({"ok":true,"data":{"comicMergedRecords":out.merged,"comicUploaded":out.uploaded}}),
        ),
        Err(code) => wire::error(code),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::time::Duration;

    struct Controlled {
        started: mpsc::Sender<()>,
        outcome: mpsc::Receiver<Completion>,
    }
    impl HostExecutor for Controlled {
        fn execute(&self, op: &HostOperation) -> Completion {
            assert!(matches!(op, HostOperation::RunRossiCloudSync { .. }));
            self.started.send(()).unwrap();
            self.outcome.recv_timeout(Duration::from_secs(10)).unwrap()
        }
    }

    #[test]
    fn pending_work_allows_reads_and_only_host_can_complete() {
        let start = || {
            VenireEvent::RossiSyncConfig(RossiSyncConfigEvent::TriggerCloudSync {
                mode: "auto".into(),
            })
        };
        for result in [
            Err("offline"),
            Ok(Outcome {
                merged: 7,
                uploaded: true,
            }),
        ] {
            let (tx, mut rx) = oneshot::channel();
            let job = {
                let runtime = write_runtime();
                runtime.dispatch(start()).unwrap();
                let [request] = runtime.drain_host_buffer().try_into().unwrap();
                Job {
                    request,
                    generation: GENERATION.load(Ordering::Relaxed),
                    reply: Some(tx),
                }
            };
            let (started, ready) = mpsc::channel();
            let (release, outcome) = mpsc::channel();
            let worker = std::thread::spawn(move || job.run(&Controlled { started, outcome }));
            ready.recv_timeout(Duration::from_secs(10)).unwrap();
            let pending: Value = wire::decode(&state::get_domain("rossi_sync_config")).unwrap();
            assert_eq!(
                pending["data"]["rossi_sync_config"]["sync_phase"],
                "syncing"
            );
            assert!(rx.try_recv().unwrap().is_none());
            {
                let runtime = write_runtime();
                let revision = runtime.revision();
                assert!(dispatch_and_resolve(&runtime, start()).is_err());
                let fake = RossiSyncConfigEvent::FinishCloudSync {
                    ok: true,
                    message: "forged".into(),
                    merged_records: 999,
                    completed_at_ms: 1,
                };
                assert!(
                    dispatch_and_resolve(&runtime, VenireEvent::RossiSyncConfig(fake)).is_err()
                );
                assert_eq!(runtime.revision(), revision);
            }
            let success = result.is_ok();
            release.send(result).unwrap();
            worker.join().unwrap();
            let reply = rx.try_recv().unwrap().unwrap();
            let view = read_runtime().view().data;
            if success {
                assert!(reply.unwrap().uploaded);
                assert_eq!(view.rossi_sync_config.last_merged_records, 7);
                assert_eq!(
                    view.rossi_sync_config.sync_phase,
                    CloudSyncRunPhase::Succeeded
                );
                assert_eq!(view.last_host_error, None);
            } else {
                assert_eq!(reply.unwrap_err(), "offline");
                assert_eq!(view.rossi_sync_config.sync_phase, CloudSyncRunPhase::Failed);
                let runtime = write_runtime();
                runtime
                    .dispatch(VenireEvent::HostAck {
                        operation: HostOperation::RefreshRpcCacheStats,
                        ack: HostAck::Delegated,
                    })
                    .unwrap();
                assert_eq!(
                    runtime.view().data.last_host_error.as_deref(),
                    Some("offline")
                );
            }
        }
    }
}
