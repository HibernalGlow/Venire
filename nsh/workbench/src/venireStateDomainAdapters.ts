/**
 * Independent typed domain adapters for NSH-44 (`V29-R237N-HEL-NSH-44`, ADR-0028).
 *
 * Strictly Rust-First & zero parallel state machine:
 * - Holds ZERO mutable state, ZERO signals of its own, ZERO client-side validation
 *   duplicates that could diverge from `core/venire_state_core`.
 * - Every command forwards a typed `VenireEvent` straight into `bridge.dispatch(...)`
 *   (in-process Crux `Event -> Model -> Effect -> HostAck -> ViewModel` via `StateFacade`).
 * - Reads generated Rust projections through the per-domain selectors.
 */
import type {
  VenireAccountProfile,
  VenireDispatchResult,
  VenireStateBridge,
  VenireSyncStatus,
} from "./venireStateClient";

import type {
  AccountLibraryState as RustAccountLibraryState, ArtistWorkspaceEvent as RustArtistWorkspaceEvent,
  ArtistWorkspaceTab as RustArtistWorkspaceTab, DownloadEvent as RustDownloadEvent,
  LibraryGuardEvent as RustLibraryGuardEvent, NovelProgressEvent as RustNovelProgressEvent,
} from "./stateContracts/inputs";
export type {
  RustAccountLibraryState, RustArtistWorkspaceEvent, RustArtistWorkspaceTab,
  RustDownloadEvent, RustLibraryGuardEvent, RustNovelProgressEvent,
};
export type {
  ArtistWorkspaceView as RustArtistWorkspaceView, ActiveArtistSummary as RustActiveArtistSummary,
  DownloadStatus as RustDownloadStatus,
} from "./stateContracts/outputs";

export function createVenireDomainAdapters(bridge: VenireStateBridge) {
  const sendLibraryGuard = (payload: RustLibraryGuardEvent): VenireDispatchResult =>
    bridge.dispatch({
      domain: "library_guard",
      payload,
    });

  const sendDownload = (payload: RustDownloadEvent): VenireDispatchResult =>
    bridge.dispatch({
      domain: "download",
      payload,
    });

  const sendNovelProgress = (payload: RustNovelProgressEvent): VenireDispatchResult =>
    bridge.dispatch({
      domain: "novel_progress",
      payload,
    });

  const sendArtistWorkspace = (payload: RustArtistWorkspaceEvent): VenireDispatchResult =>
    bridge.dispatch({
      domain: "artist_workspace",
      payload,
    });

  return {
    // 1. AccountSync (completing request_sync / update_sync_status)
    accountSync: {
      view: () => bridge.accountSync(),
      register: (profile: VenireAccountProfile, activate = true) =>
        bridge.registerAccount(profile, activate),
      switchTo: (accountId: string) => bridge.switchAccount(accountId),
      remove: (accountId: string) => bridge.removeAccount(accountId),
      requestSync: () =>
        bridge.dispatch({
          domain: "account_sync",
          payload: { type: "request_sync" },
        }),
      updateSyncStatus: (status: VenireSyncStatus) =>
        bridge.dispatch({
          domain: "account_sync",
          payload: { type: "update_sync_status", status },
        }),
    },

    // 2. LibraryGuard (completing Pixiv/External mute isolation + hydration)
    libraryGuard: {
      view: () => bridge.libraryGuard(),
      setBookmarked: (artworkId: string, bookmarked: boolean) =>
        bridge.setBookmarked(artworkId, bookmarked),
      setKept: (key: string, kept: boolean) => bridge.setKept(key, kept),
      addMutedTag: (tag: string) => bridge.addMutedTag(tag),
      removeMutedTag: (tag: string) => bridge.removeMutedTag(tag),
      addMutedPixivUser: (userId: string) =>
        sendLibraryGuard({ type: "add_muted_pixiv_user", user_id: userId }),
      removeMutedPixivUser: (userId: string) =>
        sendLibraryGuard({ type: "remove_muted_pixiv_user", user_id: userId }),
      addMutedPixivWork: (workId: string) =>
        sendLibraryGuard({ type: "add_muted_pixiv_work", work_id: workId }),
      removeMutedPixivWork: (workId: string) =>
        sendLibraryGuard({ type: "remove_muted_pixiv_work", work_id: workId }),
      addMutedExternalWork: (source: string, workId: string) =>
        sendLibraryGuard({ type: "add_muted_external_work", source, work_id: workId }),
      removeMutedExternalWork: (source: string, workId: string) =>
        sendLibraryGuard({ type: "remove_muted_external_work", source, work_id: workId }),
      hydrateAccountLibrary: (accountId: string, state: RustAccountLibraryState) =>
        sendLibraryGuard({ type: "hydrate_account_library", account_id: accountId, state }),
    },

    // 3. DownloadQueue (full 10-event Crux state machine)
    downloads: {
      view: () => bridge.downloads(),
      enqueue: (taskId: string, source: string, title: string, targetPath: string) =>
        sendDownload({
          type: "enqueue",
          task_id: taskId,
          source,
          title,
          target_path: targetPath,
        }),
      markRunning: (taskId: string) =>
        sendDownload({ type: "mark_running", task_id: taskId }),
      updateProgress: (
        taskId: string,
        progress: number,
        bytesDownloaded: number,
        totalBytes?: number | null,
      ) =>
        sendDownload({
          type: "update_progress",
          task_id: taskId,
          progress,
          bytes_downloaded: bytesDownloaded,
          total_bytes: totalBytes ?? null,
        }),
      pause: (taskId: string) => sendDownload({ type: "pause", task_id: taskId }),
      resume: (taskId: string) => sendDownload({ type: "resume", task_id: taskId }),
      complete: (taskId: string, bytesDownloaded?: number | null) =>
        sendDownload({
          type: "complete",
          task_id: taskId,
          bytes_downloaded: bytesDownloaded ?? null,
        }),
      fail: (taskId: string, error: string) =>
        sendDownload({ type: "fail", task_id: taskId, error }),
      cancel: (taskId: string) => sendDownload({ type: "cancel", task_id: taskId }),
      retry: (taskId: string) => sendDownload({ type: "retry", task_id: taskId }),
      clearFinished: () => sendDownload({ type: "clear_finished" }),
    },

    // 4. NovelProgress (full 3-event Crux state machine)
    novelProgress: {
      view: () => bridge.novelProgress(),
      updateProgress: (params: {
        novelId: string;
        chapterIndex?: number;
        charOffset?: number;
        totalChars?: number | null;
        progress: number;
      }) =>
        sendNovelProgress({
          type: "update_progress",
          novel_id: params.novelId,
          chapter_index: params.chapterIndex ?? 0,
          char_offset: params.charOffset ?? 0,
          total_chars: params.totalChars ?? null,
          progress: params.progress,
        }),
      markFinished: (novelId: string) =>
        sendNovelProgress({ type: "mark_finished", novel_id: novelId }),
      resetProgress: (novelId: string) =>
        sendNovelProgress({ type: "reset_progress", novel_id: novelId }),
    },

    // 5. ArtistWorkspace (full 5-event Crux state machine + authoritative view)
    artistWorkspace: {
      view: bridge.artistWorkspace,
      openArtist: (sourceId: string, artistId: string, displayName: string) =>
        sendArtistWorkspace({
          type: "open_artist",
          source_id: sourceId,
          artist_id: artistId,
          display_name: displayName,
        }),
      selectTab: (tab: RustArtistWorkspaceTab) =>
        sendArtistWorkspace({ type: "select_tab", tab }),
      setTagFilter: (tag: string | null) =>
        sendArtistWorkspace({ type: "set_tag_filter", tag }),
      setFollow: (sourceId: string, artistId: string, following: boolean) =>
        sendArtistWorkspace({
          type: "set_follow",
          source_id: sourceId,
          artist_id: artistId,
          following,
        }),
      closeArtist: () => sendArtistWorkspace({ type: "close_artist" }),
    },
  };
}

export type VenireDomainAdapters = ReturnType<typeof createVenireDomainAdapters>;
