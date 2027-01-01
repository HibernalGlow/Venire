use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

/// 气泡工作区类型：涵盖 Ptilo（artist/novel/novelSeries/specialPanel）、
/// Rossi（manga）以及任意第三方项目扩展（custom + custom_kind）。
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum WorkspaceBubbleKind {
    Artist,
    Novel,
    NovelSeries,
    Manga,
    SpecialPanel,
    Custom,
}

/// 1:1 对齐 Android 17 AOSP BubbleBarView 与 Ptilo `BubbleBarVisualState`。
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub enum BubbleBarVisualState {
    Stashed,
    #[default]
    Collapsed,
    Expanded,
}

/// 1:1 对齐 Ptilo `WorkspaceWindowMode`。
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub enum WorkspaceWindowMode {
    #[default]
    Collapsed,
    Floating,
    Fullscreen,
}

/// 1:1 对齐 Ptilo `SpecialPanelKind`。
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum SpecialPanelKind {
    RecommendedArtists,
    QuickReview,
    Search,
    LocalRanking,
    Settings,
}

impl SpecialPanelKind {
    pub fn default_title(self) -> &'static str {
        match self {
            Self::RecommendedArtists => "推荐画师",
            Self::QuickReview => "快速回顾",
            Self::Search => "搜索",
            Self::LocalRanking => "本地热度榜",
            Self::Settings => "设置",
        }
    }

    pub fn default_subtitle(self) -> &'static str {
        match self {
            Self::RecommendedArtists => "按创作者分组预览作品",
            Self::QuickReview => "补看关注更新与收藏历史",
            Self::Search => "插画、画师与小说搜索",
            Self::LocalRanking => "按搜索预设持续采集与排序",
            Self::Settings => "外观、网络、导航与同步偏好",
        }
    }
}

/// 单个工作区气泡的领域无关模型（1:1 对齐 Ptilo `ArtistWorkspace` 核心字段 + Rossi/通用扩展）。
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WorkspaceBubbleItem {
    pub workspace_id: String,
    pub display_title: String,
    pub kind: WorkspaceBubbleKind,
    #[serde(default)]
    pub custom_kind: Option<String>,
    #[serde(default)]
    pub artist_id: String,
    #[serde(default)]
    pub avatar_url: Option<String>,
    #[serde(default)]
    pub item_count: i64,
    #[serde(default)]
    pub progress: f64,
    #[serde(default)]
    pub chapter_count: i64,
    #[serde(default)]
    pub special_panel_kind: Option<SpecialPanelKind>,
    #[serde(default)]
    pub last_used_at: i64,
    #[serde(default)]
    pub dormant: bool,
    #[serde(default)]
    pub background_loading: bool,
    #[serde(default = "default_true")]
    pub pinned_as_bubble: bool,
    #[serde(default = "default_fullscreen_mode")]
    pub preferred_window_mode: WorkspaceWindowMode,
    #[serde(default)]
    pub local_detail_stack: Vec<String>,
    #[serde(default)]
    pub metadata: BTreeMap<String, String>,
}

fn default_true() -> bool {
    true
}

fn default_fullscreen_mode() -> WorkspaceWindowMode {
    WorkspaceWindowMode::Fullscreen
}

impl WorkspaceBubbleItem {
    pub fn has_open_local_detail(&self) -> bool {
        self.kind != WorkspaceBubbleKind::Novel && !self.local_detail_stack.is_empty()
    }
}

/// 供 Dart / 宿主 UI 消费的完整不可变状态快照。
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BubbleEngineSnapshot {
    pub workspaces: Vec<WorkspaceBubbleItem>,
    pub selected_workspace_id: Option<String>,
    pub focus_stack: Vec<String>,
    pub window_mode: WorkspaceWindowMode,
    pub bar_state: BubbleBarVisualState,
    pub overflow_open: bool,
    pub last_wakeup_message: Option<String>,
    pub last_tick: i64,
    pub live_workspace_count: usize,
    pub estimated_retained_cache_bytes: i64,
}

/// 持久化快照（对齐 Venire `bubbles.save/load` JSON schema，不含运行时休眠态）。
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PersistedBubbleState {
    pub workspaces: Vec<PersistedWorkspaceItem>,
    pub selected_workspace_id: Option<String>,
    pub focus_stack: Vec<String>,
    pub window_mode: WorkspaceWindowMode,
    pub bar_state: BubbleBarVisualState,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PersistedWorkspaceItem {
    pub workspace_id: String,
    pub display_title: String,
    pub kind: WorkspaceBubbleKind,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub custom_kind: Option<String>,
    #[serde(default)]
    pub artist_id: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub avatar_url: Option<String>,
    #[serde(default)]
    pub item_count: i64,
    #[serde(default)]
    pub progress: f64,
    #[serde(default)]
    pub chapter_count: i64,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub special_panel_kind: Option<SpecialPanelKind>,
    #[serde(default)]
    pub last_used_at: i64,
    #[serde(default = "default_true")]
    pub pinned_as_bubble: bool,
    #[serde(default = "default_fullscreen_mode")]
    pub preferred_window_mode: WorkspaceWindowMode,
    #[serde(default)]
    pub local_detail_stack: Vec<String>,
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    pub metadata: BTreeMap<String, String>,
}
