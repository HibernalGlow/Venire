/**
 * Thin, bridge-agnostic RPC adapter for Ptilo Local Ranking (local capture).
 *
 * Keeps `venire-ui` completely decoupled from `venire-ptilo-native` so the
 * adapter runs identically inside NSH, host bridges (`nshm`), and Node unit tests.
 *
 * Matches `nsh/workbench/src/ptilo/catalog.gen.ts` method contracts 1:1:
 * - `local_ranking.config.get` / `local_ranking.config.set`
 * - `local_ranking.run.status` / `local_ranking.run.control`
 * - `local_ranking.collect` / `local_ranking.clear`
 * - `local_ranking.list` / `local_ranking.revisions.list`
 * - `search.presets.{list,save,delete,reorder,mark_read}`
 *
 * Persists the 13 canonical `collectionConfig` keys into `~/.freya/` SQLite
 * (`ptilo_search_presets.rawJson.collectionConfig`) while preserving unknown
 * legacy Flutter fields (`rawJsonExtra`) on write round-trips.
 */

import {
  normalizeLocalRankingConfig,
  isCollectionRunAutoResumable,
  isCollectionRunControllable,
  type CollectionControlAction,
  type CollectionRunMode,
  type CollectionRunRecord,
  type CollectionRunStatus,
  type PtiloLocalRankingConfig,
} from "./PtiloLocalRankingSettingsModel.ts";
import {
  toCollectionConfigPatch,
  toListQueryParams,
  type PtiloLocalRankingAdvancedSettings,
} from "./PtiloLocalRankingAdvancedSettingsModel.ts";

export const LOCAL_RANKING_ADAPTER_RPC = {
  clear: "local_ranking.clear",
  collect: "local_ranking.collect",
  configGet: "local_ranking.config.get",
  configSet: "local_ranking.config.set",
  list: "local_ranking.list",
  revisionsList: "local_ranking.revisions.list",
  runControl: "local_ranking.run.control",
  runStatus: "local_ranking.run.status",
  presetsList: "search.presets.list",
  presetsSave: "search.presets.save",
  presetsDelete: "search.presets.delete",
  presetsReorder: "search.presets.reorder",
  presetsMarkRead: "search.presets.mark_read",
} as const;

export type LocalRankingDispatchFn = (
  method: string,
  paramsJson: string,
) => Promise<string>;

export type LocalRankingRpcResult<T> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly error: string; readonly code?: string };

export interface LocalRankingConfigEnvelope {
  readonly config: PtiloLocalRankingConfig;
  readonly rawJsonExtra: Readonly<Record<string, unknown>>;
}

export interface LocalRankingRevisionSummary {
  readonly id: string;
  readonly presetId: string;
  readonly createdAt: number;
  readonly totalWorks: number;
  readonly newWorks: number;
  readonly updatedWorks: number;
  readonly fingerprint?: string | null;
  readonly archivedAt?: number | null;
  readonly seenAt?: number | null;
  readonly status?: string | null;
  readonly note?: string | null;
}

export interface LocalRankingListResponse {
  readonly items: readonly Readonly<Record<string, unknown>>[];
  readonly total: number;
  readonly collectedCount?: number;
  readonly hasMore: boolean;
}

const CANONICAL_CONFIG_KEYS: ReadonlySet<string> = new Set([
  "automatic",
  "onOpen",
  "onStartup",
  "onNetworkRestored",
  "incrementalMinutes",
  "refreshMinutes",
  "maxPages",
  "captureSnapshots",
  "newestMinutes",
  "recentMinutes",
  "olderMinutes",
  "maxDetailsPerRun",
  "unrestrictedTimeRange",
]);

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/**
 * Unwraps a raw JSON response returned by `PtiloBackend.dispatchJson`.
 * Accepts both `{ ok: boolean, data, error }` envelopes and bare JSON values.
 */
export function unwrapLocalRankingEnvelope(
  rawJson: string,
): LocalRankingRpcResult<unknown> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch (err) {
    return {
      ok: false,
      code: "INVALID_JSON",
      error: `无法解析 RPC 响应 JSON: ${String(err)}`,
    };
  }

  if (isPlainRecord(parsed) && typeof parsed.ok === "boolean") {
    if (!parsed.ok) {
      const message =
        typeof parsed.error === "string"
          ? parsed.error
          : isPlainRecord(parsed.error) && typeof parsed.error.message === "string"
            ? parsed.error.message
            : "RPC 调用失败";
      const code =
        typeof parsed.code === "string"
          ? parsed.code
          : isPlainRecord(parsed.error) && typeof parsed.error.code === "string"
            ? parsed.error.code
            : undefined;
      return { ok: false, error: message, code };
    }
    return { ok: true, data: parsed.data };
  }

  if (isPlainRecord(parsed) && typeof parsed.error === "string" && parsed.data === undefined) {
    return { ok: false, error: parsed.error };
  }

  return { ok: true, data: parsed };
}

function splitConfigAndExtra(
  raw: unknown,
): LocalRankingConfigEnvelope {
  const source =
    isPlainRecord(raw) && isPlainRecord(raw.config)
      ? raw.config
      : isPlainRecord(raw)
        ? raw
        : {};
  const extra: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(source)) {
    if (!CANONICAL_CONFIG_KEYS.has(k)) {
      extra[k] = v;
    }
  }
  return {
    config: normalizeLocalRankingConfig(source),
    rawJsonExtra: extra,
  };
}

function parseRunRecord(raw: unknown): CollectionRunRecord | null {
  if (!isPlainRecord(raw)) return null;
  const candidate = isPlainRecord(raw.run) ? raw.run : raw;
  const id = typeof candidate.id === "string" ? candidate.id : "";
  const presetId = typeof candidate.presetId === "string" ? candidate.presetId : "";
  if (!id || !presetId) return null;

  const status = String(candidate.status ?? "QUEUED") as CollectionRunStatus;
  const mode = String(candidate.mode ?? "INCREMENTAL") as CollectionRunMode;
  const record: CollectionRunRecord = {
    id,
    presetId,
    revisionId: typeof candidate.revisionId === "string" ? candidate.revisionId : undefined,
    sourceId: typeof candidate.sourceId === "string" ? candidate.sourceId : undefined,
    mode,
    status,
    fromDate: typeof candidate.fromDate === "string" ? candidate.fromDate : null,
    toDate: typeof candidate.toDate === "string" ? candidate.toDate : null,
    unrestricted: typeof candidate.unrestricted === "boolean" ? candidate.unrestricted : undefined,
    pages: typeof candidate.pages === "number" && Number.isFinite(candidate.pages) ? Math.trunc(candidate.pages) : 0,
    newWorks: typeof candidate.newWorks === "number" && Number.isFinite(candidate.newWorks) ? Math.trunc(candidate.newWorks) : 0,
    updatedWorks: typeof candidate.updatedWorks === "number" && Number.isFinite(candidate.updatedWorks) ? Math.trunc(candidate.updatedWorks) : 0,
    nextOffset: typeof candidate.nextOffset === "number" && Number.isFinite(candidate.nextOffset) ? Math.trunc(candidate.nextOffset) : 0,
    reason: typeof candidate.reason === "string" ? candidate.reason : null,
    attempts: typeof candidate.attempts === "number" && Number.isFinite(candidate.attempts) ? Math.trunc(candidate.attempts) : 0,
    retryAt: typeof candidate.retryAt === "number" && Number.isFinite(candidate.retryAt) ? candidate.retryAt : null,
    startedAt: typeof candidate.startedAt === "number" && Number.isFinite(candidate.startedAt) ? candidate.startedAt : 0,
    updatedAt: typeof candidate.updatedAt === "number" && Number.isFinite(candidate.updatedAt) ? candidate.updatedAt : 0,
  };
  return {
    ...record,
    autoResume:
      typeof candidate.autoResume === "boolean"
        ? candidate.autoResume
        : isCollectionRunAutoResumable(record),
  };
}

function parseRevisionSummary(
  raw: unknown,
  fallbackPresetId = "",
): LocalRankingRevisionSummary | null {
  if (!isPlainRecord(raw)) return null;
  const id = typeof raw.id === "string" ? raw.id : "";
  const presetId =
    typeof raw.presetId === "string" && raw.presetId
      ? raw.presetId
      : fallbackPresetId;
  if (!id || !presetId) return null;
  return {
    id,
    presetId,
    createdAt: typeof raw.createdAt === "number" && Number.isFinite(raw.createdAt) ? raw.createdAt : 0,
    totalWorks: typeof raw.totalWorks === "number" && Number.isFinite(raw.totalWorks) ? Math.trunc(raw.totalWorks) : 0,
    newWorks: typeof raw.newWorks === "number" && Number.isFinite(raw.newWorks) ? Math.trunc(raw.newWorks) : 0,
    updatedWorks: typeof raw.updatedWorks === "number" && Number.isFinite(raw.updatedWorks) ? Math.trunc(raw.updatedWorks) : 0,
    fingerprint: typeof raw.fingerprint === "string" ? raw.fingerprint : null,
    archivedAt: typeof raw.archivedAt === "number" && Number.isFinite(raw.archivedAt) ? raw.archivedAt : null,
    seenAt: typeof raw.seenAt === "number" && Number.isFinite(raw.seenAt) ? raw.seenAt : null,
    status: typeof raw.status === "string" ? raw.status : null,
    note: typeof raw.note === "string" ? raw.note : null,
  };
}

export interface LocalRankingRpcClient {
  getConfig(presetId: string): Promise<LocalRankingRpcResult<LocalRankingConfigEnvelope>>;
  setConfig(
    presetId: string,
    config: Partial<PtiloLocalRankingConfig>,
    rawJsonExtra?: Readonly<Record<string, unknown>>,
  ): Promise<LocalRankingRpcResult<LocalRankingConfigEnvelope>>;
  saveAdvancedSettings(
    presetId: string,
    advanced: PtiloLocalRankingAdvancedSettings,
    baseConfig: PtiloLocalRankingConfig,
    rawJsonExtra?: Readonly<Record<string, unknown>>,
  ): Promise<LocalRankingRpcResult<LocalRankingConfigEnvelope>>;
  getRunStatus(
    presetId: string,
  ): Promise<LocalRankingRpcResult<{ readonly run: CollectionRunRecord | null; readonly controllable: boolean }>>;
  controlRun(
    presetId: string,
    action: CollectionControlAction,
  ): Promise<LocalRankingRpcResult<{ readonly run: CollectionRunRecord | null; readonly controllable: boolean }>>;
  startCollect(params: {
    readonly presetId: string;
    readonly mode: CollectionRunMode;
    readonly unrestricted?: boolean;
    readonly resume?: boolean;
  }): Promise<LocalRankingRpcResult<unknown>>;
  listItems(
    presetId: string,
    advanced: PtiloLocalRankingAdvancedSettings,
    options?: { readonly offset?: number },
  ): Promise<LocalRankingRpcResult<LocalRankingListResponse>>;
  listRevisions(
    presetId: string,
  ): Promise<LocalRankingRpcResult<readonly LocalRankingRevisionSummary[]>>;
  clearPreset(presetId: string): Promise<LocalRankingRpcResult<unknown>>;
}

export function createLocalRankingRpcClient(
  dispatchJson: LocalRankingDispatchFn,
): LocalRankingRpcClient {
  const call = async (
    method: string,
    params: Record<string, unknown>,
  ): Promise<LocalRankingRpcResult<unknown>> => {
    try {
      const raw = await dispatchJson(method, JSON.stringify(params));
      return unwrapLocalRankingEnvelope(raw);
    } catch (err) {
      return { ok: false, code: "DISPATCH_ERROR", error: String(err) };
    }
  };

  return {
    async getConfig(presetId) {
      const res = await call(LOCAL_RANKING_ADAPTER_RPC.configGet, { presetId });
      if (!res.ok) return res;
      return { ok: true, data: splitConfigAndExtra(res.data) };
    },

    async setConfig(presetId, config, rawJsonExtra = {}) {
      const normalized = normalizeLocalRankingConfig(config);
      // Merge canonical 13 keys on top of preserved unknown legacy fields.
      const payload: Record<string, unknown> = {
        ...rawJsonExtra,
        ...normalized,
      };
      const res = await call(LOCAL_RANKING_ADAPTER_RPC.configSet, {
        presetId,
        config: payload,
      });
      if (!res.ok) return res;
      return { ok: true, data: splitConfigAndExtra(res.data ?? payload) };
    },

    async saveAdvancedSettings(presetId, advanced, baseConfig, rawJsonExtra = {}) {
      const patch = toCollectionConfigPatch(advanced, baseConfig);
      return this.setConfig(presetId, patch, rawJsonExtra);
    },

    async getRunStatus(presetId) {
      const res = await call(LOCAL_RANKING_ADAPTER_RPC.runStatus, { presetId });
      if (!res.ok) return res;
      const run = parseRunRecord(res.data);
      return {
        ok: true,
        data: { run, controllable: isCollectionRunControllable(run) },
      };
    },

    async controlRun(presetId, action) {
      const res = await call(LOCAL_RANKING_ADAPTER_RPC.runControl, { presetId, action });
      if (!res.ok) return res;
      const run = parseRunRecord(res.data);
      return {
        ok: true,
        data: { run, controllable: isCollectionRunControllable(run) },
      };
    },

    async startCollect(params) {
      return call(LOCAL_RANKING_ADAPTER_RPC.collect, {
        presetId: params.presetId,
        mode: params.mode,
        unrestricted: Boolean(params.unrestricted),
        resume: Boolean(params.resume),
      });
    },

    async listItems(presetId, advanced, options = {}) {
      const query = toListQueryParams(advanced);
      const res = await call(LOCAL_RANKING_ADAPTER_RPC.list, {
        ...query,
        presetId,
        offset: options.offset ?? 0,
      });
      if (!res.ok) return res;
      const data = isPlainRecord(res.data) ? res.data : {};
      const items = Array.isArray(data.items)
        ? data.items.filter(isPlainRecord)
        : Array.isArray(res.data)
          ? res.data.filter(isPlainRecord)
          : [];
      const total =
        typeof data.totalCount === "number" && Number.isFinite(data.totalCount)
          ? Math.trunc(data.totalCount)
          : typeof data.total === "number" && Number.isFinite(data.total)
            ? Math.trunc(data.total)
            : items.length;
      const collectedCount =
        typeof data.collectedCount === "number" && Number.isFinite(data.collectedCount)
          ? Math.trunc(data.collectedCount)
          : undefined;
      const hasMore =
        typeof data.hasMore === "boolean"
          ? data.hasMore
          : (options.offset ?? 0) + items.length < total;
      return {
        ok: true,
        data: collectedCount !== undefined
          ? { items, total, collectedCount, hasMore }
          : { items, total, hasMore },
      };
    },

    async listRevisions(presetId) {
      const res = await call(LOCAL_RANKING_ADAPTER_RPC.revisionsList, { presetId });
      if (!res.ok) return res;
      const data = isPlainRecord(res.data) ? res.data : {};
      const topPresetId =
        typeof data.presetId === "string" && data.presetId
          ? data.presetId
          : presetId;
      const list = Array.isArray(data.items)
        ? data.items
        : Array.isArray(data.revisions)
          ? data.revisions
          : Array.isArray(res.data)
            ? res.data
            : [];
      const revisions = list
        .map((entry) => parseRevisionSummary(entry, topPresetId))
        .filter((r): r is LocalRankingRevisionSummary => r !== null);
      return { ok: true, data: revisions };
    },

    async clearPreset(presetId) {
      return call(LOCAL_RANKING_ADAPTER_RPC.clear, { presetId });
    },
  };
}
