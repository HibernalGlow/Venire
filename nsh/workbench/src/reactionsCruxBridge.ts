/**
 * Thin Crux (ADR-0028) bridge for Emoji Reactions, Radial Wheel, Rating,
 * Keep ("暂存") Linkage, and Custom Wheel Settings.
 *
 * - Single source of truth: ALL state transitions, validation, Keep linkage,
 *   custom emoji CRUD, priority reorder, wheel geometry, and hit-testing run
 *   in Rust `core/venire_state_core` exposed via `StateFacade.reactions(...)`.
 * - Zero parallel business state in TS: holds only a reactive projection signal
 *   bumped by Crux `revision`.
 * - Bridges Crux `HostOperation` persistence effects to `FreyaSharedStore`
 *   (settings) and `ptiloBackend` (`reactions.*` RPCs) asynchronously.
 */

import { computed, effect, signal, untracked } from "nsh";
import { autoBookmarkKey, reactionPreferenceWriter, wheelKey } from "./reactionPreferences";
import {
  EMPTY_REACTIONS_VIEW,
  type ReactionController,
  type ReactionEmoji,
  type ReactionSubject,
  type ReactionWheelConfig,
  type ReactionsView,
  type SubjectReactionState,
  type UpsertCustomEmojiInput,
  type WheelGeometryPatch,
  type WheelHitResult,
  type WheelLayout,
  type WheelLayoutInput,
  type WheelOptionKey,
  type WheelPoint,
} from "../../packages/venire-ui/src/components/reactions/types";
import type { FreyaSharedStore } from "./freyaSharedStore";

export interface ReactionsFacadePort {
  reactions(requestJson: string): string;
}

export type ReactionsRpcDispatcher = (
  method: string,
  params: Record<string, unknown>,
) => Promise<unknown>;

let registeredReactionsFacade: ReactionsFacadePort | null = null;
let registeredRpcDispatcher: ReactionsRpcDispatcher | null = null;

export function registerReactionsStateFacade(
  facade: ReactionsFacadePort | null,
  rpcDispatcher?: ReactionsRpcDispatcher | null,
): void {
  registeredReactionsFacade = facade;
  if (rpcDispatcher !== undefined) registeredRpcDispatcher = rpcDispatcher;
  if (facade) sharedReactionsBridge.refreshView();
}

function resolveReactionsFacade(explicit?: ReactionsFacadePort): ReactionsFacadePort | null {
  if (explicit) return explicit;
  if (registeredReactionsFacade) return registeredReactionsFacade;
  const globalFacade = (globalThis as Record<string, unknown>).__VENIRE_STATE_FACADE__ as
    | Partial<ReactionsFacadePort>
    | undefined;
  if (globalFacade && typeof globalFacade.reactions === "function") {
    return globalFacade as ReactionsFacadePort;
  }
  return null;
}

interface ReactionsFacadeResponse {
  readonly ok: boolean;
  readonly artworkKey?: string;
  readonly sources?: readonly string[];
  readonly ids?: readonly string[];
  readonly changed?: boolean;
  readonly revision?: number;
  readonly view?: ReactionsView;
  readonly state?: SubjectReactionState | null;
  readonly layout?: WheelLayout;
  readonly hit?: WheelHitResult;
  readonly effects?: readonly Record<string, unknown>[];
  readonly error?: string;
}

function parseSafe<T>(raw: string): T | null {
  if (typeof raw !== "string" || raw.trim().length === 0) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export interface ReactionsCruxBridgeOptions {
  readonly facade?: ReactionsFacadePort;
  readonly rpcDispatcher?: ReactionsRpcDispatcher;
  readonly onHostEffect?: (effect: Record<string, unknown>) => void;
  readonly enableBackendRpc?: boolean;
}

export function createReactionsCruxBridge(options: ReactionsCruxBridgeOptions = {}) {
  const enableBackendRpc = options.enableBackendRpc ?? true;
  const dispatchRpc = (method: string, params: Record<string, unknown>): Promise<unknown> => {
    const fn = options.rpcDispatcher ?? registeredRpcDispatcher;
    if (!fn) return Promise.reject(new Error("reactions_rpc_unavailable"));
    return fn(method, params);
  };

  const viewSignal = signal<ReactionsView>(EMPTY_REACTIONS_VIEW);
  const revisionSignal = signal<number>(0);
  const lastError = signal<string | null>(null);
  const failedRequest = signal<string | null>(null);
  const subjectError = (subject:ReactionSubject,key:string) => {
    const failed = failedRequest();
    return failed === null || failed === "catalog" || failed === subject + ":" + key ? lastError() : null;
  };
  const lastEffects = signal<readonly Record<string, unknown>[]>([]);
  let boundStore: FreyaSharedStore | null = null;
  let savePreference: ReturnType<typeof reactionPreferenceWriter> | undefined;
  let onErrorSink: ((msg: string) => void) | null = null;

  const callFacade = (payload: Record<string, unknown>): ReactionsFacadeResponse | null => {
    const facade = resolveReactionsFacade(options.facade);
    if (!facade) {
      lastError.set("reactions_facade_unavailable");
      return null;
    }
    try {
      const raw = facade.reactions(JSON.stringify(payload));
      const parsed = parseSafe<ReactionsFacadeResponse>(raw);
      if (!parsed) {
        lastError.set("invalid_reactions_facade_response");
        return null;
      }
      if (!parsed.ok) {
        lastError.set(parsed.error ?? "reactions_facade_error");
        if (parsed.error && onErrorSink) onErrorSink(parsed.error);
      } else if (payload.op === "dispatch") {
        lastError.set(null);
      }
      if (parsed.view) viewSignal.set(parsed.view);
      if (typeof parsed.revision === "number") revisionSignal.set(parsed.revision);
      return parsed;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      lastError.set(msg);
      return null;
    }
  };

  const account = signal(0);
  let epoch = 0;
  let onKeep: ((key: string, kept: boolean) => void) | undefined;
  let onBookmark: ((key: string) => void) | undefined;
  const report = (error: unknown, key:string|null = null) => {
    failedRequest.set(key);
    const message = String(error);
    lastError.set(message);
    onErrorSink?.(message);
  };
  const artworkKey = (id: string) => callFacade({op: "artwork_key", id})?.artworkKey ?? "";
  // RPCs for one subject must reach the database in click order. Only the
  // newest response may overwrite that subject's optimistic Crux projection.
  const queues = new Map<string, Promise<void>>();
  const enqueue = (key: string, run: (current: () => boolean, accountId: number) => Promise<void>) => {
    const session = epoch, accountId = untracked(account);
    const next: Promise<void> = (queues.get(key) ?? Promise.resolve()).then(async () => {
      if (session !== epoch) return;
      try { await run(() => session === epoch && queues.get(key) === next, accountId); }
      catch (e) { if (session === epoch && queues.get(key) === next) report(e,key); }
      finally { if (queues.get(key) === next) queues.delete(key); }
    });
    queues.set(key, next);
    return next;
  };
  const readSubject = async (subject: ReactionSubject, subjectKey: string, accountId: number,
    current: () => boolean) => {
    const res = await dispatchRpc("reactions.get", {subjectType: subject, subjectKey, accountId}) as SubjectReactionState;
    if (!current()) return;
    if (!Array.isArray(res?.emojiIds) || typeof res.isKept !== "boolean") throw Error("invalid_reaction_state");
    const snap = dispatchEvent({type: "hydrate_subject_state", state: {...res, subject, subjectKey}});
    if (snap?.ok && subject === "artwork") onKeep?.(subjectKey, res.isKept);
  };
  const persist = (eff: Record<string, unknown>, undo?: ReactionsView["lastUndo"]) => {
    const isUndo = eff.op === "undo_reaction";
    const subject = (isUndo ? undo?.subject : eff.subject) as ReactionSubject;
    const key = String((isUndo ? undo?.subjectKey : eff.subject_key) ?? "");
    if (!key) return;
    const token = !isUndo ? undo?.token : undefined;
    const session = epoch;
    const ack = (failed: boolean, undoToken?: string) => {
      if (session === epoch && token) dispatchEvent({type:"acknowledge_mutation",
        local_token:token, undo_token:undoToken ?? null, failed});
    };
    void enqueue(subject + ":" + key, async (current, accountId) => {
      const address = {subjectType: subject, subjectKey: key, accountId};
      const toggle = eff.op === "persist_reaction_toggle";
      let result: {undoToken?: string; restored?: boolean; active?: boolean; isKept?: boolean};
      try {
        result = await (isUndo ? dispatchRpc("reactions.undo", {undoToken: eff.token})
          : toggle ? dispatchRpc("reactions.toggle", {...address, emojiId: eff.emoji_id})
          : dispatchRpc("reactions.rating.set", {...address,
              rating: typeof eff.rating_tenths === "number" ? eff.rating_tenths / 10 : null})) as typeof result;
        if (session !== epoch) return;
        if (isUndo ? !result?.restored : typeof result?.isKept !== "boolean") throw Error("invalid_reaction_reply");
        ack(false, result.undoToken);
      } catch (e) {
        ack(true);
        if (current()) await readSubject(subject, key, accountId, current).catch(report);
        throw e;
      }
      if (subject === "artwork" && toggle && eff.auto_bookmark && result.active) onBookmark?.(key);
      if (current()) {
        try { await readSubject(subject, key, accountId, current); }
        catch (error) {
          // The write receipt is authoritative even if the follow-up GET failed.
          if (current() && subject === "artwork" && typeof result.isKept === "boolean")
            onKeep?.(key,result.isKept);
          throw error;
        }
      }
    });
  };
  const forwardEffects = (effects: readonly Record<string, unknown>[], undo?: ReactionsView["lastUndo"]) => {
    lastEffects.set(effects);
    for (const eff of effects) {
      options.onHostEffect?.(eff);
      const op = String(eff.op ?? "");
      if (op === "persist_reaction_wheel_config") {
        void savePreference?.(wheelKey,String(eff.encoded_json ?? ""));
      } else if (op === "persist_reaction_auto_bookmark") {
        void savePreference?.(autoBookmarkKey,Boolean(eff.enabled));
      }
      if (!enableBackendRpc) continue;
      if (op === "persist_reaction_toggle" || op === "persist_reaction_rating" || op === "undo_reaction") {
        persist(eff, undo);
      } else if (op === "persist_custom_reaction_emoji" || op === "delete_custom_reaction_emoji" || op === "reorder_reaction_catalog") {
        void enqueue("catalog", async current => {
          try {
            if (op === "persist_custom_reaction_emoji") {
              await dispatchRpc("reactions.emoji.upsert", {
                emojiId: eff.emoji_id, glyph: eff.glyph, imageRef: eff.image_ref, label: eff.label,
                groupKey: eff.group_key, sortOrder: eff.sort_order, equivalentTag: eff.equivalent_tag ?? null,
              });
            } else if (op === "delete_custom_reaction_emoji") {
              await dispatchRpc("reactions.emoji.delete", {emojiId: eff.emoji_id});
            } else await dispatchRpc("reactions.emoji.reorder", {emojiIds: eff.ordered_ids});
          } finally {
            if (current()) await loadCatalog(current);
          }
        });
      }
    }
  };

  const dispatchEvent = (
    event: Record<string, unknown>,
    subject?: ReactionSubject,
    subjectKey?: string,
  ): ReactionsFacadeResponse | null => {
    const undo = event.type === "undo_last" ? untracked(viewSignal).lastUndo : undefined;
    const res = callFacade({
      op: "dispatch",
      event,
      ...(subject ? { subject } : {}),
      ...(subjectKey ? { subjectKey } : {}),
    });
    if (res?.ok && Array.isArray(res.effects) && res.effects.length > 0) {
      forwardEffects(res.effects, undo ?? res.view?.lastUndo);
    }
    return res;
  };

  const refreshView = (): ReactionsView => {
    callFacade({ op: "view" });
    return viewSignal();
  };

  // Each mounted host owns its subscription. A sidebar may mount before
  // settings.export has arrived, or outlive the settings editor that wrote it.
  const bindFreyaStore = (store: FreyaSharedStore, onError?: (msg: string) => void) => {
    if (onError) onErrorSink = onError;
    if (boundStore !== store) {
      boundStore = store;
      savePreference = reactionPreferenceWriter(store, error => {
        if (boundStore === store) report(error,"preferences");
      });
    }
    const raw = computed(() => store.stringValue(wheelKey,""));
    const auto = computed(() => store.boolValue(autoBookmarkKey,false));
    effect(() => {
      if (boundStore !== store) return;
      const rawWheel = raw(), autoBookmark = auto();
      const shown = untracked(viewSignal);
      if (shown.wheelConfigJson === rawWheel && shown.autoBookmarkOnReact === autoBookmark) return;
      untracked(() => dispatchEvent({
        type:"hydrate_config", raw_wheel_json:rawWheel, auto_bookmark_on_react:autoBookmark,
      }));
    });
  };

  let catalogRequest: Promise<void> | undefined;
  const bindAccount = (id: number, keep?: typeof onKeep, bookmark?: typeof onBookmark) => {
    onKeep = keep;
    onBookmark = bookmark;
    if (untracked(account) === id) return;
    epoch++;
    queues.clear();
    catalogRequest = undefined;
    failedRequest.set(null);
    dispatchEvent({type:"reset_subjects"});
    account.set(id);
  };
  const loadCatalog = async (current: () => boolean) => {
    const cat = await dispatchRpc("reactions.catalog.list", {includeDeleted:false}) as {items?: ReactionEmoji[]};
    if (current() && cat?.items?.length) dispatchEvent({type:"hydrate_catalog",items:cat.items});
  };
  const hydrateFromBackend = () => {
    if (!enableBackendRpc) return Promise.resolve();
    return catalogRequest ??= enqueue("catalog", async current => {
      try {
        await loadCatalog(current);
        for (const subject of ["artwork","artist"]) {
          const recent = await dispatchRpc("reactions.recent.list", {subjectType:subject, limit:12}) as {emojiIds?:string[]};
          if (current() && Array.isArray(recent?.emojiIds)) {
            dispatchEvent({type:"hydrate_recent",subject,emoji_ids:recent.emojiIds});
          }
        }
      } catch (e) { if (current()) catalogRequest = undefined; throw e; }
    });
  };
  const hydrateSubjectFromBackend = (subject: ReactionSubject, key: string) => {
    if (!enableBackendRpc || !key.trim()) return Promise.resolve();
    return enqueue(subject + ":" + key, (current, id) => readSubject(subject,key,id,current));
  };

  // The shared singleton is constructed before its host registers nshm.
  if (resolveReactionsFacade(options.facade)) refreshView();

  const subjectState = (
    subject: ReactionSubject,
    subjectKey: string,
  ): SubjectReactionState => {
    // Establish reactive dependency on Crux revision so NSH views re-render on updates
    revisionSignal();
    const key = subjectKey.trim();
    if (!key) {
      return {
        subject,
        subjectKey: "",
        emojiIds: [],
        rating: null,
        isKept: false,
        explicitKeep: false,
      };
    }
    const res = callFacade({ op: "subject", subject, subjectKey: key });
    return (
      res?.state ?? {
        subject,
        subjectKey: key,
        emojiIds: [],
        rating: null,
        isKept: false,
        explicitKeep: false,
      }
    );
  };

  const computeLayout = (
    input: WheelLayoutInput,
    config?: ReactionWheelConfig,
  ): WheelLayout => {
    const res = callFacade({
      op: "layout",
      input,
      ...(config ? { config } : {}),
    });
    if (res?.layout) return res.layout;
    return {
      origin: { x: input.anchorX, y: input.anchorY },
      isInwardFan: false,
      hubRadius: 26,
      innerSlots: [],
      outerSlots: [],
      shortcutSlots: [],
      ratingBarRect: null,
      ratingClearRect: null,
      ratingOnLeft: false,
    };
  };

  const hitTest = (
    pointer: WheelPoint,
    layout: WheelLayout,
    canClearRating: boolean,
    config?: ReactionWheelConfig,
    pressOrigin?: WheelPoint,
  ): WheelHitResult => {
    const res = callFacade({
      op: "hit_test",
      pointer,
      layout,
      canClearRating,
      pressOrigin,
      ...(config ? { config } : {}),
    });
    return res?.hit ?? { kind: "none" };
  };

  const assets = new Map<string,readonly string[]>();
  const controller: ReactionController = {
    glyphSources: glyph => {
      const cached=assets.get(glyph);
      if(cached) return cached;
      const sources=callFacade({op:"glyph",glyph})?.sources;
      if(!sources) return [];
      if(assets.size>=128) assets.delete(assets.keys().next().value!);
      assets.set(glyph,sources);
      return sources;
    },
    shortcuts: subject => {
      revisionSignal();
      return callFacade({op:"shortcuts",subject})?.ids ?? [];
    },
    view: () => viewSignal(),
    revision: () => revisionSignal(),
    subjectState,
    computeLayout,
    hitTest,
    toggleReaction: (subject, subjectKey, emojiId) => {
      dispatchEvent(
        {
          type: "toggle_reaction",
          subject,
          subject_key: subjectKey,
          emoji_id: emojiId,
        },
        subject,
        subjectKey,
      );
    },
    setRating: (subject, subjectKey, rating) => {
      dispatchEvent(
        {
          type: "set_rating",
          subject,
          subject_key: subjectKey,
          rating,
        },
        subject,
        subjectKey,
      );
    },
    toggleExplicitKeep: (subjectKey, kept) => {
      dispatchEvent(
        {
          type: "toggle_explicit_keep",
          subject_key: subjectKey,
          kept,
        },
        "artwork",
        subjectKey,
      );
    },
    setWheelOption: (option: WheelOptionKey, enabled: boolean) => {
      dispatchEvent({ type: "set_wheel_option", option, enabled });
    },
    setAutoBookmarkOnReact: (enabled: boolean) => {
      dispatchEvent({ type: "set_auto_bookmark_on_react", enabled });
    },
    setRingSlotCount: (isOuter: boolean, count: number) => {
      dispatchEvent({ type: "set_ring_slot_count", is_outer: isOuter, count });
    },
    assignRingSlot: (isOuter: boolean, index: number, emojiId: string) => {
      dispatchEvent({
        type: "assign_ring_slot",
        is_outer: isOuter,
        index,
        emoji_id: emojiId,
      });
    },
    setWheelGeometry: (patch: WheelGeometryPatch) => {
      dispatchEvent({
        type: "set_wheel_geometry",
        inner_radius: patch.innerRadius ?? null,
        outer_ring_offset: patch.outerRingOffset ?? null,
        slot_size: patch.slotSize ?? null,
        deadzone_radius: patch.deadzoneRadius ?? null,
        long_press_delay_ms: patch.longPressDelayMs ?? null,
      });
    },
    resetWheelConfig: () => {
      dispatchEvent({ type: "reset_wheel_config" });
    },
    upsertCustomEmoji: (input: UpsertCustomEmojiInput) => {
      dispatchEvent({
        type: "upsert_custom_emoji",
        emoji_id: input.emojiId ?? null,
        glyph: input.glyph,
        image_ref: input.imageRef ?? "",
        label: input.label,
        group_key: input.groupKey,
        equivalent_tag: input.equivalentTag ?? null,
        sort_order: input.sortOrder ?? null,
      });
    },
    deleteCustomEmoji: (emojiId: string) => {
      dispatchEvent({ type: "delete_custom_emoji", emoji_id: emojiId });
    },
    reorderCatalog: (orderedIds: readonly string[]) => {
      dispatchEvent({ type: "reorder_catalog", ordered_ids: [...orderedIds] });
    },
    undoLast: () => {
      dispatchEvent({ type: "undo_last" });
    },
  };

  return {
    ...controller,
    account, bindAccount, artworkKey, subjectError,
    lastError,
    lastEffects,
    refreshView,
    bindFreyaStore,
    hydrateFromBackend,
    hydrateSubjectFromBackend,
  };
}

export type ReactionsCruxBridge = ReturnType<typeof createReactionsCruxBridge>;

export const sharedReactionsBridge: ReactionsCruxBridge = createReactionsCruxBridge();
