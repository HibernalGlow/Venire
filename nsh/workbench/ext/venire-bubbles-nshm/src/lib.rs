//! Thin NSH access to a Crux session per shell. The UI receives only the
//! revisioned render projection. Persistence requests stay on the Rust side.
mod storage;
#[cfg(test)]
mod tests;

use nsh_core::prelude::*;
use serde_json::{Value, json};
use std::collections::HashMap;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Arc, LazyLock, Mutex};
use venire_bubbles_core::{
    MobileBubblePlacement, MobileBubblePlacementInput, WorkspaceRetentionConfig,
    ffi::estimate_bytes_json, resolve_mobile_bubble_placement,
};
use venire_state_core::{
    HostAck, HostOperation, VenireEvent, VenireStateRuntime,
    domain::bubbles::{BubbleEvent, gesture},
};

static NEXT_HANDLE: AtomicU64 = AtomicU64::new(1);
static ENGINES: LazyLock<Mutex<HashMap<u64, Session>>> =
    LazyLock::new(|| Mutex::new(HashMap::new()));

#[derive(Default, serde::Deserialize)]
#[serde(default, rename_all = "camelCase")]
struct Config {
    retention_config: WorkspaceRetentionConfig,
    pending_load: bool,
    cold_start: bool,
    state: Value,
}

struct Session {
    runtime: VenireStateRuntime,
    account: Option<i64>,
    retention: WorkspaceRetentionConfig,
    pending: Option<Vec<BubbleEvent>>,
    // Serialize host acknowledgements with dispatch (including its validator mirror).
    gate: Arc<Mutex<()>>,
    writer: storage::Writer,
    island: gesture::Island,
}

impl Session {
    fn create(config: Config) -> Result<Self, String> {
        let session = Self {
            runtime: VenireStateRuntime::buffered(),
            account: None,
            retention: config.retention_config,
            pending: config.pending_load.then(Vec::new),
            gate: Default::default(),
            writer: Default::default(),
            island: Default::default(),
        };
        session.restore(config.state, config.cold_start)?;
        Ok(session)
    }

    fn restore(&self, state: Value, cold_start: bool) -> Result<(), String> {
        self.runtime
            .dispatch(VenireEvent::Bubbles(BubbleEvent::Restore {
                state,
                retention_config: self.retention,
                cold_start,
            }))
            .map(|_| ())
            .map_err(|err| err.to_string())
    }

    #[cfg(test)]
    fn attach(&mut self, account: i64, state: Value) -> Result<(), String> {
        self.attach_with_preferences(
            account,
            state,
            BubbleEvent::Configure {
                restore_on_startup: true,
                single_bubble_window_mode: "FULLSCREEN".into(),
            },
        )
    }

    fn attach_with_preferences(
        &mut self,
        account: i64,
        state: Value,
        preferences: BubbleEvent,
    ) -> Result<(), String> {
        if self.account.is_some() {
            return Err("account already attached".into());
        }
        // Attach transactionally. Invalid pending input must never publish or
        // persist a partially restored account.
        let mut next = Self::create(Config {
            state,
            retention_config: self.retention,
            pending_load: false,
            cold_start: true,
        })?;
        next.runtime
            .dispatch(VenireEvent::Bubbles(preferences))
            .map_err(|e| e.to_string())?;
        for event in self.pending.iter().flatten() {
            next.runtime
                .dispatch(VenireEvent::Bubbles(event.clone()))
                .map_err(|e| e.to_string())?;
        }
        next.account = Some(account);
        next.writer = self.writer.clone();
        next.flush()?;
        *self = next;
        Ok(())
    }

    fn snapshot(&self) -> Value {
        let view = self.runtime.view();
        json!({"ok":true,"revision":view.revision,"snapshot":view.data.bubbles,"error":view.data.last_host_error})
    }

    fn dispatch(&mut self, event: BubbleEvent) -> Result<bool, String> {
        if matches!(event, BubbleEvent::Restore { .. }) {
            return Err("restore requires an account load".into());
        }
        if let Some(pending) = &mut self.pending {
            pending.push(event);
            return Ok(false);
        }
        let _guard = self.gate.lock().unwrap_or_else(|e| e.into_inner());
        if matches!(
            event,
            BubbleEvent::Configure {
                restore_on_startup: false,
                ..
            }
        ) {
            self.writer.suspend()?;
        }
        let before = self.runtime.view().revision;
        let after = self
            .runtime
            .dispatch(VenireEvent::Bubbles(event))
            .map_err(|err| err.to_string())?;
        self.flush()?;
        Ok(before != after)
    }

    fn flush(&self) -> Result<(), String> {
        for mut request in self.runtime.drain_host_buffer() {
            let HostOperation::PersistBubbles { state } = &mut request.operation else {
                unreachable!()
            };
            let state = state.take();
            let Some(account) = self.account else {
                self.runtime
                    .resolve_buffered_host(&mut request, HostAck::Ok)
                    .map_err(|err| err.to_string())?;
                continue;
            };
            let runtime = self.runtime.clone();
            let gate = self.gate.clone();
            let writer = self.writer.clone();
            let ticket = writer.schedule();
            storage::enqueue(move || {
                let ack = writer.scheduled(ticket, account, state);
                let _guard = gate.lock().unwrap_or_else(|e| e.into_inner());
                let _ = runtime.resolve_buffered_host(&mut request, ack);
            })?;
        }
        Ok(())
    }

    fn retry(&self) -> Result<(), String> {
        let Some(account) = self.account else {
            return Ok(());
        };
        let (writer, runtime, gate) =
            (self.writer.clone(), self.runtime.clone(), self.gate.clone());
        storage::enqueue(move || {
            if let Some(ack) = writer.retry(account) {
                let _guard = gate.lock().unwrap_or_else(|e| e.into_inner());
                let _ = runtime.dispatch(VenireEvent::HostAck {
                    operation: HostOperation::PersistBubbles { state: None },
                    ack,
                });
            }
        })
    }
}

fn with_session(handle: u64, run: impl FnOnce(&mut Session) -> Result<Value, String>) -> String {
    let mut sessions = ENGINES.lock().unwrap_or_else(|e| e.into_inner());
    sessions
        .get_mut(&handle)
        .ok_or_else(|| "invalid engine handle".to_owned())
        .and_then(run)
        .unwrap_or_else(|message| json!({"ok":false,"error":message}))
        .to_string()
}

#[native_module("venire-bubbles-nshm")]
fn native(registry: &mut Registry) {
    registry.module::<BubblesFacade>();
}

/// Workspace bubble lifecycle, with no page data crossing the bridge.
#[module]
pub struct BubblesFacade;

#[module]
impl BubblesFacade {
    /// Create a session. Pending sessions queue intents until their first load.
    pub fn engine_create(init_json: String) -> u64 {
        let Ok(config) = serde_json::from_str(&init_json) else {
            return 0;
        };
        let Ok(session) = Session::create(config) else {
            return 0;
        };
        let id = NEXT_HANDLE.fetch_add(1, Ordering::Relaxed);
        ENGINES
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .insert(id, session);
        id
    }
    /// Release the session without cancelling already queued storage operations.
    pub fn engine_dispose(handle: u64) {
        ENGINES
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .remove(&handle);
    }
    /// Read after preceding writes. A stale reply cannot bind to a replaced handle.
    pub async fn engine_load(
        handle: u64,
        account_id: i64,
        restore: bool,
        single_mode: String,
    ) -> String {
        let preferences = BubbleEvent::Configure {
            restore_on_startup: restore,
            single_bubble_window_mode: single_mode,
        };
        if !restore {
            return with_session(handle, |session| {
                session.attach_with_preferences(account_id, Value::Null, preferences)?;
                Ok(session.snapshot())
            });
        }
        let result =
            storage::ordered(move || storage::rpc("bubbles.load", json!({"accountId":account_id})))
                .await;
        with_session(handle, |session| {
            let data = result??;
            if data["accountId"] != account_id {
                return Err("wrong workspace account".into());
            }
            let state = data.get("state").ok_or("missing bubble state")?.clone();
            session.attach_with_preferences(account_id, state, preferences)?;
            Ok(session.snapshot())
        })
    }
    /// Dispatch one typed event synchronously and return its render projection.
    pub fn engine_dispatch(handle: u64, command_json: String) -> String {
        with_session(handle, |session| {
            let event = serde_json::from_str(&command_json).map_err(|err| err.to_string())?;
            let changed = session.dispatch(event)?;
            let mut response = session.snapshot();
            response["changed"] = json!(changed);
            Ok(response)
        })
    }
    /// Fetch a bounded page outside Crux. Query selection, pagination and
    /// response projection stay in the framework-independent bubble domain.
    pub async fn content(handle: u64, workspace_id: String, detail: bool) -> String {
        let plan = {
            let sessions = ENGINES.lock().unwrap_or_else(|e| e.into_inner());
            let Some(session) = sessions.get(&handle) else {
                return json!({"error":"invalid session"}).to_string();
            };
            let view = session.runtime.view().data.bubbles;
            if detail {
                view.detail_request().map(Err)
            } else {
                view.content_query(&workspace_id, session.account.unwrap_or_default())
                    .map(Ok)
            }
        };
        let result = blocking(move || -> Result<Value, String> {
            let plan = plan.map_err(|e| e.to_string())?;
            let query = match plan {
                Ok(query) => query,
                Err(req) => return storage::rpc(req.method, req.params),
            };
            let mut data = storage::rpc(query.request.method, query.request.params.clone())?;
            if let Some(req) = query.ranking_request(&data) {
                data = storage::rpc(req.method, req.params)?;
            } else if query.request.method == "search.presets.list" {
                data = json!({"items":[]});
            }
            query.project(data).map_err(|e| e.to_string())
        })
        .await
        .map_err(|e| e.to_string())
        .and_then(|r| r);
        result
            .unwrap_or_else(|message| json!({"error":message}))
            .to_string()
    }
    /// Route local inspector events to this session, never the underlying feed inspector.
    pub fn image_detail(handle: u64, event_json: String) -> String {
        with_session(handle, |session| {
            let event = serde_json::from_str(&event_json).map_err(|err| err.to_string())?;
            let _guard = session.gate.lock().unwrap_or_else(|e| e.into_inner());
            session
                .runtime
                .dispatch(VenireEvent::ImageDetail(event))
                .map_err(|err| err.to_string())?;
            Ok(json!(session.runtime.view().data.image_detail))
        })
    }
    /// Return the current bubble projection for an existing handle.
    pub fn engine_snapshot(handle: u64) -> String {
        let sessions = ENGINES.lock().unwrap_or_else(|e| e.into_inner());
        sessions
            .get(&handle)
            .map(|session| session.snapshot()["snapshot"].to_string())
            .unwrap_or_else(|| "{}".into())
    }
    /// Observe the result of queued storage requests without blocking the UI.
    pub async fn storage_status(handle: u64) -> String {
        let result = storage::ordered(|| ()).await;
        with_session(handle, |session| {
            result?;
            Ok(json!({"ok":true,"error":session.runtime.view().data.last_host_error}))
        })
    }
    /// Requeue only a failed write, ordered with account switches and clear.
    pub async fn retry_storage(handle: u64) -> String {
        let scheduled = with_session(handle, |session| session.retry().map(|_| Value::Null));
        if scheduled != "null" {
            return scheduled;
        }
        Self::storage_status(handle).await
    }
    /// A setting may use either Flutter wire spelling or its NSH alias.
    pub fn resolve_placement(input_json: String) -> String {
        let mut input: Value = serde_json::from_str(&input_json).unwrap_or(Value::Null);
        if input.is_object() {
            input["placement"] = json!(MobileBubblePlacement::from_setting(
                input["placement"].as_str().unwrap_or_default()
            ));
        }
        serde_json::from_value::<MobileBubblePlacementInput>(input)
            .map(|v| json!(resolve_mobile_bubble_placement(v)).to_string())
            .unwrap_or_else(|_| "{}".into())
    }
    /// Pure classification. Pointer geometry and animation remain local.
    pub fn drag_feedback(sample_json: String) -> String {
        serde_json::from_str(&sample_json)
            .map(|s| json!(gesture::classify(s)).as_str().unwrap().to_owned())
            .unwrap_or_else(|_| "idle".into())
    }
    /// Only a committed gesture produces a revision, snapshot or host write.
    pub fn island_input(handle: u64, owner: String, sample_json: String) -> String {
        with_session(handle, |session| {
            if sample_json.is_empty() {
                session.island = Default::default();
                return Ok(json!({"claimed":false,"progress":0}));
            }
            let sample = serde_json::from_str(&sample_json).map_err(|e| e.to_string())?;
            let mut feedback = session.island.sample(sample, &owner);
            let mut response = json!(feedback);
            if let Some(event) = feedback.command.take()
                && session
                    .runtime
                    .view()
                    .data
                    .bubbles
                    .selected_workspace_id
                    .as_deref()
                    == Some(owner.as_str())
                && session.dispatch(event)?
            {
                response["snapshot"] = json!(session.runtime.view().data.bubbles);
            }
            Ok(response)
        })
    }
    /// Return the shared workspace retention estimate.
    pub fn estimate_bytes(input_json: String) -> i64 {
        estimate_bytes_json(&input_json)
    }
}
