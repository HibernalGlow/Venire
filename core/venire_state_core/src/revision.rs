use serde::{Deserialize, Serialize};
use thiserror::Error;

/// Versioned snapshot wrapper for every ViewModel crossing the FFI/shell boundary.
///
/// `revision` starts at `0` and strictly increments by `1` whenever a domain
/// mutation actually changes state. No-op or rejected events never increment
/// `revision`, allowing Flutter / CMP / CLI shells to deduplicate renders in O(1).
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Revisioned<T> {
    pub revision: u64,
    pub data: T,
}

impl<T> Revisioned<T> {
    pub fn new(revision: u64, data: T) -> Self {
        Self { revision, data }
    }
}

/// Explicit domain validation and state-transition errors.
///
/// Whenever any `StateError` is produced, the underlying `VenireModel` and its
/// `revision` remain completely unchanged (error atomicity).
#[derive(Debug, Clone, PartialEq, Eq, Error, Serialize, Deserialize)]
pub enum StateError {
    #[error("workspace bubble: {0}")]
    InvalidBubble(String),

    #[error("widget board: {0}")]
    InvalidBoard(String),

    #[error("account_id must not be empty")]
    EmptyAccountId,

    #[error("account '{0}' is not registered")]
    UnknownAccount(String),

    #[error("active account is required for this operation")]
    NoActiveAccount,

    #[error("identifier '{field}' must not be empty")]
    EmptyIdentifier { field: String },

    #[error("download task '{0}' already exists")]
    DuplicateDownloadTask(String),

    #[error("download task '{0}' was not found")]
    DownloadTaskNotFound(String),

    #[error(
        "invalid download state transition for '{task_id}': cannot {action} while in state {from}"
    )]
    InvalidDownloadTransition {
        task_id: String,
        from: String,
        action: String,
    },

    #[error("progress value must be finite (not NaN or infinity)")]
    NonFiniteProgress,

    #[error("invalid argument: {message}")]
    InvalidArgument { message: String },

    #[error("{entity} '{id}' was not found")]
    NotFound { entity: String, id: String },
}
