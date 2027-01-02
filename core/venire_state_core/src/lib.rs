//! Venire 100% framework-agnostic Rust state core powered by Crux (ADR-0028).
//!
//! Hard architectural boundary:
//! - ZERO dependencies on Flutter, `flutter_rust_bridge`, `uniffi`, `jni`, or any GUI crate.
//! - Pure synchronous Crux `VenireApp` for deterministic unit testing and replay.
//! - Crux 0.20 `EffectRouter` three-lane architecture (`Buffer` / `Parked` / `Serialized`)
//!   keeping heavy `HostOperation` side-effects inside Rust while reserving
//!   `Serialized` and `Parked` lanes for future official Crux Flutter / CMP / Web shells.

pub mod app;
pub mod domain;
pub mod effect;
pub mod reader_enhancement;
pub mod reader_preview;
pub mod reader_source;
pub mod revision;
pub mod runtime;
pub mod widget_protocol;

pub use app::{VenireApp, VenireEvent, VenireModel, VenireViewModel};
pub use domain::{
    account_sync::{AccountProfile, AccountSyncEvent, AccountSyncView, SyncStatus},
    artist_workspace::{
        ActiveArtistSummary, ArtistWorkspaceEvent, ArtistWorkspaceTab, ArtistWorkspaceView,
    },
    download::{DownloadEvent, DownloadQueueView, DownloadStatus, DownloadSummary, DownloadTask},
    feed_density::{
        CardAspectMode, CardInfoStyle, CardTagDisplayMode, DensityTier, FeedDensityEvent,
        FeedDensityHydration, FeedDensityState, FeedDensityView, FeedLayoutMode,
        SocialArrangement, TimelineAxis, TimelineConfig, TimelineGranularity, TimelineIntraSort,
        TimelineOrder, TimelinePreset, TimelineSubGroup, TimelineSubGroupLayout,
    },
    library_guard::{
        AccountLibraryState, ArtworkMuteQuery, ContentSource, LibraryGuardEvent, LibraryGuardView,
    },
    novel_progress::{NovelProgressEntry, NovelProgressEvent, NovelProgressView},
    reactions::{
        ReactionEmoji, ReactionSubject, ReactionUndoEntry, ReactionWheelConfig, ReactionsEvent,
        ReactionsState, ReactionsView, SubjectReactionState, WheelHitResult, WheelLayout,
        WheelLayoutInput, WheelPoint, WheelRect, WheelSlotLayout, builtin_reaction_emojis,
        compute_wheel_layout, hit_test_wheel,
    },
    rossi_download::{RossiDownloadEvent, RossiDownloadView},
    rossi_ocr::{
        OcrBlock, OcrChapterPhase, OcrDisplayMode, OcrExecutionProvider, OcrFallbackReason,
        OcrLanguageConfig, OcrPageStatus, OcrPreprocessStage, OcrRecognizerProfile, OcrStagePlan,
        OcrTaskScheduler, OcrTranslateEngine, RossiOcrEvent, RossiOcrState, RossiOcrView,
    },
    rossi_plugins::{RossiPluginsEvent, RossiPluginsView},
    rossi_policy::{RossiPolicyEvent, RossiPolicyView},
    rossi_reader_engine::{
        JumpHistoryMark, JumpHistoryState, LocalCopyPhase, LocalReadCopyState,
        NeighborPrefetchSlot, PrefetchDirection, PrefetchTask, PrefetchWindowOptions,
        ProgressContinuityState, RossiReaderEngineEffect, RossiReaderEngineEvent,
        RossiReaderEngineState, RossiReaderEngineView, SpreadDecision,
    },
    rossi_reader_session::{RossiReaderSessionEvent, RossiReaderSessionView},
    rossi_shelf::{RossiShelfEvent, RossiShelfView},
    rossi_sync_config::{RossiSyncConfigEvent, RossiSyncConfigView},
    rpc_cache::{
        RpcCacheEvent, RpcCacheMutationEffect, RpcCacheState, RpcCacheStatsPayload,
        RpcCacheStatus, RpcCacheView, compute_hit_rate_bps,
    },
    x_workspace::{
        XLayoutMode, XNavEntry, XNotifTab, XPostReactionKind, XReplySort, XSearchMode,
        XSearchProduct, XUserRelationKind, XWorkspaceEvent, XWorkspaceState, XWorkspaceView,
    },
};
pub use effect::{
    HostAck, HostOperation, OpaqueHandleRef, OpaqueShellOperation, SerializedVenireEffect,
    SerializedVenireEffectFfi, ShellBridgeAck, ShellBridgeOperation, VenireEffect,
};
pub use revision::{Revisioned, StateError};
pub use runtime::{
    HostDispatchMode, HostEffectHandler, NoopHostHandler, ParkedOpaqueEffect, RuntimeConfig,
    VenireRoutes, VenireStateRuntime,
};
pub mod playback;
