//! Only the Rust facade is called. No NSH app or UI host is started.
use serde_json::{Value, json};
use venire_state_nshm::StateFacade;

// StateFacade is process-global. Keep pending-count assertions deterministic.
static FACADE: std::sync::Mutex<()> = std::sync::Mutex::new(());

fn send(event: Value) -> Value {
    let reply = StateFacade::detail_panel(event.to_string());
    let decoded: Value = serde_json::from_str(&reply).unwrap();
    assert!(decoded.get("error").is_none(), "{decoded}");
    decoded
}

#[test]
fn dictionary_then_nullable_plan_reply_and_retry_through_facade() {
    let _lock = FACADE.lock().unwrap();
    let mut request = json!({
        "op":"translate","key":"translation-test","target":"zh-CN","automatic":true,
        "settings":{"automatic":true,"engine":"index_translate","fallbacks":["google"],
          "parallel":["google"], "detailSession":{"work":"illust:8","source":"pixiv","intent":"sync"}},
        "fields":[{"kind":"title","text":"Work"},{"kind":"tag","text":"猫","inline":true},
          {"kind":"body","text":"Comment"}]
    });
    let lookup = send(request.clone());
    assert_eq!(
        lookup["output"]["plans"][0]["dictionary"]["tags"],
        json!(["猫"])
    );
    request["dictionary"] = json!([{"tag":"猫","displayName":"Cat","source":"user_manual"}]);
    let job = send(request.clone());
    assert_eq!(
        job["output"]["plans"][0]["parallelProviders"],
        json!([0, 1])
    );
    assert_eq!(
        job["output"]["plans"][0]["texts"],
        json!(["Work", "Comment"])
    );
    assert_eq!(job["snapshot"]["data"]["pending"], 1);
    let stale = send(
        json!({"op":"translated","ticket":lookup["output"]["ticket"],"display":"","replies":[]}),
    );
    assert_eq!(stale["snapshot"], job["snapshot"]);
    assert!(stale["output"].is_null());
    let partial = send(
        json!({"op":"translated","ticket":job["output"]["ticket"],"display":"",
        "replies":[{"texts":["作品",null],"providers":[1,null]}]}),
    );
    assert_eq!(partial["output"]["failed"], true);
    assert_eq!(
        partial["output"]["texts"],
        json!(["作品", "Cat", "Comment"])
    );
    request["settings"]["detailSession"]["previous"] = partial["output"]["session"].clone();
    request["settings"]["detailSession"]["intent"] = "retry".into();
    request["automatic"] = false.into();
    let retry = send(request);
    assert_eq!(retry["output"]["plans"][0]["texts"], json!(["Comment"]));
    let complete = send(
        json!({"op":"translated","ticket":retry["output"]["ticket"],"display":"",
      "replies":[{"texts":["评论"],"providers":[0]}]}),
    );
    assert_eq!(complete["snapshot"]["data"]["pending"], 0);
    assert_eq!(complete["output"]["failed"], false);
    assert_eq!(complete["output"]["texts"], json!(["作品", "Cat", "评论"]));
}

#[test]
fn apple_error_resumes_the_stored_provider_plan_through_facade() {
    let _lock = FACADE.lock().unwrap();
    let mut request = json!({
        "op":"translate","key":"translation-apple","target":"zh-CN","automatic":true,
        "settings":{"automatic":true,"engine":"apple","fallbacks":["baidu"],
          "detailSession":{"work":"illust:44","source":"pixiv","intent":"sync",
            "capabilities":{"apple":true,"cloud":true,"baidu":true,"microsoft":false}}},
        "fields":[{"kind":"author","text":"Author"}]
    });
    let job = send(request.clone());
    assert_eq!(
        job["output"]["plans"],
        json!([{"apple":{"source":"ja","target":"zh-CN","texts":["Author"]}}])
    );
    let phase = send(
        json!({"op":"translated","ticket":job["output"]["ticket"],"display":"","replies":[null]}),
    );
    request["settings"]["detailSession"]["phase"] = phase["output"]["next"].clone();
    let fallback = send(request);
    assert_eq!(
        fallback["output"]["plans"][0]["providers"],
        json!([{"provider":"baidu","useStoredCredentials":true}])
    );
    let final_reply = send(
        json!({"op":"translated","ticket":fallback["output"]["ticket"],"display":"",
        "replies":[{"texts":["作者"],"providers":[0]}]}),
    );
    assert_eq!(final_reply["output"]["texts"], json!(["作者"]));
    assert_eq!(final_reply["output"]["origins"][0]["provider"], "baidu");
}
