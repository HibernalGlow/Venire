/**
 * Unified local collection filter model & Rust `collection.filter` wire helpers.
 * Mirrors `vendor/ptilo/flutter/lib/workspace/ptilo_unified_filter.dart` 1:1.
 */

import type { PtiloActiveFilterChipItem } from "../search_workspace/ptilo_collection_filter_bar";
import type {
  PtiloReactionKeepScope,
  PtiloReactionMatchMode,
  PtiloReactionRatingScope,
} from "../reactions/ptilo_reaction_models";

export const K_COLLECTION_FILTERS_STORAGE_KEY = "collection.unifiedFiltersJson";
const MAX_PERSISTED_SCOPES = 64;

export type PtiloUnifiedKeepScope = PtiloReactionKeepScope | "kept_only";

export type PtiloSortFieldId =
  | "bookmarks"
  | "rate"
  | "views"
  | "published"
  | "pages"
  | "title"
  | "rating"
  | "formula";

export interface PtiloSortRule {
  readonly field: PtiloSortFieldId | string;
  readonly descending: boolean;
}

export interface PtiloFormulaWeights {
  readonly bookmarks: number;
  readonly views: number;
  readonly rate: number;
}

export interface PtiloReactionFilterValue {
  readonly artworkEmojiIds: readonly string[];
  readonly artworkMatchMode: PtiloReactionMatchMode;
  readonly artistEmojiIds: readonly string[];
  readonly artistMatchMode: PtiloReactionMatchMode;
  readonly keepScope: PtiloUnifiedKeepScope;
  readonly ratingScope: PtiloReactionRatingScope;
  readonly minRating: number | null;
  readonly maxRating: number | null;
}

export interface PtiloUnifiedFilter {
  readonly query: string;
  readonly tag: string | null;
  readonly sort: string;
  readonly sortRules: readonly PtiloSortRule[];
  readonly formulaWeights: PtiloFormulaWeights;
  readonly usersThreshold: string;
  readonly minBookmarks: number | null;
  readonly maxBookmarks: number | null;
  readonly timeRange: string;
  readonly startDate: string | null;
  readonly endDate: string | null;
  readonly ratioPattern: string;
  readonly resolutionBucket: string;
  readonly workType: string;
  readonly aiMode: string;
  readonly r18Mode: string;
  readonly hideBookmarked: boolean;
  readonly applyMutes: boolean;
  readonly reactionFilter: PtiloReactionFilterValue;
}

export const PTILO_FORMULA_WEIGHT_PRESETS: Readonly<
  Record<
    "balanced" | "bookmarksOnly" | "exposureOnly" | "conversionOnly",
    PtiloFormulaWeights
  >
> = {
  balanced: { bookmarks: 1.0, views: 0.01, rate: 100.0 },
  bookmarksOnly: { bookmarks: 1.0, views: 0.0, rate: 0.0 },
  exposureOnly: { bookmarks: 0.0, views: 1.0, rate: 0.0 },
  conversionOnly: { bookmarks: 0.0, views: 0.0, rate: 100.0 },
};

export const PTILO_SORT_FIELD_OPTIONS: ReadonlyArray<{
  readonly field: PtiloSortFieldId;
  readonly label: string;
  readonly shortLabel: string;
  readonly defaultDescending: boolean;
}> = [
  { field: "bookmarks", label: "收藏数", shortLabel: "收藏", defaultDescending: true },
  { field: "rate", label: "收藏率", shortLabel: "收藏率", defaultDescending: true },
  { field: "views", label: "浏览量", shortLabel: "浏览", defaultDescending: true },
  { field: "published", label: "发布时间", shortLabel: "时间", defaultDescending: true },
  { field: "pages", label: "页数", shortLabel: "页数", defaultDescending: true },
  { field: "title", label: "标题", shortLabel: "标题", defaultDescending: false },
  { field: "rating", label: "个人评分", shortLabel: "评分", defaultDescending: true },
  { field: "formula", label: "综合公式", shortLabel: "公式", defaultDescending: true },
];

export const EMPTY_PTILO_REACTION_FILTER: PtiloReactionFilterValue = {
  artworkEmojiIds: [],
  artworkMatchMode: "any",
  artistEmojiIds: [],
  artistMatchMode: "any",
  keepScope: "all",
  ratingScope: "all",
  minRating: null,
  maxRating: null,
};

export const EMPTY_PTILO_UNIFIED_FILTER: PtiloUnifiedFilter = {
  query: "",
  tag: null,
  sort: "default",
  sortRules: [],
  formulaWeights: PTILO_FORMULA_WEIGHT_PRESETS.balanced,
  usersThreshold: "none",
  minBookmarks: null,
  maxBookmarks: null,
  timeRange: "all",
  startDate: null,
  endDate: null,
  ratioPattern: "all",
  resolutionBucket: "all",
  workType: "all",
  aiMode: "all",
  r18Mode: "all",
  hideBookmarked: false,
  applyMutes: false,
  reactionFilter: EMPTY_PTILO_REACTION_FILTER,
};

function normalizeSortFieldLabel(field: string): string {
  switch (field) {
    case "bookmarks":
    case "popular_desc":
    case "bookmarks_desc":
    case "bookmarks_asc":
      return "收藏";
    case "views":
    case "views_desc":
    case "views_asc":
      return "浏览";
    case "rate":
    case "bookmark_rate_desc":
    case "bookmark_rate_asc":
      return "收藏率";
    case "published":
    case "date_desc":
    case "date_asc":
      return "时间";
    case "pages":
    case "pages_desc":
    case "pages_asc":
      return "页数";
    case "title":
    case "title_asc":
    case "title_desc":
      return "标题";
    case "rating":
    case "rating_desc":
    case "rating_asc":
      return "评分";
    case "formula":
      return "公式";
    default:
      return field;
  }
}

export function formatSortRuleShortLabel(rule: PtiloSortRule): string {
  return `${normalizeSortFieldLabel(rule.field)}${rule.descending ? "↓" : "↑"}`;
}

export function resolveEffectiveSortRules(
  filter: PtiloUnifiedFilter,
): readonly PtiloSortRule[] {
  if (filter.sortRules.length > 0) return filter.sortRules;
  switch (filter.sort) {
    case "popular_desc":
    case "bookmarks_desc":
    case "bookmarks":
      return [{ field: "bookmarks", descending: true }];
    case "bookmarks_asc":
      return [{ field: "bookmarks", descending: false }];
    case "date_desc":
    case "published":
    case "recent":
      return [{ field: "published", descending: true }];
    case "date_asc":
    case "oldest":
      return [{ field: "published", descending: false }];
    case "views_desc":
    case "views":
      return [{ field: "views", descending: true }];
    case "bookmark_rate_desc":
    case "rate":
      return [{ field: "rate", descending: true }];
    case "pages_desc":
    case "pages":
      return [{ field: "pages", descending: true }];
    case "title_asc":
    case "title":
      return [{ field: "title", descending: false }];
    case "rating":
    case "rating_desc":
      return [{ field: "rating", descending: true }];
    case "rating_asc":
      return [{ field: "rating", descending: false }];
    case "formula":
      return [{ field: "formula", descending: true }];
    default:
      return [];
  }
}

export function hasFormulaWeightsDelta(w: PtiloFormulaWeights): boolean {
  const b = PTILO_FORMULA_WEIGHT_PRESETS.balanced;
  return w.bookmarks !== b.bookmarks || w.views !== b.views || w.rate !== b.rate;
}

export function usesFormulaSort(filter: PtiloUnifiedFilter): boolean {
  return (
    filter.sort === "formula" ||
    filter.sortRules.some((r) => r.field === "formula")
  );
}

export function hasReactionRatingFilter(rf: PtiloReactionFilterValue): boolean {
  return (
    (rf.ratingScope !== "all" && rf.ratingScope.length > 0) ||
    rf.minRating !== null ||
    rf.maxRating !== null
  );
}

export function isReactionFilterActive(rf: PtiloReactionFilterValue): boolean {
  return (
    rf.artworkEmojiIds.length > 0 ||
    rf.artistEmojiIds.length > 0 ||
    (rf.keepScope !== "all" && rf.keepScope.length > 0) ||
    hasReactionRatingFilter(rf)
  );
}

function matchModeLabel(mode: PtiloReactionMatchMode): string {
  if (mode === "all") return "全部";
  if (mode === "exclude") return "排除";
  return "任一";
}

export function buildUnifiedFilterSummaryChips(
  filter: PtiloUnifiedFilter,
): readonly PtiloActiveFilterChipItem[] {
  const chips: PtiloActiveFilterChipItem[] = [];
  const q = filter.query.trim();
  if (q.length > 0) {
    chips.push({ dimKey: "query", label: `词: ${q}` });
  }
  const tag = filter.tag?.trim() ?? "";
  if (tag.length > 0) {
    chips.push({ dimKey: "tag", label: `#${tag}` });
  }
  if (filter.sortRules.length > 0) {
    chips.push({
      dimKey: "sort",
      label: `排序: ${filter.sortRules.map(formatSortRuleShortLabel).join(" › ")}`,
    });
  } else if (filter.sort !== "default" && filter.sort.trim().length > 0) {
    const labelMap: Record<string, string> = {
      popular_desc: "按收藏热度",
      bookmarks_desc: "按收藏热度",
      bookmarks: "按收藏热度",
      date_desc: "最新排序",
      published: "最新排序",
      recent: "最新排序",
      date_asc: "最早排序",
      oldest: "最早排序",
      views_desc: "按浏览量",
      views: "按浏览量",
      bookmark_rate_desc: "按收藏率",
      rate: "按收藏率",
      pages_desc: "按页数",
      pages: "按页数",
      title_asc: "按标题",
      title: "按标题",
      rating: "按评分",
      rating_desc: "按评分",
      rating_asc: "按评分↑",
      formula: "按综合公式",
    };
    chips.push({
      dimKey: "sort",
      label: labelMap[filter.sort] ?? filter.sort,
    });
  }
  if (filter.usersThreshold !== "none" && filter.usersThreshold.trim().length > 0) {
    chips.push({ dimKey: "users", label: `${filter.usersThreshold}users入り` });
  }
  if ((filter.minBookmarks ?? 0) > 0 || (filter.maxBookmarks ?? 0) > 0) {
    const min = filter.minBookmarks ?? 0;
    const max = filter.maxBookmarks;
    chips.push({
      dimKey: "bookmarks",
      label: max !== null && max > 0 ? `收藏 ${min}~${max}` : `收藏≥${min}`,
    });
  }
  if (filter.timeRange !== "all" && filter.timeRange.trim().length > 0) {
    const timeLabels: Record<string, string> = {
      "24h": "24小时内",
      "7d": "1周内",
      "1m": "1月内",
      "6m": "半年内",
      "1y": "1年内",
      custom: `${filter.startDate ?? "..."} ~ ${filter.endDate ?? "..."}`,
    };
    chips.push({
      dimKey: "time",
      label: timeLabels[filter.timeRange] ?? filter.timeRange,
    });
  } else if (
    (filter.startDate?.trim().length ?? 0) > 0 ||
    (filter.endDate?.trim().length ?? 0) > 0
  ) {
    chips.push({
      dimKey: "time",
      label: `${filter.startDate ?? "..."} ~ ${filter.endDate ?? "..."}`,
    });
  }
  if (filter.ratioPattern !== "all" && filter.ratioPattern.trim().length > 0) {
    const ratioLabels: Record<string, string> = {
      landscape: "横图",
      portrait: "竖图",
      square: "方图",
    };
    chips.push({
      dimKey: "ratio",
      label: ratioLabels[filter.ratioPattern] ?? filter.ratioPattern,
    });
  }
  if (filter.resolutionBucket !== "all" && filter.resolutionBucket.trim().length > 0) {
    const resLabels: Record<string, string> = {
      gt3000: "≥ 3000px",
      "1k_3k": "1k~3k",
      le999: "≤ 999px",
    };
    chips.push({
      dimKey: "resolution",
      label: resLabels[filter.resolutionBucket] ?? filter.resolutionBucket,
    });
  }
  if (filter.workType !== "all" && filter.workType.trim().length > 0) {
    const workLabels: Record<string, string> = {
      illust_ugoira: "插画+动图",
      illust: "仅插画",
      ugoira: "仅动图",
      manga: "仅漫画",
      novel: "仅小说",
    };
    chips.push({
      dimKey: "workType",
      label: workLabels[filter.workType] ?? filter.workType,
    });
  }
  if (filter.aiMode === "hide_ai" || filter.aiMode === "EXCLUDE_AI") {
    chips.push({ dimKey: "ai", label: "屏蔽 AI" });
  } else if (filter.aiMode === "only_ai" || filter.aiMode === "ONLY_AI") {
    chips.push({ dimKey: "ai", label: "仅看 AI" });
  }
  if (filter.r18Mode === "safe" || filter.r18Mode === "SAFE") {
    chips.push({ dimKey: "r18", label: "全年龄" });
  } else if (filter.r18Mode === "r18" || filter.r18Mode === "R18") {
    chips.push({ dimKey: "r18", label: "仅 R-18" });
  }
  if (filter.hideBookmarked) {
    chips.push({ dimKey: "bookmarked", label: "隐藏已收藏" });
  }
  if (filter.applyMutes) {
    chips.push({ dimKey: "mutes", label: "应用屏蔽规则" });
  }

  const rf = filter.reactionFilter;
  if (rf.artworkEmojiIds.length > 0) {
    chips.push({
      dimKey: "reaction_artwork",
      label: `作品反应(${matchModeLabel(rf.artworkMatchMode)}): ${rf.artworkEmojiIds.length}`,
    });
  }
  if (rf.artistEmojiIds.length > 0) {
    chips.push({
      dimKey: "reaction_artist",
      label: `画师反应(${matchModeLabel(rf.artistMatchMode)}): ${rf.artistEmojiIds.length}`,
    });
  }
  if (rf.keepScope !== "all" && rf.keepScope.length > 0) {
    const keepLabels: Record<string, string> = {
      plain_keep_only: "仅纯收藏",
      reacted_only: "仅已表态",
      kept_only: "仅已暂存",
    };
    chips.push({
      dimKey: "reaction_keep_scope",
      label: keepLabels[rf.keepScope] ?? rf.keepScope,
    });
  }
  if (hasReactionRatingFilter(rf)) {
    const min = rf.minRating;
    const max = rf.maxRating;
    const label =
      min !== null || max !== null
        ? `评分 ${(min ?? 0).toFixed(1)}~${(max ?? 10).toFixed(1)}`
        : rf.ratingScope === "unrated_only"
          ? "未评分"
          : "已评分";
    chips.push({ dimKey: "reaction_rating", label });
  }
  return chips;
}

export function countUnifiedFilterActive(filter: PtiloUnifiedFilter): number {
  return buildUnifiedFilterSummaryChips(filter).length;
}

export function isUnifiedFilterActive(filter: PtiloUnifiedFilter): boolean {
  return countUnifiedFilterActive(filter) > 0;
}

export function clearUnifiedFilterDimension(
  filter: PtiloUnifiedFilter,
  dimKey: string,
): PtiloUnifiedFilter {
  switch (dimKey) {
    case "query":
      return { ...filter, query: "" };
    case "tag":
      return { ...filter, tag: null };
    case "sort":
      return { ...filter, sort: "default", sortRules: [] };
    case "users":
      return { ...filter, usersThreshold: "none" };
    case "bookmarks":
      return { ...filter, minBookmarks: null, maxBookmarks: null };
    case "time":
      return { ...filter, timeRange: "all", startDate: null, endDate: null };
    case "ratio":
      return { ...filter, ratioPattern: "all" };
    case "resolution":
      return { ...filter, resolutionBucket: "all" };
    case "workType":
      return { ...filter, workType: "all" };
    case "ai":
      return { ...filter, aiMode: "all" };
    case "r18":
      return { ...filter, r18Mode: "all" };
    case "bookmarked":
      return { ...filter, hideBookmarked: false };
    case "mutes":
      return { ...filter, applyMutes: false };
    case "reaction_artwork":
      return {
        ...filter,
        reactionFilter: {
          ...filter.reactionFilter,
          artworkEmojiIds: [],
          artworkMatchMode: "any",
        },
      };
    case "reaction_artist":
      return {
        ...filter,
        reactionFilter: {
          ...filter.reactionFilter,
          artistEmojiIds: [],
          artistMatchMode: "any",
        },
      };
    case "reaction_keep_scope":
      return {
        ...filter,
        reactionFilter: { ...filter.reactionFilter, keepScope: "all" },
      };
    case "reaction_rating":
      return {
        ...filter,
        reactionFilter: {
          ...filter.reactionFilter,
          ratingScope: "all",
          minRating: null,
          maxRating: null,
        },
      };
    default:
      return filter;
  }
}

function serializeReactionFilter(
  rf: PtiloReactionFilterValue,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (rf.artworkEmojiIds.length > 0) {
    out.artworkEmojiIds = [...rf.artworkEmojiIds];
    if (rf.artworkMatchMode !== "any") {
      out.artworkMatchMode = rf.artworkMatchMode;
    }
  }
  if (rf.artistEmojiIds.length > 0) {
    out.artistEmojiIds = [...rf.artistEmojiIds];
    if (rf.artistMatchMode !== "any") {
      out.artistMatchMode = rf.artistMatchMode;
    }
  }
  if (rf.keepScope !== "all" && rf.keepScope.length > 0) {
    out.keepScope = rf.keepScope;
  }
  if (rf.ratingScope !== "all" && rf.ratingScope.length > 0) {
    out.ratingScope = rf.ratingScope;
  }
  if (rf.minRating !== null) out.minRating = rf.minRating;
  if (rf.maxRating !== null) out.maxRating = rf.maxRating;
  return out;
}

export function serializeUnifiedFilter(
  filter: PtiloUnifiedFilter,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (filter.query.length > 0) out.query = filter.query;
  if (filter.tag && filter.tag.length > 0) out.tag = filter.tag;
  if (filter.sort !== "default" && filter.sort.length > 0) out.sort = filter.sort;
  if (filter.sortRules.length > 0) {
    out.sortRules = filter.sortRules.map((r) => ({
      field: r.field,
      descending: r.descending,
    }));
  }
  if (hasFormulaWeightsDelta(filter.formulaWeights)) {
    out.formulaWeights = {
      bookmarks: filter.formulaWeights.bookmarks,
      views: filter.formulaWeights.views,
      rate: filter.formulaWeights.rate,
    };
  }
  if (filter.usersThreshold !== "none") out.usersThreshold = filter.usersThreshold;
  if (filter.minBookmarks !== null) out.minBookmarks = filter.minBookmarks;
  if (filter.maxBookmarks !== null) out.maxBookmarks = filter.maxBookmarks;
  if (filter.timeRange !== "all") out.timeRange = filter.timeRange;
  if (filter.startDate && filter.startDate.length > 0) out.startDate = filter.startDate;
  if (filter.endDate && filter.endDate.length > 0) out.endDate = filter.endDate;
  if (filter.ratioPattern !== "all") out.ratioPattern = filter.ratioPattern;
  if (filter.resolutionBucket !== "all") out.resolutionBucket = filter.resolutionBucket;
  if (filter.workType !== "all") out.workType = filter.workType;
  if (filter.aiMode !== "all") out.aiMode = filter.aiMode;
  if (filter.r18Mode !== "all") out.r18Mode = filter.r18Mode;
  if (filter.hideBookmarked) out.hideBookmarked = true;
  if (filter.applyMutes) out.applyMutes = true;
  if (isReactionFilterActive(filter.reactionFilter)) {
    out.reactionFilter = serializeReactionFilter(filter.reactionFilter);
  }
  return out;
}

function asTrimmedString(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function asFiniteInt(raw: unknown): number | null {
  if (typeof raw === "number" && Number.isFinite(raw)) {
    const v = Math.trunc(raw);
    return v > 0 ? v : null;
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const n = Number(trimmed);
    if (Number.isFinite(n)) {
      const v = Math.trunc(n);
      return v > 0 ? v : null;
    }
  }
  return null;
}

function asFiniteRating(raw: unknown): number | null {
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return Math.max(0, Math.min(10, Math.round(raw * 10) / 10));
  }
  return null;
}

function asMatchMode(raw: unknown): PtiloReactionMatchMode {
  return raw === "all" || raw === "exclude" ? raw : "any";
}

function asKeepScope(raw: unknown): PtiloUnifiedKeepScope {
  if (
    raw === "plain_keep_only" ||
    raw === "reacted_only" ||
    raw === "kept_only"
  ) {
    return raw;
  }
  return "all";
}

function asRatingScope(raw: unknown): PtiloReactionRatingScope {
  return raw === "rated_only" || raw === "unrated_only" ? raw : "all";
}

function asStringArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((x) => String(x ?? "").trim())
    .filter((s) => s.length > 0);
}

function normalizeAiMode(raw: unknown): string {
  const s = asTrimmedString(raw);
  if (!s) return "all";
  if (s === "EXCLUDE_AI") return "hide_ai";
  if (s === "ONLY_AI") return "only_ai";
  return s;
}

function normalizeR18Mode(raw: unknown): string {
  const s = asTrimmedString(raw);
  if (!s) return "all";
  if (s === "SAFE") return "safe";
  if (s === "R18") return "r18";
  return s;
}

export function parseUnifiedFilter(raw: unknown): PtiloUnifiedFilter {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return EMPTY_PTILO_UNIFIED_FILTER;
  }
  const obj = raw as Record<string, unknown>;
  const sortRules: PtiloSortRule[] = [];
  if (Array.isArray(obj.sortRules)) {
    for (const entry of obj.sortRules) {
      if (!entry || typeof entry !== "object") continue;
      const rec = entry as Record<string, unknown>;
      const field = asTrimmedString(rec.field);
      if (!field) continue;
      sortRules.push({
        field,
        descending: typeof rec.descending === "boolean" ? rec.descending : true,
      });
    }
  }
  let formulaWeights = PTILO_FORMULA_WEIGHT_PRESETS.balanced;
  if (obj.formulaWeights && typeof obj.formulaWeights === "object") {
    const fw = obj.formulaWeights as Record<string, unknown>;
    formulaWeights = {
      bookmarks:
        typeof fw.bookmarks === "number" && Number.isFinite(fw.bookmarks)
          ? fw.bookmarks
          : formulaWeights.bookmarks,
      views:
        typeof fw.views === "number" && Number.isFinite(fw.views)
          ? fw.views
          : formulaWeights.views,
      rate:
        typeof fw.rate === "number" && Number.isFinite(fw.rate)
          ? fw.rate
          : formulaWeights.rate,
    };
  }
  let reactionFilter = EMPTY_PTILO_REACTION_FILTER;
  if (obj.reactionFilter && typeof obj.reactionFilter === "object") {
    const rf = obj.reactionFilter as Record<string, unknown>;
    reactionFilter = {
      artworkEmojiIds: asStringArray(rf.artworkEmojiIds),
      artworkMatchMode: asMatchMode(rf.artworkMatchMode),
      artistEmojiIds: asStringArray(rf.artistEmojiIds),
      artistMatchMode: asMatchMode(rf.artistMatchMode),
      keepScope: asKeepScope(rf.keepScope),
      ratingScope: asRatingScope(rf.ratingScope),
      minRating: asFiniteRating(rf.minRating),
      maxRating: asFiniteRating(rf.maxRating),
    };
  }
  return {
    query: typeof obj.query === "string" ? obj.query : "",
    tag: asTrimmedString(obj.tag),
    sort: asTrimmedString(obj.sort) ?? "default",
    sortRules,
    formulaWeights,
    usersThreshold: asTrimmedString(obj.usersThreshold) ?? "none",
    minBookmarks: asFiniteInt(obj.minBookmarks),
    maxBookmarks: asFiniteInt(obj.maxBookmarks),
    timeRange: asTrimmedString(obj.timeRange) ?? "all",
    startDate: asTrimmedString(obj.startDate),
    endDate: asTrimmedString(obj.endDate),
    ratioPattern: asTrimmedString(obj.ratioPattern) ?? "all",
    resolutionBucket: asTrimmedString(obj.resolutionBucket) ?? "all",
    workType: asTrimmedString(obj.workType) ?? "all",
    aiMode: normalizeAiMode(obj.aiMode),
    r18Mode: normalizeR18Mode(obj.r18Mode),
    hideBookmarked: obj.hideBookmarked === true,
    applyMutes: obj.applyMutes === true,
    reactionFilter,
  };
}

export function parsePersistedCollectionFiltersMap(
  rawJson: string,
): Record<string, PtiloUnifiedFilter> {
  const trimmed = rawJson.trim();
  if (!trimmed) return {};
  try {
    const decoded: unknown = JSON.parse(trimmed);
    if (!decoded || typeof decoded !== "object" || Array.isArray(decoded)) {
      return {};
    }
    const result: Record<string, PtiloUnifiedFilter> = {};
    for (const [key, value] of Object.entries(decoded as Record<string, unknown>)) {
      const scopeKey = key.trim();
      if (!scopeKey) continue;
      const parsed = parseUnifiedFilter(value);
      if (isUnifiedFilterActive(parsed)) {
        result[scopeKey] = parsed;
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function encodePersistedCollectionFiltersMap(
  map: Readonly<Record<string, PtiloUnifiedFilter>>,
): string {
  const activeEntries = Object.entries(map).filter(([k, v]) =>
    k.trim().length > 0 && isUnifiedFilterActive(v),
  );
  const capped =
    activeEntries.length > MAX_PERSISTED_SCOPES
      ? activeEntries.slice(activeEntries.length - MAX_PERSISTED_SCOPES)
      : activeEntries;
  const out: Record<string, unknown> = {};
  for (const [key, filter] of capped) {
    out[key.trim()] = serializeUnifiedFilter(filter);
  }
  return JSON.stringify(out);
}

export interface BuildCollectionFilterRpcParamsOptions {
  readonly scope: string;
  readonly items: readonly Record<string, unknown>[];
  readonly filter: PtiloUnifiedFilter;
  readonly accountId?: number;
  readonly aiTagAssist?: boolean;
  readonly bookmarkedIds?: readonly (string | number)[];
  readonly mutedTags?: readonly string[];
  readonly mutedUserIds?: readonly number[];
  readonly mutedWorkIds?: readonly number[];
}

export function buildCollectionFilterRpcParams(
  opts: BuildCollectionFilterRpcParamsOptions,
): Record<string, unknown> {
  const f = opts.filter;
  const params: Record<string, unknown> = {
    scope: opts.scope,
    items: opts.items,
  };
  const tag = f.tag?.trim();
  if (tag) params.tag = tag;
  const query = f.query.trim();
  if (query) params.query = query;
  if (f.usersThreshold !== "none" && f.usersThreshold.trim()) {
    params.usersThreshold = f.usersThreshold.trim();
  }
  if (f.minBookmarks !== null && f.minBookmarks > 0) {
    params.minBookmarks = f.minBookmarks;
  }
  if (f.maxBookmarks !== null && f.maxBookmarks > 0) {
    params.maxBookmarks = f.maxBookmarks;
  }
  if (f.timeRange !== "all" && f.timeRange.trim()) {
    params.timeRange = f.timeRange.trim();
  }
  if (f.startDate?.trim()) params.startDate = f.startDate.trim();
  if (f.endDate?.trim()) params.endDate = f.endDate.trim();
  if (f.ratioPattern !== "all" && f.ratioPattern.trim()) {
    params.ratioPattern = f.ratioPattern.trim();
  }
  if (f.resolutionBucket !== "all" && f.resolutionBucket.trim()) {
    params.resolutionBucket = f.resolutionBucket.trim();
  }
  if (f.workType !== "all" && f.workType.trim()) {
    params.mediaType = f.workType.trim();
  }
  if (f.aiMode !== "all" && f.aiMode.trim()) {
    params.aiMode = normalizeAiMode(f.aiMode);
  }
  if (opts.aiTagAssist !== undefined) {
    params.aiTagAssist = opts.aiTagAssist;
  }
  if (f.r18Mode !== "all" && f.r18Mode.trim()) {
    params.r18Mode = normalizeR18Mode(f.r18Mode);
  }
  if (f.hideBookmarked) {
    params.hideBookmarked = true;
    if (opts.bookmarkedIds && opts.bookmarkedIds.length > 0) {
      params.bookmarkedIds = opts.bookmarkedIds;
    }
  }
  if (f.applyMutes) {
    params.applyMutes = true;
    if (opts.mutedTags && opts.mutedTags.length > 0) {
      params.mutedTags = opts.mutedTags;
    }
    if (opts.mutedUserIds && opts.mutedUserIds.length > 0) {
      params.mutedUserIds = opts.mutedUserIds;
    }
    if (opts.mutedWorkIds && opts.mutedWorkIds.length > 0) {
      params.mutedWorkIds = opts.mutedWorkIds;
    }
  }
  if (f.sortRules.length > 0) {
    params.sortRules = f.sortRules.map((r) => ({
      field: r.field,
      descending: r.descending,
    }));
  } else if (f.sort !== "default" && f.sort.trim()) {
    params.sort = f.sort.trim();
  }
  if (usesFormulaSort(f)) {
    params.formulaWeights = {
      bookmarks: f.formulaWeights.bookmarks,
      views: f.formulaWeights.views,
      rate: f.formulaWeights.rate,
    };
  }
  if (isReactionFilterActive(f.reactionFilter)) {
    params.reactionFilter = serializeReactionFilter(f.reactionFilter);
  }
  if (opts.accountId !== undefined && opts.accountId > 0) {
    params.accountId = opts.accountId;
  }
  return params;
}
