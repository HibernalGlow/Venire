use serde::{Deserialize, Serialize};
use serde_json::{Map, Value, json};

/// Pure value object holding lane hover/reveal preferences without keybindings.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WorkspaceLaneInteraction {
    pub input_target_on_hover: bool,
    pub auto_reveal: bool,
    pub hover_delay_ms: Option<i64>,
}

impl Default for WorkspaceLaneInteraction {
    fn default() -> Self {
        Self {
            input_target_on_hover: true,
            auto_reveal: true,
            hover_delay_ms: None,
        }
    }
}

impl WorkspaceLaneInteraction {
    pub fn new(
        input_target_on_hover: bool,
        auto_reveal: bool,
        hover_delay_ms: Option<i64>,
    ) -> Self {
        debug_assert!(hover_delay_ms.is_none_or(|ms| ms > 0));
        Self {
            input_target_on_hover,
            auto_reveal,
            hover_delay_ms: hover_delay_ms.filter(|&ms| ms > 0),
        }
    }

    pub fn to_json_value(self) -> Value {
        json!({
            "inputTargetOnHover": self.input_target_on_hover,
            "autoReveal": self.auto_reveal,
            "hoverDelayMs": self.hover_delay_ms,
        })
    }

    pub fn from_json_map(map: &Map<String, Value>, default_auto_reveal: bool) -> Self {
        let delay = map
            .get("hoverDelayMs")
            .and_then(Value::as_i64)
            .filter(|&ms| ms > 0);
        Self {
            input_target_on_hover: map
                .get("inputTargetOnHover")
                .and_then(Value::as_bool)
                .unwrap_or(true),
            auto_reveal: map
                .get("autoReveal")
                .and_then(Value::as_bool)
                .unwrap_or(default_auto_reveal),
            hover_delay_ms: delay,
        }
    }
}
