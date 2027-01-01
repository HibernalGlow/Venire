use venire_state_nshm::{
    CardAspectMode, CardTagDisplayMode, DensityTier, FeedDensityEvent, FeedLayoutMode,
    HostOperation, SocialArrangement, StateFacade, TimelinePreset, VenireEvent,
};

#[test]
fn feed_density_facade_dispatch_clamping_effects_and_reset() {
    let _ = StateFacade::dispatch(
        serde_json::to_string(&VenireEvent::FeedDensity(FeedDensityEvent::Reset {
            destination: Some("following".into()),
            reset_timeline: true,
        }))
        .unwrap(),
    );

    let res: serde_json::Value = serde_json::from_str(&StateFacade::dispatch(
        serde_json::to_string(&VenireEvent::FeedDensity(
            FeedDensityEvent::SetMasonryMinWidthDp { width_dp: 165 },
        ))
        .unwrap(),
    ))
    .unwrap();
    assert_eq!(res["ok"], true);
    assert_eq!(res["changed"], true);
    assert_eq!(res["effects"][0]["op"], "persist_feed_density_settings");
    assert_eq!(res["effects"][0]["entries"]["cards.cardMinWidthDp"], 165);

    let res_layout: serde_json::Value = serde_json::from_str(&StateFacade::dispatch(
        serde_json::to_string(&VenireEvent::FeedDensity(FeedDensityEvent::SetLayoutMode {
            destination: Some("following".into()),
            mode: FeedLayoutMode::Stream,
        }))
        .unwrap(),
    ))
    .unwrap();
    assert_eq!(res_layout["ok"], true);

    let res_social: serde_json::Value = serde_json::from_str(&StateFacade::dispatch(
        serde_json::to_string(&VenireEvent::FeedDensity(
            FeedDensityEvent::SetSocialArrangement {
                arrangement: SocialArrangement::Double,
            },
        ))
        .unwrap(),
    ))
    .unwrap();
    assert_eq!(res_social["ok"], true);

    let res_tags: serde_json::Value = serde_json::from_str(&StateFacade::dispatch(
        serde_json::to_string(&VenireEvent::FeedDensity(
            FeedDensityEvent::SetCardTagDisplayMode {
                mode: CardTagDisplayMode::FavoritesOnly,
            },
        ))
        .unwrap(),
    ))
    .unwrap();
    assert_eq!(res_tags["ok"], true);

    let res_aspect: serde_json::Value = serde_json::from_str(&StateFacade::dispatch(
        serde_json::to_string(&VenireEvent::FeedDensity(FeedDensityEvent::SetAspectMode {
            mode: CardAspectMode::Portrait,
        }))
        .unwrap(),
    ))
    .unwrap();
    assert_eq!(res_aspect["ok"], true);

    let res_tl: serde_json::Value = serde_json::from_str(&StateFacade::dispatch(
        serde_json::to_string(&VenireEvent::FeedDensity(
            FeedDensityEvent::ApplyTimelinePreset {
                destination: "following".into(),
                preset: TimelinePreset::DailyFollow,
            },
        ))
        .unwrap(),
    ))
    .unwrap();
    assert_eq!(res_tl["ok"], true);
    assert_eq!(res_tl["effects"][0]["op"], "persist_feed_timeline_config");

    let vm: serde_json::Value = serde_json::from_str(&StateFacade::get_view_model()).unwrap();
    let fd = &vm["data"]["feed_density"];
    assert_eq!(fd["masonry_min_width_dp"], 165);
    assert_eq!(
        fd["masonry_tier"],
        serde_json::to_value(DensityTier::Compact).unwrap()
    );
    assert_eq!(fd["layout_mode"], "stream");
    assert_eq!(fd["social_arrangement"], "double");
    assert_eq!(fd["card_tag_display_mode"], "favorites_only");
    assert_eq!(fd["aspect_mode"], "portrait");
    assert_eq!(fd["timelines"]["following"]["enabled"], true);

    // Reset restores canonical Flutter defaults and emits both KV + timeline effects
    let res_reset: serde_json::Value = serde_json::from_str(&StateFacade::dispatch(
        serde_json::to_string(&VenireEvent::FeedDensity(FeedDensityEvent::Reset {
            destination: Some("following".into()),
            reset_timeline: true,
        }))
        .unwrap(),
    ))
    .unwrap();
    assert_eq!(res_reset["ok"], true);
    let effects: Vec<HostOperation> =
        serde_json::from_value(res_reset["effects"].clone()).unwrap();
    assert_eq!(effects.len(), 2);

    let vm_after: serde_json::Value = serde_json::from_str(&StateFacade::get_view_model()).unwrap();
    let fd_after = &vm_after["data"]["feed_density"];
    assert_eq!(fd_after["masonry_min_width_dp"], 210);
    assert_eq!(fd_after["grid_spacing_dp"], 12);
    assert_eq!(fd_after["social_feed_min_width_dp"], 460);
    assert_eq!(fd_after["social_multi_column_threshold_dp"], 600);
    assert_eq!(fd_after["card_tag_display_mode"], "off");
    assert_eq!(fd_after["timelines"]["following"]["enabled"], false);
}
