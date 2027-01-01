use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::{collections::BTreeSet, fmt};

pub const PROTOCOL_VERSION: u16 = 1;
pub const MAX_FRAME_BYTES: usize = 1024 * 1024;

#[derive(Clone, Debug, Eq, Hash, Ord, PartialEq, PartialOrd, Serialize, Deserialize)]
#[serde(try_from = "String")]
pub struct PluginId(String);

impl TryFrom<String> for PluginId {
    type Error = PluginError;

    fn try_from(value: String) -> Result<Self, Self::Error> {
        Self::parse(value)
    }
}

impl PluginId {
    pub fn parse(value: impl Into<String>) -> Result<Self, PluginError> {
        let value = value.into();
        if !valid_name(&value) {
            return Err(PluginError::new(
                None,
                None,
                FailureCategory::InvalidManifest,
                "plugin ID must be 1-128 ASCII letters, digits, dots, underscores or hyphens",
            ));
        }
        Ok(Self(value))
    }

    pub fn as_str(&self) -> &str {
        &self.0
    }
}

impl fmt::Display for PluginId {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(&self.0)
    }
}

#[derive(Clone, Debug, Eq, Hash, Ord, PartialEq, PartialOrd, Serialize, Deserialize)]
#[serde(try_from = "String")]
pub struct Capability(String);

impl TryFrom<String> for Capability {
    type Error = PluginError;

    fn try_from(value: String) -> Result<Self, Self::Error> {
        Self::parse(value)
    }
}

impl Capability {
    pub fn parse(value: impl Into<String>) -> Result<Self, PluginError> {
        let value = value.into();
        if !valid_name(&value) {
            return Err(PluginError::new(
                None,
                None,
                FailureCategory::InvalidManifest,
                "capability must be 1-128 ASCII letters, digits, dots, underscores or hyphens",
            ));
        }
        Ok(Self(value))
    }

    pub fn as_str(&self) -> &str {
        &self.0
    }
}

impl fmt::Display for Capability {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(&self.0)
    }
}

fn valid_name(value: &str) -> bool {
    (1..=128).contains(&value.len())
        && value
            .bytes()
            .all(|byte| byte.is_ascii_alphanumeric() || matches!(byte, b'.' | b'_' | b'-'))
        && value.as_bytes()[0].is_ascii_alphanumeric()
}

#[derive(Clone, Copy, Debug, Eq, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum RuntimeKind {
    Rust,
    Go,
}

#[derive(Clone, Copy, Debug, Eq, Ord, PartialEq, PartialOrd, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum PluginPermission {
    Network,
    FilesystemRead,
    FilesystemWrite,
}

#[derive(Clone, Debug, Eq, PartialEq, Serialize, Deserialize)]
pub struct PluginManifest {
    pub protocol_version: u16,
    pub plugin_id: PluginId,
    pub runtime: RuntimeKind,
    pub capabilities: Vec<Capability>,
    pub dependencies: Vec<PluginId>,
    pub permissions: BTreeSet<PluginPermission>,
}

impl PluginManifest {
    pub fn new(plugin_id: PluginId, runtime: RuntimeKind) -> Self {
        Self {
            protocol_version: PROTOCOL_VERSION,
            plugin_id,
            runtime,
            capabilities: Vec::new(),
            dependencies: Vec::new(),
            permissions: BTreeSet::new(),
        }
    }

    pub fn validate(&self) -> Result<(), PluginError> {
        if self.protocol_version != PROTOCOL_VERSION {
            return Err(PluginError::for_plugin(
                self.plugin_id.clone(),
                FailureCategory::UnsupportedVersion,
                format!("manifest protocol {} is unsupported", self.protocol_version),
            ));
        }
        if self.capabilities.is_empty() {
            return Err(PluginError::for_plugin(
                self.plugin_id.clone(),
                FailureCategory::InvalidManifest,
                "a plugin must declare at least one capability",
            ));
        }
        let mut capabilities = BTreeSet::new();
        if self
            .capabilities
            .iter()
            .any(|capability| !capabilities.insert(capability.clone()))
        {
            return Err(PluginError::for_plugin(
                self.plugin_id.clone(),
                FailureCategory::InvalidManifest,
                "a capability is declared more than once",
            ));
        }
        let mut dependencies = BTreeSet::new();
        if self
            .dependencies
            .iter()
            .any(|id| id == &self.plugin_id || !dependencies.insert(id.clone()))
        {
            return Err(PluginError::for_plugin(
                self.plugin_id.clone(),
                FailureCategory::InvalidManifest,
                "plugin dependencies must be unique and cannot include the plugin itself",
            ));
        }
        Ok(())
    }

    /// Default-deny runtime check for a single required permission.
    pub fn check_permission(&self, required: PluginPermission) -> Result<(), PluginError> {
        if self.permissions.contains(&required) {
            Ok(())
        } else {
            Err(PluginError::for_plugin(
                self.plugin_id.clone(),
                FailureCategory::PermissionDenied,
                format!("plugin does not declare required permission {required:?}"),
            ))
        }
    }

    /// Default-deny runtime check verifying all required permissions are declared.
    pub fn check_permissions(&self, required: &[PluginPermission]) -> Result<(), PluginError> {
        for permission in required {
            self.check_permission(*permission)?;
        }
        Ok(())
    }
}

#[derive(Clone, Debug, Eq, PartialEq, Serialize, Deserialize)]
pub struct RequestFrame {
    pub protocol_version: u16,
    pub request_id: String,
    pub plugin_id: PluginId,
    pub capability: Capability,
    pub payload: Value,
}

impl RequestFrame {
    pub fn validate(&self) -> Result<(), PluginError> {
        if self.protocol_version != PROTOCOL_VERSION {
            return Err(PluginError::for_request(
                self.plugin_id.clone(),
                self.request_id.clone(),
                FailureCategory::UnsupportedVersion,
                format!("frame protocol {} is unsupported", self.protocol_version),
            ));
        }
        if !valid_name(&self.request_id) {
            return Err(PluginError::for_request(
                self.plugin_id.clone(),
                self.request_id.clone(),
                FailureCategory::InvalidFrame,
                "request ID must be a valid 1-128 byte name",
            ));
        }
        let encoded = serde_json::to_vec(self).map_err(|error| {
            PluginError::for_request(
                self.plugin_id.clone(),
                self.request_id.clone(),
                FailureCategory::InvalidFrame,
                format!("frame cannot be encoded: {error}"),
            )
        })?;
        if encoded.len() > MAX_FRAME_BYTES {
            return Err(PluginError::for_request(
                self.plugin_id.clone(),
                self.request_id.clone(),
                FailureCategory::FrameTooLarge,
                "request frame exceeds the 1 MiB limit",
            ));
        }
        Ok(())
    }
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct EventFrame {
    pub name: String,
    pub payload: Value,
}

// An explicit JSON null is a valid successful return. Only a missing field means no result.
fn present_result<'de, D: serde::Deserializer<'de>>(input: D) -> Result<Option<Value>, D::Error> {
    Value::deserialize(input).map(Some)
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct ResponseFrame {
    pub protocol_version: u16,
    pub request_id: String,
    pub plugin_id: PluginId,
    #[serde(
        default,
        deserialize_with = "present_result",
        skip_serializing_if = "Option::is_none"
    )]
    pub result: Option<Value>,
    #[serde(default)]
    pub events: Vec<EventFrame>,
    pub error: Option<PluginError>,
}

impl ResponseFrame {
    pub fn success(request: &RequestFrame, result: Value, events: Vec<EventFrame>) -> Self {
        Self {
            protocol_version: PROTOCOL_VERSION,
            request_id: request.request_id.clone(),
            plugin_id: request.plugin_id.clone(),
            result: Some(result),
            events,
            error: None,
        }
    }

    pub fn failure(request: &RequestFrame, mut error: PluginError) -> Self {
        error.plugin_id = Some(request.plugin_id.clone());
        error.request_id = Some(request.request_id.clone());
        Self {
            protocol_version: PROTOCOL_VERSION,
            request_id: request.request_id.clone(),
            plugin_id: request.plugin_id.clone(),
            result: None,
            events: Vec::new(),
            error: Some(error),
        }
    }

    pub fn validate_for(&self, request: &RequestFrame) -> Result<(), PluginError> {
        if self.protocol_version != PROTOCOL_VERSION
            || self.request_id != request.request_id
            || self.plugin_id != request.plugin_id
            || self.result.is_some() == self.error.is_some()
            || self.error.as_ref().is_some_and(|e| {
                e.plugin_id.as_ref() != Some(&request.plugin_id)
                    || e.request_id.as_ref() != Some(&request.request_id)
                    || !self.events.is_empty()
            })
            || self.events.iter().any(|event| !valid_name(&event.name))
        {
            return Err(PluginError::for_request(
                request.plugin_id.clone(),
                request.request_id.clone(),
                FailureCategory::InvalidResponse,
                "response version, correlation, plugin identity or result/error shape is invalid",
            ));
        }
        if serde_json::to_vec(self).map_or(true, |bytes| bytes.len() > MAX_FRAME_BYTES) {
            return Err(PluginError::for_request(
                request.plugin_id.clone(),
                request.request_id.clone(),
                FailureCategory::FrameTooLarge,
                "response frame exceeds the 1 MiB limit",
            ));
        }
        Ok(())
    }
}

#[derive(Clone, Debug, Eq, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum FailureCategory {
    InvalidManifest,
    InvalidFrame,
    InvalidResponse,
    FrameTooLarge,
    UnsupportedVersion,
    DuplicatePlugin,
    DuplicateCapability,
    DependencyCycle,
    UnknownPlugin,
    UnknownCapability,
    PermissionDenied,
    PluginDisabled,
    DependencyUnavailable,
    DriverUnavailable,
    StartFailed,
    InvokeFailed,
    Cancelled,
    PluginPanic,
    ShutdownFailed,
    Internal,
}

#[derive(Clone, Debug, Eq, PartialEq, Serialize, Deserialize)]
pub struct PluginError {
    pub plugin_id: Option<PluginId>,
    pub request_id: Option<String>,
    pub category: FailureCategory,
    pub message: String,
}

impl PluginError {
    pub fn new(
        plugin_id: Option<PluginId>,
        request_id: Option<String>,
        category: FailureCategory,
        message: impl Into<String>,
    ) -> Self {
        Self {
            plugin_id,
            request_id,
            category,
            message: message.into(),
        }
    }

    pub fn for_plugin(
        plugin_id: PluginId,
        category: FailureCategory,
        message: impl Into<String>,
    ) -> Self {
        Self::new(Some(plugin_id), None, category, message)
    }

    pub fn for_request(
        plugin_id: PluginId,
        request_id: String,
        category: FailureCategory,
        message: impl Into<String>,
    ) -> Self {
        Self::new(Some(plugin_id), Some(request_id), category, message)
    }
}

impl fmt::Display for PluginError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "{:?}: {}", self.category, self.message)
    }
}

impl std::error::Error for PluginError {}

#[derive(Clone, Debug, Eq, PartialEq, Serialize, Deserialize)]
pub struct GoPluginDescriptor {
    pub plugin_id: PluginId,
    pub capabilities: Vec<Capability>,
    pub dependencies: Vec<PluginId>,
}

#[derive(Clone, Debug, Eq, PartialEq, Serialize, Deserialize)]
pub(crate) struct HubDiscovery {
    pub protocol_version: u16,
    pub plugins: Vec<GoPluginDescriptor>,
    pub error: Option<PluginError>,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub(crate) struct HubResponse {
    pub protocol_version: u16,
    pub request_id: Option<String>,
    pub plugin_id: Option<PluginId>,
    #[serde(
        default,
        deserialize_with = "present_result",
        skip_serializing_if = "Option::is_none"
    )]
    pub result: Option<Value>,
    #[serde(default)]
    pub events: Vec<EventFrame>,
    pub error: Option<PluginError>,
}

#[derive(Clone, Debug, Eq, PartialEq, Serialize, Deserialize)]
pub(crate) struct PluginControlFrame {
    pub protocol_version: u16,
    pub plugin_id: PluginId,
}

#[derive(Clone, Debug, Eq, PartialEq, Serialize, Deserialize)]
pub(crate) struct RequestControlFrame {
    pub protocol_version: u16,
    pub request_id: String,
    pub plugin_id: PluginId,
}
