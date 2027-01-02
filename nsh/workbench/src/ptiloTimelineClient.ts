/**
 * Thin NSH TypeScript adapter for Rust Core `venire_timeline_core` via `PtiloTimelineFacade` (`NSH-49`).
 *
 * All timeline bucketing, query filtering, sorting, active-artist aggregation,
 * and pagination cursor transitions execute in Rust Core (`venire_timeline_core`).
 * TSX pages only render returned sections/items and forward user events.
 */

import * as PtiloNative from "venire-ptilo-native";
import type { LivePtiloArtwork } from "./ptiloBackend";

export type TimelineAxis = "publishedAt" | "bookmarkedAt" | "ingestedAt";
export type TimelineOrder = "descending" | "ascending";
export type TimelineGranularity =
  | "day"
  | "week"
  | "month"
  | "quarter"
  | "year"
  | "smartRelative"
  | "burst";
export type TimelineSubGroup = "none" | "artist" | "source" | "mediaKind" | "series";
export type TimelineIntraSort = "preserveOrder" | "timeDesc" | "timeAsc" | "popularityDesc";
export type TimelineSubGroupLayout = "inheritFeed" | "horizontalSwimlane";
export type TimelineQuerySort = "preserveOrder" | "newest" | "oldest" | "popularityDesc";

export interface TimelineConfig {
  readonly enabled: boolean;
  readonly axis?: TimelineAxis;
  readonly order?: TimelineOrder;
  readonly granularity?: TimelineGranularity;
  readonly subGroup?: TimelineSubGroup;
  readonly intraSort?: TimelineIntraSort;
  readonly subGroupLayout?: TimelineSubGroupLayout;
  readonly collapseAfter?: number | null;
  readonly burstGapHours?: number;
}

export interface TimelineItemInput {
  readonly id: string;
  readonly publishedAtMs?: number | null;
  readonly bookmarkedAtMs?: number | null;
  readonly ingestedAtMs?: number | null;
  readonly artistKey?: string | null;
  readonly artistLabel?: string | null;
  readonly artistAvatarUrl?: string | null;
  readonly sourceKey?: string | null;
  readonly sourceLabel?: string | null;
  readonly mediaKindKey?: string | null;
  readonly mediaKindLabel?: string | null;
  readonly seriesKey?: string | null;
  readonly seriesLabel?: string | null;
  readonly popularity?: number;
}

export interface TimelineQueryItem extends TimelineItemInput {
  readonly title?: string | null;
  readonly tags?: readonly string[];
  readonly isAi?: boolean;
  readonly isNovel?: boolean;
}

export interface TimelineQueryFilter {
  readonly mediaLens?: string | null;
  readonly artistKey?: string | null;
  readonly excludeIds?: readonly string[];
  readonly hideAi?: boolean;
  readonly minPopularity?: number | null;
  readonly queryText?: string | null;
}

export interface TimelinePaginationCursor {
  readonly sourceKind: string;
  readonly offset?: number | null;
  readonly page?: number | null;
  readonly opaqueCursor?: string | null;
  readonly hasMore: boolean;
  readonly loadedCount: number;
  readonly generation: number;
}

export interface TimelineCursorAdvanceInput {
  readonly incomingCount?: number;
  readonly rawCount?: number | null;
  readonly nextOffset?: number | null;
  readonly nextPage?: number | null;
  readonly nextCursor?: string | null;
  readonly hasMore?: boolean | null;
  readonly pageSize?: number | null;
}

export interface TimelineSubGroupBucket {
  readonly groupKey: string;
  readonly subKey: string;
  readonly label: string;
  readonly avatarUrl?: string | null;
  readonly itemIds: readonly string[];
}

export interface TimelineSection {
  readonly bucketKey: string;
  readonly bucketKind: { readonly type: string; readonly [k: string]: unknown };
  readonly anchorMs?: number | null;
  readonly isUndated: boolean;
  readonly itemIds: readonly string[];
  readonly subGroups: readonly TimelineSubGroupBucket[];
}

export interface TimelineArtistSummary {
  readonly artistKey: string;
  readonly label: string;
  readonly avatarUrl?: string | null;
  readonly count: number;
}

export interface TimelineQueryResult {
  readonly matchedIds: readonly string[];
  readonly totalInput: number;
  readonly totalMatched: number;
  readonly duplicateCount: number;
  readonly sections: readonly TimelineSection[];
  readonly activeArtists: readonly TimelineArtistSummary[];
  readonly artistGroups: readonly TimelineSubGroupBucket[];
}

export interface TimelinePageMergeResult {
  readonly mergedIds: readonly string[];
  readonly addedIds: readonly string[];
  readonly duplicateCount: number;
  readonly totalMatched: number;
  readonly sections: readonly TimelineSection[];
  readonly activeArtists: readonly TimelineArtistSummary[];
  readonly artistGroups: readonly TimelineSubGroupBucket[];
  readonly cursor: TimelinePaginationCursor;
}

export interface TimelineScopeCapabilities {
  readonly supportedAxes: readonly TimelineAxis[];
  readonly allowedSubGroups: readonly TimelineSubGroup[];
  readonly supportsHorizontalSwimlane: boolean;
  readonly supportsCollapseAfter: boolean;
  readonly supportsBurst: boolean;
}

export interface SearchTimelineEntryInput {
  readonly id: string;
  readonly timestampMs: number;
}

export interface SearchTimelineBucket {
  readonly key: string;
  readonly label: string;
  readonly itemIds: readonly string[];
}

interface NativeTimelineFacadeLike {
  evaluateQuery?: (requestJson: string) => string;
  evaluate_query?: (requestJson: string) => string;
  mergePage?: (requestJson: string) => string;
  merge_page?: (requestJson: string) => string;
  advanceCursor?: (cursorJson: string, advanceJson: string) => string;
  advance_cursor?: (cursorJson: string, advanceJson: string) => string;
  buildSections?: (
    itemsJson: string,
    configJson: string,
    nowMs: number,
    tzOffsetSeconds: number,
  ) => string;
  build_sections?: (
    itemsJson: string,
    configJson: string,
    nowMs: number,
    tzOffsetSeconds: number,
  ) => string;
  appendPageSections?: (
    existingSectionsJson: string,
    existingItemsJson: string,
    newItemsJson: string,
    configJson: string,
    nowMs: number,
    tzOffsetSeconds: number,
  ) => string;
  append_page_sections?: (
    existingSectionsJson: string,
    existingItemsJson: string,
    newItemsJson: string,
    configJson: string,
    nowMs: number,
    tzOffsetSeconds: number,
  ) => string;
  scopeCapabilities?: (scope: string) => string;
  scope_capabilities?: (scope: string) => string;
  normalizeConfig?: (scope: string, configJson: string) => string;
  normalize_config?: (scope: string, configJson: string) => string;
  groupSearchTimeline?: (
    itemsJson: string,
    nowMs: number,
    tzOffsetSeconds: number,
  ) => string;
  group_search_timeline?: (
    itemsJson: string,
    nowMs: number,
    tzOffsetSeconds: number,
  ) => string;
  getConfig?: (scope: string) => Promise<string>;
  get_config?: (scope: string) => Promise<string>;
  setConfig?: (scope: string, configJson: string) => Promise<string>;
  set_config?: (scope: string, configJson: string) => Promise<string>;
}

function getNativeFacade(): NativeTimelineFacadeLike | null {
  const mod = PtiloNative as unknown as { PtiloTimelineFacade?: NativeTimelineFacadeLike };
  return mod?.PtiloTimelineFacade ?? null;
}

function unwrapEnvelope<T>(raw: string): T | null {
  try {
    const parsed = JSON.parse(raw) as { ok?: boolean; data?: T };
    if (parsed && parsed.ok === true && parsed.data !== undefined) {
      return parsed.data;
    }
  } catch {
    // ignore malformed native payload
  }
  return null;
}

function invokeNativeSync(call: () => string): string | null {
  try {
    return call();
  } catch {
    return null;
  }
}

export function isRustTimelineCoreAvailable(): boolean {
  const facade = getNativeFacade();
  const fn = facade?.scopeCapabilities ?? facade?.scope_capabilities;
  if (!fn) return false;
  const raw = invokeNativeSync(() => fn("following"));
  return Boolean(raw && unwrapEnvelope<TimelineScopeCapabilities>(raw));
}

export function createInitialTimelineCursor(
  sourceKind: string,
  generation = 1,
): TimelinePaginationCursor {
  const isBooru = sourceKind.toLowerCase() === "booru";
  return {
    sourceKind,
    offset: isBooru ? null : 0,
    page: isBooru ? 1 : null,
    opaqueCursor: null,
    hasMore: true,
    loadedCount: 0,
    generation,
  };
}

export function resetTimelineCursor(
  prev: TimelinePaginationCursor,
  nextSourceKind?: string,
): TimelinePaginationCursor {
  return createInitialTimelineCursor(
    nextSourceKind ?? prev.sourceKind,
    prev.generation + 1,
  );
}

export function parseDateToEpochMs(raw?: string | null): number | null {
  if (!raw || !raw.trim()) return null;
  const parsed = Date.parse(raw);
  return Number.isFinite(parsed) ? parsed : null;
}

export function mapLiveArtworkToTimelineQueryItem(
  art: LivePtiloArtwork,
  isNovelFlag?: boolean,
): TimelineQueryItem {
  const tags = (art.tags ?? []).map((t) => t.name);
  const isNovel =
    isNovelFlag ??
    (art.sourceLabel.toLowerCase().includes("novel") ||
      tags.some((t) => t === "小说" || t.toLowerCase() === "novel"));
  const artistKey = art.authorId > 0 ? String(art.authorId) : art.artistName || "unknown";
  return {
    id: art.id,
    publishedAtMs: parseDateToEpochMs(art.createDate),
    artistKey,
    artistLabel: art.artistName || "Unknown",
    sourceKey: art.sourceLabel.toLowerCase(),
    sourceLabel: art.sourceLabel,
    mediaKindKey: isNovel ? "novel" : "illust",
    mediaKindLabel: isNovel ? "Novel" : "Illust",
    popularity: Math.max(0, Math.trunc(art.bookmarkCount || 0)),
    title: art.title,
    tags,
    isAi: Boolean(art.isAi),
    isNovel,
  };
}

export function evaluateTimelineQuery(params: {
  readonly items: readonly TimelineQueryItem[];
  readonly filter?: TimelineQueryFilter;
  readonly sort?: TimelineQuerySort;
  readonly config?: TimelineConfig;
  readonly nowMs?: number;
  readonly tzOffsetSeconds?: number;
}): TimelineQueryResult {
  const facade = getNativeFacade();
  const fn = facade?.evaluateQuery ?? facade?.evaluate_query;
  const nowMs = params.nowMs ?? Date.now();
  const tzOffsetSeconds = params.tzOffsetSeconds ?? -new Date().getTimezoneOffset() * 60;
  const payload = {
    items: params.items,
    filter: params.filter ?? {},
    sort: params.sort ?? "preserveOrder",
    config: params.config ?? { enabled: false },
    nowMs,
    tzOffsetSeconds,
  };
  if (fn) {
    const raw = invokeNativeSync(() => fn(JSON.stringify(payload)));
    const res = raw ? unwrapEnvelope<TimelineQueryResult>(raw) : null;
    if (res) return res;
  }
  // Minimal deterministic fallback strictly for --target test-driver VM or native-mock screenshot shims.
  return fallbackEvaluateQuery(payload);
}

export function mergeTimelinePage(params: {
  readonly existingItems: readonly TimelineQueryItem[];
  readonly newItems: readonly TimelineQueryItem[];
  readonly filter?: TimelineQueryFilter;
  readonly sort?: TimelineQuerySort;
  readonly config?: TimelineConfig;
  readonly cursor: TimelinePaginationCursor;
  readonly advance?: TimelineCursorAdvanceInput;
  readonly nowMs?: number;
  readonly tzOffsetSeconds?: number;
}): TimelinePageMergeResult {
  const facade = getNativeFacade();
  const fn = facade?.mergePage ?? facade?.merge_page;
  const nowMs = params.nowMs ?? Date.now();
  const tzOffsetSeconds = params.tzOffsetSeconds ?? -new Date().getTimezoneOffset() * 60;
  const payload = {
    existingItems: params.existingItems,
    newItems: params.newItems,
    filter: params.filter ?? {},
    sort: params.sort ?? "preserveOrder",
    config: params.config ?? { enabled: false },
    cursor: params.cursor,
    advance: params.advance ?? {},
    nowMs,
    tzOffsetSeconds,
  };
  if (fn) {
    const raw = invokeNativeSync(() => fn(JSON.stringify(payload)));
    const res = raw ? unwrapEnvelope<TimelinePageMergeResult>(raw) : null;
    if (res) return res;
  }
  return fallbackMergePage(payload);
}

export function advanceTimelineCursor(
  cursor: TimelinePaginationCursor,
  advance: TimelineCursorAdvanceInput,
): TimelinePaginationCursor {
  const facade = getNativeFacade();
  const fn = facade?.advanceCursor ?? facade?.advance_cursor;
  if (fn) {
    const raw = invokeNativeSync(() => fn(JSON.stringify(cursor), JSON.stringify(advance)));
    const res = raw ? unwrapEnvelope<TimelinePaginationCursor>(raw) : null;
    if (res) return res;
  }
  return fallbackAdvanceCursor(cursor, advance);
}

export function buildTimelineSections(
  items: readonly TimelineItemInput[],
  config: TimelineConfig,
  nowMs = Date.now(),
  tzOffsetSeconds = -new Date().getTimezoneOffset() * 60,
): readonly TimelineSection[] {
  const facade = getNativeFacade();
  const fn = facade?.buildSections ?? facade?.build_sections;
  if (fn) {
    const raw = invokeNativeSync(() =>
      fn(JSON.stringify(items), JSON.stringify(config), nowMs, tzOffsetSeconds),
    );
    const res = raw ? unwrapEnvelope<TimelineSection[]>(raw) : null;
    if (res) return res;
  }
  return [];
}

export function appendTimelinePageSections(
  existingSections: readonly TimelineSection[],
  existingItems: readonly TimelineItemInput[],
  newItems: readonly TimelineItemInput[],
  config: TimelineConfig,
  nowMs = Date.now(),
  tzOffsetSeconds = -new Date().getTimezoneOffset() * 60,
): readonly TimelineSection[] {
  const facade = getNativeFacade();
  const fn = facade?.appendPageSections ?? facade?.append_page_sections;
  if (fn) {
    const raw = invokeNativeSync(() =>
      fn(
        JSON.stringify(existingSections),
        JSON.stringify(existingItems),
        JSON.stringify(newItems),
        JSON.stringify(config),
        nowMs,
        tzOffsetSeconds,
      ),
    );
    const res = raw ? unwrapEnvelope<TimelineSection[]>(raw) : null;
    if (res) return res;
  }
  return existingSections;
}

export function getTimelineScopeCapabilities(scope: string): TimelineScopeCapabilities | null {
  const facade = getNativeFacade();
  const fn = facade?.scopeCapabilities ?? facade?.scope_capabilities;
  if (!fn) return null;
  const raw = invokeNativeSync(() => fn(scope));
  return raw ? unwrapEnvelope<TimelineScopeCapabilities>(raw) : null;
}

export function normalizeTimelineConfig(
  scope: string,
  config: TimelineConfig,
): TimelineConfig {
  const facade = getNativeFacade();
  const fn = facade?.normalizeConfig ?? facade?.normalize_config;
  if (fn) {
    const raw = invokeNativeSync(() => fn(scope, JSON.stringify(config)));
    const res = raw ? unwrapEnvelope<TimelineConfig>(raw) : null;
    if (res) return res;
  }
  return config;
}

export function groupSearchTimeline(
  items: readonly SearchTimelineEntryInput[],
  nowMs = Date.now(),
  tzOffsetSeconds = -new Date().getTimezoneOffset() * 60,
): readonly SearchTimelineBucket[] | null {
  const facade = getNativeFacade();
  const fn = facade?.groupSearchTimeline ?? facade?.group_search_timeline;
  if (!fn) return null;
  const raw = invokeNativeSync(() =>
    fn(JSON.stringify(items), nowMs, tzOffsetSeconds),
  );
  return raw ? unwrapEnvelope<SearchTimelineBucket[]>(raw) : null;
}

export async function getPersistedTimelineConfig(scope: string): Promise<TimelineConfig | null> {
  const facade = getNativeFacade();
  const fn = facade?.getConfig ?? facade?.get_config;
  if (!fn) return null;
  return unwrapEnvelope<TimelineConfig>(await fn(scope));
}

export async function setPersistedTimelineConfig(
  scope: string,
  config: TimelineConfig,
): Promise<TimelineConfig | null> {
  const facade = getNativeFacade();
  const fn = facade?.setConfig ?? facade?.set_config;
  if (!fn) return null;
  return unwrapEnvelope<TimelineConfig>(await fn(scope, JSON.stringify(config)));
}

// ---------------------------------------------------------------------------
// Minimal deterministic fallback (only used when native module is mocked out)
// ---------------------------------------------------------------------------

function fallbackAdvanceCursor(
  cursor: TimelinePaginationCursor,
  advance: TimelineCursorAdvanceInput,
): TimelinePaginationCursor {
  const incoming = advance.incomingCount ?? 0;
  const raw = advance.rawCount ?? incoming;
  const cleanCursor = advance.nextCursor?.trim() || null;
  const isBooru = cursor.sourceKind.toLowerCase() === "booru";
  const nextPage = isBooru
    ? (advance.nextPage ?? (raw === 0 ? cursor.page : (cursor.page ?? 1) + 1))
    : null;
  const nextOffset = isBooru
    ? null
    : (advance.nextOffset ?? (raw === 0 ? cursor.offset : (cursor.offset ?? 0) + raw));
  const inferredMore =
    raw === 0
      ? false
      : !isBooru && cleanCursor
        ? true
        : advance.pageSize != null
          ? raw >= advance.pageSize
          : isBooru
            ? advance.nextPage != null
            : advance.nextOffset != null;
  const hasMore = advance.hasMore != null ? Boolean(advance.hasMore && raw > 0) : inferredMore;
  return {
    sourceKind: cursor.sourceKind,
    offset: nextOffset ?? null,
    page: nextPage ?? null,
    opaqueCursor: cleanCursor,
    hasMore,
    loadedCount: cursor.loadedCount + incoming,
    generation: cursor.generation,
  };
}

function fallbackEvaluateQuery(payload: {
  readonly items: readonly TimelineQueryItem[];
  readonly filter: TimelineQueryFilter;
  readonly sort: TimelineQuerySort;
  readonly config: TimelineConfig;
}): TimelineQueryResult {
  const seen = new Set<string>();
  const deduped: TimelineQueryItem[] = [];
  let duplicateCount = 0;
  for (const item of payload.items) {
    if (seen.has(item.id)) {
      duplicateCount += 1;
    } else {
      seen.add(item.id);
      deduped.push(item);
    }
  }
  const f = payload.filter;
  const exclude = new Set(f.excludeIds ?? []);
  const q = f.queryText?.trim().toLowerCase() || null;
  const lens = f.mediaLens?.trim().toLowerCase() || null;
  const artist = f.artistKey?.trim() || null;
  const matchesLens = (it: TimelineQueryItem) =>
    !lens || lens === "all" ? true : lens === "novel" ? Boolean(it.isNovel) : !it.isNovel;

  const artistCounts = new Map<string, { label: string; avatarUrl?: string | null; count: number }>();
  for (const it of deduped) {
    if (!matchesLens(it)) continue;
    const key = it.artistKey?.trim() || it.artistLabel?.trim() || "_unknown";
    const cur = artistCounts.get(key);
    if (cur) cur.count += 1;
    else artistCounts.set(key, { label: it.artistLabel?.trim() || key, avatarUrl: it.artistAvatarUrl, count: 1 });
  }
  const activeArtists: TimelineArtistSummary[] = Array.from(artistCounts.entries())
    .map(([artistKey, v]) => ({ artistKey, label: v.label, avatarUrl: v.avatarUrl, count: v.count }))
    .sort((a, b) => b.count - a.count || a.artistKey.localeCompare(b.artistKey));

  const filtered = deduped.filter((it) => {
    if (!matchesLens(it)) return false;
    if (artist && it.artistKey?.trim() !== artist && it.artistLabel?.trim() !== artist) return false;
    if (exclude.has(it.id)) return false;
    if (f.hideAi && it.isAi) return false;
    if (f.minPopularity != null && (it.popularity ?? 0) < f.minPopularity) return false;
    if (q) {
      const hit =
        (it.title ?? "").toLowerCase().includes(q) ||
        (it.artistLabel ?? "").toLowerCase().includes(q) ||
        (it.tags ?? []).some((t) => t.toLowerCase().includes(q));
      if (!hit) return false;
    }
    return true;
  });

  const sorted = [...filtered];
  if (payload.sort === "popularityDesc") {
    sorted.sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0));
  } else if (payload.sort === "newest") {
    sorted.sort((a, b) => (b.publishedAtMs ?? -Infinity) - (a.publishedAtMs ?? -Infinity));
  } else if (payload.sort === "oldest") {
    sorted.sort((a, b) => (a.publishedAtMs ?? Infinity) - (b.publishedAtMs ?? Infinity));
  }

  const groupMap = new Map<string, { label: string; avatarUrl?: string | null; itemIds: string[] }>();
  for (const it of sorted) {
    const key = it.artistKey?.trim() || it.artistLabel?.trim() || "_unknown";
    const g = groupMap.get(key);
    if (g) g.itemIds.push(it.id);
    else groupMap.set(key, { label: it.artistLabel?.trim() || key, avatarUrl: it.artistAvatarUrl, itemIds: [it.id] });
  }
  const artistGroups: TimelineSubGroupBucket[] = Array.from(groupMap.entries()).map(
    ([subKey, g]) => ({
      groupKey: `artist::${subKey}`,
      subKey,
      label: g.label,
      avatarUrl: g.avatarUrl,
      itemIds: g.itemIds,
    }),
  );

  return {
    matchedIds: sorted.map((i) => i.id),
    totalInput: payload.items.length,
    totalMatched: sorted.length,
    duplicateCount,
    sections: [],
    activeArtists,
    artistGroups,
  };
}

function fallbackMergePage(payload: {
  readonly existingItems: readonly TimelineQueryItem[];
  readonly newItems: readonly TimelineQueryItem[];
  readonly filter: TimelineQueryFilter;
  readonly sort: TimelineQuerySort;
  readonly config: TimelineConfig;
  readonly cursor: TimelinePaginationCursor;
  readonly advance: TimelineCursorAdvanceInput;
}): TimelinePageMergeResult {
  const seen = new Set(payload.existingItems.map((i) => i.id));
  const combined = [...payload.existingItems];
  const addedIds: string[] = [];
  let duplicateCount = 0;
  for (const item of payload.newItems) {
    if (seen.has(item.id)) {
      duplicateCount += 1;
    } else {
      seen.add(item.id);
      addedIds.push(item.id);
      combined.push(item);
    }
  }
  const nextCursor = fallbackAdvanceCursor(payload.cursor, {
    ...payload.advance,
    incomingCount: payload.advance.incomingCount ?? addedIds.length,
    rawCount: payload.advance.rawCount ?? payload.newItems.length,
  });
  const evalRes = fallbackEvaluateQuery({
    items: combined,
    filter: payload.filter,
    sort: payload.sort,
    config: payload.config,
  });
  return {
    mergedIds: evalRes.matchedIds,
    addedIds,
    duplicateCount,
    totalMatched: evalRes.totalMatched,
    sections: evalRes.sections,
    activeArtists: evalRes.activeArtists,
    artistGroups: evalRes.artistGroups,
    cursor: nextCursor,
  };
}
