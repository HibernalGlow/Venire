//! Pure Rust Crux-compatible domain slice for `NSH-75` non-UI platform services:
//! 1. System gallery save planning (`gal` equivalent)
//! 2. Long-running background download session state machine (`flutter_foreground_task` equivalent)
//! 3. SOCKS5 / direct proxy URL validation, credential redaction & routing judgment (`flutter_socks_proxy` equivalent)
//! 4. Read-only device / battery / network throttling policy (`battery_plus` / `device_info_plus` / `connectivity_plus` equivalent)
//!
//! Architecture boundary: zero NSH, Flutter, FRB, JNI, or UI dependencies.

use serde::{Deserialize, Serialize};

/// Canonical platform identifier for platform-service decisions.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum PlatformKind {
    Android,
    Macos,
    Ios,
    Windows,
    Linux,
    Unknown,
}

/// Media category used to resolve gallery save targets.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum GalleryMediaKind {
    Image,
    Animation,
    Ugoira,
    Video,
    Archive,
    Document,
    Audio,
    Other,
}

impl GalleryMediaKind {
    pub fn parse(raw: &str) -> Self {
        match raw.trim().to_ascii_lowercase().as_str() {
            "image" | "photo" | "illust" => Self::Image,
            "animation" | "gif" => Self::Animation,
            "ugoira" => Self::Ugoira,
            "video" | "mp4" | "webm" => Self::Video,
            "archive" | "zip" | "cbz" => Self::Archive,
            "document" | "pdf" | "epub" | "txt" => Self::Document,
            "audio" | "mp3" | "flac" => Self::Audio,
            _ => Self::Other,
        }
    }

    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Image => "image",
            Self::Animation => "animation",
            Self::Ugoira => "ugoira",
            Self::Video => "video",
            Self::Archive => "archive",
            Self::Document => "document",
            Self::Audio => "audio",
            Self::Other => "other",
        }
    }
}

/// Android Scoped Storage MediaStore collection.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "PascalCase")]
pub enum GalleryCollection {
    Pictures,
    Movies,
    Downloads,
}

impl GalleryCollection {
    pub fn root_folder(&self) -> &'static str {
        match self {
            Self::Pictures => "Pictures",
            Self::Movies => "Movies",
            Self::Downloads => "Download",
        }
    }
}

/// Structured error code for native gallery export operations.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum SaveMediaErrorCode {
    PermissionDenied,
    FileNotFound,
    InvalidPath,
    IoError,
    UnsupportedPlatform,
}

/// Request payload for resolving or executing a system gallery export.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SaveMediaRequest {
    pub local_path: String,
    pub media_kind: String,
    pub app_name: String,
    #[serde(default)]
    pub unified_downloads: bool,
}

/// Deterministic save plan computed in pure Rust (never concatenated in TSX).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SaveMediaPlan {
    pub platform: PlatformKind,
    pub media_kind: GalleryMediaKind,
    pub collection: GalleryCollection,
    pub target_relative_path: String,
    pub uses_mediastore: bool,
    pub optional_photo_library: bool,
}

/// Result envelope returned by a native gallery save implementation.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SaveMediaResult {
    pub ok: bool,
    pub target_relative_path: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub uri_or_path: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error_code: Option<SaveMediaErrorCode>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub message: Option<String>,
}

fn sanitize_segment(raw: &str) -> String {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return "unknown".to_owned();
    }
    let cleaned: String = trimmed
        .chars()
        .map(|c| {
            if c.is_ascii_alphanumeric() || c == '-' || c == '_' || c == '.' {
                c
            } else {
                '_'
            }
        })
        .collect();
    if cleaned.is_empty() || cleaned == "." || cleaned == ".." || cleaned.contains("..") {
        "invalid".to_owned()
    } else {
        cleaned
    }
}

/// Resolves the canonical save plan matching `freya_core::paths::resolve_android_mediastore_relative_path`.
pub fn resolve_gallery_save_plan(
    req: &SaveMediaRequest,
    platform: PlatformKind,
) -> Result<SaveMediaPlan, SaveMediaErrorCode> {
    let local = req.local_path.trim();
    if local.is_empty() || local.contains('\0') {
        return Err(SaveMediaErrorCode::InvalidPath);
    }

    let media_kind = GalleryMediaKind::parse(&req.media_kind);
    let collection = if req.unified_downloads {
        GalleryCollection::Downloads
    } else {
        match media_kind {
            GalleryMediaKind::Image | GalleryMediaKind::Animation | GalleryMediaKind::Ugoira => {
                GalleryCollection::Pictures
            }
            GalleryMediaKind::Video => GalleryCollection::Movies,
            _ => GalleryCollection::Downloads,
        }
    };

    let app_seg = sanitize_segment(&req.app_name);
    let (uses_mediastore, optional_photo_library, target_relative_path) = match platform {
        PlatformKind::Android => {
            let rel = if app_seg == "unknown" || app_seg == "invalid" {
                format!("{}/Freya", collection.root_folder())
            } else {
                format!("{}/Freya/{app_seg}", collection.root_folder())
            };
            (true, false, rel)
        }
        PlatformKind::Macos => {
            let rel = if app_seg == "unknown" || app_seg == "invalid" {
                "Downloads/Freya".to_owned()
            } else {
                format!("Downloads/Freya/{app_seg}")
            };
            (
                false,
                matches!(collection, GalleryCollection::Pictures | GalleryCollection::Movies),
                rel,
            )
        }
        PlatformKind::Ios => {
            let rel = if app_seg == "unknown" || app_seg == "invalid" {
                "Freya".to_owned()
            } else {
                format!("Freya/{app_seg}")
            };
            (false, true, rel)
        }
        _ => {
            let rel = if app_seg == "unknown" || app_seg == "invalid" {
                "Downloads/Freya".to_owned()
            } else {
                format!("Downloads/Freya/{app_seg}")
            };
            (false, false, rel)
        }
    };

    Ok(SaveMediaPlan {
        platform,
        media_kind,
        collection,
        target_relative_path,
        uses_mediastore,
        optional_photo_library,
    })
}

/// Phase of a long-running background download session.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum BackgroundSessionPhase {
    Idle,
    Running,
    Paused,
    Cancelled,
    Completed,
}

/// Events driving the background download session state machine.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "camelCase")]
pub enum BackgroundSessionEvent {
    Start {
        session_id: String,
        active_count: u32,
        total_bytes: u64,
    },
    Progress {
        active_count: u32,
        completed_count: u32,
        downloaded_bytes: u64,
        total_bytes: u64,
    },
    Pause {
        reason: String,
    },
    Resume,
    Cancel,
    Complete,
}

/// Immutable, monotonically versioned snapshot of the background download session.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BackgroundSessionSnapshot {
    pub revision: u64,
    pub phase: BackgroundSessionPhase,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub session_id: Option<String>,
    pub active_count: u32,
    pub completed_count: u32,
    pub downloaded_bytes: u64,
    pub total_bytes: u64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub pause_reason: Option<String>,
}

impl Default for BackgroundSessionSnapshot {
    fn default() -> Self {
        Self {
            revision: 0,
            phase: BackgroundSessionPhase::Idle,
            session_id: None,
            active_count: 0,
            completed_count: 0,
            downloaded_bytes: 0,
            total_bytes: 0,
            pause_reason: None,
        }
    }
}

impl BackgroundSessionSnapshot {
    /// Foreground service (`dataSync`) must stay alive ONLY while actively running downloads.
    pub fn requires_foreground_service(&self) -> bool {
        self.phase == BackgroundSessionPhase::Running && self.active_count > 0
    }

    pub fn progress_percent(&self) -> Option<u8> {
        if self.total_bytes == 0 {
            return None;
        }
        let pct = self.downloaded_bytes.saturating_mul(100) / self.total_bytes;
        Some(pct.min(100) as u8)
    }
}

/// Pure reducer advancing `BackgroundSessionSnapshot` with monotonic `revision`.
pub fn reduce_background_session(
    current: &BackgroundSessionSnapshot,
    event: BackgroundSessionEvent,
) -> BackgroundSessionSnapshot {
    let next_rev = current.revision.saturating_add(1);
    match event {
        BackgroundSessionEvent::Start {
            session_id,
            active_count,
            total_bytes,
        } => {
            let trimmed = session_id.trim();
            let sid = (!trimmed.is_empty()).then(|| trimmed.to_owned());
            let phase = if active_count > 0 && sid.is_some() {
                BackgroundSessionPhase::Running
            } else {
                BackgroundSessionPhase::Idle
            };
            BackgroundSessionSnapshot {
                revision: next_rev,
                phase,
                session_id: sid,
                active_count,
                completed_count: 0,
                downloaded_bytes: 0,
                total_bytes,
                pause_reason: None,
            }
        }
        BackgroundSessionEvent::Progress {
            active_count,
            completed_count,
            downloaded_bytes,
            total_bytes,
        } => {
            if matches!(
                current.phase,
                BackgroundSessionPhase::Idle
                    | BackgroundSessionPhase::Cancelled
                    | BackgroundSessionPhase::Completed
            ) {
                return current.clone();
            }
            let clamped_downloaded = if total_bytes > 0 {
                downloaded_bytes.min(total_bytes)
            } else {
                downloaded_bytes
            };
            let phase = if active_count == 0 && current.phase == BackgroundSessionPhase::Running {
                BackgroundSessionPhase::Completed
            } else {
                current.phase
            };
            BackgroundSessionSnapshot {
                revision: next_rev,
                phase,
                session_id: current.session_id.clone(),
                active_count,
                completed_count,
                downloaded_bytes: clamped_downloaded,
                total_bytes,
                pause_reason: current.pause_reason.clone(),
            }
        }
        BackgroundSessionEvent::Pause { reason } => {
            if current.phase != BackgroundSessionPhase::Running {
                return current.clone();
            }
            let clean_reason = reason.trim();
            BackgroundSessionSnapshot {
                revision: next_rev,
                phase: BackgroundSessionPhase::Paused,
                session_id: current.session_id.clone(),
                active_count: current.active_count,
                completed_count: current.completed_count,
                downloaded_bytes: current.downloaded_bytes,
                total_bytes: current.total_bytes,
                pause_reason: (!clean_reason.is_empty()).then(|| clean_reason.to_owned()),
            }
        }
        BackgroundSessionEvent::Resume => {
            if current.phase != BackgroundSessionPhase::Paused || current.active_count == 0 {
                return current.clone();
            }
            BackgroundSessionSnapshot {
                revision: next_rev,
                phase: BackgroundSessionPhase::Running,
                session_id: current.session_id.clone(),
                active_count: current.active_count,
                completed_count: current.completed_count,
                downloaded_bytes: current.downloaded_bytes,
                total_bytes: current.total_bytes,
                pause_reason: None,
            }
        }
        BackgroundSessionEvent::Cancel => {
            if matches!(
                current.phase,
                BackgroundSessionPhase::Idle
                    | BackgroundSessionPhase::Cancelled
                    | BackgroundSessionPhase::Completed
            ) {
                return current.clone();
            }
            BackgroundSessionSnapshot {
                revision: next_rev,
                phase: BackgroundSessionPhase::Cancelled,
                session_id: current.session_id.clone(),
                active_count: 0,
                completed_count: current.completed_count,
                downloaded_bytes: current.downloaded_bytes,
                total_bytes: current.total_bytes,
                pause_reason: None,
            }
        }
        BackgroundSessionEvent::Complete => {
            if !matches!(
                current.phase,
                BackgroundSessionPhase::Running | BackgroundSessionPhase::Paused
            ) {
                return current.clone();
            }
            BackgroundSessionSnapshot {
                revision: next_rev,
                phase: BackgroundSessionPhase::Completed,
                session_id: current.session_id.clone(),
                active_count: 0,
                completed_count: current.completed_count,
                downloaded_bytes: current.total_bytes.max(current.downloaded_bytes),
                total_bytes: current.total_bytes,
                pause_reason: None,
            }
        }
    }
}

/// Supported proxy schemes aligned with `ptilo-engine::network_diag::validate_proxy_url`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum ProxyScheme {
    Http,
    Https,
    Socks5,
    Socks5h,
}

impl ProxyScheme {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Http => "http",
            Self::Https => "https",
            Self::Socks5 => "socks5",
            Self::Socks5h => "socks5h",
        }
    }

    pub fn is_socks(&self) -> bool {
        matches!(self, Self::Socks5 | Self::Socks5h)
    }
}

/// Validation failure reasons for a proxy URL.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum ProxyValidationError {
    Empty,
    ContainsWhitespace,
    InvalidUrl,
    UnsupportedScheme,
    MissingHost,
    InvalidPort,
    UnexpectedQueryOrFragment,
}

/// Validated, credential-redacted proxy descriptor.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ValidatedProxyUrl {
    pub scheme: ProxyScheme,
    pub host: String,
    pub port: u16,
    pub has_credentials: bool,
    pub redacted_endpoint: String,
}

/// Pure Rust proxy URL validator matching `ptilo-engine` rules without pulling `reqwest`/`url`.
pub fn validate_proxy_url(raw: &str) -> Result<ValidatedProxyUrl, ProxyValidationError> {
    if raw.is_empty() {
        return Err(ProxyValidationError::Empty);
    }
    if raw.chars().any(char::is_whitespace) {
        return Err(ProxyValidationError::ContainsWhitespace);
    }
    if raw.contains('?') || raw.contains('#') {
        return Err(ProxyValidationError::UnexpectedQueryOrFragment);
    }
    let sep = "://";
    let (scheme_raw, rest) = raw
        .split_once(sep)
        .ok_or(ProxyValidationError::InvalidUrl)?;
    let scheme = match scheme_raw.to_ascii_lowercase().as_str() {
        "http" => ProxyScheme::Http,
        "https" => ProxyScheme::Https,
        "socks5" => ProxyScheme::Socks5,
        "socks5h" => ProxyScheme::Socks5h,
        _ => return Err(ProxyValidationError::UnsupportedScheme),
    };

    let authority = rest.split('/').next().unwrap_or("");
    let (has_credentials, host_port) = match authority.rsplit_once('@') {
        Some((creds, hp)) => (!creds.is_empty(), hp),
        None => (false, authority),
    };
    if host_port.is_empty() {
        return Err(ProxyValidationError::MissingHost);
    }

    let (host, port_str) = if let Some(after_bracket) = host_port.strip_prefix('[') {
        let (ipv6, after_end) = after_bracket
            .split_once(']')
            .ok_or(ProxyValidationError::InvalidUrl)?;
        let port_part = after_end
            .strip_prefix(':')
            .ok_or(ProxyValidationError::InvalidPort)?;
        (format!("[{ipv6}]"), port_part)
    } else {
        let (h, p) = host_port
            .rsplit_once(':')
            .ok_or(ProxyValidationError::InvalidPort)?;
        (h.to_owned(), p)
    };

    if host.is_empty() || host == "[]" {
        return Err(ProxyValidationError::MissingHost);
    }
    let port: u16 = port_str
        .parse()
        .map_err(|_| ProxyValidationError::InvalidPort)?;
    if port == 0 {
        return Err(ProxyValidationError::InvalidPort);
    }

    let redacted_endpoint = if has_credentials {
        format!("{}{sep}***@{host}:{port}", scheme.as_str())
    } else {
        format!("{}{sep}{host}:{port}", scheme.as_str())
    };

    Ok(ValidatedProxyUrl {
        scheme,
        host,
        port,
        has_credentials,
        redacted_endpoint,
    })
}

/// Strips any embedded `user:pass@` credentials from a proxy URL before logging.
pub fn redact_proxy_url(raw: &str) -> String {
    match validate_proxy_url(raw) {
        Ok(valid) => valid.redacted_endpoint,
        Err(_) => {
            let sep = "://";
            if let Some((scheme, rest)) = raw.split_once(sep)
                && let Some((_, after_at)) = rest.rsplit_once('@')
            {
                return format!("{scheme}{sep}***@{after_at}");
            }
            raw.to_owned()
        }
    }
}

/// Effective routing mode after applying `force_direct` and `bypass_system_proxy`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum EffectiveProxyMode {
    DirectForced,
    ExplicitProxy,
    SystemDefault,
    DirectNoSystem,
}

/// Input parameters for evaluating effective network proxy routing.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct ProxyConfigInput {
    #[serde(default)]
    pub force_direct: bool,
    #[serde(default)]
    pub bypass_system_proxy: bool,
    #[serde(default)]
    pub explicit_proxy_url: Option<String>,
}

/// Redacted network routing summary safe to return to NSH TSX and diagnostic logs.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EffectiveProxySummary {
    pub effective_mode: EffectiveProxyMode,
    pub proxy_type: String,
    pub has_explicit_proxy: bool,
    pub force_direct: bool,
    pub bypass_system_proxy: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub redacted_endpoint: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub validation_error: Option<ProxyValidationError>,
}

/// Evaluates effective proxy behavior (`force_direct` always overrides explicit proxy).
pub fn evaluate_proxy_config(input: &ProxyConfigInput) -> EffectiveProxySummary {
    let raw_explicit = input
        .explicit_proxy_url
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty());

    if input.force_direct {
        return EffectiveProxySummary {
            effective_mode: EffectiveProxyMode::DirectForced,
            proxy_type: "none".to_owned(),
            has_explicit_proxy: raw_explicit.is_some(),
            force_direct: true,
            bypass_system_proxy: input.bypass_system_proxy,
            redacted_endpoint: None,
            validation_error: None,
        };
    }

    if let Some(raw) = raw_explicit {
        match validate_proxy_url(raw) {
            Ok(valid) => {
                return EffectiveProxySummary {
                    effective_mode: EffectiveProxyMode::ExplicitProxy,
                    proxy_type: valid.scheme.as_str().to_owned(),
                    has_explicit_proxy: true,
                    force_direct: false,
                    bypass_system_proxy: input.bypass_system_proxy,
                    redacted_endpoint: Some(valid.redacted_endpoint),
                    validation_error: None,
                };
            }
            Err(err) => {
                return EffectiveProxySummary {
                    effective_mode: if input.bypass_system_proxy {
                        EffectiveProxyMode::DirectNoSystem
                    } else {
                        EffectiveProxyMode::SystemDefault
                    },
                    proxy_type: "invalid".to_owned(),
                    has_explicit_proxy: true,
                    force_direct: false,
                    bypass_system_proxy: input.bypass_system_proxy,
                    redacted_endpoint: None,
                    validation_error: Some(err),
                };
            }
        }
    }

    EffectiveProxySummary {
        effective_mode: if input.bypass_system_proxy {
            EffectiveProxyMode::DirectNoSystem
        } else {
            EffectiveProxyMode::SystemDefault
        },
        proxy_type: if input.bypass_system_proxy {
            "none".to_owned()
        } else {
            "system".to_owned()
        },
        has_explicit_proxy: false,
        force_direct: false,
        bypass_system_proxy: input.bypass_system_proxy,
        redacted_endpoint: None,
        validation_error: None,
    }
}

/// Network transport type reported by host runtime.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum NetworkType {
    Wifi,
    Cellular,
    Ethernet,
    None,
    Unknown,
}

/// Minimal read-only snapshot for download throttling, power-save policy, and diagnostics.
/// Desktop battery-less hosts (Mac mini / Studio) must pass `battery_level: None, is_charging: None`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DeviceRuntimeSnapshot {
    pub platform: PlatformKind,
    #[serde(default)]
    pub os_version: Option<String>,
    pub network_type: NetworkType,
    #[serde(default)]
    pub is_metered: Option<bool>,
    #[serde(default)]
    pub battery_level: Option<u8>,
    #[serde(default)]
    pub is_charging: Option<bool>,
    #[serde(default)]
    pub is_power_save_mode: Option<bool>,
}

/// Result of evaluating whether background downloads should proceed or pause.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "decision", rename_all = "snake_case")]
pub enum DownloadThrottleDecision {
    Allow,
    PauseOffline,
    PauseMetered,
    PausePowerSave,
    PauseLowBattery { battery_level: u8, threshold: u8 },
}

/// Evaluates download throttling policy from the host device/battery/network snapshot.
pub fn evaluate_download_policy(
    snapshot: &DeviceRuntimeSnapshot,
    allow_metered: bool,
    low_battery_threshold: u8,
) -> DownloadThrottleDecision {
    if snapshot.network_type == NetworkType::None {
        return DownloadThrottleDecision::PauseOffline;
    }

    let metered = snapshot
        .is_metered
        .unwrap_or(snapshot.network_type == NetworkType::Cellular);
    if metered && !allow_metered {
        return DownloadThrottleDecision::PauseMetered;
    }

    if snapshot.is_power_save_mode == Some(true) && snapshot.is_charging != Some(true) {
        return DownloadThrottleDecision::PausePowerSave;
    }

    if let Some(level) = snapshot.battery_level {
        let clamped = level.min(100);
        if clamped <= low_battery_threshold && snapshot.is_charging != Some(true) {
            return DownloadThrottleDecision::PauseLowBattery {
                battery_level: clamped,
                threshold: low_battery_threshold,
            };
        }
    }

    DownloadThrottleDecision::Allow
}

#[cfg(test)]
mod tests {
    use super::*;

    fn mk_proxy(scheme: &str, authority: &str) -> String {
        format!("{scheme}://{authority}")
    }

    #[test]
    fn gallery_plan_routes_android_and_macos_correctly() {
        let img = SaveMediaRequest {
            local_path: "/tmp/a.jpg".to_owned(),
            media_kind: "image".to_owned(),
            app_name: "ptilo".to_owned(),
            unified_downloads: false,
        };
        let android_img = resolve_gallery_save_plan(&img, PlatformKind::Android).unwrap();
        assert_eq!(android_img.collection, GalleryCollection::Pictures);
        assert_eq!(android_img.target_relative_path, "Pictures/Freya/ptilo");
        assert!(android_img.uses_mediastore);

        let video = SaveMediaRequest {
            media_kind: "video".to_owned(),
            ..img.clone()
        };
        let android_vid = resolve_gallery_save_plan(&video, PlatformKind::Android).unwrap();
        assert_eq!(android_vid.collection, GalleryCollection::Movies);
        assert_eq!(android_vid.target_relative_path, "Movies/Freya/ptilo");

        let unified = SaveMediaRequest {
            unified_downloads: true,
            ..img.clone()
        };
        let android_uni = resolve_gallery_save_plan(&unified, PlatformKind::Android).unwrap();
        assert_eq!(android_uni.collection, GalleryCollection::Downloads);
        assert_eq!(android_uni.target_relative_path, "Download/Freya/ptilo");

        let mac_img = resolve_gallery_save_plan(&img, PlatformKind::Macos).unwrap();
        assert!(!mac_img.uses_mediastore);
        assert!(mac_img.optional_photo_library);
        assert_eq!(mac_img.target_relative_path, "Downloads/Freya/ptilo");

        let bad = SaveMediaRequest {
            local_path: "   ".to_owned(),
            ..img
        };
        assert_eq!(
            resolve_gallery_save_plan(&bad, PlatformKind::Android),
            Err(SaveMediaErrorCode::InvalidPath)
        );
    }

    #[test]
    fn background_session_transitions_and_releases_foreground_service() {
        let idle = BackgroundSessionSnapshot::default();
        assert!(!idle.requires_foreground_service());

        let running = reduce_background_session(
            &idle,
            BackgroundSessionEvent::Start {
                session_id: "batch-1".to_owned(),
                active_count: 3,
                total_bytes: 1000,
            },
        );
        assert_eq!(running.revision, 1);
        assert_eq!(running.phase, BackgroundSessionPhase::Running);
        assert!(running.requires_foreground_service());

        let progressed = reduce_background_session(
            &running,
            BackgroundSessionEvent::Progress {
                active_count: 1,
                completed_count: 2,
                downloaded_bytes: 500,
                total_bytes: 1000,
            },
        );
        assert_eq!(progressed.revision, 2);
        assert_eq!(progressed.progress_percent(), Some(50));
        assert!(progressed.requires_foreground_service());

        let paused = reduce_background_session(
            &progressed,
            BackgroundSessionEvent::Pause {
                reason: "metered_network".to_owned(),
            },
        );
        assert_eq!(paused.phase, BackgroundSessionPhase::Paused);
        assert!(!paused.requires_foreground_service());
        assert_eq!(paused.pause_reason.as_deref(), Some("metered_network"));

        let resumed = reduce_background_session(&paused, BackgroundSessionEvent::Resume);
        assert_eq!(resumed.phase, BackgroundSessionPhase::Running);
        assert!(resumed.requires_foreground_service());

        let completed = reduce_background_session(
            &resumed,
            BackgroundSessionEvent::Progress {
                active_count: 0,
                completed_count: 3,
                downloaded_bytes: 1000,
                total_bytes: 1000,
            },
        );
        assert_eq!(completed.phase, BackgroundSessionPhase::Completed);
        assert!(!completed.requires_foreground_service());
        assert_eq!(completed.progress_percent(), Some(100));

        let cancelled = reduce_background_session(&resumed, BackgroundSessionEvent::Cancel);
        assert_eq!(cancelled.phase, BackgroundSessionPhase::Cancelled);
        assert!(!cancelled.requires_foreground_service());
    }

    #[test]
    fn proxy_validation_redaction_and_force_direct_precedence() {
        assert!(validate_proxy_url(&mk_proxy("socks5h", "127.0.0.1:7890")).is_ok());
        assert!(validate_proxy_url(&mk_proxy("socks5", "127.0.0.1:1080")).is_ok());
        assert!(validate_proxy_url(&mk_proxy("http", "localhost:8080")).is_ok());
        assert!(validate_proxy_url(&mk_proxy("https", "[::1]:8443")).is_ok());

        assert_eq!(
            validate_proxy_url(&mk_proxy("ftp", "127.0.0.1:21")),
            Err(ProxyValidationError::UnsupportedScheme)
        );
        assert_eq!(
            validate_proxy_url(&mk_proxy("socks5", "127.0.0.1:0")),
            Err(ProxyValidationError::InvalidPort)
        );
        assert_eq!(
            validate_proxy_url(&mk_proxy("socks5", "127.0.0.1:1080?x=1")),
            Err(ProxyValidationError::UnexpectedQueryOrFragment)
        );
        assert_eq!(
            validate_proxy_url(&mk_proxy("socks5", "127.0.0.1:1080 ")),
            Err(ProxyValidationError::ContainsWhitespace)
        );

        let auth_url = mk_proxy("socks5h", "alice:secret@127.0.0.1:7890");
        let with_auth = validate_proxy_url(&auth_url).unwrap();
        assert!(with_auth.has_credentials);
        assert_eq!(
            with_auth.redacted_endpoint,
            mk_proxy("socks5h", "***@127.0.0.1:7890")
        );
        assert!(!redact_proxy_url(&auth_url).contains("secret"));

        let forced = evaluate_proxy_config(&ProxyConfigInput {
            force_direct: true,
            bypass_system_proxy: false,
            explicit_proxy_url: Some(mk_proxy("socks5h", "127.0.0.1:7890")),
        });
        assert_eq!(forced.effective_mode, EffectiveProxyMode::DirectForced);
        assert_eq!(forced.redacted_endpoint, None);
        assert!(forced.has_explicit_proxy);

        let explicit = evaluate_proxy_config(&ProxyConfigInput {
            force_direct: false,
            bypass_system_proxy: true,
            explicit_proxy_url: Some(mk_proxy("socks5h", "user:pw@127.0.0.1:7890")),
        });
        assert_eq!(explicit.effective_mode, EffectiveProxyMode::ExplicitProxy);
        assert_eq!(explicit.proxy_type, "socks5h");
        assert_eq!(
            explicit.redacted_endpoint,
            Some(mk_proxy("socks5h", "***@127.0.0.1:7890"))
        );
    }

    #[test]
    fn device_policy_handles_batteryless_macos_and_android_limits() {
        let mac_mini = DeviceRuntimeSnapshot {
            platform: PlatformKind::Macos,
            os_version: Some("15.2".to_owned()),
            network_type: NetworkType::Ethernet,
            is_metered: Some(false),
            battery_level: None,
            is_charging: None,
            is_power_save_mode: Some(false),
        };
        assert_eq!(
            evaluate_download_policy(&mac_mini, false, 15),
            DownloadThrottleDecision::Allow
        );

        let android_cellular = DeviceRuntimeSnapshot {
            platform: PlatformKind::Android,
            os_version: Some("15".to_owned()),
            network_type: NetworkType::Cellular,
            is_metered: None,
            battery_level: Some(60),
            is_charging: Some(false),
            is_power_save_mode: Some(false),
        };
        assert_eq!(
            evaluate_download_policy(&android_cellular, false, 15),
            DownloadThrottleDecision::PauseMetered
        );
        assert_eq!(
            evaluate_download_policy(&android_cellular, true, 15),
            DownloadThrottleDecision::Allow
        );

        let low_bat = DeviceRuntimeSnapshot {
            network_type: NetworkType::Wifi,
            battery_level: Some(10),
            is_charging: Some(false),
            ..android_cellular.clone()
        };
        assert_eq!(
            evaluate_download_policy(&low_bat, false, 15),
            DownloadThrottleDecision::PauseLowBattery {
                battery_level: 10,
                threshold: 15
            }
        );

        let charging_low = DeviceRuntimeSnapshot {
            is_charging: Some(true),
            ..low_bat
        };
        assert_eq!(
            evaluate_download_policy(&charging_low, false, 15),
            DownloadThrottleDecision::Allow
        );

        let offline = DeviceRuntimeSnapshot {
            network_type: NetworkType::None,
            ..mac_mini
        };
        assert_eq!(
            evaluate_download_policy(&offline, true, 15),
            DownloadThrottleDecision::PauseOffline
        );
    }
}
