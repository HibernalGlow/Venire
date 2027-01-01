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
        feed_density::{FeedDensityEvent, FeedDensityMutationEffect, FeedDensityState, FeedDensityView},
        library_guard::{ArtworkMuteQuery, LibraryGuardEvent, LibraryGuardState, LibraryGuardView},
        novel_progress::{NovelProgressEvent, NovelProgressState, NovelProgressView},
        reactions::{ReactionMutationEffect, ReactionsEvent, ReactionsState, ReactionsView},
        rossi_download::{RossiDownloadEvent, RossiDownloadState, RossiDownloadView},
        rossi_pages::{Pages, PagesEvent, PagesView},
        rossi_plugins::{RossiPluginsEvent, RossiPluginsState, RossiPluginsView},
        rossi_policy::{RossiPolicyEvent, RossiPolicyState, RossiPolicyView},
        rossi_reader_session::{
            RossiReaderSessionEvent, RossiReaderSessionState, RossiReaderSessionView,
        },
        rossi_shelf::{RossiShelfEvent, RossiShelfState, RossiShelfView},
        rossi_sync_config::{RossiSyncConfigEvent, RossiSyncConfigState, RossiSyncConfigView},
        rpc_cache::{RpcCacheEvent, RpcCacheMutationEffect, RpcCacheState, RpcCacheView},
    },
    effect::{
        HostAck, HostOperation, OpaqueHandleRef, OpaqueShellOperation, ShellBridgeAck,
        ShellBridgeOperation, VenireEffect,
    },
    revision::{Revisioned, StateError},
};

/// Unified event enum accepted by `VenireApp`.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "domain", content = "payload", rename_all = "snake_case")]
pub enum VenireEvent {
    Bubbles(BubbleEvent),
    AccountSync(AccountSyncEvent),
    LibraryGuard(LibraryGuardEvent),
    Download(DownloadEvent),
    NovelProgress(NovelProgressEvent),
    ReaderProgress(crate::reader_source::ReaderProgressEvent),
    ArtistWorkspace(ArtistWorkspaceEvent),
    ImageDetail(ImageDetailEvent),
    WidgetBoard(BoardEvent),
    Reactions(ReactionsEvent),
    FeedDensity(FeedDensityEvent),
    RpcCache(RpcCacheEvent),
    RossiPolicy(RossiPolicyEvent),
    RossiShelf(RossiShelfEvent),
    RossiPages(PagesEvent),
    RossiPlugins(RossiPluginsEvent),
    RossiDownload(RossiDownloadEvent),
    RossiReaderSession(RossiReaderSessionEvent),
    RossiSyncConfig(RossiSyncConfigEvent),
    /// Requests an opaque native surface handle via the `Parked` route.
    RequestOpaqueSurface {
        surface_key: String,
    },
    /// Requests a serialized shell notification via the `Serialized` route.
    NotifyShellToast {
        message: String,
    },
    /// Internal callback event fed back by Crux after a `HostOperation` resolves.
    HostAck {
        operation: HostOperation,
        ack: HostAck,
    },
    /// Internal callback event fed back after a `Parked` opaque handle resolves.
    OpaqueSurfaceResolved {
        surface_key: String,
        handle_id: Option<u64>,
    },
    /// Internal callback event fed back after a `Serialized` shell operation resolves.
    ShellBridgeAck {
        ack: ShellBridgeAck,
    },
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

/// Authoritative internal domain model held inside Crux `Core<VenireApp>`.
#[derive(Debug, Clone, Default)]
pub struct VenireModel {
    revision: u64,
    pub account_sync: AccountSyncState,
    pub library_guard: LibraryGuardState,
    pub bubbles: BubbleState,
    pub downloads: DownloadQueueState,
    pub novel_progress: NovelProgressState,
    pub reader_progress: crate::reader_source::ReaderProgress,
    pub artist_workspace: ArtistWorkspaceState,
    pub image_detail: ImageDetailState,
    pub widget_boards: Boards,
    pub reactions: ReactionsState,
    pub feed_density: FeedDensityState,
    pub rpc_cache: RpcCacheState,
    pub rossi_policy: RossiPolicyState,
    pub rossi_shelf: RossiShelfState,
    pub rossi_pages: Pages,
    pub rossi_plugins: RossiPluginsState,
    pub rossi_download: RossiDownloadState,
    pub rossi_reader_session: RossiReaderSessionState,
    pub rossi_sync_config: RossiSyncConfigState,
    pub last_host_error: Option<String>,
    pub active_opaque_surface: Option<(String, u64)>,
    pub last_shell_ack: Option<ShellBridgeAck>,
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

/// Read-only, serializable projection for Flutter / Kotlin CMP / CLI shells.
///
/// Per ADR-0028 performance guardrails, this never contains large paginated
/// artwork galleries — only compact summaries, active download queue, and
/// per-account guard sets.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
pub struct VenireViewModel {
    pub account_sync: AccountSyncView,
    pub library_guard: LibraryGuardView,
    #[serde(default)]
    pub bubbles: BubbleView,
    pub downloads: DownloadQueueView,
    #[serde(default)]
    pub novel_progress: NovelProgressView,
    #[serde(default)]
    pub reader_progress: crate::reader_source::ReaderProgressView,
    #[serde(default)]
    pub artist_workspace: ArtistWorkspaceView,
    #[serde(default)]
    pub image_detail: ImageDetailView,
    #[serde(default)]
    pub widget_boards: BoardViews,
    #[serde(default)]
    pub reactions: ReactionsView,
    #[serde(default)]
    pub feed_density: FeedDensityView,
    #[serde(default)]
    pub rpc_cache: RpcCacheView,
    #[serde(default)]
    pub rossi_policy: RossiPolicyView,
    #[serde(default)]
    pub rossi_shelf: RossiShelfView,
    #[serde(default)]
    pub rossi_pages: PagesView,
    #[serde(default)]
    pub rossi_plugins: RossiPluginsView,
    #[serde(default)]
    pub rossi_download: RossiDownloadView,
    #[serde(default)]
    pub rossi_reader_session: RossiReaderSessionView,
    #[serde(default)]
    pub rossi_sync_config: RossiSyncConfigView,
    pub last_host_error: Option<String>,
    pub active_opaque_surface_handle: Option<u64>,
    pub last_shell_ack: Option<ShellBridgeAck>,
}

/// Pure, 100% framework-agnostic Crux `App` for Venire (ADR-0028).
#[derive(Debug, Default, Clone, Copy)]
pub struct VenireApp;

impl VenireApp {
    /// Validates whether `event` is legal against the current `model` without
    /// mutating state. Used by `VenireStateRuntime` to return explicit
    /// `Result<u64, StateError>` while preserving atomic immutability on error.
    pub fn validate_event(model: &VenireModel, event: &VenireEvent) -> Result<(), StateError> {
        match event {
            VenireEvent::Bubbles(ev) => model.bubbles.validate(ev),
            VenireEvent::AccountSync(ev) => model.account_sync.validate(ev),
            VenireEvent::LibraryGuard(ev) => model
                .library_guard
                .validate(model.account_sync.active_account_id.as_deref(), ev),
            VenireEvent::Download(ev) => model.downloads.validate(ev),
            VenireEvent::NovelProgress(ev) => model.novel_progress.validate(ev),
            VenireEvent::ReaderProgress(ev) => ev.validate(),
            VenireEvent::ArtistWorkspace(ev) => model.artist_workspace.validate(ev),
            VenireEvent::ImageDetail(ImageDetailEvent::Open { id, .. }) if id.trim().is_empty() =>
                Err(StateError::EmptyIdentifier { field: "artwork_id".into() }),
            VenireEvent::ImageDetail(_) => Ok(()),
            VenireEvent::WidgetBoard(ev) => model.widget_boards.validate(ev),
            VenireEvent::Reactions(ev) => model.reactions.validate(ev),
            VenireEvent::FeedDensity(ev) => model.feed_density.validate(ev),
            VenireEvent::RpcCache(ev) => model.rpc_cache.validate(ev),
            VenireEvent::RossiPolicy(ev) => model.rossi_policy.validate(ev),
            VenireEvent::RossiShelf(ev) => model.rossi_shelf.validate(ev),
            VenireEvent::RossiPages(ev) => model.rossi_pages.validate(ev),
            VenireEvent::RossiPlugins(ev) => model.rossi_plugins.validate(ev),
            VenireEvent::RossiDownload(ev) => model.rossi_download.validate(ev),
            VenireEvent::RossiReaderSession(ev) => model.rossi_reader_session.validate(ev),
            VenireEvent::RossiSyncConfig(ev) => model.rossi_sync_config.validate(ev),
            VenireEvent::RequestOpaqueSurface { surface_key } => {
                if surface_key.trim().is_empty() {
                    Err(StateError::EmptyIdentifier {
                        field: "surface_key".into(),
                    })
                } else {
                    Ok(())
                }
            }
            VenireEvent::NotifyShellToast { message } => {
                if message.trim().is_empty() {
                    Err(StateError::EmptyIdentifier {
                        field: "message".into(),
                    })
                } else {
                    Ok(())
                }
            }
            VenireEvent::HostAck { .. }
            | VenireEvent::OpaqueSurfaceResolved { .. }
            | VenireEvent::ShellBridgeAck { .. } => Ok(()),
        }
    }
}

impl App for VenireApp {
    type Event = VenireEvent;
    type Model = VenireModel;
    type ViewModel = Revisioned<VenireViewModel>;
    type Effect = VenireEffect;

    fn update(
        &self,
        event: Self::Event,
        model: &mut Self::Model,
    ) -> Command<Self::Effect, Self::Event> {
        match event {
            VenireEvent::Bubbles(ev) => {
                match model.bubbles.apply(ev) {
                    Ok(Some(effect)) => {
                        model.bump_revision();
                        effect.map(emit_render_and_host).unwrap_or_else(render)
                    }
                    _ => Command::done(),
                }
            }
            VenireEvent::AccountSync(ev) => {
                let removed_account = match &ev {
                    AccountSyncEvent::RemoveAccount { account_id } => Some(account_id.clone()),
                    _ => None,
                };
                let is_request_sync = matches!(ev, AccountSyncEvent::RequestSync);

                match model.account_sync.apply(ev) {
                    Ok(true) => {
                        if let Some(removed_id) = removed_account {
                            model.library_guard.remove_account(&removed_id);
                        }
                        model.bump_revision();
                        if is_request_sync
                            && let Some(account_id) = model.account_sync.active_account_id.clone()
                        {
                            let op = HostOperation::TriggerSync { account_id };
                            return emit_render_and_host(op);
                        }
                        render()
                    }
                    Ok(false) | Err(_) => Command::done(),
                }
            }

            VenireEvent::LibraryGuard(ev) => {
                let active = model.account_sync.active_account_id.clone();
                enum PendingGuardOp {
                    Keep {
                        account_id: String,
                        key: String,
                        kept: bool,
                    },
                    Bookmark {
                        account_id: String,
                        artwork_id: String,
                        bookmarked: bool,
                    },
                    Mute {
                        account_id: String,
                    },
                }
                let pending_op = active.as_ref().and_then(|account_id| match &ev {
                    LibraryGuardEvent::SetKept { key, kept } => Some(PendingGuardOp::Keep {
                        account_id: account_id.clone(),
                        key: key.trim().to_string(),
                        kept: *kept,
                    }),
                    LibraryGuardEvent::SetBookmarked {
                        artwork_id,
                        bookmarked,
                    } => Some(PendingGuardOp::Bookmark {
                        account_id: account_id.clone(),
                        artwork_id: artwork_id.trim().to_string(),
                        bookmarked: *bookmarked,
                    }),
                    LibraryGuardEvent::AddMutedTag { .. }
                    | LibraryGuardEvent::RemoveMutedTag { .. }
                    | LibraryGuardEvent::AddMutedPixivUser { .. }
                    | LibraryGuardEvent::RemoveMutedPixivUser { .. }
                    | LibraryGuardEvent::AddMutedPixivWork { .. }
                    | LibraryGuardEvent::RemoveMutedPixivWork { .. }
                    | LibraryGuardEvent::AddMutedExternalWork { .. }
                    | LibraryGuardEvent::RemoveMutedExternalWork { .. } => {
                        Some(PendingGuardOp::Mute {
                            account_id: account_id.clone(),
                        })
                    }
                    LibraryGuardEvent::HydrateAccountLibrary { .. } => None,
                });

                match model.library_guard.apply(active.as_deref(), ev) {
                    Ok(true) => {
                        model.bump_revision();
                        let host_op = pending_op.map(|p| match p {
                            PendingGuardOp::Keep {
                                account_id,
                                key,
                                kept,
                            } => HostOperation::PersistKeepState {
                                account_id,
                                key,
                                kept,
                            },
                            PendingGuardOp::Bookmark {
                                account_id,
                                artwork_id,
                                bookmarked,
                            } => HostOperation::PersistBookmarkState {
                                account_id,
                                artwork_id,
                                bookmarked,
                            },
                            PendingGuardOp::Mute { account_id } => {
                                let guard_view = model.library_guard.view(Some(&account_id));
                                HostOperation::PersistMuteRules {
                                    account_id,
                                    muted_tags: guard_view.muted_tags,
                                    muted_pixiv_user_ids: guard_view.muted_pixiv_user_ids,
                                    muted_pixiv_work_ids: guard_view.muted_pixiv_work_ids,
                                    muted_external_keys: guard_view.muted_external_keys,
                                }
                            }
                        });
                        if let Some(op) = host_op {
                            emit_render_and_host(op)
                        } else {
                            render()
                        }
                    }
                    Ok(false) | Err(_) => Command::done(),
                }
            }

            VenireEvent::Download(ev) => {
                let host_op = match &ev {
                    DownloadEvent::Enqueue {
                        task_id,
                        source,
                        target_path,
                        ..
                    } => Some(HostOperation::ScheduleDownload {
                        task_id: task_id.trim().to_string(),
                        source: source.trim().to_string(),
                        target_path: target_path.trim().to_string(),
                    }),
                    DownloadEvent::Pause { task_id } => Some(HostOperation::PauseDownload {
                        task_id: task_id.trim().to_string(),
                    }),
                    DownloadEvent::Cancel { task_id } => Some(HostOperation::CancelDownload {
                        task_id: task_id.trim().to_string(),
                    }),
                    DownloadEvent::Resume { task_id } | DownloadEvent::Retry { task_id } => model
                        .downloads
                        .task(task_id)
                        .map(|t| HostOperation::ScheduleDownload {
                            task_id: t.task_id.clone(),
                            source: t.source.clone(),
                            target_path: t.target_path.clone(),
                        }),
                    DownloadEvent::Complete {
                        task_id,
                        bytes_downloaded,
                    } => Some(HostOperation::CompleteDownload {
                        task_id: task_id.trim().to_string(),
                        bytes_downloaded: *bytes_downloaded,
                    }),
                    DownloadEvent::Fail { task_id, error } => Some(HostOperation::FailDownload {
                        task_id: task_id.trim().to_string(),
                        error: error.clone(),
                    }),
                    DownloadEvent::ClearFinished => Some(HostOperation::ClearFinishedDownloads),
                    _ => None,
                };

                match model.downloads.apply(ev) {
                    Ok(true) => {
                        model.bump_revision();
                        if let Some(op) = host_op {
                            emit_render_and_host(op)
                        } else {
                            render()
                        }
                    }
                    Ok(false) | Err(_) => Command::done(),
                }
            }

            VenireEvent::ImageDetail(ev) => {
                if model.image_detail.apply(ev) {
                    model.bump_revision();
                    render()
                } else {
                    Command::done()
                }
            }
            VenireEvent::WidgetBoard(ev) => {
                if model.widget_boards.apply(ev) {
                    model.bump_revision();
                    render()
                } else {
                    Command::done()
                }
            }
            VenireEvent::Reactions(ev) => {
                let active_account = model
                    .account_sync
                    .active_account_id
                    .clone()
                    .unwrap_or_else(|| "default".to_string());
                match model.reactions.apply(ev) {
                    Ok((true, effect)) => {
                        model.bump_revision();
                        let host_op = effect.map(|eff| match eff {
                            ReactionMutationEffect::PersistWheelConfig { encoded_json } => {
                                HostOperation::PersistReactionWheelConfig { encoded_json }
                            }
                            ReactionMutationEffect::PersistAutoBookmark { enabled } => {
                                HostOperation::PersistReactionAutoBookmark { enabled }
                            }
                            ReactionMutationEffect::PersistReactionToggle {
                                subject,
                                subject_key,
                                emoji_id,
                                active,
                                is_kept,
                                auto_bookmark,
                            } => HostOperation::PersistReactionToggle {
                                subject: subject.as_str().to_string(),
                                subject_key,
                                emoji_id,
                                active,
                                is_kept,
                                auto_bookmark,
                            },
                            ReactionMutationEffect::PersistReactionRating {
                                subject,
                                subject_key,
                                rating_tenths,
                                is_kept,
                            } => HostOperation::PersistReactionRating {
                                subject: subject.as_str().to_string(),
                                subject_key,
                                rating_tenths,
                                is_kept,
                            },
                            ReactionMutationEffect::PersistKeepState { subject_key, kept } => {
                                HostOperation::PersistKeepState {
                                    account_id: active_account,
                                    key: subject_key,
                                    kept,
                                }
                            }
                            ReactionMutationEffect::PersistCustomEmoji { emoji } => {
                                HostOperation::PersistCustomReactionEmoji {
                                    emoji_id: emoji.emoji_id,
                                    glyph: emoji.glyph,
                                    image_ref: emoji.image_ref,
                                    label: emoji.label,
                                    group_key: emoji.group_key,
                                    sort_order: emoji.sort_order,
                                    equivalent_tag: emoji.equivalent_tag,
                                }
                            }
                            ReactionMutationEffect::DeleteCustomEmoji { emoji_id } => {
                                HostOperation::DeleteCustomReactionEmoji { emoji_id }
                            }
                            ReactionMutationEffect::ReorderCatalog { ordered_ids } => {
                                HostOperation::ReorderReactionCatalog { ordered_ids }
                            }
                            ReactionMutationEffect::UndoReaction { token } => {
                                HostOperation::UndoReaction { token }
                            }
                        });
                        if let Some(op) = host_op {
                            emit_render_and_host(op)
                        } else {
                            render()
                        }
                    }
                    Ok((false, _)) | Err(_) => Command::done(),
                }
            }
            VenireEvent::FeedDensity(ev) => match model.feed_density.apply(ev) {
                Ok((true, effect)) => {
                    model.bump_revision();
                    match effect {
                        Some(FeedDensityMutationEffect::PersistKv { entries }) => {
                            emit_render_and_host(HostOperation::PersistFeedDensitySettings { entries })
                        }
                        Some(FeedDensityMutationEffect::PersistTimeline { destination, config }) => {
                            emit_render_and_host(HostOperation::PersistFeedTimelineConfig {
                                destination,
                                config_json: serde_json::to_string(&config).unwrap_or_else(|_| "{}".into()),
                            })
                        }
                        Some(FeedDensityMutationEffect::PersistKvAndTimeline { entries, destination, config }) => {
                            let kv_op = HostOperation::PersistFeedDensitySettings { entries };
                            let tl_op = HostOperation::PersistFeedTimelineConfig {
                                destination,
                                config_json: serde_json::to_string(&config).unwrap_or_else(|_| "{}".into()),
                            };
                            let (kv_cb, tl_cb) = (kv_op.clone(), tl_op.clone());
                            Command::all([
                                render(),
                                Command::request_from_shell(kv_op).then_send(move |ack| VenireEvent::HostAck { operation: kv_cb, ack }),
                                Command::request_from_shell(tl_op).then_send(move |ack| VenireEvent::HostAck { operation: tl_cb, ack }),
                            ])
                        }
                        None => render(),
                    }
                }
                Ok((false, _)) | Err(_) => Command::done(),
            },
            VenireEvent::RpcCache(ev) => match model.rpc_cache.apply(ev) {
                Ok((true, Some(RpcCacheMutationEffect::RefreshStats))) => {
                    model.bump_revision();
                    emit_render_and_host(HostOperation::RefreshRpcCacheStats)
                }
                Ok((true, Some(RpcCacheMutationEffect::Clear { scope_prefix }))) => {
                    model.bump_revision();
                    emit_render_and_host(HostOperation::ClearRpcCache { scope_prefix })
                }
                Ok((true, None)) => {
                    model.bump_revision();
                    render()
                }
                Ok((false, _)) | Err(_) => Command::done(),
            },
            VenireEvent::ReaderProgress(ev) => {
                if model.reader_progress.apply(ev) {
                    model.bump_revision();
                    render()
                } else {
                    Command::done()
                }
            }
            VenireEvent::NovelProgress(ev) => {
                let novel_id_for_op = match &ev {
                    NovelProgressEvent::UpdateProgress { novel_id, .. }
                    | NovelProgressEvent::MarkFinished { novel_id }
                    | NovelProgressEvent::ResetProgress { novel_id } => novel_id.trim().to_string(),
                };
                match model.novel_progress.apply(ev) {
                    Ok(true) => {
                        model.bump_revision();
                        if let Some(entry) = model.novel_progress.entries.get(&novel_id_for_op) {
                            emit_render_and_host(HostOperation::PersistNovelProgress {
                                novel_id: entry.novel_id.clone(),
                                chapter_index: entry.chapter_index,
                                char_offset: entry.char_offset,
                                progress_bps: (entry.progress * 10_000.0).round() as u16,
                                finished: entry.finished,
                            })
                        } else {
                            render()
                        }
                    }
                    Ok(false) | Err(_) => Command::done(),
                }
            }

            VenireEvent::ArtistWorkspace(ev) => {
                let follow_op = match &ev {
                    ArtistWorkspaceEvent::SetFollow {
                        source_id,
                        artist_id,
                        following,
                    } => Some(HostOperation::PersistArtistFollow {
                        source_id: source_id.trim().to_ascii_lowercase(),
                        artist_id: artist_id.trim().to_string(),
                        following: *following,
                    }),
                    _ => None,
                };
                match model.artist_workspace.apply(ev) {
                    Ok(true) => {
                        model.bump_revision();
                        if let Some(op) = follow_op {
                            emit_render_and_host(op)
                        } else {
                            render()
                        }
                    }
                    Ok(false) | Err(_) => Command::done(),
                }
            }

            VenireEvent::RossiPolicy(ev) => {
                let host_op = match &ev {
                    RossiPolicyEvent::RecordSearchHistory { plugin_id, keyword } => {
                        Some(HostOperation::PersistRossiSearchHistory {
                            plugin_id: plugin_id.trim().to_string(),
                            keyword: Some(keyword.trim().to_string()),
                        })
                    }
                    RossiPolicyEvent::ClearSearchHistory { plugin_id } => {
                        Some(HostOperation::PersistRossiSearchHistory {
                            plugin_id: plugin_id.trim().to_string(),
                            keyword: None,
                        })
                    }
                    _ => None,
                };
                let persist_policy = matches!(
                    ev,
                    RossiPolicyEvent::SetShowRestrictedSources { .. }
                        | RossiPolicyEvent::SetMaskedKeywords { .. }
                );
                if model.rossi_policy.apply(ev) {
                    model.bump_revision();
                    if let Some(op) = host_op {
                        emit_render_and_host(op)
                    } else if persist_policy {
                        emit_render_and_host(HostOperation::PersistRossiPolicySettings {
                            show_restricted_sources: model.rossi_policy.show_restricted_sources,
                            masked_keywords: model.rossi_policy.masked_keywords.clone(),
                        })
                    } else {
                        render()
                    }
                } else {
                    Command::done()
                }
            }

            VenireEvent::RossiShelf(ev) => {
                let host_op = match &ev {
                    RossiShelfEvent::CreateFolder {
                        sync_id,
                        name,
                        folder_type,
                    } => Some(HostOperation::PersistRossiFolderOp {
                        op: "create".into(),
                        sync_id: sync_id.trim().to_string(),
                        name: Some(name.trim().to_string()),
                        folder_type: Some(folder_type.trim().to_string()),
                    }),
                    RossiShelfEvent::RenameFolder { sync_id, name } => {
                        Some(HostOperation::PersistRossiFolderOp {
                            op: "rename".into(),
                            sync_id: sync_id.trim().to_string(),
                            name: Some(name.trim().to_string()),
                            folder_type: None,
                        })
                    }
                    RossiShelfEvent::DeleteFolder { sync_id } => {
                        Some(HostOperation::PersistRossiFolderOp {
                            op: "delete".into(),
                            sync_id: sync_id.trim().to_string(),
                            name: None,
                            folder_type: None,
                        })
                    }
                    RossiShelfEvent::LinkComicToFolder {
                        comic_unique_key,
                        folder_sync_id,
                        ..
                    } => Some(HostOperation::PersistRossiFolderLink {
                        comic_unique_key: comic_unique_key.trim().to_string(),
                        folder_sync_id: folder_sync_id.trim().to_string(),
                        linked: true,
                    }),
                    RossiShelfEvent::UnlinkComicFromFolder {
                        comic_unique_key,
                        folder_sync_id,
                    } => Some(HostOperation::PersistRossiFolderLink {
                        comic_unique_key: comic_unique_key.trim().to_string(),
                        folder_sync_id: folder_sync_id.trim().to_string(),
                        linked: false,
                    }),
                    RossiShelfEvent::RequestLocalImport { paths } => {
                        Some(HostOperation::RunRossiLocalImport {
                            paths: paths.clone(),
                        })
                    }
                    RossiShelfEvent::RequestComicExport {
                        unique_key,
                        destination_path,
                        format,
                    } => Some(HostOperation::RunRossiComicExport {
                        unique_key: unique_key.trim().to_string(),
                        destination_path: destination_path.trim().to_string(),
                        format: format.trim().to_string(),
                    }),
                    RossiShelfEvent::SaveComicMetadataEdit {
                        unique_key,
                        title,
                        author,
                        tags,
                    } => Some(HostOperation::PersistRossiComicMetadata {
                        unique_key: unique_key.trim().to_string(),
                        title: title.trim().to_string(),
                        author: author.trim().to_string(),
                        tags: tags.clone(),
                    }),
                    _ => None,
                };
                if model.rossi_shelf.apply(ev) {
                    model.bump_revision();
                    if let Some(op) = host_op {
                        emit_render_and_host(op)
                    } else {
                        render()
                    }
                } else {
                    Command::done()
                }
            }

            VenireEvent::RossiPages(ev) => {
                if model.rossi_pages.apply(ev) {
                    model.bump_revision();
                    render()
                } else {
                    Command::done()
                }
            }
            VenireEvent::RossiPlugins(ev) => {
                let shell_op = match &ev {
                    RossiPluginsEvent::RequestWebLogin {
                        plugin_id,
                        login_url,
                    } => Some(ShellBridgeOperation::OpenPluginWebLogin {
                        plugin_id: plugin_id.trim().to_string(),
                        login_url: login_url.trim().to_string(),
                    }),
                    _ => None,
                };
                let host_op = match &ev {
                    RossiPluginsEvent::SetPluginEnabled { uuid, enabled } => {
                        Some(HostOperation::PersistRossiPluginState {
                            uuid: uuid.trim().to_string(),
                            enabled: *enabled,
                        })
                    }
                    RossiPluginsEvent::InvalidateBytecodeCache { uuid } => {
                        Some(HostOperation::InvalidateRossiPluginBytecode {
                            uuid: uuid.trim().to_string(),
                        })
                    }
                    RossiPluginsEvent::CompleteWebLogin {
                        plugin_id,
                        cookies_json,
                    } => Some(HostOperation::PersistRossiPluginCookies {
                        plugin_id: plugin_id.trim().to_string(),
                        cookies_json: cookies_json.clone(),
                    }),
                    _ => None,
                };
                if model.rossi_plugins.apply(ev) {
                    model.bump_revision();
                    if let Some(op) = shell_op {
                        Command::all([
                            render(),
                            Command::request_from_shell(op)
                                .then_send(|ack| VenireEvent::ShellBridgeAck { ack }),
                        ])
                    } else if let Some(op) = host_op {
                        emit_render_and_host(op)
                    } else {
                        render()
                    }
                } else {
                    Command::done()
                }
            }

            VenireEvent::RossiDownload(ev) => {
                let host_op = match &ev {
                    RossiDownloadEvent::Enqueue {
                        task_id,
                        source,
                        comic_id,
                        chapter_ids,
                        ..
                    } => Some(HostOperation::ScheduleRossiDownload {
                        task_id: task_id.trim().to_string(),
                        source: source.trim().to_string(),
                        comic_id: comic_id.trim().to_string(),
                        chapter_ids: chapter_ids.clone(),
                    }),
                    RossiDownloadEvent::DeleteDownloadedComic { source, comic_id } => {
                        Some(HostOperation::DeleteRossiDownloadedComic {
                            source: source.trim().to_string(),
                            comic_id: comic_id.trim().to_string(),
                        })
                    }
                    _ => None,
                };
                if model.rossi_download.apply(ev) {
                    model.bump_revision();
                    if let Some(op) = host_op {
                        emit_render_and_host(op)
                    } else {
                        render()
                    }
                } else {
                    Command::done()
                }
            }

            VenireEvent::RossiReaderSession(ev) => {
                let host_op = match &ev {
                    RossiReaderSessionEvent::SetBookPreferenceOverride { unique_key, .. } => {
                        Some(HostOperation::PersistRossiBookPreference {
                            unique_key: unique_key.trim().to_string(),
                        })
                    }
                    _ => None,
                };
                if model.rossi_reader_session.apply(ev) {
                    model.bump_revision();
                    if let Some(op) = host_op {
                        emit_render_and_host(op)
                    } else {
                        render()
                    }
                } else {
                    Command::done()
                }
            }

            VenireEvent::RossiSyncConfig(ev) => {
                let host_op = match &ev {
                    RossiSyncConfigEvent::TriggerCloudSync { mode } => {
                        Some(HostOperation::RunRossiCloudSync {
                            mode: mode.trim().to_string(),
                        })
                    }
                    RossiSyncConfigEvent::RequestBackupExport { destination_path } => {
                        Some(HostOperation::RunRossiBackupExport {
                            destination_path: destination_path.trim().to_string(),
                        })
                    }
                    RossiSyncConfigEvent::RequestBackupRestore { archive_path } => {
                        Some(HostOperation::RunRossiBackupRestore {
                            archive_path: archive_path.trim().to_string(),
                        })
                    }
                    _ => None,
                };
                if model.rossi_sync_config.apply(ev) {
                    model.bump_revision();
                    if let Some(op) = host_op {
                        emit_render_and_host(op)
                    } else {
                        render()
                    }
                } else {
                    Command::done()
                }
            }

            VenireEvent::HostAck { operation, ack } => match ack {
                HostAck::Ok => {
                    if model.last_host_error.is_some() {
                        model.last_host_error = None;
                        model.bump_revision();
                        return render();
                    }
                    Command::done()
                }
                HostAck::Failed { message } => {
                    model.last_host_error = Some(message.clone());
                    if matches!(operation, HostOperation::TriggerSync { .. }) {
                        model.account_sync.sync_status = SyncStatus::Failed { message };
                    }
                    model.bump_revision();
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
                render()
            }
        }
    }

    fn view(&self, model: &Self::Model) -> Self::ViewModel {
        Revisioned::new(
            model.revision,
            VenireViewModel {
                account_sync: model.account_sync.view(),
                library_guard: model
                    .library_guard
                    .view(model.account_sync.active_account_id.as_deref()),
                bubbles: model.bubbles.view(),
                downloads: model.downloads.view(),
                novel_progress: model.novel_progress.view(),
                reader_progress: model.reader_progress.view(),
                artist_workspace: model.artist_workspace.view(),
                image_detail: model.image_detail.view().clone(),
                widget_boards: model.widget_boards.view(),
                reactions: model.reactions.view(),
                feed_density: model.feed_density.view(),
                rpc_cache: model.rpc_cache.view(),
                rossi_policy: model.rossi_policy.view(),
                rossi_shelf: model.rossi_shelf.view(),
                rossi_pages: model.rossi_pages.view(),
                rossi_plugins: model.rossi_plugins.view(),
                rossi_download: model.rossi_download.view(),
                rossi_reader_session: model.rossi_reader_session.view(),
                rossi_sync_config: model.rossi_sync_config.view(),
                last_host_error: model.last_host_error.clone(),
                active_opaque_surface_handle: model
                    .active_opaque_surface
                    .as_ref()
                    .map(|(_, id)| *id),
                last_shell_ack: model.last_shell_ack.clone(),
            },
        )
    }
}

fn emit_render_and_host(op: HostOperation) -> Command<VenireEffect, VenireEvent> {
    let op_for_cb = op.clone();
    Command::all([
        render(),
        Command::request_from_shell(op).then_send(move |ack| VenireEvent::HostAck {
            operation: op_for_cb,
            ack,
        }),
    ])
}
