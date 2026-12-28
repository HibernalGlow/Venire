use super::*;
use serde_json::json;
use std::{cell::RefCell, future::poll_fn, task::Poll};

#[test]
fn segmentation_preserves_unicode_and_separators() {
    let input = format!(
        "first line\r\n\n{}。 {} end\n",
        "👩‍✈️".repeat(60),
        "字".repeat(90)
    );
    let parts = segments(&input, 64);
    assert_eq!(parts.concat(), input);
    assert_eq!(parts[0], "first line\r\n");
    assert_eq!(parts[1], "\n");
    assert!(parts.iter().all(|p| p.graphemes(true).count() <= 64));
    assert!(parts[2].ends_with('。'));
}

#[tokio::test]
async fn distributes_then_falls_back_per_segment_and_preserves_order() {
    let plan: TranslationPlan = serde_json::from_value(json!({
        "target": "en", "texts": ["一\n\n二", " 三 ", " ", "lost"],
        "providers": [{"provider":"google"}, {"provider":"index_translate"}, {"provider":"microsoft","key":"test"}],
        "parallelProviders": [0, 1], "concurrency": 2, "segmentChars": 64
    })).unwrap();
    let calls = RefCell::new(Vec::new());
    let active = RefCell::new(0);
    let peak = RefCell::new(0);
    let fields = plan
        .run(|engine, text| {
            let (calls, active, peak) = (&calls, &active, &peak);
            async move {
                calls.borrow_mut().push((engine, text));
                *active.borrow_mut() += 1;
                let concurrent = *active.borrow();
                if concurrent > *peak.borrow() {
                    *peak.borrow_mut() = concurrent;
                }
                if text != "二" {
                    let mut yield_once = true;
                    poll_fn(|cx| {
                        if std::mem::take(&mut yield_once) {
                            cx.waker().wake_by_ref();
                            Poll::Pending
                        } else {
                            Poll::Ready(())
                        }
                    })
                    .await;
                }
                *active.borrow_mut() -= 1;
                match (engine, text) {
                    (0, "一") => Ok("one".into()),
                    (2, "二") => Ok("two".into()),
                    (0, "三") => Ok("three".into()),
                    _ => Err(Error::Transport),
                }
            }
        })
        .await
        .unwrap();
    assert_eq!(
        fields,
        [
            Some(("one\n\ntwo".into(), Some(0))),
            Some((" three ".into(), Some(0))),
            Some((" ".into(), None)),
            None
        ]
    );
    assert_eq!(*peak.borrow(), 2);
    assert_eq!(
        calls
            .into_inner()
            .into_iter()
            .filter_map(|(i, t)| (t == "二").then_some(i))
            .collect::<Vec<_>>(),
        [1, 0, 2]
    );
}

#[tokio::test]
async fn serial_plan_disables_round_robin_and_stops_using_rejected_provider() {
    let plan: TranslationPlan = serde_json::from_value(json!({
        "target": "en", "texts": ["a", "b"],
        "providers": [{"provider":"google"}, {"provider":"index_translate"}],
        "parallelProviders": [1], "concurrency": 1, "segmentChars": 0
    }))
    .unwrap();
    let calls = RefCell::new(Vec::new());
    let fields = plan
        .run(|engine, text| {
            calls.borrow_mut().push((engine, text));
            std::future::ready(if engine == 0 {
                Err(Error::RateLimited)
            } else {
                Ok(text.to_uppercase())
            })
        })
        .await
        .unwrap();
    assert_eq!(
        fields,
        [Some(("A".into(), Some(1))), Some(("B".into(), Some(1)))]
    );
    assert_eq!(calls.into_inner(), [(0, "a"), (1, "a"), (1, "b")]);
}

#[tokio::test]
async fn disables_provider_on_auth_quota_and_language_errors() {
    for err_kind in ["credentials", "unsupported", "http401", "http403", "http429"] {
        let plan: TranslationPlan = serde_json::from_value(json!({
            "target": "zh-CN", "texts": ["first", "second"],
            "providers": [{"provider":"google"}, {"provider":"index_translate"}],
            "concurrency": 1, "segmentChars": 0
        }))
        .unwrap();
        let calls = RefCell::new(Vec::new());
        let fields = plan
            .run(|engine, text| {
                calls.borrow_mut().push((engine, text));
                let err = match err_kind {
                    "credentials" => Error::Credentials,
                    "unsupported" => Error::UnsupportedLanguage,
                    "http401" => Error::Http(401),
                    "http403" => Error::Http(403),
                    _ => Error::Http(429),
                };
                std::future::ready(if engine == 0 {
                    Err(err)
                } else {
                    Ok(format!("ok:{text}"))
                })
            })
            .await
            .unwrap();
        assert_eq!(
            fields,
            [
                Some(("ok:first".into(), Some(1))),
                Some(("ok:second".into(), Some(1))),
            ],
            "failed for {err_kind}"
        );
        // Provider 0 must be circuit-broken after the first rejection.
        assert_eq!(
            calls.into_inner(),
            [(0, "first"), (1, "first"), (1, "second")],
            "provider 0 was not disabled for {err_kind}"
        );
    }
}

#[tokio::test]
async fn keeps_provider_enabled_after_transient_transport_or_5xx_error() {
    for err_kind in ["transport", "http503"] {
        let plan: TranslationPlan = serde_json::from_value(json!({
            "target": "zh-CN", "texts": ["first", "second"],
            "providers": [{"provider":"google"}, {"provider":"index_translate"}],
            "concurrency": 1, "segmentChars": 0
        }))
        .unwrap();
        let calls = RefCell::new(Vec::new());
        let fields = plan
            .run(|engine, text| {
                calls.borrow_mut().push((engine, text));
                let err = if err_kind == "transport" {
                    Error::Transport
                } else {
                    Error::Http(503)
                };
                std::future::ready(if engine == 0 && text == "first" {
                    Err(err)
                } else {
                    Ok(format!("{engine}:{text}"))
                })
            })
            .await
            .unwrap();
        assert_eq!(
            fields,
            [
                Some(("1:first".into(), Some(1))),
                Some(("0:second".into(), Some(0))),
            ],
            "failed for {err_kind}"
        );
        assert_eq!(
            calls.into_inner(),
            [(0, "first"), (1, "first"), (0, "second")],
            "provider 0 should remain eligible after {err_kind}"
        );
    }
}

#[tokio::test]
async fn treats_blank_translation_as_invalid_response_and_falls_back() {
    let plan: TranslationPlan = serde_json::from_value(json!({
        "target": "zh-CN", "texts": ["hello"],
        "providers": [{"provider":"google"}, {"provider":"index_translate"}],
        "concurrency": 1, "segmentChars": 0
    }))
    .unwrap();
    let calls = RefCell::new(Vec::new());
    let fields = plan
        .run(|engine, text| {
            calls.borrow_mut().push((engine, text));
            std::future::ready(if engine == 0 {
                Ok("   ".into())
            } else {
                Ok("你好".into())
            })
        })
        .await
        .unwrap();
    assert_eq!(fields, [Some(("你好".into(), Some(1)))]);
    assert_eq!(calls.into_inner(), [(0, "hello"), (1, "hello")]);
}

#[tokio::test]
async fn returns_first_error_when_all_non_blank_fields_fail() {
    let plan: TranslationPlan = serde_json::from_value(json!({
        "target": "zh-CN", "texts": [" ", "hello"],
        "providers": [{"provider":"google"}, {"provider":"index_translate"}],
        "concurrency": 1, "segmentChars": 0
    }))
    .unwrap();
    let result = plan
        .run(|engine, _| {
            std::future::ready(if engine == 0 {
                Err(Error::Transport)
            } else {
                Err(Error::Http(502))
            })
        })
        .await;
    assert!(matches!(result, Err(Error::Transport)));
}

#[tokio::test]
async fn rejects_invalid_plan_parameters() {
    let invalid_plans = [
        json!({"target":"en", "texts":["a"], "providers":[], "concurrency":1, "segmentChars":0}),
        json!({"target":"en", "texts":["a"], "providers":[{"provider":"google"}], "concurrency":0, "segmentChars":0}),
        json!({"target":"en", "texts":["a"], "providers":[{"provider":"google"}], "concurrency":9, "segmentChars":0}),
        json!({"target":"en", "texts":["a"], "providers":[{"provider":"google"}], "concurrency":1, "segmentChars":10}),
        json!({"target":"en", "texts":["a"], "providers":[{"provider":"google"}], "concurrency":1, "segmentChars":2001}),
        json!({"target":"en", "texts":["a"], "providers":[{"provider":"google"}], "parallelProviders":[1], "concurrency":2, "segmentChars":0}),
        json!({"target":"en", "texts":["a"], "providers":[{"provider":"google"}, {"provider":"index_translate"}], "parallelProviders":[0, 0], "concurrency":2, "segmentChars":0}),
    ];
    for value in invalid_plans {
        let plan: TranslationPlan = serde_json::from_value(value).unwrap();
        let err = plan
            .run(|_, _| std::future::ready(Ok("unused".into())))
            .await
            .unwrap_err();
        assert!(matches!(err, Error::Invalid(_)));
    }
}

#[test]
fn debug_and_error_output_never_expose_provider_credentials() {
    let secret_baidu = "super-secret-baidu-token";
    let secret_ms = "super-secret-ms-key";
    let plan: TranslationPlan = serde_json::from_value(json!({
        "target": "zh-CN", "texts": ["hello"],
        "providers": [
            {"provider":"baidu", "appId":"baidu-app-id-123", "secret": secret_baidu},
            {"provider":"microsoft", "key": secret_ms, "region": "eastus"}
        ],
        "concurrency": 1, "segmentChars": 0
    }))
    .unwrap();
    let debug = format!("{plan:?}");
    assert!(!debug.contains(secret_baidu));
    assert!(!debug.contains("baidu-app-id-123"));
    assert!(!debug.contains(secret_ms));
    assert!(debug.contains("[redacted]"));
    assert!(!Error::Credentials.to_string().contains(secret_baidu));
    assert!(!Error::Transport.to_string().contains(secret_ms));
}
