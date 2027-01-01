use crux_core::bridge::Request as BridgeRequest;
use venire_state_core::{
    AccountProfile, AccountSyncEvent, DownloadEvent, HostAck, HostOperation, OpaqueHandleRef,
    OpaqueShellOperation, Revisioned, SerializedVenireEffectFfi, ShellBridgeAck,
    ShellBridgeOperation, StateError, SyncStatus, VenireEvent, VenireStateRuntime, VenireViewModel,
};

#[test]
fn buffer_route_handles_host_effects_in_rust_without_crossing_ffi() {
    let runtime = VenireStateRuntime::buffered();

    runtime
        .dispatch(VenireEvent::AccountSync(
            AccountSyncEvent::RegisterAccount {
                profile: AccountProfile {
                    account_id: "u1".into(),
                    display_name: "Glow".into(),
                    provider: "pixiv".into(),
                },
                activate: true,
            },
        ))
        .unwrap();

    // RequestSync -> HostOperation::TriggerSync is buffered inside Rust's Buffer lane.
    runtime
        .dispatch(VenireEvent::AccountSync(AccountSyncEvent::RequestSync))
        .unwrap();
    // Serialized queue must NOT receive HostOperation (never crosses FFI).
    assert!(runtime.drain_serialized_effects().is_empty());

    let mut buffered = runtime.drain_host_buffer();
    assert_eq!(buffered.len(), 1);
    assert_eq!(
        buffered[0].operation,
        HostOperation::TriggerSync {
            account_id: "u1".into()
        }
    );

    // Resolving buffered request with Failed updates model via EffectRouter::resolve_request.
    runtime
        .resolve_buffered_host(
            &mut buffered[0],
            HostAck::Failed {
                message: "offline".into(),
            },
        )
        .unwrap();

    let view = runtime.view();
    assert_eq!(view.data.last_host_error.as_deref(), Some("offline"));
    assert_eq!(
        view.data.account_sync.sync_status,
        SyncStatus::Failed {
            message: "offline".into()
        }
    );

    // Enqueue download -> buffered ScheduleDownload -> resolve Ok clears last_host_error.
    runtime
        .dispatch(VenireEvent::Download(DownloadEvent::Enqueue {
            task_id: "t1".into(),
            source: "pixiv".into(),
            title: "Test".into(),
            target_path: "/tmp/t1.png".into(),
        }))
        .unwrap();

    let mut dl_reqs = runtime.drain_host_buffer();
    assert_eq!(dl_reqs.len(), 1);
    assert!(matches!(
        dl_reqs[0].operation,
        HostOperation::ScheduleDownload { ref task_id, .. } if task_id == "t1"
    ));
    runtime
        .resolve_buffered_host(&mut dl_reqs[0], HostAck::Ok)
        .unwrap();
    assert_eq!(runtime.view().data.last_host_error, None);
}

#[test]
fn parked_route_handles_non_serializable_opaque_handles() {
    let runtime = VenireStateRuntime::buffered();

    // Empty surface key fails validation atomically.
    assert_eq!(
        runtime.dispatch(VenireEvent::RequestOpaqueSurface {
            surface_key: "   ".into(),
        }),
        Err(StateError::EmptyIdentifier {
            field: "surface_key".into(),
        })
    );

    runtime
        .dispatch(VenireEvent::RequestOpaqueSurface {
            surface_key: "reader_texture".into(),
        })
        .unwrap();

    // Never serialized to byte bridge.
    assert!(runtime.drain_serialized_effects().is_empty());

    let mut parked = runtime.drain_parked_effects();
    assert_eq!(parked.len(), 1);
    let item = parked.remove(0);
    assert_eq!(
        item.operation,
        OpaqueShellOperation::AcquireSurfaceHandle {
            surface_key: "reader_texture".into(),
        }
    );

    // Resolve with opaque handle 0xCAFE_BABE without serialization.
    runtime
        .resolve_parked(
            item.id,
            "reader_texture".into(),
            Some(OpaqueHandleRef(0xCAFE_BABE)),
        )
        .unwrap();

    assert_eq!(
        runtime.view().data.active_opaque_surface_handle,
        Some(0xCAFE_BABE)
    );
    assert_eq!(
        runtime.delta_since(0).data.active_opaque_surface_handle,
        Some(Some(0xCAFE_BABE))
    );
}

#[test]
fn serialized_route_roundtrips_events_effects_and_views_for_future_flutter_bridge() {
    let runtime = VenireStateRuntime::buffered();

    // 1. Shell sends serialized event bytes across FFI.
    let event_bytes = serde_json::to_vec(&VenireEvent::NotifyShellToast {
        message: "Saved to library".into(),
    })
    .unwrap();
    runtime.update_serialized(&event_bytes).unwrap();

    // 2. EffectRouter routes ShellBridge into Serialized lane.
    let batches = runtime.drain_serialized_effects();
    assert_eq!(batches.len(), 1);
    let decoded_reqs: Vec<BridgeRequest<SerializedVenireEffectFfi>> =
        serde_json::from_slice(&batches[0]).unwrap();
    assert_eq!(decoded_reqs.len(), 1);

    let req_id = decoded_reqs[0].id;
    match &decoded_reqs[0].effect {
        SerializedVenireEffectFfi::ShellBridge(ShellBridgeOperation::NotifyToast { message }) => {
            assert_eq!(message, "Saved to library");
        }
        _ => panic!("unexpected serialized effect"),
    }

    // 3. Shell resolves serialized effect by EffectId.
    let ack_bytes = serde_json::to_vec(&ShellBridgeAck::Delivered).unwrap();
    runtime.resolve_serialized(req_id, &ack_bytes).unwrap();

    // 4. Shell reads serialized Revisioned<VenireViewModel>.
    let view_bytes = runtime.view_serialized().unwrap();
    let decoded_view: Revisioned<VenireViewModel> = serde_json::from_slice(&view_bytes).unwrap();
    assert_eq!(
        decoded_view.data.last_shell_ack,
        Some(ShellBridgeAck::Delivered)
    );
    assert_eq!(
        runtime.delta_since(0).data.last_shell_ack,
        Some(Some(ShellBridgeAck::Delivered))
    );
}
