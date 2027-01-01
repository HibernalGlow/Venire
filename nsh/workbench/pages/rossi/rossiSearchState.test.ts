import { expect, test } from "bun:test";
import {
  addRossiHistoryTerm,
  clearRossiHistoryScope,
  loadRossiFavoriteTags,
  loadRossiHistoryMap,
  loadRossiPinnedMap,
  MAX_ROSSI_HISTORY_PER_SCOPE,
  persistRossiFavoriteTags,
  persistRossiHistoryMap,
  persistRossiPinnedMap,
  recordRossiScopedHistoryTerm,
  removeRossiHistoryTerm,
  resolveRossiSearchScopeKey,
  ROSSI_AGGREGATE_SCOPE_KEY,
  ROSSI_SEARCH_FAVORITE_TAGS_KEY,
  ROSSI_SEARCH_HISTORY_KEY,
  ROSSI_SEARCH_PINNED_KEY,
  toggleRossiFavoriteTag,
  toggleRossiPinnedTerm,
} from "./rossiSearchState";

function createMemoryStore(initial: Record<string, string> = {}) {
  const data = new Map<string, string>(Object.entries(initial));
  return {
    data,
    stringValue: (key: string, fallback: string) => data.get(key) ?? fallback,
    setSettingValue: (key: string, value: unknown) => {
      data.set(key, typeof value === "string" ? value : JSON.stringify(value));
    },
  };
}

test("Rossi search state keys are strictly isolated from Ptilo keys", () => {
  for (const key of [
    ROSSI_SEARCH_HISTORY_KEY,
    ROSSI_SEARCH_PINNED_KEY,
    ROSSI_SEARCH_FAVORITE_TAGS_KEY,
  ]) {
    expect(key.startsWith("rossi.search.")).toBe(true);
  }
  const store = createMemoryStore({
    searchHistory: JSON.stringify(["pixiv-tag"]),
    pinnedKeywords: JSON.stringify(["pixiv-pin"]),
    favoriteTags: JSON.stringify(["pixiv-fav"]),
  });
  expect(loadRossiHistoryMap(store)).toEqual({});
  expect(loadRossiPinnedMap(store)).toEqual({});
  expect(loadRossiFavoriteTags(store)).toEqual([]);

  const h = addRossiHistoryTerm({}, ROSSI_AGGREGATE_SCOPE_KEY, "manga-a", 100);
  persistRossiHistoryMap(store, h);
  persistRossiPinnedMap(store, toggleRossiPinnedTerm({}, ROSSI_AGGREGATE_SCOPE_KEY, "manga-pin"));
  persistRossiFavoriteTags(store, toggleRossiFavoriteTag([], "科幻"));

  expect(JSON.parse(store.data.get("searchHistory")!)).toEqual(["pixiv-tag"]);
  expect(JSON.parse(store.data.get("pinnedKeywords")!)).toEqual(["pixiv-pin"]);
  expect(JSON.parse(store.data.get("favoriteTags")!)).toEqual(["pixiv-fav"]);
});

test("history stays scoped per Rossi source and aggregate view, with dedup and cap", () => {
  const agg = resolveRossiSearchScopeKey(undefined);
  const src = resolveRossiSearchScopeKey("plugin-jm");
  expect(agg).toBe(ROSSI_AGGREGATE_SCOPE_KEY);
  expect(src).toBe("plugin-jm");

  let map = addRossiHistoryTerm({}, agg, " alpha ", 1);
  map = addRossiHistoryTerm(map, agg, "beta", 2);
  map = addRossiHistoryTerm(map, agg, "alpha", 3);
  map = addRossiHistoryTerm(map, src, "single-only", 4);

  expect(map[agg]).toEqual([
    { term: "alpha", ts: 3 },
    { term: "beta", ts: 2 },
  ]);
  expect(map[src]).toEqual([{ term: "single-only", ts: 4 }]);

  map = removeRossiHistoryTerm(map, agg, "beta");
  expect(map[agg]?.map((e) => e.term)).toEqual(["alpha"]);

  map = clearRossiHistoryScope(map, agg);
  expect(map[agg]).toBeUndefined();
  expect(map[src]?.map((e) => e.term)).toEqual(["single-only"]);

  let capped = {};
  for (let i = 0; i < MAX_ROSSI_HISTORY_PER_SCOPE + 10; i++) {
    capped = addRossiHistoryTerm(capped, agg, `term-${i}`, i + 1);
  }
  expect(loadRossiHistoryMap(createMemoryStore({ [ROSSI_SEARCH_HISTORY_KEY]: JSON.stringify(capped) }))[agg]?.length).toBe(
    MAX_ROSSI_HISTORY_PER_SCOPE,
  );
});

test("pinned keywords and favorite tags toggle cleanly", () => {
  let pinned = toggleRossiPinnedTerm({}, ROSSI_AGGREGATE_SCOPE_KEY, "短篇");
  pinned = toggleRossiPinnedTerm(pinned, ROSSI_AGGREGATE_SCOPE_KEY, "全彩");
  expect(pinned[ROSSI_AGGREGATE_SCOPE_KEY]).toEqual(["全彩", "短篇"]);
  pinned = toggleRossiPinnedTerm(pinned, ROSSI_AGGREGATE_SCOPE_KEY, "短篇");
  expect(pinned[ROSSI_AGGREGATE_SCOPE_KEY]).toEqual(["全彩"]);

  let favs = toggleRossiFavoriteTag([], "纯爱");
  favs = toggleRossiFavoriteTag(favs, "幻想");
  expect(favs).toEqual(["幻想", "纯爱"]);
  favs = toggleRossiFavoriteTag(favs, "纯爱");
  expect(favs).toEqual(["幻想"]);
});

test("single-source tag search mirrors into Rossi aggregate history while staying isolated from Ptilo", () => {
  const store = createMemoryStore({
    searchHistory: JSON.stringify(["pixiv-only"]),
  });
  let map = recordRossiScopedHistoryTerm(loadRossiHistoryMap(store), "plugin-wnacg", "纯爱", 10);
  persistRossiHistoryMap(store, map);
  // Aggregate tab performs a search without clobbering plugin-wnacg.
  map = recordRossiScopedHistoryTerm(loadRossiHistoryMap(store), ROSSI_AGGREGATE_SCOPE_KEY, "短篇", 20);
  persistRossiHistoryMap(store, map);

  const reloaded = loadRossiHistoryMap(store);
  expect(reloaded["plugin-wnacg"]).toEqual([{ term: "纯爱", ts: 10 }]);
  expect(reloaded[ROSSI_AGGREGATE_SCOPE_KEY]).toEqual([
    { term: "短篇", ts: 20 },
    { term: "纯爱", ts: 10 },
  ]);
  expect(JSON.parse(store.data.get("searchHistory")!)).toEqual(["pixiv-only"]);
});
