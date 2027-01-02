import { mapIllustSummary } from "../src/ptiloBackendCodec";
/**
 * Pure helpers, request sequence guards, normalization utilities, and
 * preset/tag/local-filter RPC adapters extracted from `searchBackend.ts`.
 * Re-exported from `searchBackend.ts` to preserve full public API compatibility.
 */

import type { PtiloOverlayArtworkData } from "../../packages/venire-ui/src/components/cards";
import { dispatchRpc, getBackendStatus } from "../src/ptiloBackend";
import { PtiloSearchFacade } from "venire-ptilo-native";
import {
  formatSearchErrorMessage,
  resolveBackendUnavailableMessage,
} from "./searchErrorHelpers";
import { applyUsersTierCore, groupPresetsCore } from "./searchWorkspaceCore";
import type {
  AutocompleteTagItem,
  LatestTaskOutcome,
  PresetItem,
  PresetMutationResult,
  PresetsLoadResult,
  RawIllustSummary,
  SaveSearchPresetInput,
  SearchRequestChannel,
  SearchRequestGuard,
  SearchSource,
  SmartSearchRoute,
  TagListLoadResult,
} from "./searchBackendTypes";

export async function parseSmartSearchRoute(input: string): Promise<SmartSearchRoute | null> {
  const raw = await PtiloSearchFacade.parseSmartRoute(input);
  const parsed = JSON.parse(raw) as {
    ok?: boolean;
    data?: { matched?: boolean; kind?: string; id?: string };
  };
  if (!parsed?.ok || !parsed.data?.matched || !parsed.data.kind || !parsed.data.id) {
    return null;
  }
  return { kind: parsed.data.kind, id: parsed.data.id };
}

/**
 * Pure monotonic sequence guard preventing slow/out-of-order async responses
 * or stale rejections from overwriting newer search results.
 */
export function createSearchRequestGuard(): SearchRequestGuard {
  let latest = 0;
  return {
    next: () => {
      latest += 1;
      return latest;
    },
    isLatest: (seq: number) => seq === latest,
    invalidate: () => {
      latest += 1;
      return latest;
    },
    current: () => latest,
  };
}

/**
 * Runs an async task under the supplied `SearchRequestGuard` and marks the
 * outcome as `{ stale: true, seq }` if a newer request started before completion.
 * Stale rejections are swallowed so they never clobber newer UI state.
 */
export async function runLatestSearchTask<T>(
  guard: SearchRequestGuard,
  task: (seq: number) => Promise<T>,
): Promise<LatestTaskOutcome<T>> {
  const seq = guard.next();
  try {
    const value = await task(seq);
    if (!guard.isLatest(seq)) {
      return { stale: true, seq };
    }
    return { stale: false, seq, value };
  } catch (err) {
    if (!guard.isLatest(seq)) {
      return { stale: true, seq };
    }
    throw err;
  }
}

const CHANNEL_GUARDS: Record<SearchRequestChannel, SearchRequestGuard> = {
  works: createSearchRequestGuard(),
  artists: createSearchRequestGuard(),
  novels: createSearchRequestGuard(),
  local_ranking: createSearchRequestGuard(),
  history: createSearchRequestGuard(),
  presets: createSearchRequestGuard(),
};

export function getSearchChannelGuard(channel: SearchRequestChannel): SearchRequestGuard {
  return CHANNEL_GUARDS[channel];
}

export function isBackendAvailable(): { ok: boolean; error?: string } {
  const status = getBackendStatus();
  if (status.available) return { ok: true };
  return {
    ok: false,
    error: resolveBackendUnavailableMessage(status.error),
  };
}

export function mapIllust(raw: RawIllustSummary): PtiloOverlayArtworkData {
  const numId = Number(raw.id ?? 0);
  const previewUrl = (
    raw.previewUrl ??
    raw.pagePreviewUrls?.[0] ??
    raw.pageUrls?.[0] ??
    ""
  ).trim();
  const tags =
    Array.isArray(raw.tagDetails) && raw.tagDetails.length > 0
      ? raw.tagDetails
          .map((t) => (t.translatedName || t.name || "").trim())
          .filter(Boolean)
          .slice(0, 6)
          .map((name) => ({ name }))
      : (raw.tags ?? [])
          .map((t) => t.trim())
          .filter(Boolean)
          .slice(0, 6)
          .map((name) => ({ name }));

  return {
    ...mapIllustSummary(raw,previewUrl),
    id: `illust:${numId}`,
    title: (raw.title || `作品 #${numId}`).trim(),
    artistName: (raw.authorName || "未知画师").trim(),
    artistRelation: raw.authorFollowed ? "followed" : "neutral",
    bookmarkCount: Number(raw.totalBookmarks ?? 0),
    cover: previewUrl,
    pageCount: Math.max(1, Number(raw.pageCount ?? raw.pageUrls?.length ?? 1)),
    isAnimatedGif: raw.type === "ugoira",
    isR18: Boolean(raw.isR18),
    isAi: Boolean(raw.isAi),
    hasSeries: Boolean(raw.seriesId || raw.seriesTitle),
    tags,
  };
}

export function extractRawList<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === "object") {
    const rec = data as Record<string, unknown>;
    if (Array.isArray(rec.items)) return rec.items as T[];
    if (Array.isArray(rec.posts)) return rec.posts as T[];
  }
  return [];
}

export function applyUsersTier(query: string, usersTier: string, source: SearchSource): string {
  return applyUsersTierCore(query, usersTier, source);
}

export function parseMinBookmarks(raw: string): number {
  const num = Number.parseInt(raw.replace(/[^\d]/g, ""), 10);
  return Number.isFinite(num) && num > 0 ? num : 0;
}

export function normalizeCursor(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const clean = raw.trim();
  return clean.length > 0 ? clean : null;
}

export function normalizeTagList(data: unknown): AutocompleteTagItem[] {
  const rows = Array.isArray(data)
    ? data
    : data && typeof data === "object"
      ? Array.isArray((data as Record<string, unknown>).items)
        ? ((data as Record<string, unknown>).items as unknown[])
        : Array.isArray((data as Record<string, unknown>).tags)
          ? ((data as Record<string, unknown>).tags as unknown[])
          : []
      : [];
  const out: AutocompleteTagItem[] = [];
  for (const row of rows) {
    if (typeof row === "string") {
      const name = row.trim();
      if (name) out.push({ name });
    } else if (row && typeof row === "object") {
      const rec = row as Record<string, unknown>;
      const name = String(rec.name ?? rec.tag ?? "").trim();
      if (!name) continue;
      const translated =
        typeof rec.translatedName === "string" && rec.translatedName.trim()
          ? rec.translatedName.trim()
          : typeof rec.translated_name === "string" && rec.translated_name.trim()
            ? rec.translated_name.trim()
            : null;
      out.push({ name, translatedName: translated });
    }
  }
  return out;
}

const PRESET_PROVIDER_LABELS: Record<string, string> = {
  pixiv: "Pixiv 预设",
  danbooru: "Danbooru 预设",
  gelbooru: "Gelbooru 预设",
  yandere: "Yande.re 预设",
  konachan: "Konachan 预设",
};

export async function loadSearchPresets(): Promise<PresetsLoadResult> {
  const avail = isBackendAvailable();
  if (!avail.ok) {
    return { groups: [], lastLocalRankingPresetId: null, error: avail.error };
  }
  try {
    const data = await dispatchRpc<{
      items?: Array<{
        id?: string;
        name?: string;
        query?: string;
        collectedCount?: number;
        unreadNewCount?: number;
        providerId?: string;
        updatedAt?: number;
      }>;
      lastLocalRankingPresetId?: string | null;
    }>("search.presets.list", {});
    const rows = Array.isArray(data?.items) ? data.items : [];
    const items: PresetItem[] = rows
      .filter((r) => (r.name || r.query || "").trim().length > 0)
      .map((r, idx) => ({
        id: String(r.id ?? `preset-${idx}`),
        label: (r.name || r.query || "").trim(),
        query: (r.query || r.name || "").trim(),
        count: `${r.collectedCount ?? 0}篇`,
        providerId:
          typeof r.providerId === "string" && r.providerId.trim()
            ? r.providerId.trim()
            : undefined,
        updatedAt:
          typeof r.updatedAt === "number" && r.updatedAt > 0
            ? r.updatedAt
            : undefined,
        unreadCount:
          typeof r.unreadNewCount === "number" && r.unreadNewCount > 0
            ? r.unreadNewCount
            : undefined,
      }));
    const coreGroups = groupPresetsCore(items);
    let groups = coreGroups;
    if (!groups) {
      const grouped = new Map<string, PresetItem[]>();
      for (const item of items) {
        const pid = (item.providerId ?? "").toLowerCase();
        const category = PRESET_PROVIDER_LABELS[pid] ?? "已保存预设";
        const bucket = grouped.get(category);
        if (bucket) {
          bucket.push(item);
        } else {
          grouped.set(category, [item]);
        }
      }
      groups = Array.from(grouped.entries()).map(([category, bucketItems]) => ({
        category,
        icon: "hash" as const,
        items: bucketItems,
      }));
    }
    return {
      groups,
      lastLocalRankingPresetId:
        typeof data?.lastLocalRankingPresetId === "string"
          ? data.lastLocalRankingPresetId
          : null,
    };
  } catch (err) {
    return {
      groups: [],
      lastLocalRankingPresetId: null,
      error: formatSearchErrorMessage(err),
    };
  }
}

export async function fetchSearchAutocomplete(word: string): Promise<TagListLoadResult> {
  const clean = word.trim();
  if (!clean) return { items: [] };
  const avail = isBackendAvailable();
  if (!avail.ok) return { items: [], error: avail.error };
  try {
    const data = await dispatchRpc<unknown>("search.autocomplete", { word: clean });
    return { items: normalizeTagList(data) };
  } catch (err) {
    return { items: [], error: formatSearchErrorMessage(err) };
  }
}

export async function loadTrendingTags(): Promise<TagListLoadResult> {
  const avail = isBackendAvailable();
  if (!avail.ok) return { items: [], error: avail.error };
  try {
    const data = await dispatchRpc<unknown>("search.trending_tags", {});
    return { items: normalizeTagList(data) };
  } catch (err) {
    return { items: [], error: formatSearchErrorMessage(err) };
  }
}

export async function saveSearchPreset(
  preset: SaveSearchPresetInput,
): Promise<PresetMutationResult> {
  if (!preset.name.trim() && !preset.query.trim()) {
    return { ok: false, error: "预设名称与关键词不能同时为空。" };
  }
  const avail = isBackendAvailable();
  if (!avail.ok) return { ok: false, error: avail.error };
  try {
    await dispatchRpc("search.presets.save", { preset });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: formatSearchErrorMessage(err) };
  }
}

export async function deleteSearchPreset(id: string): Promise<PresetMutationResult> {
  const clean = id.trim();
  if (!clean) return { ok: false, error: "预设 ID 不能为空。" };
  const avail = isBackendAvailable();
  if (!avail.ok) return { ok: false, error: avail.error };
  try {
    await dispatchRpc("search.presets.delete", { id: clean });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: formatSearchErrorMessage(err) };
  }
}

export async function reorderSearchPresets(
  ids: readonly string[],
): Promise<PresetMutationResult> {
  const clean = ids.map((id) => id.trim()).filter(Boolean);
  if (clean.length === 0) return { ok: false, error: "排序列表不能为空。" };
  const avail = isBackendAvailable();
  if (!avail.ok) return { ok: false, error: avail.error };
  try {
    await dispatchRpc("search.presets.reorder", { ids: clean });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: formatSearchErrorMessage(err) };
  }
}

export async function markSearchPresetRead(id: string): Promise<PresetMutationResult> {
  const clean = id.trim();
  if (!clean) return { ok: false, error: "预设 ID 不能为空。" };
  const avail = isBackendAvailable();
  if (!avail.ok) return { ok: false, error: avail.error };
  try {
    await dispatchRpc("search.presets.mark_read", { id: clean });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: formatSearchErrorMessage(err) };
  }
}

export async function filterWorksLocalV3(opts: {
  items: readonly unknown[];
  minBookmarks?: number;
  ratioPattern?: string;
  aiMode?: "all" | "hide" | "only";
  startDate?: string;
  endDate?: string;
}): Promise<{ items: unknown[]; error?: string }> {
  if (!Array.isArray(opts.items) || opts.items.length === 0) {
    return { items: [] };
  }
  const avail = isBackendAvailable();
  if (!avail.ok) return { items: [], error: avail.error };
  try {
    const data = await dispatchRpc<unknown>("search.filter_v3_local", {
      items: opts.items,
      minBookmarks: opts.minBookmarks ?? 0,
      ratioPattern: opts.ratioPattern ?? "",
      aiMode: opts.aiMode ?? "all",
      startDate: opts.startDate ?? "",
      endDate: opts.endDate ?? "",
    });
    return { items: extractRawList<unknown>(data) };
  } catch (err) {
    return { items: [], error: formatSearchErrorMessage(err) };
  }
}
