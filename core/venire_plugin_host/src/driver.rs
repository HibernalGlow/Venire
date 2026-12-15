use crate::contract::{
    FailureCategory, GoPluginDescriptor, HubResponse, PluginControlFrame, PluginError, PluginId,
    PluginManifest, RequestControlFrame, RequestFrame, ResponseFrame, PROTOCOL_VERSION,
};
use crate::ffi::{self, EntryPoint};
use serde_json::Value;
use std::{
    collections::HashMap,
    future::Future,
    pin::Pin,
    sync::{Arc, Mutex, RwLock},
};
use tokio::task;
use tokio_util::sync::CancellationToken;

pub trait NativePlugin: Send + Sync + 'static {
    fn start(&self, manifest: PluginManifest) -> PluginFuture<Result<(), PluginError>>;
    fn invoke(
        &self,
        request: RequestFrame,
        cancellation: CancellationToken,
    ) -> PluginFuture<Result<(Value, Vec<crate::EventFrame>), PluginError>>;
    fn stop(&self, plugin_id: PluginId) -> PluginFuture<Result<(), PluginError>>;
}

pub type PluginFuture<T> = Pin<Box<dyn Future<Output = T> + Send + 'static>>;

pub trait PluginRuntimeDriver: Send + Sync + 'static {
    fn start(&self, manifest: PluginManifest) -> PluginFuture<Result<(), PluginError>>;
    fn invoke(
        &self,
        request: RequestFrame,
        cancellation: CancellationToken,
    ) -> PluginFuture<ResponseFrame>;
    fn cancel(
        &self,
        plugin_id: PluginId,
        request_id: String,
    ) -> PluginFuture<Result<(), PluginError>>;
    fn stop(&self, plugin_id: PluginId) -> PluginFuture<Result<(), PluginError>>;
}

type NativeRequests = Arc<Mutex<HashMap<(PluginId, String), CancellationToken>>>;

struct NativeRequest {
    requests: NativeRequests,
    key: (PluginId, String),
    token: CancellationToken,
}

impl Drop for NativeRequest {
    fn drop(&mut self) {
        self.token.cancel();
        self.requests
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .remove(&self.key);
    }
}

#[derive(Clone, Default)]
pub struct RustNativeDriver {
    plugins: Arc<RwLock<HashMap<PluginId, Arc<dyn NativePlugin>>>>,
    requests: NativeRequests,
}

impl RustNativeDriver {
    pub fn register(
        &self,
        plugin_id: PluginId,
        plugin: Arc<dyn NativePlugin>,
    ) -> Result<(), PluginError> {
        let mut plugins = self
            .plugins
            .write()
            .unwrap_or_else(|poison| poison.into_inner());
        if plugins.contains_key(&plugin_id) {
            return Err(PluginError::for_plugin(
                plugin_id,
                FailureCategory::DuplicatePlugin,
                "Rust native implementation is already registered",
            ));
        }
        plugins.insert(plugin_id, plugin);
        Ok(())
    }

    fn implementation(&self, plugin_id: &PluginId) -> Result<Arc<dyn NativePlugin>, PluginError> {
        self.plugins
            .read()
            .unwrap_or_else(|poison| poison.into_inner())
            .get(plugin_id)
            .cloned()
            .ok_or_else(|| {
                PluginError::for_plugin(
                    plugin_id.clone(),
                    FailureCategory::DriverUnavailable,
                    "Rust plugin implementation is not registered",
                )
            })
    }
}

impl PluginRuntimeDriver for RustNativeDriver {
    fn start(&self, manifest: PluginManifest) -> PluginFuture<Result<(), PluginError>> {
        let implementation = self.implementation(&manifest.plugin_id);
        Box::pin(async move {
            let implementation = implementation?;
            let start_manifest = manifest.clone();
            task::spawn(async move { implementation.start(start_manifest).await })
                .await
                .map_err(|_| {
                    PluginError::for_plugin(
                        manifest.plugin_id.clone(),
                        FailureCategory::PluginPanic,
                        "Rust plugin panicked while starting",
                    )
                })?
        })
    }

    fn invoke(
        &self,
        request: RequestFrame,
        cancellation: CancellationToken,
    ) -> PluginFuture<ResponseFrame> {
        let implementation = self.implementation(&request.plugin_id);
        let requests = self.requests.clone();
        Box::pin(async move {
            if let Err(error) = request.validate() {
                return ResponseFrame::failure(&request, error);
            }
            let implementation = match implementation {
                Ok(implementation) => implementation,
                Err(error) => return ResponseFrame::failure(&request, error),
            };
            let key = (request.plugin_id.clone(), request.request_id.clone());
            let operation = cancellation.child_token();
            {
                let mut active = requests.lock().unwrap_or_else(|poison| poison.into_inner());
                if active.contains_key(&key) {
                    return ResponseFrame::failure(
                        &request,
                        PluginError::for_request(
                            request.plugin_id.clone(),
                            request.request_id.clone(),
                            FailureCategory::InvalidFrame,
                            "request ID is already active for this plugin",
                        ),
                    );
                }
                active.insert(key.clone(), operation.clone());
            }
            let registered = NativeRequest {
                requests,
                key,
                token: operation.clone(),
            };
            let frame = request.clone();
            let token = operation.clone();
            let mut call = tokio::spawn(async move { implementation.invoke(frame, token).await });
            let outcome = tokio::select! {
                biased;
                _ = operation.cancelled() => {
                    call.abort();
                    let _ = call.await;
                    Err(PluginError::for_request(
                        request.plugin_id.clone(),
                        request.request_id.clone(),
                        FailureCategory::Cancelled,
                        "request was cancelled",
                    ))
                }
                result = &mut call => match result {
                    Ok(result) => result,
                    Err(_) => Err(PluginError::for_request(
                        request.plugin_id.clone(),
                        request.request_id.clone(),
                        FailureCategory::PluginPanic,
                        "Rust plugin panicked while handling a request",
                    )),
                }
            };
            drop(registered);
            match outcome {
                Ok((result, events)) => ResponseFrame::success(&request, result, events),
                Err(error) => ResponseFrame::failure(&request, error),
            }
        })
    }

    fn cancel(
        &self,
        plugin_id: PluginId,
        request_id: String,
    ) -> PluginFuture<Result<(), PluginError>> {
        let requests = self.requests.clone();
        Box::pin(async move {
            if let Some(token) = requests
                .lock()
                .unwrap_or_else(|poison| poison.into_inner())
                .get(&(plugin_id, request_id))
                .cloned()
            {
                token.cancel();
            }
            Ok(())
        })
    }

    fn stop(&self, plugin_id: PluginId) -> PluginFuture<Result<(), PluginError>> {
        let implementation = self.implementation(&plugin_id);
        let requests = self.requests.clone();
        Box::pin(async move {
            let implementation = implementation?;
            let tokens = requests
                .lock()
                .unwrap_or_else(|poison| poison.into_inner())
                .iter()
                .filter(|((request_plugin, _), _)| request_plugin == &plugin_id)
                .map(|(_, token)| token.clone())
                .collect::<Vec<_>>();
            for token in tokens {
                token.cancel();
            }
            let stop_id = plugin_id.clone();
            task::spawn(async move { implementation.stop(stop_id).await })
                .await
                .map_err(|_| {
                    PluginError::for_plugin(
                        plugin_id,
                        FailureCategory::PluginPanic,
                        "Rust plugin panicked while stopping",
                    )
                })?
        })
    }
}

#[derive(Clone, Default)]
pub(crate) struct GoHubDriver {
    descriptors: Arc<RwLock<Option<Vec<GoPluginDescriptor>>>>,
    #[cfg(test)]
    pub(crate) stopped: Arc<Mutex<Vec<PluginId>>>,
}

impl GoHubDriver {
    pub(crate) fn available(&self) -> bool {
        ffi::available()
    }

    pub(crate) async fn discover(&self) -> Result<Vec<GoPluginDescriptor>, PluginError> {
        if let Some(descriptors) = self
            .descriptors
            .read()
            .unwrap_or_else(|poison| poison.into_inner())
            .clone()
        {
            return Ok(descriptors);
        }
        let descriptors = ffi::discover().await?;
        *self
            .descriptors
            .write()
            .unwrap_or_else(|poison| poison.into_inner()) = Some(descriptors.clone());
        Ok(descriptors)
    }

    fn verify_descriptor(
        descriptors: &[GoPluginDescriptor],
        manifest: &PluginManifest,
    ) -> Result<(), PluginError> {
        let descriptor = descriptors
            .iter()
            .find(|candidate| candidate.plugin_id == manifest.plugin_id)
            .ok_or_else(|| {
                PluginError::for_plugin(
                    manifest.plugin_id.clone(),
                    FailureCategory::UnknownPlugin,
                    "plugin ID is not present in the Go Hub registry",
                )
            })?;
        if descriptor.capabilities != manifest.capabilities
            || descriptor.dependencies != manifest.dependencies
        {
            return Err(PluginError::for_plugin(
                manifest.plugin_id.clone(),
                FailureCategory::InvalidManifest,
                "Rust manifest does not match the Go Hub descriptor",
            ));
        }
        Ok(())
    }

    async fn control(entry: EntryPoint, plugin_id: PluginId) -> Result<(), PluginError> {
        let frame = PluginControlFrame {
            protocol_version: PROTOCOL_VERSION,
            plugin_id: plugin_id.clone(),
        };
        let response: HubResponse = ffi::call(entry, &frame).await?;
        validate_hub_response(&response, Some(&plugin_id), None)?;
        if let Some(error) = response.error {
            return Err(error);
        }
        Ok(())
    }

    async fn control_request(
        entry: EntryPoint,
        plugin_id: PluginId,
        request_id: String,
    ) -> Result<(), PluginError> {
        let frame = RequestControlFrame {
            protocol_version: PROTOCOL_VERSION,
            request_id: request_id.clone(),
            plugin_id: plugin_id.clone(),
        };
        let response: HubResponse = ffi::call(entry, &frame).await?;
        validate_hub_response(&response, Some(&plugin_id), Some(&request_id))?;
        if let Some(error) = response.error {
            return Err(error);
        }
        Ok(())
    }
}

impl PluginRuntimeDriver for GoHubDriver {
    fn start(&self, manifest: PluginManifest) -> PluginFuture<Result<(), PluginError>> {
        let driver = self.clone();
        Box::pin(async move {
            let descriptors = driver.discover().await?;
            Self::verify_descriptor(&descriptors, &manifest)?;
            Self::control(EntryPoint::Start, manifest.plugin_id).await
        })
    }

    fn invoke(
        &self,
        request: RequestFrame,
        cancellation: CancellationToken,
    ) -> PluginFuture<ResponseFrame> {
        let driver = self.clone();
        Box::pin(async move {
            if let Err(error) = request.validate() {
                return ResponseFrame::failure(&request, error);
            }
            if let Err(error) = Self::control_request(
                EntryPoint::BeginRequest,
                request.plugin_id.clone(),
                request.request_id.clone(),
            )
            .await
            {
                return ResponseFrame::failure(&request, error);
            }

            let call_frame = request.clone();
            let mut call = tokio::spawn(async move {
                let response: HubResponse = ffi::call(EntryPoint::Request, &call_frame).await?;
                validate_hub_response(
                    &response,
                    Some(&call_frame.plugin_id),
                    Some(&call_frame.request_id),
                )?;
                Ok::<_, PluginError>(response)
            });

            let response = tokio::select! {
                biased;
                _ = cancellation.cancelled() => {
                    let cancelled = driver.cancel(request.plugin_id.clone(), request.request_id.clone()).await;
                    // Retire the invocation before allowing its correlation ID to be reused.
                    let _ = call.await;
                    if let Err(error) = cancelled {
                        return ResponseFrame::failure(&request, error);
                    }
                    return ResponseFrame::failure(
                        &request,
                        PluginError::for_request(
                            request.plugin_id.clone(),
                            request.request_id.clone(),
                            FailureCategory::Cancelled,
                            "request was cancelled",
                        ),
                    );
                }
                joined = &mut call => match joined {
                    Ok(Ok(response)) => response,
                    Ok(Err(error)) => return ResponseFrame::failure(&request, error),
                    Err(_) => return ResponseFrame::failure(
                        &request,
                        PluginError::for_request(
                            request.plugin_id.clone(),
                            request.request_id.clone(),
                            FailureCategory::Internal,
                            "Go Hub request worker failed",
                        ),
                    ),
                }
            };
            if let Some(error) = response.error {
                return ResponseFrame::failure(&request, error);
            }
            let frame = ResponseFrame {
                protocol_version: response.protocol_version,
                request_id: response.request_id.unwrap_or_default(),
                plugin_id: response
                    .plugin_id
                    .unwrap_or_else(|| request.plugin_id.clone()),
                result: response.result,
                events: response.events,
                error: None,
            };
            if let Err(error) = frame.validate_for(&request) {
                return ResponseFrame::failure(&request, error);
            }
            frame
        })
    }

    fn cancel(
        &self,
        plugin_id: PluginId,
        request_id: String,
    ) -> PluginFuture<Result<(), PluginError>> {
        Box::pin(
            async move { Self::control_request(EntryPoint::Cancel, plugin_id, request_id).await },
        )
    }

    fn stop(&self, plugin_id: PluginId) -> PluginFuture<Result<(), PluginError>> {
        #[cfg(test)]
        let stopped = self.stopped.clone();
        Box::pin(async move {
            Self::control(EntryPoint::Stop, plugin_id.clone()).await?;
            #[cfg(test)]
            stopped.lock().unwrap().push(plugin_id);
            Ok(())
        })
    }
}

pub(crate) async fn shutdown_go_hub() -> Result<(), PluginError> {
    if !ffi::available() {
        return Err(PluginError::new(
            None,
            None,
            FailureCategory::DriverUnavailable,
            "Go Hub is unavailable on this target",
        ));
    }
    let response = ffi::shutdown().await?;
    validate_hub_response(&response, None, None)?;
    if let Some(error) = response.error {
        return Err(error);
    }
    Ok(())
}

fn validate_hub_response(
    response: &HubResponse,
    plugin_id: Option<&PluginId>,
    request_id: Option<&str>,
) -> Result<(), PluginError> {
    if response.protocol_version != PROTOCOL_VERSION
        || response.plugin_id.as_ref() != plugin_id
        || response.request_id.as_deref() != request_id
        || response.result.is_some() == response.error.is_some()
        || response.error.as_ref().is_some_and(|e| {
            e.plugin_id.as_ref() != plugin_id
                || e.request_id.as_deref() != request_id
                || !response.events.is_empty()
        })
    {
        return Err(PluginError::new(
            plugin_id.cloned(),
            request_id.map(str::to_owned),
            FailureCategory::InvalidResponse,
            "Go Hub response does not match the versioned frame contract",
        ));
    }
    Ok(())
}
