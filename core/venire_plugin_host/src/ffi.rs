use crate::contract::{
    FailureCategory, GoPluginDescriptor, HubDiscovery, HubResponse, PluginError, MAX_FRAME_BYTES,
    PROTOCOL_VERSION,
};
use serde::{de::DeserializeOwned, Serialize};
#[cfg(go_hub_available)]
use std::ffi::{c_char, CStr};
use tokio::task;

#[derive(Clone, Copy)]
pub(crate) enum EntryPoint {
    Start,
    BeginRequest,
    Request,
    Cancel,
    Stop,
}

#[cfg(go_hub_available)]
type RawEntry = unsafe extern "C" fn(*const c_char, i32) -> *mut c_char;

#[cfg(go_hub_available)]
unsafe extern "C" {
    fn VenireGoHubDiscover() -> *mut c_char;
    fn VenireGoHubStart(data: *const c_char, size: i32) -> *mut c_char;
    fn VenireGoHubBeginRequest(data: *const c_char, size: i32) -> *mut c_char;
    fn VenireGoHubRequest(data: *const c_char, size: i32) -> *mut c_char;
    fn VenireGoHubCancel(data: *const c_char, size: i32) -> *mut c_char;
    fn VenireGoHubStop(data: *const c_char, size: i32) -> *mut c_char;
    fn VenireGoHubShutdown() -> *mut c_char;
    fn VenireGoHubFree(value: *mut c_char);
}

pub(crate) fn available() -> bool {
    cfg!(go_hub_available)
}

pub(crate) async fn discover() -> Result<Vec<GoPluginDescriptor>, PluginError> {
    let raw = task::spawn_blocking(|| -> Result<Vec<u8>, PluginError> {
        #[cfg(go_hub_available)]
        // SAFETY: this entry returns an owned C string or null, consumed exactly once.
        unsafe {
            read_output(VenireGoHubDiscover())
        }
        #[cfg(not(go_hub_available))]
        Err(unavailable_error())
    })
    .await
    .map_err(|_| internal_error("Go Hub discovery worker failed"))??;
    let response: HubDiscovery = decode_response(&raw)?;
    if response.protocol_version != PROTOCOL_VERSION || response.error.is_some() {
        return Err(response.error.unwrap_or_else(|| {
            internal_error("Go Hub discovery returned an unsupported protocol version")
        }));
    }
    Ok(response.plugins)
}

pub(crate) async fn call<T, R>(entry: EntryPoint, frame: &T) -> Result<R, PluginError>
where
    T: Serialize + Send + 'static,
    R: DeserializeOwned + Send + 'static,
{
    let encoded =
        serde_json::to_vec(frame).map_err(|_| internal_error("host frame serialization failed"))?;
    if encoded.is_empty() || encoded.len() > MAX_FRAME_BYTES {
        return Err(PluginError::new(
            None,
            None,
            FailureCategory::FrameTooLarge,
            "host frame exceeds the 1 MiB limit",
        ));
    }
    let raw = task::spawn_blocking(move || call_raw(entry, &encoded))
        .await
        .map_err(|_| internal_error("Go Hub call worker failed"))??;
    decode_response(&raw)
}

pub(crate) async fn shutdown() -> Result<HubResponse, PluginError> {
    let raw = task::spawn_blocking(|| -> Result<Vec<u8>, PluginError> {
        #[cfg(go_hub_available)]
        // SAFETY: this entry returns an owned C string or null, consumed exactly once.
        unsafe {
            read_output(VenireGoHubShutdown())
        }
        #[cfg(not(go_hub_available))]
        Err(unavailable_error())
    })
    .await
    .map_err(|_| internal_error("Go Hub shutdown worker failed"))??;
    decode_response(&raw)
}

fn call_raw(entry: EntryPoint, frame: &[u8]) -> Result<Vec<u8>, PluginError> {
    #[cfg(go_hub_available)]
    {
        let size = i32::try_from(frame.len())
            .map_err(|_| internal_error("serialized frame length does not fit the C ABI"))?;
        let function: RawEntry = match entry {
            EntryPoint::Start => VenireGoHubStart,
            EntryPoint::BeginRequest => VenireGoHubBeginRequest,
            EntryPoint::Request => VenireGoHubRequest,
            EntryPoint::Cancel => VenireGoHubCancel,
            EntryPoint::Stop => VenireGoHubStop,
        };
        // SAFETY: readFrame copies exactly size bytes with C.GoBytes before returning.
        // Go neither writes to nor retains frame. The returned C allocation is ours.
        unsafe { read_output(function(frame.as_ptr().cast(), size)) }
    }
    #[cfg(not(go_hub_available))]
    {
        let _ = (entry, frame);
        Err(unavailable_error())
    }
}

#[cfg(go_hub_available)]
unsafe fn read_output(output: *mut c_char) -> Result<Vec<u8>, PluginError> {
    if output.is_null() {
        return Err(internal_error("Go Hub returned a null response pointer"));
    }
    let bytes = CStr::from_ptr(output).to_bytes();
    let result = if bytes.is_empty() || bytes.len() > MAX_FRAME_BYTES {
        Err(PluginError::new(
            None,
            None,
            FailureCategory::InvalidResponse,
            "Go Hub response is empty or exceeds the 1 MiB limit",
        ))
    } else {
        Ok(bytes.to_vec())
    };
    VenireGoHubFree(output);
    result
}

fn decode_response<T: DeserializeOwned>(raw: &[u8]) -> Result<T, PluginError> {
    serde_json::from_slice(raw).map_err(|_| {
        PluginError::new(
            None,
            None,
            FailureCategory::InvalidResponse,
            "Go Hub returned malformed JSON",
        )
    })
}

#[cfg(not(go_hub_available))]
fn unavailable_error() -> PluginError {
    PluginError::new(
        None,
        None,
        FailureCategory::DriverUnavailable,
        "Go Hub was not built for this target",
    )
}

fn internal_error(message: impl Into<String>) -> PluginError {
    PluginError::new(None, None, FailureCategory::Internal, message)
}
