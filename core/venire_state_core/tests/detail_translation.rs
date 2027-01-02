//! End-to-end Crux event contract as dispatched by StateFacade.detailPanel.
//! No account, GUI host or external service is required.
use serde_json::{Value, json};
use venire_state_core::domain::detail_panel::Runtime;

fn send(r: &mut Runtime, v: Value) -> Value {
    r.dispatch(serde_json::from_value(v).unwrap())["output"].take()
}
fn request(settings: Value, fields: Value) -> Value {
    let mut v = json!({"op":"translate","key":"panel-1","settings":settings,
        "target":"zh-CN","automatic":false,"fields":fields});
    v["settings"]["detailSession"] = json!({"work":"illust:4","source":"Pixiv","intent":"sync"});
    v
}
fn finish(r: &mut Runtime, job: &Value, replies: Value) -> Value {
    send(
        r,
        json!({"op":"translated","ticket":job["ticket"],"display":"","replies":replies}),
    )
}
fn resume(req: &mut Value, projection: &Value, intent: &str) {
    req["settings"]["detailSession"]["previous"] = projection["session"].clone();
    req["settings"]["detailSession"]["intent"] = intent.into();
}

#[test]
fn provider_order_uses_primary_in_spread_and_respects_explicit_priority() {
    let mut r = Runtime::default();
    let settings = json!({"automatic":true,"engine":"index_translate","model":"Index-Translate-35B-A3B",
        "fallbacks":["microsoft","local_model","google","google"],"parallel":["google"],
        "localUrl":"http://127.0.0.1:8080/v1","localModel":"test","concurrency":6,"segmentChars":160,
        "preferredEngines":{"title":"google","author":"index_translate"}});
    let req = request(
        settings,
        json!([{"kind":"title","text":"a"},{"kind":"author","text":"a"},
        {"kind":"body","text":"a"},{"kind":"body","text":"a"}]),
    );
    let job = send(&mut r, req);
    let plans = job["plans"].as_array().unwrap();
    assert_eq!(plans.len(), 3);
    assert_eq!(
        plans[0],
        json!({"texts":["a"],"target":"zh-CN","concurrency":6,"segmentChars":160,
        "parallelProviders":[0,2],"providers":[{"provider":"index_translate","model":"Index-Translate-35B-A3B"},
        {"provider":"local_model","model":"test","baseUrl":"http://127.0.0.1:8080/v1"},{"provider":"google"}]})
    );
    assert_eq!(plans[1]["providers"][0]["provider"], "google");
    assert_eq!(plans[1]["providers"][1]["provider"], "index_translate");
    assert_eq!(plans[1]["providers"][2]["provider"], "local_model");
    assert_eq!(plans[1]["parallelProviders"], json!([]));
    assert_eq!(plans[2]["parallelProviders"], json!([]));
    let out = finish(
        &mut r,
        &job,
        json!([{"texts":["正文"],"providers":[2]},["标题"],["作者"]]),
    );
    assert_eq!(out["texts"], json!(["标题", "作者", "正文", "正文"]));
    assert_eq!(out["origins"][2]["provider"], "google");
}

#[test]
fn only_explicit_fallbacks_may_receive_work_text() {
    let mut r = Runtime::default();
    let mut req = request(
        json!({"automatic":true,"engine":"local_model","parallel":["google"],
        "localUrl":" ", "localModel":"empty","segmentChars":0}),
        json!([{"kind":"title","text":"private"}]),
    );
    for name in ["local_model", "microsoft", "baidu", "apple", "unknown"] {
        req["settings"]["engine"] = name.into();
        let job = send(&mut r, req.clone());
        assert_eq!(job["plans"], json!([null]));
        assert_eq!(finish(&mut r, &job, json!([null]))["failed"], true);
    }
    req["settings"]["fallbacks"] = json!(["index_translate"]);
    let job = send(&mut r, req);
    assert_eq!(
        job["plans"][0]["providers"],
        json!([{"provider":"index_translate","model":"Index-Translate-2B"}])
    );
    assert_eq!(job["plans"][0]["segmentChars"], 0);
}

#[test]
fn offline_pass_covers_all_routes_and_uses_dictionary_namespace() {
    let mut r = Runtime::default();
    let mut req = request(
        json!({"automatic":true,"display":"translatedBelow",
        "routes":{"title":["dictionary","engine"],"author":[],"body":["engine","official","dictionary"]}}),
        json!([{"kind":"title","text":"title"},{"kind":"author","text":"author"},
        {"kind":"tag","text":" tag ","inline":true,"official":"官方"},
        {"kind":"body","text":"caption","official":"说明"},{"kind":"body","text":"title"}]),
    );
    req["settings"]["detailSession"]["source"] = "prisma.pawchive:fanbox".into();
    let lookup = send(&mut r, req.clone());
    assert_eq!(
        lookup["plans"],
        json!([{"dictionary":{"site":"pawchive","service":"fanbox","locale":"zh_CN",
        "allowOnlineLookup":false,"allowLlmFallback":false,"tags":["title","tag","caption"]}}])
    );
    req["dictionary"] = json!([{"tag":"title","displayName":"标题"},{"tag":"tag","displayName":"词典","source":"user_manual"}]);
    let job = send(&mut r, req);
    assert!(finish(&mut r, &lookup, json!([])).is_null());
    assert_eq!(job["plans"][0]["texts"], json!(["caption", "title"]));
    let result = finish(&mut r, &job, json!([{"texts":[" caption ",null]}]));
    assert_eq!(
        result["texts"],
        json!([
            "title\n标题",
            "author",
            " tag  / 词典",
            "caption\n说明",
            "title\n标题"
        ])
    );
    assert_eq!(
        result["origins"][2],
        json!({"source":"dictionary","provider":"user_manual"})
    );
    assert_eq!(result["origins"][3]["source"], "official");
    assert_eq!(result["failed"], false);
}

#[test]
fn late_comments_only_schedule_new_text_then_retry_only_missing_fields() {
    let mut r = Runtime::default();
    let mut req = request(
        json!({"automatic":true}),
        json!([{"kind":"title","text":"Work"},{"kind":"body","text":"Description"}]),
    );
    req["settings"]["detailSession"]["bilingual"] = true.into();
    let first = send(&mut r, req.clone());
    let result = finish(
        &mut r,
        &first,
        json!([{"texts":["作品",null],"providers":[0,null]}]),
    );
    assert_eq!(result["texts"], json!(["Work\n作品", "Description"]));
    assert_eq!(result["failed"], true);
    resume(&mut req, &result, "sync");
    req["fields"].as_array_mut().unwrap().extend([
        json!({"kind":"author","text":"Friend"}),
        json!({"kind":"body","text":"Comment"}),
    ]);
    let later = send(&mut r, req.clone());
    assert_eq!(later["plans"][0]["texts"], json!(["Friend", "Comment"]));
    let result = finish(&mut r, &later, json!([["朋友", "评论"]]));
    assert_eq!(result["failed"], true);
    resume(&mut req, &result, "toggle");
    let retry = send(&mut r, req.clone());
    assert_eq!(retry["plans"][0]["texts"], json!(["Description"]));
    let result = finish(&mut r, &retry, json!([["说明"]]));
    assert_eq!(result["failed"], false);
    assert_eq!(result["active"], true);
    resume(&mut req, &result, "toggle");
    let hide = send(&mut r, req.clone());
    assert_eq!(hide["plans"], json!([]));
    let original = finish(&mut r, &hide, json!([]));
    assert_eq!(original["active"], false);
    resume(&mut req, &original, "sync");
    let paused = send(&mut r, req.clone());
    assert_eq!(finish(&mut r, &paused, json!([]))["complete"], 0);
    resume(&mut req, &original, "toggle");
    let show = send(&mut r, req.clone());
    assert_eq!(show["plans"], json!([]));
    let restored = finish(&mut r, &show, json!([]));
    assert_eq!(
        restored["texts"],
        json!([
            "Work\n作品",
            "Description\n说明",
            "Friend\n朋友",
            "Comment\n评论"
        ])
    );
    resume(&mut req, &restored, "sync");
    req["settings"]["display"] = "translatedAbove".into();
    let reformatted = send(&mut r, req);
    assert_eq!(reformatted["plans"], json!([]));
    assert_eq!(
        finish(&mut r, &reformatted, json!([]))["texts"][0],
        "作品\nWork"
    );
}

#[test]
fn work_source_target_and_plan_changes_isolate_cached_entries_and_inflight_jobs() {
    let mut r = Runtime::default();
    let mut req = request(
        json!({"automatic":true,"engine":"index_translate"}),
        json!([{"kind":"title","text":"Title"}]),
    );
    let first = send(&mut r, req.clone());
    let result = finish(&mut r, &first, json!([["标题"]]));
    resume(&mut req, &result, "sync");
    let mut last = Value::Null;
    for path in [
        "/settings/detailSession/work",
        "/settings/detailSession/source",
        "/target",
        "/settings/engine",
    ] {
        let mut next = req.clone();
        *next
            .pointer_mut(path)
            .unwrap_or_else(|| panic!("missing {path}")) = "google".into();
        let job = send(&mut r, next);
        assert_eq!(job["plans"][0]["texts"], json!(["Title"]));
        if !last.is_null() {
            assert!(finish(&mut r, &last, json!([["stale"]])).is_null());
        }
        last = job;
    }
    let mut independent = req;
    independent["key"] = "panel-2".into();
    let other = send(&mut r, independent);
    send(&mut r, json!({"op":"cancel","key":"panel-1"}));
    assert!(finish(&mut r, &last, json!([["late"]])).is_null());
    assert_eq!(finish(&mut r, &other, json!([]))["texts"], json!(["标题"]));
}

#[test]
fn manual_only_mode_and_all_disabled_routes_do_not_create_spurious_failures() {
    let mut r = Runtime::default();
    let mut req = request(
        json!({"automatic":false}),
        json!([{"kind":"title","text":"a","official":"A"}]),
    );
    let passive = send(&mut r, req.clone());
    assert_eq!(passive["plans"], json!([]));
    let result = finish(&mut r, &passive, json!([]));
    assert_eq!(result["failed"], false);
    resume(&mut req, &result, "toggle");
    let manual = send(&mut r, req.clone());
    assert_eq!(manual["plans"][0]["texts"], json!(["a"]));
    req["settings"]["display"] = "originalOnly".into();
    let original = send(&mut r, req.clone());
    assert_eq!(original["plans"], json!([]));
    assert_eq!(finish(&mut r, &original, json!([]))["complete"], 0);
    req["settings"] = json!({"automatic":true,"routes":{"title":[]},"detailSession":{"work":"id"}});
    let disabled = send(&mut r, req);
    assert_eq!(disabled["plans"], json!([]));
    assert_eq!(finish(&mut r, &disabled, json!([]))["failed"], false);
}

#[test]
fn invalid_length_does_not_shift_slots_or_expose_partial_results() {
    let mut r = Runtime::default();
    let req = request(
        json!({"automatic":true}),
        json!([{"kind":"title","text":"Title"},{"kind":"body","text":"Caption"}]),
    );
    let job = send(&mut r, req);
    let result = finish(&mut r, &job, json!([{"texts":["wrong slot"]}]));
    assert_eq!(result["missing"], 2);
    assert_eq!(result["texts"], json!(["Title", "Caption"]));
}

#[test]
fn choosing_a_model_overrides_priorities_for_one_work_without_persisting_it() {
    let mut r = Runtime::default();
    let mut req = request(
        json!({"engine":"google","preferredEngines":{"title":"google"}}),
        json!([{"kind":"title","text":"Work"}]),
    );
    req["settings"]["detailSession"]["intent"] = "manual".into();
    req["settings"]["detailSession"]["choice"] =
        json!({"engine":"index_translate","model":"Index-Translate-9B"});
    let job = send(&mut r, req.clone());
    assert_eq!(
        job["plans"][0]["providers"],
        json!([{"provider":"index_translate","model":"Index-Translate-9B"}])
    );
    let result = finish(&mut r, &job, json!([["作品"]]));
    resume(&mut req, &result, "sync");
    req["settings"]["detailSession"]["choice"] = Value::Null;
    req["fields"]
        .as_array_mut()
        .unwrap()
        .push(json!({"kind":"body","text":"Comment"}));
    let job = send(&mut r, req.clone());
    assert_eq!(
        job["plans"][0]["providers"][0]["model"],
        "Index-Translate-9B"
    );
    assert_eq!(job["plans"][0]["texts"], json!(["Comment"]));
    req["settings"]["detailSession"]["work"] = "novel:4".into();
    let job = send(&mut r, req.clone());
    assert_eq!(job["plans"], json!([]));
    let next = finish(&mut r, &job, json!([]));
    assert_eq!(next["choice"], Value::Null);
    assert_eq!(next["active"], false);
}

#[test]
fn hundred_and_twenty_comments_reuse_one_provider_slot_per_unique_text() {
    let mut r = Runtime::default();
    let fields: Vec<_> = (0..120)
        .flat_map(|i| {
            [
                json!({"kind":"author","text":"Friend"}),
                json!({"kind":"body","text":format!("Comment {i}")}),
            ]
        })
        .collect();
    let mut req = request(json!({"automatic":true}), json!(fields));
    let job = send(&mut r, req.clone());
    assert_eq!(job["plans"][0]["texts"].as_array().unwrap().len(), 121);
    let result = finish(&mut r, &job, json!([vec!["译文"; 121]]));
    assert_eq!(result["complete"], 240);
    resume(&mut req, &result, "sync");
    let job = send(&mut r, req);
    assert_eq!(job["plans"], json!([]));
    assert_eq!(finish(&mut r, &job, json!([]))["complete"], 240);
}

fn next(req: &mut Value, result: &Value) {
    assert!(!result["next"].is_null(), "{result}");
    req["settings"]["detailSession"]["phase"] = result["next"].clone();
}

#[test]
fn apple_boundary_keeps_completed_fields_and_uses_stored_credentials_only() {
    let mut r = Runtime::default();
    let mut req = request(
        json!({
            "automatic":true, "engine":"index_translate","model":"Index-Translate-35B-A3B",
            "fallbacks":["microsoft","google","apple","baidu","local_model","apple"],
            "parallel":["google","baidu","local_model"],"localUrl":"http://127.0.0.1/v1","localModel":"m",
            "key":"do-not-copy","secret":"do-not-copy","appId":"do-not-copy"
        }),
        json!([{"kind":"title","text":"A"},{"kind":"author","text":"B"},
      {"kind":"body","text":"C","official":"站点译文"},{"kind":"body","text":"C"}]),
    );
    req["settings"]["detailSession"]["capabilities"] =
        json!({"apple":true,"cloud":true,"baidu":true,"microsoft":true});
    let job = send(&mut r, req.clone());
    assert_eq!(job["plans"][0]["texts"], json!(["A", "B", "C"]));
    assert_eq!(job["plans"][0]["parallelProviders"], json!([0, 2]));
    assert_eq!(
        job["plans"][0]["providers"],
        json!([
        {"provider":"index_translate","model":"Index-Translate-35B-A3B"},
        {"provider":"microsoft","useStoredCredentials":true},{"provider":"google"}])
    );
    let result = finish(
        &mut r,
        &job,
        json!([{"texts":["甲",null,null],"providers":[1,null,null]}]),
    );
    next(&mut req, &result);
    let apple = send(&mut r, req.clone());
    assert_eq!(
        apple["plans"],
        json!([{"apple":{"source":"ja","target":"zh-CN","texts":["B","C"]}}])
    );
    let result = finish(&mut r, &apple, json!([{"texts":["乙",null]}]));
    next(&mut req, &result);
    let after = send(&mut r, req.clone());
    assert_eq!(after["plans"][0]["texts"], json!(["C"]));
    assert_eq!(after["plans"][0]["parallelProviders"], json!([]));
    assert_eq!(
        after["plans"][0]["providers"],
        json!([
        {"provider":"baidu","useStoredCredentials":true},
        {"provider":"local_model","baseUrl":"http://127.0.0.1/v1","model":"m"}])
    );
    let result = finish(&mut r, &after, json!([{"texts":["丙"],"providers":[999]}]));
    assert_eq!(result["texts"], json!(["甲", "乙", "丙", "丙"]));
    assert_eq!(result["origins"][0]["provider"], "microsoft");
    assert_eq!(result["origins"][1]["provider"], "apple");
    assert_eq!(result["origins"][2]["provider"], "baidu");
    assert!(!result.to_string().contains("do-not-copy"));
    req["settings"]["detailSession"]["phase"] = Value::Null;
    resume(&mut req, &result, "sync");
    let reused = send(&mut r, req);
    assert_eq!(reused["plans"], json!([]));
    assert_eq!(finish(&mut r, &reused, json!([]))["texts"], result["texts"]);
}

#[test]
fn apple_missing_or_unconfigured_cloud_never_distributes_to_later_engines() {
    let mut r = Runtime::default();
    let mut req = request(
        json!({"automatic":true,"engine":"google",
      "fallbacks":["baidu","apple","index_translate","microsoft"],
      "parallel":["baidu","index_translate","microsoft"]}),
        json!([{"kind":"title","text":"A"}]),
    );
    req["settings"]["detailSession"]["capabilities"] =
        json!({"apple":"true","cloud":false,"baidu":true,"microsoft":true});
    let job = send(&mut r, req.clone());
    assert_eq!(job["plans"][0]["providers"], json!([{"provider":"google"}]));
    let good = finish(&mut r, &job, json!([{"texts":["甲"]}]));
    assert!(good["next"].is_null());
    let job = send(&mut r, req.clone());
    let failure = finish(&mut r, &job, json!([null]));
    next(&mut req, &failure);
    let after = send(&mut r, req);
    assert_eq!(
        after["plans"][0]["providers"],
        json!([{"provider":"index_translate","model":"Index-Translate-2B"}])
    );
    assert_eq!(after["plans"][0]["parallelProviders"], json!([]));
}

#[test]
fn manual_apple_rejects_short_reply_and_falls_back_in_original_order() {
    let mut r = Runtime::default();
    let mut req = request(
        json!({"fallbacks":["baidu","microsoft","google"]}),
        json!([{"kind":"title","text":"A"},{"kind":"author","text":"B"}]),
    );
    req["settings"]["detailSession"] = json!({"work":"x","intent":"manual","choice":{"engine":"apple"},
        "capabilities":{"apple":true,"cloud":true,"baidu":false,"microsoft":true}});
    let job = send(&mut r, req.clone());
    assert_eq!(job["plans"][0]["apple"]["texts"], json!(["A", "B"]));
    let result = finish(&mut r, &job, json!([{"texts":["wrong"]}]));
    next(&mut req, &result);
    let after = send(&mut r, req);
    assert_eq!(
        after["plans"][0]["providers"],
        json!([{"provider":"microsoft","useStoredCredentials":true},{"provider":"google"}])
    );
    assert_eq!(after["plans"][0]["texts"], json!(["A", "B"]));
    let result = finish(&mut r, &after, json!([{"texts":["甲","乙"]}]));
    assert_eq!(result["texts"], json!(["甲", "乙"]));
    assert_eq!(result["choice"]["engine"], "apple");
}

#[test]
fn a_stale_phase_cannot_cross_work_or_plan_boundaries() {
    let mut r = Runtime::default();
    let mut req = request(
        json!({"automatic":true,"engine":"google","fallbacks":["apple"]}),
        json!([{"kind":"title","text":"A"},{"kind":"body","text":"B"}]),
    );
    req["settings"]["detailSession"]["capabilities"] = json!({"apple":true});
    let before = send(&mut r, req.clone());
    next(
        &mut req,
        &finish(&mut r, &before, json!([["translated", null]])),
    );
    for path in [
        "/settings/detailSession/work",
        "/settings/detailSession/source",
        "/target",
        "/settings/engine",
    ] {
        let mut other = req.clone();
        *other.pointer_mut(path).unwrap() = if path == "/settings/engine" {
            "index_translate".into()
        } else {
            "other".into()
        };
        let job = send(&mut r, other);
        assert_eq!(job["plans"][0]["texts"], json!(["A", "B"]));
    }
}

#[test]
fn passive_official_text_is_bilingual_unless_an_explicit_display_mode_is_set() {
    let mut r = Runtime::default();
    let mut req = request(
        json!({}),
        json!([{"kind":"author","text":"A","official":"甲"}]),
    );
    let passive = send(&mut r, req.clone());
    let result = finish(&mut r, &passive, json!([]));
    assert_eq!(result["texts"], json!(["A\n甲"]));
    assert_eq!(result["active"], false);
    resume(&mut req, &result, "sync");
    req["settings"]["display"] = "translatedOnly".into();
    let explicit = send(&mut r, req);
    assert_eq!(finish(&mut r, &explicit, json!([]))["texts"], json!(["甲"]));
}

#[test]
fn manual_primary_keeps_explicit_parallel_fallbacks_and_supersedes_field_priority() {
    let mut r = Runtime::default();
    let mut req = request(
        json!({"engine":"apple","fallbacks":["google"],"parallel":["google"],
      "preferredEngines":{"title":"apple"}}),
        json!([{"kind":"title","text":"Work"}]),
    );
    req["settings"]["detailSession"] = json!({"work":"w","intent":"manual","choice":{"engine":"index_translate","model":"Index-Translate-9B"},"capabilities":{"apple":true}});
    let job = send(&mut r, req);
    assert_eq!(
        job["plans"][0]["providers"],
        json!([{"provider":"index_translate","model":"Index-Translate-9B"},{"provider":"google"}])
    );
    assert_eq!(job["plans"][0]["parallelProviders"], json!([0, 1]));
}

#[test]
fn large_comment_batches_preserve_indices_deduplicate_and_retry_only_failed_slots() {
    let mut r = Runtime::default();
    let mut fields: Vec<_> = (0..513)
        .map(|i| json!({"kind":"body","text":format!("comment {i}")}))
        .collect();
    fields.push(fields[256].clone());
    let mut req = request(json!({"automatic":true}), json!(fields));
    let job = send(&mut r, req.clone());
    let plans = job["plans"].as_array().unwrap();
    assert_eq!(plans.len(), 3);
    let mut replies: Vec<_> = plans.iter().map(|p| {
        let rows = p["texts"].as_array().unwrap();
        assert!(rows.len() <= 256);
        json!({"texts": rows.iter().map(|v| format!("T {}", v.as_str().unwrap())).collect::<Vec<_>>()})
    }).collect();
    replies[1]["texts"][1] = Value::Null;
    let result = finish(&mut r, &job, json!(replies));
    assert_eq!(result["texts"][513], "T comment 256");
    assert_eq!(result["texts"][512], "T comment 512");
    assert_eq!(result["missing"], 1);
    resume(&mut req, &result, "retry");
    let retry = send(&mut r, req);
    assert_eq!(retry["plans"][0]["texts"], json!(["comment 257"]));
    assert_eq!(retry["plans"].as_array().unwrap().len(), 1);
    let fields: Vec<_> = (0..257)
        .map(|i| json!({"kind":"tag","text":format!("tag {i}")}))
        .collect();
    let dict = send(&mut r, request(json!({}), json!(fields)));
    assert_eq!(dict["plans"][1]["dictionary"]["tags"], json!(["tag 256"]));
}

#[test]
fn tag_language_is_independent_of_the_work_and_survives_comment_refresh() {
    let mut r = Runtime::default();
    let mut req = request(
        json!({"automatic":true}),
        json!([
            {"kind":"title","text":"title"},{"kind":"tag","text":"cat","inline":true}
        ]),
    );
    req["dictionary"] = json!({"cat":"猫"});
    let job = send(&mut r, req.clone());
    let active = finish(&mut r, &job, json!([{"texts":["标题"]}]));
    assert_eq!(active["tagsTranslated"], true);
    resume(&mut req, &active, "tags");
    let job = send(&mut r, req.clone());
    assert_eq!(job["plans"], json!([]));
    let hidden = finish(&mut r, &job, json!([]));
    assert_eq!(hidden["active"], true);
    assert_eq!(hidden["tagsTranslated"], false);
    resume(&mut req, &hidden, "sync");
    req["fields"]
        .as_array_mut()
        .unwrap()
        .push(json!({"kind":"body","text":"comment"}));
    let job = send(&mut r, req.clone());
    let updated = finish(&mut r, &job, json!([{"texts":["评论"]}]));
    assert_eq!(updated["texts"][0], "标题");
    assert_eq!(updated["tagsTranslated"], false);
    resume(&mut req, &updated, "tags");
    let job = send(&mut r, req);
    assert_eq!(finish(&mut r, &job, json!([]))["tagsTranslated"], true);
}

#[test]
fn index_translate_enable_thinking_is_forwarded_and_invalidates_cache() {
    let mut r = Runtime::default();
    let fields = json!([{"kind":"title","text":"hello"}]);
    let mut req = request(
        json!({"automatic":true,"engine":"index_translate","model":"Index-Translate-9B","enableThinking":true}),
        fields.clone(),
    );
    let job = send(&mut r, req.clone());
    assert_eq!(
        job["plans"][0]["providers"],
        json!([{"provider":"index_translate","model":"Index-Translate-9B","enableThinking":true}])
    );
    let done = finish(&mut r, &job, json!([{"texts":["你好"]}]));
    assert_eq!(done["texts"], json!(["你好"]));
    req["settings"]["enableThinking"] = json!(false);
    resume(&mut req, &done, "sync");
    let rerun = send(&mut r, req);
    assert_eq!(
        rerun["plans"][0]["providers"],
        json!([{"provider":"index_translate","model":"Index-Translate-9B"}])
    );
}
