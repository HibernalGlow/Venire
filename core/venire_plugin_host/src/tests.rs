use crate::{
    Capability, FailureCategory, NativePlugin, PluginError, PluginHost, PluginId, PluginManifest,
    RegistrationStatus, RequestFrame, RuntimeKind, RustNativeDriver, PROTOCOL_VERSION,
};
use serde_json::{json, Value};
use std::sync::{Arc, Mutex};
use tokio::{
    runtime::Handle,
    sync::Notify,
    time::{sleep, timeout, Duration},
};
use tokio_util::sync::CancellationToken;

#[derive(Default)]
struct Fixture {
    events: Arc<Mutex<Vec<String>>>,
    start_failure: bool,
    block_invocations: bool,
    invocation_started: Arc<Notify>,
}

impl Fixture {
    fn events(&self) -> Vec<String> {
        self.events.lock().unwrap().clone()
    }
}

impl NativePlugin for Fixture {
    fn start(
        &self,
        manifest: PluginManifest,
    ) -> crate::driver::PluginFuture<Result<(), PluginError>> {
        let events = self.events.clone();
        let failure = self.start_failure;
        Box::pin(async move {
            events
                .lock()
                .unwrap()
                .push(format!("start:{}", manifest.plugin_id));
            if failure {
                Err(PluginError::for_plugin(
                    manifest.plugin_id,
                    FailureCategory::StartFailed,
                    "fixture startup failure",
                ))
            } else {
                Ok(())
            }
        })
    }

    fn invoke(
        &self,
        request: RequestFrame,
        cancellation: CancellationToken,
    ) -> crate::driver::PluginFuture<Result<(Value, Vec<crate::EventFrame>), PluginError>> {
        let events = self.events.clone();
        let started = self.invocation_started.clone();
        let block = self.block_invocations;
        Box::pin(async move {
            started.notify_one();
            events
                .lock()
                .unwrap()
                .push(format!("invoke:{}", request.plugin_id));
            if block {
                cancellation.cancelled().await;
                return Err(PluginError::for_request(
                    request.plugin_id,
                    request.request_id,
                    FailureCategory::Cancelled,
                    "fixture invocation cancelled",
                ));
            }
            Ok((request.payload, Vec::new()))
        })
    }

    fn stop(&self, plugin_id: PluginId) -> crate::driver::PluginFuture<Result<(), PluginError>> {
        let events = self.events.clone();
        Box::pin(async move {
            events.lock().unwrap().push(format!("stop:{plugin_id}"));
            Ok(())
        })
    }
}

fn manifest(plugin: &str, capability: &str, runtime: RuntimeKind) -> PluginManifest {
    let mut value = PluginManifest::new(PluginId::parse(plugin).unwrap(), runtime);
    value
        .capabilities
        .push(Capability::parse(capability).unwrap());
    value
}

fn request(plugin: &str, capability: &str, request_id: &str) -> RequestFrame {
    RequestFrame {
        protocol_version: PROTOCOL_VERSION,
        request_id: request_id.to_owned(),
        plugin_id: PluginId::parse(plugin).unwrap(),
        capability: Capability::parse(capability).unwrap(),
        payload: json!({"value": 7}),
    }
}

#[test]
fn manifest_and_frame_round_trip_and_reject_invalid_input() {
    let value = manifest("demo.roundtrip", "demo.echo", RuntimeKind::Rust);
    let encoded = serde_json::to_vec(&value).unwrap();
    let decoded: PluginManifest = serde_json::from_slice(&encoded).unwrap();
    assert_eq!(decoded, value);

    let frame = request("demo.roundtrip", "demo.echo", "request-1");
    frame.validate().unwrap();
    let encoded = serde_json::to_vec(&frame).unwrap();
    let decoded: RequestFrame = serde_json::from_slice(&encoded).unwrap();
    assert_eq!(decoded, frame);

    assert!(PluginId::parse("invalid/id").is_err());
    let mut invalid = frame.clone();
    invalid.protocol_version += 1;
    assert_eq!(
        invalid.validate().unwrap_err().category,
        FailureCategory::UnsupportedVersion
    );
    let mut oversized = frame;
    oversized.payload = Value::String("x".repeat(crate::MAX_FRAME_BYTES));
    assert_eq!(
        oversized.validate().unwrap_err().category,
        FailureCategory::FrameTooLarge
    );
}

#[tokio::test]
async fn rust_plugin_registers_invokes_and_cleans_up() {
    let plugin_id = PluginId::parse("demo.echo").unwrap();
    let implementation = Arc::new(Fixture::default());
    let driver = RustNativeDriver::default();
    driver
        .register(plugin_id.clone(), implementation.clone())
        .unwrap();
    let mut host = PluginHost::new(Handle::current(), driver);
    host.register_plugin(manifest("demo.echo", "demo.echo", RuntimeKind::Rust))
        .unwrap();
    host.wait_for_plugin(&plugin_id).await.unwrap();
    assert_eq!(
        host.registration_status(&plugin_id),
        Some(RegistrationStatus::Active)
    );

    let frame = request("demo.echo", "demo.echo", "request-1");
    let response = host.invoke(frame.clone(), CancellationToken::new()).await;
    response.validate_for(&frame).unwrap();
    assert_eq!(response.result, Some(json!({"value": 7})));

    host.shutdown().await.unwrap();
    assert!(implementation
        .events()
        .contains(&"stop:demo.echo".to_owned()));
}

#[tokio::test]
async fn dependency_waits_for_registered_service_then_becomes_active() {
    let dependency_id = PluginId::parse("demo.dependency").unwrap();
    let consumer_id = PluginId::parse("demo.consumer").unwrap();
    let driver = RustNativeDriver::default();
    driver
        .register(dependency_id.clone(), Arc::new(Fixture::default()))
        .unwrap();
    driver
        .register(consumer_id.clone(), Arc::new(Fixture::default()))
        .unwrap();
    let mut host = PluginHost::new(Handle::current(), driver);

    let mut consumer = manifest("demo.consumer", "demo.consume", RuntimeKind::Rust);
    consumer.dependencies.push(dependency_id.clone());
    host.register_plugin(consumer).unwrap();
    assert_eq!(
        host.wait_for_plugin(&consumer_id)
            .await
            .unwrap_err()
            .category,
        FailureCategory::DependencyUnavailable
    );
    assert_eq!(
        host.registration_status(&consumer_id),
        Some(RegistrationStatus::Waiting)
    );

    host.register_plugin(manifest(
        "demo.dependency",
        "demo.dependency",
        RuntimeKind::Rust,
    ))
    .unwrap();
    host.wait_for_plugin(&dependency_id).await.unwrap();
    host.wait_for_plugin(&consumer_id).await.unwrap();
    assert_eq!(
        host.registration_status(&consumer_id),
        Some(RegistrationStatus::Active)
    );
    host.shutdown().await.unwrap();
}

#[tokio::test]
async fn dependent_plugin_restarts_after_its_provider_is_replaced() {
    let dependency_id = PluginId::parse("demo.restart_dependency").unwrap();
    let consumer_id = PluginId::parse("demo.restart_consumer").unwrap();
    let dependency = Arc::new(Fixture::default());
    let consumer = Arc::new(Fixture::default());
    let driver = RustNativeDriver::default();
    driver
        .register(dependency_id.clone(), dependency.clone())
        .unwrap();
    driver
        .register(consumer_id.clone(), consumer.clone())
        .unwrap();
    let mut host = PluginHost::new(Handle::current(), driver);

    host.register_plugin(manifest(
        "demo.restart_dependency",
        "demo.restart_dependency",
        RuntimeKind::Rust,
    ))
    .unwrap();
    host.wait_for_plugin(&dependency_id).await.unwrap();
    let mut consumer_manifest = manifest(
        "demo.restart_consumer",
        "demo.restart_consumer",
        RuntimeKind::Rust,
    );
    consumer_manifest.dependencies.push(dependency_id.clone());
    host.register_plugin(consumer_manifest).unwrap();
    host.wait_for_plugin(&consumer_id).await.unwrap();

    host.unregister_plugin(&dependency_id).await.unwrap();
    for _ in 0..40 {
        if consumer
            .events()
            .iter()
            .any(|event| event == "stop:demo.restart_consumer")
        {
            break;
        }
        sleep(Duration::from_millis(5)).await;
    }
    assert!(consumer
        .events()
        .iter()
        .any(|event| event == "stop:demo.restart_consumer"));

    host.register_plugin(manifest(
        "demo.restart_dependency",
        "demo.restart_dependency",
        RuntimeKind::Rust,
    ))
    .unwrap();
    host.wait_for_plugin(&dependency_id).await.unwrap();
    host.wait_for_plugin(&consumer_id).await.unwrap();
    assert_eq!(
        consumer
            .events()
            .iter()
            .filter(|event| event.as_str() == "start:demo.restart_consumer")
            .count(),
        2
    );
    host.shutdown().await.unwrap();
}

#[tokio::test]
async fn failed_startup_is_reported_and_rolled_back() {
    let plugin_id = PluginId::parse("demo.fail").unwrap();
    let implementation = Arc::new(Fixture {
        start_failure: true,
        ..Fixture::default()
    });
    let driver = RustNativeDriver::default();
    driver
        .register(plugin_id.clone(), implementation.clone())
        .unwrap();
    let mut host = PluginHost::new(Handle::current(), driver);
    host.register_plugin(manifest("demo.fail", "demo.fail", RuntimeKind::Rust))
        .unwrap();

    assert!(host.wait_for_plugin(&plugin_id).await.is_err());
    assert!(matches!(
        host.registration_status(&plugin_id),
        Some(RegistrationStatus::Failed(_))
    ));
    for _ in 0..20 {
        if implementation
            .events()
            .iter()
            .any(|event| event == "stop:demo.fail")
        {
            break;
        }
        sleep(Duration::from_millis(5)).await;
    }
    assert!(implementation
        .events()
        .iter()
        .any(|event| event == "stop:demo.fail"));
    host.shutdown().await.unwrap();
}

#[tokio::test]
async fn cancellation_reaches_an_in_flight_rust_call() {
    let plugin_id = PluginId::parse("demo.blocking").unwrap();
    let implementation = Arc::new(Fixture {
        block_invocations: true,
        ..Fixture::default()
    });
    let driver = RustNativeDriver::default();
    driver
        .register(plugin_id.clone(), implementation.clone())
        .unwrap();
    let mut host = PluginHost::new(Handle::current(), driver);
    host.register_plugin(manifest(
        "demo.blocking",
        "demo.blocking",
        RuntimeKind::Rust,
    ))
    .unwrap();
    host.wait_for_plugin(&plugin_id).await.unwrap();

    let frame = request("demo.blocking", "demo.blocking", "request-cancel");
    let invoke = host.invoke(frame, CancellationToken::new());
    tokio::pin!(invoke);
    tokio::select! {
        _ = implementation.invocation_started.notified() => {},
        _ = &mut invoke => panic!("blocked invocation unexpectedly completed"),
    }
    host.cancel(plugin_id, "request-cancel".to_owned())
        .await
        .unwrap();
    let response = invoke.await;
    assert_eq!(response.error.unwrap().category, FailureCategory::Cancelled);
    host.shutdown().await.unwrap();
}

#[tokio::test]
async fn shutdown_cleans_plugins_in_reverse_registration_order() {
    let events = Arc::new(Mutex::new(Vec::new()));
    let first = Arc::new(Fixture {
        events: events.clone(),
        ..Fixture::default()
    });
    let second = Arc::new(Fixture {
        events: events.clone(),
        ..Fixture::default()
    });
    let driver = RustNativeDriver::default();
    driver
        .register(PluginId::parse("demo.first").unwrap(), first)
        .unwrap();
    driver
        .register(PluginId::parse("demo.second").unwrap(), second)
        .unwrap();
    let mut host = PluginHost::new(Handle::current(), driver);
    host.register_plugin(manifest("demo.first", "demo.first", RuntimeKind::Rust))
        .unwrap();
    host.wait_for_plugin(&PluginId::parse("demo.first").unwrap())
        .await
        .unwrap();
    host.register_plugin(manifest("demo.second", "demo.second", RuntimeKind::Rust))
        .unwrap();
    host.wait_for_plugin(&PluginId::parse("demo.second").unwrap())
        .await
        .unwrap();
    host.shutdown().await.unwrap();

    let events = events.lock().unwrap();
    let stops = events
        .iter()
        .filter(|event| event.starts_with("stop:"))
        .cloned()
        .collect::<Vec<_>>();
    assert_eq!(stops, ["stop:demo.second", "stop:demo.first"]);
}

#[cfg(not(go_hub_available))]
#[tokio::test]
async fn suspended_go_hub_does_not_register_a_plugin() {
    let mut host = PluginHost::new(Handle::current(), RustNativeDriver::default());
    let plugin = manifest("demo.echo", "demo.echo", RuntimeKind::Go);
    let id = plugin.plugin_id.clone();
    assert_eq!(
        host.register_plugin(plugin).unwrap_err().category,
        FailureCategory::DriverUnavailable
    );
    assert_eq!(host.registration_status(&id), None);
    host.shutdown().await.unwrap();
}

#[cfg(go_hub_available)]
#[tokio::test]
async fn one_go_hub_runs_two_plugin_adapters_with_dependency_and_shutdown() {
    use crate::{
        contract::{HubResponse, RequestControlFrame},
        ffi::{call, EntryPoint},
    };
    let native = RustNativeDriver::default();
    let observer = Arc::new(Fixture::default());
    let mut consumer = manifest("demo.observer", "demo.observe", RuntimeKind::Rust);
    let observer_id = consumer.plugin_id.clone();
    native
        .register(observer_id.clone(), observer.clone())
        .unwrap();
    consumer
        .dependencies
        .push(PluginId::parse("demo.counter").unwrap());
    let mut host = PluginHost::new(Handle::current(), native);
    host.register_plugin(consumer).unwrap();
    host.register_plugin(manifest("demo.echo", "demo.echo", RuntimeKind::Go))
        .unwrap();
    let echo_id = PluginId::parse("demo.echo").unwrap();
    host.wait_for_plugin(&echo_id).await.unwrap();

    let mut counter = manifest("demo.counter", "demo.count", RuntimeKind::Go);
    counter.dependencies.push(echo_id.clone());
    host.register_plugin(counter).unwrap();
    let counter_id = PluginId::parse("demo.counter").unwrap();
    host.wait_for_plugin(&counter_id).await.unwrap();
    host.wait_for_plugin(&echo_id).await.unwrap();
    assert_eq!(
        host.registration_status(&echo_id),
        Some(RegistrationStatus::Active)
    );
    assert_eq!(
        host.registration_status(&counter_id),
        Some(RegistrationStatus::Active)
    );

    host.wait_for_plugin(&observer_id).await.unwrap();

    // A second root must fail without tearing down the process-wide Go registry.
    let mut other = PluginHost::new(Handle::current(), RustNativeDriver::default());
    other
        .register_plugin(manifest("demo.echo", "demo.echo", RuntimeKind::Go))
        .unwrap();
    assert!(other.wait_for_plugin(&echo_id).await.is_err());
    other.shutdown().await.unwrap();

    let mut echo = request("demo.echo", "demo.echo", "bridge");
    let response = host.invoke(echo.clone(), CancellationToken::new()).await;
    assert_eq!(response.result, Some(echo.payload.clone()));
    assert_eq!(response.events.len(), 1);
    assert_eq!(response.events[0].name, "demo.echo.completed");
    assert_eq!(response.events[0].payload, echo.payload);
    echo.payload = Value::Null;
    let response = host.invoke(echo.clone(), CancellationToken::new()).await;
    assert_eq!(response.result, Some(Value::Null));

    // Drive the real C ABI between reservation and dispatch to remove timing races.
    let control = RequestControlFrame {
        protocol_version: PROTOCOL_VERSION,
        plugin_id: echo_id.clone(),
        request_id: echo.request_id.clone(),
    };
    for entry in [EntryPoint::BeginRequest, EntryPoint::Cancel] {
        let reply: HubResponse = call(entry, &control).await.unwrap();
        assert_eq!(reply.error, None);
    }
    let reply: HubResponse = call(EntryPoint::Request, &echo).await.unwrap();
    assert_eq!(reply.error.unwrap().category, FailureCategory::Cancelled);
    assert_eq!(reply.request_id.as_ref(), Some(&echo.request_id));

    echo.payload = Value::String("x".repeat(crate::MAX_FRAME_BYTES / 2));
    let error = host
        .invoke(echo, CancellationToken::new())
        .await
        .error
        .unwrap();
    assert_eq!(error.category, FailureCategory::FrameTooLarge);
    assert_eq!(error.request_id.as_deref(), Some("bridge"));

    let frame = request("demo.counter", "demo.count", "go-request-1");
    let response = host.invoke(frame, CancellationToken::new()).await;
    assert!(
        response.error.is_none(),
        "Go Hub request failed: {:?}",
        response.error
    );
    assert_eq!(response.result, Some(json!({"count": 1})));
    let mut native_request = request("demo.observer", "demo.observe", "observe");
    native_request.payload = response.result.unwrap();
    let response = host.invoke(native_request, CancellationToken::new()).await;
    assert_eq!(response.result, Some(json!({"count":1})));
    host.unregister_plugin(&echo_id).await.unwrap();
    assert_eq!(
        host.registration_status(&counter_id),
        Some(RegistrationStatus::Waiting)
    );
    assert_eq!(observer.events().last().unwrap(), "stop:demo.observer");
    host.register_plugin(manifest("demo.echo", "demo.echo", RuntimeKind::Go))
        .unwrap();
    host.wait_for_plugin(&observer_id).await.unwrap();
    let response = host
        .invoke(
            request("demo.counter", "demo.count", "after-restart"),
            CancellationToken::new(),
        )
        .await;
    assert_eq!(response.result, Some(json!({"count":1})));
    host.shutdown().await.unwrap();
    host.shutdown().await.unwrap();
    assert_eq!(
        *host.go_driver.stopped.lock().unwrap(),
        [counter_id.clone(), echo_id.clone(), counter_id, echo_id,]
    );
}

#[test]
fn wire_contract_rejects_bad_identities_and_round_trips_permissions_errors_and_null() {
    let mut m = manifest("example.one", "example.ping", RuntimeKind::Rust);
    m.permissions.insert(crate::PluginPermission::Network);
    let mut encoded = serde_json::to_value(&m).unwrap();
    assert_eq!(
        serde_json::from_value::<PluginManifest>(encoded.clone()).unwrap(),
        m
    );
    encoded["plugin_id"] = json!("bad/id");
    assert!(serde_json::from_value::<PluginManifest>(encoded).is_err());
    let mut frame = request("example.one", "example.ping", "id");
    let mut json = serde_json::to_value(&frame).unwrap();
    json["capability"] = json!(".invalid");
    assert!(serde_json::from_value::<RequestFrame>(json).is_err());
    let err = PluginError::for_plugin(
        frame.plugin_id.clone(),
        FailureCategory::InvokeFailed,
        "fail",
    );
    for response in [
        crate::ResponseFrame::failure(&frame, err),
        crate::ResponseFrame::success(&frame, Value::Null, vec![]),
    ] {
        let decoded: crate::ResponseFrame =
            serde_json::from_slice(&serde_json::to_vec(&response).unwrap()).unwrap();
        decoded.validate_for(&frame).unwrap();
        assert_eq!(response, decoded);
    }
    frame.request_id = "bad id".to_owned();
    assert_eq!(
        frame.validate().unwrap_err().category,
        FailureCategory::InvalidFrame
    );
}

#[tokio::test]
async fn dropped_call_drains_before_unload_and_does_not_reserve_its_id_after_restart() {
    let plugin = Arc::new(Fixture {
        block_invocations: true,
        ..Default::default()
    });
    let native = RustNativeDriver::default();
    let manifest = manifest("demo.block", "demo.block", RuntimeKind::Rust);
    let id = manifest.plugin_id.clone();
    native.register(id.clone(), plugin.clone()).unwrap();
    let mut host = PluginHost::new(Handle::current(), native);
    timeout(Duration::from_secs(3), async {
        for _ in 0..2 {
            host.register_plugin(manifest.clone()).unwrap();
            host.wait_for_plugin(&id).await.unwrap();
            {
                let call = host.invoke(
                    request("demo.block", "demo.block", "reused"),
                    CancellationToken::new(),
                );
                tokio::pin!(call);
                tokio::select! {
                    _ = plugin.invocation_started.notified()=>{},
                    reply = &mut call => panic!("unexpected response {reply:?}"),
                }
            }
            host.unregister_plugin(&id).await.unwrap();
        }
        host.shutdown().await.unwrap();
    })
    .await
    .unwrap();
    assert_eq!(
        plugin
            .events()
            .iter()
            .filter(|e| e.starts_with("stop:"))
            .count(),
        2
    );
}

#[tokio::test]
async fn bad_manifest_and_failed_start_leave_unrelated_plugins_available() {
    let driver = RustNativeDriver::default();
    let good = manifest("demo.good", "demo.good", RuntimeKind::Rust);
    let bad = manifest("demo.bad", "demo.bad", RuntimeKind::Rust);
    driver
        .register(good.plugin_id.clone(), Arc::new(Fixture::default()))
        .unwrap();
    let mut host = PluginHost::new(Handle::current(), driver);
    host.register_plugin(good.clone()).unwrap();
    host.wait_for_plugin(&good.plugin_id).await.unwrap();
    assert_eq!(
        host.register_plugin(good).unwrap_err().category,
        FailureCategory::DuplicatePlugin
    );
    assert_eq!(
        host.register_plugin(manifest("demo.dup", "demo.good", RuntimeKind::Rust))
            .unwrap_err()
            .category,
        FailureCategory::DuplicateCapability
    );
    host.register_plugin(bad.clone()).unwrap();
    assert_eq!(
        host.wait_for_plugin(&bad.plugin_id)
            .await
            .unwrap_err()
            .category,
        FailureCategory::DriverUnavailable
    );
    let failed = host
        .invoke(
            request("demo.bad", "demo.bad", "failed"),
            CancellationToken::new(),
        )
        .await;
    assert_eq!(
        failed.error.unwrap().category,
        FailureCategory::DriverUnavailable
    );
    let ok = host
        .invoke(
            request("demo.good", "demo.good", "ok"),
            CancellationToken::new(),
        )
        .await;
    assert!(ok.error.is_none());
    host.shutdown().await.unwrap();
}

#[tokio::test]
async fn permission_check_enforces_default_deny_and_allows_declared_permissions() {
    use crate::PluginPermission;

    let plugin_id = PluginId::parse("demo.perm").unwrap();
    let implementation = Arc::new(Fixture::default());
    let driver = RustNativeDriver::default();
    driver
        .register(plugin_id.clone(), implementation.clone())
        .unwrap();
    let mut host = PluginHost::new(Handle::current(), driver);

    let mut perm_manifest = manifest("demo.perm", "demo.fetch", RuntimeKind::Rust);
    perm_manifest.permissions.insert(PluginPermission::Network);
    host.register_plugin(perm_manifest).unwrap();
    host.wait_for_plugin(&plugin_id).await.unwrap();

    // Missing FilesystemWrite must be denied before reaching the driver.
    let denied = host
        .invoke_with_permissions(
            request("demo.perm", "demo.fetch", "req-denied"),
            &[PluginPermission::Network, PluginPermission::FilesystemWrite],
            CancellationToken::new(),
        )
        .await;
    assert_eq!(
        denied.error.unwrap().category,
        FailureCategory::PermissionDenied
    );
    assert!(!implementation
        .events()
        .iter()
        .any(|event| event == "invoke:demo.perm"));

    // Declared Network permission passes and dispatches to the driver.
    let allowed = host
        .invoke_with_permissions(
            request("demo.perm", "demo.fetch", "req-allowed"),
            &[PluginPermission::Network],
            CancellationToken::new(),
        )
        .await;
    assert!(allowed.error.is_none());
    assert_eq!(allowed.result, Some(json!({"value": 7})));
    assert!(implementation
        .events()
        .iter()
        .any(|event| event == "invoke:demo.perm"));

    host.shutdown().await.unwrap();
}

#[tokio::test]
async fn set_plugin_enabled_disables_preserves_capability_and_reenables() {
    let plugin_id = PluginId::parse("demo.toggle").unwrap();
    let implementation = Arc::new(Fixture::default());
    let driver = RustNativeDriver::default();
    driver
        .register(plugin_id.clone(), implementation.clone())
        .unwrap();
    let mut host = PluginHost::new(Handle::current(), driver);

    host.register_plugin(manifest("demo.toggle", "demo.toggle_cap", RuntimeKind::Rust))
        .unwrap();
    host.wait_for_plugin(&plugin_id).await.unwrap();
    assert_eq!(host.is_plugin_enabled(&plugin_id), Some(true));

    // Disable: disposes fiber, sets Disabled status, preserves capability reservation.
    host.set_plugin_enabled(&plugin_id, false).await.unwrap();
    assert_eq!(host.is_plugin_enabled(&plugin_id), Some(false));
    assert_eq!(
        host.registration_status(&plugin_id),
        Some(RegistrationStatus::Disabled)
    );
    assert_eq!(
        host.wait_for_plugin(&plugin_id).await.unwrap_err().category,
        FailureCategory::PluginDisabled
    );
    let disabled_resp = host
        .invoke(
            request("demo.toggle", "demo.toggle_cap", "req-while-disabled"),
            CancellationToken::new(),
        )
        .await;
    assert_eq!(
        disabled_resp.error.unwrap().category,
        FailureCategory::PluginDisabled
    );
    assert_eq!(
        host.register_plugin(manifest("demo.steal", "demo.toggle_cap", RuntimeKind::Rust))
            .unwrap_err()
            .category,
        FailureCategory::DuplicateCapability
    );

    // Re-enable: starts fresh fiber and invokes cleanly.
    host.set_plugin_enabled(&plugin_id, true).await.unwrap();
    assert_eq!(host.is_plugin_enabled(&plugin_id), Some(true));
    host.wait_for_plugin(&plugin_id).await.unwrap();
    let ok = host
        .invoke(
            request("demo.toggle", "demo.toggle_cap", "req-reenabled"),
            CancellationToken::new(),
        )
        .await;
    assert!(ok.error.is_none());
    assert_eq!(ok.result, Some(json!({"value": 7})));

    host.shutdown().await.unwrap();
}
