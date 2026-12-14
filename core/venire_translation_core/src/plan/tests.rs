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
