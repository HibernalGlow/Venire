//! Pure Rust media player core for Venire (`NSH-74`).
//!
//! Zero GUI, NSH, or Flutter/FRB dependencies. Provides:
//! - L1 / L2 / L3 backend route decision aligned with `media_player_controls_contract.ts`
//! - `MediaTransportCommand` -> `libmpv` property/command translation
//! - Dynamic `dlopen`/`dlsym` `libmpv` loader with graceful degradation (`available: false`)
//! - `MediaPlayerSession` with 100ms position coalescing throttle & `MockMpvDriver`

pub mod probe;
pub mod contracts;
pub mod engine;
pub mod mpv_commands;
pub mod mpv_ffi;
pub mod shaders;

pub use contracts::*;
pub use engine::MediaPlayerSession;
pub use mpv_commands::{
    MpvOp, build_open_ops, clamp_playback_rate, classify_mpv_network_failure,
    format_mpv_sub_color, is_fatal_mpv_http_status, resolve_media_route, to_mpv_filter_delta,
    to_mpv_sub_back_color, to_mpv_sub_pos, translate_transport_command,
    validate_and_format_http_headers,
};
pub use mpv_ffi::{MockMpvDriver, MpvDriver, default_libmpv_candidates, probe_libmpv};
pub use shaders::{ShaderPreset, validate_shader_paths};

#[cfg(test)]
mod tests {
    use std::collections::BTreeMap;
    use std::path::PathBuf;

    use super::*;

    #[test]
    fn route_selection_matches_ts_contract() {
        let l1 = resolve_media_route(&MediaRouteInput {
            uri: "/tmp/clip.mp4?download=1#t=5".to_string(),
            mime_type: None,
            has_http_headers: false,
            requires_advanced_controls: false,
            has_external_subtitles: false,
            l1_failed: false,
            requires_web_view_drm: false,
            libmpv_available: true,
        });
        assert_eq!(l1.tier, MediaRouteTier::L1NshVideo);
        assert_eq!(l1.reason, MediaRouteReason::L1LightweightMp4);

        let l2 = resolve_media_route(&MediaRouteInput {
            uri: "/Movies/episode.mkv".to_string(),
            mime_type: None,
            has_http_headers: false,
            requires_advanced_controls: false,
            has_external_subtitles: false,
            l1_failed: false,
            requires_web_view_drm: false,
            libmpv_available: true,
        });
        assert_eq!(l2.tier, MediaRouteTier::L2LibmpvNshm);
        assert_eq!(l2.reason, MediaRouteReason::L2AdvancedOrContainer);
        assert!(l2.capabilities.supports_subtitles);
        assert!(l2.capabilities.supports_filters);

        let l3 = resolve_media_route(&MediaRouteInput {
            uri: "/Movies/episode.mkv".to_string(),
            mime_type: None,
            has_http_headers: false,
            requires_advanced_controls: false,
            has_external_subtitles: false,
            l1_failed: false,
            requires_web_view_drm: false,
            libmpv_available: false,
        });
        assert_eq!(l3.tier, MediaRouteTier::L3WebviewFallback);
        assert_eq!(l3.reason, MediaRouteReason::LibmpvUnavailableFallback);
    }

    #[test]
    fn mpv_command_translation_covers_seek_ab_rate_filter_and_subtitles() {
        let seek_ops = translate_transport_command(&MediaTransportCommand::Seek {
            position_ms: 90_500,
        });
        assert_eq!(
            seek_ops,
            vec![MpvOp::Command {
                args: vec![
                    "seek".to_string(),
                    "90.500".to_string(),
                    "absolute".to_string(),
                    "exact".to_string(),
                ],
            }]
        );

        let ab_ops = translate_transport_command(&MediaTransportCommand::SetAbLoop {
            range: Some(MediaAbLoop {
                a_ms: 12_000,
                b_ms: 45_250,
            }),
        });
        assert_eq!(
            ab_ops,
            vec![
                MpvOp::SetPropertyString {
                    name: "ab-loop-a".to_string(),
                    value: "12.000".to_string(),
                },
                MpvOp::SetPropertyString {
                    name: "ab-loop-b".to_string(),
                    value: "45.250".to_string(),
                },
            ]
        );

        let clear_ab_ops =
            translate_transport_command(&MediaTransportCommand::SetAbLoop { range: None });
        assert_eq!(
            clear_ab_ops,
            vec![
                MpvOp::SetPropertyString {
                    name: "ab-loop-a".to_string(),
                    value: "no".to_string(),
                },
                MpvOp::SetPropertyString {
                    name: "ab-loop-b".to_string(),
                    value: "no".to_string(),
                },
            ]
        );

        let rate_ops =
            translate_transport_command(&MediaTransportCommand::SetRate { rate: 1.63 });
        assert_eq!(
            rate_ops,
            vec![MpvOp::SetPropertyDouble {
                name: "speed".to_string(),
                value: 1.75,
            }]
        );

        let filter_ops = translate_transport_command(&MediaTransportCommand::SetFilter {
            filter: MediaFilterState {
                brightness: 125,
                contrast: 80,
                saturation: 200,
            },
        });
        assert_eq!(
            filter_ops,
            vec![
                MpvOp::SetPropertyDouble {
                    name: "brightness".to_string(),
                    value: 25.0,
                },
                MpvOp::SetPropertyDouble {
                    name: "contrast".to_string(),
                    value: -20.0,
                },
                MpvOp::SetPropertyDouble {
                    name: "saturation".to_string(),
                    value: 100.0,
                },
            ]
        );

        let sub_ops = translate_transport_command(&MediaTransportCommand::SetSubtitleStyle {
            style: MediaSubtitleStyle {
                size_em: 1.6,
                color_hex: "ffe066".to_string(),
                background_opacity_percent: 50,
                bottom_percent: 12,
            },
        });
        assert_eq!(
            sub_ops,
            vec![
                MpvOp::SetPropertyDouble {
                    name: "sub-scale".to_string(),
                    value: 1.6,
                },
                MpvOp::SetPropertyString {
                    name: "sub-color".to_string(),
                    value: "#ffe066".to_string(),
                },
                MpvOp::SetPropertyString {
                    name: "sub-back-color".to_string(),
                    value: "#80000000".to_string(),
                },
                MpvOp::SetPropertyDouble {
                    name: "sub-pos".to_string(),
                    value: 88.0,
                },
            ]
        );
    }

    #[test]
    fn session_throttles_position_ticks_and_tracks_open_headers() {
        let mut session = MediaPlayerSession::new(MockMpvDriver::new());
        session.set_duration_ms(120_000);

        let mut headers = BTreeMap::new();
        headers.insert("Referer".to_string(), "https://www.pixiv.net/".to_string());
        let open_ops = session
            .open(&MediaOpenOptions {
                uri: "https://example.invalid/video.mkv".to_string(),
                mime_type: None,
                http_headers: headers,
                start_position_ms: Some(5_000),
                external_subtitles: vec!["/tmp/zh.ass".to_string()],
                profile: MpvProfile::default(),
            })
            .expect("open succeeds");
        assert!(open_ops.iter().any(|op| matches!(
            op,
            MpvOp::SetPropertyStringList { name, values }
                if name == "http-header-fields"
                    && values.iter().any(|v| v == "Referer: https://www.pixiv.net/")
        )));
        assert!(open_ops.iter().any(|op| matches!(
            op,
            MpvOp::Command { args } if args.first().map(String::as_str) == Some("sub-add")
        )));

        assert!(session.apply_position_tick(5_100, 1_000).is_some());
        assert!(session.apply_position_tick(5_150, 1_050).is_none());
        let emitted = session.apply_position_tick(5_220, 1_100);
        assert_eq!(emitted.expect("emitted at +100ms").position_ms, 5_220);

        session
            .dispatch(&MediaTransportCommand::Seek {
                position_ms: 40_000,
            })
            .expect("seek succeeds");
        assert_eq!(session.snapshot().position_ms, 40_000);
        assert!(session.apply_position_tick(40_010, 1_110).is_some());
    }

    #[test]
    fn http_header_validation_rejects_injection_and_allows_safe_headers() {
        let mut ok = BTreeMap::new();
        ok.insert("Referer".to_string(), "https://www.pixiv.net/".to_string());
        ok.insert("Cookie".to_string(), "a=1; b=2".to_string());
        ok.insert("User-Agent".to_string(), "Venire/1.0".to_string());
        let formatted = validate_and_format_http_headers(&ok).expect("valid headers");
        assert_eq!(formatted.len(), 3);
        assert!(formatted.contains(&"Referer: https://www.pixiv.net/".to_string()));

        for (bad_k, bad_v) in [
            ("", "x"),
            ("Bad:Name", "x"),
            ("Bad,Name", "x"),
            ("Bad\\Name", "x"),
            ("Bad Name", "x"),
            ("Referer", "https://a.com\r\nX-Evil: 1"),
            ("Referer", "https://a.com\\"),
            ("Referer", "https://a.com\0"),
        ] {
            let mut bad = BTreeMap::new();
            bad.insert(bad_k.to_string(), bad_v.to_string());
            assert!(
                validate_and_format_http_headers(&bad).is_err(),
                "expected error for ({bad_k:?}, {bad_v:?})"
            );
        }
    }

    #[test]
    fn glsl_shader_commands_emit_node_array_and_update_snapshot() {
        let mut session = MediaPlayerSession::new(MockMpvDriver::new());
        let shaders = ShaderPreset::Anime4kModeAFast
            .resolve_paths(std::path::Path::new("/opt/venire/shaders"))
            .expect("preset resolves");
        let ops = session
            .dispatch(&MediaTransportCommand::SetGlslShaders {
                paths: shaders.clone(),
            })
            .expect("set shaders succeeds");
        assert_eq!(
            ops,
            vec![MpvOp::SetPropertyStringList {
                name: "glsl-shaders".to_string(),
                values: shaders.clone(),
            }]
        );
        assert_eq!(session.snapshot().active_glsl_shaders, shaders);

        let clear_ops = session
            .dispatch(&MediaTransportCommand::ClearGlslShaders)
            .expect("clear shaders succeeds");
        assert_eq!(
            clear_ops,
            vec![MpvOp::SetPropertyStringList {
                name: "glsl-shaders".to_string(),
                values: Vec::new(),
            }]
        );
        assert!(session.snapshot().active_glsl_shaders.is_empty());
    }

    #[test]
    fn probe_degrades_gracefully_when_dylib_missing() {
        let missing = [PathBuf::from("/nonexistent/path/libmpv.2.dylib")];
        let result = probe_libmpv(Some(&missing));
        assert!(!result.available);
        assert!(result.dylib_path.is_none());
        assert!(result.error.is_some());
    }
}
