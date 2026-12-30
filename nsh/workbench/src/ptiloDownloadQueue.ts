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

function formatQueueError(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message.trim().length > 0) {
    return err.message.trim();
  }
  if (typeof err === "string" && err.trim().length > 0) {
    return err.trim();
  }
  return fallback;
}

function unwrapEnvelope(raw: string): unknown {
  if (typeof raw !== "string" || raw.trim().length === 0) {
    throw new Error("下载队列返回内容为空");
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw) as unknown;
  } catch {
    throw new Error("下载队列数据解析失败（JSON 格式无效）");
  }
  if (parsed && typeof parsed === "object") {
    const obj = parsed as Record<string, unknown>;
    if ("ok" in obj && obj.ok === false) {
      const msg =
        typeof obj.error === "string" && obj.error.trim().length > 0
          ? obj.error.trim()
          : "下载队列请求失败";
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
  if (typeof PtiloDownloadFacade?.booruDownloadList !== "function") {
    return {
      ...EMPTY_DOWNLOAD_QUEUE_SNAPSHOT,
      connected: false,
      error: "当前原生绑定不支持下载队列查询",
    };
  }
  try {
    const raw = await PtiloDownloadFacade.booruDownloadList();
    return parseDownloadQueuePayload(raw);
  } catch (err) {
    return {
      ...EMPTY_DOWNLOAD_QUEUE_SNAPSHOT,
      connected: false,
      error: formatQueueError(err, "获取下载队列失败，请稍后重试"),
    };
  }
}

export async function retryFailedDownloadTasks(
  failedTaskIds: readonly string[],
): Promise<{ retried: number; errors: string[] }> {
  if (!Array.isArray(failedTaskIds) || failedTaskIds.length === 0) {
    return { retried: 0, errors: [] };
  }
  if (typeof PtiloDownloadFacade?.booruDownloadResume !== "function") {
    return { retried: 0, errors: ["当前原生绑定不支持重试下载任务"] };
  }
  let retried = 0;
  const errors: string[] = [];
  for (const canonicalKey of failedTaskIds) {
    if (typeof canonicalKey !== "string") continue;
    const key = canonicalKey.trim();
    if (!key) continue;
    try {
      await PtiloDownloadFacade.booruDownloadResume(key);
      retried += 1;
    } catch (err) {
      errors.push(formatQueueError(err, `重试下载任务 ${key} 失败`));
    }
  }
  return { retried, errors };
}
