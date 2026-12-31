/**
 * Independent typed domain adapters for NSH-44 (`V29-R237N-HEL-NSH-44`, ADR-0028).
 *
 * Strictly Rust-First & zero parallel state machine:
 * - Holds ZERO mutable state, ZERO signals of its own, ZERO client-side validation
 *   duplicates that could diverge from `core/venire_state_core`.
 * - Every command forwards a typed `VenireEvent` straight into `bridge.dispatch(...)`
 *   (in-process Crux `Event -> Model -> Effect -> HostAck -> ViewModel` via `StateFacade`).
 * - Every getter reads directly from `bridge.snapshot().data.*` matching the exact
 *   authoritative serde contract of `core/venire_state_core/src/domain/*.rs`.
 *
 * Note on schema drift found during r237n audit:
 * `venireStateBridge.ts` declares `VenireArtistWorkspaceView` with legacy keys
 * (`active_artist`, `active_tab`), whereas Rust `ArtistWorkspaceView` emits
 * `{ active: ActiveArtistSummary | null, followed_artist_keys, recent_artist_keys }`.
 * This adapter reads the authoritative Rust shape without modifying `venireStateBridge.ts`.
 */

import type {
  VenireAccountProfile,
  VenireDispatchResult,
  VenireStateBridge,
  VenireSyncStatus,
} from "./venireStateBridge";

// ---------------------------------------------------------------------------
// Authoritative Rust serde types (`core/venire_state_core/src/domain/*.rs`)
// ---------------------------------------------------------------------------

export type RustDownloadStatus =
  | "queued"
  | "running"
  | "paused"
  | "completed"
  | "failed"
  | "cancelled";

export type RustDownloadEvent =
  | {
      readonly type: "enqueue";
      readonly task_id: string;
      readonly source: string;
      readonly title: string;
      readonly target_path: string;
    }
  | { readonly type: "mark_running"; readonly task_id: string }
  | {
      readonly type: "update_progress";
      readonly task_id: string;
      readonly progress: number;
      readonly bytes_downloaded: number;
      readonly total_bytes?: number | null;
    }
  | { readonly type: "pause"; readonly task_id: string }
  | { readonly type: "resume"; readonly task_id: string }
  | {
      readonly type: "complete";
      readonly task_id: string;
      readonly bytes_downloaded?: number | null;
    }
  | { readonly type: "fail"; readonly task_id: string; readonly error: string }
  | { readonly type: "cancel"; readonly task_id: string }
  | { readonly type: "retry"; readonly task_id: string }
  | { readonly type: "clear_finished" };

export type RustNovelProgressEvent =
  | {
      readonly type: "update_progress";
      readonly novel_id: string;
      readonly chapter_index?: number;
      readonly char_offset?: number;
      readonly total_chars?: number | null;
      readonly progress: number;
    }
  | { readonly type: "mark_finished"; readonly novel_id: string }
  | { readonly type: "reset_progress"; readonly novel_id: string };

export type RustArtistWorkspaceTab = "illusts" | "manga" | "novels" | "bookmarks";

export interface RustActiveArtistSummary {
  readonly source_id: string;
  readonly artist_id: string;
  readonly display_name: string;
  readonly active_tab: RustArtistWorkspaceTab;
  readonly tag_filter: string | null;
  readonly is_following: boolean;
}

export interface RustArtistWorkspaceView {
  readonly active: RustActiveArtistSummary | null;
  readonly followed_artist_keys: readonly string[];
  readonly recent_artist_keys: readonly string[];
}

export type RustArtistWorkspaceEvent =
  | {
      readonly type: "open_artist";
      readonly source_id: string;
      readonly artist_id: string;
      readonly display_name: string;
    }
  | { readonly type: "select_tab"; readonly tab: RustArtistWorkspaceTab }
  | { readonly type: "set_tag_filter"; readonly tag: string | null }
  | {
      readonly type: "set_follow";
      readonly source_id: string;
      readonly artist_id: string;
      readonly following: boolean;
    }
  | { readonly type: "close_artist" };

export interface RustAccountLibraryState {
  readonly kept_keys: readonly string[];
  readonly bookmarked_ids: readonly string[];
  readonly muted_tags: readonly string[];
  readonly muted_pixiv_user_ids: readonly string[];
  readonly muted_pixiv_work_ids: readonly string[];
  readonly muted_external_keys: readonly string[];
}

export type RustLibraryGuardEvent =
  | { readonly type: "set_kept"; readonly key: string; readonly kept: boolean }
  | {
      readonly type: "set_bookmarked";
      readonly artwork_id: string;
      readonly bookmarked: boolean;
    }
  | { readonly type: "add_muted_tag"; readonly tag: string }
  | { readonly type: "remove_muted_tag"; readonly tag: string }
  | { readonly type: "add_muted_pixiv_user"; readonly user_id: string }
  | { readonly type: "remove_muted_pixiv_user"; readonly user_id: string }
  | { readonly type: "add_muted_pixiv_work"; readonly work_id: string }
  | { readonly type: "remove_muted_pixiv_work"; readonly work_id: string }
  | {
      readonly type: "add_muted_external_work";
      readonly source: string;
      readonly work_id: string;
    }
  | {
      readonly type: "remove_muted_external_work";
      readonly source: string;
      readonly work_id: string;
    }
  | {
      readonly type: "hydrate_account_library";
      readonly account_id: string;
      readonly state: RustAccountLibraryState;
    };

// ---------------------------------------------------------------------------
// Thin Rust-First domain adapters (zero mutable TS state)
// ---------------------------------------------------------------------------

export function createVenireDomainAdapters(bridge: VenireStateBridge) {
  const sendLibraryGuard = (payload: RustLibraryGuardEvent): VenireDispatchResult =>
    bridge.dispatch({
      domain: "library_guard",
      payload: payload as unknown as {
        readonly type: "set_bookmarked";
        readonly artwork_id: string;
        readonly bookmarked: boolean;
      },
    });

  const sendDownload = (payload: RustDownloadEvent): VenireDispatchResult =>
    bridge.dispatch({
      domain: "download",
      payload: payload as unknown as Record<string, unknown>,
    });

  const sendNovelProgress = (payload: RustNovelProgressEvent): VenireDispatchResult =>
    bridge.dispatch({
      domain: "novel_progress",
      payload: payload as unknown as Record<string, unknown>,
    });

  const sendArtistWorkspace = (payload: RustArtistWorkspaceEvent): VenireDispatchResult =>
    bridge.dispatch({
      domain: "artist_workspace",
      payload: payload as unknown as Record<string, unknown>,
    });

  /** Reads authoritative `ArtistWorkspaceView` from Rust `VenireViewModel`. */
  const artistWorkspaceView = (): RustArtistWorkspaceView => {
    const raw = bridge.snapshot().data.artist_workspace as unknown as Partial<RustArtistWorkspaceView>;
    return {
      active: raw?.active ?? null,
      followed_artist_keys: Array.isArray(raw?.followed_artist_keys)
        ? raw.followed_artist_keys
        : [],
      recent_artist_keys: Array.isArray(raw?.recent_artist_keys)
        ? raw.recent_artist_keys
        : [],
    };
  };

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
      view: artistWorkspaceView,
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
