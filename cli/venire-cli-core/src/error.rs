use serde::Serialize;
use thiserror::Error;

pub type CliResult<T> = Result<T, CliError>;

/// Venire 统一 CLI 结构化错误与退出码约定。
#[derive(Debug, Error)]
pub enum CliError {
    #[error("参数无效: {0}")]
    InvalidArgument(String),

    #[error("未找到命令或目标: {0}")]
    NotFound(String),

    #[error("权限不足 ({permission}): {reason}")]
    PermissionDenied {
        permission: &'static str,
        reason: String,
    },

    #[error("后端连接或协议错误 ({backend}): {message}")]
    Backend {
        backend: &'static str,
        message: String,
    },

    #[error("IO 错误: {0}")]
    Io(#[from] std::io::Error),

    #[error("JSON 序列化/解析错误: {0}")]
    Json(#[from] serde_json::Error),

    #[error("内部错误: {0}")]
    Internal(String),
}

impl CliError {
    /// 统一 CLI 退出码（供脚本与 Agent 判定重试/报错语义）。
    pub fn exit_code(&self) -> i32 {
        match self {
            CliError::InvalidArgument(_) => 2,
            CliError::NotFound(_) => 3,
            CliError::PermissionDenied { .. } => 4,
            CliError::Backend { .. } => 10,
            CliError::Io(_) => 11,
            CliError::Json(_) => 12,
            CliError::Internal(_) => 1,
        }
    }

    pub fn code_str(&self) -> &'static str {
        match self {
            CliError::InvalidArgument(_) => "INVALID_ARGUMENT",
            CliError::NotFound(_) => "NOT_FOUND",
            CliError::PermissionDenied { .. } => "PERMISSION_DENIED",
            CliError::Backend { .. } => "BACKEND_ERROR",
            CliError::Io(_) => "IO_ERROR",
            CliError::Json(_) => "JSON_ERROR",
            CliError::Internal(_) => "INTERNAL_ERROR",
        }
    }

    pub fn to_error_payload(&self) -> CliErrorPayload {
        CliErrorPayload {
            ok: false,
            code: self.code_str().to_string(),
            message: self.to_string(),
            exit_code: self.exit_code(),
        }
    }
}

#[derive(Debug, Clone, Serialize)]
pub struct CliErrorPayload {
    pub ok: bool,
    pub code: String,
    pub message: String,
    pub exit_code: i32,
}
