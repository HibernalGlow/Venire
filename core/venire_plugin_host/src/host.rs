use crate::{
    contract::{
        Capability, FailureCategory, PluginError, PluginId, PluginManifest, PluginPermission,
        RequestFrame, ResponseFrame, RuntimeKind,
    },
    driver::{shutdown_go_hub, GoHubDriver, PluginRuntimeDriver, RustNativeDriver},
};
use rutis::{
    host::{BoxFuture, CtxHost, DynPlugin, Effect, FiberView, Key, TypeKey},
    Ctx,
};
use std::{
    collections::{BTreeMap, HashMap, HashSet},
    sync::{
        atomic::{AtomicBool, Ordering},
        Arc, OnceLock, RwLock,
    },
};
use tokio::{
    runtime::Handle,
    sync::{watch, RwLock as AsyncRwLock},
};
use tokio_util::sync::CancellationToken;

const GO_HUB_SERVICE: &str = "venire.go_hub";

#[derive(Clone, Debug, Eq, PartialEq)]
pub enum RegistrationStatus {
    Waiting,
    Active,
    Disabled,
    Failed(PluginError),
}

struct PluginRegistration {
    manifest: PluginManifest,
    enabled: bool,
    view: FiberView,
    state: Arc<RwLock<RegistrationStatus>>,
    service: Arc<RwLock<Option<Arc<PluginService>>>>,
}

pub struct PluginHost {
    ctx: Ctx,
    registration_order: Vec<PluginId>,
    closing: OnceLock<watch::Receiver<Option<Result<(), PluginError>>>>,
    native_driver: RustNativeDriver,
    pub(crate) go_driver: Arc<GoHubDriver>,
    go_hub_view: Option<FiberView>,
    plugins: BTreeMap<PluginId, PluginRegistration>,
    capabilities: HashMap<Capability, PluginId>,
}

impl PluginHost {
    pub fn new(runtime: Handle, native_driver: RustNativeDriver) -> Self {
        Self {
            ctx: Ctx::root_with(runtime),
            registration_order: Vec::new(),
            closing: OnceLock::new(),
            native_driver,
            go_driver: Arc::new(GoHubDriver::default()),
            go_hub_view: None,
            plugins: BTreeMap::new(),
            capabilities: HashMap::new(),
        }
    }

    pub fn register_plugin(&mut self, manifest: PluginManifest) -> Result<(), PluginError> {
        manifest.validate()?;
        if self.closing.get().is_some() || self.ctx.is_shutting_down() {
            return Err(PluginError::for_plugin(
                manifest.plugin_id,
                FailureCategory::ShutdownFailed,
                "plugin host is shutting down",
            ));
        }
        if self.plugins.contains_key(&manifest.plugin_id) {
            return Err(PluginError::for_plugin(
                manifest.plugin_id,
                FailureCategory::DuplicatePlugin,
                "plugin ID is already registered",
            ));
        }
        for capability in &manifest.capabilities {
            if self.capabilities.contains_key(capability) {
                return Err(PluginError::for_plugin(
                    manifest.plugin_id.clone(),
                    FailureCategory::DuplicateCapability,
                    format!("capability {capability} is already registered"),
                ));
            }
        }
        self.check_dependency_cycle(&manifest)?;

        if manifest.runtime == RuntimeKind::Go {
            if !self.go_driver.available() {
                return Err(PluginError::for_plugin(
                    manifest.plugin_id,
                    FailureCategory::DriverUnavailable,
                    "the Go Hub is not built for this target",
                ));
            }
            self.ensure_go_hub();
        }

        let state = Arc::new(RwLock::new(RegistrationStatus::Waiting));
        let service = Arc::new(RwLock::new(None));
        let adapter = RuntimePluginAdapter {
            manifest: manifest.clone(),
            native_driver: self.native_driver.clone(),
            state: state.clone(),
            service: service.clone(),
        };
        let view = self.ctx.plugin(adapter);
        for capability in &manifest.capabilities {
            self.capabilities
                .insert(capability.clone(), manifest.plugin_id.clone());
        }
        self.registration_order.push(manifest.plugin_id.clone());
        self.plugins.insert(
            manifest.plugin_id.clone(),
            PluginRegistration {
                manifest,
                enabled: true,
                view,
                state,
                service,
            },
        );
        Ok(())
    }

    pub fn is_plugin_enabled(&self, plugin_id: &PluginId) -> Option<bool> {
        self.plugins.get(plugin_id).map(|registration| registration.enabled)
    }

    /// Enables or disables a registered plugin without dropping its manifest or capability reservation.
    pub async fn set_plugin_enabled(
        &mut self,
        plugin_id: &PluginId,
        enabled: bool,
    ) -> Result<(), PluginError> {
        if self.closing.get().is_some() || self.ctx.is_shutting_down() {
            return Err(PluginError::for_plugin(
                plugin_id.clone(),
                FailureCategory::ShutdownFailed,
                "plugin host is shutting down",
            ));
        }
        let (already_in_state, view_to_dispose) = {
            let registration = self.plugins.get_mut(plugin_id).ok_or_else(|| {
                PluginError::for_plugin(
                    plugin_id.clone(),
                    FailureCategory::UnknownPlugin,
                    "plugin is not registered",
                )
            })?;
            if registration.enabled == enabled {
                (true, None)
            } else if !enabled {
                registration.enabled = false;
                *registration
                    .state
                    .write()
                    .unwrap_or_else(|poison| poison.into_inner()) = RegistrationStatus::Disabled;
                (false, Some(registration.view.clone()))
            } else {
                registration.enabled = true;
                *registration
                    .state
                    .write()
                    .unwrap_or_else(|poison| poison.into_inner()) = RegistrationStatus::Waiting;
                let adapter = RuntimePluginAdapter {
                    manifest: registration.manifest.clone(),
                    native_driver: self.native_driver.clone(),
                    state: registration.state.clone(),
                    service: registration.service.clone(),
                };
                registration.view = self.ctx.plugin(adapter);
                (false, None)
            }
        };
        if already_in_state {
            return Ok(());
        }
        if let Some(view) = view_to_dispose {
            view.dispose().await.map_err(|error| {
                PluginError::for_plugin(
                    plugin_id.clone(),
                    FailureCategory::ShutdownFailed,
                    format!("plugin disable cleanup failed: {error}"),
                )
            })?;
        }
        Ok(())
    }

    pub async fn wait_for_plugin(&self, plugin_id: &PluginId) -> Result<(), PluginError> {
        let mut order = Vec::new();
        collect_dependency_order(self, plugin_id, &mut HashSet::new(), &mut order, true)?;
        if order.iter().any(|id| {
            self.plugins
                .get(id)
                .is_some_and(|registration| registration.manifest.runtime == RuntimeKind::Go)
        }) {
            if let Some(view) = &self.go_hub_view {
                view.await.map_err(|error| {
                    PluginError::for_plugin(
                        plugin_id.clone(),
                        FailureCategory::StartFailed,
                        format!("Rutis Go Hub activation failed: {error}"),
                    )
                })?;
            }
        }
        for id in order {
            let registration = self
                .plugins
                .get(&id)
                .expect("dependency order contains registered plugins");
            (&registration.view)
                .await
                .map_err(|error| match self.registration_status(&id) {
                    Some(RegistrationStatus::Failed(error)) => error,
                    _ => PluginError::for_plugin(
                        id.clone(),
                        FailureCategory::StartFailed,
                        format!("Rutis plugin activation failed: {error}"),
                    ),
                })?;
            match self.registration_status(&id) {
                Some(RegistrationStatus::Active) => {}
                Some(RegistrationStatus::Disabled) => {
                    return Err(PluginError::for_plugin(
                        id,
                        FailureCategory::PluginDisabled,
                        "plugin is currently disabled",
                    ));
                }
                Some(RegistrationStatus::Failed(error)) => return Err(error),
                Some(RegistrationStatus::Waiting) | None => {
                    return Err(PluginError::for_plugin(
                        id,
                        FailureCategory::DependencyUnavailable,
                        "plugin remains waiting because a required dependency is unavailable",
                    ));
                }
            }
        }
        Ok(())
    }

    pub fn registration_status(&self, plugin_id: &PluginId) -> Option<RegistrationStatus> {
        self.plugins.get(plugin_id).map(|registration| {
            registration
                .state
                .read()
                .unwrap_or_else(|poison| poison.into_inner())
                .clone()
        })
    }

    pub async fn invoke(
        &self,
        request: RequestFrame,
        cancellation: CancellationToken,
    ) -> ResponseFrame {
        self.invoke_with_permissions(request, &[], cancellation)
            .await
    }

    /// Invokes a plugin capability after enforcing default-deny runtime permission checks.
    pub async fn invoke_with_permissions(
        &self,
        request: RequestFrame,
        required_permissions: &[PluginPermission],
        cancellation: CancellationToken,
    ) -> ResponseFrame {
        if self.closing.get().is_some() {
            return ResponseFrame::failure(
                &request,
                PluginError::for_plugin(
                    request.plugin_id.clone(),
                    FailureCategory::ShutdownFailed,
                    "plugin host is closing",
                ),
            );
        }
        if let Err(error) = request.validate() {
            return ResponseFrame::failure(&request, error);
        }
        let Some(registration) = self.plugins.get(&request.plugin_id) else {
            return ResponseFrame::failure(
                &request,
                PluginError::for_request(
                    request.plugin_id.clone(),
                    request.request_id.clone(),
                    FailureCategory::UnknownPlugin,
                    "plugin is not registered",
                ),
            );
        };
        if !registration.enabled {
            return ResponseFrame::failure(
                &request,
                PluginError::for_request(
                    request.plugin_id.clone(),
                    request.request_id.clone(),
                    FailureCategory::PluginDisabled,
                    "plugin is currently disabled",
                ),
            );
        }
        if !registration
            .manifest
            .capabilities
            .contains(&request.capability)
        {
            return ResponseFrame::failure(
                &request,
                PluginError::for_request(
                    request.plugin_id.clone(),
                    request.request_id.clone(),
                    FailureCategory::UnknownCapability,
                    "plugin did not declare this capability",
                ),
            );
        }
        if let Err(error) = registration.manifest.check_permissions(required_permissions) {
            return ResponseFrame::failure(&request, error);
        }
        if let Some(RegistrationStatus::Failed(error)) =
            self.registration_status(&request.plugin_id)
        {
            return ResponseFrame::failure(&request, error);
        }
        let service = registration
            .service
            .read()
            .unwrap_or_else(|poison| poison.into_inner())
            .clone();
        match service {
            Some(service) => service.invoke(request, cancellation).await,
            None => ResponseFrame::failure(
                &request,
                PluginError::for_request(
                    request.plugin_id.clone(),
                    request.request_id.clone(),
                    FailureCategory::DependencyUnavailable,
                    "plugin is waiting for dependencies or has failed to start",
                ),
            ),
        }
    }

    pub async fn cancel(&self, plugin_id: PluginId, request_id: String) -> Result<(), PluginError> {
        let registration = self.plugins.get(&plugin_id).ok_or_else(|| {
            PluginError::for_plugin(
                plugin_id.clone(),
                FailureCategory::UnknownPlugin,
                "plugin is not registered",
            )
        })?;
        let service = registration
            .service
            .read()
            .unwrap_or_else(|poison| poison.into_inner())
            .clone()
            .ok_or_else(|| {
                PluginError::for_plugin(
                    plugin_id.clone(),
                    FailureCategory::DependencyUnavailable,
                    "plugin is not active",
                )
            })?;
        service.driver.cancel(plugin_id, request_id).await
    }

    pub async fn unregister_plugin(&mut self, plugin_id: &PluginId) -> Result<(), PluginError> {
        let registration = self.plugins.remove(plugin_id).ok_or_else(|| {
            PluginError::for_plugin(
                plugin_id.clone(),
                FailureCategory::UnknownPlugin,
                "plugin is not registered",
            )
        })?;
        self.registration_order.retain(|id| id != plugin_id);
        for capability in registration.manifest.capabilities {
            self.capabilities.remove(&capability);
        }
        registration.view.dispose().await.map_err(|error| {
            PluginError::for_plugin(
                plugin_id.clone(),
                FailureCategory::ShutdownFailed,
                format!("plugin cleanup failed: {error}"),
            )
        })
    }

    pub async fn shutdown(&self) -> Result<(), PluginError> {
        // Rutis closes sibling fibers in reverse registration order. Replacing a
        // provider registers it after its consumers, so retire the graph explicitly.
        // A dropped shutdown waiter must not interrupt the remaining disposals.
        let mut completion = self
            .closing
            .get_or_init(|| {
                let (tx, rx) = watch::channel(None);
                let mut visited = HashSet::new();
                let mut order = Vec::new();
                for id in &self.registration_order {
                    collect_dependency_order(self, id, &mut visited, &mut order, false)
                        .expect("registration order only contains registered plugins");
                }
                let views = order
                    .into_iter()
                    .rev()
                    .map(|id| {
                        let view = self.plugins[&id].view.clone();
                        (id, view)
                    })
                    .collect::<Vec<_>>();
                let ctx = self.ctx.clone();
                self.ctx.handle().spawn(async move {
                    let mut result = Ok(());
                    for (id, view) in views {
                        if let Err(error) = view.dispose().await {
                            if result.is_ok() {
                                result = Err(PluginError::for_plugin(
                                    id,
                                    FailureCategory::ShutdownFailed,
                                    format!("plugin cleanup failed: {error}"),
                                ));
                            }
                        }
                    }
                    let root = CtxHost::shutdown(&ctx).await.map_err(|error| {
                        PluginError::new(
                            None,
                            None,
                            FailureCategory::ShutdownFailed,
                            format!("plugin host cleanup failed: {error}"),
                        )
                    });
                    tx.send_replace(Some(result.and(root)));
                });
                rx
            })
            .clone();
        let completed = completion.wait_for(Option::is_some).await.map_err(|_| {
            PluginError::new(
                None,
                None,
                FailureCategory::ShutdownFailed,
                "runtime stopped before plugin cleanup completed",
            )
        })?;
        completed.clone().expect("completion published")
    }

    fn ensure_go_hub(&mut self) {
        if self.go_hub_view.is_some() {
            return;
        }
        let provider = GoHubProvider {
            driver: self.go_driver.clone(),
        };
        self.go_hub_view = Some(self.ctx.plugin(provider));
    }

    fn check_dependency_cycle(&self, new_manifest: &PluginManifest) -> Result<(), PluginError> {
        let mut graph = self
            .plugins
            .iter()
            .map(|(id, registration)| (id.clone(), registration.manifest.dependencies.clone()))
            .collect::<HashMap<_, _>>();
        graph.insert(
            new_manifest.plugin_id.clone(),
            new_manifest.dependencies.clone(),
        );
        let mut visiting = HashSet::new();
        let mut visited = HashSet::new();
        for id in graph.keys() {
            if has_cycle(id, &graph, &mut visiting, &mut visited) {
                return Err(PluginError::for_plugin(
                    new_manifest.plugin_id.clone(),
                    FailureCategory::DependencyCycle,
                    "plugin dependency graph contains a cycle",
                ));
            }
        }
        Ok(())
    }
}

fn collect_dependency_order(
    host: &PluginHost,
    plugin_id: &PluginId,
    visited: &mut HashSet<PluginId>,
    order: &mut Vec<PluginId>,
    require_all: bool,
) -> Result<(), PluginError> {
    if !visited.insert(plugin_id.clone()) {
        return Ok(());
    }
    let registration = host.plugins.get(plugin_id).ok_or_else(|| {
        PluginError::for_plugin(
            plugin_id.clone(),
            FailureCategory::UnknownPlugin,
            "plugin is not registered",
        )
    })?;
    for dependency in &registration.manifest.dependencies {
        if !host.plugins.contains_key(dependency) {
            if !require_all {
                continue;
            }
            return Err(PluginError::for_plugin(
                plugin_id.clone(),
                FailureCategory::DependencyUnavailable,
                format!("required plugin dependency {dependency} is not registered"),
            ));
        }
        collect_dependency_order(host, dependency, visited, order, require_all)?;
    }
    order.push(plugin_id.clone());
    Ok(())
}

fn has_cycle(
    id: &PluginId,
    graph: &HashMap<PluginId, Vec<PluginId>>,
    visiting: &mut HashSet<PluginId>,
    visited: &mut HashSet<PluginId>,
) -> bool {
    if visited.contains(id) {
        return false;
    }
    if !visiting.insert(id.clone()) {
        return true;
    }
    if let Some(dependencies) = graph.get(id) {
        for dependency in dependencies {
            if graph.contains_key(dependency) && has_cycle(dependency, graph, visiting, visited) {
                return true;
            }
        }
    }
    visiting.remove(id);
    visited.insert(id.clone());
    false
}

struct GoHubService {
    driver: Arc<GoHubDriver>,
}

impl GoHubService {
    fn key() -> Key<Self> {
        Key::named(GO_HUB_SERVICE)
    }
}

// processHub in Go is global. A second Rutis root must never stop the first one's plugins.
static HUB_IN_USE: AtomicBool = AtomicBool::new(false);

struct HubLease;

impl Drop for HubLease {
    fn drop(&mut self) {
        HUB_IN_USE.store(false, Ordering::Release);
    }
}

struct GoHubProvider {
    driver: Arc<GoHubDriver>,
}

impl DynPlugin for GoHubProvider {
    fn name(&self) -> &str {
        "VenireGoHubProvider"
    }

    fn apply<'a>(&'a self, ctx: &'a Ctx) -> BoxFuture<'a, Result<Effect, rutis::Error>> {
        Box::pin(async move {
            if HUB_IN_USE.swap(true, Ordering::AcqRel) {
                return Err(rutis::Error::msg("the process Go Hub already has an owner"));
            }
            let lease = HubLease;
            let cleanup = ctx.effect(move || async move {
                let _lease = lease;
                shutdown_go_hub()
                    .await
                    .map_err(|error| rutis::Error::msg(error.to_string()))
            })?;
            drop(cleanup);
            ctx.provide_at(
                GoHubService::key(),
                Arc::new(GoHubService {
                    driver: self.driver.clone(),
                }),
            )?;
            Ok(Effect::Done)
        })
    }
}

struct RuntimePluginAdapter {
    manifest: PluginManifest,
    native_driver: RustNativeDriver,
    state: Arc<RwLock<RegistrationStatus>>,
    service: Arc<RwLock<Option<Arc<PluginService>>>>,
}

impl DynPlugin for RuntimePluginAdapter {
    fn name(&self) -> &str {
        self.manifest.plugin_id.as_str()
    }

    fn injects(&self) -> Vec<TypeKey> {
        let mut dependencies = self
            .manifest
            .dependencies
            .iter()
            .map(|plugin_id| PluginService::key(plugin_id).erase())
            .collect::<Vec<_>>();
        if self.manifest.runtime == RuntimeKind::Go {
            dependencies.push(GoHubService::key().erase());
        }
        dependencies
    }

    fn validate(&self) -> Result<(), rutis::Error> {
        self.manifest
            .validate()
            .map_err(|error| rutis::Error::msg(error.to_string()))
    }

    fn apply<'a>(&'a self, ctx: &'a Ctx) -> BoxFuture<'a, Result<Effect, rutis::Error>> {
        Box::pin(async move {
            let dependency_keys = self
                .manifest
                .dependencies
                .iter()
                .map(PluginService::key)
                .collect::<Vec<_>>();
            for key in &dependency_keys {
                ctx.require_at(key)
                    .map_err(|error| rutis::Error::msg(error.to_string()))?;
            }

            let driver: Arc<dyn PluginRuntimeDriver> = match self.manifest.runtime {
                RuntimeKind::Rust => Arc::new(self.native_driver.clone()),
                RuntimeKind::Go => {
                    let hub = ctx
                        .require_at(&GoHubService::key())
                        .map_err(|error| rutis::Error::msg(error.to_string()))?;
                    hub.driver.clone()
                }
            };

            let calls = Arc::new(AsyncRwLock::new(()));
            let drain = calls.clone();
            let armed = Arc::new(AtomicBool::new(false));
            let cleanup_armed = armed.clone();
            let cleanup_state = self.state.clone();
            let cleanup_service = self.service.clone();
            let cleanup_driver = driver.clone();
            let cleanup_plugin_id = self.manifest.plugin_id.clone();
            let cleanup = ctx.effect(move || async move {
                *cleanup_service
                    .write()
                    .unwrap_or_else(|poison| poison.into_inner()) = None;
                {
                    let mut state = cleanup_state
                        .write()
                        .unwrap_or_else(|poison| poison.into_inner());
                    if !matches!(
                        &*state,
                        RegistrationStatus::Failed(_) | RegistrationStatus::Disabled
                    ) {
                        *state = RegistrationStatus::Waiting;
                    }
                }
                if cleanup_armed.swap(false, Ordering::AcqRel) {
                    // Rutis has already signalled the generation's cancellation token.
                    let _drained = drain.write().await;
                    cleanup_driver
                        .stop(cleanup_plugin_id)
                        .await
                        .map_err(|error| rutis::Error::msg(error.to_string()))?;
                }
                Ok(())
            })?;
            drop(cleanup);

            // The Go Hub rolls its own failed starts back. Never stop a rejected Go ID.
            armed.store(
                self.manifest.runtime == RuntimeKind::Rust,
                Ordering::Release,
            );
            if let Err(error) = driver.start(self.manifest.clone()).await {
                *self
                    .state
                    .write()
                    .unwrap_or_else(|poison| poison.into_inner()) =
                    RegistrationStatus::Failed(error.clone());
                return Err(rutis::Error::msg(error.to_string()));
            }

            armed.store(true, Ordering::Release);
            let service = Arc::new(PluginService {
                calls,
                manifest: self.manifest.clone(),
                driver,
                lifecycle_cancel: ctx.cancellation_token(),
            });
            ctx.provide_at(
                PluginService::key(&self.manifest.plugin_id),
                service.clone(),
            )?;
            *self
                .service
                .write()
                .unwrap_or_else(|poison| poison.into_inner()) = Some(service);
            *self
                .state
                .write()
                .unwrap_or_else(|poison| poison.into_inner()) = RegistrationStatus::Active;
            Ok(Effect::Done)
        })
    }
}

struct PluginService {
    calls: Arc<AsyncRwLock<()>>,
    manifest: PluginManifest,
    driver: Arc<dyn PluginRuntimeDriver>,
    lifecycle_cancel: CancellationToken,
}

impl PluginService {
    fn key(plugin_id: &PluginId) -> Key<Self> {
        Key::dynamic(plugin_id.as_str())
    }

    async fn invoke(
        &self,
        request: RequestFrame,
        cancellation: CancellationToken,
    ) -> ResponseFrame {
        if !self.manifest.capabilities.contains(&request.capability) {
            return ResponseFrame::failure(
                &request,
                PluginError::for_request(
                    request.plugin_id.clone(),
                    request.request_id.clone(),
                    FailureCategory::UnknownCapability,
                    "plugin did not declare this capability",
                ),
            );
        }
        let permit = self.calls.clone().read_owned().await;
        let operation = self.lifecycle_cancel.child_token();
        if operation.is_cancelled() || cancellation.is_cancelled() {
            return ResponseFrame::failure(
                &request,
                PluginError::for_plugin(
                    request.plugin_id.clone(),
                    FailureCategory::Cancelled,
                    "cancelled before dispatch",
                ),
            );
        }
        // Keep ownership of a started request until the driver has released its ID,
        // even when the caller drops the future during Go's BeginRequest.
        let _cancel_on_drop = operation.clone().drop_guard();
        let driver = self.driver.clone();
        let frame = request.clone();
        let worker = tokio::spawn(async move {
            let _permit = permit;
            let mut call = driver.invoke(frame, operation.clone());
            tokio::select! {
                biased;
                _ = cancellation.cancelled() => {
                    operation.cancel();
                    call.await
                }
                response = &mut call => response,
            }
        });
        let response = match worker.await {
            Ok(response) => response,
            Err(_) => {
                return ResponseFrame::failure(
                    &request,
                    PluginError::for_plugin(
                        request.plugin_id.clone(),
                        FailureCategory::Internal,
                        "driver worker failed",
                    ),
                )
            }
        };
        if let Err(error) = response.validate_for(&request) {
            return ResponseFrame::failure(&request, error);
        }
        response
    }
}
