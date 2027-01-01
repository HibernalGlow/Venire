use std::{
    future::Future,
    pin::Pin,
    sync::{Arc, Mutex, Weak},
    time::{Duration, Instant},
};

use crux_core::{
    App, Core, Request, ResolveError,
    bridge::{BridgeError, EffectId, FfiFormat, JsonFfiFormat},
    effects::{
        EffectRouter, ParkedEffectId, ResolveSink, Routes,
        routes::{Buffer, Parked, Serialized},
    },
};
use tokio::sync::watch;

use crate::{
    app::{VenireApp, VenireEvent, VenireModel, VenireViewModel},
    effect::{
        HostAck, HostOperation, OpaqueHandleRef, OpaqueShellOperation, SerializedVenireEffect,
        VenireEffect,
    },
    revision::{Revisioned, StateError},
};

/// Pluggable Rust-side host effect handler (SQLite persistence, download engine,
/// network sync). Runs in-process inside Rust so heavy I/O never crosses FFI.
pub trait HostEffectHandler: Send + Sync + 'static {
    fn handle(
        &self,
        operation: HostOperation,
    ) -> Pin<Box<dyn Future<Output = HostAck> + Send + '_>>;
}

/// Default no-op handler returning `HostAck::Ok` for every operation.
#[derive(Debug, Default, Clone, Copy)]
pub struct NoopHostHandler;

impl HostEffectHandler for NoopHostHandler {
    fn handle(
        &self,
        _operation: HostOperation,
    ) -> Pin<Box<dyn Future<Output = HostAck> + Send + '_>> {
        Box::pin(async { HostAck::Ok })
    }
}

/// Controls how `HostOperation` effects are handled inside the Rust process.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum HostDispatchMode {
    /// Spawns `HostEffectHandler` on Tokio and resolves back via `ResolveSink`.
    #[default]
    AsyncWorker,
    /// Collects requests in Crux's `Buffer<HostOperation>` route for explicit
    /// in-process `drain_host_buffer()` + `resolve_buffered_host()` handling.
    Buffered,
}

#[derive(Debug, Clone, Copy)]
pub struct RuntimeConfig {
    /// Minimum interval between published `Render` snapshots for high-frequency
    /// progress ticks (ADR-0028 recommends 50–100ms). Terminal/lifecycle events
    /// bypass throttling and publish immediately.
    pub progress_throttle: Duration,
    /// In-process Rust host execution mode (`AsyncWorker` or `Buffered`).
    pub host_mode: HostDispatchMode,
}

impl Default for RuntimeConfig {
    fn default() -> Self {
        Self {
            progress_throttle: Duration::from_millis(75),
            host_mode: HostDispatchMode::AsyncWorker,
        }
    }
}

/// Crux owns the only writable model. The runtime retains a private read handle
/// for preflight validation and lazy projections, including serialized callbacks.
#[derive(Default, Clone)]
pub struct RuntimeModel(Arc<std::sync::RwLock<VenireModel>>);

impl RuntimeModel {
    fn read(&self) -> std::sync::RwLockReadGuard<'_, VenireModel> {
        self.0.read().expect("state model lock poisoned")
    }
}

#[derive(Default)]
pub struct RuntimeApp;

impl App for RuntimeApp {
    type Event = VenireEvent;
    type Model = RuntimeModel;
    type ViewModel = Revisioned<VenireViewModel>;
    type Effect = VenireEffect;

    fn update(
        &self,
        event: VenireEvent,
        model: &mut RuntimeModel,
    ) -> crux_core::Command<VenireEffect, VenireEvent> {
        VenireApp.update(
            event,
            &mut model.0.write().expect("state model lock poisoned"),
        )
    }

    fn view(&self, model: &RuntimeModel) -> Self::ViewModel {
        VenireApp.view(&model.read())
    }
}

/// Crux 0.20 `EffectRouter` route set for Venire:
/// - `host_buffer` (`Buffer`): in-process Rust host effect collection (zero FFI)
/// - `parked_opaque` (`Parked`): non-serializable opaque handles (`ParkedEffectId`)
/// - `serialized` (`Serialized`): reserved FFI serialization lane for Flutter/CMP/Web
pub struct VenireRoutes<
    Format: FfiFormat = JsonFfiFormat,
    A: App<Model: Send + Sync> + Send + Sync + 'static = VenireApp,
> {
    router: Weak<EffectRouter<A, Self>>,
    pub host_buffer: Arc<Buffer<HostOperation>>,
    pub parked_opaque: Arc<Parked<A, Self, OpaqueShellOperation>>,
    pub serialized: Arc<Serialized<A, Self, Format>>,
}

impl<Format: FfiFormat, A: App<Model: Send + Sync> + Send + Sync + 'static> Clone
    for VenireRoutes<Format, A>
{
    fn clone(&self) -> Self {
        Self {
            router: self.router.clone(),
            host_buffer: self.host_buffer.clone(),
            parked_opaque: self.parked_opaque.clone(),
            serialized: self.serialized.clone(),
        }
    }
}

impl<Format: FfiFormat, A: App<Model: Send + Sync> + Send + Sync + 'static> Routes<A>
    for VenireRoutes<Format, A>
{
    fn new(router: Weak<EffectRouter<A, Self>>) -> Self {
        Self {
            router: router.clone(),
            host_buffer: Arc::new(Buffer::default()),
            parked_opaque: Arc::new(Parked::new(router.clone())),
            serialized: Arc::new(Serialized::new(router)),
        }
    }
}

/// Parked opaque effect awaiting resolution via `resolve_parked()`.
pub struct ParkedOpaqueEffect {
    pub id: ParkedEffectId<Option<OpaqueHandleRef>>,
    pub operation: OpaqueShellOperation,
}

struct RuntimeCoordinator {
    last_render_published_at: Option<Instant>,
    has_deferred_render: bool,
    throttlable_context: bool,
    parked_queue: Vec<ParkedOpaqueEffect>,
    serialized_queue: Vec<Vec<u8>>,
}

impl RuntimeCoordinator {
    fn new() -> Self {
        Self {
            last_render_published_at: None,
            has_deferred_render: false,
            throttlable_context: false,
            parked_queue: Vec::new(),
            serialized_queue: Vec::new(),
        }
    }
}

/// Framework-agnostic Rust state host powered by Crux 0.20 `EffectRouter`.
///
/// - **Buffer / Async `ResolveSink` lane**: processes `HostOperation` entirely
///   inside Rust without crossing Flutter/Kotlin FFI boundaries.
/// - **Parked lane**: reserves opaque handle exchange (`OpaqueShellOperation`).
/// - **Serialized lane**: reserves standard Crux FFI byte-bridge for future
///   official Crux Flutter support or custom CMP/Web shells.
pub struct VenireStateRuntime<Format: FfiFormat = JsonFfiFormat> {
    router: Arc<EffectRouter<RuntimeApp, VenireRoutes<Format, RuntimeApp>>>,

    model: RuntimeModel,
    // Serialize validation and dispatch across cloned runtimes. The effect
    // callback never acquires this lock synchronously.
    dispatch_gate: Arc<Mutex<()>>,
    coordinator: Arc<Mutex<RuntimeCoordinator>>,
    tx: watch::Sender<Revisioned<VenireViewModel>>,
}

impl<Format: FfiFormat> Clone for VenireStateRuntime<Format> {
    fn clone(&self) -> Self {
        Self {
            router: self.router.clone(),

            model: self.model.clone(),
            dispatch_gate: self.dispatch_gate.clone(),
            coordinator: self.coordinator.clone(),
            tx: self.tx.clone(),
        }
    }
}

impl VenireStateRuntime<JsonFfiFormat> {
    pub fn new(handler: Arc<dyn HostEffectHandler>, config: RuntimeConfig) -> Self {
        Self::with_format(handler, config)
    }

    pub fn with_noop_handler() -> Self {
        Self::new(Arc::new(NoopHostHandler), RuntimeConfig::default())
    }

    pub fn buffered() -> Self {
        Self::new(
            Arc::new(NoopHostHandler),
            RuntimeConfig {
                progress_throttle: Duration::ZERO,
                host_mode: HostDispatchMode::Buffered,
            },
        )
    }
}

impl<Format: FfiFormat> VenireStateRuntime<Format> {
    pub fn with_format(handler: Arc<dyn HostEffectHandler>, config: RuntimeConfig) -> Self {
        let model = RuntimeModel::default();
        let core = Core::new_with(RuntimeApp, model.clone());
        let dispatch_gate = Arc::new(Mutex::new(()));
        let gate_for_router = dispatch_gate.clone();
        let initial_view = core.view();
        let (tx, _rx) = watch::channel(initial_view);
        let coordinator = Arc::new(Mutex::new(RuntimeCoordinator::new()));

        let coord_for_router = coordinator.clone();
        let tx_for_router = tx.clone();

        let router = EffectRouter::new(core, move |routes: VenireRoutes<Format, RuntimeApp>| {
            let routes_ref = routes.clone();
            let handler = handler.clone();
            let coord = coord_for_router.clone();
            let tx = tx_for_router.clone();
            let gate = gate_for_router.clone();
            let throttle = config.progress_throttle;
            let host_mode = config.host_mode;

            move |effect: VenireEffect| match effect {
                VenireEffect::Render(_) => {
                    let now = Instant::now();
                    let snapshot = {
                        let mut guard = coord.lock().expect("coordinator lock poisoned");
                        let should_throttle = guard.throttlable_context
                            && !throttle.is_zero()
                            && guard
                                .last_render_published_at
                                .is_some_and(|last| now.duration_since(last) < throttle);

                        if should_throttle {
                            guard.has_deferred_render = true;
                            None
                        } else {
                            guard.has_deferred_render = false;
                            guard.last_render_published_at = Some(now);
                            if tx.receiver_count() == 0 {
                                None
                            } else {
                                routes_ref.router.upgrade().map(|r| r.view())
                            }
                        }
                    };
                    if let Some(view) = snapshot {
                        let _ = tx.send(view);
                    }
                }

                VenireEffect::Host(mut req) => match host_mode {
                    HostDispatchMode::Buffered => {
                        routes_ref.host_buffer.push(req);
                    }
                    HostDispatchMode::AsyncWorker => {
                        let op = req.operation.clone();
                        let handler = handler.clone();
                        let gate = gate.clone();
                        let weak_router = routes_ref.router.clone();
                        tokio::spawn(async move {
                            let ack = handler.handle(op).await;
                            let _gate = gate.lock().expect("dispatch gate poisoned");
                            if let Some(router) = weak_router.upgrade() {
                                let _ = router.resolve_request(&mut req, ack);
                            }
                        });
                    }
                },

                VenireEffect::OpaqueShell(req) => {
                    let (id, operation) = routes_ref.parked_opaque.park(req);
                    coord
                        .lock()
                        .expect("coordinator lock poisoned")
                        .parked_queue
                        .push(ParkedOpaqueEffect { id, operation });
                }

                VenireEffect::ShellBridge(req) => {
                    let serialized_eff = SerializedVenireEffect::ShellBridge(req);
                    if let Ok(bytes) = routes_ref.serialized.serialize(serialized_eff) {
                        coord
                            .lock()
                            .expect("coordinator lock poisoned")
                            .serialized_queue
                            .push(bytes);
                    }
                }
            }
        });

        Self {
            router,
            model,
            dispatch_gate,
            coordinator,
            tx,
        }
    }

    /// Exposes the underlying Crux `EffectRouter`.
    pub fn router(&self) -> &Arc<EffectRouter<RuntimeApp, VenireRoutes<Format, RuntimeApp>>> {
        &self.router
    }

    /// Returns a `tokio::sync::watch::Receiver` streaming `Revisioned<VenireViewModel>`.
    pub fn subscribe(&self) -> watch::Receiver<Revisioned<VenireViewModel>> {
        let _gate = self.dispatch_gate.lock().expect("dispatch gate poisoned");
        if self.tx.receiver_count() == 0 {
            self.tx.send_replace(self.view());
        }
        self.tx.subscribe()
    }

    /// Returns the latest `Revisioned<VenireViewModel>` synchronously.
    pub fn view(&self) -> Revisioned<VenireViewModel> {
        self.router.view()
    }

    pub fn revision(&self) -> u64 {
        self.model.read().revision()
    }

    /// Project only domains touched after this global cursor under one read lock.
    pub fn delta_since(&self, since: u64) -> Revisioned<crate::app::ViewDelta> {
        self.model.read().delta_since(since)
    }

    /// Read a single projection by its stable snapshot key, including revision zero.
    pub fn view_domain(&self, key: &str) -> Revisioned<crate::app::ViewDelta> {
        self.model.read().project_where(|field, _| field == key)
    }

    /// Read a single launch descriptor on mount. Never include plugin action
    /// payloads in global snapshots or send gallery data with focus changes.
    pub fn rossi_page_route(&self, id: &str) -> Option<crate::domain::rossi_pages::Destination> {
        self.model.read().rossi_pages.route(id).cloned()
    }

    /// Read the reaction + rating + Keep state for one artwork or artist without
    /// bloating the global `VenireViewModel` snapshot.
    pub fn reaction_subject_state(
        &self,
        subject: crate::domain::reactions::ReactionSubject,
        subject_key: &str,
    ) -> crate::domain::reactions::SubjectReactionState {
        self.model
            .read()
            .reactions
            .subject_state(subject, subject_key)
    }

    /// Validates and dispatches an event into Crux `EffectRouter`.
    ///
    /// - Returns `Err(StateError)` if the event violates domain invariants,
    ///   leaving `Model` and `revision` completely untouched.
    /// - Returns `Ok(revision)` with the current monotonic revision on success.
    pub fn dispatch(&self, event: VenireEvent) -> Result<u64, StateError> {
        let _gate = self.dispatch_gate.lock().expect("dispatch gate poisoned");
        VenireApp::validate_event(&self.model.read(), &event)?;
        self.coordinator
            .lock()
            .expect("coordinator lock poisoned")
            .throttlable_context = event.is_throttlable_progress();

        self.router.update(event);

        {
            let mut guard = self.coordinator.lock().expect("coordinator lock poisoned");
            guard.throttlable_context = false;
        }

        Ok(self.revision())
    }

    /// Forces publishing any pending throttled `Render` snapshot immediately.
    pub fn flush_deferred_render(&self) -> bool {
        let _gate = self.dispatch_gate.lock().expect("dispatch gate poisoned");
        let snapshot = {
            let mut guard = self.coordinator.lock().expect("coordinator lock poisoned");
            if !guard.has_deferred_render {
                return false;
            }
            guard.has_deferred_render = false;
            guard.last_render_published_at = Some(Instant::now());
            self.router.view()
        };
        let _ = self.tx.send(snapshot);
        true
    }

    /// Drains all in-process `HostOperation` requests from Crux's `Buffer` lane.
    pub fn drain_host_buffer(&self) -> Vec<Request<HostOperation>> {
        self.router.routes.host_buffer.drain()
    }

    /// Resolves a buffered `HostOperation` inside Rust via `EffectRouter::resolve_request`.
    pub fn resolve_buffered_host(
        &self,
        request: &mut Request<HostOperation>,
        ack: HostAck,
    ) -> Result<(), ResolveError> {
        let _gate = self.dispatch_gate.lock().expect("dispatch gate poisoned");
        self.router.resolve_request(request, ack)
    }

    /// Drains parked opaque requests from the `Parked` lane.
    pub fn drain_parked_effects(&self) -> Vec<ParkedOpaqueEffect> {
        std::mem::take(
            &mut self
                .coordinator
                .lock()
                .expect("coordinator lock poisoned")
                .parked_queue,
        )
    }

    /// Resolves a parked opaque effect by `ParkedEffectId` without serialization.
    pub fn resolve_parked(
        &self,
        id: ParkedEffectId<Option<OpaqueHandleRef>>,
        _surface_key: String,
        handle: Option<OpaqueHandleRef>,
    ) -> Result<(), ResolveError> {
        let _gate = self.dispatch_gate.lock().expect("dispatch gate poisoned");
        self.router.routes.parked_opaque.resolve(id, handle)
    }

    /// Drains serialized FFI request payloads queued on the `Serialized` lane.
    pub fn drain_serialized_effects(&self) -> Vec<Vec<u8>> {
        std::mem::take(
            &mut self
                .coordinator
                .lock()
                .expect("coordinator lock poisoned")
                .serialized_queue,
        )
    }

    /// Dispatches a serialized `VenireEvent` arriving over the `Serialized` FFI lane.
    pub fn update_serialized<'a>(&self, event_bytes: &'a [u8]) -> Result<(), BridgeError<Format>>
    where
        VenireEvent: serde::Deserialize<'a>,
    {
        let _gate = self.dispatch_gate.lock().expect("dispatch gate poisoned");
        self.router.routes.serialized.update(event_bytes)
    }

    /// Resolves a serialized effect arriving back over the `Serialized` FFI lane.
    pub fn resolve_serialized(
        &self,
        id: EffectId,
        response_bytes: &[u8],
    ) -> Result<(), BridgeError<Format>> {
        let _gate = self.dispatch_gate.lock().expect("dispatch gate poisoned");
        self.router.routes.serialized.resolve(id, response_bytes)
    }

    /// Serializes the current `Revisioned<VenireViewModel>` via the `Serialized` lane.
    pub fn view_serialized(&self) -> Result<Vec<u8>, BridgeError<Format>> {
        self.router.routes.serialized.view()
    }
}
