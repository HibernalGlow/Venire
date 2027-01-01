use serde::{Deserialize, Serialize};
use venire_state_core::{HostOperation, Revisioned, VenireEvent, VenireViewModel, app::ViewDelta};

pub type StateEvent = VenireEvent;
pub type StateViewModel = VenireViewModel;
pub type RevisionedViewModel = Revisioned<VenireViewModel>;

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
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

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SubscribeResult {
    pub revision: u64,
    pub changed: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub view_model: Option<RevisionedViewModel>,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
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

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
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

/// A cursor includes a runtime generation so a reset cannot be mistaken for a no-op.
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Serialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum DeltaResult {
    Snapshot {
        cursor: String,
        snapshot: Box<RevisionedViewModel>,
    },
    Delta {
        cursor: String,
        revision: u64,
        data: Box<ViewDelta>,
    },
    Unchanged {
        cursor: String,
        revision: u64,
    },
}
