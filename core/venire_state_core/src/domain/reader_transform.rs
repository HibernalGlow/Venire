//! Isolated zoom/pan/rotation transform domain core for the cross-platform
//! Rossi Reader (NSH-83, ADR-0028).
//!
//! Hard architectural boundary:
//! - ZERO dependencies on Flutter, `flutter_rust_bridge`, NSH, or UI crates.
//! - Mirrors `nsh/packages/reader-kit/src/rossi/rossi_reader_contract.ts`
//!   (`updateZoomPanIsolated`, `clampRossiZoom`, `normalizeRossiRotationDeg`)
//!   with 1:1 camelCase / adjacently-tagged `serde` JSON wire compatibility.
//! - Core invariant: zoom/pan/rotation updates MUST keep `chrome_revision`
//!   strictly unchanged and only increment `transform_revision`.

use serde::{Deserialize, Serialize};

pub const ROSSI_ZOOM_MIN: f64 = 0.5;
pub const ROSSI_ZOOM_MAX: f64 = 8.0;
pub const ROSSI_ZOOM_DEFAULT: f64 = 1.0;

/// Clamps zoom to `[min, max]` rounded to 2 decimal places.
/// Non-finite inputs (`NaN`, `±Inf`) fall back to [`ROSSI_ZOOM_DEFAULT`].
#[inline]
pub fn clamp_rossi_zoom(zoom: f64, min: f64, max: f64) -> f64 {
    if !zoom.is_finite() {
        return ROSSI_ZOOM_DEFAULT;
    }
    let lo = if min.is_finite() { min } else { ROSSI_ZOOM_MIN };
    let hi = if max.is_finite() { max } else { ROSSI_ZOOM_MAX };
    let (lo, hi) = if lo <= hi { (lo, hi) } else { (hi, lo) };
    let rounded = (zoom * 100.0).round() / 100.0;
    rounded.clamp(lo, hi)
}

/// Normalizes rotation degrees into `[0, 359]`.
/// Non-finite inputs (`NaN`, `±Inf`) fall back to `0`; uses Euclidean modulo to
/// eliminate negative angles and `-0.0`.
#[inline]
pub fn normalize_rossi_rotation_deg(deg: f64) -> i32 {
    if !deg.is_finite() {
        return 0;
    }
    (deg.round() as i64).rem_euclid(360) as i32
}

#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ZoomPanTransform {
    pub zoom: f64,
    pub pan_x: f64,
    pub pan_y: f64,
    pub rotation_deg: i32,
}

impl Default for ZoomPanTransform {
    fn default() -> Self {
        Self {
            zoom: ROSSI_ZOOM_DEFAULT,
            pan_x: 0.0,
            pan_y: 0.0,
            rotation_deg: 0,
        }
    }
}

#[derive(Debug, Clone, Copy, Default, PartialEq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct ZoomPanPatch {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub zoom: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub pan_x: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub pan_y: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub rotation_deg: Option<f64>,
}

#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ReaderIsolatedState {
    pub page_index: usize,
    pub total_pages: usize,
    pub epoch: i64,
    pub transform: ZoomPanTransform,
    pub chrome_revision: u64,
    pub transform_revision: u64,
}

/// Crux reducer event for isolated reader viewport transforms.
/// Uses adjacently tagged JSON (`{"type": "update_zoom_pan", "payload": {...}}`).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "type", content = "payload", rename_all = "snake_case")]
pub enum ReaderTransformEvent {
    UpdateZoomPan(ZoomPanPatch),
}

/// Pure, immutable zoom/pan/rotation updater.
///
/// Guarantees:
/// - `chrome_revision`, `page_index`, `total_pages`, and `epoch` remain unchanged.
/// - `transform_revision` increments by 1 (saturating at `u64::MAX`).
/// - Non-finite `pan_x` / `pan_y` (`NaN` / `±Inf`) retain the previous pan value.
/// - Non-finite `zoom` falls back to [`ROSSI_ZOOM_DEFAULT`] (`1.0`).
/// - Non-finite `rotation_deg` falls back to `0`.
pub fn update_zoom_pan_isolated(
    state: &ReaderIsolatedState,
    patch: ZoomPanPatch,
) -> ReaderIsolatedState {
    let next_transform = ZoomPanTransform {
        zoom: match patch.zoom {
            Some(z) => clamp_rossi_zoom(z, ROSSI_ZOOM_MIN, ROSSI_ZOOM_MAX),
            None => state.transform.zoom,
        },
        pan_x: match patch.pan_x {
            Some(x) if x.is_finite() => x,
            _ => state.transform.pan_x,
        },
        pan_y: match patch.pan_y {
            Some(y) if y.is_finite() => y,
            _ => state.transform.pan_y,
        },
        rotation_deg: match patch.rotation_deg {
            Some(deg) => normalize_rossi_rotation_deg(deg),
            None => state.transform.rotation_deg,
        },
    };

    ReaderIsolatedState {
        page_index: state.page_index,
        total_pages: state.total_pages,
        epoch: state.epoch,
        transform: next_transform,
        chrome_revision: state.chrome_revision,
        transform_revision: state.transform_revision.saturating_add(1),
    }
}

/// Pure Crux-style reducer helper dispatching [`ReaderTransformEvent`].
#[inline]
pub fn reduce_reader_transform(
    state: &ReaderIsolatedState,
    event: ReaderTransformEvent,
) -> ReaderIsolatedState {
    match event {
        ReaderTransformEvent::UpdateZoomPan(patch) => update_zoom_pan_isolated(state, patch),
    }
}

#[cfg(test)]
mod nsh83_transform_boundary_tests {
    use super::*;
    use serde_json::{Value, json};

    fn sample_state() -> ReaderIsolatedState {
        ReaderIsolatedState {
            page_index: 4,
            total_pages: 20,
            epoch: 7,
            transform: ZoomPanTransform {
                zoom: 1.5,
                pan_x: 12.0,
                pan_y: -5.5,
                rotation_deg: 90,
            },
            chrome_revision: 9,
            transform_revision: 3,
        }
    }

    #[test]
    fn keeps_chrome_revision_and_metadata_unchanged_across_updates() {
        let s0 = sample_state();
        let s1 = update_zoom_pan_isolated(
            &s0,
            ZoomPanPatch {
                zoom: Some(2.5),
                pan_x: Some(-18.25),
                pan_y: Some(24.0),
                rotation_deg: Some(180.0),
            },
        );
        assert_eq!(s1.chrome_revision, 9);
        assert_eq!(s1.transform_revision, 4);
        assert_eq!(s1.page_index, 4);
        assert_eq!(s1.total_pages, 20);
        assert_eq!(s1.epoch, 7);
        assert_eq!(
            s1.transform,
            ZoomPanTransform {
                zoom: 2.5,
                pan_x: -18.25,
                pan_y: 24.0,
                rotation_deg: 180,
            }
        );

        // Original state remains untouched (pure immutable update)
        assert_eq!(s0.transform_revision, 3);
        assert_eq!(s0.transform.zoom, 1.5);

        let s2 = update_zoom_pan_isolated(
            &s1,
            ZoomPanPatch {
                pan_x: Some(0.0),
                ..Default::default()
            },
        );
        assert_eq!(s2.chrome_revision, 9);
        assert_eq!(s2.transform_revision, 5);
        assert_eq!(s2.transform.zoom, 2.5);
        assert_eq!(s2.transform.pan_x, 0.0);
        assert_eq!(s2.transform.pan_y, 24.0);
        assert_eq!(s2.transform.rotation_deg, 180);
    }

    #[test]
    fn zoom_clamps_rounds_and_falls_back_on_non_finite() {
        assert_eq!(clamp_rossi_zoom(0.1, ROSSI_ZOOM_MIN, ROSSI_ZOOM_MAX), 0.5);
        assert_eq!(clamp_rossi_zoom(0.5, ROSSI_ZOOM_MIN, ROSSI_ZOOM_MAX), 0.5);
        assert_eq!(clamp_rossi_zoom(1.236, ROSSI_ZOOM_MIN, ROSSI_ZOOM_MAX), 1.24);
        assert_eq!(clamp_rossi_zoom(1.234, ROSSI_ZOOM_MIN, ROSSI_ZOOM_MAX), 1.23);
        assert_eq!(clamp_rossi_zoom(8.0, ROSSI_ZOOM_MIN, ROSSI_ZOOM_MAX), 8.0);
        assert_eq!(clamp_rossi_zoom(12.0, ROSSI_ZOOM_MIN, ROSSI_ZOOM_MAX), 8.0);

        assert_eq!(
            clamp_rossi_zoom(f64::NAN, ROSSI_ZOOM_MIN, ROSSI_ZOOM_MAX),
            ROSSI_ZOOM_DEFAULT
        );
        assert_eq!(
            clamp_rossi_zoom(f64::INFINITY, ROSSI_ZOOM_MIN, ROSSI_ZOOM_MAX),
            ROSSI_ZOOM_DEFAULT
        );
        assert_eq!(
            clamp_rossi_zoom(f64::NEG_INFINITY, ROSSI_ZOOM_MIN, ROSSI_ZOOM_MAX),
            ROSSI_ZOOM_DEFAULT
        );

        let base = sample_state();
        for bad_zoom in [f64::NAN, f64::INFINITY, f64::NEG_INFINITY] {
            let next = update_zoom_pan_isolated(
                &base,
                ZoomPanPatch {
                    zoom: Some(bad_zoom),
                    ..Default::default()
                },
            );
            assert_eq!(next.transform.zoom, ROSSI_ZOOM_DEFAULT);
            assert_eq!(next.chrome_revision, base.chrome_revision);
            assert_eq!(next.transform_revision, base.transform_revision + 1);
        }
    }

    #[test]
    fn pan_retains_previous_value_on_nan_and_infinity() {
        let base = sample_state();
        for bad in [f64::NAN, f64::INFINITY, f64::NEG_INFINITY] {
            let next = update_zoom_pan_isolated(
                &base,
                ZoomPanPatch {
                    pan_x: Some(bad),
                    pan_y: Some(bad),
                    ..Default::default()
                },
            );
            assert_eq!(next.transform.pan_x, 12.0);
            assert_eq!(next.transform.pan_y, -5.5);
            assert_eq!(next.chrome_revision, 9);
            assert_eq!(next.transform_revision, 4);
        }
    }

    #[test]
    fn rotation_normalizes_negative_wrap_and_non_finite_to_zero() {
        assert_eq!(normalize_rossi_rotation_deg(-90.0), 270);
        assert_eq!(normalize_rossi_rotation_deg(-360.0), 0);
        assert_eq!(normalize_rossi_rotation_deg(-450.0), 270);
        assert_eq!(normalize_rossi_rotation_deg(0.0), 0);
        assert_eq!(normalize_rossi_rotation_deg(-0.0), 0);
        assert_eq!(normalize_rossi_rotation_deg(359.6), 0);
        assert_eq!(normalize_rossi_rotation_deg(360.0), 0);
        assert_eq!(normalize_rossi_rotation_deg(450.0), 90);
        assert_eq!(normalize_rossi_rotation_deg(f64::NAN), 0);
        assert_eq!(normalize_rossi_rotation_deg(f64::INFINITY), 0);
        assert_eq!(normalize_rossi_rotation_deg(f64::NEG_INFINITY), 0);

        let base = sample_state();
        for bad_rot in [f64::NAN, f64::INFINITY, f64::NEG_INFINITY] {
            let next = update_zoom_pan_isolated(
                &base,
                ZoomPanPatch {
                    rotation_deg: Some(bad_rot),
                    ..Default::default()
                },
            );
            assert_eq!(next.transform.rotation_deg, 0);
            assert_eq!(next.chrome_revision, base.chrome_revision);
            assert_eq!(next.transform_revision, base.transform_revision + 1);
        }
    }

    #[test]
    fn empty_patch_preserves_transform_and_saturates_revision_at_max() {
        let mut base = sample_state();
        let next = update_zoom_pan_isolated(&base, ZoomPanPatch::default());
        assert_eq!(next.transform, base.transform);
        assert_eq!(next.chrome_revision, base.chrome_revision);
        assert_eq!(next.transform_revision, base.transform_revision + 1);

        base.transform_revision = u64::MAX;
        let saturated = update_zoom_pan_isolated(&base, ZoomPanPatch::default());
        assert_eq!(saturated.transform_revision, u64::MAX);
        assert_eq!(saturated.chrome_revision, base.chrome_revision);
    }

    #[test]
    fn serde_adjacently_tagged_event_and_camel_case_wire_contract() {
        let event = ReaderTransformEvent::UpdateZoomPan(ZoomPanPatch {
            zoom: Some(2.25),
            pan_x: None,
            pan_y: Some(42.0),
            rotation_deg: Some(-90.0),
        });
        let encoded: Value = serde_json::to_value(&event).expect("serialize event");
        assert_eq!(
            encoded,
            json!({
                "type": "update_zoom_pan",
                "payload": {
                    "zoom": 2.25,
                    "panY": 42.0,
                    "rotationDeg": -90.0
                }
            })
        );
        // Omitted Option::None field must not be serialized as null
        assert!(encoded["payload"].get("panX").is_none());

        // Empty payload object deserializes via #[serde(default)]
        let empty_event: ReaderTransformEvent =
            serde_json::from_value(json!({ "type": "update_zoom_pan", "payload": {} }))
                .expect("deserialize empty payload");
        assert_eq!(
            empty_event,
            ReaderTransformEvent::UpdateZoomPan(ZoomPanPatch::default())
        );

        // Full roundtrip through reduce_reader_transform
        let decoded: ReaderTransformEvent =
            serde_json::from_value(encoded).expect("deserialize event");
        let next = reduce_reader_transform(&sample_state(), decoded);
        let state_json: Value = serde_json::to_value(&next).expect("serialize state");
        assert_eq!(
            state_json,
            json!({
                "pageIndex": 4,
                "totalPages": 20,
                "epoch": 7,
                "transform": {
                    "zoom": 2.25,
                    "panX": 12.0,
                    "panY": 42.0,
                    "rotationDeg": 270
                },
                "chromeRevision": 9,
                "transformRevision": 4
            })
        );
    }
}
