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

import { signal } from "nsh";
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
    if (!fn) return Promise.resolve(null);
    return fn(method, params);
  };

  const viewSignal = signal<ReactionsView>(EMPTY_REACTIONS_VIEW);
  const revisionSignal = signal<number>(0);
  const lastError = signal<string | null>(null);
  const lastEffects = signal<readonly Record<string, unknown>[]>([]);
  let boundStore: FreyaSharedStore | null = null;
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
      } else {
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

  const forwardEffects = (effects: readonly Record<string, unknown>[]) => {
    lastEffects.set(effects);
    for (const eff of effects) {
      options.onHostEffect?.(eff);
      const op = String(eff.op ?? "");
      if (op === "persist_reaction_wheel_config" && boundStore) {
        const encoded = String(eff.encoded_json ?? "");
        void boundStore.setSettingValue("reactions.wheelConfig", encoded).catch((e) => {
          onErrorSink?.(String(e));
        });
      } else if (op === "persist_reaction_auto_bookmark" && boundStore) {
        void boundStore
          .setSettingValue("reactions.autoBookmarkOnReact", Boolean(eff.enabled))
          .catch((e) => {
            onErrorSink?.(String(e));
          });
      }
      if (!enableBackendRpc) continue;
      if (op === "persist_reaction_toggle") {
        void dispatchRpc("reactions.toggle", {
          subject: eff.subject,
          subjectKey: eff.subject_key,
          emojiId: eff.emoji_id,
          autoBookmark: Boolean(eff.auto_bookmark),
        }).catch(() => {});
      } else if (op === "persist_reaction_rating") {
        const tenths = typeof eff.rating_tenths === "number" ? eff.rating_tenths : null;
        void dispatchRpc("reactions.rating.set", {
          subject: eff.subject,
          subjectKey: eff.subject_key,
          rating: tenths === null ? null : tenths / 10,
        }).catch(() => {});
      } else if (op === "persist_custom_reaction_emoji") {
        void dispatchRpc("reactions.emoji.upsert", {
          emojiId: eff.emoji_id,
          glyph: eff.glyph,
          imageRef: eff.image_ref,
          label: eff.label,
          groupKey: eff.group_key,
          sortOrder: eff.sort_order,
          equivalentTag: eff.equivalent_tag ?? null,
        }).catch(() => {});
      } else if (op === "delete_custom_reaction_emoji") {
        void dispatchRpc("reactions.emoji.delete", {
          emojiId: eff.emoji_id,
        }).catch(() => {});
      } else if (op === "reorder_reaction_catalog") {
        void dispatchRpc("reactions.emoji.reorder", {
          orderedIds: eff.ordered_ids,
        }).catch(() => {});
      } else if (op === "undo_reaction") {
        void dispatchRpc("reactions.undo", {
          token: eff.token,
        }).catch(() => {});
      }
    }
  };

  const dispatchEvent = (
    event: Record<string, unknown>,
    subject?: ReactionSubject,
    subjectKey?: string,
  ): ReactionsFacadeResponse | null => {
    const res = callFacade({
      op: "dispatch",
      event,
      ...(subject ? { subject } : {}),
      ...(subjectKey ? { subjectKey } : {}),
    });
    if (res?.ok && Array.isArray(res.effects) && res.effects.length > 0) {
      forwardEffects(res.effects);
    }
    return res;
  };

  const refreshView = (): ReactionsView => {
    callFacade({ op: "view" });
    return viewSignal();
  };

  const bindFreyaStore = (store: FreyaSharedStore, onError?: (msg: string) => void) => {
    boundStore = store;
    onErrorSink = onError ?? null;
    const rawWheel = store.stringValue("reactions.wheelConfig", "");
    const autoBookmark = store.boolValue("reactions.autoBookmarkOnReact", false);
    dispatchEvent({
      type: "hydrate_config",
      raw_wheel_json: rawWheel,
      auto_bookmark_on_react: autoBookmark,
    });
  };

  const hydrateFromBackend = async () => {
    if (!enableBackendRpc) return;
    try {
      const cat = (await dispatchRpc("reactions.catalog.list", {})) as {
        items?: ReactionEmoji[];
      } | null;
      if (cat?.items && Array.isArray(cat.items) && cat.items.length > 0) {
        dispatchEvent({ type: "hydrate_catalog", items: cat.items });
      }
      const recentArt = (await dispatchRpc("reactions.recent.list", {
        subject: "artwork",
      })) as { emojiIds?: string[] } | null;
      if (recentArt?.emojiIds && Array.isArray(recentArt.emojiIds)) {
        dispatchEvent({
          type: "hydrate_recent",
          subject: "artwork",
          emoji_ids: recentArt.emojiIds,
        });
      }
    } catch {
      // Offline or mock runtime — keep Crux built-in defaults seamlessly.
    }
  };

  const hydrateSubjectFromBackend = async (subject: ReactionSubject, subjectKey: string) => {
    if (!enableBackendRpc || !subjectKey.trim()) return;
    try {
      const res = (await dispatchRpc("reactions.get", {
        subject,
        subjectKey,
      })) as Partial<SubjectReactionState> | null;
      if (res && Array.isArray(res.emojiIds)) {
        dispatchEvent({
          type: "hydrate_subject_state",
          state: {
            subject,
            subjectKey,
            emojiIds: res.emojiIds,
            rating: typeof res.rating === "number" ? res.rating : null,
            isKept: Boolean(res.isKept),
            explicitKeep: Boolean(res.explicitKeep),
          },
        });
      }
    } catch {
      // Keep current Crux state.
    }
  };

  // Initial sync with Rust Crux core
  refreshView();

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
  ): WheelHitResult => {
    const res = callFacade({
      op: "hit_test",
      pointer,
      layout,
      canClearRating,
      ...(config ? { config } : {}),
    });
    return res?.hit ?? { kind: "none" };
  };

  const controller: ReactionController = {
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
