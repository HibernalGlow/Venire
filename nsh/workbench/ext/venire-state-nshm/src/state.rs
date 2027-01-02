use super::*;
use std::sync::{LazyLock, RwLock, RwLockReadGuard, RwLockWriteGuard, atomic::AtomicU64};

pub(super) static GENERATION: AtomicU64 = AtomicU64::new(0);
static RUNTIME: LazyLock<RwLock<VenireStateRuntime>> =
    LazyLock::new(|| RwLock::new(VenireStateRuntime::buffered()));
pub(super) fn read_runtime() -> RwLockReadGuard<'static, VenireStateRuntime> {
    RUNTIME.read().unwrap_or_else(|e| e.into_inner())
}
pub(super) fn write_runtime() -> RwLockWriteGuard<'static, VenireStateRuntime> {
    RUNTIME.write().unwrap_or_else(|e| e.into_inner())
}

pub fn image_detail(raw: &str) -> String {
    let result = wire::decode(raw).and_then(|event| {
        let guard = write_runtime();
        guard
            .dispatch(VenireEvent::ImageDetail(event))
            .map_err(|e| e.to_string())?;
        Ok(guard.view_domain("image_detail").data.image_detail)
    });
    wire::response(result)
}

pub fn dispatch(event_json: &str) -> String {
    let parsed = wire::decode::<StateEvent>(event_json);
    let result = {
        let guard = write_runtime();
        let prev = guard.revision();
        let result = parsed
            .map_err(|e| format!("invalid_event_json: {e}"))
            .and_then(|event| dispatch_and_resolve(&guard, event).map_err(|e| e.to_string()));
        match result {
            Ok((changed, revision, effects)) => DispatchResult {
                ok: true,
                changed,
                revision,
                effects,
                error: None,
            },
            Err(error) => DispatchResult {
                ok: false,
                changed: prev != guard.revision(),
                revision: guard.revision(),
                effects: vec![],
                error: Some(error),
            },
        }
    };
    wire::encode(&result)
}
/// Empty, stale or invalid cursors bootstrap with an authoritative snapshot.
pub fn subscribe_delta(cursor: &str) -> String {
    let guard = read_runtime();
    let generation = GENERATION.load(Ordering::Relaxed);
    let since = cursor.split_once(':').and_then(|(epoch, rev)| {
        (epoch.parse::<u64>().ok()? == generation).then(|| rev.parse::<u64>().ok())?
    });
    let revision = guard.revision();
    let cursor = format!("{generation}:{revision}");
    let result = match since {
        Some(prev) if prev == revision => DeltaResult::Unchanged { cursor, revision },
        Some(prev) if prev < revision => DeltaResult::Delta {
            cursor,
            revision,
            data: Box::new(guard.delta_since(prev).data),
        },
        _ => DeltaResult::Snapshot {
            cursor,
            snapshot: Box::new(guard.view()),
        },
    };
    drop(guard);
    wire::encode(&result)
}

/// Project just one snapshot field for standalone domain adapters.
pub fn get_domain(key: &str) -> String {
    let guard = read_runtime();
    let snapshot = guard.view_domain(key);
    drop(guard);
    wire::encode(&snapshot)
}

pub fn subscribe(since_revision: u32) -> String {
    let guard = read_runtime();
    let current = guard.revision();
    let changed = current > u64::from(since_revision);
    let result = SubscribeResult {
        revision: current,
        changed,
        view_model: changed.then(|| guard.view()),
    };
    drop(guard);
    wire::encode(&result)
}

pub fn get_view_model() -> String {
    let snapshot = read_runtime().view();
    wire::encode(&snapshot)
}

pub fn execute(command_json: &str) -> String {
    let command = wire::decode::<StateCommand>(command_json);
    let result = match command {
        Err(error) => ExecuteResult {
            ok: false,
            command: "invalid".into(),
            revision: read_runtime().revision(),
            effects: vec![],
            detail: None,
            error: Some(format!("invalid_command_json: {error}")),
        },
        Ok(StateCommand::Ping) => ExecuteResult {
            ok: true,
            command: "ping".into(),
            revision: read_runtime().revision(),
            effects: vec![],
            detail: Some("pong".into()),
            error: None,
        },
        Ok(command) => mutate(&mut write_runtime(), command),
    };
    wire::encode(&result)
}

fn mutate(guard: &mut VenireStateRuntime, command: StateCommand) -> ExecuteResult {
    let mut effects = Vec::new();
    let mut send =
        |event| dispatch_and_resolve(guard, event).map(|(_, _, ops)| effects.extend(ops));
    let (name, result) = match command {
        StateCommand::PersistBookmark {
            artwork_id,
            bookmarked,
        } => {
            let detail = format!("{artwork_id}:{bookmarked}");
            (
                "persist_bookmark",
                send(VenireEvent::LibraryGuard(
                    LibraryGuardEvent::SetBookmarked {
                        artwork_id,
                        bookmarked,
                    },
                ))
                .map(|_| detail),
            )
        }
        StateCommand::PersistKeep { key, kept } => {
            let detail = format!("{key}:{kept}");
            (
                "persist_keep",
                send(VenireEvent::LibraryGuard(LibraryGuardEvent::SetKept {
                    key,
                    kept,
                }))
                .map(|_| detail),
            )
        }
        StateCommand::SyncAccount { account_id } => {
            let current = guard
                .view_domain("account_sync")
                .data
                .account_sync
                .and_then(|v| v.active_account_id);
            let switch = if current.as_ref() != Some(&account_id) {
                send(VenireEvent::AccountSync(AccountSyncEvent::SwitchAccount {
                    account_id: account_id.clone(),
                }))
            } else {
                Ok(())
            };
            (
                "sync_account",
                switch
                    .and_then(|_| send(VenireEvent::AccountSync(AccountSyncEvent::RequestSync)))
                    .map(|_| account_id),
            )
        }
        StateCommand::ResetForTest => {
            let result = if host::busy(guard) {
                Err(StateError::InvalidArgument {
                    message: "rossi_host_busy".into(),
                })
            } else {
                *guard = VenireStateRuntime::buffered();
                GENERATION.fetch_add(1, Ordering::Relaxed);
                Ok("reset".into())
            };
            ("reset_for_test", result)
        }
        StateCommand::Ping => unreachable!(),
    };
    let (detail, error) = match result {
        Ok(detail) => (Some(detail), None),
        Err(e) => (None, Some(e.to_string())),
    };
    ExecuteResult {
        ok: error.is_none(),
        command: name.into(),
        revision: guard.revision(),
        effects,
        detail,
        error,
    }
}
