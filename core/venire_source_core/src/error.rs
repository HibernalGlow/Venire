use serde::{Deserialize, Serialize};
use thiserror::Error;

/// Unified framework-agnostic error taxonomy for Venire native sources,
/// download transport/sink, and export projection (ADR-0020).
#[derive(Debug, Error, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "code", rename_all = "snake_case")]
pub enum SourceCoreError {
    #[error("invalid argument: {message}")]
    InvalidArgument { message: String },

    #[error("source not found: {source_id}")]
    SourceNotFound { source_id: String },

    #[error("entity not found: {message}")]
    NotFound { message: String },

    #[error("operation cancelled: {task_id}")]
    Cancelled { task_id: String },

    #[error("transport failure ({source_id}): {message}")]
    Transport { source_id: String, message: String },

    #[error("storage failure: {message}")]
    Storage { message: String },

    #[error("export projection failure: {message}")]
    Export { message: String },
}

pub type SourceResult<T> = Result<T, SourceCoreError>;

impl From<std::io::Error> for SourceCoreError {
    fn from(err: std::io::Error) -> Self {
        Self::Storage {
            message: err.to_string(),
        }
    }
}
