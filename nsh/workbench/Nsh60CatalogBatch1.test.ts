/**
 * Pure contract test locking NSH-60 Batch 1 `nshm` facade contracts for Neon
 * implementation verification after 00:57.
 *
 * Predecessors:
 * - `nsh/migration/handoffs/20261229-r80_hel-nsh60-catalog-spec.md` (Batch 1A/1B/1C)
 * - `nsh/migration/handoffs/20261229-r79_hel-nsh60-gen-slice.md` (`search.gen.ts` retirement)
 * - `nsh/workbench/ext/venire-ptilo-native/src/facades.rs` (validator & envelope rules)
 *
 * Constraints:
 * - Zero `node:*` imports; uses `nsh/test` (`expect`, `test`) exclusively.
 * - Zero source edits; purely declarative contract & mirror assertions.
 */

import { expect, test } from "nsh/test";

// ---------------------------------------------------------------------------
// 1. Canonical Batch 1 Method Mapping Registry (`r80` §3 + `r79` §3)
// ---------------------------------------------------------------------------

interface FacadeMethodSpec {
  readonly facade: "PtiloSearchFacade" | "PtiloArtworkFacade" | "PtiloBooruFacade";
  readonly tsMethod: string;
  readonly rpcMethod: string;
  readonly batch: "existing" | "1A" | "1B" | "1C";
  readonly rustFn: string;
}

const BATCH_1_CONTRACT: readonly FacadeMethodSpec[] = [
  // PtiloSearchFacade: existing (`r79`)
  { facade: "PtiloSearchFacade", tsMethod: "parseSmartRoute", rpcMethod: "search.parse_smart_route", batch: "existing", rustFn: "parse_smart_route" },
  // PtiloSearchFacade: Batch 1A (`r80` §3)
  { facade: "PtiloSearchFacade", tsMethod: "autocomplete", rpcMethod: "search.autocomplete", batch: "1A", rustFn: "autocomplete" },
  { facade: "PtiloSearchFacade", tsMethod: "trendingTags", rpcMethod: "search.trending_tags", batch: "1A", rustFn: "trending_tags" },
  { facade: "PtiloSearchFacade", tsMethod: "historyList", rpcMethod: "search.history.list", batch: "1A", rustFn: "history_list" },
  { facade: "PtiloSearchFacade", tsMethod: "historyRecord", rpcMethod: "search.history.record", batch: "1A", rustFn: "history_record" },
  { facade: "PtiloSearchFacade", tsMethod: "historyRemove", rpcMethod: "search.history.remove", batch: "1A", rustFn: "history_remove" },
  { facade: "PtiloSearchFacade", tsMethod: "historyPinToggle", rpcMethod: "search.history.pin_toggle", batch: "1A", rustFn: "history_pin_toggle" },
  { facade: "PtiloSearchFacade", tsMethod: "historyClear", rpcMethod: "search.history.clear", batch: "1A", rustFn: "history_clear" },
  { facade: "PtiloSearchFacade", tsMethod: "presetsList", rpcMethod: "search.presets.list", batch: "1A", rustFn: "presets_list" },
  { facade: "PtiloSearchFacade", tsMethod: "presetsSave", rpcMethod: "search.presets.save", batch: "1A", rustFn: "presets_save" },
  { facade: "PtiloSearchFacade", tsMethod: "presetsDelete", rpcMethod: "search.presets.delete", batch: "1A", rustFn: "presets_delete" },
  { facade: "PtiloSearchFacade", tsMethod: "presetsReorder", rpcMethod: "search.presets.reorder", batch: "1A", rustFn: "presets_reorder" },
  { facade: "PtiloSearchFacade", tsMethod: "presetsMarkRead", rpcMethod: "search.presets.mark_read", batch: "1A", rustFn: "presets_mark_read" },
  { facade: "PtiloSearchFacade", tsMethod: "filterV3Local", rpcMethod: "search.filter_v3_local", batch: "1A", rustFn: "filter_v3_local" },
  { facade: "PtiloSearchFacade", tsMethod: "illustrations", rpcMethod: "search.illustrations", batch: "1A", rustFn: "illustrations" },
  { facade: "PtiloSearchFacade", tsMethod: "users", rpcMethod: "search.users", batch: "1A", rustFn: "users" },
  { facade: "PtiloSearchFacade", tsMethod: "novels", rpcMethod: "search.novels", batch: "1A", rustFn: "novels" },
  { facade: "PtiloSearchFacade", tsMethod: "unifiedMerge", rpcMethod: "search.unified_merge", batch: "1A", rustFn: "unified_merge" },

  // PtiloArtworkFacade: existing (`facades.rs`)
  { facade: "PtiloArtworkFacade", tsMethod: "mediaFetchImage", rpcMethod: "media.fetch_image", batch: "existing", rustFn: "media_fetch_image" },
  { facade: "PtiloArtworkFacade", tsMethod: "illustrationDetail", rpcMethod: "illustration.detail", batch: "existing", rustFn: "illustration_detail" },
  { facade: "PtiloArtworkFacade", tsMethod: "illustrationComments", rpcMethod: "illustration.comments", batch: "existing", rustFn: "illustration_comments" },
  { facade: "PtiloArtworkFacade", tsMethod: "bookmarkAdd", rpcMethod: "bookmark.add", batch: "existing", rustFn: "bookmark_add" },
  { facade: "PtiloArtworkFacade", tsMethod: "bookmarkRemove", rpcMethod: "bookmark.remove", batch: "existing", rustFn: "bookmark_remove" },
  { facade: "PtiloArtworkFacade", tsMethod: "keepToggle", rpcMethod: "keep.toggle", batch: "existing", rustFn: "keep_toggle" },
  { facade: "PtiloArtworkFacade", tsMethod: "userFollow", rpcMethod: "user.follow", batch: "existing", rustFn: "user_follow" },
  { facade: "PtiloArtworkFacade", tsMethod: "userUnfollow", rpcMethod: "user.unfollow", batch: "existing", rustFn: "user_unfollow" },
  // PtiloArtworkFacade: Batch 1B (`r80` §3)
  { facade: "PtiloArtworkFacade", tsMethod: "mediaFetchExternalImage", rpcMethod: "media.fetch_external_image", batch: "1B", rustFn: "media_fetch_external_image" },
  { facade: "PtiloArtworkFacade", tsMethod: "mediaPrefetchImages", rpcMethod: "media.prefetch_images", batch: "1B", rustFn: "media_prefetch_images" },
  { facade: "PtiloArtworkFacade", tsMethod: "bookmarkList", rpcMethod: "bookmark.list", batch: "1B", rustFn: "bookmark_list" },

  // PtiloBooruFacade: Batch 1C (`r80` §3 — explicit split eliminates dynamic dispatch)
  { facade: "PtiloBooruFacade", tsMethod: "search", rpcMethod: "booru.search", batch: "1C", rustFn: "search" },
  { facade: "PtiloBooruFacade", tsMethod: "popular", rpcMethod: "booru.popular", batch: "1C", rustFn: "popular" },
  { facade: "PtiloBooruFacade", tsMethod: "fanoutSearch", rpcMethod: "booru.fanout_search", batch: "1C", rustFn: "fanout_search" },
  { facade: "PtiloBooruFacade", tsMethod: "capabilities", rpcMethod: "booru.capabilities", batch: "1C", rustFn: "capabilities" },
  { facade: "PtiloBooruFacade", tsMethod: "presets", rpcMethod: "booru.presets", batch: "1C", rustFn: "presets" },
  { facade: "PtiloBooruFacade", tsMethod: "autocomplete", rpcMethod: "booru.autocomplete", batch: "1C", rustFn: "autocomplete" },
];

function snakeToCamel(snake: string): string {
  return snake.replace(/_([a-z0-9])/g, (_, ch: string) => ch.toUpperCase());
}

// ---------------------------------------------------------------------------
// 2. Contract Mirrors of `facades.rs` Validation & Envelope Helpers
// ---------------------------------------------------------------------------

const MAX_SAFE_INT = 9_007_199_254_740_991;

type ValidationResult<T> = { ok: true; value: T } | { ok: false; errorJson: string };

function invalidArgumentJson(message: string): string {
  return JSON.stringify({
    ok: false,
    error: { code: "INVALID_ARGUMENT", message },
  });
}

function validatePositiveInt(field: string, value: number): ValidationResult<number> {
  if (!Number.isFinite(value) || !Number.isInteger(value) || value <= 0 || value > MAX_SAFE_INT) {
    return { ok: false, errorJson: invalidArgumentJson(`${field} must be a positive safe integer`) };
  }
  return { ok: true, value };
}

function validateNonNegativeInt(field: string, value: number): ValidationResult<number> {
  if (!Number.isFinite(value) || !Number.isInteger(value) || value < 0 || value > MAX_SAFE_INT) {
    return { ok: false, errorJson: invalidArgumentJson(`${field} must be a non-negative safe integer`) };
  }
  return { ok: true, value };
}

function validateNonEmptyStr(field: string, value: string): ValidationResult<string> {
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return { ok: false, errorJson: invalidArgumentJson(`${field} must not be empty`) };
  }
  return { ok: true, value: trimmed };
}

function normalizeRestrict(raw: string): string {
  const trimmed = raw.trim();
  return trimmed.length === 0 ? "public" : trimmed;
}

function hasTopLevelOkKey(trimmed: string): boolean {
  if (!trimmed.startsWith("{")) return false;
  let depth = 0;
  let inString = false;
  let escape = false;
  let stringStart = 0;

  for (let i = 0; i < trimmed.length; i += 1) {
    const ch = trimmed[i];
    if (inString) {
      if (escape) {
        escape = false;
      } else if (ch === "\\") {
        escape = true;
      } else if (ch === '"') {
        inString = false;
        if (depth === 1 && trimmed.slice(stringStart, i) === "ok") {
          let j = i + 1;
          while (j < trimmed.length && /\s/.test(trimmed[j])) j += 1;
          if (trimmed[j] === ":") return true;
        }
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
      stringStart = i + 1;
    } else if (ch === "{" || ch === "[") {
      depth += 1;
    } else if (ch === "}" || ch === "]") {
      depth = Math.max(0, depth - 1);
    }
  }
  return false;
}

function normalizeRpcEnvelope(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return JSON.stringify({
      ok: false,
      error: {
        code: "EMPTY_RESPONSE",
        message: "ptilo-engine returned empty response",
      },
    });
  }
  if (hasTopLevelOkKey(trimmed)) {
    return raw;
  }
  return `{"ok":true,"data":${trimmed}}`;
}

function decodeReplyContract<T>(method: string, raw: string): T {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error(`Invalid JSON from ptilo-engine (${method}): ${raw.slice(0, 160)}`);
  }
  if (parsed && typeof parsed === "object") {
    const rec = parsed as Record<string, unknown>;
    if (rec.ok === false) {
      const errObj = rec.error as Record<string, unknown> | undefined;
      const msg =
        (typeof errObj?.message === "string" && errObj.message) ||
        (typeof rec.message === "string" && rec.message) ||
        `ptilo-engine error on ${method}`;
      throw new Error(msg);
    }
    if (rec.ok === true && "data" in rec) {
      return rec.data as T;
    }
  }
  return parsed as T;
}

/** Strict TS thin-adapter contract from `r79` §4 (rejects non-string `kind`/`id`). */
function parseSmartSearchRouteContract(raw: string): { kind: string; id: string } | null {
  const parsed = JSON.parse(raw) as {
    ok?: boolean;
    data?: { matched?: boolean; kind?: unknown; id?: unknown };
  };
  if (
    parsed?.ok !== true ||
    parsed.data?.matched !== true ||
    typeof parsed.data.kind !== "string" ||
    typeof parsed.data.id !== "string" ||
    !parsed.data.kind ||
    !parsed.data.id
  ) {
    return null;
  }
  return { kind: parsed.data.kind, id: parsed.data.id };
}

// Batch 1A / 1B / 1C parameter-encoding contracts matching `catalog.gen.ts` & `facades.rs`
function encodeSearchAutocomplete(word: string): ValidationResult<string> {
  const w = validateNonEmptyStr("word", word);
  if (!w.ok) return w;
  return { ok: true, value: JSON.stringify({ word: w.value }) };
}

function encodeSearchHistoryRecord(
  providerId: string,
  term: string,
  maxPerProvider = 20,
): ValidationResult<string> {
  const p = validateNonEmptyStr("providerId", providerId);
  if (!p.ok) return p;
  const t = validateNonEmptyStr("term", term);
  if (!t.ok) return t;
  const m = validatePositiveInt("maxPerProvider", maxPerProvider);
  if (!m.ok) return m;
  return { ok: true, value: JSON.stringify({ providerId: p.value, term: t.value, maxPerProvider: m.value }) };
}

function encodeSearchPresetsReorder(ids: readonly string[]): ValidationResult<string> {
  if (!Array.isArray(ids)) {
    return { ok: false, errorJson: invalidArgumentJson("ids must be an array") };
  }
  const clean = ids.map((id) => id.trim()).filter((id) => id.length > 0);
  if (clean.length === 0) {
    return { ok: false, errorJson: invalidArgumentJson("ids must not be empty") };
  }
  return { ok: true, value: JSON.stringify({ ids: clean }) };
}

function encodeSearchPresetsSave(preset: { name?: string; query?: string }): ValidationResult<string> {
  const name = typeof preset?.name === "string" ? preset.name.trim() : "";
  const query = typeof preset?.query === "string" ? preset.query.trim() : "";
  if (!name && !query) {
    return { ok: false, errorJson: invalidArgumentJson("preset name and query must not both be empty") };
  }
  return { ok: true, value: JSON.stringify({ preset: { ...preset, name, query } }) };
}

function encodeSearchPagedQuery(
  query: string,
  limit: number,
  offset: number,
): ValidationResult<string> {
  const q = validateNonEmptyStr("query", query);
  if (!q.ok) return q;
  const l = validatePositiveInt("limit", limit);
  if (!l.ok) return l;
  const o = validateNonNegativeInt("offset", offset);
  if (!o.ok) return o;
  return { ok: true, value: JSON.stringify({ query: q.value, limit: l.value, offset: o.value }) };
}

function encodeFilterV3Local(items: unknown, minBookmarks = 0): ValidationResult<string> {
  if (!Array.isArray(items)) {
    return { ok: false, errorJson: invalidArgumentJson("items must be an array") };
  }
  const bm = validateNonNegativeInt("minBookmarks", minBookmarks);
  if (!bm.ok) return bm;
  return { ok: true, value: JSON.stringify({ items, minBookmarks: bm.value }) };
}

function encodeMediaFetchExternalImage(url: string, sourceId?: string): ValidationResult<string> {
  const u = validateNonEmptyStr("url", url);
  if (!u.ok) return u;
  const payload: Record<string, string> = { url: u.value };
  if (typeof sourceId === "string" && sourceId.trim().length > 0) {
    payload.sourceId = sourceId.trim();
  }
  return { ok: true, value: JSON.stringify(payload) };
}

function encodeMediaPrefetchImages(urls: readonly string[], maxCount = 12): ValidationResult<string> {
  if (!Array.isArray(urls)) {
    return { ok: false, errorJson: invalidArgumentJson("urls must be an array") };
  }
  const clean = urls.map((u) => u.trim()).filter((u) => u.length > 0);
  if (clean.length === 0) {
    return { ok: false, errorJson: invalidArgumentJson("urls must not be empty") };
  }
  const m = validatePositiveInt("maxCount", maxCount);
  if (!m.ok) return m;
  return { ok: true, value: JSON.stringify({ urls: clean, maxCount: m.value }) };
}

function encodeBookmarkList(
  restrict: string,
  limit: number,
  accountId?: number,
): ValidationResult<string> {
  const l = validatePositiveInt("limit", limit);
  if (!l.ok) return l;
  const payload: Record<string, unknown> = {
    restrict: normalizeRestrict(restrict),
    limit: l.value,
  };
  if (accountId !== undefined) {
    const a = validateNonNegativeInt("accountId", accountId);
    if (!a.ok) return a;
    payload.accountId = a.value;
  }
  return { ok: true, value: JSON.stringify(payload) };
}

function encodeBooruSearch(
  sourceId: string,
  engine: string,
  tags: string,
  page: number,
  limit: number,
): ValidationResult<string> {
  const s = validateNonEmptyStr("sourceId", sourceId);
  if (!s.ok) return s;
  const e = validateNonEmptyStr("engine", engine);
  if (!e.ok) return e;
  const t = validateNonEmptyStr("tags", tags);
  if (!t.ok) return t;
  const p = validatePositiveInt("page", page);
  if (!p.ok) return p;
  const l = validatePositiveInt("limit", limit);
  if (!l.ok) return l;
  return {
    ok: true,
    value: JSON.stringify({ sourceId: s.value, engine: e.value, tags: t.value, page: p.value, limit: l.value }),
  };
}

function encodeBooruPopular(
  sourceId: string,
  engine: string,
  range: string,
  page: number,
  limit: number,
): ValidationResult<string> {
  const s = validateNonEmptyStr("sourceId", sourceId);
  if (!s.ok) return s;
  const e = validateNonEmptyStr("engine", engine);
  if (!e.ok) return e;
  const p = validatePositiveInt("page", page);
  if (!p.ok) return p;
  const l = validatePositiveInt("limit", limit);
  if (!l.ok) return l;
  const cleanRange = range.trim().length > 0 ? range.trim() : "day";
  return {
    ok: true,
    value: JSON.stringify({ sourceId: s.value, engine: e.value, range: cleanRange, page: p.value, limit: l.value }),
  };
}

function encodeBooruFanoutSearch(
  sources: readonly string[],
  page: number,
  limitPerSource: number,
): ValidationResult<string> {
  if (!Array.isArray(sources)) {
    return { ok: false, errorJson: invalidArgumentJson("sources must be an array") };
  }
  const clean = sources.map((s) => s.trim()).filter((s) => s.length > 0);
  if (clean.length === 0) {
    return { ok: false, errorJson: invalidArgumentJson("sources must not be empty") };
  }
  const p = validatePositiveInt("page", page);
  if (!p.ok) return p;
  const l = validatePositiveInt("limitPerSource", limitPerSource);
  if (!l.ok) return l;
  // Locks `sources` key per catalog.gen.ts:46 to guard against `siteIds` drift.
  return { ok: true, value: JSON.stringify({ sources: clean, page: p.value, limitPerSource: l.value }) };
}

function encodeBooruAutocomplete(
  engine: string,
  query: string,
  limit: number,
): ValidationResult<string> {
  const e = validateNonEmptyStr("engine", engine);
  if (!e.ok) return e;
  const q = validateNonEmptyStr("query", query);
  if (!q.ok) return q;
  const l = validatePositiveInt("limit", limit);
  if (!l.ok) return l;
  return { ok: true, value: JSON.stringify({ engine: e.value, query: q.value, limit: l.value }) };
}

// ---------------------------------------------------------------------------
// 3. Test Suites
// ---------------------------------------------------------------------------

test("NSH-60 R95: Batch 1 facade registry counts, unique names, and Rust->TS camelCase parity", () => {
  const searchBatch1A = BATCH_1_CONTRACT.filter((m) => m.facade === "PtiloSearchFacade" && m.batch === "1A");
  const artworkBatch1B = BATCH_1_CONTRACT.filter((m) => m.facade === "PtiloArtworkFacade" && m.batch === "1B");
  const booruBatch1C = BATCH_1_CONTRACT.filter((m) => m.facade === "PtiloBooruFacade" && m.batch === "1C");

  expect(searchBatch1A.length).toBe(17);
  expect(artworkBatch1B.length).toBe(3);
  expect(booruBatch1C.length).toBe(6);

  // Every Rust snake_case fn must deterministically generate the locked TS camelCase method name.
  for (const spec of BATCH_1_CONTRACT) {
    expect(snakeToCamel(spec.rustFn)).toBe(spec.tsMethod);
  }

  // No duplicate (facade, tsMethod) or duplicate rpcMethod across Batch 1.
  const seenFacadeMethod = new Set<string>();
  const seenRpc = new Set<string>();
  for (const spec of BATCH_1_CONTRACT) {
    const key = `${spec.facade}.${spec.tsMethod}`;
    expect(seenFacadeMethod.has(key)).toBe(false);
    seenFacadeMethod.add(key);

    expect(seenRpc.has(spec.rpcMethod)).toBe(false);
    seenRpc.add(spec.rpcMethod);
  }

  // Batch 1C must split booru.search and booru.popular into explicit facade methods.
  expect(booruBatch1C.some((m) => m.tsMethod === "search" && m.rpcMethod === "booru.search")).toBe(true);
  expect(booruBatch1C.some((m) => m.tsMethod === "popular" && m.rpcMethod === "booru.popular")).toBe(true);
  expect(booruBatch1C.some((m) => m.tsMethod === "fanoutSearch" && m.rpcMethod === "booru.fanout_search")).toBe(true);
});

test("NSH-60 R95: Shared scalar validators match facades.rs safe-int and non-empty rules", () => {
  expect(validatePositiveInt("limit", 1)).toEqual({ ok: true, value: 1 });
  expect(validatePositiveInt("limit", MAX_SAFE_INT)).toEqual({ ok: true, value: MAX_SAFE_INT });
  for (const bad of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, MAX_SAFE_INT + 1]) {
    const res = validatePositiveInt("limit", bad);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      const env = JSON.parse(res.errorJson) as { ok: boolean; error: { code: string; message: string } };
      expect(env.ok).toBe(false);
      expect(env.error.code).toBe("INVALID_ARGUMENT");
      expect(env.error.message).toBe("limit must be a positive safe integer");
    }
  }

  expect(validateNonNegativeInt("offset", 0)).toEqual({ ok: true, value: 0 });
  expect(validateNonNegativeInt("offset", 24)).toEqual({ ok: true, value: 24 });
  for (const bad of [-1, 0.25, Number.NaN, Number.NEGATIVE_INFINITY, MAX_SAFE_INT + 1]) {
    const res = validateNonNegativeInt("offset", bad);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      const env = JSON.parse(res.errorJson) as { ok: boolean; error: { code: string; message: string } };
      expect(env.error.code).toBe("INVALID_ARGUMENT");
      expect(env.error.message).toBe("offset must be a non-negative safe integer");
    }
  }

  expect(validateNonEmptyStr("word", "  sunset  ")).toEqual({ ok: true, value: "sunset" });
  for (const blank of ["", "   ", "\t\n"]) {
    const res = validateNonEmptyStr("word", blank);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      const env = JSON.parse(res.errorJson) as { ok: boolean; error: { code: string; message: string } };
      expect(env.error.code).toBe("INVALID_ARGUMENT");
      expect(env.error.message).toBe("word must not be empty");
    }
  }

  expect(normalizeRestrict("")).toBe("public");
  expect(normalizeRestrict("   ")).toBe("public");
  expect(normalizeRestrict(" private ")).toBe("private");
  expect(normalizeRestrict("all")).toBe("all");
});

test("NSH-60 R95: Batch 1A PtiloSearchFacade input validation and r79 strict route adapter", () => {
  expect(encodeSearchAutocomplete("  miku  ")).toEqual({ ok: true, value: '{"word":"miku"}' });
  expect(encodeSearchAutocomplete("   ").ok).toBe(false);

  expect(encodeSearchHistoryRecord("pixiv", " landscape ")).toEqual({
    ok: true,
    value: '{"providerId":"pixiv","term":"landscape","maxPerProvider":20}',
  });
  expect(encodeSearchHistoryRecord("", "landscape").ok).toBe(false);
  expect(encodeSearchHistoryRecord("pixiv", " ").ok).toBe(false);
  expect(encodeSearchHistoryRecord("pixiv", "ok", 0).ok).toBe(false);

  expect(encodeSearchPresetsReorder([" a ", "", "b"])).toEqual({ ok: true, value: '{"ids":["a","b"]}' });
  expect(encodeSearchPresetsReorder(["   ", ""]).ok).toBe(false);

  expect(encodeSearchPresetsSave({ name: "  Daily  ", query: "" }).ok).toBe(true);
  expect(encodeSearchPresetsSave({ name: " ", query: " " }).ok).toBe(false);

  expect(encodeSearchPagedQuery("original", 24, 0)).toEqual({
    ok: true,
    value: '{"query":"original","limit":24,"offset":0}',
  });
  expect(encodeSearchPagedQuery("", 24, 0).ok).toBe(false);
  expect(encodeSearchPagedQuery("original", 0, 0).ok).toBe(false);
  expect(encodeSearchPagedQuery("original", 24, -1).ok).toBe(false);

  expect(encodeFilterV3Local([], 0)).toEqual({ ok: true, value: '{"items":[],"minBookmarks":0}' });
  expect(encodeFilterV3Local("not-array" as unknown, 0).ok).toBe(false);
  expect(encodeFilterV3Local([], -5).ok).toBe(false);

  // `r79` §4 strict TS thin-adapter checks for PtiloSearchFacade.parseSmartRoute
  expect(
    parseSmartSearchRouteContract(JSON.stringify({ ok: true, data: { matched: true, kind: "artwork", id: "42" } })),
  ).toEqual({ kind: "artwork", id: "42" });
  expect(
    parseSmartSearchRouteContract(JSON.stringify({ ok: false, error: { code: "INVALID_ARGUMENT", message: "bad" } })),
  ).toBe(null);
  expect(
    parseSmartSearchRouteContract(JSON.stringify({ ok: true, data: { matched: false } })),
  ).toBe(null);
  expect(
    parseSmartSearchRouteContract(JSON.stringify({ ok: true, data: { matched: true, kind: "artwork", id: 42 } })),
  ).toBe(null);
  expect(
    parseSmartSearchRouteContract(JSON.stringify({ ok: true, data: { matched: true, kind: "", id: "42" } })),
  ).toBe(null);
});

test("NSH-60 R95: Batch 1B PtiloArtworkFacade & Batch 1C PtiloBooruFacade input validation", () => {
  // Batch 1B
  expect(encodeMediaFetchExternalImage(" https://example.invalid/a.png ", "danbooru")).toEqual({
    ok: true,
    value: '{"url":"https://example.invalid/a.png","sourceId":"danbooru"}',
  });
  expect(encodeMediaFetchExternalImage("   ").ok).toBe(false);

  expect(encodeMediaPrefetchImages(["https://a.invalid/1.jpg", "  "], 1)).toEqual({
    ok: true,
    value: '{"urls":["https://a.invalid/1.jpg"],"maxCount":1}',
  });
  expect(encodeMediaPrefetchImages(["  "]).ok).toBe(false);
  expect(encodeMediaPrefetchImages(["https://a.invalid/1.jpg"], 0).ok).toBe(false);

  expect(encodeBookmarkList("", 24, 0)).toEqual({
    ok: true,
    value: '{"restrict":"public","limit":24,"accountId":0}',
  });
  expect(encodeBookmarkList("private", 0).ok).toBe(false);
  expect(encodeBookmarkList("public", 24, -1).ok).toBe(false);

  // Batch 1C
  expect(encodeBooruSearch("danbooru", "danbooru", "1girl", 1, 24)).toEqual({
    ok: true,
    value: '{"sourceId":"danbooru","engine":"danbooru","tags":"1girl","page":1,"limit":24}',
  });
  expect(encodeBooruSearch("", "danbooru", "1girl", 1, 24).ok).toBe(false);
  expect(encodeBooruSearch("danbooru", "danbooru", " ", 1, 24).ok).toBe(false);
  expect(encodeBooruSearch("danbooru", "danbooru", "1girl", 0, 24).ok).toBe(false);

  expect(encodeBooruPopular("yandere", "moebooru", " ", 1, 24)).toEqual({
    ok: true,
    value: '{"sourceId":"yandere","engine":"moebooru","range":"day","page":1,"limit":24}',
  });
  expect(encodeBooruPopular("yandere", "moebooru", "week", 1, -2).ok).toBe(false);

  const fanout = encodeBooruFanoutSearch(["danbooru", " ", "gelbooru"], 1, 12);
  expect(fanout.ok).toBe(true);
  if (fanout.ok) {
    const parsed = JSON.parse(fanout.value) as Record<string, unknown>;
    expect(parsed.sources).toEqual(["danbooru", "gelbooru"]);
    expect("siteIds" in parsed).toBe(false);
  }
  expect(encodeBooruFanoutSearch(["   "], 1, 12).ok).toBe(false);
  expect(encodeBooruFanoutSearch(["danbooru"], 1, 0).ok).toBe(false);

  expect(encodeBooruAutocomplete("danbooru", "hatsune", 10)).toEqual({
    ok: true,
    value: '{"engine":"danbooru","query":"hatsune","limit":10}',
  });
  expect(encodeBooruAutocomplete("", "hatsune", 10).ok).toBe(false);
  expect(encodeBooruAutocomplete("danbooru", "", 10).ok).toBe(false);
});

test("NSH-60 R95: Error envelope normalization and decodeReply precedence mapping", () => {
  // hasTopLevelOkKey parity with `facades.rs`
  expect(hasTopLevelOkKey('{"ok":true,"data":{}}')).toBe(true);
  expect(hasTopLevelOkKey('{"items":[{"x":1}],"ok"\n:\ttrue}')).toBe(true);
  expect(hasTopLevelOkKey('{"nested":{"ok":true},"status":"ok"}')).toBe(false);
  expect(hasTopLevelOkKey('{"escaped":"\\"ok\\":true"}')).toBe(false);
  expect(hasTopLevelOkKey('[{"ok":true}]')).toBe(false);

  // normalizeRpcEnvelope: empty, bare object/array/primitive, already enveloped
  const emptyEnv = JSON.parse(normalizeRpcEnvelope("   ")) as { ok: boolean; error: { code: string } };
  expect(emptyEnv.ok).toBe(false);
  expect(emptyEnv.error.code).toBe("EMPTY_RESPONSE");

  const bareMedia = '{"url":"https://example.invalid/a.jpg","path":"/tmp/a.jpg","cached":true}';
  expect(normalizeRpcEnvelope(bareMedia)).toBe(`{"ok":true,"data":${bareMedia}}`);
  expect(normalizeRpcEnvelope("[1,2,3]")).toBe('{"ok":true,"data":[1,2,3]}');
  expect(normalizeRpcEnvelope("null")).toBe('{"ok":true,"data":null}');
  const okOnly = '{"ok":true}';
  expect(normalizeRpcEnvelope(okOnly)).toBe(okOnly);
  const invArg = invalidArgumentJson("word must not be empty");
  expect(normalizeRpcEnvelope(invArg)).toBe(invArg);

  // decodeReplyContract: error precedence & 160-char invalid JSON cap
  expect(() =>
    decodeReplyContract(
      "booru.search",
      JSON.stringify({
        ok: false,
        error: { code: "INVALID_ARGUMENT", message: "tags must not be empty" },
        message: "secondary",
      }),
    ),
  ).toThrow("tags must not be empty");

  expect(() =>
    decodeReplyContract(
      "search.illustrations",
      JSON.stringify({ ok: false, error: { message: "" }, message: "top-level msg" }),
    ),
  ).toThrow("top-level msg");

  expect(() =>
    decodeReplyContract(
      "search.presets.list",
      JSON.stringify({ ok: false, error: { code: "INTERNAL" } }),
    ),
  ).toThrow("ptilo-engine error on search.presets.list");

  const longInvalid = `${"z".repeat(160)}TRUNCATE_ME`;
  expect(() => decodeReplyContract("media.fetch_external_image", longInvalid)).toThrow(
    `Invalid JSON from ptilo-engine (media.fetch_external_image): ${"z".repeat(160)}`,
  );
});
