use serde::{Deserialize, Serialize};

use crate::model::BubbleBarVisualState;

/// 1:1 对齐 Ptilo CMP `MobileBubblePlacement`（手机气泡摆位三选一）。
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub enum MobileBubblePlacement {
    InTopBar,
    InBottomDock,
    #[default]
    FloatingAboveDock,
}

impl MobileBubblePlacement {
    pub fn from_setting(raw: &str) -> Self {
        match raw.trim().to_ascii_uppercase().as_str() {
            "IN_TOP_BAR" | "TOP_BAR" | "TOPBAR" | "INTOPBAR" => Self::InTopBar,
            "IN_BOTTOM_DOCK" | "BOTTOM_DOCK" | "DOCK" | "INBOTTOMDOCK" => Self::InBottomDock,
            _ => Self::FloatingAboveDock,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MobileBubblePlacementInput {
    pub is_phone: bool,
    pub has_workspaces: bool,
    pub placement: MobileBubblePlacement,
    pub bar_state: BubbleBarVisualState,
    #[serde(default)]
    pub top_bar_collapsed: bool,
    #[serde(default)]
    pub workspace_bubbles_in_bottom_dock: bool,
    #[serde(default)]
    pub is_workspace_focused: bool,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MobileBubblePlacementDecision {
    pub show_in_top_bar: bool,
    pub show_in_bottom_dock: bool,
    pub show_floating_capsule: bool,
    pub hide_bottom_dock: bool,
    pub show_quick_review_bottom_bar_bubble: bool,
    pub top_bar_handles_expanded_bubble: bool,
}

/// 1:1 移植 `PtiloWorkspacePlacement.kt` 与 `shouldTopBarHandleExpandedBubble`：
/// 手机端气泡严格三选一互斥；当顶栏被滚动折叠且选择了 IN_TOP_BAR 时，回退悬浮胶囊。
pub fn resolve_mobile_bubble_placement(
    input: MobileBubblePlacementInput,
) -> MobileBubblePlacementDecision {
    if !input.has_workspaces {
        return MobileBubblePlacementDecision {
            show_in_top_bar: false,
            show_in_bottom_dock: false,
            show_floating_capsule: false,
            hide_bottom_dock: false,
            show_quick_review_bottom_bar_bubble: false,
            top_bar_handles_expanded_bubble: false,
        };
    }

    let hide_bottom_dock = input.bar_state == BubbleBarVisualState::Expanded
        && (!input.is_phone
            || input.placement != MobileBubblePlacement::InTopBar
            || input.top_bar_collapsed);

    if !input.is_phone {
        return MobileBubblePlacementDecision {
            show_in_top_bar: false,
            show_in_bottom_dock: input.workspace_bubbles_in_bottom_dock,
            show_floating_capsule: !input.workspace_bubbles_in_bottom_dock,
            hide_bottom_dock,
            show_quick_review_bottom_bar_bubble: input.workspace_bubbles_in_bottom_dock,
            top_bar_handles_expanded_bubble: false,
        };
    }

    let effective_in_top_bar =
        input.placement == MobileBubblePlacement::InTopBar && !input.top_bar_collapsed;
    let effective_in_bottom_dock = input.placement == MobileBubblePlacement::InBottomDock;
    let effective_floating = input.placement == MobileBubblePlacement::FloatingAboveDock
        || (input.placement == MobileBubblePlacement::InTopBar && input.top_bar_collapsed);

    // 仅当顶栏实际接管气泡（手机悬浮胶囊被抑制且未处于全屏工作区覆盖主顶栏）时，由顶栏原地接管展开态。
    let top_bar_handles_expanded_bubble =
        effective_in_top_bar && !effective_floating && !input.is_workspace_focused;

    MobileBubblePlacementDecision {
        show_in_top_bar: effective_in_top_bar,
        show_in_bottom_dock: effective_in_bottom_dock,
        show_floating_capsule: effective_floating,
        hide_bottom_dock,
        show_quick_review_bottom_bar_bubble: input.placement != MobileBubblePlacement::InTopBar,
        top_bar_handles_expanded_bubble,
    }
}
