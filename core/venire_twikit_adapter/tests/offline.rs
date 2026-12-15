use serde_json::{Value, json};
use twikit::{Timeline, Tweet, User};
use venire_social_core::{XMedia, XMediaKind, XPage, XPost, XUser};
use venire_twikit_adapter::{ParseError, parse_post_entries, parse_posts, parse_users};

fn single() -> Value {
    serde_json::from_str(include_str!("fixtures/single.json")).unwrap()
}

fn search(instructions: Value) -> Value {
    json!({"data":{"search_by_raw_query":{"search_timeline":{"timeline":{
        "instructions": instructions
    }}}}})
}

fn home(instructions: Value) -> Value {
    json!({"data":{"home":{"home_timeline_urt":{"instructions":instructions}}}})
}

fn entries(rows: Value) -> Value {
    search(json!([{"type":"TimelineAddEntries", "entries":rows}]))
}

fn tweet(id: &str) -> Value {
    json!({"rest_id":id, "legacy":{"user_id_str":"legacy-author","full_text":format!("post {id}")}})
}

fn post_item(value: Value) -> Value {
    json!({"itemType":"TimelineTweet","tweet_results":{"result":value}})
}

fn post_entry(value: Value) -> Value {
    json!({"content":{"itemContent":post_item(value)}})
}

fn user_entry(value: Value) -> Value {
    json!({"content":{"itemContent":{"itemType":"TimelineUser","user_results":{"result":value}}}})
}

fn posts(raw: Value) -> Result<XPage<XPost>, ParseError> {
    parse_posts(&Timeline::empty(raw))
}

#[test]
fn one_slot_is_one_post_even_with_author_quote_and_untrusted_items() {
    let raw = single();
    let outer = raw
        .pointer(concat!(
            "/data/user/result/timeline_v2/timeline/instructions/0/entries/1",
            "/content/itemContent/tweet_results/result"
        ))
        .unwrap();
    // 0.1.0 can construct Tweet from the author object solely because it has an id.
    let author = Tweet::from_value(outer["core"]["user_results"]["result"].clone()).unwrap();
    let quote = Tweet::from_value(outer["quoted_status_result"]["result"].clone()).unwrap();
    let timeline = Timeline::new(vec![author, quote], Some("wrong".into()), None, raw);
    let page = parse_posts(&timeline).unwrap();
    assert_eq!(
        page,
        XPage {
            items: vec![XPost {
                id: "p1".into(),
                author_id: "u1".into(),
                author_handle: Some("synthetic_one".into()),
                author_name: Some("Author One".into()),
                author_avatar_url: None,
                author_following: None,
                text: "Outer post".into(),
                created_at: Some("2026-01-01T00:00:00Z".into()),
                media_urls: vec!["https://example.invalid/outer.png".into()],
                media: vec![XMedia {
                    kind: XMediaKind::Photo,
                    preview_url: Some("https://example.invalid/outer.png".into()),
                    playback_url: None,
                    width: None,
                    height: None,
                    duration_ms: None,
                }],
                favorited: None,
                favorite_count: None,
                reply_count: None,
                retweet_count: None,
            }],
            next_cursor: Some("next+/==".into()),
            source: "x".into(),
        }
    );
    let detailed = parse_post_entries(&timeline).unwrap();
    assert_eq!(detailed.items.len(), 1);
    assert_eq!(detailed.next_cursor, page.next_cursor);
    assert_eq!(detailed.source, page.source);
    let row = &detailed.items[0];
    assert_eq!(row.post, page.items[0]);
    assert_eq!(
        row.author,
        Some(XUser {
            id: "u1".into(),
            handle: "synthetic_one".into(),
            name: Some("Author One".into()),
            description: Some("Synthetic biography".into()),
            profile_image_url: None,
            following: None,
        })
    );
    let quoted = row.quoted.as_ref().unwrap();
    assert_eq!(
        (&*quoted.id, &*quoted.author_id, &*quoted.text),
        ("p2", "u2", "Quoted post")
    );
    assert_eq!(quoted.media_urls, ["https://example.invalid/quoted.png"]);
    assert!(row.retweeted.is_none());
}

#[test]
fn home_following_slots_keep_cursor_media_author_and_liked_state() {
    let mut item = tweet("home-post");
    item["core"] = json!({"user_results":{"result":{
        "rest_id":"author-1",
        "core":{"screen_name":"followed_artist","name":"Followed Artist"},
        "avatar":{"image_url":"https://example.invalid/avatar.jpg"},
        "relationship_perspectives":{"following":true}
    }}});
    item["legacy"]["favorited"] = json!(true);
    item["legacy"]["favorite_count"] = json!(41);
    item["legacy"]["reply_count"] = json!(5);
    item["legacy"]["retweet_count"] = json!(8);
    item["legacy"]["extended_entities"] = json!({"media":[
        {
            "id_str":"photo-1",
            "type":"photo",
            "media_url_https":"https://example.invalid/photo.jpg",
            "original_info":{"width":640,"height":480}
        },
        {
            "id_str":"video-1",
            "type":"video",
            "media_url_https":"https://example.invalid/video-thumb.jpg",
            "original_info":{"width":1280,"height":720},
            "video_info":{"duration_millis":5000,"variants":[
                {"url":"https://example.invalid/video.mp4","bitrate":900000,"content_type":"video/mp4"}
            ]}
        }
    ]});
    let raw = home(json!([{"type":"TimelineAddEntries","entries":[
        post_entry(item),
        {"entryId":"cursor-bottom-1","content":{"itemContent":{"cursorType":"Bottom","value":"following-next"}}}
    ]}]));
    let page = posts(raw).unwrap();
    assert_eq!(page.next_cursor.as_deref(), Some("following-next"));
    let post = &page.items[0];
    assert_eq!(post.author_handle.as_deref(), Some("followed_artist"));
    assert_eq!(post.author_name.as_deref(), Some("Followed Artist"));
    assert_eq!(
        post.author_avatar_url.as_deref(),
        Some("https://example.invalid/avatar.jpg")
    );
    assert_eq!(post.author_following, Some(true));
    assert_eq!(post.favorited, Some(true));
    assert_eq!(post.favorite_count, Some(41));
    assert_eq!(post.reply_count, Some(5));
    assert_eq!(post.retweet_count, Some(8));
    assert_eq!(post.media.len(), 2);
    assert_eq!(post.media[0].kind, XMediaKind::Photo);
    assert_eq!(post.media[0].width, Some(640));
    assert_eq!(post.media[1].kind, XMediaKind::Video);
    assert_eq!(post.media[1].duration_ms, Some(5000));
    assert_eq!(
        post.media[1].playback_url.as_deref(),
        Some("https://example.invalid/video.mp4")
    );

    let following = posts(home(json!([{"type":"TimelineAddEntries","entries":[
        post_entry(tweet("following-post")),
        {"entryId":"cursor-bottom-2","content":{"itemContent":{"cursorType":"Bottom","value":"home-next"}}}
    ]}])))
    .unwrap();
    assert_eq!(following.items[0].id, "following-post");
    assert_eq!(following.next_cursor.as_deref(), Some("home-next"));
}

#[test]
fn user_search_uses_core_per_field_and_can_fall_back_to_legacy() {
    let raw = entries(json!([
        user_entry(json!({"rest_id":"1","core":{"screen_name":"first","name":"One"}})),
        user_entry(json!({"rest_id":"2","core":{"screen_name":"second"},
            "legacy":{"screen_name":"old","name":"Two","description":"bio"}})),
        user_entry(json!({"id_str":"3","core":{"screen_name":" ","description":"new"},
            "legacy":{"screen_name":"third","name":"Three","description":"old"}})),
        {"entryId":"cursor-bottom-1","content":{"itemContent":{"value":"next-user"}}}
    ]));
    let page = parse_users(&Timeline::<User>::empty(raw)).unwrap();
    assert_eq!(
        page.items
            .iter()
            .map(|u| (&*u.id, &*u.handle, u.name.as_deref()))
            .collect::<Vec<_>>(),
        [
            ("1", "first", Some("One")),
            ("2", "second", Some("Two")),
            ("3", "third", Some("Three"))
        ]
    );
    assert_eq!(page.items[1].description.as_deref(), Some("bio"));
    assert_eq!(page.items[2].description.as_deref(), Some("new"));
    assert_eq!(page.source, "x");
    assert_eq!(page.next_cursor.as_deref(), Some("next-user"));
}

#[test]
fn retweet_preserves_outer_identity_and_nested_original() {
    let mut outer = tweet("share");
    outer["legacy"]["retweeted_status_result"] = json!({"result":{
        "__typename":"TweetWithVisibilityResults","tweet":tweet("original")
    }});
    outer["core"] =
        json!({"user_results":{"result":{"rest_id":"sharer","core":{"screen_name":"handle"}}}});
    let raw = entries(json!([post_entry(outer)]));
    let timeline = Timeline::empty(raw);
    let plain = parse_posts(&timeline).unwrap();
    assert_eq!(plain.items.len(), 1);
    let detailed = parse_post_entries(&timeline).unwrap();
    assert_eq!(detailed.items.len(), 1);
    let row = &detailed.items[0];
    assert_eq!(plain.items[0], row.post);
    assert_eq!(
        (&*row.post.id, &*row.post.author_id, &*row.post.text),
        ("share", "sharer", "post share")
    );
    assert!(row.quoted.is_none());
    let original = row.retweeted.as_ref().unwrap();
    assert_eq!(
        (&*original.id, &*original.author_id, &*original.text),
        ("original", "legacy-author", "post original")
    );
}

#[test]
fn note_text_and_extended_media_stay_on_their_post() {
    let mut item = tweet("long");
    item["note_tweet"] = json!({"note_tweet_results":{"result":{"text":"complete text"}}});
    item["legacy"]["entities"] = json!({"media":[{"media_url":"preview"}]});
    item["legacy"]["extended_entities"] = json!({"media":[
        {"media_url_https":"https://example.invalid/first"},
        {"media_url":"https://example.invalid/second"}
    ]});
    let wrapper = json!({"__typename":"TweetWithVisibilityResults","tweet":item});
    let page = posts(entries(json!([post_entry(wrapper)]))).unwrap();
    assert_eq!(page.items[0].text, "complete text");
    assert_eq!(
        page.items[0].media_urls,
        [
            "https://example.invalid/first",
            "https://example.invalid/second"
        ]
    );

    let mut fallback = tweet("short");
    fallback["legacy"]["extended_entities"] = json!({"media":[]});
    fallback["legacy"]["entities"] = json!({"media":[{"media_url":"preview"}]});
    let page = posts(entries(json!([post_entry(fallback)]))).unwrap();
    assert_eq!(page.items[0].media_urls, ["preview"]);
}

#[test]
fn modules_and_pins_only_contribute_explicit_items_in_order() {
    let mut raw = search(json!([
        {"type":"TimelinePinEntry","entry":post_entry(tweet("pin"))},
        {"type":"TimelineAddEntries","entries":[
            {"content":{"entryType":"TimelineTimelineModule","items":[
                {"item":{"itemContent":post_item(tweet("in-module"))}}
            ]}}
        ]},
        {"type":"TimelineAddToModule","moduleItems":[{"item":{"itemContent":post_item(tweet("more"))}}]}
    ]));
    raw["other"] = json!({"instructions":[{"type":"TimelineAddEntries","entries":[post_entry(tweet("trap"))]}],
        "cursorType":"Bottom","value":"unrelated"});
    let page = posts(raw).unwrap();
    assert_eq!(
        page.items.iter().map(|p| p.id.as_str()).collect::<Vec<_>>(),
        ["pin", "in-module", "more"]
    );
    assert_eq!(page.next_cursor, None);
}

#[test]
fn explicit_empty_page_is_valid_even_when_items_disagree() {
    let mut empty = entries(json!([]));
    empty["errors"] = json!([]);
    let page = Timeline::new(
        vec![Tweet::from_value(tweet("stale")).unwrap()],
        None,
        None,
        empty,
    );
    assert!(parse_posts(&page).unwrap().items.is_empty());
    for raw in [
        search(json!([])),
        search(json!([{"type":"TimelineTerminateTimeline","direction":"Bottom"}])),
        entries(json!([{"content":{"cursorType":"Top","value":"previous"}}])),
        json!({"data":{"user":{"result":{"timeline":{"timeline":{"instructions":[]}}}}}}),
    ] {
        let page = posts(raw.clone()).unwrap();
        assert!(page.items.is_empty());
        assert_eq!(page.next_cursor, None);
        assert!(parse_users(&Timeline::empty(raw)).unwrap().items.is_empty());
    }
}

#[test]
fn cursor_only_empty_page_and_replacement_keep_the_exact_bottom_value() {
    let bottom = json!({"content":{"cursorType":"Bottom","value":"old"}});
    let page = posts(entries(json!([bottom]))).unwrap();
    assert!(page.items.is_empty());
    assert_eq!(page.next_cursor.as_deref(), Some("old"));
    let raw = search(json!([
        {"type":"TimelineAddEntries","entries":[bottom]},
        {"type":"TimelineReplaceEntry","entry":{"content":{"cursorType":"Bottom","value":"T/+=%"}}},
        {"type":"TimelineReplaceEntry","entry":{"content":{"cursorType":"Top","value":"prev"}}}
    ]));
    assert_eq!(posts(raw).unwrap().next_cursor.as_deref(), Some("T/+=%"));
    let ended = search(json!([
        {"type":"TimelineAddEntries","entries":[bottom]},
        {"type":"TimelineTerminateTimeline","direction":"Bottom"}
    ]));
    assert_eq!(posts(ended).unwrap().next_cursor, None);
}

#[test]
fn graphql_errors_win_over_missing_empty_or_valid_data() {
    for mut raw in [json!({}), entries(json!([])), single()] {
        raw["errors"] = json!([{"message":"synthetic failure"}]);
        assert_eq!(posts(raw.clone()), Err(ParseError::Upstream(1)));
        assert_eq!(
            parse_post_entries(&Timeline::empty(raw.clone())),
            Err(ParseError::Upstream(1))
        );
        assert_eq!(
            parse_users(&Timeline::empty(raw)),
            Err(ParseError::Upstream(1))
        );
    }
    for bad_errors in [json!(null), json!({}), json!(false)] {
        let mut raw = entries(json!([]));
        raw["errors"] = bad_errors;
        assert_eq!(posts(raw), Err(ParseError::Invalid("errors")));
    }
}

#[test]
fn malformed_envelopes_and_unknown_structure_are_never_empty_pages() {
    let mut ambiguous = single();
    ambiguous["data"]["timeline"] = json!({"instructions":[]});
    for raw in [
        Value::Null,
        json!({}),
        json!({"data":null}),
        json!({"data":{"unknown":{"instructions":[]}}}),
        ambiguous,
        search(json!({})),
        search(json!([{}])),
        search(json!([{"type":"Unknown","entries":[]}])),
        search(json!([{"type":"TimelineAddEntries"}])),
        search(json!([{"type":"TimelinePinEntry"}])),
        search(json!([{"type":"TimelineReplaceEntry","entry":post_entry(tweet("replacement"))}])),
        search(json!([{"type":"TimelineTerminateTimeline","direction":"unknown"}])),
        entries(json!({})),
        entries(json!([{}])),
        entries(json!([{"content":{"unrelated":{"result":tweet("trap")}}}])),
        entries(json!([{"content":{"items":[{"item":{}}]}}])),
        entries(json!([{"content":{"itemContent":{"tweet_results":{}}}}])),
        entries(json!([post_entry(json!(null))])),
    ] {
        assert!(
            matches!(posts(raw.clone()), Err(ParseError::Invalid(_))),
            "{raw}"
        );
        assert!(
            matches!(
                parse_users(&Timeline::empty(raw.clone())),
                Err(ParseError::Invalid(_))
            ),
            "{raw}"
        );
    }
}

#[test]
fn bad_cursor_cannot_pass_for_end_of_results() {
    for rows in [
        json!([{"content":{"cursorType":"Bottom"}}]),
        json!([{"content":{"cursorType":"Bottom","value":" "}}]),
        json!([{"content":{"cursorType":"Bottom","value":42}}]),
        json!([{"content":{"entryType":"TimelineTimelineCursor","value":"no direction"}}]),
        json!([{"entryId":"cursor-top-1","content":{"cursorType":"Bottom","value":"conflict"}}]),
        json!([{"content":{"cursorType":"Top","itemContent":{"cursorType":"Bottom","value":"conflict"}}}]),
        json!([{"content":{"cursorType":"Bottom","value":"a"}},{"content":{"cursorType":"Bottom","value":"b"}}]),
    ] {
        assert!(matches!(posts(entries(rows)), Err(ParseError::Invalid(_))));
    }
}

#[test]
fn invalid_or_unexpected_records_fail_the_whole_page() {
    let mut bad_author = tweet("wrong-author");
    bad_author["core"] = json!({"user_results":{"result":{"__typename":"Tweet","rest_id":"post"}}});
    for malformed in [
        bad_author,
        json!({"__typename":"User","tweet":tweet("not-a-wrapper")}),
        json!({"rest_id":"alone"}),
        json!({"rest_id":"p","legacy":{"full_text":"no author"}}),
        json!({"rest_id":"p","legacy":{"user_id_str":"no text"}}),
        json!({"__typename":"TweetTombstone"}),
        json!({"__typename":"User","rest_id":"u","legacy":{"full_text":"wrong kind","user_id_str":"u"}}),
        tweet(" "),
    ] {
        let raw = entries(json!([post_entry(tweet("ok")), post_entry(malformed)]));
        assert!(matches!(posts(raw), Err(ParseError::Invalid(_))));
    }
    for key in ["entities", "extended_entities"] {
        for media in [
            json!({}),
            json!([{"media_url":"ok"},{}]),
            json!([{"media_url_https":" "}]),
        ] {
            let mut item = tweet("bad-media");
            item["legacy"][key] = json!({"media":media});
            assert!(matches!(
                posts(entries(json!([post_entry(item)]))),
                Err(ParseError::Invalid(_))
            ));
        }
    }
    for invalid in [
        json!({"rest_id":"no-handle"}),
        json!({"core":{"screen_name":"no-id"}}),
        json!({"rest_id":"wrong","__typename":"Tweet","core":{"screen_name":"fake"}}),
    ] {
        let raw = entries(json!([user_entry(invalid)]));
        assert!(parse_users(&Timeline::empty(raw)).is_err());
    }
    assert!(parse_users(&Timeline::empty(single())).is_err());
    assert!(
        posts(entries(json!([user_entry(
            json!({"rest_id":"u","core":{"screen_name":"u"}})
        )])))
        .is_err()
    );
}

#[test]
fn invalid_embedded_target_is_not_silently_dropped_from_details() {
    let mut outer = tweet("outer");
    outer["quoted_status_result"] = json!({"result":{}});
    let raw = entries(json!([post_entry(outer)]));
    assert_eq!(
        parse_post_entries(&Timeline::empty(raw)),
        Err(ParseError::Invalid("/quoted_status_result"))
    );
    let mut share = tweet("share");
    share["legacy"]["retweeted_status_result"] =
        json!({"result":{"__typename":"User","tweet":tweet("wrong")}});
    let page = Timeline::empty(entries(json!([post_entry(share)])));
    assert!(parse_post_entries(&page).is_err());
}

#[test]
fn quoted_post_only_gets_a_row_when_it_has_its_own_slot() {
    let mut outer = tweet("outer");
    let target = tweet("also-listed");
    outer["quoted_status_result"] = json!({"result":target});
    let raw = entries(json!([post_entry(outer), post_entry(target)]));
    let page = parse_post_entries(&Timeline::empty(raw)).unwrap();
    assert_eq!(page.items.len(), 2);
    assert_eq!(page.items[0].post.id, "outer");
    assert_eq!(page.items[1].post.id, "also-listed");
    assert_eq!(page.items[0].quoted.as_ref(), Some(&page.items[1].post));
}
