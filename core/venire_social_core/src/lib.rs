//! Framework-agnostic contracts for social providers.
//!
//! X authentication has one import path. A user exports cookies from a
//! browser Cookie Editor extension, the host imports that JSON once, and the
//! resulting opaque session reference is used by every transport. Raw cookie
//! values never appear in social DTOs or plugin arguments.

pub mod models;
pub mod session;
pub mod transport;

pub use models::{
    XAction, XActionResult, XArticle, XAudioSpace, XBadgeCount, XBirdwatchNote, XCapabilities,
    XDmMessage, XDmRoom, XList, XMedia, XMediaKind, XNotification, XPage, XPinnableTab, XPoll,
    XPollChoice, XPost, XPostDetail, XTrend, XUser, XUserTimelineRequest,
};
pub use session::{
    EncryptedXSessionEnvelope, XCookieExportError, XRequestSession, XSessionBroker, XSessionError,
    XSessionReference,
};
pub use transport::{XConnector, XTransport, XTransportError};
mod envelope;
// The parked Android loader must never open an old .so left by a previous build.
#[cfg(xsh_archive)]
mod native;
#[cfg(xsh_archive)]
pub use transport::Xsh;
pub mod rpc;
#[cfg(test)]
mod tests;
