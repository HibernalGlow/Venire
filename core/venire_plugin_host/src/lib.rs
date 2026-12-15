mod contract;
mod driver;
mod ffi;
mod host;

pub use contract::{
    Capability, EventFrame, FailureCategory, GoPluginDescriptor, PluginError, PluginId,
    PluginManifest, PluginPermission, RequestFrame, ResponseFrame, RuntimeKind, MAX_FRAME_BYTES,
    PROTOCOL_VERSION,
};
pub use driver::{NativePlugin, PluginFuture, PluginRuntimeDriver, RustNativeDriver};
pub use host::{PluginHost, RegistrationStatus};

#[cfg(test)]
mod tests;
