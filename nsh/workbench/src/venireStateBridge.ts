/**
 * Thin NSH subscription bridge over `venire-state-nshm` (`NSH-44`, ADR-0028).
 *
 * Architectural boundaries:
 * - Single source of truth: ALL domain state transitions, validation, account
 *   isolation, and monotonic `revision` live in `core/venire_state_core` (Crux 0.20).
 * - Zero parallel business state in TS: this module holds only the latest
 *   lightweight `Revisioned<VenireViewModel>` projection and updates its signal
 *   incrementally only when `StateFacade.subscribe(lastRevision)` reports `changed`.
 * - UI transients (hover, popover, scroll, animation progress, draft input)
 *   must NEVER be passed through this bridge.
 */

import { signal } from "nsh";
import { StateFacade } from "venire-state-nshm";
import { registerRossiStateFacade } from "./rossiCruxBridge";
import { registerFeedDensityStateFacade } from "./feedDensityCruxBridge";
import {
  registerRpcCacheSessionClearer,
  registerRpcCacheStateFacade,
} from "./rpcCacheCruxBridge";
import { clearDiscoverWidgetSessionCache } from "./discoverWidgetSources";

registerRossiStateFacade(StateFacade as unknown as StateFacadePort);
registerFeedDensityStateFacade(StateFacade as unknown as StateFacadePort);
registerRpcCacheStateFacade(StateFacade as unknown as StateFacadePort);
registerRpcCacheSessionClearer(clearDiscoverWidgetSessionCache);

export interface StateFacadePort {
  dispatch(eventJson: string): string;
  subscribe(sinceRevision: number): string;
  getViewModel(): string;
  execute(commandJson: string): Promise<string>;
  rossiQuery?(requestJson: string): string;
}

export interface VenireAccountProfile {
  readonly account_id: string;
  readonly display_name: string;
  readonly provider: string;
}

export type VenireSyncStatus =
  | { readonly kind: "idle" }
  | { readonly kind: "syncing"; readonly progress?: number | null }
  | { readonly kind: "succeeded"; readonly synced_at_ms: number }
  | { readonly kind: "failed"; readonly message: string };

export interface VenireAccountSyncView {
  readonly accounts: readonly VenireAccountProfile[];
  readonly active_account_id: string | null;
  readonly sync_status: VenireSyncStatus;
}

export interface VenireLibraryGuardView {
  readonly account_id: string | null;
  readonly bookmarked_count: number;
  readonly bookmarked_ids: readonly string[];
  readonly kept_count: number;
  readonly kept_keys: readonly string[];
  readonly muted_tag_count: number;
  readonly muted_tags: readonly string[];
  readonly muted_pixiv_user_ids: readonly string[];
  readonly muted_pixiv_work_ids: readonly string[];
  readonly muted_external_keys: readonly string[];
}

export interface VenireDownloadSummaryView {
  readonly total: number;
  readonly queued: number;
  readonly running: number;
  readonly paused: number;
  readonly completed: number;
  readonly failed: number;
  readonly cancelled: number;
  readonly overall_progress: number;
}

export interface VenireDownloadTaskView {
  readonly task_id: string;
  readonly source: string;
  readonly title: string;
  readonly target_path: string;
  readonly status: string;
  readonly progress: number;
  readonly bytes_downloaded: number;
  readonly total_bytes?: number | null;
  readonly attempt: number;
  readonly error?: string | null;
}

export interface VenireDownloadQueueSnapshot {
  readonly summary: VenireDownloadSummaryView;
  readonly tasks: readonly VenireDownloadTaskView[];
}

export interface VenireNovelProgressEntryView {
  readonly novel_id: string;
  readonly chapter_index: number;
  readonly char_offset: number;
  readonly total_chars?: number | null;
  readonly progress: number;
  readonly finished: boolean;
}

export interface VenireNovelProgressView {
  readonly last_read_novel_id: string | null;
  readonly total_tracked: number;
  readonly finished_count: number;
  readonly entries: readonly VenireNovelProgressEntryView[];
}

export interface VenireArtistWorkspaceView {
  readonly followed_artist_keys: readonly string[];
  readonly active_artist: unknown | null;
  readonly active_tab: string;
}

export interface VenireViewModelProjection {
  readonly account_sync: VenireAccountSyncView;
  readonly library_guard: VenireLibraryGuardView;
  readonly downloads: VenireDownloadQueueSnapshot;
  readonly novel_progress: VenireNovelProgressView;
  readonly artist_workspace: VenireArtistWorkspaceView;
  readonly last_host_error: string | null;
  readonly active_opaque_surface_handle: number | null;
  readonly last_shell_ack: unknown | null;
  readonly [key: string]: unknown;
}

export interface RevisionedVenireViewModel {
  readonly revision: number;
  readonly data: VenireViewModelProjection;
}

export interface VenireDispatchResult {
  readonly ok: boolean;
  readonly changed: boolean;
  readonly revision: number;
  readonly effects?: readonly Record<string, unknown>[];
  readonly error?: string;
}

export interface VenireSubscribeResult {
  readonly revision: number;
  readonly changed: boolean;
  readonly view_model?: RevisionedVenireViewModel;
}

export interface VenireExecuteResult {
  readonly ok: boolean;
  readonly command: string;
  readonly revision: number;
  readonly effects?: readonly Record<string, unknown>[];
  readonly detail?: string;
  readonly error?: string;
}

export type VenireStateEvent =
  | {
      readonly domain: "account_sync";
      readonly payload:
        | {
            readonly type: "register_account";
            readonly profile: VenireAccountProfile;
            readonly activate: boolean;
          }
        | { readonly type: "switch_account"; readonly account_id: string }
        | { readonly type: "remove_account"; readonly account_id: string }
        | { readonly type: "request_sync" }
        | { readonly type: "update_sync_status"; readonly status: VenireSyncStatus };
    }
  | {
      readonly domain: "library_guard";
      readonly payload:
        | {
            readonly type: "set_bookmarked";
            readonly artwork_id: string;
            readonly bookmarked: boolean;
          }
        | { readonly type: "set_kept"; readonly key: string; readonly kept: boolean }
        | { readonly type: "add_muted_tag"; readonly tag: string }
        | { readonly type: "remove_muted_tag"; readonly tag: string };
    }
  | {
      readonly domain: "download";
      readonly payload: Record<string, unknown>;
    }
  | {
      readonly domain: "novel_progress";
      readonly payload: Record<string, unknown>;
    }
  | {
      readonly domain: "artist_workspace";
      readonly payload:
        | {
            readonly type: "set_follow";
            readonly source_id: string;
            readonly artist_id: string;
            readonly following: boolean;
          }
        | Record<string, unknown>;
    }
  | {
      readonly domain: "feed_density";
      readonly payload: Record<string, unknown>;
    }
  | {
      readonly domain: "rpc_cache";
      readonly payload: Record<string, unknown>;
    }
  | {
      readonly domain:
        | "rossi_policy"
        | "rossi_shelf"
        | "rossi_plugins"
        | "rossi_download"
        | "rossi_reader_session"
        | "rossi_sync_config";
      readonly payload: Record<string, unknown>;
    };

export type VenireStateCommand =
  | { readonly kind: "ping" }
  | { readonly kind: "persist_bookmark"; readonly artwork_id: string; readonly bookmarked: boolean }
  | { readonly kind: "persist_keep"; readonly key: string; readonly kept: boolean }
  | { readonly kind: "sync_account"; readonly account_id: string }
  | { readonly kind: "reset_for_test" };

export const EMPTY_VENIRE_VIEW_MODEL: RevisionedVenireViewModel = {
  revision: 0,
  data: {
    account_sync: {
      accounts: [],
      active_account_id: null,
      sync_status: { kind: "idle" },
    },
    library_guard: {
      account_id: null,
      bookmarked_count: 0,
      bookmarked_ids: [],
      kept_count: 0,
      kept_keys: [],
      muted_tag_count: 0,
      muted_tags: [],
      muted_pixiv_user_ids: [],
      muted_pixiv_work_ids: [],
      muted_external_keys: [],
    },
    downloads: {
      summary: {
        total: 0,
        queued: 0,
        running: 0,
        paused: 0,
        completed: 0,
        failed: 0,
        cancelled: 0,
        overall_progress: 0,
      },
      tasks: [],
    },
    novel_progress: {
      last_read_novel_id: null,
      total_tracked: 0,
      finished_count: 0,
      entries: [],
    },
    artist_workspace: {
      followed_artist_keys: [],
      active_artist: null,
      active_tab: "works",
    },
    last_host_error: null,
    active_opaque_surface_handle: null,
    last_shell_ack: null,
  },
};

function parseJsonSafe<T>(raw: string): T | null {
  if (typeof raw !== "string" || raw.trim().length === 0) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function createVenireStateBridge(facade: StateFacadePort = StateFacade) {
  const snapshot = signal<RevisionedVenireViewModel>(EMPTY_VENIRE_VIEW_MODEL);
  const lastEffects = signal<readonly Record<string, unknown>[]>([]);
  const lastError = signal<string | null>(null);
  const available = signal(true);
  const updateCount = signal(0);
  let syncedRevision = -1;

  const applySnapshot = (next: RevisionedVenireViewModel) => {
    if (!next || typeof next.revision !== "number" || !next.data) return;
    syncedRevision = next.revision;
    snapshot.set(next);
    updateCount.update((c) => c + 1);
  };

  const hydrate = (): RevisionedVenireViewModel => {
    try {
      const parsed = parseJsonSafe<RevisionedVenireViewModel>(facade.getViewModel());
      if (parsed && typeof parsed.revision === "number" && parsed.data) {
        available.set(true);
        lastError.set(null);
        applySnapshot(parsed);
        return parsed;
      }
      lastError.set("invalid_view_model_json");
    } catch (err) {
      available.set(false);
      lastError.set(err instanceof Error ? err.message : String(err));
    }
    return snapshot();
  };

  const sync = (): VenireSubscribeResult => {
    const cursor = syncedRevision < 0 ? 0 : Math.min(syncedRevision, 0xffffffff);
    try {
      const sub = parseJsonSafe<VenireSubscribeResult>(facade.subscribe(cursor));
      if (!sub) {
        return { revision: snapshot().revision, changed: false };
      }
      available.set(true);
      if (sub.changed && sub.view_model) {
        applySnapshot(sub.view_model);
      } else if (syncedRevision < 0) {
        hydrate();
      }
      return sub;
    } catch (err) {
      available.set(false);
      lastError.set(err instanceof Error ? err.message : String(err));
      return { revision: snapshot().revision, changed: false };
    }
  };

  const dispatch = (event: VenireStateEvent): VenireDispatchResult => {
    try {
      const res = parseJsonSafe<VenireDispatchResult>(facade.dispatch(JSON.stringify(event)));
      if (!res) {
        const fallback: VenireDispatchResult = {
          ok: false,
          changed: false,
          revision: snapshot().revision,
          error: "invalid_dispatch_response",
        };
        lastError.set(fallback.error ?? null);
        return fallback;
      }
      available.set(true);
      lastEffects.set(Array.isArray(res.effects) ? res.effects : []);
      lastError.set(res.ok ? null : (res.error ?? "dispatch_failed"));
      if (res.changed || syncedRevision < 0) {
        sync();
      }
      return res;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      available.set(false);
      lastError.set(msg);
      return {
        ok: false,
        changed: false,
        revision: snapshot().revision,
        error: msg,
      };
    }
  };

  const execute = async (command: VenireStateCommand): Promise<VenireExecuteResult> => {
    try {
      const res = parseJsonSafe<VenireExecuteResult>(
        await facade.execute(JSON.stringify(command)),
      );
      if (!res) {
        const fallback: VenireExecuteResult = {
          ok: false,
          command: command.kind,
          revision: snapshot().revision,
          error: "invalid_execute_response",
        };
        lastError.set(fallback.error ?? null);
        return fallback;
      }
      available.set(true);
      lastEffects.set(Array.isArray(res.effects) ? res.effects : []);
      lastError.set(res.ok ? null : (res.error ?? "execute_failed"));
      if (command.kind === "reset_for_test") {
        syncedRevision = -1;
        hydrate();
      } else {
        sync();
      }
      return res;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      available.set(false);
      lastError.set(msg);
      return {
        ok: false,
        command: command.kind,
        revision: snapshot().revision,
        error: msg,
      };
    }
  };

  // Lightweight read-only domain projections (never parallel mutable TS state)
  const revision = () => snapshot().revision;
  const accountSync = () => snapshot().data.account_sync;
  const activeAccountId = () => snapshot().data.account_sync.active_account_id;
  const syncStatus = () => snapshot().data.account_sync.sync_status;
  const libraryGuard = () => snapshot().data.library_guard;
  const bookmarkedIds = () => snapshot().data.library_guard.bookmarked_ids;
  const keptIds = () => snapshot().data.library_guard.kept_keys;
  const mutedTags = () => snapshot().data.library_guard.muted_tags;
  const downloads = () => snapshot().data.downloads;
  const novelProgress = () => snapshot().data.novel_progress;
  const artistWorkspace = () => snapshot().data.artist_workspace;
  const followedArtistKeys = () => snapshot().data.artist_workspace.followed_artist_keys;

  // Ergonomic thin event dispatchers (zero business logic in TS)
  const registerAccount = (profile: VenireAccountProfile, activate = true) =>
    dispatch({
      domain: "account_sync",
      payload: { type: "register_account", profile, activate },
    });

  const switchAccount = (accountId: string) =>
    dispatch({
      domain: "account_sync",
      payload: { type: "switch_account", account_id: accountId },
    });

  const removeAccount = (accountId: string) =>
    dispatch({
      domain: "account_sync",
      payload: { type: "remove_account", account_id: accountId },
    });

  const setBookmarked = (artworkId: string, bookmarked: boolean) =>
    dispatch({
      domain: "library_guard",
      payload: { type: "set_bookmarked", artwork_id: artworkId, bookmarked },
    });

  const setKept = (key: string, kept: boolean) =>
    dispatch({
      domain: "library_guard",
      payload: { type: "set_kept", key, kept },
    });

  const addMutedTag = (tag: string) =>
    dispatch({
      domain: "library_guard",
      payload: { type: "add_muted_tag", tag },
    });

  const removeMutedTag = (tag: string) =>
    dispatch({
      domain: "library_guard",
      payload: { type: "remove_muted_tag", tag },
    });

  const setArtistFollow = (sourceId: string, artistId: string, following: boolean) =>
    dispatch({
      domain: "artist_workspace",
      payload: { type: "set_follow", source_id: sourceId, artist_id: artistId, following },
    });

  const rossiQuery = <T = unknown>(request: Record<string, unknown>): T | null => {
    if (!facade.rossiQuery) return null;
    try {
      const parsed = parseJsonSafe<T & { error?: string }>(facade.rossiQuery(JSON.stringify(request)));
      if (!parsed || (typeof parsed === "object" && "error" in parsed && typeof parsed.error === "string")) {
        return null;
      }
      return parsed as T;
    } catch {
      return null;
    }
  };

  const resetForTest = () => execute({ kind: "reset_for_test" });

  return {
    snapshot,
    revision,
    available,
    updateCount,
    lastEffects,
    lastError,
    accountSync,
    activeAccountId,
    syncStatus,
    libraryGuard,
    bookmarkedIds,
    keptIds,
    mutedTags,
    downloads,
    novelProgress,
    artistWorkspace,
    followedArtistKeys,
    hydrate,
    sync,
    dispatch,
    execute,
    rossiQuery,
    registerAccount,
    switchAccount,
    removeAccount,
    setBookmarked,
    setKept,
    addMutedTag,
    removeMutedTag,
    setArtistFollow,
    resetForTest,
  };
}

export type VenireStateBridge = ReturnType<typeof createVenireStateBridge>;
