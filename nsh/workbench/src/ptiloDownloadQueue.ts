/**
 * Thin RPC client for `PtiloMePage` live download queue status (`NSH-48`).
 *
 * Bridges directly to `ptilo-engine` / `freya_download_core` via official `nshm`
 * `PtiloDownloadFacade` (`booru_download.list`, `booru_download.resume`) without
 * TSX-side filesystem writes or Freya path concatenation.
 */

import { PtiloDownloadFacade } from "venire-ptilo-native";
import {
  projectFreyaDownloadList,
  projectVenireDownloadQueue,
  type FreyaBooruDownloadRecord,
  type NormalizedDownloadQueueState,
  type VenireDownloadQueueView,
} from "../../packages/venire-ui/src/components/me/download_queue_adapter";

export type DownloadQueueSourceKind = "freya_download_core" | "venire_state_core" | "empty";

export interface LiveDownloadQueueSnapshot extends NormalizedDownloadQueueState {
  readonly connected: boolean;
  readonly source: DownloadQueueSourceKind;
  readonly error: string | null;
}

export const EMPTY_DOWNLOAD_QUEUE_SNAPSHOT: LiveDownloadQueueSnapshot = {
  connected: false,
  source: "empty",
  error: null,
  tasks: [],
  activeCount: 0,
  completedCount: 0,
  failedCount: 0,
  progressPct: 0,
};

function unwrapEnvelope(raw: string): unknown {
  const parsed = JSON.parse(raw) as unknown;
  if (parsed && typeof parsed === "object") {
    const obj = parsed as Record<string, unknown>;
    if ("ok" in obj && obj.ok === false) {
      const msg = typeof obj.error === "string" ? obj.error : "下载队列请求失败";
      throw new Error(msg);
    }
    if ("data" in obj && obj.data !== undefined) {
      return obj.data;
    }
    if ("result" in obj && obj.result !== undefined) {
      return obj.result;
    }
  }
  return parsed;
}

/**
 * Parses a raw JSON payload returned by either `booru_download.list`
 * (`freya_download_core`) or a `venire_state_core::DownloadQueueView`.
 */
export function parseDownloadQueuePayload(raw: string): LiveDownloadQueueSnapshot {
  const payload = unwrapEnvelope(raw);
  if (Array.isArray(payload)) {
    const state = projectFreyaDownloadList(payload as readonly FreyaBooruDownloadRecord[]);
    return { ...state, connected: true, source: "freya_download_core", error: null };
  }
  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    if (Array.isArray(obj.tasks)) {
      const hasStateSummary = obj.summary && typeof obj.summary === "object";
      if (hasStateSummary) {
        const state = projectVenireDownloadQueue(obj as unknown as VenireDownloadQueueView);
        return { ...state, connected: true, source: "venire_state_core", error: null };
      }
      const state = projectFreyaDownloadList(obj.tasks as readonly FreyaBooruDownloadRecord[]);
      return { ...state, connected: true, source: "freya_download_core", error: null };
    }
    if (Array.isArray(obj.items)) {
      const state = projectFreyaDownloadList(obj.items as readonly FreyaBooruDownloadRecord[]);
      return { ...state, connected: true, source: "freya_download_core", error: null };
    }
  }
  return { ...EMPTY_DOWNLOAD_QUEUE_SNAPSHOT, connected: true, source: "freya_download_core" };
}

export async function fetchLiveDownloadQueue(): Promise<LiveDownloadQueueSnapshot> {
  try {
    const raw = await PtiloDownloadFacade.booruDownloadList();
    return parseDownloadQueuePayload(raw);
  } catch (err) {
    return {
      ...EMPTY_DOWNLOAD_QUEUE_SNAPSHOT,
      connected: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export async function retryFailedDownloadTasks(
  failedTaskIds: readonly string[],
): Promise<{ retried: number; errors: string[] }> {
  let retried = 0;
  const errors: string[] = [];
  for (const canonicalKey of failedTaskIds) {
    const key = canonicalKey.trim();
    if (!key) continue;
    try {
      await PtiloDownloadFacade.booruDownloadResume(key);
      retried += 1;
    } catch (err) {
      errors.push(err instanceof Error ? err.message : String(err));
    }
  }
  return { retried, errors };
}
