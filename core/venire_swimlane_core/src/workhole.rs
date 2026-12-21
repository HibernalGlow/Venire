use serde::{Deserialize, Serialize};
use serde_json::Value;

/// Presentation tier for edge workholes.
///
/// The first three tiers map to snap points; [`WorkspaceWorkholeSize::Custom`]
/// indicates the user dragged the workhole edge and the concrete width is stored
/// in `edge_left_width` / `edge_right_width`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub enum WorkspaceWorkholeSize {
    Peek,
    #[default]
    Workbench,
    Takeover,
    Custom,
}

impl WorkspaceWorkholeSize {
    pub const fn wire_name(self) -> &'static str {
        match self {
            Self::Peek => "peek",
            Self::Workbench => "workbench",
            Self::Takeover => "takeover",
            Self::Custom => "custom",
        }
    }

    pub fn from_json_value(value: Option<&Value>, fallback: Self) -> Self {
        match value.and_then(Value::as_str) {
            Some("peek") => Self::Peek,
            Some("workbench") => Self::Workbench,
            Some("takeover") => Self::Takeover,
            Some("custom") => Self::Custom,
            _ => fallback,
        }
    }
}
