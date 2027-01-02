//! Thin NSH Native Module (`nshm`) Facade for `NSH-44` backed directly by
//! `core/venire_state_core` (Crux 0.20 `Event -> Model -> Effect -> ViewModel`, ADR-0028).
//!
//! Architecture boundaries:
//! - Single source of truth: delegates all domain state transitions, validation,
//!   monotonic `revision`, and `EffectRouter` routing directly to
//!   `venire_state_core::VenireStateRuntime` (in-process `Buffer` lane, zero FFI).
//! - Breeze is dynamically loaded on the worker. No FRB, UniFFI or QuickJS linkage.
//! - NSH generates facade signatures. tools/state-contracts generates the JSON payload types.
//! - Preserves the original facade and adds `subscribe_delta` and `get_domain`.
//! - Projects only lightweight `Revisioned<VenireViewModel>` (never full artwork
//!   waterfalls or UI transients like hover/popover/scroll/draft_input).

mod detail_gesture;
mod detail_panel;
mod dev_launcher;
mod quick_review;
mod reactions;
mod rossi;
pub use rossi::{RossiQuery, RossiResponse, RossiResult};
mod rossi_ocr;
mod rossi_pages;
mod local_ranking;
mod mobile_adapt;
mod motion_config;
mod scroll_chrome;
mod search_workspace;
mod settings_core;
mod shape_config;
mod theme_pack;
mod titlebar_gesture;
mod widget_board;

use host::dispatch_and_resolve;
use nsh_core::prelude::*;
use state::{GENERATION, read_runtime, write_runtime};
use std::sync::atomic::Ordering;
mod backup;
mod facade;
mod host;
mod sessions;
mod state;
mod wire;
pub use facade::StateFacade;

pub use venire_state_core::{
    AccountLibraryState, AccountProfile, AccountSyncEvent, AccountSyncView, ActiveArtistSummary,
    ArtistWorkspaceEvent, ArtistWorkspaceTab, ArtistWorkspaceView, CardAspectMode, CardInfoStyle,
    CardTagDisplayMode, DensityTier, DownloadEvent, DownloadQueueView, DownloadStatus,
    DownloadSummary, DownloadTask, FeedDensityEvent, FeedDensityHydration, FeedDensityView,
    FeedLayoutMode, HostAck, HostOperation, LibraryGuardEvent, LibraryGuardView,
    NovelProgressEntry, NovelProgressEvent, NovelProgressView, Revisioned, RossiDownloadEvent,
    RossiDownloadView, RossiPluginsEvent, RossiPluginsView, RossiPolicyEvent, RossiPolicyView,
    RossiReaderSessionEvent, RossiReaderSessionView, RossiShelfEvent, RossiShelfView,
    RossiSyncConfigEvent, RossiSyncConfigView, ShellBridgeAck, SocialArrangement, StateError,
    SyncStatus, TimelineConfig, TimelinePreset, VenireEvent, VenireStateRuntime, VenireViewModel,
};

mod contracts;
pub use contracts::*;

#[native_module("venire-state-nshm")]
fn native(registry: &mut Registry) {
    registry
        .module::<StateFacade>()
        .module::<dev_launcher::DevLauncher>();
}

#[cfg(test)]
mod facade_tests;
#[cfg(test)]
mod tests;
