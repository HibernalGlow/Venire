use serde_json::{Value, json};
use venire_state_core::domain::detail_panel::Runtime;

fn dispatch(runtime: &mut Runtime, config: &Value, scope: &str, change: Value) -> Value {
    runtime.dispatch(
        serde_json::from_value(json!({
            "op":"edit", "config":config, "scope":scope, "change":change
        }))
        .unwrap(),
    )
}
fn run(config: &Value, scope: &str, change: Value) -> Value {
    let mut r = Runtime::default();
    let reply = dispatch(&mut r, config, scope, change);
    assert_eq!(reply["snapshot"]["revision"], 1);
    reply["output"]["config"].clone()
}

#[test]
fn factory_and_legacy_match_flutter_without_synthetic_overrides() {
    let cfg = run(&json!({}), "global", json!({"kind":"hydrate"}));
    let z = &cfg["globalZone"];
    assert_eq!(cfg["contextOverrides"], json!({}));
    assert_eq!(z["position"], "dockedRight");
    assert_eq!(z["sidebarWidth"], 420);
    assert_eq!(z["tabsMaxWidth"], 176);
    assert_eq!(z["tabsStyle"], "standard");
    assert_eq!(z["tabsMode"], "inline");
    assert_eq!(
        z["moduleOrder"],
        json!([
            "identity",
            "tags",
            "comments",
            "artistMore",
            "related",
            "stats"
        ])
    );
    for (i, id) in ["pin", "bubble", "layout", "danmaku", "close", "customize"]
        .iter()
        .enumerate()
    {
        let rule = &z["toolbarActions"][i];
        assert_eq!(rule["id"], *id);
        assert_eq!(
            rule["placement"],
            if i < 3 { "visible" } else { "overflow" }
        );
    }
    let cfg = run(
        &json!({}),
        "global",
        json!({"kind":"hydrate","legacy":{
            "style":"docked_left","pinned":false,"width":1000,"compact":true,"fallback":"dome_expand",
            "bubble":false,"modules":[{"id":"stats","visible":false},{"id":"identity"}]
        }}),
    );
    let z = &cfg["globalZone"];
    assert_eq!(z["position"], "floatingLeft");
    assert_eq!(z["sidebarWidth"], 820);
    assert_eq!(z["narrowWidthFallbackStyle"], "domeSheet");
    assert_eq!(z["toolbarActions"][1]["placement"], "overflow");
    assert_eq!(z["moduleOrder"][0], "stats");
    assert_eq!(z["hiddenModules"], json!(["stats"]));
}

#[test]
fn flutter_document_wins_and_all_scenes_detach_and_restore_independently() {
    let cfg = run(
        &json!({"default":{"sidebarWidth":417},"contexts":{},
        "globalZone":{"sidebarWidth":500}}),
        "global",
        json!({"kind":"hydrate","legacy":{"width":488}}),
    );
    assert_eq!(cfg["globalZone"]["sidebarWidth"], 417);
    let change = json!({"kind":"patch","fields":{"sidebarWidth":340,"tabsMode":"module","tabsMaxWidth":500}});
    for scene in [
        "recommend",
        "following",
        "quickReview",
        "artist",
        "discover",
        "search",
        "ranking",
        "library",
        "other",
    ] {
        let effective = format!("effective:{scene}");
        let inherited = run(&cfg, &effective, change.clone());
        assert_eq!(inherited["globalZone"]["sidebarWidth"], 340);
        assert_eq!(inherited["contextOverrides"], json!({}));
        let detached = run(&cfg, scene, change.clone());
        let toggled = run(&detached, &effective, json!({"kind":"pin"}));
        assert_eq!(toggled["globalZone"], cfg["globalZone"]);
        let z = &toggled["contextOverrides"][scene];
        assert_eq!(z["position"], "floatingRight");
        assert_eq!(z["tabsMaxWidth"], 280);
        assert_eq!(z["moduleOrder"][0], "tabs");
        assert_eq!(run(&toggled, scene, json!({"kind":"reset"})), cfg);
    }
    for (nav, expected) in [
        ("keep", "library"),
        ("watchLater", "library"),
        ("search_query", "search"),
        ("recommendedArtists", "following"),
        ("localRanking", "search"),
        ("unknown", "other"),
    ] {
        let mut runtime = Runtime::default();
        let out =
            runtime.dispatch(serde_json::from_value(json!({"op":"context","nav":nav})).unwrap());
        assert_eq!(out["output"]["context"], expected);
    }
}

#[test]
fn reordering_keeps_inactive_tabs_slot_and_toolbar_shape() {
    let cfg = run(
        &json!({"default":{"moduleOrder":["identity","tabs","tags","comments"],
        "hiddenModules":["stats","stats","removed"],"toolbarActions":[{"id":"layout","shaped":true}]}}),
        "global",
        json!({"kind":"hydrate"}),
    );
    let cfg = run(
        &cfg,
        "global",
        json!({"kind":"reorder","id":"comments","target":"identity","tool":false}),
    );
    let cfg = run(
        &cfg,
        "global",
        json!({"kind":"reorder","id":"layout","target":"bubble","tool":true}),
    );
    let cfg = run(
        &cfg,
        "global",
        json!({"kind":"place","id":"layout","placement":"overflow"}),
    );
    let cfg = run(
        &cfg,
        "global",
        json!({"kind":"patch","fields":{"tabsMode":"module","tabsStyle":"selectedOnly","tabsMaxWidth":112}}),
    );
    let z = &cfg["globalZone"];
    assert_eq!(
        z["moduleOrder"],
        json!([
            "comments",
            "tabs",
            "identity",
            "tags",
            "artistMore",
            "related",
            "stats"
        ])
    );
    assert_eq!(z["hiddenModules"], json!(["stats"]));
    assert_eq!(z["tabsMaxWidth"], 120);
    assert_eq!(z["toolbarActions"][2]["id"], "layout");
    assert_eq!(z["toolbarActions"][2]["shaped"], true);
    assert_eq!(z["toolbarActions"][2]["overflowOnly"], true);
    assert_eq!(run(&cfg, "global", json!({"kind":"hydrate"})), cfg);
}

#[test]
fn invalid_patches_and_dormant_tab_edits_are_atomic() {
    let mut r = Runtime::default();
    let cfg = json!({"globalZone":{},"contextOverrides":{}});
    for change in [
        json!({"kind":"patch","fields":{"moduleOrder":true}}),
        json!({"kind":"patch","fields":{"tabsStyle":"invalid","sidebarWidth":100}}),
        json!({"kind":"patch","fields":{"sidebarWidth":"bad"}}),
        json!({"kind":"visibility","tool":false,"id":"tabs"}),
        json!({"kind":"reorder","tool":true,"id":"pin","target":"unavailable"}),
    ] {
        let out = dispatch(&mut r, &cfg, "global", change);
        assert!(out["output"].is_null());
        assert_eq!(out["snapshot"]["revision"], 0);
    }
}

#[test]
fn reset_restores_global_preview_and_preserves_custom_scenes_and_extensions() {
    let cfg = json!({"globalZone":{"sidebarWidth":555},"contextOverrides":{"search":{"sidebarWidth":408}},
        "imageInteraction":{"wheelHorizontalScroll":false,"swipeSwitchArtwork":true,"danmakuEnabled":true},
        "imageLoadFrame":{"enabled":false},"controlDial":{"radius":110}});
    let reset = run(&cfg, "global", json!({"kind":"reset"}));
    assert_eq!(reset["globalZone"]["sidebarWidth"], 420);
    assert_eq!(reset["contextOverrides"], cfg["contextOverrides"]);
    assert_eq!(reset["imageInteraction"]["wheelHorizontalScroll"], true);
    assert_eq!(reset["imageInteraction"]["swipeSwitchArtwork"], false);
    assert_eq!(reset["imageInteraction"]["danmakuEnabled"], true);
    assert_eq!(reset["imageLoadFrame"]["enabled"], true);
    assert_eq!(reset["controlDial"], cfg["controlDial"]);
}

#[test]
fn compact_editor_preserves_dormant_tab_visibility_across_position_changes() {
    let mut cfg = run(
        &json!({"default":{"tabsMode":"hover","hiddenModules":["tabs","tags"],"moduleOrder":["tags","tabs","identity"]}}),
        "global",
        json!({"kind":"hydrate"}),
    );
    cfg = run(
        &cfg,
        "artist",
        json!({"kind":"patch","fields":{"moduleOrder":["identity","tags"],"hiddenModules":["stats"]}}),
    );
    for mode in [
        "dockedLeft",
        "floatingLeft",
        "dockedRight",
        "floatingRight",
        "floatingCenter",
        "domeSheet",
        "fullFloating",
    ] {
        cfg = run(&cfg, "artist", json!({"kind":"position","mode":mode}));
        let wire = json!({"default":cfg["globalZone"],"contexts":cfg["contextOverrides"]});
        cfg = run(&wire, "global", json!({"kind":"hydrate"}));
        assert_eq!(cfg["contextOverrides"]["artist"]["position"], mode);
    }
    cfg = run(
        &cfg,
        "artist",
        json!({"kind":"patch","fields":{"tabsMode":"module"}}),
    );
    assert_eq!(cfg["contextOverrides"]["artist"]["moduleOrder"][1], "tabs");
    assert_eq!(
        cfg["contextOverrides"]["artist"]["hiddenModules"],
        json!(["stats", "tabs"])
    );
    assert_eq!(cfg["globalZone"]["hiddenModules"], json!(["tabs", "tags"]));
}
