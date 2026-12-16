use crate::{rpc::XService, transport::Request, *};
use async_trait::async_trait;
use serde_json::{Value, json};
use std::sync::atomic::{AtomicU32, Ordering};

const KEY: &str = "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
fn cookies() -> Value {
    json!([{"name":"auth_token","value":"fixture-token","domain":".x.com"},
        {"name":"ct0","value":"fixture-csrf","domain":"x.com"}])
}

#[test]
fn invalid_input_is_rejected() {
    let broker = XSessionBroker::new();
    for (field, v) in [
        ("expirationDate", json!(1)),
        ("value", json!("x; a=b")),
        ("domain", json!("twitter.com")),
        ("domain", json!("not-x.com")),
        ("value", json!("bad\nvalue")),
    ] {
        let mut input = cookies();
        input[0][field] = v;
        assert!(
            broker
                .import_cookie_editor_json(&input.to_string())
                .is_err()
        );
    }
}

#[test]
fn social_media_and_interaction_state_round_trip_in_camel_case() {
    let post = XPost {
        id: "post-1".into(),
        author_id: "user-1".into(),
        author_handle: Some("artist".into()),
        author_name: Some("Artist".into()),
        author_avatar_url: Some("https://example.invalid/avatar.jpg".into()),
        author_following: Some(true),
        text: "hello".into(),
        created_at: None,
        media_urls: vec!["https://example.invalid/post.jpg".into()],
        media: vec![XMedia {
            kind: XMediaKind::Video,
            preview_url: Some("https://example.invalid/post-thumb.jpg".into()),
            playback_url: Some("https://example.invalid/post.mp4".into()),
            width: Some(1280),
            height: Some(720),
            duration_ms: Some(4_000),
            ..Default::default()
        }],
        favorited: Some(true),
        favorite_count: Some(12),
        reply_count: Some(3),
        retweet_count: Some(4),
        ..Default::default()
    };
    let value = serde_json::to_value(&post).unwrap();
    assert_eq!(value["authorHandle"], "artist");
    assert_eq!(value["authorFollowing"], true);
    assert_eq!(value["favorited"], true);
    assert_eq!(value["favoriteCount"], 12);
    assert_eq!(value["media"][0]["kind"], "video");
    assert_eq!(
        value["media"][0]["previewUrl"],
        "https://example.invalid/post-thumb.jpg"
    );
    assert_eq!(
        value["media"][0]["playbackUrl"],
        "https://example.invalid/post.mp4"
    );
    assert_eq!(serde_json::from_value::<XPost>(value).unwrap(), post);

    let user = XUser {
        id: "user-1".into(),
        handle: "artist".into(),
        name: Some("Artist".into()),
        description: None,
        profile_image_url: Some("https://example.invalid/avatar.jpg".into()),
        following: Some(true),
        ..Default::default()
    };
    let value = serde_json::to_value(&user).unwrap();
    assert_eq!(
        value["profileImageUrl"],
        "https://example.invalid/avatar.jpg"
    );
    assert_eq!(value["following"], true);
    assert_eq!(serde_json::from_value::<XUser>(value).unwrap(), user);
}

async fn import<T: XTransport>(svc: &XService<T>) -> Value {
    let result = svc
        .dispatch(
            "x.session.importBrowserJson",
            &json!({"browserJson":cookies().to_string(),"key":KEY}),
        )
        .await;
    assert_eq!(result["ok"], true);
    assert!(!result.to_string().contains("fixture-"));
    result["data"].clone()
}

#[tokio::test]
async fn two_devices_restore_and_revoke() {
    let source = XService::default();
    let dest = XService::default();
    let data = import(&source).await;
    let mut copy = json!({"envelope":data["envelope"],"key":KEY});
    for field in ["reference", "ciphertext", "nonce", "version"] {
        let mut bad = copy.clone();
        bad["envelope"][field] = json!("broken");
        assert_eq!(
            dest.dispatch("x.session.sync", &bad).await["error"]["code"],
            "X_SYNC_FAILED"
        );
    }
    copy["key"] = json!("BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBA=");
    assert_eq!(
        dest.dispatch("x.session.sync", &copy).await["error"]["code"],
        "X_SYNC_FAILED"
    );
    copy["key"] = json!(KEY);
    assert_eq!(
        dest.dispatch("x.session.sync", &copy).await["data"]["sessionRef"],
        data["sessionRef"]
    );
    let params = json!({"sessionRef":data["sessionRef"]});
    assert_eq!(
        dest.dispatch("x.session.revoke", &params).await["data"]["revoked"],
        true
    );
    assert_eq!(
        dest.dispatch("x.account", &params).await["error"]["code"],
        "X_AUTHENTICATION_REQUIRED"
    );
    assert_eq!(
        source.dispatch("x.capabilities", &params).await["data"]["authenticated"],
        true
    );
}

#[tokio::test]
async fn default_build_keeps_local_state_without_advertising_a_transport() {
    let service = XService::default();
    let session = import(&service).await;
    let params = json!({"sessionRef":session["sessionRef"],"query":"test","targetId":"42"});
    for (input, authenticated) in [(json!({}), false), (params.clone(), true)] {
        let response = service.dispatch("x.capabilities", &input).await;
        let data = &response["data"];
        assert_eq!(data["transport"], "none");
        assert_eq!(data["authenticated"], authenticated);
        for key in [
            "available",
            "searchPosts",
            "searchUsers",
            "userTimeline",
            "like",
            "follow",
        ] {
            assert_eq!(data[key], false, "{key}");
        }
        assert!(data.get("search_posts").is_none());
        assert!(data.get("search_users").is_none());
        assert!(data.get("user_timeline").is_none());
    }
    for method in ["x.account", "x.searchPosts", "x.like", "x.follow"] {
        let response = service.dispatch(method, &params).await;
        assert_eq!(response["error"]["code"], "X_UNAVAILABLE");
        assert_eq!(response["error"]["retryable"], false);
    }
}

#[cfg(xsh_archive)]
#[tokio::test]
async fn actual_go_abi_no_network() {
    use zeroize::Zeroizing;
    for _ in 0..4 {
        let raw = native::invoke(Zeroizing::new(br#"{"op":"account"}"#.to_vec()))
            .await
            .unwrap();
        assert_eq!(
            serde_json::from_slice::<Value>(&raw).unwrap()["error"],
            "authentication_required"
        );
    }
    let b = XSessionBroker::new();
    let r = b.import_cookie_editor_json(&cookies().to_string()).unwrap();
    let raw = json!({"op":"other","credentials":b.resolve(&r).unwrap().credentials});
    let result = native::invoke(Zeroizing::new(raw.to_string().into_bytes()))
        .await
        .unwrap();
    assert_eq!(
        serde_json::from_slice::<Value>(&result).unwrap()["error"],
        "unsupported"
    );
}

struct Fixture<'a>(&'a AtomicU32);
#[async_trait]
impl XTransport for Fixture<'_> {
    fn available(&self) -> bool {
        true
    }
    async fn execute(
        &self,
        _: &XRequestSession,
        request: Request<'_>,
    ) -> Result<Value, XTransportError> {
        self.0.fetch_add(1, Ordering::Relaxed);
        let v = json!(request);
        if v["value"] == "77" {
            return std::future::pending().await;
        }
        if v["value"] == "88" {
            return Err(XTransportError::ResultUnknown);
        }
        let user = json!({"id":"1","handle":"somebody","bio":"profile","private":"not-for-dto"});
        Ok(match v["op"].as_str().unwrap() {
            "account" => user,
            "searchUsers" => json!({"users":[user],"cursor_bottom":"after"}),
            "searchPosts" | "userTimeline" | "homeTimeline" | "followingTimeline" => {
                json!({"tweets":[{"id":"2","authorId":"1","text":"example","createdAt":"2026-12-15T00:00:00Z","mediaUrls":["https://example.invalid/image"],"media":[{"kind":"photo","previewUrl":"https://example.invalid/image","playbackUrl":null,"width":640,"height":480,"durationMs":null}]}],"cursor_bottom":"after"})
            }
            "like" | "unlike" | "follow" | "unfollow" => json!(true),
            _ => unreachable!(),
        })
    }
}

#[tokio::test]
async fn operations_and_pagination() {
    let calls = AtomicU32::new(0);
    let svc = XService::new(Fixture(&calls));
    assert_eq!(
        svc.dispatch("x.capabilities", &json!({})).await["data"]["transport"],
        "custom"
    );
    let caps = svc
        .dispatch(
            "x.capabilities",
            &json!({"sessionRef":import(&svc).await["sessionRef"]}),
        )
        .await;
    assert_eq!(caps["data"]["searchPosts"], true);
    assert_eq!(caps["data"]["searchUsers"], true);
    assert_eq!(caps["data"]["userTimeline"], true);
    assert!(caps["data"].get("search_posts").is_none());
    let mut p = json!({"query":"test","limit":10,"cursor":"before","userId":"1","targetId":"2"});
    assert_eq!(
        svc.dispatch("x.searchPosts", &p).await["error"]["code"],
        "X_AUTHENTICATION_REQUIRED"
    );
    p["sessionRef"] = import(&svc).await["sessionRef"].clone();
    for (method, field, value) in [
        ("x.searchUsers", "query", json!(" ")),
        ("x.searchPosts", "limit", json!(0)),
        ("x.follow", "targetId", json!("no")),
        ("x.userTimeline", "userId", json!("")),
    ] {
        let mut bad = p.clone();
        bad[field] = value;
        assert_eq!(
            svc.dispatch(method, &bad).await["error"]["code"],
            "X_INVALID_ARGUMENT"
        );
    }
    assert_eq!(calls.load(Ordering::Relaxed), 0);
    assert_eq!(
        svc.dispatch("x.account", &p).await["data"]["description"],
        "profile"
    );
    for method in [
        "x.searchPosts",
        "x.userTimeline",
        "x.homeTimeline",
        "x.followingTimeline",
        "x.searchUsers",
    ] {
        let mut timeline_params = p.clone();
        if matches!(method, "x.homeTimeline" | "x.followingTimeline") {
            timeline_params.as_object_mut().unwrap().remove("query");
            timeline_params.as_object_mut().unwrap().remove("userId");
        }
        let page = svc.dispatch(method, &timeline_params).await;
        assert_eq!(page["data"]["nextCursor"], "after");
        assert_eq!(page["data"]["source"], "x");
        assert!(!page.to_string().contains("not-for-dto"));
        if method != "x.searchUsers" {
            assert_eq!(page["data"]["items"][0]["authorId"], "1");
            assert!(page["data"]["items"][0].get("author_id").is_none());
            assert_eq!(
                page["data"]["items"][0]["createdAt"],
                "2026-12-15T00:00:00Z"
            );
            assert_eq!(
                page["data"]["items"][0]["mediaUrls"][0],
                "https://example.invalid/image"
            );
            assert_eq!(page["data"]["items"][0]["media"][0]["kind"], "photo");
            assert_eq!(page["data"]["items"][0]["media"][0]["width"], 640);
            assert!(page["data"]["items"][0].get("media_urls").is_none());
        }
    }
    for method in ["x.like", "x.unlike", "x.follow", "x.unfollow"] {
        assert_eq!(svc.dispatch(method, &p).await["data"]["status"], "success");
    }
    p["targetId"] = json!("88");
    let failed = svc.dispatch("x.like", &p).await;
    assert_eq!(failed["error"]["code"], "X_RESULT_UNKNOWN");
    assert_eq!(failed["error"]["retryable"], false);
    assert_eq!(calls.load(Ordering::Relaxed), 11);
}

#[tokio::test]
async fn cancel_read_vs_write() {
    let calls = AtomicU32::new(0);
    let svc = XService::new(Fixture(&calls));
    let p = json!({"sessionRef":import(&svc).await["sessionRef"],"requestId":"first","targetId":"77","query":"77"});
    for (op, code) in [
        ("x.searchPosts", "X_CANCELLED"),
        ("x.like", "X_RESULT_UNKNOWN"),
    ] {
        let (result, cancel) = tokio::join!(biased;svc.dispatch(op,&p),svc.dispatch("x.cancel",&p));
        assert_eq!(cancel["data"]["cancelled"], true);
        assert_eq!(result["error"]["code"], code);
    }
}

#[tokio::test]
async fn unbounded_requests_finish_with_read_or_unknown_write_timeout() {
    let calls = AtomicU32::new(0);
    let svc = XService::new(Fixture(&calls));
    let reference = import(&svc).await["sessionRef"].clone();
    let p = json!({"sessionRef":reference,"query":"77","targetId":"77"});
    assert_eq!(
        svc.dispatch("x.searchPosts", &p).await["error"]["code"],
        "X_REQUEST_FAILED"
    );
    assert_eq!(
        svc.dispatch("x.like", &p).await["error"]["code"],
        "X_RESULT_UNKNOWN"
    );
}
