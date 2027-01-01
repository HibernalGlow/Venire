//! Thin NSH native-module handler for Crux-backed Emoji Reactions, Radial Wheel
//! geometry/hit-testing, Rating, Keep ("暂存") linkage, and Custom Settings.

use serde::Deserialize;
use serde_json::{Value, json};
use venire_state_core::{
    ReactionSubject, ReactionWheelConfig, ReactionsEvent, VenireEvent, VenireStateRuntime,
    WheelLayout, WheelLayoutInput, WheelPoint, compute_wheel_layout, hit_test_wheel,
};

use crate::dispatch_and_resolve;

#[derive(Debug, Deserialize)]
#[serde(tag = "op", rename_all = "snake_case")]
enum ReactionsRequest {
    Shortcuts {
        subject: ReactionSubject,
    },
    ArtworkKey {
        id: String,
    },
    View,
    Subject {
        subject: ReactionSubject,
        #[serde(rename = "subjectKey")]
        subject_key: String,
    },
    Layout {
        input: WheelLayoutInput,
        #[serde(default)]
        config: Option<ReactionWheelConfig>,
    },
    HitTest {
        pointer: WheelPoint,
        layout: WheelLayout,
        #[serde(default, rename = "canClearRating")]
        can_clear_rating: bool,
        #[serde(default)]
        config: Option<ReactionWheelConfig>,
    },
    Dispatch {
        event: ReactionsEvent,
        #[serde(default)]
        subject: Option<ReactionSubject>,
        #[serde(default, rename = "subjectKey")]
        subject_key: Option<String>,
    },
}

pub fn request(runtime: &VenireStateRuntime, raw: &str) -> Result<Value, String> {
    let req: ReactionsRequest = serde_json::from_str(raw).map_err(|e| e.to_string())?;
    match req {
        ReactionsRequest::Shortcuts { subject } => Ok(json!({
            "ok": true,
            "ids": runtime.view().data.reactions.shortcuts(subject)
        })),
        ReactionsRequest::ArtworkKey { id } => Ok(json!({
            "ok": true,
            "artworkKey": venire_state_core::domain::reactions::reaction_artwork_key(&id)
        })),
        ReactionsRequest::View => {
            let snap = runtime.view();
            Ok(json!({
                "ok": true,
                "revision": snap.revision,
                "view": snap.data.reactions,
            }))
        }
        ReactionsRequest::Subject {
            subject,
            subject_key,
        } => {
            let snap = runtime.view();
            let state = runtime.reaction_subject_state(subject, &subject_key);
            Ok(json!({
                "ok": true,
                "revision": snap.revision,
                "state": state,
            }))
        }
        ReactionsRequest::Layout { input, config } => {
            let cfg = config
                .map(ReactionWheelConfig::normalized)
                .unwrap_or_else(|| runtime.view().data.reactions.wheel_config);
            let layout = compute_wheel_layout(&cfg, &input);
            Ok(json!({
                "ok": true,
                "layout": layout,
            }))
        }
        ReactionsRequest::HitTest {
            pointer,
            layout,
            can_clear_rating,
            config,
        } => {
            let cfg = config
                .map(ReactionWheelConfig::normalized)
                .unwrap_or_else(|| runtime.view().data.reactions.wheel_config);
            let hit = hit_test_wheel(pointer, &layout, &cfg, can_clear_rating);
            Ok(json!({
                "ok": true,
                "hit": hit,
            }))
        }
        ReactionsRequest::Dispatch {
            event,
            subject,
            subject_key,
        } => {
            let inferred_subject = subject.or_else(|| match &event {
                ReactionsEvent::ToggleReaction { subject, .. }
                | ReactionsEvent::SetRating { subject, .. } => Some(*subject),
                ReactionsEvent::ToggleExplicitKeep { .. } => Some(ReactionSubject::Artwork),
                ReactionsEvent::HydrateSubjectState { state } => Some(state.subject),
                _ => None,
            });
            let inferred_key = subject_key.or_else(|| match &event {
                ReactionsEvent::ToggleReaction { subject_key, .. }
                | ReactionsEvent::SetRating { subject_key, .. }
                | ReactionsEvent::ToggleExplicitKeep { subject_key, .. } => {
                    Some(subject_key.clone())
                }
                ReactionsEvent::HydrateSubjectState { state } => Some(state.subject_key.clone()),
                _ => None,
            });

            let (changed, revision, effects) =
                dispatch_and_resolve(runtime, VenireEvent::Reactions(event))
                    .map_err(|e| e.to_string())?;
            let snap = runtime.view();
            let state = match (inferred_subject, inferred_key.as_deref()) {
                (Some(sub), Some(key)) if !key.trim().is_empty() => {
                    Some(runtime.reaction_subject_state(sub, key))
                }
                _ => None,
            };
            Ok(json!({
                "ok": true,
                "changed": changed,
                "revision": revision,
                "effects": effects,
                "view": snap.data.reactions,
                "state": state,
            }))
        }
    }
}

#[cfg(test)]
mod tests {
    use crate::StateFacade;

    #[test]
    fn reactions_facade_round_trip() {
        let call = |raw: &str| -> serde_json::Value {
            serde_json::from_str(&StateFacade::reactions(raw.to_string())).unwrap()
        };

        let initial = call(r#"{"op":"view"}"#);
        assert_eq!(initial["ok"], true);
        assert_eq!(initial["view"]["catalog"].as_array().unwrap().len(), 12);
        assert_eq!(initial["view"]["activeSlotCount"], 6);

        // Toggle emoji -> keeps artwork + emits PersistReactionToggle
        let toggled = call(
            r#"{"op":"dispatch","event":{"type":"toggle_reaction","subject":"artwork","subject_key":"pixiv:9001","emoji_id":"heart"}}"#,
        );
        assert_eq!(toggled["ok"], true);
        assert_eq!(toggled["changed"], true);
        assert_eq!(toggled["state"]["isKept"], true);
        assert_eq!(toggled["state"]["emojiIds"], serde_json::json!(["heart"]));
        assert_eq!(toggled["effects"][0]["op"], "persist_reaction_toggle");

        // Set rating -> rounded to 0.1
        let rated = call(
            r#"{"op":"dispatch","event":{"type":"set_rating","subject":"artwork","subject_key":"pixiv:9001","rating":9.26}}"#,
        );
        assert_eq!(rated["ok"], true);
        assert_eq!(rated["state"]["rating"], 9.3);

        // Enable second ring & compute radial layout + hit-test
        let ring_on = call(
            r#"{"op":"dispatch","event":{"type":"set_wheel_option","option":"secondRingEnabled","enabled":true}}"#,
        );
        assert_eq!(ring_on["view"]["activeSlotCount"], 12);

        let layout = call(
            r#"{"op":"layout","input":{"anchorX":200,"anchorY":180,"viewportWidth":400,"viewportHeight":360,"innerCount":6,"outerCount":6,"shortcutCount":1,"hasRatingBar":true}}"#,
        );
        assert_eq!(layout["ok"], true);
        assert_eq!(layout["layout"]["innerSlots"].as_array().unwrap().len(), 6);
        assert_eq!(layout["layout"]["outerSlots"].as_array().unwrap().len(), 6);

        let slot0 = &layout["layout"]["innerSlots"][0]["center"];
        let hit_req = serde_json::json!({
            "op": "hit_test",
            "pointer": slot0,
            "layout": layout["layout"],
            "canClearRating": true,
        });
        let hit = call(&hit_req.to_string());
        assert_eq!(hit["hit"]["kind"], "slot");
        assert_eq!(hit["hit"]["ring"], 0);
        assert_eq!(hit["hit"]["index"], 0);
    }

    #[test]
    fn wheel_anchor_and_rating_roundtrip() {
        use serde_json::{Value, json};
        let send = |req: Value| -> Value {
            serde_json::from_str(&StateFacade::reactions(req.to_string())).unwrap()
        };
        let reply = send(json!({"op":"layout","input":{
            "anchorX":760,"anchorY":345,"viewportWidth":1440,"viewportHeight":900,
            "innerCount":6,"outerCount":6,"shortcutCount":4,"hasRatingBar":true,"edgePadding":10
        }}));
        let layout = &reply["layout"];
        assert_eq!(layout["origin"], json!({"x":760.0,"y":345.0}));
        let hit = |p: Value, can_clear: bool| {
            send(json!({"op":"hit_test","pointer":p,"layout":layout,"canClearRating":can_clear}))["hit"].clone()
        };
        assert_eq!(hit(layout["origin"].clone(), true)["kind"], "none");
        let point = |key: &str, y: f64| {
            let rect = &layout[key];
            let field = |name: &str| rect[name].as_f64().unwrap();
            json!({"x": field("left")+0.5*field("width"),"y":field("top")+y*field("height")})
        };
        assert_eq!(
            hit(point("ratingBarRect", 0.137), true),
            json!({"kind":"rating_bar","rating":8.6})
        );
        assert_eq!(
            hit(point("ratingClearRect", 0.5), true)["kind"],
            "rating_clear"
        );
        assert_eq!(hit(point("ratingClearRect", 0.5), false)["kind"], "none");
    }
}
