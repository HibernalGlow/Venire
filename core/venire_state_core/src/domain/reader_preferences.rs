//! Sparse reader settings shared with Rossi. Translate only supported fields,
//! never serialize a whole settings document from a reader snapshot.
use serde_json::{Map, Value, json};

const SWITCHES: &[&str] = &[
    "doublePageMode",
    "doublePageSeamless",
    "doublePageLeadingBlank",
    "readingDirectionToggle",
    "swipePreviewEnabled",
    "readWhileDownloading",
    "pageTurnBoundarySwitchChapter",
    "confirmChapterJump",
    "autoScroll",
    "autoScrollHidePauseButton",
    "autoScrollSmooth",
    "noAnimation",
    "autoTrimPageMargins",
    "readFilterEnabled",
    "einkOptimization",
    "sidePaddingEnabled",
    "reverseHorizontalPageTurn",
    "tapPageTurnInWebtoon",
    "doubleTapZoom",
    "doubleTapOpenMenu",
    "centerTapToggleBars",
    "hoverRevealEnabled",
    "hoverRevealTop",
    "hoverRevealBottom",
    "hoverShowVisualIndicator",
    "zoomedContinuousScroll",
    "topBarPinned",
    "bottomBarPinned",
    "showThumbnailStrip",
    "thumbnailStripOriginalAspectRatio",
    "transparentTopBar",
    "showBottomProgressBar",
    "bottomProgressBarGlow",
    "pageInfoShowPage",
    "pageInfoShowNetwork",
    "pageInfoShowBattery",
    "pageInfoShowTime",
    "pageInfoTopInStatusBar",
    "magnifierEnabled",
    "upscaleAutoEnabled",
    "upscaleConditionalEnabled",
    "translateAutoPage",
    "translateSkipInpaint",
];

const INT_RANGES: &[(&str, u64, u64)] = &[
    ("readMode", 0, 2),
    ("slideshowIntervalMs", 1000, 60000),
    ("readerAmbientDimPercent", 0, 85),
    ("autoScrollColumnDistancePercent", 10, 100),
    ("autoScrollColumnIntervalMs", 300, 5000),
    ("autoScrollPageIntervalMs", 1000, 10000),
    ("preloadImageCount", 2, 10),
    ("preloadChapterCount", 1, 3),
    ("readFilterOpacityPercent", 0, 100),
    ("einkDelayMs", 50, 500),
    ("sidePaddingPercent", 0, 30),
    ("hoverTriggerAreaTop", 10, 120),
    ("hoverTriggerAreaBottom", 10, 120),
    ("hoverHideDelayMs", 100, 2000),
    ("pageInfoOpacityPercent", 20, 100),
    ("pageInfoFontSize", 10, 20),
    ("pageInfoEdgePadding", 0, 48),
    ("topBarScrimOpacityPercent", 0, 100),
];

const STRING_ENUMS: &[(&str, &[&str])] = &[
    (
        "readerBackgroundMode",
        &["auto", "black", "white", "grey", "adaptive", "adaptiveEdge"],
    ),
    ("imageDecodeMode", &["smart", "screenFit", "original"]),
    ("tapPageTurnMode", &["fullScreen", "leftHand", "rightHand"]),
    ("pageInfoVerticalPosition", &["top", "bottom"]),
    ("pageInfoHorizontalPosition", &["left", "center", "right"]),
    (
        "upscaleResolutionThreshold",
        &["720P", "1080P", "1440P", "不限"],
    ),
    ("translatePreprocessStage", &["ocr", "inpaint", "translate"]),
];

const FIT: &[(&str, &str)] = &[
    ("original", "original"),
    ("contain", "fit"),
    ("fit_width", "fitWidth"),
    ("fit_height", "fitHeight"),
];
const ORDER: &[(&str, &str)] = &[
    ("original", "source"),
    ("name", "natural"),
    ("reverse", "reverse"),
];

/// A book with independent reading settings owns layout, auto-read, and tap
/// mode changes. Presentation controls and page ordering always follow global.
pub fn is_layout(key: &str) -> bool {
    matches!(
        key,
        "readMode"
            | "doublePageMode"
            | "doublePageSeamless"
            | "doublePageLeadingBlank"
            | "autoScroll"
            | "autoScrollHidePauseButton"
            | "autoScrollSmooth"
            | "autoScrollColumnDistancePercent"
            | "autoScrollColumnIntervalMs"
            | "autoScrollPageIntervalMs"
            | "tapPageTurnMode"
            | "reverseHorizontalPageTurn"
    )
}

pub fn project(global: &Value, book: &Value) -> Value {
    let mut out = json!({});
    for &(key, min, max) in INT_RANGES {
        let local = if is_layout(key) {
            book[key].as_u64().filter(|v| (*v >= min) && (*v <= max))
        } else {
            None
        };
        if let Some(v) = local.or_else(|| global[key].as_u64().filter(|v| (*v >= min) && (*v <= max))) {
            out[key] = json!(v);
        }
    }
    for &key in SWITCHES {
        let local = if is_layout(key) {
            book[key].as_bool()
        } else {
            None
        };
        if let Some(value) = local.or_else(|| global[key].as_bool()) {
            out[key] = json!(value);
        }
    }
    for &(key, allowed) in STRING_ENUMS {
        let local = if is_layout(key) {
            book[key].as_str().filter(|s| allowed.contains(s))
        } else {
            None
        };
        if let Some(s) = local.or_else(|| global[key].as_str().filter(|s| allowed.contains(s))) {
            out[key] = json!(s);
        }
    }
    if out["showThumbnailStrip"].is_null() {
        out["showThumbnailStrip"] = json!(true);
    }
    if let Some(&(fit, _)) = FIT
        .iter()
        .find(|(_, stored)| global["readerFitMode"] == *stored)
    {
        out["readerFitMode"] = json!(fit);
    }
    if let Some(&(order, _)) = ORDER
        .iter()
        .find(|(_, stored)| global["readerPageOrderMode"] == *stored)
    {
        out["readerPageOrderMode"] = json!(if order == "name"
            && global["venireNameDescending"] == true
        {
            "name_desc"
        } else {
            order
        });
    }
    out
}

pub fn patch(input: &Value) -> Result<Map<String, Value>, &'static str> {
    let fields = input
        .as_object()
        .filter(|v| !v.is_empty())
        .ok_or("missing reader settings")?;
    let mut out = Map::new();
    for (key, value) in fields {
        let stored = if let Some(&(_, min, max)) = INT_RANGES.iter().find(|(k, _, _)| *k == key.as_str()) {
            if value.as_u64().is_some_and(|v| v >= min && v <= max) {
                value.clone()
            } else {
                return Err("invalid reader setting");
            }
        } else if SWITCHES.contains(&key.as_str()) && value.is_boolean() {
            value.clone()
        } else if let Some(&(_, allowed)) = STRING_ENUMS.iter().find(|(k, _, )| *k == key.as_str()) {
            if value.as_str().is_some_and(|s| allowed.contains(&s)) {
                value.clone()
            } else {
                return Err("invalid reader setting");
            }
        } else {
            match key.as_str() {
                "readerFitMode" => json!(
                    FIT.iter()
                        .find(|(mode, _)| value == *mode)
                        .ok_or("invalid reader fit")?
                        .1
                ),
                "readerPageOrderMode" => {
                    // Rossi has natural ascending only. Keep its enum readable by other clients.
                    let descending = value == "name_desc";
                    out.insert("venireNameDescending".into(), json!(descending));
                    if descending {
                        json!("natural")
                    } else {
                        json!(
                            ORDER
                                .iter()
                                .find(|(mode, _)| value == *mode)
                                .ok_or("invalid reader sort")?
                                .1
                        )
                    }
                }
                _ => return Err("invalid reader setting"),
            }
        };
        out.insert(key.clone(), stored);
    }
    Ok(out)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn supported_fit_and_order_roundtrip() {
        for fit in ["original", "contain", "fit_width", "fit_height"] {
            for order in ["original", "reverse", "name", "name_desc"] {
                let input = json!({"readerFitMode":fit,"readerPageOrderMode":order,"showThumbnailStrip":false});
                assert_eq!(
                    project(&Value::Object(patch(&input).unwrap()), &Value::Null),
                    input
                );
            }
        }
        assert_eq!(
            project(
                &json!({"readerFitMode":"fill","readerPageOrderMode":"custom","readMode":7}),
                &Value::Null
            ),
            json!({"showThumbnailStrip":true})
        );
    }

    #[test]
    fn expanded_settings_roundtrip() {
        let input = json!({
            "readerBackgroundMode": "adaptive",
            "readerAmbientDimPercent": 25,
            "autoScroll": true,
            "preloadImageCount": 8,
            "preloadChapterCount": 2,
            "imageDecodeMode": "smart",
            "tapPageTurnMode": "rightHand",
            "bottomProgressBarGlow": true,
            "pageInfoVerticalPosition": "bottom",
            "pageInfoHorizontalPosition": "right",
            "pageInfoFontSize": 13,
            "showThumbnailStrip": true
        });
        assert_eq!(
            project(&Value::Object(patch(&input).unwrap()), &Value::Null),
            input
        );
    }
}
