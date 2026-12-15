use std::collections::HashMap;
use std::fmt;
use std::str::FromStr;
use std::sync::{Arc, RwLock};

use serde::{Deserialize, Serialize};
use thiserror::Error;
use uuid::Uuid;
use zeroize::Zeroize;

const X_HOSTS: [&str; 4] = ["x.com", ".x.com", "twitter.com", ".twitter.com"];

/// An opaque handle. It is safe to pass through Dart, Kotlin, or QuickJS.
#[derive(Clone, PartialEq, Eq, Hash)]
pub struct XSessionReference(Uuid);

impl XSessionReference {
    fn new() -> Self {
        Self(Uuid::new_v4())
    }
}

impl fmt::Debug for XSessionReference {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.debug_tuple("XSessionReference").field(&self.0).finish()
    }
}

impl fmt::Display for XSessionReference {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        self.0.fmt(f)
    }
}

impl FromStr for XSessionReference {
    type Err = uuid::Error;

    fn from_str(value: &str) -> Result<Self, Self::Err> {
        Ok(Self(Uuid::parse_str(value)?))
    }
}

#[derive(Debug, Error, PartialEq, Eq)]
pub enum XCookieExportError {
    #[error("Cookie Editor export must be a JSON array or an object with a cookies array")]
    InvalidShape,
    #[error("Cookie Editor export contains an invalid cookie entry")]
    InvalidCookie,
    #[error("X cookie has expired")]
    Expired,
    #[error("Cookie Editor export is missing the X {0} cookie")]
    MissingRequiredCookie(&'static str),
    #[error("Cookie Editor export contains conflicting {0} cookies")]
    ConflictingCookie(&'static str),
    #[error("Cookie Editor export does not contain an X or Twitter domain cookie")]
    WrongDomain,
}

#[derive(Debug, Error, PartialEq, Eq)]
pub enum XSessionError {
    #[error("X session reference is not available")]
    UnknownReference,
    #[error("X session has been revoked")]
    Revoked,
    #[error("X session sync failed")]
    SyncFailed,
    #[error("X cookie import failed: {0}")]
    CookieImport(#[from] XCookieExportError),
}

pub use crate::envelope::EncryptedXSessionEnvelope;

#[derive(Clone)]
pub struct XSessionBroker {
    sessions: Arc<RwLock<HashMap<XSessionReference, XCredentials>>>,
}

impl Default for XSessionBroker {
    fn default() -> Self {
        Self::new()
    }
}

impl XSessionBroker {
    pub fn new() -> Self {
        Self {
            sessions: Arc::new(RwLock::new(HashMap::new())),
        }
    }

    /// Imports the only supported browser handoff format.
    pub fn import_cookie_editor_json(
        &self,
        raw_json: &str,
    ) -> Result<XSessionReference, XSessionError> {
        if raw_json.len() > 1024 * 1024 {
            return Err(XCookieExportError::InvalidShape.into());
        }
        let value: serde_json::Value =
            serde_json::from_str(raw_json).map_err(|_| XCookieExportError::InvalidShape)?;
        let entries = match value {
            serde_json::Value::Array(entries) => entries,
            serde_json::Value::Object(mut object) => object
                .remove("cookies")
                .and_then(|value| value.as_array().cloned())
                .ok_or(XCookieExportError::InvalidShape)?,
            _ => return Err(XCookieExportError::InvalidShape.into()),
        };

        let mut auth_token: Option<String> = None;
        let mut ct0: Option<String> = None;
        let mut found_x_domain = false;
        let mut source = None;
        let mut expires = None::<f64>;
        for entry in entries {
            let cookie: CookieEditorEntry =
                serde_json::from_value(entry).map_err(|_| XCookieExportError::InvalidCookie)?;
            let Some(name) = cookie.name.as_deref() else {
                return Err(XCookieExportError::InvalidCookie.into());
            };
            let Some(value) = cookie.value else {
                continue;
            };
            let domain = cookie
                .domain
                .as_deref()
                .unwrap_or_default()
                .to_ascii_lowercase();
            if X_HOSTS.iter().any(|host| domain == *host) {
                found_x_domain = true;
            } else {
                continue;
            }
            if !matches!(name, "auth_token" | "ct0") {
                continue;
            }
            let host = domain.trim_start_matches('.');
            if source
                .replace(host.to_owned())
                .is_some_and(|prev| prev != host)
            {
                return Err(XCookieExportError::WrongDomain.into());
            }
            if let Some(expiry) = cookie.expiration_date {
                if expiry <= now() {
                    return Err(XCookieExportError::Expired.into());
                }
                expires = Some(expires.map_or(expiry, |t| t.min(expiry)));
            }
            match name {
                "auth_token" => merge_required_cookie(&mut auth_token, value, "auth_token")?,
                "ct0" => merge_required_cookie(&mut ct0, value, "ct0")?,
                _ => {}
            }
        }

        if !found_x_domain {
            return Err(XCookieExportError::WrongDomain.into());
        }
        let auth_token =
            auth_token.ok_or(XCookieExportError::MissingRequiredCookie("auth_token"))?;
        let ct0 = ct0.ok_or(XCookieExportError::MissingRequiredCookie("ct0"))?;
        self.install(
            XSessionReference::new(),
            XCredentials {
                auth_token,
                ct0,
                expires,
            },
        )
    }

    pub(crate) fn install(
        &self,
        reference: XSessionReference,
        credentials: XCredentials,
    ) -> Result<XSessionReference, XSessionError> {
        if !credentials.valid() {
            return Err(XCookieExportError::InvalidCookie.into());
        }

        self.sessions
            .write()
            .expect("XSessionBroker lock poisoned")
            .insert(reference.clone(), credentials);
        Ok(reference)
    }

    pub fn revoke(&self, reference: &XSessionReference) -> bool {
        self.sessions
            .write()
            .expect("XSessionBroker lock poisoned")
            .remove(reference)
            .is_some()
    }

    pub fn contains(&self, reference: &XSessionReference) -> bool {
        self.sessions
            .read()
            .expect("XSessionBroker lock poisoned")
            .get(reference)
            .is_some_and(XCredentials::valid)
    }

    pub(crate) fn resolve(
        &self,
        reference: &XSessionReference,
    ) -> Result<XRequestSession, XSessionError> {
        let credentials = self
            .sessions
            .read()
            .expect("XSessionBroker lock poisoned")
            .get(reference)
            .filter(|c| c.valid())
            .cloned()
            .ok_or(XSessionError::UnknownReference)?;
        Ok(XRequestSession {
            reference: reference.clone(),
            credentials,
        })
    }
}

#[derive(Clone)]
pub struct XRequestSession {
    reference: XSessionReference,
    pub(crate) credentials: XCredentials,
}

impl XRequestSession {
    pub fn reference(&self) -> &XSessionReference {
        &self.reference
    }

    /// Controlled credential accessor strictly for in-process `XTransport` implementations.
    pub fn auth_token(&self) -> &str {
        &self.credentials.auth_token
    }

    /// Controlled CSRF token accessor strictly for in-process `XTransport` implementations.
    pub fn ct0(&self) -> &str {
        &self.credentials.ct0
    }
}
fn now() -> f64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs_f64()
}

#[derive(Clone, Serialize, Deserialize)]
pub(crate) struct XCredentials {
    auth_token: String,
    ct0: String,
    expires: Option<f64>,
}

impl Drop for XCredentials {
    fn drop(&mut self) {
        self.auth_token.zeroize();
        self.ct0.zeroize();
    }
}
impl XCredentials {
    fn valid(&self) -> bool {
        self.expires.is_none_or(|t| t > now())
            && [&self.auth_token, &self.ct0].iter().all(|v| {
                (1..=4096).contains(&v.len())
                    && v.bytes()
                        .all(|b| b.is_ascii_graphic() && !matches!(b, 34 | 44 | 59 | 92))
            })
    }
}

#[derive(Debug, Deserialize)]
struct CookieEditorEntry {
    name: Option<String>,
    value: Option<String>,
    domain: Option<String>,
    #[serde(rename = "expirationDate", alias = "expires")]
    expiration_date: Option<f64>,
}

fn merge_required_cookie(
    current: &mut Option<String>,
    incoming: String,
    name: &'static str,
) -> Result<(), XCookieExportError> {
    if incoming.trim().is_empty() {
        return Err(XCookieExportError::InvalidCookie);
    }
    match current {
        Some(_) => Err(XCookieExportError::ConflictingCookie(name)),

        None => {
            *current = Some(incoming);
            Ok(())
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn export() -> String {
        serde_json::json!([
            {"name":"auth_token","value":"redacted-auth","domain":".x.com","path":"/"},
            {"name":"ct0","value":"redacted-csrf","domain":"x.com","path":"/"},
            {"name":"lang","value":"en","domain":"x.com","path":"/"}
        ])
        .to_string()
    }

    #[test]
    fn imports_only_required_x_cookies_and_returns_opaque_reference() {
        let broker = XSessionBroker::new();
        let reference = broker.import_cookie_editor_json(&export()).unwrap();
        assert!(broker.contains(&reference));
        assert_ne!(reference.to_string(), "redacted-auth");
        assert!(!format!("{reference:?}").contains("redacted"));
    }

    #[test]
    fn accepts_cookie_editor_object_wrapper() {
        let broker = XSessionBroker::new();
        let wrapped = serde_json::json!({"cookies": serde_json::from_str::<serde_json::Value>(&export()).unwrap()});
        assert!(
            broker
                .import_cookie_editor_json(&wrapped.to_string())
                .is_ok()
        );
    }

    #[test]
    fn rejects_missing_required_cookie_without_creating_session() {
        let broker = XSessionBroker::new();
        let raw = serde_json::json!([
            {"name":"auth_token","value":"auth","domain":"x.com"}
        ])
        .to_string();
        assert_eq!(
            broker.import_cookie_editor_json(&raw),
            Err(XSessionError::CookieImport(
                XCookieExportError::MissingRequiredCookie("ct0")
            ))
        );
    }

    #[test]
    fn rejects_conflicting_required_cookies() {
        let broker = XSessionBroker::new();
        let raw = serde_json::json!([
            {"name":"auth_token","value":"one","domain":"x.com"},
            {"name":"auth_token","value":"two","domain":".x.com"},
            {"name":"ct0","value":"csrf","domain":"x.com"}
        ])
        .to_string();
        assert_eq!(
            broker.import_cookie_editor_json(&raw),
            Err(XSessionError::CookieImport(
                XCookieExportError::ConflictingCookie("auth_token")
            ))
        );
    }

    #[test]
    fn revoke_makes_reference_unusable() {
        let broker = XSessionBroker::new();
        let reference = broker.import_cookie_editor_json(&export()).unwrap();
        assert!(broker.revoke(&reference));
        assert!(!broker.contains(&reference));
        assert!(matches!(
            broker.resolve(&reference),
            Err(XSessionError::UnknownReference)
        ));
    }
}
