import { queryRossi, type RossiQuery } from "./rossiQueryClient";
import type {
  VenireEvent, AccountProfile as VenireAccountProfile, SyncStatus as VenireSyncStatus,
  StateCommand as VenireStateCommand,
} from "./stateContracts/inputs";
import type {
  Revisioned as RevisionedVenireViewModel, VenireViewModel as VenireViewModelProjection,
  HostOperation, DeltaResult, DispatchResult as VenireDispatchResult,
  SubscribeResult as VenireSubscribeResult, ExecuteResult as VenireExecuteResult,
} from "./stateContracts/outputs";
import { EMPTY_VENIRE_VIEW_MODEL } from "./stateContracts/initial";

export { EMPTY_VENIRE_VIEW_MODEL };
export type {
  VenireAccountProfile, VenireSyncStatus, VenireStateCommand, RevisionedVenireViewModel,
  VenireViewModelProjection, VenireDispatchResult, VenireSubscribeResult, VenireExecuteResult,
};
export type {
  AccountSyncView as VenireAccountSyncView, LibraryGuardView as VenireLibraryGuardView,
  DownloadSummary as VenireDownloadSummaryView, DownloadTask as VenireDownloadTaskView,
  DownloadQueueView as VenireDownloadQueueSnapshot, NovelProgressEntry as VenireNovelProgressEntryView,
  NovelProgressView as VenireNovelProgressView, ArtistWorkspaceView as VenireArtistWorkspaceView,
  XWorkspaceView as VenireXWorkspaceView,
} from "./stateContracts/outputs";

// Crux delivers these callbacks internally. Exclude them from the typed shell API.
type SyncEvent = Extract<VenireEvent, { domain: "rossi_sync_config" }>;
export type VenireStateEvent = Exclude<VenireEvent, {
  domain: "host_ack" | "opaque_surface_resolved" | "shell_bridge_ack" | SyncEvent["domain"];
}> | {
  readonly domain: SyncEvent["domain"];
  readonly payload: Exclude<SyncEvent["payload"], { op: "finish_cloud_sync" | "finish_backup" }>;
};

interface Signals {
  signal<T>(value: T): { (): T; set(next: T): void; update(fn: (prev: T) => T): void };
  batch<T>(fn: () => T): T;
}

export interface StateFacadePort {
  dispatch(eventJson: string): string;
  subscribe(sinceRevision: number): string;
  subscribeDelta?(cursor: string): string;
  getDomain?(key: string): string;
  getViewModel(): string;
  execute(commandJson: string): Promise<string>;
  runRossiCloudSync?(mode: string): Promise<string>;
  rossiQuery?(requestJson: string): string;
}

function parseJsonSafe<T>(raw: string): T | null {
  if (typeof raw !== "string" || raw.trim().length === 0) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}


function validFrame(value: RevisionedVenireViewModel | null): value is RevisionedVenireViewModel {
  return !!value && Number.isInteger(value.revision) && value.revision >= 0 &&
    !!value.data && typeof value.data === "object" && !Array.isArray(value.data);
}

export function createStateClient(facade: StateFacadePort, { signal, batch }: Signals) {
  let current = EMPTY_VENIRE_VIEW_MODEL;
  let syncedRevision = -1;
  let deltaCursor = "";
  const snapshot = signal(current);
  const lastEffects = signal<readonly HostOperation[]>([]);
  const lastError = signal<string | null>(null);
  const available = signal(true);
  const updateCount = signal(0);

  // Only the fields consumed via selectors need signals. Never read a tracked
  // snapshot during dispatch. A patch preserves every untouched reference.
  type Domain = keyof VenireViewModelProjection;
  const subscriptions = new Map<Domain, { (): number; set(n: number): void }>();
  function domain<K extends Domain>(key: K): VenireViewModelProjection[K] {
    let version = subscriptions.get(key);
    if (!version) {
      version = signal(0);
      subscriptions.set(key, version);
    }
    version();
    return current.data[key];
  }
  function select<K extends Domain>(key: K) {
    return () => domain(key);
  }
  const accountSync = select("account_sync");
  const libraryGuard = select("library_guard");
  const downloads = select("downloads");
  const novelProgress = select("novel_progress");
  const artistWorkspace = select("artist_workspace");
  const xWorkspace = select("x_workspace");

  let publication = 0;
  function applySnapshot(next: RevisionedVenireViewModel, cursor = ""): VenireSubscribeResult {
    batch(() => {
      const previous = current;
      current = next;
      publication++;
      for (const [key, version] of subscriptions) {
        if (next.data[key] !== previous.data[key]) version.set(publication);
      }
      syncedRevision = next.revision;
      deltaCursor = cursor;
      available.set(true);
      snapshot.set(next);
      updateCount.update(c => c + 1);
    });
    return { revision: next.revision, changed: true, view_model: next };
  }

  const unchanged = () => ({ revision: current.revision, changed: false });

  function readFull(): VenireSubscribeResult {
    const next = parseJsonSafe<RevisionedVenireViewModel>(facade.getViewModel());
    if (validFrame(next)) return applySnapshot(next);
    lastError.set("invalid_view_model_json");
    return unchanged();
  }

  function sync(force = false): VenireSubscribeResult {
    try {
      if (typeof facade.subscribeDelta === "function") {
        const cursor = force ? "" : deltaCursor;
        let result: DeltaResult | null;
        try {
          result = parseJsonSafe<DeltaResult>(facade.subscribeDelta(cursor));
        } catch {
          // An older host may expose a method stub without implementing it.
          return readFull();
        }
        if (result?.cursor && typeof result.cursor === "string") {
          if (result.kind === "snapshot" && validFrame(result.snapshot)) {
            return applySnapshot(result.snapshot, result.cursor);
          }
          if (cursor && result.kind === "unchanged" && result.cursor === cursor &&
              result.revision === current.revision) {
            available.set(true);
            return unchanged();
          }
          if (cursor && result.kind === "delta" && result.cursor !== cursor &&
              Number.isInteger(result.revision) && result.revision >= current.revision &&
              result.data && typeof result.data === "object" && !Array.isArray(result.data)) {
            const keys = Object.keys(result.data) as Array<keyof VenireViewModelProjection>;
            if (keys.length && keys.every(key =>
              Object.prototype.hasOwnProperty.call(EMPTY_VENIRE_VIEW_MODEL.data, key) &&
              (result.data[key] !== null || EMPTY_VENIRE_VIEW_MODEL.data[key] === null))) {
              return applySnapshot({
                revision: result.revision, data: { ...current.data, ...result.data },
              }, result.cursor);
            }
          }
        }
        // Unknown or incomplete patch. A full read clears the delta cursor.
        return readFull();
      }
      if (force || syncedRevision < 0) return readFull();
      const sub = parseJsonSafe<VenireSubscribeResult>(facade.subscribe(Math.min(syncedRevision, 0xffffffff)));
      if (!sub || sub.revision < syncedRevision || (sub.changed && !validFrame(sub.view_model ?? null))) {
        return readFull();
      }
      available.set(true);
      if (sub.changed && sub.view_model) return applySnapshot(sub.view_model);
      return sub;
    } catch (error) {
      available.set(false);
      lastError.set(error instanceof Error ? error.message : String(error));
      return unchanged();
    }
  }

  function hydrate(): RevisionedVenireViewModel {
    lastError.set(null);
    sync(true);
    return current;
  }

  const dispatch = (event: VenireStateEvent): VenireDispatchResult => {
    try {
      const res = parseJsonSafe<VenireDispatchResult>(facade.dispatch(JSON.stringify(event)));
      if (!res) {
        const fallback: VenireDispatchResult = {
          ok: false,
          changed: false,
          revision: current.revision,
          error: "invalid_dispatch_response",
        };
        lastError.set(fallback.error ?? null);
        return fallback;
      }
      available.set(true);
      lastEffects.set(Array.isArray(res.effects) ? res.effects : []);
      lastError.set(res.ok ? null : (res.error ?? "dispatch_failed"));
      if (res.changed || res.revision !== syncedRevision) {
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
        revision: current.revision,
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
          revision: current.revision,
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
        revision: current.revision,
        error: msg,
      };
    }
  };


  const revision = () => snapshot().revision;
  const activeAccountId = () => accountSync().active_account_id;
  const syncStatus = () => accountSync().sync_status;
  const bookmarkedIds = () => libraryGuard().bookmarked_ids;
  const keptIds = () => libraryGuard().kept_keys;
  const mutedTags = () => libraryGuard().muted_tags;
  const followedArtistKeys = () => artistWorkspace().followed_artist_keys;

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

  type XWorkspacePayload = Extract<VenireEvent, { domain: "x_workspace" }>["payload"];
  const dispatchXWorkspace = (payload: XWorkspacePayload) =>
    dispatch({ domain: "x_workspace", payload });

  const rossiQuery = <Q extends RossiQuery>(request: Q) => queryRossi(facade, request);

  const resetForTest = () => execute({ kind: "reset_for_test" });

  return {
    snapshot: () => snapshot(),
    domain,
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
    xWorkspace,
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
    dispatchXWorkspace,
    resetForTest,
  };
}

export type VenireStateBridge = ReturnType<typeof createStateClient>;
