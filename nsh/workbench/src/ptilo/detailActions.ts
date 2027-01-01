import { StateFacade } from "venire-state-nshm";
import type { LivePtiloArtwork } from "../ptiloBackend";

type WorkInfo = Pick<LivePtiloArtwork,"id"> & Partial<Pick<LivePtiloArtwork,
  "title" | "authorId" | "artistName" | "previewUrl" | "pageCount" | "width" | "height">>;
type WorkAction = "bookmark" | "keep" | "follow" | "later";
type Action = WorkAction | "download" | "comment";
type Rpc = { method: string; params: Record<string, unknown> };
type Read = Rpc & { scope: number; since: number; key?: string };
export type ActionPatch = { action: Action; key: string; selected: boolean; subjectKey?: string };
type Output = Partial<ActionPatch> & {
  scope?: number; bookmarkTarget?: string; unsupported?: boolean; ticket?: number; rpc?: Rpc; ok?: boolean;
  rollback?: ActionPatch[]; patches?: ActionPatch[]; reads?: Read[];
  watchLaterIds?: string[]; followedArtists?: string[]; pendingDownload?: boolean; pendingComment?:boolean;
};
type Summary = Pick<LivePtiloArtwork, "id" | "authorId" | "artistName"> &
  Partial<Pick<LivePtiloArtwork, "isBookmarked" | "authorFollowed">>;
type Sink = {
  accountId: number;
  rpc: (method: string, params: Record<string, unknown>) => Promise<unknown>;
  verify: () => Promise<boolean>;
  apply: (patch: ActionPatch) => void;
  follow: (names: readonly string[]) => void;
  later: (ids: readonly string[]) => void;
  failed: () => void;
  bookmarked: (key: string) => boolean;
  bookmarkPrefs: () => {privateStar:boolean; allowUnbookmark:boolean};
  refreshKeep: (subjectKey: string) => Promise<void>;
};
type Observer = {
  work: LivePtiloArtwork;
  start: (action: Action) => void;
  end: (action: Action, ok: boolean) => void;
  reset: () => void;
};

// Only mounted UI listeners and the current transport binding are retained.
// Decisions, duplicate suppression, read barriers and receipts belong to Crux.
export function createDetailActions(send: (raw: string) => string) {
  const observers = new Set<Observer>();
  let binding: (Sink & {scope: number}) | undefined;
  const dispatch = (event: Record<string, unknown>): Output | null => {
    const result = JSON.parse(send(JSON.stringify(event)));
    if (result.error) throw Error(result.error);
    return result.output;
  };

  function apply(out: Output | null, sink: Sink) {
    if (!out) return;
    if ((out.action === "bookmark" || out.action === "keep" || out.action === "follow") &&
        out.key && typeof out.selected === "boolean") sink.apply(out as ActionPatch);
    for (const patch of out.patches ?? []) sink.apply(patch);
    if (out.followedArtists) sink.follow(out.followedArtists);
    if (out.watchLaterIds) sink.later(out.watchLaterIds);
  }

  function read(plans: Read[] | undefined, sink: Sink) {
    for (const { scope, since, key, method, params } of plans ?? []) {
      void sink.rpc(method, params).then(reply => {
        if (binding !== sink) return;
        // The Keep list includes associated emoji and timestamps. Only its
        // identity columns cross back into Crux, in bounded batches.
        if (method === "keep.list") {
          const items = (reply as {items?: {canonicalKey:string; accountId:number}[]})?.items;
          if (!Array.isArray(items)) throw Error("invalid_keep_list");
          for (let i = 0; i < items.length; i += 128) {
            const chunk = items.slice(i, i + 128).map(({canonicalKey, accountId}) => ({canonicalKey, accountId}));
            apply(dispatch({op:"hydrate", scope, since, method, reply:chunk}), sink);
          }
        } else {
          if (method === "watch_later.list") {
            if (!Array.isArray(reply)) throw Error("invalid_later_list");
            // Do not pass titles, cover URLs or author names back to Crux.
            reply = reply.map(({accountId, workId, workType}) => ({accountId, workId, workType}));
          }
          apply(dispatch({op:"hydrate", scope, since, method, key, reply}), sink);
        }
      }).catch(() => { if (binding === sink) sink.failed(); });
    }
  }

  function bind(sink?: Sink) {
    const previous = binding;
    const out = dispatch({op:"bind_account", account_id:sink?.accountId ?? 0});
    if (!out?.scope) throw Error("missing_detail_scope");
    binding = undefined;
    // Roll back against the *old* LibraryGuard before switching its account.
    for (const patch of out.rollback ?? []) previous?.apply(patch);
    if (previous) for (const listener of observers) listener.reset();
    if (!sink) return;
    const current = {...sink, scope:out.scope};
    binding = current;
    read(out.reads, current);
    if (!previous) {
      for (const observer of observers) read(dispatch({op:"read", work:work(observer.work,current)})?.reads,current);
    }
    return {
      active: () => binding === current,
      dispose: () => { if (binding === current) bind(); },
      autoBookmark: (subject:string) => {
        if (binding !== current) return;
        const key = dispatch({op:"reaction",scope:current.scope,subject,selected:true,action:"bookmark"})?.bookmarkTarget;
        if (!key) return;
        const art = [...observers].find(o => o.work.id === key)?.work;
        // A persisted reaction can finish after its originating view closes.
        void run("bookmark",art ?? {id:key},current.bookmarked(key),undefined,true);
      },
      reaction: (subject: string, selected: boolean) => {
        if (binding !== current) return;
        apply(dispatch({op:"reaction", scope:current.scope, subject, selected, action:"keep"}), current);
      },
    };
  }

  function hints(items: readonly Summary[]) {
    const sink = binding;
    if (!sink) return;
    for (let i = 0; i < items.length; i += 128) {
      const hints = items.slice(i, i+128).map(art => ({
        id:art.id, authorId:art.authorId || 0, artistName:art.artistName || "",
        bookmarked:art.isBookmarked, followed:art.authorFollowed,
      }));
      apply(dispatch({op:"hints", scope:sink.scope, hints}), sink);
    }
  }

  function work(art: WorkInfo, sink: Sink & {scope: number}) {
    return {
      id:art.id, accountId:sink.accountId, scope:sink.scope, authorId:art.authorId || 0,
      artistName:art.artistName || "", title:art.title || "", previewUrl:art.previewUrl || "",
      width:art.width || 0, height:art.height || 0, pageCount:art.pageCount || 1,
    };
  }

  function observe(listener: Observer) {
    observers.add(listener);
    const sink = binding;
    if (sink) {
      try {
        hints([listener.work]);
        const out = dispatch({op:"read", work:work(listener.work,sink)});
        if (out?.pendingDownload) listener.start("download");
        if (out?.pendingComment) listener.start("comment");
        read(out?.reads, sink);
      } catch { listener.end("keep",false); }
    }
    return () => { observers.delete(listener); };
  }

  async function run<T extends WorkInfo>(action: Action, art: T, selected: boolean,
    download?: (art: T) => Promise<void>, automatic = false, comment?:string) {
    const sink = binding;
    const targets = [...observers].filter(o => o.work.id === art.id);
    const notify = (ok: boolean) => {
      let delivered = false;
      for (const o of targets) {
        if (!observers.has(o)) continue;
        o.end(action,ok);
        delivered = true;
      }
      // A new mount may have subscribed to a pending download after it began.
      if (action === "download" || action === "comment") {
        for (const o of observers) {
          if (o.work.id === art.id && !targets.includes(o)) o.end(action,ok);
        }
      }
      if (!ok && !delivered && targets.length === 0) sink?.failed();
    };
    let intent: Output | null;
    try {
      if (action === "download") {
        intent = dispatch({op:"toggle", action, scope:sink?.scope, selected:false, key:art.id});
      } else {
        if (!sink) return notify(false);
        const prefs = action === "bookmark" ? sink.bookmarkPrefs() : {};
        intent = dispatch({op:"work", action, selected, work:{...work(art,sink),...prefs,automatic,comment}});
      }
    } catch { return notify(false); }
    if (!intent) return; // duplicate or retired scope
    if (!intent.ticket || intent.unsupported) return notify(false);
    const ticket = intent.ticket;
    let reply: unknown;
    let ok = false;
    try {
      for (const o of targets) o.start(action);
      if (sink) {
        apply(intent,sink);
        if (!await sink.verify() || binding !== sink) throw Error("account_changed");
      }
      if (download) await download(art);
      else if (intent.rpc && sink) reply = await sink.rpc(intent.rpc.method, intent.rpc.params);
      else throw Error("missing_detail_operation");
      ok = true;
    } catch { /* Finish drives both rollback and the visible failure. */ }
    if (binding !== sink) return;
    try {
      const result = dispatch({op:"finish", ticket, ok, reply});
      if (!result) return;
      if (sink) {
        apply(result,sink);
        read(result.reads,sink);
        if (result.ok && result.subjectKey) {
          void sink.refreshKeep(result.subjectKey).catch(() => { if (binding === sink) sink.failed(); });
        }
      }
      notify(result.ok === true);
      return result.ok === true;
    } catch { notify(false); }
  }

  const postComment = async (art:LivePtiloArtwork,text:string) =>
    (await run("comment",art,false,undefined,false,text)) === true;
  return {bind, hints, observe, run, postComment, currentScope: () => binding?.scope};
}

// Both AppBubblePages and the main inspector share the app's native Runtime.
export const detailActions = createDetailActions(raw => StateFacade.detailPanel(raw));
