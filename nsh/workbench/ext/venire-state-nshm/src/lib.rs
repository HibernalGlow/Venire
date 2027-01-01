//! Thin NSH Native Module (`nshm`) Facade for `NSH-44` backed directly by
//! `core/venire_state_core` (Crux 0.20 `Event -> Model -> Effect -> ViewModel`, ADR-0028).
//!
//! Architecture boundaries:
//! - Single source of truth: delegates all domain state transitions, validation,
//!   monotonic `revision`, and `EffectRouter` routing directly to
//!   `venire_state_core::VenireStateRuntime` (in-process `Buffer` lane, zero FFI).
//! - Pure `nsh-core = "0.12.0"` + `venire_state_core`, zero FRB / UniFFI / QuickJS.
//! - NSH generates facade signatures. tools/state-contracts generates the JSON payload types.
//! - Preserves the original facade and adds `subscribe_delta` and `get_domain`.
//! - Projects only lightweight `Revisioned<VenireViewModel>` (never full artwork
//!   waterfalls or UI transients like hover/popover/scroll/draft_input).

mod detail_gesture;
mod detail_panel;
mod dev_launcher;
mod reactions;
mod rossi;
mod rossi_pages;
mod scroll_chrome;
mod search_workspace;
mod settings_core;
mod titlebar_gesture;
mod widget_board;

use std::sync::{Mutex, OnceLock};

use nsh_core::prelude::*;
use std::sync::atomic::{AtomicU64, Ordering};
use venire_state_core::domain::scroll_chrome::ScrollChromeEvent;

pub use venire_state_core::{
    AccountLibraryState, AccountProfile, AccountSyncEvent, AccountSyncView, ActiveArtistSummary,
    ArtistWorkspaceEvent, ArtistWorkspaceTab, ArtistWorkspaceView, CardAspectMode, CardInfoStyle,
    CardTagDisplayMode, DensityTier, DownloadEvent, DownloadQueueView, DownloadStatus,
    DownloadSummary, DownloadTask, FeedDensityEvent, FeedDensityHydration, FeedDensityView,
    FeedLayoutMode, HostAck, HostOperation, LibraryGuardEvent, LibraryGuardView,
    NovelProgressEntry, NovelProgressEvent, NovelProgressView, Revisioned, RossiDownloadEvent,
    RossiDownloadView, RossiPluginsEvent, RossiPluginsView, RossiPolicyEvent, RossiPolicyView,
    RossiReaderSessionEvent, RossiReaderSessionView, RossiShelfEvent, RossiShelfView,
    RossiSyncConfigEvent, RossiSyncConfigView, ShellBridgeAck, SocialArrangement, StateError,
    SyncStatus, TimelineConfig, TimelinePreset, VenireEvent, VenireStateRuntime, VenireViewModel,
};

mod contracts;
pub use contracts::*;

// Accessed under the same mutex as the runtime, including reset_for_test.
static GENERATION: AtomicU64 = AtomicU64::new(0);

static RUNTIME: OnceLock<Mutex<VenireStateRuntime>> = OnceLock::new();

fn runtime_lock() -> &'static Mutex<VenireStateRuntime> {
    RUNTIME.get_or_init(|| Mutex::new(VenireStateRuntime::buffered()))
}

/// Runs a full Crux `Event -> Model -> Effect -> HostAck -> ViewModel` cycle
/// in-process using the `Buffer<HostOperation>` lane (zero FFI crossing).
fn dispatch_and_resolve(
    runtime: &VenireStateRuntime,
    event: VenireEvent,
) -> Result<(bool, u64, Vec<HostOperation>), StateError> {
    let prev_rev = runtime.revision();
    let next_rev = runtime.dispatch(event)?;
    let mut effects = Vec::new();
    for mut req in runtime.drain_host_buffer() {
        effects.push(req.operation.clone());
        let _ = runtime.resolve_buffered_host(&mut req, HostAck::Ok);
    }
    let final_rev = runtime.revision();
    Ok((
        final_rev > prev_rev || next_rev > prev_rev,
        final_rev,
        effects,
    ))
}

#[native_module("venire-state-nshm")]
fn native(registry: &mut Registry) {
    registry
        .module::<StateFacade>()
        .module::<dev_launcher::DevLauncher>();
}

/// Stable UI-facing state facade backed by Crux `core/venire_state_core` (`NSH-44`).
#[module]
pub struct StateFacade;

#[module]
impl StateFacade {
    /// Project one brightness profile and optionally apply a background edit.
    pub fn system_material(request_json: String) -> String {
        use venire_state_core::domain::system_material::resolve;
        match serde_json::from_str(&request_json) {
            Ok(request) => serde_json::to_string(&resolve(request)).unwrap(),
            Err(_) => r#"{"error":"invalid_material_request"}"#.into(),
        }
    }

    /// Resolve detail edits and deliver only the current Crux operation.
    pub fn detail_panel(request_json: String) -> String {
        detail_panel::request(&request_json)
    }

    /// Create an isolated Crux gesture session for a mounted inspector.
    pub fn detail_gesture_create() -> u64 {
        detail_gesture::create()
    }
    /// Drop the session and ignore late samples for this handle.
    pub fn detail_gesture_dispose(handle: u64) {
        detail_gesture::dispose(handle);
    }
    /// Apply a wheel, gesture lifecycle or toolbar event to the inspector.
    pub fn detail_gesture(handle: u64, request: String) -> String {
        serde_json::from_str(&request)
            .map(|event| detail_gesture::dispatch(handle, event))
            .unwrap_or_default()
    }
    /// Apply absolute travel in points and a millisecond timestamp. Empty means no change.
    pub fn detail_gesture_sample(handle: u64, dx: f64, dy: f64, time: f64, end: bool) -> String {
        use venire_state_core::domain::detail_gesture::Event;
        let event = if end {
            Event::End { dx, dy, time }
        } else {
            Event::Move { dx, dy, time }
        };
        detail_gesture::dispatch(handle, event)
    }

    /// Create an isolated Crux titlebar double-click deduplication session.
    pub fn titlebar_gesture_create() -> u64 {
        titlebar_gesture::create()
    }
    /// Dispose the titlebar gesture session and ignore late events for this handle.
    pub fn titlebar_gesture_dispose(handle: u64) {
        titlebar_gesture::dispose(handle);
    }
    /// Dispatch a titlebar gesture event JSON payload to the Rust Crux slice.
    pub fn titlebar_gesture(handle: u64, request: String) -> String {
        serde_json::from_str(&request)
            .map(|event| titlebar_gesture::dispatch(handle, event))
            .unwrap_or_default()
    }

    /// Allocate an independent navigation projection for one mounted shell.
    pub fn scroll_chrome_create() -> u64 {
        scroll_chrome::create()
    }
    /// Release this shell. Late samples for this handle are ignored.
    pub fn scroll_chrome_dispose(handle: u64) {
        scroll_chrome::dispose(handle);
    }
    /// Reveal both bars and apply the auto-hide preferences of the current page.
    pub fn scroll_chrome_reset(handle: u64, top: bool, dock: bool) -> String {
        scroll_chrome::dispatch(handle, ScrollChromeEvent::Reset { top, dock })
    }

    /// Numeric scroll sample. Empty means the current projection remains valid.
    pub fn scroll_chrome(handle: u64, offset: f64, extent: f64) -> String {
        scroll_chrome::dispatch(handle, ScrollChromeEvent::Scroll { offset, extent })
    }
    /// Process a detail column scroll or the normalized vertical expansion of its cover.
    pub fn scroll_chrome_detail(
        handle: u64,
        previous: f64,
        offset: f64,
        extent: f64,
        expansion: bool,
    ) -> String {
        scroll_chrome::detail(handle, previous, offset, extent, expansion)
    }

    /// Return only the inspector projection, atomically with the event.
    pub fn image_detail(request_json: String) -> String {
        let guard = runtime_lock().lock().unwrap_or_else(|e| e.into_inner());
        let result = serde_json::from_str(&request_json)
            .map_err(|e| e.to_string())
            .and_then(|event| {
                guard
                    .dispatch(VenireEvent::ImageDetail(event))
                    .map_err(|e| e.to_string())
            });
        match result {
            Ok(_) => {
                serde_json::json!(guard.view_domain("image_detail").data.image_detail).to_string()
            }
            Err(error) => serde_json::json!({ "error": error }).to_string(),
        }
    }

    /// Dispatch a board event and return only the affected projection.
    pub fn widget_board(request_json: String) -> String {
        widget_board::request(&request_json)
            .unwrap_or_else(|error| serde_json::json!({ "error": error }))
            .to_string()
    }

    /// Execute pure Rust search workspace dialect, grouping, timeline, and filter queries.
    pub fn search_workspace(request_json: String) -> String {
        search_workspace::request(&request_json)
            .unwrap_or_else(|error| serde_json::json!({ "ok": false, "error": error }))
            .to_string()
    }

    /// Query or mutate NSH-51 settings schema, search index, activity stats,
    /// and workspace-isolated undo/redo history backed by `venire_state_core`.
    pub fn settings_core(request_json: String) -> String {
        settings_core::request(&request_json)
            .unwrap_or_else(|error| serde_json::json!({ "ok": false, "error": error }))
            .to_string()
    }

    /// Query or mutate Crux-backed Emoji Reactions, radial wheel layout/hit-test,
    /// rating, Keep linkage, and custom wheel settings.
    pub fn reactions(request_json: String) -> String {
        let runtime = runtime_lock().lock().unwrap_or_else(|e| e.into_inner());
        reactions::request(&runtime, &request_json)
            .unwrap_or_else(|error| serde_json::json!({ "ok": false, "error": error }))
            .to_string()
    }

    /// Read one Rossi launch route or dispatch an event and return only the page strip.
    pub fn rossi_pages(request_json: String) -> String {
        let runtime = runtime_lock().lock().unwrap_or_else(|e| e.into_inner());
        rossi_pages::request(&runtime, &request_json)
            .unwrap_or_else(|error| serde_json::json!({"error":error}).to_string())
    }

    /// Run a stateless read-only Rossi projection query (card badges, comment/history
    /// filtering, context menu layout resolution, insights, portable import/export,
    /// version comparison, SR condition, quick read, and LWW settings/plugin merge).
    pub fn rossi_query(request_json: String) -> String {
        rossi::query(&request_json)
            .unwrap_or_else(|error| serde_json::json!({ "error": error }))
            .to_string()
    }

    /// Validates and dispatches a `VenireEvent` JSON payload into Crux `VenireStateRuntime`.
    /// Increments `revision` only when domain state actually changes and resolves
    /// buffered `HostOperation` effects in-process.
    pub fn dispatch(event_json: String) -> String {
        let parsed: Result<StateEvent, _> = serde_json::from_str(&event_json);
        let guard = runtime_lock().lock().unwrap_or_else(|e| e.into_inner());
        let result = match parsed {
            Err(err) => DispatchResult {
                ok: false,
                changed: false,
                revision: guard.revision(),
                effects: Vec::new(),
                error: Some(format!("invalid_event_json: {err}")),
            },
            Ok(event) => match dispatch_and_resolve(&guard, event) {
                Ok((changed, revision, effects)) => DispatchResult {
                    ok: true,
                    changed,
                    revision,
                    effects,
                    error: None,
                },
                Err(error) => DispatchResult {
                    ok: false,
                    changed: false,
                    revision: guard.revision(),
                    effects: Vec::new(),
                    error: Some(error.to_string()),
                },
            },
        };
        serde_json::to_string(&result).unwrap_or_else(|_| {
            "{\"ok\":false,\"changed\":false,\"revision\":0,\"error\":\"serialize_failed\"}"
                .to_string()
        })
    }

    /// Empty, stale or invalid cursors bootstrap with an authoritative snapshot.
    pub fn subscribe_delta(cursor: String) -> String {
        let guard = runtime_lock().lock().unwrap_or_else(|e| e.into_inner());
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
        serde_json::to_string(&result).unwrap_or_else(|_| r#"{"error":"serialize_failed"}"#.into())
    }

    /// Project just one snapshot field for standalone domain adapters.
    pub fn get_domain(key: String) -> String {
        let guard = runtime_lock().lock().unwrap_or_else(|e| e.into_inner());
        serde_json::to_string(&guard.view_domain(&key))
            .unwrap_or_else(|_| r#"{"error":"serialize_failed"}"#.into())
    }

    /// Incremental revision subscription check. Returns serialized `SubscribeResult`
    /// JSON containing the current `u64` `revision`, a `changed` flag, and the lightweight
    /// `Revisioned<VenireViewModel>` only when the current `revision` is strictly greater
    /// than `since_revision`.
    ///
    /// # ABI boundary (`u32` cursor vs. internal `u64` revision)
    ///
    /// The parameter stays `u32` to preserve the stable `nshm` facade ABI signature
    /// (`subscribe(since_revision: u32) -> String`) and its generated TSX bindings
    /// without a breaking signature change (Option B).
    ///
    /// Internally, `VenireStateRuntime` maintains a monotonic `u64` `revision`, so
    /// `since_revision` is widened losslessly via `u64::from(since_revision)` and
    /// compared as `current > u64::from(since_revision)`. If `current` ever exceeds
    /// `u32::MAX`, callers passing a `u32` cursor can no longer suppress updates past
    /// `u32::MAX` — `changed` remains `true` and `SubscribeResult` continues to report
    /// the full `u64` `revision` alongside the snapshot.
    pub fn subscribe(since_revision: u32) -> String {
        let guard = runtime_lock().lock().unwrap_or_else(|e| e.into_inner());
        let current = guard.revision();
        let changed = current > u64::from(since_revision);
        let result = SubscribeResult {
            revision: current,
            changed,
            view_model: changed.then(|| guard.view()),
        };
        serde_json::to_string(&result)
            .unwrap_or_else(|_| "{\"revision\":0,\"changed\":false}".to_string())
    }

    /// Returns the lightweight `Revisioned<VenireViewModel>` JSON snapshot
    /// (`account_sync`, `library_guard`, `downloads`, `novel_progress`, `artist_workspace`,
    /// `revision` — never full waterfall lists or UI transients).
    pub fn get_view_model() -> String {
        let guard = runtime_lock().lock().unwrap_or_else(|e| e.into_inner());
        serde_json::to_string(&guard.view())
            .unwrap_or_else(|_| "{\"error\":\"serialize_failed\"}".to_string())
    }

    /// Executes an asynchronous host-effect command against Crux `VenireStateRuntime`.
    pub async fn execute(command_json: String) -> String {
        let parsed: Result<StateCommand, _> = serde_json::from_str(&command_json);
        let result = match parsed {
            Err(err) => {
                let guard = runtime_lock().lock().unwrap_or_else(|e| e.into_inner());
                ExecuteResult {
                    ok: false,
                    command: "invalid".to_string(),
                    revision: guard.revision(),
                    effects: Vec::new(),
                    detail: None,
                    error: Some(format!("invalid_command_json: {err}")),
                }
            }
            Ok(StateCommand::Ping) => {
                let guard = runtime_lock().lock().unwrap_or_else(|e| e.into_inner());
                ExecuteResult {
                    ok: true,
                    command: "ping".to_string(),
                    revision: guard.revision(),
                    effects: Vec::new(),
                    detail: Some("pong".to_string()),
                    error: None,
                }
            }
            Ok(StateCommand::PersistBookmark {
                artwork_id,
                bookmarked,
            }) => {
                let guard = runtime_lock().lock().unwrap_or_else(|e| e.into_inner());
                match dispatch_and_resolve(
                    &guard,
                    VenireEvent::LibraryGuard(LibraryGuardEvent::SetBookmarked {
                        artwork_id: artwork_id.clone(),
                        bookmarked,
                    }),
                ) {
                    Ok((_, revision, effects)) => ExecuteResult {
                        ok: true,
                        command: "persist_bookmark".to_string(),
                        revision,
                        effects,
                        detail: Some(format!("{artwork_id}:{bookmarked}")),
                        error: None,
                    },
                    Err(error) => ExecuteResult {
                        ok: false,
                        command: "persist_bookmark".to_string(),
                        revision: guard.revision(),
                        effects: Vec::new(),
                        detail: None,
                        error: Some(error.to_string()),
                    },
                }
            }
            Ok(StateCommand::PersistKeep { key, kept }) => {
                let guard = runtime_lock().lock().unwrap_or_else(|e| e.into_inner());
                match dispatch_and_resolve(
                    &guard,
                    VenireEvent::LibraryGuard(LibraryGuardEvent::SetKept {
                        key: key.clone(),
                        kept,
                    }),
                ) {
                    Ok((_, revision, effects)) => ExecuteResult {
                        ok: true,
                        command: "persist_keep".to_string(),
                        revision,
                        effects,
                        detail: Some(format!("{key}:{kept}")),
                        error: None,
                    },
                    Err(error) => ExecuteResult {
                        ok: false,
                        command: "persist_keep".to_string(),
                        revision: guard.revision(),
                        effects: Vec::new(),
                        detail: None,
                        error: Some(error.to_string()),
                    },
                }
            }
            Ok(StateCommand::SyncAccount { account_id }) => {
                let guard = runtime_lock().lock().unwrap_or_else(|e| e.into_inner());
                let mut collected_effects = Vec::new();
                let switch_res = if guard
                    .view_domain("account_sync")
                    .data
                    .account_sync
                    .and_then(|v| v.active_account_id)
                    .as_deref()
                    != Some(account_id.as_str())
                {
                    dispatch_and_resolve(
                        &guard,
                        VenireEvent::AccountSync(AccountSyncEvent::SwitchAccount {
                            account_id: account_id.clone(),
                        }),
                    )
                    .map(|(_, _, eff)| collected_effects.extend(eff))
                } else {
                    Ok(())
                };
                match switch_res.and_then(|_| {
                    dispatch_and_resolve(
                        &guard,
                        VenireEvent::AccountSync(AccountSyncEvent::RequestSync),
                    )
                }) {
                    Ok((_, revision, eff)) => {
                        collected_effects.extend(eff);
                        ExecuteResult {
                            ok: true,
                            command: "sync_account".to_string(),
                            revision,
                            effects: collected_effects,
                            detail: Some(account_id),
                            error: None,
                        }
                    }
                    Err(error) => ExecuteResult {
                        ok: false,
                        command: "sync_account".to_string(),
                        revision: guard.revision(),
                        effects: collected_effects,
                        detail: None,
                        error: Some(error.to_string()),
                    },
                }
            }
            Ok(StateCommand::ResetForTest) => {
                let mut guard = runtime_lock().lock().unwrap_or_else(|e| e.into_inner());
                *guard = VenireStateRuntime::buffered();
                GENERATION.fetch_add(1, Ordering::Relaxed);
                ExecuteResult {
                    ok: true,
                    command: "reset_for_test".to_string(),
                    revision: guard.revision(),
                    effects: Vec::new(),
                    detail: Some("reset".to_string()),
                    error: None,
                }
            }
        };
        serde_json::to_string(&result).unwrap_or_else(|_| {
            "{\"ok\":false,\"command\":\"serialize\",\"revision\":0,\"error\":\"serialize_failed\"}"
                .to_string()
        })
    }
}

#[cfg(test)]
mod facade_tests;
#[cfg(test)]
mod tests;
