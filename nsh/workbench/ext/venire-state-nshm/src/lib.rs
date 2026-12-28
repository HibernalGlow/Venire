//! Thin NSH Native Module (`nshm`) Facade for `NSH-44` (`venire_state_core` contract).
//!
//! Follows the verified `NSH-60` (`venire-novel-nshm`) pattern:
//! - Pure `nsh-core = "0.11.1"` dependency, zero FRB / UniFFI / QuickJS.
//! - Auto-generated TSX declarations via `nsh check --offline` (zero hand-written `.d.ts` or `*.gen.ts`).
//! - Exposes four stable UI facade APIs: `dispatch`, `subscribe`, `get_view_model`, `execute`.
//! - Projects only lightweight `account_sync` + `library_guard` (bookmark/keep/muted_tags) + `revision`
//!   state — never serializes full artwork waterfalls or UI transients (hover/popover/scroll/input).
//! - Event & ViewModel JSON schemas mirror `core/venire_state_core` (ADR-0028) for drop-in backing
//!   swap and full legacy Flutter compatibility.

use std::collections::{BTreeMap, BTreeSet};
use std::sync::{Mutex, OnceLock};

use nsh_core::prelude::*;
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum SyncStatus {
    #[default]
    Idle,
    Syncing {
        progress: Option<f32>,
    },
    Succeeded {
        synced_at_ms: i64,
    },
    Failed {
        message: String,
    },
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct AccountProfile {
    pub account_id: String,
    pub display_name: String,
    pub provider: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
pub struct AccountSyncView {
    pub active_account_id: Option<String>,
    pub accounts: Vec<AccountProfile>,
    pub sync_status: SyncStatus,
}

#[derive(Debug, Clone, PartialEq, Eq, Default, Serialize, Deserialize)]
pub struct AccountLibraryState {
    pub kept_keys: BTreeSet<String>,
    pub bookmarked_ids: BTreeSet<String>,
    pub muted_tags: BTreeSet<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Default, Serialize, Deserialize)]
pub struct LibraryGuardView {
    pub account_id: Option<String>,
    pub kept_count: usize,
    pub bookmarked_count: usize,
    pub muted_tag_count: usize,
    pub kept_keys: Vec<String>,
    pub bookmarked_ids: Vec<String>,
    pub muted_tags: Vec<String>,
}

/// Lightweight read-only projection mirroring `core/venire_state_core::VenireViewModel`.
/// Never contains paginated artwork waterfall items or ephemeral UI state.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
pub struct StateViewModel {
    pub account_sync: AccountSyncView,
    pub library_guard: LibraryGuardView,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct RevisionedViewModel {
    pub revision: u64,
    pub data: StateViewModel,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DispatchResult {
    pub ok: bool,
    pub changed: bool,
    pub revision: u64,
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
    #[serde(skip_serializing_if = "Option::is_none")]
    pub detail: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum AccountSyncEvent {
    RegisterAccount {
        profile: AccountProfile,
        activate: bool,
    },
    SwitchAccount {
        account_id: String,
    },
    RemoveAccount {
        account_id: String,
    },
    RequestSync,
    UpdateSyncStatus {
        status: SyncStatus,
    },
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum LibraryGuardEvent {
    SetKept { key: String, kept: bool },
    SetBookmarked { artwork_id: String, bookmarked: bool },
    AddMutedTag { tag: String },
    RemoveMutedTag { tag: String },
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "domain", content = "payload", rename_all = "snake_case")]
pub enum StateEvent {
    AccountSync(AccountSyncEvent),
    LibraryGuard(LibraryGuardEvent),
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum StateCommand {
    Ping,
    PersistBookmark {
        artwork_id: String,
        bookmarked: bool,
    },
    PersistKeep {
        key: String,
        kept: bool,
    },
    SyncAccount {
        account_id: String,
    },
    ResetForTest,
}

#[derive(Default)]
struct StateStore {
    revision: u64,
    active_account_id: Option<String>,
    accounts: BTreeMap<String, AccountProfile>,
    sync_status: SyncStatus,
    libraries: BTreeMap<String, AccountLibraryState>,
}

impl StateStore {
    fn snapshot(&self) -> RevisionedViewModel {
        let library_guard = match self.active_account_id.as_deref() {
            None => LibraryGuardView::default(),
            Some(account_id) => match self.libraries.get(account_id) {
                None => LibraryGuardView {
                    account_id: Some(account_id.to_string()),
                    ..LibraryGuardView::default()
                },
                Some(state) => LibraryGuardView {
                    account_id: Some(account_id.to_string()),
                    kept_count: state.kept_keys.len(),
                    bookmarked_count: state.bookmarked_ids.len(),
                    muted_tag_count: state.muted_tags.len(),
                    kept_keys: state.kept_keys.iter().cloned().collect(),
                    bookmarked_ids: state.bookmarked_ids.iter().cloned().collect(),
                    muted_tags: state.muted_tags.iter().cloned().collect(),
                },
            },
        };

        RevisionedViewModel {
            revision: self.revision,
            data: StateViewModel {
                account_sync: AccountSyncView {
                    active_account_id: self.active_account_id.clone(),
                    accounts: self.accounts.values().cloned().collect(),
                    sync_status: self.sync_status.clone(),
                },
                library_guard,
            },
        }
    }

    fn bump_revision(&mut self) {
        self.revision = self.revision.saturating_add(1);
    }

    fn apply(&mut self, event: StateEvent) -> Result<bool, String> {
        match event {
            StateEvent::AccountSync(ev) => match ev {
                AccountSyncEvent::RegisterAccount { profile, activate } => {
                    if profile.account_id.trim().is_empty() {
                        return Err("account_id must not be empty".to_string());
                    }
                    let id = profile.account_id.clone();
                    let mut changed = self.accounts.get(&id) != Some(&profile);
                    self.accounts.insert(id.clone(), profile);
                    if (activate || self.active_account_id.is_none())
                        && self.active_account_id.as_deref() != Some(id.as_str())
                    {
                        self.active_account_id = Some(id);
                        self.sync_status = SyncStatus::Idle;
                        changed = true;
                    }
                    if changed {
                        self.bump_revision();
                    }
                    Ok(changed)
                }
                AccountSyncEvent::SwitchAccount { account_id } => {
                    if account_id.trim().is_empty() {
                        return Err("account_id must not be empty".to_string());
                    }
                    if !self.accounts.contains_key(&account_id) {
                        return Err(format!("account '{account_id}' is not registered"));
                    }
                    if self.active_account_id.as_deref() == Some(account_id.as_str()) {
                        return Ok(false);
                    }
                    self.active_account_id = Some(account_id);
                    self.sync_status = SyncStatus::Idle;
                    self.bump_revision();
                    Ok(true)
                }
                AccountSyncEvent::RemoveAccount { account_id } => {
                    if account_id.trim().is_empty() {
                        return Err("account_id must not be empty".to_string());
                    }
                    if self.accounts.remove(&account_id).is_none() {
                        return Ok(false);
                    }
                    self.libraries.remove(&account_id);
                    if self.active_account_id.as_deref() == Some(account_id.as_str()) {
                        self.active_account_id = self.accounts.keys().next().cloned();
                        self.sync_status = SyncStatus::Idle;
                    }
                    self.bump_revision();
                    Ok(true)
                }
                AccountSyncEvent::RequestSync => {
                    if self.active_account_id.is_none() {
                        return Err("active account is required for this operation".to_string());
                    }
                    if matches!(self.sync_status, SyncStatus::Syncing { .. }) {
                        return Ok(false);
                    }
                    self.sync_status = SyncStatus::Syncing {
                        progress: Some(0.0),
                    };
                    self.bump_revision();
                    Ok(true)
                }
                AccountSyncEvent::UpdateSyncStatus { mut status } => {
                    if let SyncStatus::Syncing {
                        progress: Some(ref mut p),
                    } = status
                    {
                        if !p.is_finite() {
                            return Err("progress value must be finite".to_string());
                        }
                        *p = p.clamp(0.0, 1.0);
                    }
                    if self.sync_status == status {
                        return Ok(false);
                    }
                    self.sync_status = status;
                    self.bump_revision();
                    Ok(true)
                }
            },
            StateEvent::LibraryGuard(ev) => {
                let active = self
                    .active_account_id
                    .clone()
                    .ok_or_else(|| "active account is required for this operation".to_string())?;
                let entry = self.libraries.entry(active).or_default();
                let changed = match ev {
                    LibraryGuardEvent::SetKept { key, kept } => {
                        let k = key.trim();
                        if k.is_empty() {
                            return Err("identifier 'key' must not be empty".to_string());
                        }
                        if kept {
                            entry.kept_keys.insert(k.to_string())
                        } else {
                            entry.kept_keys.remove(k)
                        }
                    }
                    LibraryGuardEvent::SetBookmarked {
                        artwork_id,
                        bookmarked,
                    } => {
                        let id = artwork_id.trim();
                        if id.is_empty() {
                            return Err("identifier 'artwork_id' must not be empty".to_string());
                        }
                        if bookmarked {
                            entry.bookmarked_ids.insert(id.to_string())
                        } else {
                            entry.bookmarked_ids.remove(id)
                        }
                    }
                    LibraryGuardEvent::AddMutedTag { tag } => {
                        let normalized = tag.trim().to_ascii_lowercase();
                        if normalized.is_empty() {
                            return Err("identifier 'tag' must not be empty".to_string());
                        }
                        entry.muted_tags.insert(normalized)
                    }
                    LibraryGuardEvent::RemoveMutedTag { tag } => {
                        let normalized = tag.trim().to_ascii_lowercase();
                        if normalized.is_empty() {
                            return Err("identifier 'tag' must not be empty".to_string());
                        }
                        entry.muted_tags.remove(&normalized)
                    }
                };
                if changed {
                    self.bump_revision();
                }
                Ok(changed)
            }
        }
    }
}

static STATE: OnceLock<Mutex<StateStore>> = OnceLock::new();

fn store() -> &'static Mutex<StateStore> {
    STATE.get_or_init(|| Mutex::new(StateStore::default()))
}

#[native_module("venire-state-nshm")]
fn native(registry: &mut Registry) {
    registry.module::<StateFacade>();
}

/// Stable UI-facing state facade mirroring `core/venire_state_core` (`NSH-44`).
#[module]
pub struct StateFacade;

#[module]
impl StateFacade {
    /// Validates and dispatches a `StateEvent` JSON payload atomically.
    /// Increments `revision` only when domain state actually changes.
    pub fn dispatch(event_json: String) -> String {
        let parsed: Result<StateEvent, _> = serde_json::from_str(&event_json);
        let mut guard = store().lock().unwrap_or_else(|e| e.into_inner());
        let result = match parsed {
            Err(err) => DispatchResult {
                ok: false,
                changed: false,
                revision: guard.revision,
                error: Some(format!("invalid_event_json: {err}")),
            },
            Ok(event) => match guard.apply(event) {
                Ok(changed) => DispatchResult {
                    ok: true,
                    changed,
                    revision: guard.revision,
                    error: None,
                },
                Err(error) => DispatchResult {
                    ok: false,
                    changed: false,
                    revision: guard.revision,
                    error: Some(error),
                },
            },
        };
        serde_json::to_string(&result)
            .unwrap_or_else(|_| "{\"ok\":false,\"changed\":false,\"revision\":0,\"error\":\"serialize_failed\"}".to_string())
    }

    /// Incremental revision subscription check. Returns the lightweight view model
    /// only when the current `revision` is strictly greater than `since_revision`.
    pub fn subscribe(since_revision: u32) -> String {
        let guard = store().lock().unwrap_or_else(|e| e.into_inner());
        let current = guard.revision;
        let changed = current > u64::from(since_revision);
        let result = SubscribeResult {
            revision: current,
            changed,
            view_model: if changed {
                Some(guard.snapshot())
            } else {
                None
            },
        };
        serde_json::to_string(&result)
            .unwrap_or_else(|_| "{\"revision\":0,\"changed\":false}".to_string())
    }

    /// Returns the lightweight `Revisioned<StateViewModel>` JSON snapshot
    /// (`account_sync`, `library_guard`, `revision` — never full waterfall lists).
    pub fn get_view_model() -> String {
        let guard = store().lock().unwrap_or_else(|e| e.into_inner());
        serde_json::to_string(&guard.snapshot())
            .unwrap_or_else(|_| "{\"error\":\"serialize_failed\"}".to_string())
    }

    /// Executes an asynchronous host-effect command against the state facade.
    pub async fn execute(command_json: String) -> String {
        let parsed: Result<StateCommand, _> = serde_json::from_str(&command_json);
        let result = match parsed {
            Err(err) => {
                let guard = store().lock().unwrap_or_else(|e| e.into_inner());
                ExecuteResult {
                    ok: false,
                    command: "invalid".to_string(),
                    revision: guard.revision,
                    detail: None,
                    error: Some(format!("invalid_command_json: {err}")),
                }
            }
            Ok(StateCommand::Ping) => {
                let guard = store().lock().unwrap_or_else(|e| e.into_inner());
                ExecuteResult {
                    ok: true,
                    command: "ping".to_string(),
                    revision: guard.revision,
                    detail: Some("pong".to_string()),
                    error: None,
                }
            }
            Ok(StateCommand::PersistBookmark {
                artwork_id,
                bookmarked,
            }) => {
                let mut guard = store().lock().unwrap_or_else(|e| e.into_inner());
                match guard.apply(StateEvent::LibraryGuard(LibraryGuardEvent::SetBookmarked {
                    artwork_id: artwork_id.clone(),
                    bookmarked,
                })) {
                    Ok(_) => ExecuteResult {
                        ok: true,
                        command: "persist_bookmark".to_string(),
                        revision: guard.revision,
                        detail: Some(format!("{artwork_id}:{bookmarked}")),
                        error: None,
                    },
                    Err(error) => ExecuteResult {
                        ok: false,
                        command: "persist_bookmark".to_string(),
                        revision: guard.revision,
                        detail: None,
                        error: Some(error),
                    },
                }
            }
            Ok(StateCommand::PersistKeep { key, kept }) => {
                let mut guard = store().lock().unwrap_or_else(|e| e.into_inner());
                match guard.apply(StateEvent::LibraryGuard(LibraryGuardEvent::SetKept {
                    key: key.clone(),
                    kept,
                })) {
                    Ok(_) => ExecuteResult {
                        ok: true,
                        command: "persist_keep".to_string(),
                        revision: guard.revision,
                        detail: Some(format!("{key}:{kept}")),
                        error: None,
                    },
                    Err(error) => ExecuteResult {
                        ok: false,
                        command: "persist_keep".to_string(),
                        revision: guard.revision,
                        detail: None,
                        error: Some(error),
                    },
                }
            }
            Ok(StateCommand::SyncAccount { account_id }) => {
                let mut guard = store().lock().unwrap_or_else(|e| e.into_inner());
                let switch_res = if guard.active_account_id.as_deref() != Some(account_id.as_str()) {
                    guard.apply(StateEvent::AccountSync(AccountSyncEvent::SwitchAccount {
                        account_id: account_id.clone(),
                    }))
                } else {
                    Ok(false)
                };
                match switch_res.and_then(|_| {
                    guard.apply(StateEvent::AccountSync(AccountSyncEvent::RequestSync))
                }) {
                    Ok(_) => ExecuteResult {
                        ok: true,
                        command: "sync_account".to_string(),
                        revision: guard.revision,
                        detail: Some(account_id),
                        error: None,
                    },
                    Err(error) => ExecuteResult {
                        ok: false,
                        command: "sync_account".to_string(),
                        revision: guard.revision,
                        detail: None,
                        error: Some(error),
                    },
                }
            }
            Ok(StateCommand::ResetForTest) => {
                let mut guard = store().lock().unwrap_or_else(|e| e.into_inner());
                *guard = StateStore::default();
                ExecuteResult {
                    ok: true,
                    command: "reset_for_test".to_string(),
                    revision: guard.revision,
                    detail: Some("reset".to_string()),
                    error: None,
                }
            }
        };
        serde_json::to_string(&result)
            .unwrap_or_else(|_| "{\"ok\":false,\"command\":\"serialize\",\"revision\":0,\"error\":\"serialize_failed\"}".to_string())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn profile(id: &str, name: &str, provider: &str) -> AccountProfile {
        AccountProfile {
            account_id: id.to_string(),
            display_name: name.to_string(),
            provider: provider.to_string(),
        }
    }

    #[test]
    fn bookmark_projection_tracks_trimmed_ids_idempotency_and_removal() {
        let mut s = StateStore::default();
        assert_eq!(s.snapshot().revision, 0);

        // Reject before active account
        assert!(s
            .apply(StateEvent::LibraryGuard(LibraryGuardEvent::SetBookmarked {
                artwork_id: "pixiv:101".to_string(),
                bookmarked: true,
            }))
            .is_err());
        assert_eq!(s.revision, 0);

        s.apply(StateEvent::AccountSync(AccountSyncEvent::RegisterAccount {
            profile: profile("acct_a", "Alice", "pixiv"),
            activate: true,
        }))
        .unwrap();
        assert_eq!(s.revision, 1);

        // Reject blank identifier atomically
        assert!(s
            .apply(StateEvent::LibraryGuard(LibraryGuardEvent::SetBookmarked {
                artwork_id: "   ".to_string(),
                bookmarked: true,
            }))
            .is_err());
        assert_eq!(s.revision, 1);

        // Add with surrounding whitespace -> trimmed & sorted projection
        assert!(s
            .apply(StateEvent::LibraryGuard(LibraryGuardEvent::SetBookmarked {
                artwork_id: "  pixiv:202  ".to_string(),
                bookmarked: true,
            }))
            .unwrap());
        assert!(s
            .apply(StateEvent::LibraryGuard(LibraryGuardEvent::SetBookmarked {
                artwork_id: "booru:10".to_string(),
                bookmarked: true,
            }))
            .unwrap());
        assert_eq!(s.revision, 3);

        // Duplicate insert is a no-op and preserves revision
        assert!(!s
            .apply(StateEvent::LibraryGuard(LibraryGuardEvent::SetBookmarked {
                artwork_id: "pixiv:202".to_string(),
                bookmarked: true,
            }))
            .unwrap());
        assert_eq!(s.revision, 3);

        let snap = s.snapshot();
        assert_eq!(snap.data.library_guard.bookmarked_count, 2);
        assert_eq!(
            snap.data.library_guard.bookmarked_ids,
            vec!["booru:10".to_string(), "pixiv:202".to_string()]
        );

        // Remove existing & duplicate remove no-op
        assert!(s
            .apply(StateEvent::LibraryGuard(LibraryGuardEvent::SetBookmarked {
                artwork_id: "pixiv:202".to_string(),
                bookmarked: false,
            }))
            .unwrap());
        assert_eq!(s.revision, 4);
        assert!(!s
            .apply(StateEvent::LibraryGuard(LibraryGuardEvent::SetBookmarked {
                artwork_id: "pixiv:202".to_string(),
                bookmarked: false,
            }))
            .unwrap());
        assert_eq!(s.revision, 4);
        assert_eq!(s.snapshot().data.library_guard.bookmarked_count, 1);
    }

    #[test]
    fn keep_projection_tracks_trimmed_keys_idempotency_and_removal() {
        let mut s = StateStore::default();
        s.apply(StateEvent::AccountSync(AccountSyncEvent::RegisterAccount {
            profile: profile("acct_k", "Kai", "booru"),
            activate: true,
        }))
        .unwrap();

        assert!(s
            .apply(StateEvent::LibraryGuard(LibraryGuardEvent::SetKept {
                key: " ".to_string(),
                kept: true,
            }))
            .is_err());
        assert_eq!(s.revision, 1);

        assert!(s
            .apply(StateEvent::LibraryGuard(LibraryGuardEvent::SetKept {
                key: " danbooru:42 ".to_string(),
                kept: true,
            }))
            .unwrap());
        assert_eq!(s.revision, 2);

        // Idempotent duplicate
        assert!(!s
            .apply(StateEvent::LibraryGuard(LibraryGuardEvent::SetKept {
                key: "danbooru:42".to_string(),
                kept: true,
            }))
            .unwrap());
        assert_eq!(s.revision, 2);

        let snap = s.snapshot();
        assert_eq!(snap.data.library_guard.kept_count, 1);
        assert_eq!(snap.data.library_guard.kept_keys, vec!["danbooru:42".to_string()]);

        // Remove key
        assert!(s
            .apply(StateEvent::LibraryGuard(LibraryGuardEvent::SetKept {
                key: "danbooru:42".to_string(),
                kept: false,
            }))
            .unwrap());
        assert_eq!(s.revision, 3);
        assert_eq!(s.snapshot().data.library_guard.kept_count, 0);
    }

    #[test]
    fn account_isolation_switch_remove_and_sync_status_clamping() {
        let mut s = StateStore::default();

        // Register A (auto-activates because none active)
        assert!(s
            .apply(StateEvent::AccountSync(AccountSyncEvent::RegisterAccount {
                profile: profile("acct_a", "Alice", "pixiv"),
                activate: false,
            }))
            .unwrap());
        // Register B without activating keeps A active
        assert!(s
            .apply(StateEvent::AccountSync(AccountSyncEvent::RegisterAccount {
                profile: profile("acct_b", "Bob", "booru"),
                activate: false,
            }))
            .unwrap());
        assert_eq!(
            s.snapshot().data.account_sync.active_account_id.as_deref(),
            Some("acct_a")
        );

        // Empty or unknown account switch fails without bumping revision
        let rev = s.revision;
        assert!(s
            .apply(StateEvent::AccountSync(AccountSyncEvent::SwitchAccount {
                account_id: "   ".to_string(),
            }))
            .is_err());
        assert!(s
            .apply(StateEvent::AccountSync(AccountSyncEvent::SwitchAccount {
                account_id: "missing".to_string(),
            }))
            .is_err());
        assert_eq!(s.revision, rev);

        // Mutate A library & sync status
        s.apply(StateEvent::LibraryGuard(LibraryGuardEvent::SetBookmarked {
            artwork_id: "pixiv:1".to_string(),
            bookmarked: true,
        }))
        .unwrap();
        s.apply(StateEvent::LibraryGuard(LibraryGuardEvent::AddMutedTag {
            tag: "  NSFW  ".to_string(),
        }))
        .unwrap();
        assert!(s
            .apply(StateEvent::AccountSync(AccountSyncEvent::RequestSync))
            .unwrap());
        // Duplicate RequestSync while syncing is no-op
        assert!(!s
            .apply(StateEvent::AccountSync(AccountSyncEvent::RequestSync))
            .unwrap());
        // Non-finite progress rejected
        assert!(s
            .apply(StateEvent::AccountSync(AccountSyncEvent::UpdateSyncStatus {
                status: SyncStatus::Syncing {
                    progress: Some(f32::NAN),
                },
            }))
            .is_err());
        // Progress clamped to [0.0, 1.0]
        assert!(s
            .apply(StateEvent::AccountSync(AccountSyncEvent::UpdateSyncStatus {
                status: SyncStatus::Syncing {
                    progress: Some(1.75),
                },
            }))
            .unwrap());
        assert_eq!(
            s.snapshot().data.account_sync.sync_status,
            SyncStatus::Syncing {
                progress: Some(1.0),
            }
        );

        // Switch to B -> resets sync_status to Idle and isolates library guard
        assert!(s
            .apply(StateEvent::AccountSync(AccountSyncEvent::SwitchAccount {
                account_id: "acct_b".to_string(),
            }))
            .unwrap());
        let snap_b = s.snapshot();
        assert_eq!(snap_b.data.account_sync.sync_status, SyncStatus::Idle);
        assert_eq!(snap_b.data.library_guard.account_id.as_deref(), Some("acct_b"));
        assert_eq!(snap_b.data.library_guard.bookmarked_count, 0);
        assert_eq!(snap_b.data.library_guard.muted_tag_count, 0);

        // Switch back to A -> preserves normalized muted tag and bookmark
        assert!(s
            .apply(StateEvent::AccountSync(AccountSyncEvent::SwitchAccount {
                account_id: "acct_a".to_string(),
            }))
            .unwrap());
        let snap_a = s.snapshot();
        assert_eq!(snap_a.data.library_guard.bookmarked_count, 1);
        assert_eq!(
            snap_a.data.library_guard.muted_tags,
            vec!["nsfw".to_string()]
        );

        // Removing active account A falls back to B and clears A's library
        assert!(s
            .apply(StateEvent::AccountSync(AccountSyncEvent::RemoveAccount {
                account_id: "acct_a".to_string(),
            }))
            .unwrap());
        let snap_after = s.snapshot();
        assert_eq!(
            snap_after.data.account_sync.active_account_id.as_deref(),
            Some("acct_b")
        );
        assert_eq!(snap_after.data.account_sync.accounts.len(), 1);
        assert!(!s.libraries.contains_key("acct_a"));
    }

    #[test]
    fn revision_and_lightweight_projection_json_omit_waterfall_and_ui_transients() {
        let mut s = StateStore::default();
        s.apply(StateEvent::AccountSync(AccountSyncEvent::RegisterAccount {
            profile: profile("acct_r", "Ren", "pixiv"),
            activate: true,
        }))
        .unwrap();

        let snap = s.snapshot();
        assert_eq!(snap.revision, 1);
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
        assert_eq!(data_keys, BTreeSet::from(["account_sync", "library_guard"]));

        let json = serde_json::to_string(&snap).unwrap();
        for forbidden in ["items", "waterfall", "hover", "popover", "scroll", "draft_input"] {
            assert!(!json.contains(forbidden), "unexpected field leak: {forbidden}");
        }
    }
}
