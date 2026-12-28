/**
 * Canonical Local Ranking (local capture) configuration schema, validation,
 * clamping, and run-control state machine.
 *
 * 1:1 mirror of:
 * - `vendor/ptilo/rust/crates/ptilo-engine/src/search_presets_and_ranking/collection_runs.rs`
 * - `vendor/ptilo/flutter/lib/features/discover/ptilo_local_ranking_config_sheet.dart`
 * - `vendor/ptilo/flutter/lib/workspace/ptilo_workspace_local_ranking_run_actions.dart`
 *
 * Persisted in `~/.freya/` SQLite `ptilo_search_presets.rawJson.collectionConfig`
 * via Rust RPC `local_ranking.config.get` / `local_ranking.config.set`.
 */

export const LOCAL_RANKING_RPC = {
  configGet: "local_ranking.config.get",
  configSet: "local_ranking.config.set",
  runStatus: "local_ranking.run.status",
  runControl: "local_ranking.run.control",
  runBegin: "local_ranking.run.begin",
  runPage: "local_ranking.run.page",
  runCheckpoint: "local_ranking.run.checkpoint",
  runPauseRetry: "local_ranking.run.pause_retry",
  runFinish: "local_ranking.run.finish",
  revisionsList: "local_ranking.revisions.list",
} as const;

export type PtiloLocalRankingToggleKey =
  | "automatic"
  | "onOpen"
  | "onStartup"
  | "onNetworkRestored"
  | "captureSnapshots"
  | "unrestrictedTimeRange";

export type PtiloLocalRankingNumberKey =
  | "incrementalMinutes"
  | "refreshMinutes"
  | "maxPages"
  | "maxDetailsPerRun"
  | "newestMinutes"
  | "recentMinutes"
  | "olderMinutes";

export type PtiloLocalRankingConfigKey =
  | PtiloLocalRankingToggleKey
  | PtiloLocalRankingNumberKey;

export interface PtiloLocalRankingConfig {
  readonly automatic: boolean;
  readonly onOpen: boolean;
  readonly onStartup: boolean;
  readonly onNetworkRestored: boolean;
  readonly incrementalMinutes: number;
  readonly refreshMinutes: number;
  readonly maxPages: number;
  readonly captureSnapshots: boolean;
  readonly newestMinutes: number;
  readonly recentMinutes: number;
  readonly olderMinutes: number;
  readonly maxDetailsPerRun: number;
  readonly unrestrictedTimeRange: boolean;
}

export interface PtiloLocalRankingToggleFieldMeta {
  readonly key: PtiloLocalRankingToggleKey;
  readonly group: "trigger" | "scope";
  readonly title: string;
  readonly subtitle: string;
}

export interface PtiloLocalRankingNumberFieldMeta {
  readonly key: PtiloLocalRankingNumberKey;
  readonly label: string;
  readonly hint: string;
  readonly min: number;
  readonly max: number;
  readonly step: number;
}

/** Exact defaults from Rust `default_collection_config()`. */
export const DEFAULT_LOCAL_RANKING_CONFIG: PtiloLocalRankingConfig = {
  automatic: false,
  onOpen: false,
  onStartup: true,
  onNetworkRestored: true,
  incrementalMinutes: 360,
  refreshMinutes: 1440,
  maxPages: 40,
  captureSnapshots: true,
  newestMinutes: 360,
  recentMinutes: 2880,
  olderMinutes: 43200,
  maxDetailsPerRun: 220,
  unrestrictedTimeRange: false,
};

export const LOCAL_RANKING_TOGGLE_FIELDS: readonly PtiloLocalRankingToggleFieldMeta[] = [
  {
    key: "automatic",
    group: "trigger",
    title: "自动采集",
    subtitle: "按设定周期在后台自动增量更新该预设",
  },
  {
    key: "onOpen",
    group: "trigger",
    title: "打开榜单时采集",
    subtitle: "切入本预设榜单时自动触发一次增量检测",
  },
  {
    key: "onStartup",
    group: "trigger",
    title: "启动时采集",
    subtitle: "应用启动并就绪后检查是否到期更新",
  },
  {
    key: "onNetworkRestored",
    group: "trigger",
    title: "网络恢复时采集",
    subtitle: "离线切回在线后自动续采未完成任务",
  },
  {
    key: "captureSnapshots",
    group: "scope",
    title: "记录热度快照",
    subtitle: "保留历次采集的热度变化，用于历史趋势对比",
  },
  {
    key: "unrestrictedTimeRange",
    group: "scope",
    title: "不限时间范围",
    subtitle: "开启后自动采集与补采不再限制投稿日期窗口，直到命中页数上限",
  },
];

/** Exact ranges and step sizes from Rust `clamp_config()` + Flutter `_ConfigBody._numbers`. */
export const LOCAL_RANKING_NUMBER_FIELDS: readonly PtiloLocalRankingNumberFieldMeta[] = [
  {
    key: "incrementalMinutes",
    label: "增量间隔（分钟）",
    hint: "15 ~ 10080",
    min: 15,
    max: 10080,
    step: 30,
  },
  {
    key: "refreshMinutes",
    label: "全量刷新间隔（分钟）",
    hint: "15 ~ 43200",
    min: 15,
    max: 43200,
    step: 120,
  },
  {
    key: "maxPages",
    label: "单次最大页数",
    hint: "1 ~ 200",
    min: 1,
    max: 200,
    step: 5,
  },
  {
    key: "maxDetailsPerRun",
    label: "单次最多更新详情",
    hint: "1 ~ 220",
    min: 1,
    max: 220,
    step: 20,
  },
  {
    key: "newestMinutes",
    label: "最新作品窗口（分钟）",
    hint: "1 ~ 43200",
    min: 1,
    max: 43200,
    step: 60,
  },
  {
    key: "recentMinutes",
    label: "近期作品窗口（分钟）",
    hint: "1 ~ 43200",
    min: 1,
    max: 43200,
    step: 120,
  },
  {
    key: "olderMinutes",
    label: "较早作品窗口（分钟）",
    hint: "1 ~ 43200",
    min: 1,
    max: 43200,
    step: 720,
  },
];

const NUMBER_BOUNDS: Readonly<
  Record<PtiloLocalRankingNumberKey, { readonly min: number; readonly max: number }>
> = {
  incrementalMinutes: { min: 15, max: 10080 },
  refreshMinutes: { min: 15, max: 43200 },
  maxPages: { min: 1, max: 200 },
  maxDetailsPerRun: { min: 1, max: 220 },
  newestMinutes: { min: 1, max: 43200 },
  recentMinutes: { min: 1, max: 43200 },
  olderMinutes: { min: 1, max: 43200 },
};

const TOGGLE_KEYS: readonly PtiloLocalRankingToggleKey[] = [
  "automatic",
  "onOpen",
  "onStartup",
  "onNetworkRestored",
  "captureSnapshots",
  "unrestrictedTimeRange",
];

const NUMBER_KEYS: readonly PtiloLocalRankingNumberKey[] = [
  "incrementalMinutes",
  "refreshMinutes",
  "maxPages",
  "maxDetailsPerRun",
  "newestMinutes",
  "recentMinutes",
  "olderMinutes",
];

export function clampLocalRankingNumber(
  key: PtiloLocalRankingNumberKey,
  value: number,
): number {
  const { min, max } = NUMBER_BOUNDS[key];
  const truncated = Math.trunc(value);
  return Math.max(min, Math.min(max, truncated));
}

/**
 * Normalizes an arbitrary raw object (e.g. loaded from `rawJson.collectionConfig`)
 * into a strict, clamped `PtiloLocalRankingConfig`. Unknown keys are stripped.
 */
export function normalizeLocalRankingConfig(
  raw?: Readonly<Record<string, unknown>> | null,
): PtiloLocalRankingConfig {
  const out: Record<string, boolean | number> = {
    ...DEFAULT_LOCAL_RANKING_CONFIG,
  };
  if (raw && typeof raw === "object") {
    for (const key of TOGGLE_KEYS) {
      const candidate = raw[key];
      if (typeof candidate === "boolean") {
        out[key] = candidate;
      }
    }
    for (const key of NUMBER_KEYS) {
      const candidate = raw[key];
      if (typeof candidate === "number" && Number.isFinite(candidate)) {
        out[key] = clampLocalRankingNumber(key, candidate);
      }
    }
  }
  return out as unknown as PtiloLocalRankingConfig;
}

/** Applies a partial patch on top of `current` and returns the clamped result. */
export function patchLocalRankingConfig(
  current: PtiloLocalRankingConfig,
  patch: Partial<Record<string, unknown>>,
): PtiloLocalRankingConfig {
  return normalizeLocalRankingConfig({ ...current, ...patch });
}

export function stepLocalRankingNumber(
  key: PtiloLocalRankingNumberKey,
  current: number,
  direction: -1 | 1,
): number {
  const meta = LOCAL_RANKING_NUMBER_FIELDS.find((f) => f.key === key);
  if (!meta) return current;
  return clampLocalRankingNumber(key, current + direction * meta.step);
}

// ---------------------------------------------------------------------------
// Run Control State Machine (mirror of collection_runs.rs)
// ---------------------------------------------------------------------------

export type CollectionRunMode =
  | "INCREMENTAL"
  | "BACKFILL"
  | "SNAPSHOT_REFRESH";

export type CollectionRunStatus =
  | "QUEUED"
  | "DISCOVERING"
  | "UPDATING"
  | "PAUSED"
  | "PARTIAL"
  | "COMPLETED"
  | "FAILED"
  | "CANCELLED";

export type CollectionControlAction = "pause" | "resume" | "cancel";

export interface CollectionRunRecord {
  readonly id: string;
  readonly presetId: string;
  readonly revisionId?: string;
  readonly sourceId?: string;
  readonly mode: CollectionRunMode;
  readonly status: CollectionRunStatus;
  readonly fromDate?: string | null;
  readonly toDate?: string | null;
  readonly unrestricted?: boolean;
  readonly pages: number;
  readonly newWorks: number;
  readonly updatedWorks: number;
  readonly nextOffset: number;
  readonly reason?: string | null;
  readonly attempts: number;
  readonly retryAt?: number | null;
  readonly autoResume?: boolean;
  readonly startedAt: number;
  readonly updatedAt: number;
}

export const ACTIVE_COLLECTION_STATUSES: ReadonlySet<CollectionRunStatus> =
  new Set(["QUEUED", "DISCOVERING", "UPDATING", "PAUSED", "PARTIAL"]);

export function isCollectionRunActive(
  status?: CollectionRunStatus | null,
): boolean {
  return status != null && ACTIVE_COLLECTION_STATUSES.has(status);
}

/** Exact mirror of `last_run_for` autoResume logic in Rust `collection_runs.rs`. */
export function isCollectionRunAutoResumable(
  run?: Pick<CollectionRunRecord, "status" | "reason" | "retryAt"> | null,
): boolean {
  if (!run) return false;
  switch (run.status) {
    case "QUEUED":
    case "DISCOVERING":
    case "UPDATING":
      return true;
    case "PAUSED":
      return (
        typeof run.retryAt === "number" &&
        Number.isFinite(run.retryAt) &&
        (run.reason === "network" || run.reason === "rate_limit")
      );
    case "PARTIAL":
      return run.reason === "page_budget";
    default:
      return false;
  }
}

/** Exact mirror of Dart `localRankingRunControllable`. */
export function isCollectionRunControllable(
  run?: Pick<
    CollectionRunRecord,
    "status" | "reason" | "retryAt" | "autoResume"
  > | null,
): boolean {
  if (!run || !isCollectionRunActive(run.status)) return false;
  const autoResume = run.autoResume ?? isCollectionRunAutoResumable(run);
  return !(run.status === "PARTIAL" && autoResume === false);
}

/** Exact mirror of Rust `backoff_ms`: max(retryAfterMs, 30s * 2^clamp(attempts, 0, 8)). */
export function computeCollectionBackoffMs(
  attempts: number,
  retryAfterMs?: number | null,
): number {
  const clamped = Math.max(0, Math.min(8, Math.trunc(attempts)));
  const exp = 30_000 * 2 ** clamped;
  const requested =
    typeof retryAfterMs === "number" && Number.isFinite(retryAfterMs)
      ? retryAfterMs
      : 0;
  return Math.max(requested, exp);
}

/** Primary action button label matching Dart `localRankingPrimaryLabel`. */
export function resolveCollectionPrimaryLabel(params: {
  readonly busy: boolean;
  readonly run?: Pick<
    CollectionRunRecord,
    "status" | "reason" | "retryAt" | "autoResume"
  > | null;
  readonly totalCount: number;
}): string {
  if (params.busy) return "暂停";
  if (isCollectionRunControllable(params.run)) return "继续采集";
  return params.totalCount > 0 ? "立即更新" : "首次补采";
}

/** Pure control transition mirroring Rust `local_ranking.run.control`. */
export function applyCollectionControlAction(
  run: CollectionRunRecord | null,
  action: CollectionControlAction,
  nowMs: number,
): { readonly changed: boolean; readonly run: CollectionRunRecord | null } {
  if (!run || !isCollectionRunActive(run.status)) {
    return { changed: false, run };
  }
  const target: CollectionRunStatus =
    action === "pause"
      ? "PAUSED"
      : action === "resume"
        ? "QUEUED"
        : "CANCELLED";
  const next: CollectionRunRecord = {
    ...run,
    status: target,
    reason: null,
    retryAt: null,
    updatedAt: Math.max(nowMs, run.updatedAt),
  };
  return {
    changed: true,
    run: {
      ...next,
      autoResume: isCollectionRunAutoResumable(next),
    },
  };
}
