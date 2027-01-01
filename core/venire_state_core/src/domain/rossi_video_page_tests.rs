use super::*;

    use super::*;

    fn sample_pages() -> Vec<VideoPageDescriptor> {
        vec![
            VideoPageDescriptor {
                index: 0,
                kind: PageKind::Image,
                uri: "page://0.png".into(),
                title: Some("Cover".into()),
                mime_type: Some("image/png".into()),
                duration_ms: None,
                has_http_headers: false,
                has_external_subtitles: false,
                requires_advanced_controls: false,
                requires_webview_drm: false,
                l1_failed: false,
            },
            VideoPageDescriptor {
                index: 1,
                kind: PageKind::Video,
                uri: "file:///chapter/01.mkv".into(),
                title: Some("Clip 1".into()),
                mime_type: Some("video/x-matroska".into()),
                duration_ms: Some(120_000),
                has_http_headers: false,
                has_external_subtitles: false,
                requires_advanced_controls: true,
                requires_webview_drm: false,
                l1_failed: false,
            },
            VideoPageDescriptor {
                index: 2,
                kind: PageKind::Image,
                uri: "page://2.png".into(),
                title: Some("Page 2".into()),
                mime_type: Some("image/png".into()),
                duration_ms: None,
                has_http_headers: false,
                has_external_subtitles: false,
                requires_advanced_controls: false,
                requires_webview_drm: false,
                l1_failed: false,
            },
        ]
    }

    #[test]
    fn leave_pauses_releases_and_return_restores_progress() {
        let pages = sample_pages();
        let mut model = RossiVideoPageModel::new(&pages, 1, true, BTreeMap::new());
        assert_eq!(model.route.unwrap().tier, MediaRouteTier::L2LibmpvNshm);
        let rev0 = model.revision;

        // Start playback and sync progress past throttle window.
        let fx = model.update(RossiVideoEvent::TogglePlayPause, &pages);
        assert_eq!(fx, vec![VideoEffect::Play]);
        assert!(model.revision > rev0);

        model.update(
            RossiVideoEvent::SyncProgress {
                position_ms: 42_500,
                duration_ms: Some(120_000),
                buffered_position_ms: Some(60_000),
                now_ms: 500,
                force: false,
            },
            &pages,
        );
        // Throttled update within 100ms is ignored.
        let rev_before_throttle = model.revision;
        model.update(
            RossiVideoEvent::SyncProgress {
                position_ms: 43_000,
                duration_ms: None,
                buffered_position_ms: None,
                now_ms: 550,
                force: false,
            },
            &pages,
        );
        assert_eq!(model.revision, rev_before_throttle);
        assert_eq!(model.position_ms, 42_500);

        // Navigate away to image page -> pauses & releases handle.
        let leave_fx = model.update(
            RossiVideoEvent::Navigate {
                target_page_index: 2,
                now_ms: 1_000,
            },
            &pages,
        );
        assert_eq!(
            leave_fx,
            vec![VideoEffect::Pause, VideoEffect::ReleaseHandle { page_index: 1 }]
        );
        assert!(model.handle_released);
        assert!(!model.playing);
        assert_eq!(model.released_page_indices, vec![1]);

        // Return to video page -> restores synced position cleanly.
        let back_fx = model.update(
            RossiVideoEvent::Navigate {
                target_page_index: 1,
                now_ms: 2_000,
            },
            &pages,
        );
        assert_eq!(
            back_fx,
            vec![VideoEffect::Seek {
                position_ms: 42_500
            }]
        );
        assert_eq!(model.last_restore_position_ms, 42_500);
        assert!(!model.handle_released);

        // Close session -> releases handle and blocks further mutations.
        let close_fx = model.update(RossiVideoEvent::CloseSession { now_ms: 3_000 }, &pages);
        assert_eq!(close_fx, vec![VideoEffect::ReleaseHandle { page_index: 1 }]);
        assert!(model.session_closed);
        assert!(model.handle_released);
    }

    #[test]
    fn gestures_and_scrub_isolation_work_deterministically() {
        let pages = sample_pages();
        let mut model = RossiVideoPageModel::new(&pages, 1, true, BTreeMap::new());

        // Single tap toggles controls visibility unless pinned.
        model.update(RossiVideoEvent::SingleTap, &pages);
        assert!(!model.controls_visible);
        model.update(RossiVideoEvent::TogglePinned, &pages);
        assert!(model.controls_visible);
        let rev_pinned = model.revision;
        model.update(RossiVideoEvent::SingleTap, &pages);
        assert_eq!(model.revision, rev_pinned);

        // Double tap right seeks +10s, center toggles play.
        let fx_r = model.update(
            RossiVideoEvent::DoubleTap {
                zone: TapZone::Right,
            },
            &pages,
        );
        assert_eq!(
            fx_r,
            vec![VideoEffect::SeekRelative {
                delta_ms: DEFAULT_SEEK_STEP_MS
            }]
        );
        assert_eq!(model.position_ms, 10_000);

        let fx_c = model.update(
            RossiVideoEvent::DoubleTap {
                zone: TapZone::Center,
            },
            &pages,
        );
        assert_eq!(fx_c, vec![VideoEffect::Play]);

        // Long press boosts rate to 2.0x and restores on release.
        let fx_lp_start = model.update(RossiVideoEvent::LongPressStart, &pages);
        assert_eq!(fx_lp_start, vec![VideoEffect::SetRate { rate: 2.0 }]);
        assert!(model.view().is_speed_boosted);
        let fx_lp_end = model.update(RossiVideoEvent::LongPressEnd, &pages);
        assert_eq!(fx_lp_end, vec![VideoEffect::SetRate { rate: 1.0 }]);
        assert!(!model.view().is_speed_boosted);

        // Scrubbing emits zero effects until commit.
        assert!(model
            .update(RossiVideoEvent::BeginScrub { draft_ms: Some(10_000) }, &pages)
            .is_empty());
        assert!(model
            .update(
                RossiVideoEvent::UpdateScrubDraft {
                    fraction: Some(0.5),
                    position_ms: None
                },
                &pages
            )
            .is_empty());
        assert_eq!(model.position_ms, 10_000);
        assert_eq!(model.view().display_position_ms, 60_000);
        let commit_fx = model.update(RossiVideoEvent::CommitScrub, &pages);
        assert_eq!(commit_fx, vec![VideoEffect::Seek { position_ms: 60_000 }]);
        assert_eq!(model.position_ms, 60_000);

        // Vertical drag adjusts brightness (left) and volume (right).
        model.update(
            RossiVideoEvent::VerticalDrag {
                zone: VerticalDragZone::LeftBrightness,
                delta_percent: -25,
            },
            &pages,
        );
        assert_eq!(model.brightness_percent, 75);
        let vol_fx = model.update(
            RossiVideoEvent::VerticalDrag {
                zone: VerticalDragZone::RightVolume,
                delta_percent: -30,
            },
            &pages,
        );
        assert_eq!(model.volume_percent, 70);
        assert_eq!(
            vol_fx,
            vec![
                VideoEffect::SetVolume { percent: 70 },
                VideoEffect::SetMuted { muted: false }
            ]
        );
    }

    #[test]
    fn libmpv_unavailable_falls_back_while_keeping_navigation() {
        let pages = sample_pages();
        let mut model = RossiVideoPageModel::new(&pages, 1, false, BTreeMap::new());
        let view = model.view();
        assert!(view.is_fallback);
        assert_eq!(view.route.unwrap().tier, MediaRouteTier::L3WebviewFallback);
        assert!(view.can_prev);
        assert!(view.can_next);

        model.update(
            RossiVideoEvent::Navigate {
                target_page_index: 0,
                now_ms: 100,
            },
            &pages,
        );
        assert_eq!(model.current_page_index, 0);
        assert!(model.handle_released);
    }
