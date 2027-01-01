use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};

use crate::revision::StateError;

/// Synchronization lifecycle for the active account / workspace.
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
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

/// Lightweight account descriptor stored in domain state (no secrets/tokens).
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct AccountProfile {
    pub account_id: String,
    pub display_name: String,
    pub provider: String,
}

#[derive(Debug, Clone, Default)]
pub struct AccountSyncState {
    pub active_account_id: Option<String>,
    pub accounts: BTreeMap<String, AccountProfile>,
    pub sync_status: SyncStatus,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
pub struct AccountSyncView {
    pub active_account_id: Option<String>,
    pub accounts: Vec<AccountProfile>,
    pub sync_status: SyncStatus,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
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

impl AccountSyncState {
    pub fn validate(&self, event: &AccountSyncEvent) -> Result<(), StateError> {
        match event {
            AccountSyncEvent::RegisterAccount { profile, .. } => {
                if profile.account_id.trim().is_empty() {
                    return Err(StateError::EmptyAccountId);
                }
                Ok(())
            }
            AccountSyncEvent::SwitchAccount { account_id } => {
                if account_id.trim().is_empty() {
                    return Err(StateError::EmptyAccountId);
                }
                if !self.accounts.contains_key(account_id) {
                    return Err(StateError::UnknownAccount(account_id.clone()));
                }
                Ok(())
            }
            AccountSyncEvent::RemoveAccount { account_id } => {
                if account_id.trim().is_empty() {
                    return Err(StateError::EmptyAccountId);
                }
                Ok(())
            }
            AccountSyncEvent::RequestSync => {
                if self.active_account_id.is_none() {
                    return Err(StateError::NoActiveAccount);
                }
                Ok(())
            }
            AccountSyncEvent::UpdateSyncStatus { status } => {
                if let SyncStatus::Syncing { progress: Some(p) } = status
                    && !p.is_finite()
                {
                    return Err(StateError::NonFiniteProgress);
                }
                Ok(())
            }
        }
    }

    /// Applies an event atomically. Returns `Ok(true)` if state actually changed,
    /// `Ok(false)` for idempotent no-ops, or `Err(StateError)` leaving state intact.
    pub fn apply(&mut self, event: AccountSyncEvent) -> Result<bool, StateError> {
        self.validate(&event)?;

        match event {
            AccountSyncEvent::RegisterAccount { profile, activate } => {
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
                Ok(changed)
            }
            AccountSyncEvent::SwitchAccount { account_id } => {
                if self.active_account_id.as_deref() == Some(account_id.as_str()) {
                    return Ok(false);
                }
                self.active_account_id = Some(account_id);
                self.sync_status = SyncStatus::Idle;
                Ok(true)
            }
            AccountSyncEvent::RemoveAccount { account_id } => {
                if self.accounts.remove(&account_id).is_none() {
                    return Ok(false);
                }
                if self.active_account_id.as_deref() == Some(account_id.as_str()) {
                    // Deterministically fall back to the first remaining account (BTreeMap order),
                    // or None if no accounts remain.
                    self.active_account_id = self.accounts.keys().next().cloned();
                    self.sync_status = SyncStatus::Idle;
                }
                Ok(true)
            }
            AccountSyncEvent::RequestSync => {
                if matches!(self.sync_status, SyncStatus::Syncing { .. }) {
                    return Ok(false);
                }
                self.sync_status = SyncStatus::Syncing {
                    progress: Some(0.0),
                };
                Ok(true)
            }
            AccountSyncEvent::UpdateSyncStatus { mut status } => {
                if let SyncStatus::Syncing {
                    progress: Some(ref mut p),
                } = status
                {
                    *p = p.clamp(0.0, 1.0);
                }
                if self.sync_status == status {
                    return Ok(false);
                }
                self.sync_status = status;
                Ok(true)
            }
        }
    }

    pub fn view(&self) -> AccountSyncView {
        AccountSyncView {
            active_account_id: self.active_account_id.clone(),
            accounts: self.accounts.values().cloned().collect(),
            sync_status: self.sync_status.clone(),
        }
    }
}
