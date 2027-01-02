use super::*;
use crate::{VenireEvent, VenireStateRuntime};
use serde_json::json;

fn send(rt: &VenireStateRuntime, raw: Value) -> u64 {
    rt.dispatch(VenireEvent::Bubbles(serde_json::from_value(raw).unwrap()))
        .unwrap()
}

#[test]
fn restore_sparse_ids_and_preserve_extension_fields_without_leaking_them() {
    let rt = VenireStateRuntime::buffered();
    send(
        &rt,
        json!({"op":"restore","state":{"state":{"version":42,"workspaces":[
        {"workspaceId":"ws-2","kind":"artist","artistId":"77","opaque":[1,2],"localDetailStack":["i:1"]},
        {"workspaceId":"ws-2","kind":"artist"}],"selectedWorkspaceId":"ws-2","focusStack":["gone","ws-2"],"windowMode":"fullscreen","barState":"stashed"}}}),
    );
    assert!(rt.drain_host_buffer().is_empty());
    let view = rt.view().data.bubbles;
    assert_eq!(view.bar_state, BubbleBarVisualState::Stashed);
    assert_eq!(view.focus_stack, vec!["ws-2"]);
    assert_eq!(view.detail_id.as_deref(), Some("i:1"));
    assert!(!json!(view).to_string().contains("opaque"));
    send(
        &rt,
        json!({"op":"openArtist","artistId":"88","artistName":"B"}),
    );
    assert_ne!(rt.view().data.bubbles.workspaces[0].workspace_id, "ws-2");
    let effects = rt.drain_host_buffer();
    assert_eq!(effects.len(), 1);
    let HostOperation::PersistBubbles { state: Some(data) } = &effects[0].operation else {
        panic!()
    };
    assert_eq!(data["version"], 42);
    assert_eq!(data["workspaces"][1]["opaque"], json!([1, 2]));
    assert!(data["workspaces"][1].get("dormant").is_none());
}

#[test]
fn image_bubble_keeps_its_root_below_links_and_after_collapse() {
    let rt = VenireStateRuntime::buffered();
    send(
        &rt,
        json!({"op":"openOrFocus","item":{"workspaceId":"image:42","kind":"custom",
        "customKind":"imageDetail","displayTitle":"title","preferredWindowMode":"floating",
        "metadata":{"artworkId":"illust:42","page":"3"}}}),
    );
    let view = || rt.view().data.bubbles;
    assert_eq!(view().detail_id.as_deref(), Some("illust:42"));
    assert_eq!(view().detail_page, 3);
    send(
        &rt,
        json!({"op":"openLocalDetail","workspaceId":"image:42","workId":"illust:83"}),
    );
    assert_eq!(view().detail_id.as_deref(), Some("illust:83"));
    assert_eq!(view().detail_page, 0);
    send(&rt, json!({"op":"navigateBackInWorkspace"}));
    assert_eq!(view().detail_page, 3);
    send(&rt, json!({"op":"navigateBackInWorkspace"}));
    assert!(view().selected_workspace_id.is_none());
    send(
        &rt,
        json!({"op":"selectWorkspace","workspaceId":"image:42"}),
    );
    assert_eq!(view().detail_id.as_deref(), Some("illust:42"));
    assert_eq!(view().detail_page, 3);
}

#[test]
fn back_pops_one_layer_and_retains_search() {
    let rt = VenireStateRuntime::buffered();
    send(
        &rt,
        json!({"op":"openSpecialPanel","panelKind":"search","singleInstance":true}),
    );
    send(
        &rt,
        json!({"op":"openArtist","artistId":"1","artistName":"A"}),
    );
    send(
        &rt,
        json!({"op":"openLocalDetail","workspaceId":"ws-2","workId":"w"}),
    );
    assert_eq!(rt.view().data.bubbles.detail_id.as_deref(), Some("w"));
    send(&rt, json!({"op":"toggleBarExpanded"}));
    for expected in [Some("ws-2"), Some("ws-2"), Some("ws-1"), None] {
        send(&rt, json!({"op":"navigateBackInWorkspace"}));
        let v = rt.view().data.bubbles;
        assert_eq!(v.selected_workspace_id.as_deref(), expected);
        assert!(v.workspaces[1].mounted);
    }
    assert_eq!(
        rt.view().data.bubbles.window_mode,
        WorkspaceWindowMode::Collapsed
    );
}

#[test]
fn invalid_or_redundant_transitions_are_atomic() {
    let rt = VenireStateRuntime::buffered();
    let before = rt.view();
    assert!(
        rt.dispatch(VenireEvent::Bubbles(BubbleEvent::SelectWorkspace {
            workspace_id: "missing".into()
        }))
        .is_err()
    );
    send(&rt, json!({"op":"setBarState","state":"collapsed"}));
    assert_eq!(before, rt.view());
    assert!(rt.drain_host_buffer().is_empty());
}

#[test]
fn pressure_evicts_oldest_without_writing_runtime_flags() {
    let rt = VenireStateRuntime::buffered();
    for _ in 0..3 {
        send(
            &rt,
            json!({"op":"openArtist","artistId":"1","artistName":"A","forceNew":true}),
        );
    }
    rt.drain_host_buffer();
    send(
        &rt,
        json!({"op":"trimUnderMemoryPressure","memorySnapshot":{"usedBytes":92,"maxBytes":100}}),
    );
    let view = rt.view().data.bubbles;
    assert_eq!(view.live_workspace_count, 1);
    assert_eq!(view.workspaces[0].ordinal, Some(1));
    assert!(!view.workspaces[0].dormant);
    assert!(!view.workspaces[2].mounted);
    assert!(rt.drain_host_buffer().is_empty());
}

#[test]
fn tap_drag_reentry_and_directional_cycle() {
    use gesture::*;
    let mut s = Sample {
        edge: Edge::Down,
        dx: 0.,
        dy: 0.,
        elapsed_ms: 240.,
        in_drop_zone: true,
        was_dragging: false,
    };
    assert_eq!(classify(s), Feedback::Idle);
    s.dy = 4.;
    assert_eq!(classify(s), Feedback::OverDropZone);
    s.was_dragging = true;
    s.dy = 0.;
    assert_eq!(classify(s), Feedback::Dragging);
    s.in_drop_zone = false;
    s.dy = 64.;
    assert_eq!(classify(s), Feedback::OverDropZone);
    s.edge = Edge::Up;
    assert_eq!(classify(s), Feedback::Dragging);
    s.was_dragging = false;
    s.dx = 90.;
    assert_eq!(classify(s), Feedback::Previous);
}

#[test]
fn collapsed_restore_cannot_revive_a_detail_or_obsolete_focus() {
    let rt = VenireStateRuntime::buffered();
    send(
        &rt,
        json!({"op":"restore","state":{"workspaces":[
        {"workspaceId":"ws-1","kind":"artist","artistId":"10","localDetailStack":["illust:1"]}],
        "focusStack":["ws-1"],"selectedWorkspaceId":"ws-1","windowMode":"collapsed"}}),
    );
    let v = rt.view().data.bubbles;
    assert!(v.detail_id.is_none() && v.selected_workspace_id.is_none());
    assert!(v.mounted_ids.is_empty() && v.focus_stack.is_empty());
    assert!(v.content_query("ws-1", 1).is_err());
    send(&rt, json!({"op":"selectWorkspace","workspaceId":"ws-1"}));
    assert_eq!(
        rt.view().data.bubbles.detail_request().unwrap().params,
        json!({"illustId":1})
    );
}

#[test]
fn artist_tabs_and_cursor_history_are_independent_and_never_persist_page_rows() {
    let rt = VenireStateRuntime::buffered();
    send(
        &rt,
        json!({"op":"openArtist","artistId":"13","artistName":"A"}),
    );
    let query = || rt.view().data.bubbles.content_query("ws-1", 42).unwrap();
    assert_eq!(query().request.method, "user.illustrations");
    rt.drain_host_buffer();
    send(
        &rt,
        json!({"op":"selectArtistTab","workspaceId":"ws-1","tab":"novels"}),
    );
    assert_eq!(query().request.method, "user.novels");
    let result = query().project(json!({"items":[{"id":99,"title":"Chapter","text":"secret"}],"nextCursor":"test?x=1&offset=33"})).unwrap();
    assert_eq!(result["next"], 33);
    assert_eq!(result["kind"], "chapters");
    assert!(result["items"][0].get("text").is_none());
    send(
        &rt,
        json!({"op":"contentPage","workspaceId":"ws-1","next":result["next"]}),
    );
    assert_eq!(query().request.params, json!({"userId":13,"offset":33}));
    let before = rt.view();
    assert!(
        rt.dispatch(VenireEvent::Bubbles(BubbleEvent::ContentPage {
            workspace_id: "ws-1".into(),
            next: Some(33)
        }))
        .is_err()
    );
    assert_eq!(before, rt.view());
    send(&rt, json!({"op":"contentPage","workspaceId":"ws-1"}));
    assert!(rt.drain_host_buffer().is_empty());
    send(
        &rt,
        json!({"op":"openArtist","artistId":"14","artistName":"B"}),
    );
    assert_eq!(query().request.method, "user.novels");
    assert_eq!(query().request.params["offset"], 0);
    assert_eq!(
        rt.view()
            .data
            .bubbles
            .content_query("ws-2", 42)
            .unwrap()
            .request
            .method,
        "user.illustrations"
    );
    assert!(!json!(rt.view()).to_string().contains("Chapter"));
}

#[test]
fn series_viewport_is_bounded_and_uses_disjoint_windows() {
    let rt = VenireStateRuntime::buffered();
    send(
        &rt,
        json!({"op":"openNovelSeries","seriesId":"22","seriesTitle":"Series"}),
    );
    let data = json!({"items":(0..10000).map(|i|json!({"id":i,"title":"ch"})).collect::<Vec<_>>()});
    let query = || {
        rt.view()
            .data
            .bubbles
            .content_query("series:22", 1)
            .unwrap()
    };
    let first = query().project(data.clone()).unwrap();
    assert_eq!(first["next"], 60);
    assert_eq!(first["items"].as_array().unwrap().len(), 60);
    send(
        &rt,
        json!({"op":"contentPage","workspaceId":"series:22","next":60}),
    );
    assert_eq!(query().project(data).unwrap()["items"][0]["id"], 60);
    assert!(json!(rt.view().data.bubbles).to_string().len() < 1024);
}

#[test]
fn recommendation_and_ranking_queries_are_scoped() {
    let rt = VenireStateRuntime::buffered();
    send(
        &rt,
        json!({"op":"openSpecialPanel","panelKind":"recommendedArtists","singleInstance":true}),
    );
    let authors = rt.view().data.bubbles.content_query("ws-1", 77).unwrap();
    assert_eq!(authors.request.params["accountId"], 77);
    assert_eq!(authors.request.params["recommendationType"], "artist");
    send(
        &rt,
        json!({"op":"openSpecialPanel","panelKind":"localRanking","singleInstance":true}),
    );
    let ranking = rt.view().data.bubbles.content_query("ws-2", 77).unwrap();
    assert!(ranking.ranking_request(&json!({})).is_none());
    let req = ranking
        .ranking_request(&json!({"lastLocalRankingPresetId":"saved"}))
        .unwrap();
    assert_eq!(req.params["presetId"], "saved");
    assert_eq!(req.method, "local_ranking.list");
}

#[test]
fn drag_samples_never_dispatch_or_enqueue_writes() {
    let rt = VenireStateRuntime::buffered();
    send(
        &rt,
        json!({"op":"openArtist","artistId":"3","artistName":"A"}),
    );
    rt.drain_host_buffer();
    let before = rt.view();
    for i in 0..10000 {
        let s = gesture::Sample {
            edge: gesture::Edge::Left,
            dx: -(i as f64),
            dy: 0.,
            elapsed_ms: 10.,
            in_drop_zone: false,
            was_dragging: false,
        };
        let hot = gesture::classify(std::hint::black_box(s)) == gesture::Feedback::OverDropZone;
        assert_eq!(hot, i >= 64);
    }
    assert_eq!(rt.view(), before);
    assert!(rt.drain_host_buffer().is_empty());
}

#[test]
fn tag_search_keeps_flutter_key_and_survives_ptilo_kind_allowlist() {
    let rt = VenireStateRuntime::buffered();
    let tag = json!({"op":"openTagSearch","tag":" #猫 "});
    send(&rt, tag.clone());
    let mut effects = rt.drain_host_buffer();
    let HostOperation::PersistBubbles { state: Some(state) } = effects.pop().unwrap().operation
    else {
        panic!()
    };
    assert_eq!(state["workspaces"][0]["kind"], "specialPanel");
    let restored = VenireStateRuntime::buffered();
    send(&restored, json!({"op":"restore","state":state}));
    send(&restored, tag);
    let view = restored.view().data.bubbles;
    assert_eq!(view.workspaces.len(), 1);
    assert_eq!(view.workspaces[0].workspace_id, "search_tag:pixiv:0:猫");
    assert_eq!(view.workspaces[0].search_query.as_deref(), Some("猫"));
    assert_eq!(view.workspaces[0].route.as_deref(), Some("search"));
}

#[test]
fn island_locks_axis_cycles_once_and_separates_close_from_collapse() {
    use gesture::*;
    let mut island = Island::default();
    let mut sample = |dx, dy, vy, release| {
        island.sample(
            IslandSample {
                dx,
                dy,
                vx: 0.,
                vy,
                release,
            },
            "ws-1",
        )
    };
    assert!(!sample(2., 3., 0., false).claimed);
    assert!(matches!(
        sample(-28., 4., 0., false).command,
        Some(BubbleEvent::SwipeCycleWorkspace { step: 1 })
    ));
    assert!(sample(-30., -90., -500., true).command.is_none());
    assert_eq!(sample(0., 36., 0., false).progress, 0.5);
    assert!(sample(0., 0., 0., true).command.is_none());
    assert!(matches!(
        sample(0., 16., 361., true).command,
        Some(BubbleEvent::SetWindowMode {
            mode: WorkspaceWindowMode::Collapsed
        })
    ));
    assert!(matches!(
        sample(0., -14., -381., true).command,
        Some(BubbleEvent::DismissWorkspace { .. })
    ));
}

#[test]
fn cold_start_keeps_chips_in_feed_and_preferences_control_future_writes() {
    let rt = VenireStateRuntime::buffered();
    send(
        &rt,
        json!({"op":"restore","coldStart":true,"state":{
        "workspaces":[{"workspaceId":"existing","kind":"artist","artistId":"10"}],
        "selectedWorkspaceId":"existing","windowMode":"fullscreen","focusStack":["existing"],"barState":"expanded"}}),
    );
    let view = rt.view().data.bubbles;
    assert_eq!(view.workspaces.len(), 1);
    assert!(view.mounted_ids.is_empty() && view.selected_workspace_id.is_none());
    assert_eq!(view.bar_state, BubbleBarVisualState::Collapsed);
    let configure = |enabled| json!({"op":"configure","restoreOnStartup":enabled,"singleBubbleWindowMode":"FLOATING"});
    send(&rt, configure(false));
    send(
        &rt,
        json!({"op":"selectWorkspace","workspaceId":"existing"}),
    );
    send(
        &rt,
        json!({"op":"openArtist","artistId":"42","artistName":"A"}),
    );
    send(
        &rt,
        json!({"op":"dismissWorkspace","workspaceId":"existing"}),
    );
    assert_eq!(
        rt.view().data.bubbles.window_mode,
        WorkspaceWindowMode::Floating
    );
    assert!(rt.drain_host_buffer().is_empty());
    send(&rt, configure(true));
    assert_eq!(rt.drain_host_buffer().len(), 1);
}

#[test]
fn batch_dismiss_variants_match_flutter_semantics_and_collapse_when_empty() {
    let rt = VenireStateRuntime::buffered();
    for (id, name) in [("1", "A"), ("2", "B"), ("3", "C"), ("4", "D")] {
        send(
            &rt,
            json!({"op":"openArtist","artistId":id,"artistName":name}),
        );
    }
    rt.drain_host_buffer();
    // open_artist inserts at front: [ws-4, ws-3, ws-2, ws-1]
    let before = rt.view();
    assert!(
        rt.dispatch(VenireEvent::Bubbles(BubbleEvent::DismissOtherWorkspaces {
            keep_workspace_id: "missing".into(),
        }))
        .is_err()
    );
    assert_eq!(before, rt.view());
    assert!(
        rt.dispatch(VenireEvent::Bubbles(BubbleEvent::DismissWorkspaces {
            workspace_ids: vec![" ".into()],
        }))
        .is_err()
    );
    assert_eq!(before, rt.view());

    send(
        &rt,
        json!({"op":"dismissWorkspacesBefore","workspaceId":"ws-3"}),
    );
    let ids = || {
        rt.view()
            .data
            .bubbles
            .workspaces
            .into_iter()
            .map(|w| w.workspace_id)
            .collect::<Vec<_>>()
    };
    assert_eq!(ids(), vec!["ws-3", "ws-2", "ws-1"]);

    send(
        &rt,
        json!({"op":"dismissWorkspacesAfter","workspaceId":"ws-2"}),
    );
    assert_eq!(ids(), vec!["ws-3", "ws-2"]);

    send(
        &rt,
        json!({"op":"dismissOtherWorkspaces","keepWorkspaceId":"ws-2"}),
    );
    assert_eq!(ids(), vec!["ws-2"]);

    send(
        &rt,
        json!({"op":"dismissWorkspaces","workspaceIds":["ws-2","nonexistent"]}),
    );
    let v = rt.view().data.bubbles;
    assert!(v.workspaces.is_empty());
    assert_eq!(v.bar_state, BubbleBarVisualState::Collapsed);
    assert_eq!(v.window_mode, WorkspaceWindowMode::Collapsed);
    assert_eq!(rt.drain_host_buffer().len(), 4);
}

#[test]
fn wakeup_message_projects_on_dormant_restore_and_consumes_without_persisting() {
    let rt = VenireStateRuntime::buffered();
    for id in ["1", "2", "3", "4", "5", "6", "7"] {
        send(
            &rt,
            json!({"op":"openArtist","artistId":id,"artistName":format!("Artist {id}")}),
        );
    }
    send(
        &rt,
        json!({"op":"trimUnderMemoryPressure","memorySnapshot":{"usedBytes":95,"maxBytes":100}}),
    );
    let dormant_id = rt
        .view()
        .data
        .bubbles
        .workspaces
        .iter()
        .find(|w| w.dormant)
        .expect("expected at least one dormant workspace")
        .workspace_id
        .clone();
    send(
        &rt,
        json!({"op":"selectWorkspace","workspaceId":dormant_id}),
    );
    let msg = rt.view().data.bubbles.last_wakeup_message.clone();
    assert!(
        msg.as_deref()
            .is_some_and(|s| s.contains("已从后台休眠恢复"))
    );
    rt.drain_host_buffer();
    send(&rt, json!({"op":"consumeWakeupMessage"}));
    assert!(rt.view().data.bubbles.last_wakeup_message.is_none());
    assert!(rt.drain_host_buffer().is_empty());
}

#[test]
fn detail_tabs_project_active_history_only_and_preserve_back_navigation() {
    let rt = VenireStateRuntime::buffered();
    send(
        &rt,
        json!({"op":"openArtist","artistId":"88","artistName":"B"}),
    );
    let view = || rt.view().data.bubbles;
    let owner = view().selected_workspace_id.unwrap();
    let open = |n| {
        send(
            &rt,
            json!({"op":"openLocalDetail","workspaceId":owner,"workId":format!("art:{n}")}),
        );
    };
    for i in 0..14 {
        open(i);
    }
    assert_eq!(view().detail_tab_ids.len(), 12);
    assert_eq!(view().detail_tab_ids[0], "art:2");
    open(6);
    assert_eq!(view().detail_tab_ids[11], "art:6");
    assert_eq!(view().detail_id.as_deref(), Some("art:6"));
    send(&rt, json!({"op":"navigateBackInWorkspace"}));
    assert_eq!(view().detail_id.as_deref(), Some("art:13"));
    send(
        &rt,
        json!({"op":"openArtist","artistId":"89","artistName":"C"}),
    );
    assert!(view().detail_tab_ids.is_empty());
    send(&rt, json!({"op":"selectWorkspace","workspaceId":owner}));
    assert_eq!(view().detail_tab_ids[11], "art:13");
    send(
        &rt,
        json!({"op":"closeAllLocalDetails","workspaceId":owner}),
    );
    assert!(view().detail_tab_ids.is_empty());
    assert!(view().detail_id.is_none());
}
