//! Pure framework-agnostic Rust domain slice for Rossi comic detail first-screen
//! layout and per-source independent settings (`NSH-117`).
//!
//! Architecture boundary:
//! - Zero UI, Flutter, NSH, or storage-engine dependencies.
//! - Deterministic pure functions + revisioned immutable snapshot state.
//! - Handles:
//!   - Default layout (`fullscreen: false`, `preview_percent: 28`, `tags_first: false`).
//!   - Clamping `preview_percent` to `15..=60` (non-finite falls back to `28`).
//!   - `rossi_preview_height(height, strip, percent)` reserving thumbnail rail +
//!     short-window chrome floor (`145px` reserved, min `60px` body).
//!   - Freya dotted-path-safe source key encoding (`detail.rossi.sources.id_<encoded>`
//!     with `.` escaped as `%2E`).
//!   - Copy-site-on-first-independent-toggle semantics and retaining the last private
//!     override when temporarily switching back to follow the site.
//!   - Detached (bubble/floating) reset preserving `fullscreen` while resetting
//!     `tags_first` and `preview_percent`.

use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::collections::BTreeMap;

pub const ROSSI_SITE_KEY: &str = "detail.rossi.defaults";
pub const ROSSI_PREVIEW_MIN: u32 = 15;
pub const ROSSI_PREVIEW_MAX: u32 = 60;
pub const ROSSI_DEFAULT_PREVIEW_PERCENT: u32 = 28;
pub const ROSSI_MIN_PREVIEW_BODY: i64 = 60;
pub const ROSSI_RESERVED_CHROME_HEIGHT: i64 = 145;

fn default_true() -> bool {
    true
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RossiDetailLayout {
    pub fullscreen: bool,
    pub preview_percent: u32,
    pub tags_first: bool,
    #[serde(default = "default_true")]
    pub show_like_action: bool,
    #[serde(default = "default_true")]
    pub show_comment_action: bool,
    #[serde(default = "default_true")]
    pub show_local_collect_action: bool,
    #[serde(default = "default_true")]
    pub show_cloud_collect_action: bool,
}

impl Default for RossiDetailLayout {
    fn default() -> Self {
        Self {
            fullscreen: false,
            preview_percent: ROSSI_DEFAULT_PREVIEW_PERCENT,
            tags_first: false,
            show_like_action: true,
            show_comment_action: true,
            show_local_collect_action: true,
            show_cloud_collect_action: true,
        }
    }
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, Default, PartialEq, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RossiDetailLayoutPatch {
    pub fullscreen: Option<bool>,
    pub preview_percent: Option<f64>,
    pub tags_first: Option<bool>,
    pub show_like_action: Option<bool>,
    pub show_comment_action: Option<bool>,
    pub show_local_collect_action: Option<bool>,
    pub show_cloud_collect_action: Option<bool>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RossiDetailSourceRecord {
    pub fullscreen: bool,
    pub preview_percent: u32,
    pub tags_first: bool,
    #[serde(default = "default_true")]
    pub show_like_action: bool,
    #[serde(default = "default_true")]
    pub show_comment_action: bool,
    #[serde(default = "default_true")]
    pub show_local_collect_action: bool,
    #[serde(default = "default_true")]
    pub show_cloud_collect_action: bool,
    pub independent: bool,
}

impl RossiDetailSourceRecord {
    pub fn from_layout(layout: RossiDetailLayout, independent: bool) -> Self {
        Self {
            fullscreen: layout.fullscreen,
            preview_percent: layout.preview_percent,
            tags_first: layout.tags_first,
            show_like_action: layout.show_like_action,
            show_comment_action: layout.show_comment_action,
            show_local_collect_action: layout.show_local_collect_action,
            show_cloud_collect_action: layout.show_cloud_collect_action,
            independent,
        }
    }

    pub fn layout(self) -> RossiDetailLayout {
        RossiDetailLayout {
            fullscreen: self.fullscreen,
            preview_percent: self.preview_percent,
            tags_first: self.tags_first,
            show_like_action: self.show_like_action,
            show_comment_action: self.show_comment_action,
            show_local_collect_action: self.show_local_collect_action,
            show_cloud_collect_action: self.show_cloud_collect_action,
        }
    }
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RossiDetailLayoutSnapshot {
    pub plugin_id: String,
    pub storage_key: String,
    pub independent: bool,
    pub layout: RossiDetailLayout,
    pub revision: u64,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RossiDetailWritePlan {
    pub key: String,
    pub value: Value,
    pub snapshot: RossiDetailLayoutSnapshot,
}

/// Clamp and round preview height budget percentage into `15..=60`.
/// Non-finite values fall back to the default `28%`.
pub fn clamp_preview_percent(value: f64) -> u32 {
    if !value.is_finite() {
        return ROSSI_DEFAULT_PREVIEW_PERCENT;
    }
    let rounded = value.round() as i64;
    rounded.clamp(ROSSI_PREVIEW_MIN as i64, ROSSI_PREVIEW_MAX as i64) as u32
}

/// Compute media preview frame height in logical points while accounting for the
/// thumbnail strip inside the chosen budget and keeping toolbar + one scrollable
/// row reachable in short windows.
pub fn rossi_preview_height(height: f64, strip: f64, percent: f64) -> i64 {
    let clamped_pct = clamp_preview_percent(percent) as f64;
    let safe_height = if height.is_finite() { height } else { 0.0 };
    let safe_strip = if strip.is_finite() { strip } else { 0.0 };
    let budget = (safe_height * clamped_pct / 100.0).round() as i64;
    let max_budget = (safe_height as i64) - ROSSI_RESERVED_CHROME_HEIGHT;
    let available = budget.min(max_budget) - (safe_strip.round() as i64);
    available.max(ROSSI_MIN_PREVIEW_BODY)
}

/// Encode a plugin ID as a single opaque Freya dotted-path segment, matching
/// JS `encodeURIComponent(id).replaceAll(".", "%2E")`.
pub fn rossi_source_key(plugin_id: &str) -> String {
    let mut encoded = String::with_capacity(plugin_id.len());
    for byte in plugin_id.bytes() {
        let is_unreserved = byte.is_ascii_alphanumeric()
            || matches!(byte, b'-' | b'_' | b'!' | b'~' | b'*' | b'\'' | b'(' | b')');
        if is_unreserved {
            encoded.push(byte as char);
        } else {
            encoded.push('%');
            let hi = byte >> 4;
            let lo = byte & 0x0f;
            encoded.push(hex_upper(hi));
            encoded.push(hex_upper(lo));
        }
    }
    format!("detail.rossi.sources.id_{encoded}")
}

fn hex_upper(nibble: u8) -> char {
    match nibble {
        0..=9 => (b'0' + nibble) as char,
        10..=15 => (b'A' + (nibble - 10)) as char,
        _ => '0',
    }
}

/// Decode a stored JSON string for either `detail.rossi.defaults` or a per-source
/// entry. Invalid or malformed payloads return `None`.
pub fn decode_rossi_detail_record(raw: &str) -> Option<RossiDetailSourceRecord> {
    if raw.trim().is_empty() {
        return None;
    }
    let data: Value = serde_json::from_str(raw).ok()?;
    let obj = data.as_object()?;
    let fullscreen = obj.get("fullscreen").and_then(Value::as_bool).unwrap_or(false);
    let tags_first = obj.get("tagsFirst").and_then(Value::as_bool).unwrap_or(false);
    let preview_percent = obj
        .get("previewPercent")
        .and_then(Value::as_f64)
        .map(clamp_preview_percent)
        .unwrap_or(ROSSI_DEFAULT_PREVIEW_PERCENT);
    let independent = obj
        .get("independent")
        .and_then(Value::as_bool)
        .unwrap_or(false);
    let show_like_action = obj
        .get("showLikeAction")
        .and_then(Value::as_bool)
        .unwrap_or(true);
    let show_comment_action = obj
        .get("showCommentAction")
        .and_then(Value::as_bool)
        .unwrap_or(true);
    let show_local_collect_action = obj
        .get("showLocalCollectAction")
        .and_then(Value::as_bool)
        .unwrap_or(true);
    let show_cloud_collect_action = obj
        .get("showCloudCollectAction")
        .and_then(Value::as_bool)
        .unwrap_or(true);
    Some(RossiDetailSourceRecord {
        fullscreen,
        preview_percent,
        tags_first,
        show_like_action,
        show_comment_action,
        show_local_collect_action,
        show_cloud_collect_action,
        independent,
    })
}

/// Resolve the effective snapshot for a plugin from raw stored JSON strings
/// without requiring a persistent mutable store instance.
pub fn resolve_detail_layout_from_raw(
    plugin_id: &str,
    site_raw: Option<&str>,
    source_raw: Option<&str>,
    revision: u64,
) -> RossiDetailLayoutSnapshot {
    let site = site_raw
        .and_then(decode_rossi_detail_record)
        .map(RossiDetailSourceRecord::layout)
        .unwrap_or_default();
    let local = source_raw.and_then(decode_rossi_detail_record);
    let independent = local.map(|r| r.independent).unwrap_or(false);
    let layout = if independent {
        local.map(RossiDetailSourceRecord::layout).unwrap_or(site)
    } else {
        site
    };
    RossiDetailLayoutSnapshot {
        plugin_id: plugin_id.to_owned(),
        storage_key: if independent {
            rossi_source_key(plugin_id)
        } else {
            ROSSI_SITE_KEY.to_owned()
        },
        independent,
        layout,
        revision,
    }
}

/// Compute the deterministic write plan for toggling per-source independence.
/// Copies the site default on first enable, and preserves the last private choice
/// when switching back to follow the site.
pub fn plan_set_independent(
    plugin_id: &str,
    site_raw: Option<&str>,
    source_raw: Option<&str>,
    enabled: bool,
    revision: u64,
) -> RossiDetailWritePlan {
    let site = site_raw
        .and_then(decode_rossi_detail_record)
        .map(RossiDetailSourceRecord::layout)
        .unwrap_or_default();
    let existing = source_raw.and_then(decode_rossi_detail_record);
    let next_record = match existing {
        Some(prev) => RossiDetailSourceRecord {
            independent: enabled,
            ..prev
        },
        None => RossiDetailSourceRecord::from_layout(site, enabled),
    };
    let effective = if enabled { next_record.layout() } else { site };
    let key = rossi_source_key(plugin_id);
    let next_rev = if existing.map(|r| r.independent) == Some(enabled) {
        revision
    } else {
        revision.saturating_add(1)
    };
    RossiDetailWritePlan {
        key: key.clone(),
        value: json!({
            "fullscreen": next_record.fullscreen,
            "previewPercent": next_record.preview_percent,
            "tagsFirst": next_record.tags_first,
            "showLikeAction": next_record.show_like_action,
            "showCommentAction": next_record.show_comment_action,
            "showLocalCollectAction": next_record.show_local_collect_action,
            "showCloudCollectAction": next_record.show_cloud_collect_action,
            "independent": next_record.independent,
        }),
        snapshot: RossiDetailLayoutSnapshot {
            plugin_id: plugin_id.to_owned(),
            storage_key: if enabled {
                key
            } else {
                ROSSI_SITE_KEY.to_owned()
            },
            independent: enabled,
            layout: effective,
            revision: next_rev,
        },
    }
}

/// Compute the deterministic write plan for updating the active layout (either
/// the source override when independent, or the site default otherwise).
pub fn plan_update_layout(
    plugin_id: &str,
    site_raw: Option<&str>,
    source_raw: Option<&str>,
    patch: RossiDetailLayoutPatch,
    revision: u64,
) -> RossiDetailWritePlan {
    let site = site_raw
        .and_then(decode_rossi_detail_record)
        .map(RossiDetailSourceRecord::layout)
        .unwrap_or_default();
    let local = source_raw.and_then(decode_rossi_detail_record);
    let independent = local.map(|r| r.independent).unwrap_or(false);
    let current = if independent {
        local.map(RossiDetailSourceRecord::layout).unwrap_or(site)
    } else {
        site
    };
    let next = RossiDetailLayout {
        fullscreen: patch.fullscreen.unwrap_or(current.fullscreen),
        tags_first: patch.tags_first.unwrap_or(current.tags_first),
        preview_percent: patch
            .preview_percent
            .map(clamp_preview_percent)
            .unwrap_or(current.preview_percent),
        show_like_action: patch.show_like_action.unwrap_or(current.show_like_action),
        show_comment_action: patch.show_comment_action.unwrap_or(current.show_comment_action),
        show_local_collect_action: patch
            .show_local_collect_action
            .unwrap_or(current.show_local_collect_action),
        show_cloud_collect_action: patch
            .show_cloud_collect_action
            .unwrap_or(current.show_cloud_collect_action),
    };
    let next_rev = if next == current {
        revision
    } else {
        revision.saturating_add(1)
    };
    let key = if independent {
        rossi_source_key(plugin_id)
    } else {
        ROSSI_SITE_KEY.to_owned()
    };
    let value = if independent {
        json!({
            "fullscreen": next.fullscreen,
            "previewPercent": next.preview_percent,
            "tagsFirst": next.tags_first,
            "showLikeAction": next.show_like_action,
            "showCommentAction": next.show_comment_action,
            "showLocalCollectAction": next.show_local_collect_action,
            "showCloudCollectAction": next.show_cloud_collect_action,
            "independent": true,
        })
    } else {
        json!({
            "fullscreen": next.fullscreen,
            "previewPercent": next.preview_percent,
            "tagsFirst": next.tags_first,
            "showLikeAction": next.show_like_action,
            "showCommentAction": next.show_comment_action,
            "showLocalCollectAction": next.show_local_collect_action,
            "showCloudCollectAction": next.show_cloud_collect_action,
        })
    };
    RossiDetailWritePlan {
        key: key.clone(),
        value,
        snapshot: RossiDetailLayoutSnapshot {
            plugin_id: plugin_id.to_owned(),
            storage_key: key,
            independent,
            layout: next,
            revision: next_rev,
        },
    }
}

/// Compute the deterministic write plan for resetting the active layout.
/// When `detached` is true (floating/bubble window), `fullscreen` is preserved.
pub fn plan_reset_layout(
    plugin_id: &str,
    site_raw: Option<&str>,
    source_raw: Option<&str>,
    detached: bool,
    revision: u64,
) -> RossiDetailWritePlan {
    let defaults = RossiDetailLayout::default();
    let patch = RossiDetailLayoutPatch {
        fullscreen: if detached {
            None
        } else {
            Some(defaults.fullscreen)
        },
        preview_percent: Some(defaults.preview_percent as f64),
        tags_first: Some(defaults.tags_first),
        show_like_action: Some(defaults.show_like_action),
        show_comment_action: Some(defaults.show_comment_action),
        show_local_collect_action: Some(defaults.show_local_collect_action),
        show_cloud_collect_action: Some(defaults.show_cloud_collect_action),
    };
    plan_update_layout(plugin_id, site_raw, source_raw, patch, revision)
}

/// Stateful revisioned slice for tests or in-process Crux hosts that hold
/// Rossi detail layout preferences directly.
#[derive(Debug, Clone, Default)]
pub struct RossiDetailLayoutState {
    site: RossiDetailLayout,
    sources: BTreeMap<String, RossiDetailSourceRecord>,
    revision: u64,
}

impl RossiDetailLayoutState {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn revision(&self) -> u64 {
        self.revision
    }

    pub fn snapshot(&self, plugin_id: &str) -> RossiDetailLayoutSnapshot {
        let local = self.sources.get(plugin_id).copied();
        let independent = local.map(|r| r.independent).unwrap_or(false);
        let layout = if independent {
            local.map(RossiDetailSourceRecord::layout).unwrap_or(self.site)
        } else {
            self.site
        };
        RossiDetailLayoutSnapshot {
            plugin_id: plugin_id.to_owned(),
            storage_key: if independent {
                rossi_source_key(plugin_id)
            } else {
                ROSSI_SITE_KEY.to_owned()
            },
            independent,
            layout,
            revision: self.revision,
        }
    }

    pub fn set_independent(&mut self, plugin_id: &str, enabled: bool) -> RossiDetailLayoutSnapshot {
        let existing = self.sources.get(plugin_id).copied();
        let changed = existing.map(|r| r.independent) != Some(enabled);
        let record = match existing {
            Some(prev) => RossiDetailSourceRecord {
                independent: enabled,
                ..prev
            },
            None => RossiDetailSourceRecord::from_layout(self.site, enabled),
        };
        self.sources.insert(plugin_id.to_owned(), record);
        if changed {
            self.revision = self.revision.saturating_add(1);
        }
        self.snapshot(plugin_id)
    }

    pub fn update(
        &mut self,
        plugin_id: &str,
        patch: RossiDetailLayoutPatch,
    ) -> RossiDetailLayoutSnapshot {
        let snap = self.snapshot(plugin_id);
        let next = RossiDetailLayout {
            fullscreen: patch.fullscreen.unwrap_or(snap.layout.fullscreen),
            tags_first: patch.tags_first.unwrap_or(snap.layout.tags_first),
            preview_percent: patch
                .preview_percent
                .map(clamp_preview_percent)
                .unwrap_or(snap.layout.preview_percent),
            show_like_action: patch
                .show_like_action
                .unwrap_or(snap.layout.show_like_action),
            show_comment_action: patch
                .show_comment_action
                .unwrap_or(snap.layout.show_comment_action),
            show_local_collect_action: patch
                .show_local_collect_action
                .unwrap_or(snap.layout.show_local_collect_action),
            show_cloud_collect_action: patch
                .show_cloud_collect_action
                .unwrap_or(snap.layout.show_cloud_collect_action),
        };
        if next != snap.layout {
            if snap.independent {
                self.sources.insert(
                    plugin_id.to_owned(),
                    RossiDetailSourceRecord::from_layout(next, true),
                );
            } else {
                self.site = next;
            }
            self.revision = self.revision.saturating_add(1);
        }
        self.snapshot(plugin_id)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn clamp_and_preview_height_enforce_bounds_and_short_window_floor() {
        assert_eq!(clamp_preview_percent(f64::NAN), 28);
        assert_eq!(clamp_preview_percent(f64::INFINITY), 28);
        assert_eq!(clamp_preview_percent(5.0), 15);
        assert_eq!(clamp_preview_percent(90.0), 60);
        assert_eq!(clamp_preview_percent(33.6), 34);

        // Normal desktop window: 800 * 28% = 224, minus 66 strip = 158
        assert_eq!(rossi_preview_height(800.0, 66.0, 28.0), 158);
        // Short window: 260 * 60% = 156, capped by 260 - 145 = 115, minus 66 = 49 -> floor 60
        assert_eq!(rossi_preview_height(260.0, 66.0, 60.0), 60);
    }

    #[test]
    fn source_key_escapes_dots_and_delimiters() {
        assert_eq!(rossi_source_key("jm"), "detail.rossi.sources.id_jm");
        assert_eq!(
            rossi_source_key("com.example/comic"),
            "detail.rossi.sources.id_com%2Eexample%2Fcomic"
        );
    }

    #[test]
    fn independent_copies_site_once_and_preserves_private_value_when_toggled_off() {
        let mut state = RossiDetailLayoutState::new();
        assert_eq!(state.revision(), 0);

        state.update(
            "jm",
            RossiDetailLayoutPatch {
                tags_first: Some(true),
                preview_percent: Some(36.0),
                show_comment_action: Some(false),
                ..Default::default()
            },
        );
        assert_eq!(state.revision(), 1);
        assert_eq!(state.snapshot("pica").layout.preview_percent, 36);
        assert!(!state.snapshot("pica").layout.show_comment_action);

        // Enable independent on jm: copies site (tags_first=true, preview_percent=36, show_comment=false)
        let snap = state.set_independent("jm", true);
        assert!(snap.independent);
        assert_eq!(snap.layout.preview_percent, 36);
        assert!(snap.layout.tags_first);
        assert!(!snap.layout.show_comment_action);

        // Override jm privately
        state.update(
            "jm",
            RossiDetailLayoutPatch {
                fullscreen: Some(true),
                preview_percent: Some(50.0),
                show_cloud_collect_action: Some(false),
                ..Default::default()
            },
        );
        assert!(state.snapshot("jm").layout.fullscreen);
        assert!(!state.snapshot("jm").layout.show_cloud_collect_action);
        assert!(!state.snapshot("pica").layout.fullscreen);
        assert!(state.snapshot("pica").layout.show_cloud_collect_action);

        // Toggle off: follows site again, keeps private choice for next toggle on
        let off = state.set_independent("jm", false);
        assert!(!off.independent);
        assert!(!off.layout.fullscreen);
        assert_eq!(off.layout.preview_percent, 36);
        assert!(off.layout.show_cloud_collect_action);

        let on_again = state.set_independent("jm", true);
        assert!(on_again.independent);
        assert!(on_again.layout.fullscreen);
        assert_eq!(on_again.layout.preview_percent, 50);
        assert!(!on_again.layout.show_cloud_collect_action);
    }

    #[test]
    fn detached_reset_preserves_fullscreen_and_restores_action_visibility() {
        let site = r#"{"fullscreen":true,"previewPercent":52,"tagsFirst":true,"showLikeAction":false,"showCommentAction":false}"#;
        let plan = plan_reset_layout("jm", Some(site), None, true, 5);
        assert_eq!(plan.key, ROSSI_SITE_KEY);
        assert!(plan.snapshot.layout.fullscreen);
        assert_eq!(plan.snapshot.layout.preview_percent, 28);
        assert!(!plan.snapshot.layout.tags_first);
        assert!(plan.snapshot.layout.show_like_action);
        assert!(plan.snapshot.layout.show_comment_action);
        assert!(plan.snapshot.layout.show_local_collect_action);
        assert!(plan.snapshot.layout.show_cloud_collect_action);
        assert_eq!(plan.snapshot.revision, 6);

        let full_reset = plan_reset_layout("jm", Some(site), None, false, 6);
        assert!(!full_reset.snapshot.layout.fullscreen);
    }

    #[test]
    fn legacy_three_field_record_defaults_action_visibility_to_true() {
        let legacy = r#"{"fullscreen":false,"previewPercent":35,"tagsFirst":true}"#;
        let snap = resolve_detail_layout_from_raw("jm", Some(legacy), None, 2);
        assert_eq!(snap.layout.preview_percent, 35);
        assert!(snap.layout.tags_first);
        assert!(snap.layout.show_like_action);
        assert!(snap.layout.show_comment_action);
        assert!(snap.layout.show_local_collect_action);
        assert!(snap.layout.show_cloud_collect_action);
        assert_eq!(snap.revision, 2);
    }
}
