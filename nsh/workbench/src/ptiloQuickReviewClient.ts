/**
 * Typed Rust RPC client for Quick Review (`quick_review.*`), mirroring
 * `vendor/ptilo/flutter/lib/workspace/ptilo_workspace_quick_review_actions.dart`.
 */

import type {
  ArtworkDetailReply,
  LivePtiloArtwork,
  RpcDispatcher,
} from "./ptiloBackend";
import { mapIllustSummary, type RawIllustSummary } from "./ptiloBackendCodec";
import type { QuickReviewResetScope } from "./flutter_parity/venire_quick_review/quick_review_widgets";

const defaultRpc: RpcDispatcher = async <T,>(method: string, params?: Record<string, unknown>) => {
  const { dispatchRpc } = await import("./ptiloBackend");
  return dispatchRpc<T>(method, params);
};

export interface QuickReviewRpcResponse {
  readonly accountId?: number;
  readonly state?: Record<string, unknown> | null;
  readonly currentBatch?: {
    readonly id?: string;
    readonly workIds?: readonly (string | number)[];
  } | null;
  readonly works?: readonly Record<string, unknown>[];
  readonly marked?: number;
  readonly changed?: boolean;
  readonly error?: string | null;
  readonly recoveredFromBackup?: boolean;
}

export async function loadQuickReviewStateRpc(
  accountId: number,
  rpc: RpcDispatcher = defaultRpc,
): Promise<QuickReviewRpcResponse> {
  return (await rpc<QuickReviewRpcResponse>("quick_review.load", { accountId })) ?? {};
}

export async function saveQuickReviewStateRpc(
  accountId: number,
  state: Record<string, unknown>,
  rpc: RpcDispatcher = defaultRpc,
): Promise<QuickReviewRpcResponse> {
  return (await rpc<QuickReviewRpcResponse>("quick_review.save", { accountId, state })) ?? {};
}

export async function startQuickReviewRpc(
  accountId: number,
  refresh = false,
  rpc: RpcDispatcher = defaultRpc,
): Promise<QuickReviewRpcResponse> {
  return (await rpc<QuickReviewRpcResponse>("quick_review.start", { accountId, refresh })) ?? {};
}

export async function advanceQuickReviewRpc(
  accountId: number,
  undoFromBatchId?: string | null,
  rpc: RpcDispatcher = defaultRpc,
): Promise<QuickReviewRpcResponse> {
  const params: Record<string, unknown> = { accountId };
  if (undoFromBatchId) params.undoFromBatchId = undoFromBatchId;
  return (await rpc<QuickReviewRpcResponse>("quick_review.advance", params)) ?? {};
}

export async function previousQuickReviewBatchRpc(
  accountId: number,
  rpc: RpcDispatcher = defaultRpc,
): Promise<QuickReviewRpcResponse> {
  return (await rpc<QuickReviewRpcResponse>("quick_review.previous_batch", { accountId })) ?? {};
}

export async function nextSavedQuickReviewBatchRpc(
  accountId: number,
  rpc: RpcDispatcher = defaultRpc,
): Promise<QuickReviewRpcResponse> {
  return (await rpc<QuickReviewRpcResponse>("quick_review.next_saved_batch", { accountId })) ?? {};
}

export async function markQuickReviewBatchReadRpc(
  accountId: number,
  rpc: RpcDispatcher = defaultRpc,
): Promise<QuickReviewRpcResponse> {
  return (await rpc<QuickReviewRpcResponse>("quick_review.mark_batch_read", { accountId })) ?? {};
}

export async function endQuickReviewBatchRpc(
  accountId: number,
  rpc: RpcDispatcher = defaultRpc,
): Promise<QuickReviewRpcResponse> {
  return (await rpc<QuickReviewRpcResponse>("quick_review.end_batch", { accountId })) ?? {};
}

export async function undoQuickReviewRpc(
  accountId: number,
  rpc: RpcDispatcher = defaultRpc,
): Promise<QuickReviewRpcResponse> {
  return (
    (await rpc<QuickReviewRpcResponse>("quick_review.undo", {
      accountId,
      includeState: true,
    })) ?? {}
  );
}

export async function saveQuickReviewPreferencesRpc(
  accountId: number,
  preferences: Record<string, unknown>,
  rpc: RpcDispatcher = defaultRpc,
): Promise<QuickReviewRpcResponse> {
  return (
    (await rpc<QuickReviewRpcResponse>("quick_review.save_preferences", {
      accountId,
      preferences,
    })) ?? {}
  );
}

export async function resetQuickReviewRpc(
  accountId: number,
  scope: QuickReviewResetScope,
  rpc: RpcDispatcher = defaultRpc,
): Promise<QuickReviewRpcResponse> {
  return (await rpc<QuickReviewRpcResponse>("quick_review.reset", { accountId, scope })) ?? {};
}

export async function markQuickReviewWorkStatusRpc(
  accountId: number,
  workId: string,
  status: string,
  rpc: RpcDispatcher = defaultRpc,
): Promise<QuickReviewRpcResponse> {
  return (
    (await rpc<QuickReviewRpcResponse>("quick_review.mark", {
      accountId,
      workId,
      status,
    })) ?? {}
  );
}

export async function markQuickReviewSeenPageRpc(
  accountId: number,
  workId: string,
  pageIndex: number,
  pageCount: number,
  sourceId = "pixiv",
  workType = "illust",
  rpc: RpcDispatcher = defaultRpc,
): Promise<QuickReviewRpcResponse> {
  return (
    (await rpc<QuickReviewRpcResponse>("quick_review.mark_seen", {
      accountId,
      workId,
      pageIndex,
      pageCount,
      sourceId,
      workType,
    })) ?? {}
  );
}

export async function saveQuickReviewViewportRpc(
  accountId: number,
  batchId: string,
  viewport: { currentIndex?: number; scrollIndex?: number; scrollOffset?: number },
  rpc: RpcDispatcher = defaultRpc,
): Promise<void> {
  await rpc("quick_review.save_viewport", {
    accountId,
    batchId,
    ...viewport,
  });
}

function normalizeRawSummary(raw: Record<string, unknown>): RawIllustSummary {
  const rawId = raw.id ?? raw.workId;
  const numericId =
    typeof rawId === "number" ? rawId : Number.parseInt(String(rawId ?? ""), 10);
  const previewUrl =
    typeof raw.previewUrl === "string" && raw.previewUrl.trim().length > 0
      ? raw.previewUrl
      : typeof raw.coverUrl === "string"
        ? raw.coverUrl
        : undefined;
  return {
    ...(raw as RawIllustSummary),
    id: Number.isFinite(numericId) ? numericId : (rawId as string | number | undefined),
    previewUrl,
    type:
      typeof raw.type === "string"
        ? raw.type
        : typeof raw.workType === "string"
          ? raw.workType
          : undefined,
  };
}

export function quickReviewKeyForArtwork(art: LivePtiloArtwork): string {
  if (art.illustId > 0 && art.sourceLabel.toLowerCase() === "pixiv") {
    return String(art.illustId);
  }
  return art.id;
}

/**
 * Resolves batch `workIds` against Rust `works`, an existing artwork cache/pool,
 * and (when needed) `PtiloArtworkFacade.illustrationDetail` in parallel batches of 6.
 */
export async function resolveQuickReviewBatchWorks(params: {
  readonly workIds: readonly string[];
  readonly rawWorks?: readonly Record<string, unknown>[];
  readonly knownPool: readonly LivePtiloArtwork[];
  readonly cache: Map<string, LivePtiloArtwork>;
  readonly fetchMissingDetails?: boolean;
}): Promise<readonly LivePtiloArtwork[]> {
  const byId = new Map<string, LivePtiloArtwork>();
  for (const [k, v] of params.cache.entries()) {
    byId.set(k, v);
  }
  for (const art of params.knownPool) {
    byId.set(art.id, art);
    const key = quickReviewKeyForArtwork(art);
    byId.set(key, art);
    if (art.illustId > 0) byId.set(String(art.illustId), art);
  }
  if (Array.isArray(params.rawWorks)) {
    for (const raw of params.rawWorks) {
      if (!raw || typeof raw !== "object") continue;
      const summary = normalizeRawSummary(raw);
      const mapped = mapIllustSummary(summary, summary.previewUrl ?? "");
      if (mapped.illustId > 0) {
        byId.set(String(mapped.illustId), mapped);
      }
      byId.set(mapped.id, mapped);
    }
  }

  if (params.fetchMissingDetails !== false) {
    const missingNumericIds: number[] = [];
    for (const rawId of params.workIds) {
      const id = String(rawId);
      if (byId.has(id)) continue;
      const parsed = Number.parseInt(id, 10);
      if (Number.isSafeInteger(parsed) && parsed > 0) {
        missingNumericIds.push(parsed);
      }
    }
    if (missingNumericIds.length > 0) {
      const [{ PtiloArtworkFacade }, { decodeReply }] = await Promise.all([
        import("venire-ptilo-native"),
        import("./ptiloBackend"),
      ]);
      for (let i = 0; i < missingNumericIds.length; i += 6) {
        const chunk = missingNumericIds.slice(i, i + 6);
        const fetched = await Promise.all(
          chunk.map(async (illustId) => {
            try {
              const raw = await PtiloArtworkFacade.illustrationDetail(illustId);
              const detail = decodeReply<ArtworkDetailReply>("illustration.detail", raw);
              if (!detail?.summary) return null;
              return mapIllustSummary(detail.summary, detail.summary.previewUrl ?? "");
            } catch {
              return null;
            }
          }),
        );
        for (const art of fetched) {
          if (!art) continue;
          byId.set(art.id, art);
          if (art.illustId > 0) byId.set(String(art.illustId), art);
        }
      }
    }
  }

  const ordered: LivePtiloArtwork[] = [];
  for (const rawId of params.workIds) {
    const id = String(rawId);
    const found = byId.get(id);
    if (found) {
      ordered.push(found);
      params.cache.set(id, found);
    }
  }
  return ordered;
}
