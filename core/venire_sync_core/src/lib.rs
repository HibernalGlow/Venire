//! Framework-agnostic WebDAV sync transport shared by Rossi and Ptilo.
//!
//! 调用方注入 `ClientWithMiddleware`（代理/TLS/超时由宿主决定），本 crate 不依赖
//! FRB、JVM 或 i18n；错误以结构化枚举返回，翻译留在适配层。

mod path;
mod privacy;
mod webdav;

pub use path::{
    directory_request_path, is_valid_freya_data_root, normalize_remote_path, path_depth,
    strip_to_managed_root, strip_xml_ns,
};
pub use privacy::{is_private_sync_key, strip_cloud_credentials};
pub use webdav::{ManagedRoots, WebDavClient};

#[derive(Debug, thiserror::Error)]
pub enum SyncError {
    #[error("WebDAV configuration incomplete")]
    ConfigIncomplete,
    #[error("remote path cannot be empty")]
    EmptyPath,
    #[error("WebDAV returned HTTP status {0}")]
    Status(u16),
    #[error("WebDAV HTTP 403: TrafficRateExhausted")]
    UploadQuotaExhausted,
    #[error("remote file not found")]
    NotFound,
    #[error("retry attempts exhausted")]
    RetriesExhausted,
    #[error("request failed: {0}")]
    Request(String),
    #[error("invalid PROPFIND response: {0}")]
    Xml(String),
}

pub type Result<T> = std::result::Result<T, SyncError>;
