use crux_core::{capability::Operation, macros::effect, render::RenderOperation};
use serde::{Deserialize, Serialize};

/// Declarative side-effects requested by the pure Crux state machine and
/// executed inside the Rust process (via `Buffer` or async `ResolveSink`),
/// never crossing the Flutter/Kotlin FFI boundary.
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "op", rename_all = "snake_case")]
pub enum HostOperation {
    /// None clears both the primary snapshot and its backup.
    PersistBubbles { state: Option<serde_json::Value> },
    PersistKeepState {
        account_id: String,
        key: String,
        kept: bool,
    },
    PersistBookmarkState {
        account_id: String,
        artwork_id: String,
        bookmarked: bool,
    },
    PersistMuteRules {
        account_id: String,
        muted_tags: Vec<String>,
        muted_pixiv_user_ids: Vec<String>,
        muted_pixiv_work_ids: Vec<String>,
        muted_external_keys: Vec<String>,
    },
    ScheduleDownload {
        task_id: String,
        source: String,
        target_path: String,
    },
    PauseDownload {
        task_id: String,
    },
    CancelDownload {
        task_id: String,
    },
    CompleteDownload {
        task_id: String,
        bytes_downloaded: Option<u64>,
    },
    FailDownload {
        task_id: String,
        error: String,
    },
    ClearFinishedDownloads,
    TriggerSync {
        account_id: String,
    },
    PersistNovelProgress {
        novel_id: String,
        chapter_index: u32,
        char_offset: u64,
        progress_bps: u16,
        finished: bool,
    },
    PersistArtistFollow {
        source_id: String,
        artist_id: String,
        following: bool,
    },
    PersistRossiPolicySettings {
        show_restricted_sources: bool,
        masked_keywords: Vec<String>,
    },
    PersistRossiSearchHistory {
        plugin_id: String,
        keyword: Option<String>,
    },
    PersistRossiFolderOp {
        #[serde(rename = "folder_op")]
        op: String,
        sync_id: String,
        name: Option<String>,
        folder_type: Option<String>,
    },
    PersistRossiFolderLink {
        comic_unique_key: String,
        folder_sync_id: String,
        linked: bool,
    },
    RunRossiLocalImport {
        paths: Vec<String>,
    },
    RunRossiComicExport {
        unique_key: String,
        destination_path: String,
        format: String,
    },
    PersistRossiComicMetadata {
        unique_key: String,
        title: String,
        author: String,
        tags: Vec<String>,
    },
    PersistRossiPluginState {
        uuid: String,
        enabled: bool,
    },
    InvalidateRossiPluginBytecode {
        uuid: String,
    },
    PersistRossiPluginCookies {
        plugin_id: String,
        cookies_json: String,
    },
    ScheduleRossiDownload {
        task_id: String,
        source: String,
        comic_id: String,
        chapter_ids: Vec<String>,
    },
    DeleteRossiDownloadedComic {
        source: String,
        comic_id: String,
    },
    PersistRossiBookPreference {
        unique_key: String,
    },
    RunRossiCloudSync {
        mode: String,
    },
    RunRossiBackupExport {
        destination_path: String,
    },
    RunRossiBackupRestore {
        archive_path: String,
    },
    PersistReactionWheelConfig {
        encoded_json: String,
    },
    PersistReactionAutoBookmark {
        enabled: bool,
    },
    PersistReactionToggle {
        subject: String,
        subject_key: String,
        emoji_id: String,
        active: bool,
        is_kept: bool,
        auto_bookmark: bool,
    },
    PersistReactionRating {
        subject: String,
        subject_key: String,
        rating_tenths: Option<u16>,
        is_kept: bool,
    },
    PersistCustomReactionEmoji {
        emoji_id: String,
        glyph: String,
        image_ref: String,
        label: String,
        group_key: String,
        sort_order: i64,
        equivalent_tag: Option<String>,
    },
    DeleteCustomReactionEmoji {
        emoji_id: String,
    },
    ReorderReactionCatalog {
        ordered_ids: Vec<String>,
    },
    UndoReaction {
        token: String,
    },
    PersistFeedDensitySettings {
        entries: std::collections::BTreeMap<String, serde_json::Value>,
    },
    PersistFeedTimelineConfig {
        destination: String,
        config_json: String,
    },
    RefreshRpcCacheStats,
    ClearRpcCache {
        scope_prefix: Option<String>,
    },
}

/// Acknowledgement returned by the Rust host handler (`Buffer` or async worker).
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "status", rename_all = "snake_case")]
pub enum HostAck {
    Ok,
    Failed { message: String },
    /// Forwarded to a shell-owned adapter. No result was reported by its executor.
    Delegated,
}

impl Operation for HostOperation {
    type Output = HostAck;
}

/// Opaque, non-serializable handle reference returned by the `Parked` lane
/// (e.g., native GPU texture ID, platform surface handle, or raw file handle).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct OpaqueHandleRef(pub u64);

/// Operations whose payloads or outputs should not cross serialized FFI,
/// routed through Crux's `Parked` lane under a `ParkedEffectId`.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum OpaqueShellOperation {
    AcquireSurfaceHandle { surface_key: String },
}

impl Operation for OpaqueShellOperation {
    type Output = Option<OpaqueHandleRef>;
}

/// Future-proof shell-bound operations routed through Crux's `Serialized` lane
/// (ready for official Crux Flutter support, Kotlin/CMP, or Web shells).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "op", rename_all = "snake_case")]
pub enum ShellBridgeOperation {
    NotifyToast {
        message: String,
    },
    OpenPluginWebLogin {
        plugin_id: String,
        login_url: String,
    },
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "status", rename_all = "snake_case")]
pub enum ShellBridgeAck {
    Delivered,
    Dismissed,
}

impl Operation for ShellBridgeOperation {
    type Output = ShellBridgeAck;
}

/// Unified Crux effect enum for `VenireApp`.
///
/// Routed by `EffectRouter` into three dedicated lanes:
/// - `Host` -> Rust in-process (`Buffer` or async `ResolveSink`, zero FFI crossing)
/// - `OpaqueShell` -> `Parked` lane (opaque handles without serialization)
/// - `Render` / `ShellBridge` -> `Serialized` lane (or direct `watch` stream)
#[effect]
#[derive(Debug)]
pub enum VenireEffect {
    Render(RenderOperation),
    Host(HostOperation),
    OpaqueShell(OpaqueShellOperation),
    ShellBridge(ShellBridgeOperation),
}

/// Subset of `VenireEffect` that can cross the `Serialized` FFI lane.
#[effect(typegen)]
#[derive(Debug)]
pub enum SerializedVenireEffect {
    Render(RenderOperation),
    ShellBridge(ShellBridgeOperation),
}

impl TryFrom<VenireEffect> for SerializedVenireEffect {
    type Error = VenireEffect;

    fn try_from(value: VenireEffect) -> Result<Self, Self::Error> {
        match value {
            VenireEffect::Render(req) => Ok(Self::Render(req)),
            VenireEffect::ShellBridge(req) => Ok(Self::ShellBridge(req)),
            other => Err(other),
        }
    }
}
