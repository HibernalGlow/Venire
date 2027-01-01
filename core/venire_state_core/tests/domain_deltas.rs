use serde_json::{Value, json, to_value};
use venire_state_core::*;

fn account(id: &str) -> VenireEvent {
    VenireEvent::AccountSync(AccountSyncEvent::RegisterAccount {
        profile: AccountProfile {
            account_id: id.into(),
            display_name: id.into(),
            provider: "pixiv".into(),
        },
        activate: true,
    })
}

fn delta(rt: &VenireStateRuntime, since: u64) -> Value {
    to_value(rt.delta_since(since).data).unwrap()
}

#[test]
fn missed_revisions_merge_to_the_authoritative_view_and_switch_invalidates_guard() {
    let rt = VenireStateRuntime::buffered();
    let mut initial = to_value(rt.view().data).unwrap();
    rt.dispatch(account("a")).unwrap();
    let keep = VenireEvent::LibraryGuard(LibraryGuardEvent::SetKept {
        key: "work".into(),
        kept: true,
    });
    let first = rt.dispatch(keep.clone()).unwrap();
    assert_eq!(rt.dispatch(keep).unwrap(), first);
    assert!(
        rt.dispatch(VenireEvent::AccountSync(AccountSyncEvent::SwitchAccount {
            account_id: "missing".into()
        }))
        .is_err()
    );
    assert_eq!(rt.revision(), first);
    assert_eq!(delta(&rt, first), json!({}));
    rt.dispatch(account("b")).unwrap();
    let switched = delta(&rt, first);
    assert_eq!(switched.as_object().unwrap().len(), 2);
    assert_eq!(switched["library_guard"]["kept_keys"], json!([]));
    assert_eq!(switched["account_sync"]["active_account_id"], "b");
    rt.dispatch(VenireEvent::ArtistWorkspace(
        ArtistWorkspaceEvent::OpenArtist {
            source_id: "pixiv".into(),
            artist_id: "1".into(),
            display_name: "A".into(),
        },
    ))
    .unwrap();
    initial
        .as_object_mut()
        .unwrap()
        .extend(delta(&rt, 0).as_object().unwrap().clone());
    assert_eq!(initial, to_value(rt.view().data).unwrap());
    assert_eq!(rt.subscribe().borrow().revision, rt.revision());
    let before = rt.revision();
    rt.dispatch(VenireEvent::AccountSync(AccountSyncEvent::RemoveAccount {
        account_id: "b".into(),
    }))
    .unwrap();
    assert_eq!(
        delta(&rt, before)["library_guard"]["kept_keys"],
        json!(["work"])
    );
}

#[test]
fn host_failure_invalidates_both_fields_and_recovery_clears_with_explicit_null() {
    let rt = VenireStateRuntime::buffered();
    rt.dispatch(account("a")).unwrap();
    let since = rt
        .dispatch(VenireEvent::AccountSync(AccountSyncEvent::RequestSync))
        .unwrap();
    let mut request = rt.drain_host_buffer().pop().unwrap();
    rt.resolve_buffered_host(
        &mut request,
        HostAck::Failed {
            message: "offline".into(),
        },
    )
    .unwrap();
    let failure = delta(&rt, since);
    assert_eq!(failure["last_host_error"], "offline");
    assert_eq!(failure["account_sync"]["sync_status"]["kind"], "failed");
    let before = rt
        .dispatch(VenireEvent::AccountSync(AccountSyncEvent::RequestSync))
        .unwrap();
    let mut retry = rt.drain_host_buffer().pop().unwrap();
    rt.resolve_buffered_host(&mut retry, HostAck::Ok).unwrap();
    assert_eq!(delta(&rt, before), json!({"last_host_error": null}));
}

#[test]
fn serialized_input_and_typed_validation_share_one_model() {
    let rt = VenireStateRuntime::buffered();
    rt.update_serialized(&serde_json::to_vec(&account("one")).unwrap())
        .unwrap();
    assert_eq!(
        rt.dispatch(VenireEvent::AccountSync(AccountSyncEvent::RequestSync)),
        Ok(2)
    );
    assert_eq!(
        delta(&rt, 1)["account_sync"]["sync_status"]["kind"],
        "syncing"
    );
    let scoped = to_value(rt.view_domain("account_sync").data).unwrap();
    assert_eq!(scoped, delta(&rt, 1));
    assert_eq!(to_value(rt.view_domain("missing").data).unwrap(), json!({}));
}
