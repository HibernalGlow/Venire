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

fn bound_work(scope: u64, action: &str, id: &str) -> Value {
    json!({"op":"work","action":action,"selected":false,"work":{
        "scope":scope,"accountId":42,"id":id,"authorId":9,"artistName":"artist","title":"title","previewUrl":"url"}})
}

#[test]
fn account_rebind_rolls_back_before_switch_and_rejects_late_completions() {
    let mut r = Runtime::default();
    let bind = json!({"op":"bind_account","account_id":42});
    let init = send(&mut r, bind.clone());
    assert_eq!(init["output"]["reads"][0]["params"]["accountId"], 42);
    let mut wrong = bound_work(1, "bookmark", "illust:13");
    wrong["work"]["accountId"] = json!(14);
    assert_eq!(send(&mut r, wrong)["snapshot"]["revision"], 1);
    let req = bound_work(1, "bookmark", "illust:13");
    let v = send(&mut r, req.clone());
    assert_eq!(v["output"]["rpc"]["method"], "bookmark.add");
    assert!(send(&mut r, req.clone())["output"].is_null());
    let next = send(&mut r, json!({"op":"bind_account","account_id":43}));
    assert_eq!(
        next["output"]["rollback"][0],
        json!({"action":"bookmark","key":"illust:13","selected":false})
    );
    let bounced = send(&mut r, bind);
    let revision = &bounced["snapshot"]["revision"];
    for late in [
        req,
        json!({"op":"finish","ticket":2,"ok":true,"reply":{"illustId":13,"bookmarked":true}}),
        json!({"op":"reaction","scope":1,"action":"keep","subject":"pixiv:13","selected":true}),
        json!({"op":"hydrate","scope":1,"since":1,"method":"watch_later.list","reply":[]}),
    ] {
        let v = send(&mut r, late);
        assert_eq!(&v["snapshot"]["revision"], revision);
        assert!(v["output"].is_null());
    }
}

#[test]
fn follow_uses_identity_across_works_and_validates_receipt_before_committing() {
    let mut r = Runtime::default();
    send(&mut r, json!({"op":"bind_account","account_id":42}));
    let hints = json!({"op":"hints","scope":1,"hints":[
        {"id":"illust:1","authorId":9,"artistName":"artist","followed":true}]});
    send(&mut r, hints.clone());
    let v = send(&mut r, bound_work(1, "follow", "illust:1"));
    assert_eq!(v["output"]["rpc"]["method"], "user.unfollow");
    assert_eq!(v["output"]["followedArtists"], json!([]));
    assert!(send(&mut r, bound_work(1, "follow", "novel:2"))["output"].is_null());
    let invalid = send(
        &mut r,
        json!({"op":"finish","ticket":3,"ok":true,"reply":{"userId":10,"followed":false}}),
    );
    assert_eq!(invalid["output"]["ok"], false);
    assert_eq!(invalid["output"]["followedArtists"], json!(["artist"]));
    send(&mut r, bound_work(1, "follow", "novel:2"));
    let ok = send(
        &mut r,
        json!({"op":"finish","ticket":5,"ok":true,"reply":{"userId":9,"followed":false}}),
    );
    assert_eq!(ok["output"]["followedArtists"], json!([]));
    assert_eq!(send(&mut r, hints)["output"]["patches"], json!([]));
}

#[test]
fn stale_keep_reads_cannot_overwrite_reactions_and_explicit_reply_wins() {
    let mut r = Runtime::default();
    send(&mut r, json!({"op":"bind_account","account_id":42}));
    let req = bound_work(1, "keep", "illust:13");
    let reads = send(&mut r, json!({"op":"read","work":req["work"]}));
    assert_eq!(reads["output"]["reads"][0]["method"], "keep.status");
    let v = send(
        &mut r,
        json!({"op":"reaction","scope":1,"action":"keep","subject":"pixiv:13","selected":true}),
    );
    assert_eq!(v["output"]["key"], "illust:13");
    let receipt = json!({"accountId":42,"sourceId":"pixiv","nativeId":"13","kept":false});
    assert!(send(&mut r,json!({"op":"hydrate","method":"keep.status","scope":1,"since":2,"key":"illust:13","reply":receipt}))["output"].is_null());
    let click = send(&mut r, req.clone());
    assert_eq!(click["output"]["selected"], false);
    let mut receipt = receipt;
    receipt["kept"] = json!(true); // a remaining reaction still implies Keep
    let done = send(
        &mut r,
        json!({"op":"finish","ticket":4,"ok":true,"reply":receipt}),
    );
    assert_eq!(done["output"]["selected"], true);
    assert_eq!(done["output"]["subjectKey"], "pixiv:13");
    send(&mut r, req);
    let bad = send(
        &mut r,
        json!({"op":"finish","ticket":6,"ok":true,"reply":{"kept":false}}),
    );
    assert_eq!(bad["output"]["ok"], false);
    assert_eq!(bad["output"]["selected"], true);
}

#[test]
fn later_preserves_inflight_keys_and_keeps_novel_distinct_from_same_id_illust() {
    let mut r = Runtime::default();
    send(&mut r, json!({"op":"bind_account","account_id":42}));
    let add = send(&mut r, bound_work(1, "later", "novel:4"));
    assert_eq!(add["output"]["rpc"]["params"]["workType"], "novel");
    let stale = json!({"op":"hydrate","scope":1,"since":1,"method":"watch_later.list",
        "reply":[{"accountId":42,"workType":"illust","workId":4}]});
    assert_eq!(
        send(&mut r, stale.clone())["output"]["watchLaterIds"],
        json!(["illust:4", "novel:4"])
    );
    let finish = send(
        &mut r,
        json!({"op":"finish","ticket":2,"ok":true,"reply":{"workId":4,"accountId":42,"status":"added"}}),
    );
    assert_eq!(finish["output"]["reads"][0]["method"], "watch_later.list");
    assert_eq!(
        send(&mut r, stale.clone())["output"]["watchLaterIds"],
        json!(["illust:4", "novel:4"])
    );
    send(
        &mut r,
        json!({"op":"hydrate","scope":1,"since":4,"method":"watch_later.list","reply":[]}),
    );
    assert!(send(&mut r, stale)["output"].is_null());
}

#[test]
fn canonical_site_ids_private_stars_and_automatic_bookmark_are_idempotent() {
    let mut r = Runtime::default();
    send(&mut r, json!({"op":"bind_account","account_id":42}));
    let mut req = bound_work(1, "bookmark", "illust:123");
    req["work"]["privateStar"] = json!(true);
    req["work"]["automatic"] = json!(true);
    assert_eq!(
        send(&mut r, req.clone())["output"]["rpc"]["params"]["restrict"],
        "private"
    );
    send(
        &mut r,
        json!({"op":"finish","ticket":2,"ok":true,"reply":{"illustId":123,"bookmarked":true}}),
    );
    assert!(send(&mut r, req)["output"].is_null());
    assert_eq!(
        send(&mut r, bound_work(1, "keep", "novel:123"))["output"]["subjectKey"],
        "pixiv:novel:123"
    );
    let site = send(&mut r, bound_work(1, "keep", "booru:danbooru:123"));
    assert_eq!(
        site["output"]["rpc"]["params"],
        json!({"sourceId":"danbooru","nativeId":"123","accountId":42})
    );
    assert_eq!(
        send(&mut r, bound_work(1, "bookmark", "booru:danbooru:123"))["output"]["rpc"]["method"],
        "source_bookmark.add"
    );
    for (id, action) in [
        ("booru:danbooru:123", "follow"),
        ("booru:danbooru:123", "later"),
        ("breeze:plugin:123", "bookmark"),
        ("illust:0", "bookmark"),
    ] {
        assert_eq!(
            send(&mut r, bound_work(1, action, id))["output"]["unsupported"],
            true
        );
    }
}

#[test]
fn bounded_write_history_blocks_late_hydration_and_download_aliases_share_ticket() {
    let mut model = Model::default();
    let app = DetailPanel;
    let event = |v: Value| serde_json::from_value(v).unwrap();
    drop(app.update(
        event(json!({"op":"bind_account","account_id":42})),
        &mut model,
    ));
    for i in 1..=4096 {
        drop(app.update(event(json!({"op":"reaction","scope":1,"action":"keep","subject":format!("pixiv:{i}"),"selected":true})),&mut model));
    }
    assert_eq!(model.actions.len(), 2048);
    assert!(
        model
            .apply(event(
                json!({"op":"hydrate","scope":1,"method":"keep.status","since":1,"key":"illust:1",
        "reply":{"accountId":42,"sourceId":"pixiv","nativeId":"1","kept":false}})
            ))
            .is_none()
    );
    let click = |key: &str| {
        event(json!({"op":"toggle","action":"download","scope":1,"key":key,"selected":false}))
    };
    drop(app.update(click("pixiv:123"), &mut model));
    assert!(model.apply(click("illust:123")).is_none());
    assert_eq!(model.jobs.len(), 1);
    let ticket = model.revision;
    drop(app.update(
        event(json!({"op":"finish","ticket":ticket,"ok":false})),
        &mut model,
    ));
    assert!(model.jobs.is_empty());
}
