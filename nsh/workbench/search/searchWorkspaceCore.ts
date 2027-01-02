/**
 * Thin TypeScript adapter over Rust Core `core/venire_state_core/src/domain/search_workspace.rs`
 * via `StateFacade.searchWorkspace(requestJson)`.
 *
 * Single source of truth for:
 * - Multi-site Booru source normalization & canonical artwork IDs
 * - `booru.search` / `booru.popular` request building (`tags: string[]`)
 * - Pixiv `users入り` tier application
 * - Search history & preset grouping
 * - Deterministic timeline bucketing
 * - Active filter counting
 */

import { StateFacade } from "venire-state-nshm";
import type {
  HistoryGroup,
  HistoryItem,
  PresetGroup,
  PresetItem,
  SearchFilterState,
  SearchSource,
} from "./searchBackendTypes";

interface SearchWorkspaceFacadeLike {
  searchWorkspace?: (requestJson: string) => string;
}

function callCore<T>(payload: Record<string, unknown>): T | null {
  try {
    const facade = StateFacade as unknown as SearchWorkspaceFacadeLike;
    if (typeof facade?.searchWorkspace !== "function") return null;
    const raw = facade.searchWorkspace(JSON.stringify(payload));
    if (typeof raw !== "string" || raw.length === 0) return null;
    const parsed = JSON.parse(raw) as T & { ok?: boolean; error?: string };
    if (parsed && typeof parsed === "object" && parsed.ok === false) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function normalizeBooruSourceKeyCore(raw: string): string {
  const res = callCore<{ key?: string }>({ op: "normalize_source", raw });
  if (typeof res?.key === "string" && res.key.length > 0) return res.key;
  const lowered = raw.trim().toLowerCase();
  if (lowered === "yande.re") return "yandere";
  if (lowered === "konachan.net") return "konachan";
  if (lowered === "konachan.com") return "konachan_com";
  return lowered.replace(/^booru\./, "");
}

export function canonicalBooruArtworkIdCore(
  sourceIdOrLabel: string,
  nativeId: string | number,
): string {
  const res = callCore<{ id?: string }>({
    op: "canonical_id",
    source: sourceIdOrLabel,
    nativeId: String(nativeId),
  });
  if (typeof res?.id === "string" && res.id.length > 0) return res.id;
  return `booru:${normalizeBooruSourceKeyCore(sourceIdOrLabel)}:${String(nativeId).trim()}`;
}

export function buildBooruSearchRequestCore(opts: {
  query: string;
  source: SearchSource;
  sortLabel: string;
  hideR18: boolean;
  page: number;
  limit: number;
}): { method: "booru.search" | "booru.popular"; params: Record<string, unknown> } | null {
  const res = callCore<{
    method?: "booru.search" | "booru.popular";
    params?: Record<string, unknown>;
  }>({
    op: "build_booru_request",
    source: opts.source,
    query: opts.query,
    sortLabel: opts.sortLabel,
    hideR18: opts.hideR18,
    page: opts.page,
    limit: opts.limit,
  });
  if (
    (res?.method === "booru.search" || res?.method === "booru.popular") &&
    res.params &&
    typeof res.params === "object"
  ) {
    return { method: res.method, params: res.params };
  }
  return null;
}

export function applyUsersTierCore(
  query: string,
  usersTier: string,
  source: SearchSource,
): string {
  const res = callCore<{ query?: string }>({
    op: "apply_users_tier",
    query,
    usersTier,
    source,
  });
  if (typeof res?.query === "string") return res.query;
  const trimmed = query.trim();
  if (source !== "Pixiv" || !usersTier || usersTier === "不限") return trimmed;
  if (/\d+users入り/.test(trimmed)) return trimmed;
  const tag = `${usersTier.replace("+", "")}users入り`;
  return trimmed ? `${trimmed} ${tag}` : tag;
}

export function groupHistoryCore(entries: readonly HistoryItem[]): HistoryGroup[] | null {
  const res = callCore<{ groups?: HistoryGroup[] }>({
    op: "group_history",
    entries: entries.map((e) => ({
      label: e.label,
      pinned: Boolean(e.pinned),
      updatedAt: e.updatedAt ?? null,
    })),
  });
  return Array.isArray(res?.groups) ? res.groups : null;
}

export function groupPresetsCore(entries: readonly PresetItem[]): PresetGroup[] | null {
  const res = callCore<{ groups?: PresetGroup[] }>({
    op: "group_presets",
    entries: entries.map((e) => ({
      id: e.id,
      label: e.label,
      query: e.query,
      count: e.count ?? null,
      providerId: e.providerId ?? null,
      updatedAt: e.updatedAt ?? null,
      unreadCount: e.unreadCount ?? null,
    })),
  });
  return Array.isArray(res?.groups) ? res.groups : null;
}

export function timelineBucketCore(ts: number | undefined, nowMs = Date.now()): string | null {
  const res = callCore<{ bucket?: string }>({
    op: "timeline_bucket",
    updatedAt: ts && ts > 0 ? ts : null,
    nowMs,
  });
  return typeof res?.bucket === "string" && res.bucket.length > 0 ? res.bucket : null;
}

export function activeFilterCountCore(filters: SearchFilterState): number | null {
  const res = callCore<{ count?: number }>({
    op: "filter_count",
    filters: {
      sort_label: filters.sortLabel,
      users_tier: filters.usersTier,
      min_bookmarks: filters.minBookmarks,
      ai_mode: filters.aiMode,
      r18_mode: filters.r18Mode,
    },
  });
  return typeof res?.count === "number" ? res.count : null;
}

export function listVisibilitySourcesCore(): readonly string[] {
  const res = callCore<{ sources?: string[] }>({ op: "visibility_sources" });
  if (Array.isArray(res?.sources) && res.sources.length === 8) {
    return res.sources;
  }
  return [
    "pixiv",
    "all_prisma",
    "pawchive",
    "kemono",
    "coomer",
    "danbooru",
    "gelbooru",
    "e621",
  ];
}

export function effectiveQueryPreviewCore(opts: {
  query: string;
  source: SearchSource;
  filters: Record<string, unknown>;
}): { query: string; activeCount: number; dateDisablesPopular: boolean } | null {
  const res = callCore<{
    query?: string;
    activeCount?: number;
    dateDisablesPopular?: boolean;
  }>({
    op: "effective_query_preview",
    query: opts.query,
    source: opts.source,
    filters: opts.filters,
  });
  if (typeof res?.query === "string") {
    return {
      query: res.query,
      activeCount: typeof res.activeCount === "number" ? res.activeCount : 0,
      dateDisablesPopular: Boolean(res.dateDisablesPopular),
    };
  }
  return null;
}
