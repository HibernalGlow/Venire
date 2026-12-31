use serde_json::{Value, json};
use venire_state_nshm::StateFacade;

#[test]
fn transferred_preview_click_reaches_reader_progress_through_nshm() {
    let detail = |event: Value| -> Value {
        serde_json::from_str(&StateFacade::image_detail(event.to_string())).unwrap()
    };
    detail(json!({"op":"open","id":"demo","count":3}));
    detail(json!({"op":"resize","count":1}));
    detail(json!({"op":"preview_start","limit":200,"initial_page":2}));
    let batch = detail(json!({
        "op":"preview_batch","request":1,"page":1,"pages":1,
        "ended":true,"keys":["a","b"]
    }));
    assert_eq!(batch["page"], 2);
    let open = |preview: Value| {
        let event = json!({
            "domain":"reader_progress",
            "payload":{"action":"open","key":"breeze:demo:book:chapter",
                "requested":0,"count":2,"preview":preview}
        });
        let result: Value = serde_json::from_str(&StateFacade::dispatch(event.to_string())).unwrap();
        assert_eq!(result["ok"], true, "{result}");
        let view: Value = serde_json::from_str(&StateFacade::get_view_model()).unwrap();
        view["data"]["reader_progress"]["page"].as_u64().unwrap()
    };
    let click = json!({
        "slot":batch["page"],"chapters":1,"covers":1,"slots":batch["count"],"declared":0
    });
    detail(json!({"op":"close"}));
    assert_eq!(open(click), 1);
    assert_eq!(open(Value::Null), 0);
}
