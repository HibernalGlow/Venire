use async_trait::async_trait;
use thiserror::Error;

use crate::models::{XAction, XActionResult, XCapabilities, XPage, XPost, XUser};
use crate::session::{XSessionBroker, XSessionError, XSessionReference};

#[derive(Debug, Error)]
pub enum XTransportError {
    #[error("X authentication is required")]
    AuthenticationRequired,
    #[error("X transport is unavailable: {0}")]
    Unavailable(String),
    #[error("X request was rate limited: {0}")]
    RateLimited(String),
    #[error("X request permission denied: {0}")]
    PermissionDenied(String),
    #[error("X request result is unknown: {0}")]
    ResultUnknown(String),
    #[error("X request failed: {0}")]
    Request(String),
    #[error("X session error: {0}")]
    Session(#[from] XSessionError),
}

#[async_trait]
pub trait XTransport: Send + Sync {
    async fn capabilities(&self) -> Result<XCapabilities, XTransportError>;
    async fn search_posts(
        &self,
        session: &XSessionReference,
        query: &str,
        cursor: Option<&str>,
        limit: u16,
    ) -> Result<XPage<XPost>, XTransportError>;
    async fn search_users(
        &self,
        session: &XSessionReference,
        query: &str,
        cursor: Option<&str>,
        limit: u16,
    ) -> Result<XPage<XUser>, XTransportError>;
    async fn user_timeline(
        &self,
        session: &XSessionReference,
        user_id: &str,
        cursor: Option<&str>,
        limit: u16,
    ) -> Result<XPage<XPost>, XTransportError>;
    async fn action(
        &self,
        session: &XSessionReference,
        action: XAction,
        target_id: &str,
    ) -> Result<XActionResult, XTransportError>;
}

/// Connector owns session lookup and keeps transports unaware of raw cookies.
pub struct XConnector<T> {
    broker: XSessionBroker,
    transport: T,
}

impl<T> XConnector<T> {
    pub fn new(broker: XSessionBroker, transport: T) -> Self {
        Self { broker, transport }
    }

    pub fn broker(&self) -> &XSessionBroker {
        &self.broker
    }

    pub fn transport(&self) -> &T {
        &self.transport
    }
}

impl<T: XTransport> XConnector<T> {
    pub async fn capabilities(&self) -> Result<XCapabilities, XTransportError> {
        self.transport.capabilities().await
    }

    pub async fn search_posts(
        &self,
        session: &XSessionReference,
        query: &str,
        cursor: Option<&str>,
        limit: u16,
    ) -> Result<XPage<XPost>, XTransportError> {
        ensure_session(&self.broker, session)?;
        if query.trim().is_empty() {
            return Err(XTransportError::Request("query is required".into()));
        }
        self.transport.search_posts(session, query, cursor, limit).await
    }

    pub async fn search_users(
        &self,
        session: &XSessionReference,
        query: &str,
        cursor: Option<&str>,
        limit: u16,
    ) -> Result<XPage<XUser>, XTransportError> {
        ensure_session(&self.broker, session)?;
        if query.trim().is_empty() {
            return Err(XTransportError::Request("query is required".into()));
        }
        self.transport.search_users(session, query, cursor, limit).await
    }

    pub async fn user_timeline(
        &self,
        session: &XSessionReference,
        user_id: &str,
        cursor: Option<&str>,
        limit: u16,
    ) -> Result<XPage<XPost>, XTransportError> {
        ensure_session(&self.broker, session)?;
        if user_id.trim().is_empty() {
            return Err(XTransportError::Request("user_id is required".into()));
        }
        self.transport.user_timeline(session, user_id, cursor, limit).await
    }

    pub async fn action(
        &self,
        session: &XSessionReference,
        action: XAction,
        target_id: &str,
    ) -> Result<XActionResult, XTransportError> {
        ensure_session(&self.broker, session)?;
        if target_id.trim().is_empty() {
            return Ok(XActionResult::invalid_argument("target_id is required"));
        }
        self.transport.action(session, action, target_id).await
    }
}

fn ensure_session(
    broker: &XSessionBroker,
    reference: &XSessionReference,
) -> Result<(), XTransportError> {
    broker.resolve(reference).map(|_| ()).map_err(|error| match error {
        XSessionError::UnknownReference | XSessionError::Revoked => {
            XTransportError::AuthenticationRequired
        }
        other => XTransportError::Session(other),
    })
}
