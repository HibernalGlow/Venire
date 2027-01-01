use serde_json::{Value, json};
use venire_state_nshm::StateFacade;

fn parse(raw: String) -> Value {
    serde_json::from_str(&raw).unwrap()
}

#[test]
fn delta_is_scoped_and_recovers_invalid_or_expired_cursors() {
    let first = parse(StateFacade::subscribe_delta(String::new()));
    assert_eq!(first["kind"], "snapshot");
    let cursor = first["cursor"].as_str().unwrap();
    let open = json!({"domain":"artist_workspace","payload":{
        "type":"open_artist","source_id":"pixiv","artist_id":"1","display_name":"Example"
    }})
    .to_string();
    assert_eq!(parse(StateFacade::dispatch(open.clone()))["changed"], true);
    let response = StateFacade::subscribe_delta(cursor.into());
    let full = StateFacade::get_view_model();
    println!(
        "Artist update: {} bytes vs {} full",
        response.len(),
        full.len()
    );
    assert!(response.len() * 5 < full.len());
    let patch = parse(response);
    let snapshot = parse(full);
    assert_eq!(patch["kind"], "delta");
    assert_eq!(
        patch["data"],
        json!({"artist_workspace":snapshot["data"]["artist_workspace"]})
    );
    assert_eq!(
        patch["data"]["artist_workspace"]["active"]["active_tab"],
        "illusts"
    );
    assert_eq!(
        parse(StateFacade::get_domain("artist_workspace".into()))["data"],
        patch["data"]
    );
    let next = patch["cursor"].as_str().unwrap();
    assert_eq!(parse(StateFacade::dispatch(open))["changed"], false);
    assert_eq!(parse(StateFacade::dispatch("{}".into()))["ok"], false);
    assert_eq!(
        parse(StateFacade::subscribe_delta(next.into()))["kind"],
        "unchanged"
    );
    for invalid in ["bad", "0:18446744073709551615", "1:1"] {
        assert_eq!(
            parse(StateFacade::subscribe_delta(invalid.into()))["snapshot"],
            snapshot
        );
    }
    assert_eq!(parse(StateFacade::subscribe(0))["view_model"], snapshot);
    assert_eq!(parse(StateFacade::subscribe(1))["changed"], false);

    // The native async command completes synchronously in buffered mode.
    let mut reset = std::pin::pin!(StateFacade::execute(r#"{"kind":"reset_for_test"}"#.into()));
    let mut context = std::task::Context::from_waker(std::task::Waker::noop());
    let std::task::Poll::Ready(result) = reset.as_mut().poll(&mut context) else {
        panic!("buffered reset should complete immediately")
    };
    assert_eq!(parse(result)["ok"], true);
    // Even an old cursor with exactly the new revision must bootstrap again.
    let reset = parse(StateFacade::subscribe_delta(cursor.into()));
    assert_eq!(reset["kind"], "snapshot");
    assert_eq!(reset["snapshot"]["revision"], 0);
    assert_ne!(reset["cursor"], cursor);
}
