/**
 * Advanced Local Ranking (local capture) settings model, normalization,
 * boundary clamping, validation, and Rust payload projection.
 *
 * Covers the 7 advanced capture setting groups:
 * 1. 数据源范围 (source scope)
 * 2. 时间窗 (time window)
 * 3. 排序权重 (ranking weights & sort rules)
 * 4. 去重与过滤 (deduplication & content filters)
 * 5. 并发与节流 (concurrency & throttling)
 * 6. 重试与退避 (retry & exponential backoff)
 * 7. 结果上限 (result limits & snapshots)
 *
 * Persisted `collectionConfig` projection (`toCollectionConfigPatch`) emits
 * strictly the 13 canonical keys defined in Rust
 * `vendor/ptilo/rust/crates/ptilo-engine/src/search_presets_and_ranking/collection_runs.rs`.
 */

import {
  DEFAULT_LOCAL_RANKING_CONFIG,
  clampLocalRankingNumber,
  type PtiloLocalRankingConfig,
} from "./PtiloLocalRankingSettingsModel.ts";
import { DEFAULT_LOAD_MORE_THROTTLE_MS } from "./PtiloLocalRankingPagination.ts";

export type TimeWindowPreset =
  | "all"
  | "24h"
  | "7d"
  | "1m"
  | "6m"
  | "1y"
  | "custom";

export type MediaTypeFilter = "all" | "illust" | "manga" | "ugoira";

export type RankingSortField =
  | "bookmarks"
  | "views"
  | "rate"
  | "published"
  | "pages"
  | "title";

export interface RankingSortRule {
  readonly field: RankingSortField;
  readonly descending: boolean;
}

export interface LocalRankingSourceScopeSettings {
  readonly sourceIds: readonly string[];
  readonly includeAllPrisma: boolean;
}

export interface LocalRankingTimeWindowSettings {
  readonly unrestrictedTimeRange: boolean;
  readonly preset: TimeWindowPreset;
  readonly startDate: string | null;
  readonly endDate: string | null;
  readonly newestMinutes: number;
  readonly recentMinutes: number;
  readonly olderMinutes: number;
}

export interface LocalRankingWeightsSettings {
  readonly bookmarks: number;
  readonly views: number;
  readonly bookmarkRate: number;
  readonly recency: number;
  readonly sortRules: readonly RankingSortRule[];
}

export interface LocalRankingDedupFilterSettings {
  readonly dedupByWorkId: boolean;
  readonly hideAi: boolean;
  readonly hideR18: boolean;
  readonly mediaType: MediaTypeFilter;
  readonly minBookmarks: number;
  readonly knownTailStopCount: number;
}

export interface LocalRankingConcurrencySettings {
  readonly maxConcurrentPages: number;
  readonly requestIntervalMs: number;
  readonly loadMoreThrottleMs: number;
  readonly incrementalMinutes: number;
  readonly refreshMinutes: number;
}

export interface LocalRankingRetrySettings {
  readonly maxAttempts: number;
  readonly baseBackoffMs: number;
  readonly respectRetryAfter: boolean;
  readonly retryOnNetwork: boolean;
  readonly retryOnRateLimit: boolean;
}

export interface LocalRankingLimitsSettings {
  readonly maxPages: number;
  readonly maxDetailsPerRun: number;
  readonly pageLimit: number;
  readonly windowPageLimit: number;
  readonly captureSnapshots: boolean;
}

export interface PtiloLocalRankingAdvancedSettings {
  readonly sourceScope: LocalRankingSourceScopeSettings;
  readonly timeWindow: LocalRankingTimeWindowSettings;
  readonly rankingWeights: LocalRankingWeightsSettings;
  readonly dedupAndFilter: LocalRankingDedupFilterSettings;
  readonly concurrencyThrottle: LocalRankingConcurrencySettings;
  readonly retryPolicy: LocalRankingRetrySettings;
  readonly resultLimits: LocalRankingLimitsSettings;
}

export interface NumericBound {
  readonly min: number;
  readonly max: number;
  readonly step: number;
}

export const ADVANCED_BOUNDS = {
  newestMinutes: { min: 1, max: 43_200, step: 60 },
  recentMinutes: { min: 1, max: 43_200, step: 120 },
  olderMinutes: { min: 1, max: 43_200, step: 720 },
  weight: { min: 0, max: 100, step: 5 },
  minBookmarks: { min: 0, max: 1_000_000, step: 100 },
  knownTailStopCount: { min: 1, max: 20, step: 1 },
  maxConcurrentPages: { min: 1, max: 8, step: 1 },
  requestIntervalMs: { min: 0, max: 10_000, step: 100 },
  loadMoreThrottleMs: { min: 0, max: 5_000, step: 100 },
  incrementalMinutes: { min: 15, max: 10_080, step: 30 },
  refreshMinutes: { min: 15, max: 43_200, step: 120 },
  maxAttempts: { min: 0, max: 8, step: 1 },
  baseBackoffMs: { min: 1_000, max: 300_000, step: 5_000 },
  maxPages: { min: 1, max: 200, step: 5 },
  maxDetailsPerRun: { min: 1, max: 220, step: 20 },
  pageLimit: { min: 1, max: 500, step: 20 },
  windowPageLimit: { min: 1, max: 50, step: 5 },
} as const satisfies Record<string, NumericBound>;

export const VALID_TIME_WINDOW_PRESETS: readonly TimeWindowPreset[] = [
  "all",
  "24h",
  "7d",
  "1m",
  "6m",
  "1y",
  "custom",
];

export const VALID_MEDIA_TYPES: readonly MediaTypeFilter[] = [
  "all",
  "illust",
  "manga",
  "ugoira",
];

export const VALID_SORT_FIELDS: readonly RankingSortField[] = [
  "bookmarks",
  "views",
  "rate",
  "published",
  "pages",
  "title",
];

export const DEFAULT_SOURCE_OPTIONS: readonly string[] = [
  "pixiv",
  "danbooru",
  "gelbooru",
  "yandere",
  "sankaku",
];

export const DEFAULT_ADVANCED_SETTINGS: PtiloLocalRankingAdvancedSettings = {
  sourceScope: {
    sourceIds: ["pixiv"],
    includeAllPrisma: false,
  },
  timeWindow: {
    unrestrictedTimeRange: DEFAULT_LOCAL_RANKING_CONFIG.unrestrictedTimeRange,
    preset: "all",
    startDate: null,
    endDate: null,
    newestMinutes: DEFAULT_LOCAL_RANKING_CONFIG.newestMinutes,
    recentMinutes: DEFAULT_LOCAL_RANKING_CONFIG.recentMinutes,
    olderMinutes: DEFAULT_LOCAL_RANKING_CONFIG.olderMinutes,
  },
  rankingWeights: {
    bookmarks: 50,
    views: 20,
    bookmarkRate: 20,
    recency: 10,
    sortRules: [
      { field: "bookmarks", descending: true },
      { field: "published", descending: true },
    ],
  },
  dedupAndFilter: {
    dedupByWorkId: true,
    hideAi: false,
    hideR18: false,
    mediaType: "all",
    minBookmarks: 0,
    knownTailStopCount: 5,
  },
  concurrencyThrottle: {
    maxConcurrentPages: 2,
    requestIntervalMs: 400,
    loadMoreThrottleMs: DEFAULT_LOAD_MORE_THROTTLE_MS,
    incrementalMinutes: DEFAULT_LOCAL_RANKING_CONFIG.incrementalMinutes,
    refreshMinutes: DEFAULT_LOCAL_RANKING_CONFIG.refreshMinutes,
  },
  retryPolicy: {
    maxAttempts: 4,
    baseBackoffMs: 30_000,
    respectRetryAfter: true,
    retryOnNetwork: true,
    retryOnRateLimit: true,
  },
  resultLimits: {
    maxPages: DEFAULT_LOCAL_RANKING_CONFIG.maxPages,
    maxDetailsPerRun: DEFAULT_LOCAL_RANKING_CONFIG.maxDetailsPerRun,
    pageLimit: 60,
    windowPageLimit: 40,
    captureSnapshots: DEFAULT_LOCAL_RANKING_CONFIG.captureSnapshots,
  },
};

export interface ValidationIssue {
  readonly severity: "error" | "warning";
  readonly field: string;
  readonly message: string;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function clampBound(value: number, bound: NumericBound): number {
  const truncated = Math.trunc(value);
  return Math.max(bound.min, Math.min(bound.max, truncated));
}

export function stepBound(
  current: number,
  bound: NumericBound,
  direction: -1 | 1,
): number {
  return clampBound(current + direction * bound.step, bound);
}

export function isValidIsoDate(raw: string | null | undefined): boolean {
  if (!raw || typeof raw !== "string") return false;
  const trimmed = raw.trim();
  if (!ISO_DATE_RE.test(trimmed)) return false;
  const [y, m, d] = trimmed.split("-").map((part) => Number.parseInt(part, 10));
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const parsed = new Date(Date.UTC(y, m - 1, d));
  return (
    parsed.getUTCFullYear() === y &&
    parsed.getUTCMonth() === m - 1 &&
    parsed.getUTCDate() === d
  );
}

export function normalizeSourceIds(raw: unknown): readonly string[] {
  if (!Array.isArray(raw)) {
    return DEFAULT_ADVANCED_SETTINGS.sourceScope.sourceIds;
  }
  const seen = new Set<string>();
  const out: string[] = [];
  for (const entry of raw) {
    if (typeof entry !== "string") continue;
    const normalized = entry.trim().toLowerCase();
    if (!normalized || normalized === "all_prisma" || seen.has(normalized)) {
      continue;
    }
    seen.add(normalized);
    out.push(normalized);
  }
  return out.length > 0 ? out : ["pixiv"];
}

function readInt(
  obj: Readonly<Record<string, unknown>> | undefined,
  key: string,
  fallback: number,
  bound: NumericBound,
): number {
  const raw = obj?.[key];
  if (typeof raw !== "number" || !Number.isFinite(raw)) {
    return fallback;
  }
  return clampBound(raw, bound);
}

function readBool(
  obj: Readonly<Record<string, unknown>> | undefined,
  key: string,
  fallback: boolean,
): boolean {
  const raw = obj?.[key];
  return typeof raw === "boolean" ? raw : fallback;
}

function normalizeSortRules(raw: unknown): readonly RankingSortRule[] {
  if (!Array.isArray(raw)) {
    return DEFAULT_ADVANCED_SETTINGS.rankingWeights.sortRules;
  }
  const seen = new Set<RankingSortField>();
  const out: RankingSortRule[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const rec = entry as Readonly<Record<string, unknown>>;
    const field = rec.field;
    if (
      typeof field !== "string" ||
      !(VALID_SORT_FIELDS as readonly string[]).includes(field)
    ) {
      continue;
    }
    const typedField = field as RankingSortField;
    if (seen.has(typedField)) continue;
    seen.add(typedField);
    out.push({
      field: typedField,
      descending: typeof rec.descending === "boolean" ? rec.descending : true,
    });
  }
  return out.length > 0
    ? out
    : DEFAULT_ADVANCED_SETTINGS.rankingWeights.sortRules;
}

function normalizeDateField(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  return trimmed.length === 0 ? null : trimmed;
}

export function normalizeAdvancedSettings(
  raw?: Readonly<Record<string, unknown>> | null,
): PtiloLocalRankingAdvancedSettings {
  const src = raw && typeof raw === "object" ? raw : {};
  const scopeRaw = src.sourceScope as Readonly<Record<string, unknown>> | undefined;
  const timeRaw = src.timeWindow as Readonly<Record<string, unknown>> | undefined;
  const weightRaw = src.rankingWeights as Readonly<Record<string, unknown>> | undefined;
  const dedupRaw = src.dedupAndFilter as Readonly<Record<string, unknown>> | undefined;
  const concRaw = src.concurrencyThrottle as Readonly<Record<string, unknown>> | undefined;
  const retryRaw = src.retryPolicy as Readonly<Record<string, unknown>> | undefined;
  const limitRaw = src.resultLimits as Readonly<Record<string, unknown>> | undefined;

  const presetRaw = timeRaw?.preset;
  const preset: TimeWindowPreset =
    typeof presetRaw === "string" &&
    (VALID_TIME_WINDOW_PRESETS as readonly string[]).includes(presetRaw)
      ? (presetRaw as TimeWindowPreset)
      : DEFAULT_ADVANCED_SETTINGS.timeWindow.preset;

  const mediaRaw = dedupRaw?.mediaType;
  const mediaType: MediaTypeFilter =
    typeof mediaRaw === "string" &&
    (VALID_MEDIA_TYPES as readonly string[]).includes(mediaRaw)
      ? (mediaRaw as MediaTypeFilter)
      : DEFAULT_ADVANCED_SETTINGS.dedupAndFilter.mediaType;

  return {
    sourceScope: {
      sourceIds: normalizeSourceIds(scopeRaw?.sourceIds),
      includeAllPrisma: readBool(
        scopeRaw,
        "includeAllPrisma",
        DEFAULT_ADVANCED_SETTINGS.sourceScope.includeAllPrisma,
      ),
    },
    timeWindow: {
      unrestrictedTimeRange: readBool(
        timeRaw,
        "unrestrictedTimeRange",
        DEFAULT_ADVANCED_SETTINGS.timeWindow.unrestrictedTimeRange,
      ),
      preset,
      startDate: normalizeDateField(timeRaw?.startDate),
      endDate: normalizeDateField(timeRaw?.endDate),
      newestMinutes: readInt(
        timeRaw,
        "newestMinutes",
        DEFAULT_ADVANCED_SETTINGS.timeWindow.newestMinutes,
        ADVANCED_BOUNDS.newestMinutes,
      ),
      recentMinutes: readInt(
        timeRaw,
        "recentMinutes",
        DEFAULT_ADVANCED_SETTINGS.timeWindow.recentMinutes,
        ADVANCED_BOUNDS.recentMinutes,
      ),
      olderMinutes: readInt(
        timeRaw,
        "olderMinutes",
        DEFAULT_ADVANCED_SETTINGS.timeWindow.olderMinutes,
        ADVANCED_BOUNDS.olderMinutes,
      ),
    },
    rankingWeights: {
      bookmarks: readInt(
        weightRaw,
        "bookmarks",
        DEFAULT_ADVANCED_SETTINGS.rankingWeights.bookmarks,
        ADVANCED_BOUNDS.weight,
      ),
      views: readInt(
        weightRaw,
        "views",
        DEFAULT_ADVANCED_SETTINGS.rankingWeights.views,
        ADVANCED_BOUNDS.weight,
      ),
      bookmarkRate: readInt(
        weightRaw,
        "bookmarkRate",
        DEFAULT_ADVANCED_SETTINGS.rankingWeights.bookmarkRate,
        ADVANCED_BOUNDS.weight,
      ),
      recency: readInt(
        weightRaw,
        "recency",
        DEFAULT_ADVANCED_SETTINGS.rankingWeights.recency,
        ADVANCED_BOUNDS.weight,
      ),
      sortRules: normalizeSortRules(weightRaw?.sortRules),
    },
    dedupAndFilter: {
      dedupByWorkId: readBool(
        dedupRaw,
        "dedupByWorkId",
        DEFAULT_ADVANCED_SETTINGS.dedupAndFilter.dedupByWorkId,
      ),
      hideAi: readBool(
        dedupRaw,
        "hideAi",
        DEFAULT_ADVANCED_SETTINGS.dedupAndFilter.hideAi,
      ),
      hideR18: readBool(
        dedupRaw,
        "hideR18",
        DEFAULT_ADVANCED_SETTINGS.dedupAndFilter.hideR18,
      ),
      mediaType,
      minBookmarks: readInt(
        dedupRaw,
        "minBookmarks",
        DEFAULT_ADVANCED_SETTINGS.dedupAndFilter.minBookmarks,
        ADVANCED_BOUNDS.minBookmarks,
      ),
      knownTailStopCount: readInt(
        dedupRaw,
        "knownTailStopCount",
        DEFAULT_ADVANCED_SETTINGS.dedupAndFilter.knownTailStopCount,
        ADVANCED_BOUNDS.knownTailStopCount,
      ),
    },
    concurrencyThrottle: {
      maxConcurrentPages: readInt(
        concRaw,
        "maxConcurrentPages",
        DEFAULT_ADVANCED_SETTINGS.concurrencyThrottle.maxConcurrentPages,
        ADVANCED_BOUNDS.maxConcurrentPages,
      ),
      requestIntervalMs: readInt(
        concRaw,
        "requestIntervalMs",
        DEFAULT_ADVANCED_SETTINGS.concurrencyThrottle.requestIntervalMs,
        ADVANCED_BOUNDS.requestIntervalMs,
      ),
      loadMoreThrottleMs: readInt(
        concRaw,
        "loadMoreThrottleMs",
        DEFAULT_ADVANCED_SETTINGS.concurrencyThrottle.loadMoreThrottleMs,
        ADVANCED_BOUNDS.loadMoreThrottleMs,
      ),
      incrementalMinutes: readInt(
        concRaw,
        "incrementalMinutes",
        DEFAULT_ADVANCED_SETTINGS.concurrencyThrottle.incrementalMinutes,
        ADVANCED_BOUNDS.incrementalMinutes,
      ),
      refreshMinutes: readInt(
        concRaw,
        "refreshMinutes",
        DEFAULT_ADVANCED_SETTINGS.concurrencyThrottle.refreshMinutes,
        ADVANCED_BOUNDS.refreshMinutes,
      ),
    },
    retryPolicy: {
      maxAttempts: readInt(
        retryRaw,
        "maxAttempts",
        DEFAULT_ADVANCED_SETTINGS.retryPolicy.maxAttempts,
        ADVANCED_BOUNDS.maxAttempts,
      ),
      baseBackoffMs: readInt(
        retryRaw,
        "baseBackoffMs",
        DEFAULT_ADVANCED_SETTINGS.retryPolicy.baseBackoffMs,
        ADVANCED_BOUNDS.baseBackoffMs,
      ),
      respectRetryAfter: readBool(
        retryRaw,
        "respectRetryAfter",
        DEFAULT_ADVANCED_SETTINGS.retryPolicy.respectRetryAfter,
      ),
      retryOnNetwork: readBool(
        retryRaw,
        "retryOnNetwork",
        DEFAULT_ADVANCED_SETTINGS.retryPolicy.retryOnNetwork,
      ),
      retryOnRateLimit: readBool(
        retryRaw,
        "retryOnRateLimit",
        DEFAULT_ADVANCED_SETTINGS.retryPolicy.retryOnRateLimit,
      ),
    },
    resultLimits: {
      maxPages: readInt(
        limitRaw,
        "maxPages",
        DEFAULT_ADVANCED_SETTINGS.resultLimits.maxPages,
        ADVANCED_BOUNDS.maxPages,
      ),
      maxDetailsPerRun: readInt(
        limitRaw,
        "maxDetailsPerRun",
        DEFAULT_ADVANCED_SETTINGS.resultLimits.maxDetailsPerRun,
        ADVANCED_BOUNDS.maxDetailsPerRun,
      ),
      pageLimit: readInt(
        limitRaw,
        "pageLimit",
        DEFAULT_ADVANCED_SETTINGS.resultLimits.pageLimit,
        ADVANCED_BOUNDS.pageLimit,
      ),
      windowPageLimit: readInt(
        limitRaw,
        "windowPageLimit",
        DEFAULT_ADVANCED_SETTINGS.resultLimits.windowPageLimit,
        ADVANCED_BOUNDS.windowPageLimit,
      ),
      captureSnapshots: readBool(
        limitRaw,
        "captureSnapshots",
        DEFAULT_ADVANCED_SETTINGS.resultLimits.captureSnapshots,
      ),
    },
  };
}

/** Normalized percentage shares (`0..100`) for the 4 ranking weight signals. */
export function computeWeightRatios(
  weights: LocalRankingWeightsSettings,
): {
  readonly total: number;
  readonly bookmarksPct: number;
  readonly viewsPct: number;
  readonly bookmarkRatePct: number;
  readonly recencyPct: number;
} {
  const total =
    weights.bookmarks + weights.views + weights.bookmarkRate + weights.recency;
  if (total <= 0) {
    return {
      total: 0,
      bookmarksPct: 0,
      viewsPct: 0,
      bookmarkRatePct: 0,
      recencyPct: 0,
    };
  }
  return {
    total,
    bookmarksPct: Math.round((weights.bookmarks / total) * 100),
    viewsPct: Math.round((weights.views / total) * 100),
    bookmarkRatePct: Math.round((weights.bookmarkRate / total) * 100),
    recencyPct: Math.round((weights.recency / total) * 100),
  };
}

/** Exponential backoff aligned with Rust `collection_runs.rs::backoff_ms`. */
export function computeAdvancedBackoffMs(
  policy: Pick<LocalRankingRetrySettings, "maxAttempts" | "baseBackoffMs" | "respectRetryAfter">,
  attempts: number,
  retryAfterMs?: number | null,
): number {
  const clamped = Math.max(0, Math.min(policy.maxAttempts, Math.trunc(attempts)));
  const exp = policy.baseBackoffMs * 2 ** clamped;
  const requested =
    policy.respectRetryAfter &&
    typeof retryAfterMs === "number" &&
    Number.isFinite(retryAfterMs)
      ? retryAfterMs
      : 0;
  return Math.max(requested, exp);
}

/** Cross-field boundary validation for inline UI banners and pre-save checks. */
export function validateAdvancedSettings(
  settings: PtiloLocalRankingAdvancedSettings,
): readonly ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (settings.sourceScope.sourceIds.length === 0) {
    issues.push({
      severity: "error",
      field: "sourceScope.sourceIds",
      message: "至少需要保留一个数据源",
    });
  }

  const tw = settings.timeWindow;
  if (!tw.unrestrictedTimeRange && tw.preset === "custom") {
    if (tw.startDate && !isValidIsoDate(tw.startDate)) {
      issues.push({
        severity: "error",
        field: "timeWindow.startDate",
        message: "起始日期格式应为 YYYY-MM-DD",
      });
    }
    if (tw.endDate && !isValidIsoDate(tw.endDate)) {
      issues.push({
        severity: "error",
        field: "timeWindow.endDate",
        message: "结束日期格式应为 YYYY-MM-DD",
      });
    }
    if (
      tw.startDate &&
      tw.endDate &&
      isValidIsoDate(tw.startDate) &&
      isValidIsoDate(tw.endDate) &&
      tw.startDate > tw.endDate
    ) {
      issues.push({
        severity: "error",
        field: "timeWindow.startDate",
        message: "起始日期不能晚于结束日期",
      });
    }
  }

  if (tw.newestMinutes > tw.recentMinutes) {
    issues.push({
      severity: "warning",
      field: "timeWindow.newestMinutes",
      message: "最新作品窗口大于近期作品窗口，建议保持递增",
    });
  }
  if (tw.recentMinutes > tw.olderMinutes) {
    issues.push({
      severity: "warning",
      field: "timeWindow.recentMinutes",
      message: "近期作品窗口大于较早作品窗口，建议保持递增",
    });
  }

  const { total } = computeWeightRatios(settings.rankingWeights);
  if (total === 0) {
    issues.push({
      severity: "warning",
      field: "rankingWeights",
      message: "全部排序权重均为 0，将回落到收藏数降序",
    });
  }

  if (
    settings.concurrencyThrottle.incrementalMinutes >
    settings.concurrencyThrottle.refreshMinutes
  ) {
    issues.push({
      severity: "warning",
      field: "concurrencyThrottle.incrementalMinutes",
      message: "增量间隔大于全量刷新间隔",
    });
  }

  if (
    settings.retryPolicy.maxAttempts === 0 &&
    (settings.retryPolicy.retryOnNetwork || settings.retryPolicy.retryOnRateLimit)
  ) {
    issues.push({
      severity: "warning",
      field: "retryPolicy.maxAttempts",
      message: "最大重试次数为 0，断流或限流后不会自动重试",
    });
  }

  if (
    settings.resultLimits.windowPageLimit > settings.resultLimits.maxPages
  ) {
    issues.push({
      severity: "warning",
      field: "resultLimits.windowPageLimit",
      message: "单窗分页上限大于单次总页数上限，将优先命中总页数上限",
    });
  }

  return issues;
}

/**
 * Projects advanced settings down to the exact canonical 13-field Rust
 * `rawJson.collectionConfig` object for `local_ranking.config.set`.
 */
export function toCollectionConfigPatch(
  settings: PtiloLocalRankingAdvancedSettings,
  base: PtiloLocalRankingConfig = DEFAULT_LOCAL_RANKING_CONFIG,
): PtiloLocalRankingConfig {
  return {
    automatic: base.automatic,
    onOpen: base.onOpen,
    onStartup: base.onStartup,
    onNetworkRestored: base.onNetworkRestored,
    captureSnapshots: settings.resultLimits.captureSnapshots,
    unrestrictedTimeRange: settings.timeWindow.unrestrictedTimeRange,
    incrementalMinutes: clampLocalRankingNumber(
      "incrementalMinutes",
      settings.concurrencyThrottle.incrementalMinutes,
    ),
    refreshMinutes: clampLocalRankingNumber(
      "refreshMinutes",
      settings.concurrencyThrottle.refreshMinutes,
    ),
    maxPages: clampLocalRankingNumber("maxPages", settings.resultLimits.maxPages),
    maxDetailsPerRun: clampLocalRankingNumber(
      "maxDetailsPerRun",
      settings.resultLimits.maxDetailsPerRun,
    ),
    newestMinutes: clampLocalRankingNumber(
      "newestMinutes",
      settings.timeWindow.newestMinutes,
    ),
    recentMinutes: clampLocalRankingNumber(
      "recentMinutes",
      settings.timeWindow.recentMinutes,
    ),
    olderMinutes: clampLocalRankingNumber(
      "olderMinutes",
      settings.timeWindow.olderMinutes,
    ),
  };
}

/** Projects query-time fields to Rust `local_ranking.list` (`list_query.rs`). */
export function toListQueryParams(
  settings: PtiloLocalRankingAdvancedSettings,
): Readonly<Record<string, unknown>> {
  const sourceId = settings.sourceScope.includeAllPrisma
    ? "all_prisma"
    : settings.sourceScope.sourceIds[0] ?? "pixiv";
  const timeRange = settings.timeWindow.unrestrictedTimeRange
    ? "all"
    : settings.timeWindow.preset;
  const params: Record<string, unknown> = {
    sourceId,
    timeRange,
    hideAi: settings.dedupAndFilter.hideAi,
    hideR18: settings.dedupAndFilter.hideR18,
    minBookmarks: settings.dedupAndFilter.minBookmarks,
    mediaType: settings.dedupAndFilter.mediaType,
    sortRules: settings.rankingWeights.sortRules.map((r) => ({
      field: r.field,
      descending: r.descending,
    })),
    limit: clampBound(settings.resultLimits.pageLimit, ADVANCED_BOUNDS.pageLimit),
  };
  if (timeRange === "custom") {
    if (isValidIsoDate(settings.timeWindow.startDate)) {
      params.startDate = settings.timeWindow.startDate;
    }
    if (isValidIsoDate(settings.timeWindow.endDate)) {
      params.endDate = settings.timeWindow.endDate;
    }
  }
  return params;
}
