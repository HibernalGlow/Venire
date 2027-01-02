//! Pure L1/L2/L3 routing and `MediaTransportCommand` -> `libmpv` property/command translation.
//!
//! Aligned 1:1 with `media_player_controls_contract.ts` and Flutter `mpv_video_transport.dart`.

use serde::{Deserialize, Serialize};

use crate::contracts::{
    FILTER_NEUTRAL, MediaBackendCapabilities, MediaOpenOptions, MediaRouteDecision,
    MediaRouteInput, MediaRouteReason, MediaRouteTier, MediaTransportCommand, NetworkFailureKind,
    PLAYBACK_RATE_MAX, PLAYBACK_RATE_MIN, PLAYBACK_RATE_STEP, SUBTITLE_BG_OPACITY_MAX,
    SUBTITLE_BG_OPACITY_MIN, SUBTITLE_BOTTOM_MAX_PERCENT, SUBTITLE_BOTTOM_MIN_PERCENT,
    SUBTITLE_SIZE_MAX_EM, SUBTITLE_SIZE_MIN_EM, VOLUME_BOOST_MAX_PERCENT, VOLUME_MIN_PERCENT,
};

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum MpvOp {
    SetOptionString { name: String, value: String },
    SetPropertyString { name: String, value: String },
    SetPropertyStringList { name: String, values: Vec<String> },
    SetPropertyDouble { name: String, value: f64 },
    SetPropertyFlag { name: String, value: bool },
    Command { args: Vec<String> },
}

/// Validates and formats arbitrary HTTP headers for `libmpv` `http-header-fields`.
/// Rejects names containing `:`, `,`, `\`, whitespace, or control chars, and values
/// containing control chars (including `\r`/`\n`) or ending with `\`.
pub fn validate_and_format_http_headers(
    headers: &std::collections::BTreeMap<String, String>,
) -> Result<Vec<String>, String> {
    let mut entries = Vec::with_capacity(headers.len());
    for (raw_name, raw_value) in headers {
        let name = raw_name.trim();
        let value = raw_value.trim();
        if name.is_empty() {
            return Err("HTTP header name must not be empty".to_string());
        }
        if name.bytes().any(|b| {
            b <= b' ' || b >= 0x7f || matches!(b, b':' | b',' | b'\\')
        }) {
            return Err(format!("invalid HTTP header name: {name:?}"));
        }
        if value.chars().any(|c| c.is_control()) || value.ends_with('\\') {
            return Err(format!("invalid HTTP header value for {name:?}"));
        }
        entries.push(format!("{name}: {value}"));
    }
    Ok(entries)
}

fn extract_uri_extension(uri: &str) -> String {
    let clean = uri.split(['?', '#']).next().unwrap_or("");
    match clean.rfind('.') {
        Some(dot) => clean[dot..].to_ascii_lowercase(),
        None => String::new(),
    }
}

/// Pure two-tier + emergency fallback router matching `resolveMediaRoute` in TS.
pub fn resolve_media_route(input: &MediaRouteInput) -> MediaRouteDecision {
    if input.requires_web_view_drm {
        return MediaRouteDecision {
            tier: MediaRouteTier::L3WebviewFallback,
            reason: MediaRouteReason::DrmOrWebRequired,
            capabilities: MediaBackendCapabilities::L1_MINIMAL,
        };
    }

    let ext = extract_uri_extension(&input.uri);
    let mime = input
        .mime_type
        .as_deref()
        .unwrap_or("")
        .to_ascii_lowercase();
    let is_lightweight = matches!(ext.as_str(), ".mp4" | ".mov" | ".m4v")
        || mime == "video/mp4"
        || mime == "video/quicktime";
    let can_use_l1 = is_lightweight
        && !input.has_http_headers
        && !input.requires_advanced_controls
        && !input.has_external_subtitles
        && !input.l1_failed;

    if can_use_l1 {
        return MediaRouteDecision {
            tier: MediaRouteTier::L1NshVideo,
            reason: MediaRouteReason::L1LightweightMp4,
            capabilities: MediaBackendCapabilities::L1_MINIMAL,
        };
    }

    if input.libmpv_available {
        return MediaRouteDecision {
            tier: MediaRouteTier::L2LibmpvNshm,
            reason: MediaRouteReason::L2AdvancedOrContainer,
            capabilities: MediaBackendCapabilities::LIBMPV_DEFAULT,
        };
    }

    MediaRouteDecision {
        tier: MediaRouteTier::L3WebviewFallback,
        reason: MediaRouteReason::LibmpvUnavailableFallback,
        capabilities: MediaBackendCapabilities::L1_MINIMAL,
    }
}

pub fn clamp_playback_rate(rate: f64) -> f64 {
    if !rate.is_finite() {
        return 1.0;
    }
    let stepped = (rate / PLAYBACK_RATE_STEP).round() * PLAYBACK_RATE_STEP;
    let clamped = stepped.clamp(PLAYBACK_RATE_MIN, PLAYBACK_RATE_MAX);
    (clamped * 100.0).round() / 100.0
}

pub fn to_mpv_filter_delta(value: i32) -> i32 {
    (value - FILTER_NEUTRAL).clamp(-100, 100)
}

pub fn to_mpv_sub_pos(bottom_percent: i32) -> i32 {
    100 - bottom_percent.clamp(SUBTITLE_BOTTOM_MIN_PERCENT, SUBTITLE_BOTTOM_MAX_PERCENT)
}

pub fn to_mpv_sub_back_color(opacity_percent: i32) -> String {
    let clamped = opacity_percent.clamp(SUBTITLE_BG_OPACITY_MIN, SUBTITLE_BG_OPACITY_MAX);
    let alpha = ((clamped as f64 / 100.0) * 255.0).round() as u8;
    format!("#{:02X}000000", alpha)
}

pub fn format_mpv_sub_color(color_hex: &str) -> String {
    let trimmed = color_hex.trim().trim_start_matches('#');
    if trimmed.len() == 6 && trimmed.chars().all(|c| c.is_ascii_hexdigit()) {
        format!("#{}", trimmed.to_ascii_lowercase())
    } else {
        "#ffffff".to_string()
    }
}

pub fn format_seconds(ms: u64) -> String {
    let secs = (ms as f64) / 1000.0;
    format!("{secs:.3}")
}

pub fn format_signed_seconds(ms: i64) -> String {
    let secs = (ms as f64) / 1000.0;
    format!("{secs:.3}")
}

pub fn is_fatal_mpv_http_status(status: u16) -> bool {
    matches!(status, 401 | 403 | 404 | 410)
}

pub fn classify_mpv_network_failure(message: &str) -> NetworkFailureKind {
    let lower = message.to_ascii_lowercase();
    for code in [401u16, 403, 404, 410] {
        if lower.contains(&format!("http error {code}")) || lower.contains(&format!("status {code}"))
        {
            return NetworkFailureKind::FatalHttpAuthOrMissing;
        }
    }
    if lower.contains("timeout")
        || lower.contains("timed out")
        || lower.contains("connection reset")
        || lower.contains("eof")
        || lower.contains("network")
    {
        return NetworkFailureKind::RetryableTimeoutOrIo;
    }
    NetworkFailureKind::Other
}

/// Translates `MediaOpenOptions` into ordered `libmpv` setup + `loadfile` operations.
pub fn build_open_ops(options: &MediaOpenOptions) -> Vec<MpvOp> {
    let mut ops = Vec::new();
    let profile = &options.profile;

    let hwdec = if profile.hardware_decode {
        #[cfg(target_os = "android")]
        {
            "auto-safe"
        }
        #[cfg(not(target_os = "android"))]
        {
            "auto"
        }
    } else {
        "no"
    };

    ops.push(MpvOp::SetPropertyString {
        name: "hwdec".to_string(),
        value: hwdec.to_string(),
    });
    ops.push(MpvOp::SetPropertyFlag {
        name: "deinterlace".to_string(),
        value: profile.deinterlace,
    });
    ops.push(MpvOp::SetPropertyFlag {
        name: "audio-pitch-correction".to_string(),
        value: profile.audio_pitch_correction,
    });
    ops.push(MpvOp::SetPropertyFlag {
        name: "deband".to_string(),
        value: profile.deband,
    });
    ops.push(MpvOp::SetPropertyString {
        name: "dither-depth".to_string(),
        value: if profile.dither { "auto" } else { "no" }.to_string(),
    });

    let is_network = options.uri.starts_with("http://") || options.uri.starts_with("https://");
    if is_network {
        ops.push(MpvOp::SetPropertyString {
            name: "cache".to_string(),
            value: "yes".to_string(),
        });
        ops.push(MpvOp::SetPropertyString {
            name: "demuxer-max-bytes".to_string(),
            value: format!("{}MiB", profile.demuxer_max_bytes_mib.max(8)),
        });
        ops.push(MpvOp::SetPropertyString {
            name: "demuxer-max-back-bytes".to_string(),
            value: format!("{}MiB", profile.demuxer_max_back_bytes_mib.max(4)),
        });
        ops.push(MpvOp::SetPropertyString {
            name: "network-timeout".to_string(),
            value: profile.network_timeout_secs.max(5).to_string(),
        });
    }

    if !options.http_headers.is_empty()
        && let Ok(entries) = validate_and_format_http_headers(&options.http_headers)
        && !entries.is_empty()
    {
        ops.push(MpvOp::SetPropertyStringList {
            name: "http-header-fields".to_string(),
            values: entries,
        });
    }

    if let Some(start_ms) = options.start_position_ms
        && start_ms > 0
    {
        ops.push(MpvOp::SetPropertyString {
            name: "start".to_string(),
            value: format!("+{}", format_seconds(start_ms)),
        });
    }

    ops.push(MpvOp::Command {
        args: vec![
            "loadfile".to_string(),
            options.uri.clone(),
            "replace".to_string(),
        ],
    });

    for sub in &options.external_subtitles {
        if !sub.trim().is_empty() {
            ops.push(MpvOp::Command {
                args: vec!["sub-add".to_string(), sub.clone()],
            });
        }
    }

    ops
}

/// Translates a `MediaTransportCommand` (emitted by `media_player_controls_contract.ts`)
/// into deterministic `libmpv` operations.
pub fn translate_transport_command(cmd: &MediaTransportCommand) -> Vec<MpvOp> {
    match cmd {
        MediaTransportCommand::Play => vec![MpvOp::SetPropertyFlag {
            name: "pause".to_string(),
            value: false,
        }],
        MediaTransportCommand::Pause => vec![MpvOp::SetPropertyFlag {
            name: "pause".to_string(),
            value: true,
        }],
        MediaTransportCommand::Seek { position_ms } => vec![MpvOp::Command {
            args: vec![
                "seek".to_string(),
                format_seconds(*position_ms),
                "absolute".to_string(),
                "exact".to_string(),
            ],
        }],
        MediaTransportCommand::SeekRelative { delta_ms } => vec![MpvOp::Command {
            args: vec![
                "seek".to_string(),
                format_signed_seconds(*delta_ms),
                "relative".to_string(),
            ],
        }],
        MediaTransportCommand::StepFrame { direction } => {
            let op = if *direction < 0 {
                "frame-back-step"
            } else {
                "frame-step"
            };
            vec![MpvOp::Command {
                args: vec![op.to_string()],
            }]
        }
        MediaTransportCommand::JumpChapter { direction } => {
            let delta = if *direction < 0 { "-1" } else { "1" };
            vec![MpvOp::Command {
                args: vec!["add".to_string(), "chapter".to_string(), delta.to_string()],
            }]
        }
        MediaTransportCommand::SetRate { rate } => vec![MpvOp::SetPropertyDouble {
            name: "speed".to_string(),
            value: clamp_playback_rate(*rate),
        }],
        MediaTransportCommand::SetVolume { percent } => {
            let clamped = (*percent).clamp(VOLUME_MIN_PERCENT, VOLUME_BOOST_MAX_PERCENT);
            vec![MpvOp::SetPropertyDouble {
                name: "volume".to_string(),
                value: clamped as f64,
            }]
        }
        MediaTransportCommand::SetMuted { muted } => vec![MpvOp::SetPropertyFlag {
            name: "mute".to_string(),
            value: *muted,
        }],
        MediaTransportCommand::SetLoopFile { enabled } => vec![MpvOp::SetPropertyString {
            name: "loop-file".to_string(),
            value: if *enabled { "inf" } else { "no" }.to_string(),
        }],
        MediaTransportCommand::SetAbLoop { range } => match range {
            Some(ab) if ab.b_ms > ab.a_ms => vec![
                MpvOp::SetPropertyString {
                    name: "ab-loop-a".to_string(),
                    value: format_seconds(ab.a_ms),
                },
                MpvOp::SetPropertyString {
                    name: "ab-loop-b".to_string(),
                    value: format_seconds(ab.b_ms),
                },
            ],
            _ => vec![
                MpvOp::SetPropertyString {
                    name: "ab-loop-a".to_string(),
                    value: "no".to_string(),
                },
                MpvOp::SetPropertyString {
                    name: "ab-loop-b".to_string(),
                    value: "no".to_string(),
                },
            ],
        },
        MediaTransportCommand::SetFilter { filter } => vec![
            MpvOp::SetPropertyDouble {
                name: "brightness".to_string(),
                value: to_mpv_filter_delta(filter.brightness) as f64,
            },
            MpvOp::SetPropertyDouble {
                name: "contrast".to_string(),
                value: to_mpv_filter_delta(filter.contrast) as f64,
            },
            MpvOp::SetPropertyDouble {
                name: "saturation".to_string(),
                value: to_mpv_filter_delta(filter.saturation) as f64,
            },
        ],
        MediaTransportCommand::SetSubtitleStyle { style } => {
            let scale = if style.size_em.is_finite() {
                (style.size_em.clamp(SUBTITLE_SIZE_MIN_EM, SUBTITLE_SIZE_MAX_EM) * 100.0).round()
                    / 100.0
            } else {
                1.0
            };
            vec![
                MpvOp::SetPropertyDouble {
                    name: "sub-scale".to_string(),
                    value: scale,
                },
                MpvOp::SetPropertyString {
                    name: "sub-color".to_string(),
                    value: format_mpv_sub_color(&style.color_hex),
                },
                MpvOp::SetPropertyString {
                    name: "sub-back-color".to_string(),
                    value: to_mpv_sub_back_color(style.background_opacity_percent),
                },
                MpvOp::SetPropertyDouble {
                    name: "sub-pos".to_string(),
                    value: to_mpv_sub_pos(style.bottom_percent) as f64,
                },
            ]
        }
        MediaTransportCommand::SetSubtitleDelay { delay_ms } => vec![MpvOp::SetPropertyDouble {
            name: "sub-delay".to_string(),
            value: (*delay_ms as f64) / 1000.0,
        }],
        MediaTransportCommand::SelectSubtitleTrack { track_id } => match track_id.as_deref() {
            Some(id) if !id.trim().is_empty() => vec![
                MpvOp::SetPropertyString {
                    name: "sid".to_string(),
                    value: id.to_string(),
                },
                MpvOp::SetPropertyFlag {
                    name: "sub-visibility".to_string(),
                    value: true,
                },
            ],
            _ => vec![
                MpvOp::SetPropertyString {
                    name: "sid".to_string(),
                    value: "no".to_string(),
                },
                MpvOp::SetPropertyFlag {
                    name: "sub-visibility".to_string(),
                    value: false,
                },
            ],
        },
        MediaTransportCommand::SelectAudioTrack { track_id } => vec![MpvOp::SetPropertyString {
            name: "aid".to_string(),
            value: track_id
                .as_deref()
                .filter(|id| !id.trim().is_empty())
                .unwrap_or("auto")
                .to_string(),
        }],
        MediaTransportCommand::AddSubtitleFile { path } => {
            if path.trim().is_empty() {
                Vec::new()
            } else {
                vec![MpvOp::Command {
                    args: vec!["sub-add".to_string(), path.clone()],
                }]
            }
        }
        MediaTransportCommand::SetVideoEnabled { enabled } => vec![MpvOp::SetPropertyString {
            name: "vid".to_string(),
            value: if *enabled { "auto" } else { "no" }.to_string(),
        }],
        MediaTransportCommand::SetGlslShaders { paths } => {
            match crate::shaders::validate_shader_paths(paths) {
                Ok(values) => vec![MpvOp::SetPropertyStringList {
                    name: "glsl-shaders".to_string(),
                    values,
                }],
                Err(_) => Vec::new(),
            }
        }
        MediaTransportCommand::ClearGlslShaders => vec![MpvOp::SetPropertyStringList {
            name: "glsl-shaders".to_string(),
            values: Vec::new(),
        }],
        MediaTransportCommand::Screenshot => vec![MpvOp::Command {
            args: vec!["screenshot".to_string()],
        }],
    }
}
