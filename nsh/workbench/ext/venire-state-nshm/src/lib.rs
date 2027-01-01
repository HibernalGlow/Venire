//! Thin NSH Native Module (`nshm`) Facade for `NSH-44` backed directly by
//! `core/venire_state_core` (Crux 0.20 `Event -> Model -> Effect -> ViewModel`, ADR-0028).
//!
//! Architecture boundaries:
//! - Single source of truth: delegates all domain state transitions, validation,
//!   monotonic `revision`, and `EffectRouter` routing directly to
//!   `venire_state_core::VenireStateRuntime` (in-process `Buffer` lane, zero FFI).
//! - Pure `nsh-core = "0.11.1"` + `venire_state_core`, zero FRB / UniFFI / QuickJS.
//! - Auto-generated TSX declarations via `nsh check --offline` (zero hand-written `.d.ts`).
//! - Exposes four stable UI facade APIs: `dispatch`, `subscribe`, `get_view_model`, `execute`.
//! - Projects only lightweight `Revisioned<VenireViewModel>` (never full artwork
//!   waterfalls or UI transients like hover/popover/scroll/draft_input).

mod dev_launcher;
mod reactions;
mod rossi;
mod rossi_pages;
mod detail_gesture;
mod detail_panel;
mod scroll_chrome;
mod widget_board;

use std::sync::{Mutex, OnceLock};

use nsh_core::prelude::*;
use serde::{Deserialize, Serialize};
use venire_state_core::domain::scroll_chrome::ScrollChromeEvent;

pub use venire_state_core::{
    AccountLibraryState, AccountProfile, AccountSyncEvent, AccountSyncView, ActiveArtistSummary,
    ArtistWorkspaceEvent, ArtistWorkspaceTab, ArtistWorkspaceView, CardAspectMode, CardInfoStyle,
    CardTagDisplayMode, DensityTier, DownloadEvent, DownloadQueueView, DownloadStatus, DownloadSummary,
    DownloadTask, FeedDensityEvent, FeedDensityHydration, FeedDensityView, FeedLayoutMode, HostAck,
    HostOperation, LibraryGuardEvent, LibraryGuardView, NovelProgressEntry, NovelProgressEvent,
    NovelProgressView, Revisioned, RossiDownloadEvent, RossiDownloadView, RossiPluginsEvent,
    RossiPluginsView, RossiPolicyEvent, RossiPolicyView, RossiReaderSessionEvent, RossiReaderSessionView,
    RossiShelfEvent, RossiShelfView, RossiSyncConfigEvent, RossiSyncConfigView, ShellBridgeAck,
    SocialArrangement, StateError, SyncStatus, TimelineConfig, TimelinePreset, VenireEvent,
    VenireStateRuntime, VenireViewModel,
};

pub type StateEvent = VenireEvent;
pub type StateViewModel = VenireViewModel;
pub type RevisionedViewModel = Revisioned<VenireViewModel>;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DispatchResult {
    pub ok: bool,
    pub changed: bool,
    pub revision: u64,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub effects: Vec<HostOperation>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SubscribeResult {
    pub revision: u64,
    pub changed: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub view_model: Option<RevisionedViewModel>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ExecuteResult {
    pub ok: bool,
    pub command: String,
    pub revision: u64,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub effects: Vec<HostOperation>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub detail: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum StateCommand {
    Ping,
    PersistBookmark { artwork_id: String, bookmarked: bool },
    PersistKeep { key: String, kept: bool },
    SyncAccount { account_id: String },
    ResetForTest,
}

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
    let prev_rev = runtime.view().revision;
    let next_rev = runtime.dispatch(event)?;
    let mut effects = Vec::new();
    for mut req in runtime.drain_host_buffer() {
        effects.push(req.operation.clone());
        let _ = runtime.resolve_buffered_host(&mut req, HostAck::Ok);
    }
    let final_rev = runtime.view().revision;
    Ok((final_rev > prev_rev || next_rev > prev_rev, final_rev, effects))
}

#[native_module("venire-state-nshm")]
fn native(registry: &mut Registry) {
    registry.module::<StateFacade>().module::<dev_launcher::DevLauncher>();
}

/// Stable UI-facing state facade backed by Crux `core/venire_state_core` (`NSH-44`).
#[module]
pub struct StateFacade;

#[module]
impl StateFacade {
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
        let event = if end { Event::End { dx, dy, time } } else { Event::Move { dx, dy, time } };
        detail_gesture::dispatch(handle, event)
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
    pub fn scroll_chrome_detail(handle: u64, previous: f64, offset: f64, extent: f64, expansion: bool) -> String {
        scroll_chrome::detail(handle, previous, offset, extent, expansion)
    }

    /// Return only the inspector projection, atomically with the event.
    pub fn image_detail(request_json: String) -> String {
        let guard = runtime_lock().lock().unwrap_or_else(|e| e.into_inner());
        let result = serde_json::from_str(&request_json)
            .map_err(|e| e.to_string())
            .and_then(|event| guard.dispatch(VenireEvent::ImageDetail(event)).map_err(|e| e.to_string()));
        match result {
            Ok(_) => serde_json::json!(guard.view().data.image_detail).to_string(),
            Err(error) => serde_json::json!({ "error": error }).to_string(),
        }
    }

    /// Dispatch a board event and return only the affected projection.
    pub fn widget_board(request_json: String) -> String {
        widget_board::request(&request_json)
            .unwrap_or_else(|error| serde_json::json!({ "error": error }))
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
                revision: guard.view().revision,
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
                    revision: guard.view().revision,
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
        let snapshot = guard.view();
        let current = snapshot.revision;
        let changed = current > u64::from(since_revision);
        let result = SubscribeResult {
            revision: current,
            changed,
            view_model: if changed { Some(snapshot) } else { None },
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
                    revision: guard.view().revision,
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
                    revision: guard.view().revision,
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
                        revision: guard.view().revision,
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
                        revision: guard.view().revision,
                        effects: Vec::new(),
                        detail: None,
                        error: Some(error.to_string()),
                    },
                }
            }
            Ok(StateCommand::SyncAccount { account_id }) => {
                let guard = runtime_lock().lock().unwrap_or_else(|e| e.into_inner());
                let mut collected_effects = Vec::new();
                let switch_res = if guard.view().data.account_sync.active_account_id.as_deref()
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
                    dispatch_and_resolve(&guard, VenireEvent::AccountSync(AccountSyncEvent::RequestSync))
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
                        revision: guard.view().revision,
                        effects: collected_effects,
                        detail: None,
                        error: Some(error.to_string()),
                    },
                }
            }
            Ok(StateCommand::ResetForTest) => {
                let mut guard = runtime_lock().lock().unwrap_or_else(|e| e.into_inner());
                *guard = VenireStateRuntime::buffered();
                ExecuteResult {
                    ok: true,
                    command: "reset_for_test".to_string(),
                    revision: guard.view().revision,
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
mod tests {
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
        assert!(dispatch_and_resolve(
            &rt,
            VenireEvent::LibraryGuard(LibraryGuardEvent::SetBookmarked {
                artwork_id: "pixiv:101".to_string(),
                bookmarked: true,
            }),
        )
        .is_err());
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
        assert!(dispatch_and_resolve(
            &rt,
            VenireEvent::LibraryGuard(LibraryGuardEvent::SetBookmarked {
                artwork_id: "   ".to_string(),
                bookmarked: true,
            }),
        )
        .is_err());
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

        assert!(dispatch_and_resolve(
            &rt,
            VenireEvent::LibraryGuard(LibraryGuardEvent::SetKept {
                key: " ".to_string(),
                kept: true,
            }),
        )
        .is_err());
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
        assert_eq!(snap.data.library_guard.kept_keys, vec!["danbooru:42".to_string()]);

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

        assert!(dispatch_and_resolve(
            &rt,
            VenireEvent::AccountSync(AccountSyncEvent::RegisterAccount {
                profile: profile("acct_a", "Alice", "pixiv"),
                activate: false,
            }),
        )
        .unwrap()
        .0);
        assert!(dispatch_and_resolve(
            &rt,
            VenireEvent::AccountSync(AccountSyncEvent::RegisterAccount {
                profile: profile("acct_b", "Bob", "booru"),
                activate: false,
            }),
        )
        .unwrap()
        .0);
        assert_eq!(
            rt.view().data.account_sync.active_account_id.as_deref(),
            Some("acct_a")
        );

        // Empty or unknown account switch fails without bumping revision
        let rev = rt.view().revision;
        assert!(dispatch_and_resolve(
            &rt,
            VenireEvent::AccountSync(AccountSyncEvent::SwitchAccount {
                account_id: "   ".to_string(),
            }),
        )
        .is_err());
        assert!(dispatch_and_resolve(
            &rt,
            VenireEvent::AccountSync(AccountSyncEvent::SwitchAccount {
                account_id: "missing".to_string(),
            }),
        )
        .is_err());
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
            dispatch_and_resolve(&rt, VenireEvent::AccountSync(AccountSyncEvent::RequestSync))
                .unwrap();
        assert!(changed);
        assert_eq!(
            sync_effects,
            vec![HostOperation::TriggerSync {
                account_id: "acct_a".to_string(),
            }]
        );

        // Duplicate RequestSync while syncing is no-op
        assert!(!dispatch_and_resolve(&rt, VenireEvent::AccountSync(AccountSyncEvent::RequestSync))
            .unwrap()
            .0);

        // Non-finite progress rejected
        assert!(dispatch_and_resolve(
            &rt,
            VenireEvent::AccountSync(AccountSyncEvent::UpdateSyncStatus {
                status: SyncStatus::Syncing {
                    progress: Some(f32::NAN),
                },
            }),
        )
        .is_err());

        // Progress clamped to [0.0, 1.0]
        assert!(dispatch_and_resolve(
            &rt,
            VenireEvent::AccountSync(AccountSyncEvent::UpdateSyncStatus {
                status: SyncStatus::Syncing {
                    progress: Some(1.75),
                },
            }),
        )
        .unwrap()
        .0);
        assert_eq!(
            rt.view().data.account_sync.sync_status,
            SyncStatus::Syncing {
                progress: Some(1.0),
            }
        );

        // Switch to B -> resets sync_status to Idle and isolates library guard
        assert!(dispatch_and_resolve(
            &rt,
            VenireEvent::AccountSync(AccountSyncEvent::SwitchAccount {
                account_id: "acct_b".to_string(),
            }),
        )
        .unwrap()
        .0);
        let snap_b = rt.view();
        assert_eq!(snap_b.data.account_sync.sync_status, SyncStatus::Idle);
        assert_eq!(snap_b.data.library_guard.account_id.as_deref(), Some("acct_b"));
        assert_eq!(snap_b.data.library_guard.bookmarked_count, 0);
        assert_eq!(snap_b.data.library_guard.muted_tag_count, 0);

        // Switch back to A -> preserves normalized muted tag and bookmark
        assert!(dispatch_and_resolve(
            &rt,
            VenireEvent::AccountSync(AccountSyncEvent::SwitchAccount {
                account_id: "acct_a".to_string(),
            }),
        )
        .unwrap()
        .0);
        let snap_a = rt.view();
        assert_eq!(snap_a.data.library_guard.bookmarked_count, 1);
        assert_eq!(snap_a.data.library_guard.muted_tags, vec!["nsfw".to_string()]);

        // Removing active account A falls back to B and clears A's library
        assert!(dispatch_and_resolve(
            &rt,
            VenireEvent::AccountSync(AccountSyncEvent::RemoveAccount {
                account_id: "acct_a".to_string(),
            }),
        )
        .unwrap()
        .0);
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
                "rossi_sync_config",
                "rpc_cache",
                "artist_workspace",
                "last_host_error",
                "active_opaque_surface_handle",
                "last_shell_ack",
            ])
        );

        let json = serde_json::to_string(&snap).unwrap();
        for forbidden in ["items", "waterfall", "hover", "popover", "scroll", "draft_input"] {
            assert!(!json.contains(forbidden), "unexpected field leak: {forbidden}");
        }
    }
}


#[test]
fn image_detail_facade_round_trip() {
    let call = |raw: &str| -> serde_json::Value {
        serde_json::from_str(&StateFacade::image_detail(raw.to_string())).unwrap()
    };
    assert_eq!(call(r#"{"op":"open","id":"pixiv:7","count":3}"#)["count"], 3);
    assert_eq!(call(r#"{"op":"select","index":5}"#)["page"], 2);
    assert!(call(r#"{"op":"select"}"#)["error"].is_string());
    assert_eq!(call(r#"{"op":"close"}"#)["id"], "");
    call(r#"{"op":"open","id":"breeze:demo:7","count":1}"#);
    let start = call(r#"{"op":"preview_start","limit":200}"#);
    assert_eq!(start["preview"]["request"], 1);
    let first = call(r#"{"op":"preview_batch","request":1,"page":1,"pages":2,"ended":false,"keys":["a","b","a"]}"#);
    assert_eq!(first["preview"]["added"], serde_json::json!([0, 1]));
    assert_eq!(first["count"], 3);
    assert_eq!(call(r#"{"op":"select","index":2}"#)["preview"]["request"], 2);
    assert!(call(r#"{"op":"close"}"#).get("preview").is_none());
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
