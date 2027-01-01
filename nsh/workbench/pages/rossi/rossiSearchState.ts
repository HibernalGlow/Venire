/**
 * Isolated search state helpers for Rossi internal comic sources.
 *
 * Isolation invariant:
 * - All persisted keys live strictly under `rossi.search.*` so Rossi's internal
 *   source search history, pinned terms, and favorite tags never mix with Ptilo,
 *   Pixiv, Booru, or other site workspaces.
 */

export const ROSSI_SEARCH_HISTORY_KEY = "rossi.search.history.v1";
export const ROSSI_SEARCH_PINNED_KEY = "rossi.search.pinned.v1";
export const ROSSI_SEARCH_FAVORITE_TAGS_KEY = "rossi.search.favoriteTags.v1";
export const ROSSI_AGGREGATE_SCOPE_KEY = "rossi:aggregate";
export const MAX_ROSSI_HISTORY_PER_SCOPE = 50;

export interface RossiSearchHistoryEntry {
  readonly term: string;
  readonly ts: number;
}

export type RossiScopedHistoryMap = Readonly<Record<string, readonly RossiSearchHistoryEntry[]>>;
export type RossiScopedPinnedMap = Readonly<Record<string, readonly string[]>>;

export interface RossiSearchKvStore {
  readonly stringValue: (key: string, fallback: string) => string;
  readonly setSettingValue: (key: string, value: unknown) => Promise<void> | void;
}

export function resolveRossiSearchScopeKey(sourcePluginId?: string): string {
  const id = sourcePluginId?.trim();
  return id && id.length > 0 ? id : ROSSI_AGGREGATE_SCOPE_KEY;
}

function parseJsonObject<T>(raw: string): Record<string, T> {
  if (!raw || !raw.trim()) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, T>)
      : {};
  } catch {
    return {};
  }
}

export function parseRossiHistoryMap(raw: string): RossiScopedHistoryMap {
  const obj = parseJsonObject<unknown>(raw);
  const out: Record<string, RossiSearchHistoryEntry[]> = {};
  for (const [scope, list] of Object.entries(obj)) {
    if (!Array.isArray(list)) continue;
    const entries: RossiSearchHistoryEntry[] = [];
    const seen = new Set<string>();
    for (const item of list) {
      if (!item || typeof item !== "object") continue;
      const row = item as Record<string, unknown>;
      const term = String(row.term ?? "").trim();
      const ts = Number(row.ts ?? 0);
      if (!term || seen.has(term)) continue;
      seen.add(term);
      entries.push({ term, ts: Number.isFinite(ts) && ts > 0 ? ts : 0 });
      if (entries.length >= MAX_ROSSI_HISTORY_PER_SCOPE) break;
    }
    if (entries.length > 0) out[scope] = entries;
  }
  return out;
}

export function parseRossiPinnedMap(raw: string): RossiScopedPinnedMap {
  const obj = parseJsonObject<unknown>(raw);
  const out: Record<string, string[]> = {};
  for (const [scope, list] of Object.entries(obj)) {
    if (!Array.isArray(list)) continue;
    const clean: string[] = [];
    const seen = new Set<string>();
    for (const item of list) {
      const term = String(item ?? "").trim();
      if (!term || seen.has(term)) continue;
      seen.add(term);
      clean.push(term);
    }
    if (clean.length > 0) out[scope] = clean;
  }
  return out;
}

export function parseRossiFavoriteTags(raw: string): readonly string[] {
  if (!raw || !raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const clean: string[] = [];
    const seen = new Set<string>();
    for (const item of parsed) {
      const tag = String(item ?? "").trim();
      if (!tag || seen.has(tag)) continue;
      seen.add(tag);
      clean.push(tag);
    }
    return clean;
  } catch {
    return [];
  }
}

export function addRossiHistoryTerm(
  map: RossiScopedHistoryMap,
  scopeKey: string,
  rawTerm: string,
  nowMs = Date.now(),
): RossiScopedHistoryMap {
  const term = rawTerm.trim();
  if (!term) return map;
  const prev = map[scopeKey] ?? [];
  const next = [
    { term, ts: nowMs },
    ...prev.filter((entry) => entry.term !== term),
  ].slice(0, MAX_ROSSI_HISTORY_PER_SCOPE);
  return { ...map, [scopeKey]: next };
}

/**
 * Records a search term in its source scope and mirrors single-source searches
 * into Rossi's isolated aggregate scope (`rossi:aggregate`) so tag clicks from
 * comic detail pages also show up in the Rossi aggregate search history.
 */
export function recordRossiScopedHistoryTerm(
  map: RossiScopedHistoryMap,
  scopeKey: string,
  rawTerm: string,
  nowMs = Date.now(),
): RossiScopedHistoryMap {
  const next = addRossiHistoryTerm(map, scopeKey, rawTerm, nowMs);
  if (scopeKey === ROSSI_AGGREGATE_SCOPE_KEY) return next;
  return addRossiHistoryTerm(next, ROSSI_AGGREGATE_SCOPE_KEY, rawTerm, nowMs);
}

export function removeRossiHistoryTerm(
  map: RossiScopedHistoryMap,
  scopeKey: string,
  rawTerm: string,
): RossiScopedHistoryMap {
  const term = rawTerm.trim();
  const prev = map[scopeKey];
  if (!prev) return map;
  return { ...map, [scopeKey]: prev.filter((entry) => entry.term !== term) };
}

export function clearRossiHistoryScope(
  map: RossiScopedHistoryMap,
  scopeKey: string,
): RossiScopedHistoryMap {
  if (!(scopeKey in map)) return map;
  const next = { ...map };
  delete next[scopeKey];
  return next;
}

export function toggleRossiPinnedTerm(
  map: RossiScopedPinnedMap,
  scopeKey: string,
  rawTerm: string,
): RossiScopedPinnedMap {
  const term = rawTerm.trim();
  if (!term) return map;
  const prev = map[scopeKey] ?? [];
  const next = prev.includes(term)
    ? prev.filter((item) => item !== term)
    : [term, ...prev];
  return { ...map, [scopeKey]: next };
}

export function toggleRossiFavoriteTag(
  tags: readonly string[],
  rawTag: string,
): readonly string[] {
  const tag = rawTag.trim();
  if (!tag) return tags;
  return tags.includes(tag)
    ? tags.filter((item) => item !== tag)
    : [tag, ...tags];
}

export function loadRossiHistoryMap(store?: RossiSearchKvStore): RossiScopedHistoryMap {
  if (!store) return {};
  return parseRossiHistoryMap(store.stringValue(ROSSI_SEARCH_HISTORY_KEY, "{}"));
}

export function loadRossiPinnedMap(store?: RossiSearchKvStore): RossiScopedPinnedMap {
  if (!store) return {};
  return parseRossiPinnedMap(store.stringValue(ROSSI_SEARCH_PINNED_KEY, "{}"));
}

export function loadRossiFavoriteTags(store?: RossiSearchKvStore): readonly string[] {
  if (!store) return [];
  return parseRossiFavoriteTags(store.stringValue(ROSSI_SEARCH_FAVORITE_TAGS_KEY, "[]"));
}

export function persistRossiHistoryMap(
  store: RossiSearchKvStore | undefined,
  map: RossiScopedHistoryMap,
): void {
  if (!store) return;
  void Promise.resolve(store.setSettingValue(ROSSI_SEARCH_HISTORY_KEY, JSON.stringify(map))).catch(() => {});
}

export function persistRossiPinnedMap(
  store: RossiSearchKvStore | undefined,
  map: RossiScopedPinnedMap,
): void {
  if (!store) return;
  void Promise.resolve(store.setSettingValue(ROSSI_SEARCH_PINNED_KEY, JSON.stringify(map))).catch(() => {});
}

export function persistRossiFavoriteTags(
  store: RossiSearchKvStore | undefined,
  tags: readonly string[],
): void {
  if (!store) return;
  void Promise.resolve(store.setSettingValue(ROSSI_SEARCH_FAVORITE_TAGS_KEY, JSON.stringify(tags))).catch(() => {});
}
