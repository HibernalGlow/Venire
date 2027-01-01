//! Offline contract tests. The fake owns synthetic values only. No Keychain,
//! engine dylib, Apple session, network, or graphical host is involved.
use super::*;
use std::cell::{Cell, RefCell};
use std::collections::VecDeque;

#[derive(Default)]
struct Fake {
    slots: RefCell<[Option<String>; 2]>,
    reads: Cell<usize>,
    attempts: RefCell<VecDeque<Result<Vec<String>>>>,
    unavailable: bool,
}

impl Platform for Fake {
    fn apple_available(&self) -> bool {
        !self.unavailable
    }

    fn apple(&self, batch: &Batch) -> Result<Vec<String>> {
        assert_eq!((&*batch.source, &*batch.target), ("ja", "zh-Hans"));
        self.attempts
            .borrow_mut()
            .pop_front()
            .expect("unexpected session")
    }

    fn configured(&self, provider: Provider) -> Result<bool> {
        if self.unavailable {
            return Err(Failure::StoreUnavailable);
        }
        Ok(self.slots.borrow()[provider as usize - 1].is_some())
    }

    fn read(&self, provider: Provider) -> Result<Credentials> {
        self.reads.set(self.reads.get() + 1);
        let slots = self.slots.borrow();
        let slot = slots[provider as usize - 1]
            .as_deref()
            .ok_or(Failure::Credentials)?;
        serde_json::from_str(slot).map_err(|_| Failure::Credentials)
    }

    fn write(&self, provider: Provider, credentials: &Credentials) -> Result<()> {
        if self.unavailable {
            return Err(Failure::StoreUnavailable);
        }
        self.slots.borrow_mut()[provider as usize - 1] =
            Some(serde_json::to_string(credentials).unwrap());
        Ok(())
    }
}

fn invoke(host: &Fake, name: &str, args: Value) -> Value {
    let raw = route(host, name, &args.to_string(), true, |_| {
        panic!("unexpected dispatch")
    })
    .unwrap_or_else(Failure::envelope);
    assert!(!raw.contains("fixture-"));
    serde_json::from_str(&raw).unwrap()
}

fn save(host: &Fake, provider: &str, account: &str, key: &str) {
    let result = invoke(
        host,
        "credentials.set",
        json!({"provider":provider,"account":account,"key":key}),
    );
    assert_eq!(result, json!({"ok":true,"data":{"configured":true}}));
}

#[test]
fn sync_dispatch_blocks_platform_io_and_other_methods_are_untouched() {
    for name in [
        "translation.capabilities",
        "translation.credentials.set",
        "translation.apple",
        "translation.translate",
    ] {
        let raw = crate::PtiloBackend::dispatch_json_sync(
            name.into(),
            json!({"providers":[{"provider":"microsoft","useStoredCredentials":true}]}).to_string(),
        );
        assert_eq!(raw, Failure::AsyncRequired.envelope());
    }
    assert!(dispatch("translation.unknown", "{}", true).is_none());
    assert!(dispatch("settings.get", "{}", true).is_none());
}

#[test]
fn capabilities_probe_only_and_set_never_exposes_secrets() {
    let host = Fake::default();
    let probe = || invoke(&host, "capabilities", json!({}))["data"].clone();
    assert_eq!(
        probe(),
        json!({"cloud":true,"apple":true,"baidu":false,"microsoft":false})
    );
    save(&host, "baidu", "fixture-app", "fixture-secret");
    assert_eq!(
        probe(),
        json!({"cloud":true,"apple":true,"baidu":true,"microsoft":false})
    );
    save(&host, "microsoft", "", "fixture-key");
    assert_eq!(
        probe(),
        json!({"cloud":true,"apple":true,"baidu":true,"microsoft":true})
    );
    assert_eq!(host.reads.get(), 0);
}

#[test]
fn invalid_provider_fields_or_service_override_cannot_write() {
    let host = Fake::default();
    for input in [
        json!({"provider":"baidu","key":"fixture-secret","account":" "}),
        json!({"provider":"baidu","account":"fixture-app","key":" "}),
        json!({"provider":"local_model","key":"fixture-key"}),
        json!({"provider":"microsoft","account":"invalid region","key":"fixture-key"}),
        json!({"provider":"microsoft","key":"fixture-key","service":"other"}),
        json!({"provider":"microsoft","key":"x".repeat(513)}),
    ] {
        assert_eq!(
            invoke(&host, "credentials.set", input)["error"]["code"],
            "INVALID_ARGUMENT"
        );
    }
    assert!(host.slots.borrow().iter().all(Option::is_none));
}

#[test]
fn unavailable_platform_disables_both_and_refuses_write() {
    let host = Fake {
        unavailable: true,
        ..Fake::default()
    };
    assert_eq!(
        invoke(&host, "capabilities", json!({}))["data"],
        json!({"cloud":false,"apple":false,"baidu":false,"microsoft":false})
    );
    assert_eq!(
        invoke(
            &host,
            "credentials.set",
            json!({"provider":"microsoft","key":"fixture-key"})
        )["error"]["code"],
        "TRANSLATION_STORAGE_UNAVAILABLE"
    );
    assert_eq!(
        invoke(&host, "apple", batch())["error"]["code"],
        "TRANSLATION_UNAVAILABLE"
    );
}

#[test]
fn injects_only_inside_pinned_provider_objects_and_retains_plan_and_null_slots() {
    let host = Fake::default();
    save(&host, "baidu", " fixture-app ", " fixture-secret ");
    save(&host, "microsoft", "westus", "fixture-key");
    let plan = json!({
        "target":"zh-CN","texts":["one","two"],"concurrency":3,"segmentChars":320,
        "parallelProviders":[2,0],
        "providers":[
            {"provider":"baidu","useStoredCredentials":true,"appId":"other","baseUrl":"untrusted"},
            {"provider":"google"},
            {"provider":"microsoft","useStoredCredentials":true,"region":"override"}
        ]
    });
    let raw = route(&host, "translate", &plan.to_string(), true, |payload| {
        let mut expected = plan.clone();
        expected["providers"][0] =
            json!({"provider":"baidu","appId":"fixture-app","secret":"fixture-secret"});
        expected["providers"][2] =
            json!({"provider":"microsoft","region":"westus","key":"fixture-key"});
        assert_eq!(serde_json::from_str::<Value>(payload).unwrap(), expected);
        json!({"ok":true,"data":{"texts":["first",null],"providers":[2,null],"debug":payload}})
            .to_string()
    })
    .unwrap();
    assert_eq!(host.reads.get(), 2);
    assert_eq!(
        serde_json::from_str::<Value>(&raw).unwrap(),
        json!({"ok":true,"data":{"texts":["first",null],"providers":[2,null]}})
    );
}

#[test]
fn replacement_omits_empty_region_and_redacts_backend_diagnostics() {
    let host = Fake::default();
    save(&host, "microsoft", "westus", "fixture-old");
    save(&host, "microsoft", "", "fixture-new");
    let plan = json!({"providers":[{"provider":"microsoft","useStoredCredentials":true}]});
    let raw = route(&host,"translate",&plan.to_string(),true,|payload|{
        assert_eq!(serde_json::from_str::<Value>(payload).unwrap()["providers"][0],
            json!({"provider":"microsoft","key":"fixture-new"}));
        json!({"ok":false,"error":{"code":"TRANSLATION_CREDENTIALS","message":payload,"details":payload}}).to_string()
    }).unwrap();
    assert!(!raw.contains("fixture-"));
    assert_eq!(
        serde_json::from_str::<Value>(&raw).unwrap()["error"]["code"],
        "TRANSLATION_CREDENTIALS"
    );
}

#[test]
fn no_opt_in_preserves_raw_rpc_and_never_reads() {
    let host = Fake::default();
    for params in [
        r#"{ "provider":"google" }"#,
        r#"{"providers":[{"provider":"baidu","useStoredCredentials":false}]}"#,
    ] {
        assert_eq!(
            route(&host, "translate", params, true, str::to_owned).unwrap(),
            params
        );
    }
    for params in [
        json!({"provider":"baidu","useStoredCredentials":true}),
        json!({"providers":[{"provider":"other","useStoredCredentials":true}]}),
        json!({"providers":[{"provider":"microsoft","useStoredCredentials":"true"}]}),
    ] {
        assert_eq!(
            invoke(&host, "translate", params)["error"]["code"],
            "INVALID_ARGUMENT"
        );
    }
    assert_eq!(host.reads.get(), 0);
    assert_eq!(
        invoke(
            &host,
            "translate",
            json!({"providers":[{"provider":"baidu","useStoredCredentials":true}]})
        )["error"]["code"],
        "TRANSLATION_CREDENTIALS"
    );
}

fn batch() -> Value {
    json!({"source":"ja","target":" zh_Hans_CN ","texts":["A","B"]})
}

#[test]
fn apple_uses_normalized_tags_and_retries_only_a_typed_missing_pack_once() {
    for second in [
        Ok(vec!["甲".to_owned(), "乙".to_owned()]),
        Err(Failure::NotInstalled),
    ] {
        let host = Fake::default();
        host.attempts
            .borrow_mut()
            .extend([Err(Failure::NotInstalled), second.clone()]);
        let reply = invoke(&host, "apple", batch());
        if second.is_ok() {
            assert_eq!(reply, json!({"ok":true,"data":{"texts":["甲","乙"]}}));
        } else {
            assert_eq!(reply["error"]["code"], "TRANSLATION_NOT_INSTALLED");
        }
        assert!(host.attempts.borrow().is_empty());
    }
}

#[test]
fn apple_short_circuits_same_language_and_rejects_unmatched_batches() {
    let host = Fake::default();
    assert_eq!(
        invoke(
            &host,
            "apple",
            json!({"source":"zh_HK","target":"zh-Hant","texts":["同"]})
        )["data"]["texts"],
        json!(["同"])
    );
    assert_eq!(
        invoke(
            &host,
            "apple",
            json!({"source":"ja","target":"en","texts":vec!["a";257]})
        )["error"]["code"],
        "INVALID_ARGUMENT"
    );
    host.attempts
        .borrow_mut()
        .extend([Err(Failure::Unsupported), Ok(vec!["only".into()])]);
    assert_eq!(
        invoke(&host, "apple", batch())["error"]["code"],
        "TRANSLATION_UNSUPPORTED_LANGUAGE"
    );
    assert_eq!(
        invoke(&host, "apple", batch())["error"]["code"],
        "TRANSLATION_INVALID_RESPONSE"
    );
}

#[test]
fn malformed_input_and_corrupt_storage_fail_before_engine_or_credential_output() {
    let host = Fake::default();
    host.slots.borrow_mut()[0] = Some(r#"{"account":"fixture-app","key":""}"#.into());
    let escaped = r#"{"providers":[{"provider":"baidu","\u0075seStoredCredentials":true}]}"#;
    let result = route(&host, "translate", escaped, true, |_| {
        panic!("invalid credentials forwarded")
    });
    assert_eq!(result, Err(Failure::Credentials));
    assert_eq!(host.reads.get(), 1);
    let raw = dispatch(
        "translation.credentials.set",
        r#"{"key":"fixture-hidden","provider":"unknown"}"#,
        true,
    );
    assert_eq!(raw, Some(Failure::Argument.envelope()));
}

#[test]
fn malformed_or_untrusted_engine_reply_cannot_forward_diagnostics() {
    for raw in [
        "fixture-invalid",
        r#"{"ok":true,"data":{"texts":["fixture-hidden"],"providers":[]}}"#,
        r#"{"ok":true,"data":{"texts":[],"providers":[{"key":"fixture-secret"}]}}"#,
    ] {
        assert_eq!(filtered_reply(raw), Err(Failure::InvalidResponse));
    }
    let raw =
        filtered_reply(r#"{"ok":false,"error":{"code":"fixture-key","message":"fixture-secret"}}"#)
            .unwrap();
    assert!(!raw.contains("fixture-"));
    assert_eq!(
        serde_json::from_str::<Value>(&raw).unwrap()["error"]["code"],
        "TRANSLATION_PROVIDER_ERROR"
    );
}

#[cfg(target_os = "macos")]
#[test]
fn real_worker_route_same_language_exercises_only_swift_os_check() {
    // The equal normalized pair exits in Rust before creating any session.
    let raw = crate::dispatch_blocking_with_cache(
        "translation.apple",
        r#"{"source":"zh_HK","target":"zh-Hant","texts":["同"]}"#,
        true,
    );
    if Host.apple_available() {
        assert_eq!(
            serde_json::from_str::<Value>(&raw).unwrap(),
            json!({"ok":true,"data":{"texts":["同"]}})
        );
    } else {
        assert_eq!(raw, Failure::Unavailable.envelope());
    }
}
