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
    state: Value,
}

struct Session {
    runtime: VenireStateRuntime,
    account: Option<i64>,
    retention: WorkspaceRetentionConfig,
    pending: Option<Vec<BubbleEvent>>,
    // Serialize host acknowledgements with dispatch (including its validator mirror).
    gate: Arc<Mutex<()>>,
}

impl Session {
    fn create(config: Config) -> Result<Self, String> {
        let session = Self {
            runtime: VenireStateRuntime::buffered(),
            account: None,
            retention: config.retention_config,
            pending: config.pending_load.then(Vec::new),
            gate: Default::default(),
        };
        session.restore(config.state)?;
        Ok(session)
    }

    fn restore(&self, state: Value) -> Result<(), String> {
        self.runtime
            .dispatch(VenireEvent::Bubbles(BubbleEvent::Restore {
                state,
                retention_config: self.retention,
            }))
            .map(|_| ())
            .map_err(|err| err.to_string())
    }

    fn attach(&mut self, account: i64, state: Value) -> Result<(), String> {
        if self.account.is_some() {
            return Err("account already attached".into());
        }
        self.restore(state)?;
        self.account = Some(account);
        for event in self.pending.take().unwrap_or_default() {
            self.dispatch(event)?;
        }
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
        let before = self.runtime.view().revision;
        let after = self
            .runtime
            .dispatch(VenireEvent::Bubbles(event))
            .map_err(|err| err.to_string())?;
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
            storage::enqueue(move || {
                let ack = match storage::write(account, state) {
                    Ok(()) => HostAck::Ok,
                    Err(message) => HostAck::Failed { message },
                };
                let _guard = gate.lock().unwrap_or_else(|e| e.into_inner());
                let _ = runtime.resolve_buffered_host(&mut request, ack);
            })?;
        }
        Ok(before != after)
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
    pub async fn engine_load(handle: u64, account_id: i64) -> String {
        let result =
            storage::ordered(move || storage::rpc("bubbles.load", json!({"accountId":account_id})))
                .await;
        with_session(handle, |session| {
            let data = result??;
            let state = data.get("state").ok_or("missing bubble state")?.clone();
            session.attach(account_id, state)?;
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
    /// Route local inspector events to this session, never the underlying feed inspector.
    pub fn image_detail(handle: u64, event_json: String) -> String {
        with_session(handle, |session| {
            let event = serde_json::from_str(&event_json).map_err(|err| err.to_string())?;
            let _guard = session.gate.lock().unwrap_or_else(|e| e.into_inner());
            session.runtime.dispatch(VenireEvent::ImageDetail(event)).map_err(|err| err.to_string())?;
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
    /// Return the shared workspace retention estimate.
    pub fn estimate_bytes(input_json: String) -> i64 {
        estimate_bytes_json(&input_json)
    }
}
