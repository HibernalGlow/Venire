use super::*;
fn send(r: &mut Runtime, value: Value) -> Value {
    r.dispatch(serde_json::from_value(value).unwrap())
}
#[test]
fn scoped_moves_keep_dormant_tab_slot_and_global_default() {
    let mut r = Runtime::default();
    let cfg = json!({"globalZone":{"tabsMode":"inline","moduleOrder":["identity","tabs","tags"]},"contextOverrides":{}});
    let edit = |cfg: &Value, change: Value| json!({"op":"edit","config":cfg,"scope":"artist","change":change});
    let v = send(
        &mut r,
        edit(
            &cfg,
            json!({"kind":"move","tool":false,"id":"tags","delta":-1}),
        ),
    );
    let next = &v["output"]["config"];
    assert_eq!(next["globalZone"], cfg["globalZone"]);
    assert_eq!(
        next["contextOverrides"]["artist"]["moduleOrder"],
        json!([
            "tags",
            "tabs",
            "identity",
            "comments",
            "artistMore",
            "related",
            "stats"
        ])
    );
    let reset = send(&mut r, edit(next, json!({"kind":"reset"})));
    assert_eq!(reset["output"]["config"], cfg);
    assert_eq!(
        send(
            &mut r,
            edit(
                &cfg,
                json!({"kind":"move","tool":false,"id":"identity","delta":-1})
            )
        )["snapshot"]["revision"],
        2
    );
}
#[test]
fn all_positions_and_toolbar_placement_round_trip() {
    let mut r = Runtime::default();
    let mut cfg = json!({"globalZone":{"toolbarActions":[{"id":"pin","placement":"overflow","shaped":true}]},"contextOverrides":{}});
    for mode in [
        "dockedLeft",
        "floatingRight",
        "fullFloating",
        "dockedRight",
        "floatingLeft",
        "domeSheet",
        "floatingCenter",
    ] {
        cfg=send(&mut r,json!({"op":"edit","config":cfg,"scope":"global","change":{"kind":"position","mode":mode}}))["output"]["config"].take();
        assert_eq!(cfg["globalZone"]["position"], mode);
        assert_eq!(cfg["globalZone"]["toolbarActions"][0]["shaped"], true);
        assert_eq!(cfg["globalZone"]["toolbarActions"][0]["overflowOnly"], true);
    }
}
#[test]
fn stale_and_duplicate_clicks_are_atomic() {
    let mut r = Runtime::default();
    let click = json!({"op":"toggle","action":"bookmark","key":"illust:4","selected":true});
    assert_eq!(send(&mut r, click.clone())["output"]["selected"], false);
    let event: Event = serde_json::from_value(click).unwrap();
    assert_eq!(r.dispatch(event)["snapshot"]["revision"], 1);
    let finish = json!({"op":"finish","ticket":1,"ok":false});
    assert_eq!(send(&mut r, finish.clone())["output"]["selected"], true);
    assert!(send(&mut r, finish)["output"].is_null());
    assert!(
        send(
            &mut r,
            json!({"op":"seed","key":"illust:4","action":"bookmark","selected":false})
        )["output"]
            .is_null()
    );
}
#[test]
fn translation_uses_ordered_plan_and_drops_replaced_response() {
    let mut r = Runtime::default();
    let request = json!({"op":"translate","key":"active","settings":{"automatic":true,"engine":"index_translate","fallbacks":["google","google"],"concurrency":42},"target":"zh-CN","fields":[{"kind":"title","text":"a"},{"kind":"body","text":"b"}],"automatic":true});
    let v = send(&mut r, request.clone());
    assert_eq!(
        v["output"]["plans"][0]["providers"][1]["provider"],
        "google"
    );
    assert_eq!(v["output"]["plans"][0]["concurrency"], 8);
    send(&mut r, request);
    assert!(send(&mut r, json!({"op":"finish","ticket":1,"ok":true}))["output"].is_null());
    assert_eq!(
        send(&mut r, json!({"op":"finish","ticket":2,"ok":true}))["snapshot"]["data"]["pending"],
        0
    );
}
#[test]
fn dictionary_official_engine_preference_partial_failure_and_disabled_routes() {
    let mut r = Runtime::default();
    let req = json!({"op":"translate","key":"a","settings":{"routes":{"author":[]},"preferredEngines":{"title":"index_translate"}},
 "target":"zh-CN","automatic":false,"dictionary":{"tag":"词典"},
 "fields":[{"kind":"tag","text":"tag","official":"网站"},{"kind":"tag","text":"other","official":"站点"},
 {"kind":"title","text":"title"},{"kind":"body","text":"comment"},{"kind":"author","text":"author"}]});
    let v = send(&mut r, req);
    assert_eq!(v["output"]["plans"][1]["texts"], json!(["title"]));
    let reply = send(
        &mut r,
        json!({"op":"translated","ticket":1,"replies":[[null],["标题"]],"display":"translatedBelow"}),
    );
    assert_eq!(
        reply["output"]["texts"],
        json!([
            "tag\n词典",
            "other\n站点",
            "title\n标题",
            "comment",
            "author"
        ])
    );
    assert_eq!(reply["output"]["missing"], 1);
}
#[test]
fn work_intents_address_the_right_account_kind_and_author() {
    let mut r = Runtime::default();
    let request = |action: &str, id: &str| json!({"op":"work","action":action,"selected":false,"work":{"id":id,"authorId":7,"accountId":4,"title":"a","artistName":"b","previewUrl":"url"}});
    let novel = send(&mut r, request("bookmark", "novel:33"));
    assert_eq!(novel["output"]["rpc"]["params"]["novelId"], 33);
    let later = send(&mut r, request("later", "illust:44"));
    assert_eq!(later["output"]["rpc"]["params"]["accountId"], 4);
    assert_eq!(later["output"]["rpc"]["params"]["workType"], "illust");
    assert_eq!(
        send(&mut r, request("keep", "illust:33"))["output"]["rpc"]["params"]["sourceId"],
        "pixiv"
    );
    assert_eq!(
        send(&mut r, request("follow", "illust:33"))["output"]["key"],
        "pixiv:7"
    );
    assert!(send(&mut r, request("follow", "novel:44"))["output"].is_null());
    assert_eq!(
        send(&mut r, request("bookmark", "booru:44"))["output"]["unsupported"],
        true
    );
}
