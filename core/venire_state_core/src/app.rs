use crate::domain::bubbles::{BubbleEvent, BubbleState, BubbleView};
use crate::domain::image_detail::{ImageDetailEvent, ImageDetailState, ImageDetailView};
use crate::domain::widget_board::{BoardEvent, BoardViews, Boards};
use crux_core::{App, Command, render::render};
use serde::{Deserialize, Serialize};

use crate::{
    domain::{
        account_sync::{AccountSyncEvent, AccountSyncState, AccountSyncView, SyncStatus},
        artist_workspace::{ArtistWorkspaceEvent, ArtistWorkspaceState, ArtistWorkspaceView},
        download::{DownloadEvent, DownloadQueueState, DownloadQueueView},
        feed_density::{
            FeedDensityEvent, FeedDensityMutationEffect, FeedDensityState, FeedDensityView,
        },
        library_guard::{ArtworkMuteQuery, LibraryGuardEvent, LibraryGuardState, LibraryGuardView},
        novel_progress::{NovelProgressEvent, NovelProgressState, NovelProgressView},
        reactions::{ReactionMutationEffect, ReactionsEvent, ReactionsState, ReactionsView},
        rossi_download::{RossiDownloadEvent, RossiDownloadState, RossiDownloadView},
        rossi_pages::{Pages, PagesEvent, PagesView},
        rossi_plugins::{RossiPluginsEvent, RossiPluginsState, RossiPluginsView},
        rossi_policy::{RossiPolicyEvent, RossiPolicyState, RossiPolicyView},
        rossi_reader_engine::{
            RossiReaderEngineEvent, RossiReaderEngineState, RossiReaderEngineView,
        },
        rossi_reader_session::{
            RossiReaderSessionEvent, RossiReaderSessionState, RossiReaderSessionView,
        },
        rossi_shelf::{RossiShelfEvent, RossiShelfState, RossiShelfView},
        rossi_sync_config::{RossiSyncConfigEvent, RossiSyncConfigState, RossiSyncConfigView},
        rpc_cache::{RpcCacheEvent, RpcCacheMutationEffect, RpcCacheState, RpcCacheView},
        x_workspace::{XWorkspaceEvent, XWorkspaceState, XWorkspaceView},
    },
    effect::{
        HostAck, HostOperation, OpaqueHandleRef, OpaqueShellOperation, ShellBridgeAck,
        ShellBridgeOperation, VenireEffect,
    },
    revision::{Revisioned, StateError},
};

mod composition;
use composition::{Child, ChildCommand, ChildEvent, compose, emit_render_and_host};

// One entry per domain. Order matches the original serialized event discriminants.
compose! {
    Bubbles(BubbleEvent) => bubbles: BubbleState => BubbleView,
    AccountSync(AccountSyncEvent) => account_sync: AccountSyncState => AccountSyncView,
    LibraryGuard(LibraryGuardEvent) => library_guard: LibraryGuardState => LibraryGuardView,
    Download(DownloadEvent) => downloads: DownloadQueueState => DownloadQueueView,
    NovelProgress(NovelProgressEvent) => novel_progress: NovelProgressState => NovelProgressView,
    ReaderProgress(crate::reader_source::ReaderProgressEvent) => reader_progress: crate::reader_source::ReaderProgress => crate::reader_source::ReaderProgressView,
    ArtistWorkspace(ArtistWorkspaceEvent) => artist_workspace: ArtistWorkspaceState => ArtistWorkspaceView,
    ImageDetail(ImageDetailEvent) => image_detail: ImageDetailState => ImageDetailView,
    WidgetBoard(BoardEvent) => widget_boards: Boards => BoardViews,
    Reactions(ReactionsEvent) => reactions: ReactionsState => ReactionsView,
    FeedDensity(FeedDensityEvent) => feed_density: FeedDensityState => FeedDensityView,
    RpcCache(RpcCacheEvent) => rpc_cache: RpcCacheState => RpcCacheView,
    RossiPolicy(RossiPolicyEvent) => rossi_policy: RossiPolicyState => RossiPolicyView,
    RossiShelf(RossiShelfEvent) => rossi_shelf: RossiShelfState => RossiShelfView,
    RossiPages(PagesEvent) => rossi_pages: Pages => PagesView,
    RossiPlugins(RossiPluginsEvent) => rossi_plugins: RossiPluginsState => RossiPluginsView,
    RossiDownload(RossiDownloadEvent) => rossi_download: RossiDownloadState => RossiDownloadView,
    RossiReaderSession(RossiReaderSessionEvent) => rossi_reader_session: RossiReaderSessionState => RossiReaderSessionView,
    RossiReaderEngine(RossiReaderEngineEvent) => rossi_reader_engine: RossiReaderEngineState => RossiReaderEngineView,
    RossiSyncConfig(RossiSyncConfigEvent) => rossi_sync_config: RossiSyncConfigState => RossiSyncConfigView,
    XWorkspace(XWorkspaceEvent) => x_workspace: XWorkspaceState => XWorkspaceView,
}

impl VenireEvent {
    /// Returns `true` for high-frequency progress ticks that may be throttled
    /// by `VenireStateRuntime` before pushing a `Render` snapshot to UI shells.
    pub fn is_throttlable_progress(&self) -> bool {
        matches!(
            self,
            VenireEvent::Download(DownloadEvent::UpdateProgress { .. })
                | VenireEvent::RossiDownload(RossiDownloadEvent::UpdateProgress { .. })
        )
    }
}

impl VenireModel {
    pub fn revision(&self) -> u64 {
        self.revision
    }

    pub fn is_artwork_muted(&self, query: &ArtworkMuteQuery<'_>) -> bool {
        self.library_guard
            .is_artwork_muted(self.account_sync.active_account_id.as_deref(), query)
    }

    fn bump_revision(&mut self) {
        self.revision = self.revision.saturating_add(1);
    }
}
/// Pure, 100% framework-agnostic Crux `App` for Venire (ADR-0028).
#[derive(Debug, Default, Clone, Copy)]
pub struct VenireApp;

impl VenireApp {
    fn update_root(
        event: VenireEvent,
        model: &mut VenireModel,
    ) -> Command<VenireEffect, VenireEvent> {
        match event {
            VenireEvent::HostAck { operation, ack } => match ack {
                HostAck::Delegated => Command::done(),
                HostAck::Ok => {
                    if model.last_host_error.is_some() {
                        model.last_host_error = None;
                        model.bump_revision();
                        model.versions.last_host_error = model.revision;
                        return render();
                    }
                    Command::done()
                }
                HostAck::Failed { message } => {
                    model.last_host_error = Some(message.clone());
                    model.bump_revision();
                    model.versions.last_host_error = model.revision;
                    if matches!(operation, HostOperation::TriggerSync { .. }) {
                        model.account_sync.sync_status = SyncStatus::Failed { message };
                        model.versions.account_sync = model.revision;
                    }
                    render()
                }
            },

            VenireEvent::RequestOpaqueSurface { surface_key } => {
                let key = surface_key.trim().to_string();
                if key.is_empty() {
                    return Command::done();
                }
                let key_cb = key.clone();
                Command::request_from_shell(OpaqueShellOperation::AcquireSurfaceHandle {
                    surface_key: key,
                })
                .then_send(move |handle: Option<OpaqueHandleRef>| {
                    VenireEvent::OpaqueSurfaceResolved {
                        surface_key: key_cb,
                        handle_id: handle.map(|h| h.0),
                    }
                })
            }

            VenireEvent::OpaqueSurfaceResolved {
                surface_key,
                handle_id,
            } => {
                let next = handle_id.map(|id| (surface_key, id));
                if model.active_opaque_surface == next {
                    return Command::done();
                }
                model.active_opaque_surface = next;
                model.bump_revision();
                model.versions.active_opaque_surface_handle = model.revision;
                render()
            }

            VenireEvent::NotifyShellToast { message } => {
                let trimmed = message.trim().to_string();
                if trimmed.is_empty() {
                    return Command::done();
                }
                Command::request_from_shell(ShellBridgeOperation::NotifyToast { message: trimmed })
                    .then_send(|ack| VenireEvent::ShellBridgeAck { ack })
            }

            VenireEvent::ShellBridgeAck { ack } => {
                model.last_shell_ack = Some(ack);
                model.bump_revision();
                model.versions.last_shell_ack = model.revision;
                render()
            }
            _ => unreachable!("child events are dispatched by compose!"),
        }
    }
}

#[derive(Default)]
struct AccountContext {
    active: Option<String>,
    account_event: bool,
    removed: Option<String>,
}

impl AccountContext {
    fn capture(event: &VenireEvent, model: &VenireModel) -> Self {
        match event {
            VenireEvent::AccountSync(_)
            | VenireEvent::LibraryGuard(_)
            | VenireEvent::Reactions(_) => Self {
                active: model.account_sync.active_account_id.clone(),
                account_event: matches!(event, VenireEvent::AccountSync(_)),
                removed: match event {
                    VenireEvent::AccountSync(AccountSyncEvent::RemoveAccount { account_id }) => {
                        Some(account_id.clone())
                    }
                    _ => None,
                },
            },
            _ => Self::default(),
        }
    }

    fn coordinate(self, model: &mut VenireModel) {
        if !self.account_event {
            return;
        }
        if let Some(id) = self.removed {
            model.library_guard.remove_account(&id);
        }
        if self.active != model.account_sync.active_account_id {
            model.versions.library_guard = model.revision;
        }
    }
}
