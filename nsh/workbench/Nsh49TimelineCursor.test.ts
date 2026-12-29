/**
 * Standalone pure unit tests for existing `nsh/` timeline bucketing, pagination
 * cursor guard, and local filter/sort helpers (NSH-49 Slice 1).
 *
 * Covers helpers verified read-only in `20261229-r80_hel-nsh49-timeline-spec.md`:
 * - `search/searchBackendHelpers.ts`: sequence guard, stale suppression, cursor/tag/query normalization
 * - `pages/ptilo_following_page_shared.tsx`: timeline bucketing & active artist extraction
 * - `pages/ptilo_library_page_shared.tsx` & `ptilo_library_page_fixtures.tsx`: local filter/sort & ID dedupe
 * - `packages/venire-ui/src/components/search_workspace/PtiloSearchHistoryAdapters.tsx`:
 *   timeline bucketing (`today` / `yesterday` / `last_7_days` / `this_month` / `earlier` / `unknown`)
 *   and tag-category grouping
 * - `src/ptilo/catalog.gen.ts`: compile-time verification of `timeline.*` RPC method names
 *
 * Note: zero source modifications; tests lock current helper behavior and edge cases
 * ahead of Rust Core (`venire_timeline_core`) adapter wiring.
 */

import { expect, test } from "nsh/test";
import {
  ptiloGroupSearchItemsByCategory,
  ptiloGroupSearchItemsByTimeline,
  ptiloHasCategorizedSearchGroups,
  ptiloSortTagCategories,
} from "../packages/venire-ui/src/components/search_workspace/PtiloSearchHistoryAdapters";
import {
  artistKeyOf,
  extractFollowingActiveArtists,
  groupArtworksByTimeBucket,
  isNovelArtwork,
} from "./pages/ptilo_following_page_shared";
import {
  filterAndSortLibraryBookmarks,
  filterAndSortLibraryKeepWorks,
  filterLibraryFolders,
  filterLibraryHistory,
  filterLibrarySiteTags,
  mergeUniqueIds,
  nextLibrarySortKey,
  type LibraryArtworkItem,
  type LibraryCurationFolder,
  type LibraryHistoryItem,
  type LibraryTagEntry,
} from "./pages/ptilo_library_page_shared";
import { matchesHistoryTime } from "./pages/ptilo_library_page_fixtures";
import {
  applyUsersTier,
  createSearchRequestGuard,
  extractRawList,
  normalizeCursor,
  normalizeTagList,
  parseMinBookmarks,
  runLatestSearchTask,
} from "./search/searchBackendHelpers";
import type { LivePtiloArtwork } from "./src/ptiloBackend";
import type { RpcMethod } from "./src/ptilo/catalog.gen";

// Compile-time check: all 5 timeline RPC methods declared in `catalog.gen.ts`.
const TIMELINE_RPC_METHODS: readonly RpcMethod[] = [
  "timeline.capabilities",
  "timeline.get_config",
  "timeline.set_config",
  "timeline.build",
  "timeline.append_page",
];

function makeLiveArtwork(overrides: Partial<LivePtiloArtwork> = {}): LivePtiloArtwork {
  return {
    id: "illust:1",
    illustId: 1,
    authorId: 100,
    title: "Artwork 1",
    artistName: "Artist A",
    artistRelation: "followed",
    bookmarkCount: 100,
    cover: "",
    previewUrl: "",
    pageUrls: [],
    pagePreviewUrls: [],
    pageCount: 1,
    width: 1000,
    height: 1400,
    totalViews: 500,
    createDate: "2026-12-29T08:00:00+09:00",
    sourceLabel: "Pixiv",
    isBookmarked: false,
    authorFollowed: true,
    tags: [{ name: "オリジナル" }],
    ...overrides,
  };
}

function makeLibraryArtwork(overrides: Partial<LibraryArtworkItem> = {}): LibraryArtworkItem {
  return {
    id: "illust:10",
    illustId: 10,
    authorId: 200,
    title: "Beta Work",
    artistName: "Creator B",
    artistRelation: "followed",
    bookmarkCount: 250,
    cover: "",
    previewUrl: "",
    pageUrls: [],
    pagePreviewUrls: [],
    pageCount: 1,
    width: 1200,
    height: 1600,
    totalViews: 1000,
    createDate: "2026-12-29",
    sourceLabel: "Pixiv",
    isBookmarked: true,
    authorFollowed: true,
    tags: [{ name: "風景" }],
    ...overrides,
  };
}

test("NSH-49: catalog.gen declares all five timeline RPC methods", () => {
  expect(TIMELINE_RPC_METHODS).toEqual([
    "timeline.capabilities",
    "timeline.get_config",
    "timeline.set_config",
    "timeline.build",
    "timeline.append_page",
  ]);
});

test("NSH-49: searchBackendHelpers normalizeCursor, parseMinBookmarks, and applyUsersTier", () => {
  expect(normalizeCursor("  cursor_abc  ")).toBe("cursor_abc");
  expect(normalizeCursor("   ")).toBeNull();
  expect(normalizeCursor("")).toBeNull();
  expect(normalizeCursor(null)).toBeNull();
  expect(normalizeCursor(undefined)).toBeNull();
  expect(normalizeCursor(42)).toBeNull();

  expect(parseMinBookmarks("1000+")).toBe(1000);
  expect(parseMinBookmarks("1,250 users")).toBe(1250);
  expect(parseMinBookmarks("0")).toBe(0);
  expect(parseMinBookmarks("abc")).toBe(0);
  expect(parseMinBookmarks("")).toBe(0);

  // Pixiv appends users tier only when not already present and not "不限".
  expect(applyUsersTier("cat", "1000+", "Pixiv")).toBe("cat 1000users入り");
  expect(applyUsersTier("", "500+", "Pixiv")).toBe("500users入り");
  expect(applyUsersTier("cat 10000users入り", "500+", "Pixiv")).toBe("cat 10000users入り");
  expect(applyUsersTier("cat", "不限", "Pixiv")).toBe("cat");
  expect(applyUsersTier("cat", "1000+", "Danbooru")).toBe("cat");
  expect(applyUsersTier("cat", "1000+", "Gelbooru")).toBe("cat");
});

test("NSH-49: searchBackendHelpers extractRawList and normalizeTagList handle variant envelopes", () => {
  expect(extractRawList([1, 2, 3])).toEqual([1, 2, 3]);
  expect(extractRawList({ items: ["a", "b"] })).toEqual(["a", "b"]);
  expect(extractRawList({ posts: [{ id: 9 }] })).toEqual([{ id: 9 }]);
  expect(extractRawList({ unexpected: true })).toEqual([]);
  expect(extractRawList(null)).toEqual([]);

  expect(
    normalizeTagList([
      "  landscape ",
      "",
      { name: "miku", translatedName: "初音未来" },
      { tag: "sky", translated_name: "天空" },
      { tag: "  " },
    ]),
  ).toEqual([
    { name: "landscape" },
    { name: "miku", translatedName: "初音未来" },
    { name: "sky", translatedName: "天空" },
  ]);
  expect(normalizeTagList({ tags: ["a", "b"] })).toEqual([{ name: "a" }, { name: "b" }]);
  expect(normalizeTagList({ items: [{ name: "c" }] })).toEqual([{ name: "c", translatedName: null }]);
  expect(normalizeTagList(undefined)).toEqual([]);
});

test("NSH-49: createSearchRequestGuard and runLatestSearchTask suppress stale completions and errors", async () => {
  const guard = createSearchRequestGuard();
  expect(guard.current()).toBe(0);

  const s1 = guard.next();
  expect(s1).toBe(1);
  expect(guard.isLatest(s1)).toBe(true);

  const s2 = guard.next();
  expect(s2).toBe(2);
  expect(guard.isLatest(s1)).toBe(false);
  expect(guard.isLatest(s2)).toBe(true);

  guard.invalidate();
  expect(guard.isLatest(s2)).toBe(false);
  expect(guard.current()).toBe(3);

  // Stale task resolves after newer task starts.
  let resolveFirst!: (v: string) => void;
  const firstPromise = runLatestSearchTask(
    guard,
    () => new Promise<string>((resolve) => { resolveFirst = resolve; }),
  );
  const secondResult = await runLatestSearchTask(guard, async () => "fresh");
  resolveFirst("stale");
  const firstResult = await firstPromise;

  expect(secondResult).toEqual({ stale: false, seq: 5, value: "fresh" });
  expect(firstResult).toEqual({ stale: true, seq: 4 });

  // Stale rejection is swallowed without throwing.
  let rejectOld!: (err: Error) => void;
  const oldErrPromise = runLatestSearchTask(
    guard,
    () => new Promise<string>((_, reject) => { rejectOld = reject; }),
  );
  const newerOk = await runLatestSearchTask(guard, async () => "ok");
  rejectOld(new Error("network timeout"));
  const oldErrOutcome = await oldErrPromise;

  expect(newerOk.stale).toBe(false);
  expect(oldErrOutcome.stale).toBe(true);

  // Latest rejection propagates to caller.
  let caughtMessage = "";
  try {
    await runLatestSearchTask(guard, async () => {
      throw new Error("latest failure");
    });
  } catch (err) {
    caughtMessage = err instanceof Error ? err.message : String(err);
  }
  expect(caughtMessage).toBe("latest failure");
});

test("NSH-49: groupArtworksByTimeBucket buckets today/yesterday/thisWeek/earlier deterministically", () => {
  const items: LivePtiloArtwork[] = [
    makeLiveArtwork({ id: "t", createDate: "2026-12-29T10:00:00Z" }),
    makeLiveArtwork({ id: "y", createDate: "2026-12-28T23:59:59Z" }),
    makeLiveArtwork({ id: "w", createDate: "2026-12-22T00:00:00Z" }),
    makeLiveArtwork({ id: "e", createDate: "2026-12-21T00:00:00Z" }),
    makeLiveArtwork({ id: "empty", createDate: "" }),
    makeLiveArtwork({ id: "bad", createDate: "not-a-date" }),
  ];

  const buckets = groupArtworksByTimeBucket(items, "2026-12-29T12:00:00Z");
  expect(buckets.map((b) => [b.key, b.label, b.items.map((x) => x.id)])).toEqual([
    ["today", "今天", ["t"]],
    ["yesterday", "昨天", ["y"]],
    ["thisWeek", "本周", ["w"]],
    ["earlier", "更早", ["e", "empty", "bad"]],
  ]);

  // Empty input produces zero buckets.
  expect(groupArtworksByTimeBucket([], "2026-12-29")).toEqual([]);
});

test("NSH-49: artistKeyOf, isNovelArtwork, and extractFollowingActiveArtists", () => {
  const a1 = makeLiveArtwork({ id: "1", authorId: 10, artistName: "Alice" });
  const a2 = makeLiveArtwork({ id: "2", authorId: 10, artistName: "Alice" });
  const b1 = makeLiveArtwork({ id: "3", authorId: 0, artistName: "Bob" });
  const u1 = makeLiveArtwork({ id: "4", authorId: 0, artistName: "" });

  expect(artistKeyOf(a1)).toBe("10");
  expect(artistKeyOf(b1)).toBe("Bob");
  expect(artistKeyOf(u1)).toBe("unknown");

  expect(isNovelArtwork(makeLiveArtwork({ sourceLabel: "Pixiv Novel", tags: [] }))).toBe(true);
  expect(isNovelArtwork(makeLiveArtwork({ sourceLabel: "Pixiv", tags: [{ name: "小说" }] }))).toBe(true);
  expect(isNovelArtwork(makeLiveArtwork({ sourceLabel: "Pixiv", tags: [{ name: "Novel" }] }))).toBe(true);
  expect(isNovelArtwork(makeLiveArtwork({ sourceLabel: "Pixiv", tags: [{ name: "插画" }] }))).toBe(false);

  const summary = extractFollowingActiveArtists([b1, a1, a2], { "10": "avatar://alice" });
  expect(summary.map((s) => ({ id: s.id, name: s.name, count: s.count, avatarUrl: s.avatarUrl }))).toEqual([
    { id: "10", name: "Alice", count: 2, avatarUrl: "avatar://alice" },
    { id: "Bob", name: "Bob", count: 1, avatarUrl: "" },
  ]);
});

test("NSH-49: ptiloGroupSearchItemsByTimeline sorts descending and isolates unknown timestamps", () => {
  const now = new Date(2026, 11, 29, 15, 0, 0);
  const todayStart = new Date(2026, 11, 29, 0, 0, 0).getTime();
  const dayMs = 24 * 60 * 60 * 1000;

  const entries = [
    { id: "unknown1", ts: 0 },
    { id: "earlier", ts: new Date(2026, 10, 30, 12, 0, 0).getTime() },
    { id: "month", ts: new Date(2026, 11, 5, 12, 0, 0).getTime() },
    { id: "week", ts: todayStart - 4 * dayMs },
    { id: "yesterday", ts: todayStart - dayMs + 3600_000 },
    { id: "today_old", ts: todayStart + 1000 },
    { id: "today_new", ts: todayStart + 5000 },
    { id: "unknown2", ts: -10 },
  ];

  const buckets = ptiloGroupSearchItemsByTimeline(entries, (e) => e.ts, now);
  expect(buckets.map((b) => [b.key, b.label, b.items.map((x) => x.id)])).toEqual([
    ["today", "今天", ["today_new", "today_old"]],
    ["yesterday", "昨天", ["yesterday"]],
    ["last_7_days", "近 7 天", ["week"]],
    ["this_month", "本月", ["month"]],
    ["earlier", "更早", ["earlier"]],
    ["unknown", "未记录时间", ["unknown1", "unknown2"]],
  ]);
  expect(ptiloGroupSearchItemsByTimeline([], () => 0, now)).toEqual([]);
});

test("NSH-49: ptiloSortTagCategories and ptiloGroupSearchItemsByCategory preserve priority order", () => {
  expect(ptiloSortTagCategories(["general", "Character", "general", "  ", "custom", "anime"])).toEqual([
    "character",
    "anime",
    "general",
    "custom",
  ]);

  const groups = ptiloGroupSearchItemsByCategory(
    [
      { term: "misc", cats: [] },
      { term: "custom_item", cats: ["z_custom"] },
      { term: "char_item", cats: ["general", "character"] },
      { term: "game_item", cats: ["game"] },
    ],
    (x) => x.cats,
  );
  expect(groups.map((g) => [g.token, g.items.map((i) => i.term)])).toEqual([
    ["character", ["char_item"]],
    ["game", ["game_item"]],
    ["z_custom", ["custom_item"]],
    [null, ["misc"]],
  ]);
  expect(ptiloHasCategorizedSearchGroups(groups)).toBe(true);
  expect(ptiloHasCategorizedSearchGroups([{ token: null, items: [{ term: "only" }] }])).toBe(false);
});

test("NSH-49: library filter/sort, cursor ID dedupe, and matchesHistoryTime helpers", () => {
  const works: LibraryArtworkItem[] = [
    makeLibraryArtwork({ id: "w1", illustId: 11, title: "Alpha", artistName: "Zoe", bookmarkCount: 100, tags: [{ name: "sky" }] }),
    makeLibraryArtwork({ id: "w2", illustId: 22, title: "Gamma", artistName: "Amy", bookmarkCount: 900, tags: [{ name: "night" }] }),
    makeLibraryArtwork({ id: "w3", illustId: 33, title: "Beta", artistName: "Bob", bookmarkCount: 500, tags: [{ name: "sky" }] }),
  ];

  expect(filterAndSortLibraryBookmarks(works, "", "sky", "recent").map((w) => w.id)).toEqual(["w1", "w3"]);
  expect(filterAndSortLibraryBookmarks(works, "", null, "oldest").map((w) => w.id)).toEqual(["w3", "w2", "w1"]);
  expect(filterAndSortLibraryBookmarks(works, "", null, "bookmarks").map((w) => w.id)).toEqual(["w2", "w3", "w1"]);
  expect(filterAndSortLibraryBookmarks(works, "", null, "title").map((w) => w.id)).toEqual(["w1", "w3", "w2"]);
  expect(filterAndSortLibraryBookmarks(works, "22", null, "recent").map((w) => w.id)).toEqual(["w2"]);

  expect(filterAndSortLibraryKeepWorks(works, "sky", "bookmarks").map((w) => w.id)).toEqual(["w3", "w1"]);

  const folders: LibraryCurationFolder[] = [
    { id: "f1", name: "Light", description: "Backlight", groupKey: "style", itemCount: 5 },
    { id: "f2", name: "Portrait", description: "Faces", groupKey: "people", itemCount: 8 },
  ];
  expect(filterLibraryFolders(folders, "style", "back").map((f) => f.id)).toEqual(["f1"]);
  expect(filterLibraryFolders(folders, null, "port").map((f) => f.id)).toEqual(["f2"]);

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const dayMs = 24 * 60 * 60 * 1000;
  expect(matchesHistoryTime(todayStart + 1000, "today")).toBe(true);
  expect(matchesHistoryTime(todayStart - 1000, "today")).toBe(false);
  expect(matchesHistoryTime(todayStart - 1000, "yesterday")).toBe(true);
  expect(matchesHistoryTime(todayStart - 3 * dayMs, "week")).toBe(true);
  expect(matchesHistoryTime(todayStart - 10 * dayMs, "older")).toBe(true);
  expect(matchesHistoryTime(0, "all")).toBe(true);

  const history: LibraryHistoryItem[] = [
    { workId: "1", title: "Sunset", authorName: "Mika", sourceId: "pixiv", pageCount: 1, visitedAtMs: todayStart + 1000, tags: ["sky"] },
    { workId: "2", title: "Night", authorName: "Ren", sourceId: "pixiv", pageCount: 1, visitedAtMs: todayStart - 10 * dayMs, tags: ["moon"] },
  ];
  expect(filterLibraryHistory(history, "sky", "today").map((h) => h.workId)).toEqual(["1"]);
  expect(filterLibraryHistory(history, "", "older").map((h) => h.workId)).toEqual(["2"]);

  const siteTags: LibraryTagEntry[] = [
    { sourceId: "pixiv", tag: "miku", mode: "favorite" },
    { sourceId: "pixiv", tag: "ai", mode: "muted" },
    { sourceId: "danbooru", tag: "miku", mode: "favorite" },
  ];
  expect(filterLibrarySiteTags(siteTags, "favorite", "pixiv", "mi")).toEqual([
    { sourceId: "pixiv", tag: "miku", mode: "favorite" },
  ]);

  expect(nextLibrarySortKey("recent")).toBe("oldest");
  expect(nextLibrarySortKey("title")).toBe("recent");

  // ID merge deduplicates overlapping cursor pages while preserving first-seen order.
  expect(mergeUniqueIds(["a", "b", "c"], ["b", "c", "d"])).toEqual(["a", "b", "c", "d"]);
});
