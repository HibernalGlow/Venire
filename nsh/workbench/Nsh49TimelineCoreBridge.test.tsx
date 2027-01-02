import { describe, expect, open, test } from "nsh/test";
import {
  advanceTimelineCursor,
  createInitialTimelineCursor,
  evaluateTimelineQuery,
  mergeTimelinePage,
  resetTimelineCursor,
  type TimelineQueryItem,
} from "./src/ptiloTimelineClient";
import {
  extractFollowingActiveArtists,
  groupArtworksByTimeBucket,
} from "./pages/ptilo_following_page_shared";
import {
  filterAndSortFollowingItems,
  queryFollowingFeed,
  groupFollowingByArtist,
} from "./pages/ptilo_following_page_views";
import type { LivePtiloArtwork } from "./src/ptiloBackend";

const NOW_MS = Date.parse("2026-12-30T12:00:00Z");

function mkQueryItem(
  id: string,
  iso: string,
  artistKey: string,
  artistLabel: string,
  popularity: number,
  opts?: { isAi?: boolean; isNovel?: boolean; tags?: string[]; title?: string },
): TimelineQueryItem {
  return {
    id,
    publishedAtMs: Date.parse(iso),
    artistKey,
    artistLabel,
    sourceKey: "pixiv",
    sourceLabel: "Pixiv",
    mediaKindKey: opts?.isNovel ? "novel" : "illust",
    mediaKindLabel: opts?.isNovel ? "Novel" : "Illust",
    popularity,
    title: opts?.title ?? `Artwork ${id}`,
    tags: opts?.tags ?? ["landscape"],
    isAi: opts?.isAi ?? false,
    isNovel: opts?.isNovel ?? false,
  };
}

function mkLiveArtwork(
  id: string,
  createDate: string,
  authorId: number,
  artistName: string,
  bookmarkCount: number,
  opts?: { isAi?: boolean; sourceLabel?: string },
): LivePtiloArtwork {
  return {
    id,
    illustId: Number(id.slice(1)),
    title: `Title ${id}`,
    artistName,
    authorId,
    artistRelation: "followed",
    bookmarkCount,
    cover: "",
    previewUrl: "",
    pageUrls: [],
    pagePreviewUrls: [],
    totalViews: 0,
    authorFollowed: true,
    isBookmarked: false,
    width: 800,
    height: 1000,
    pageCount: 1,
    isR18: false,
    isAi: opts?.isAi ?? false,
    tags: [{ name: "landscape" }],
    createDate,
    sourceLabel: opts?.sourceLabel ?? "Pixiv",
  };
}

describe("NSH-49 Rust-Core venire_timeline_core bridge & pagination cursor", () => {
  test("real macOS host app invokes native Rust PtiloTimelineFacade directly", async () => {
    const app = await open("./Nsh49TimelineCoreProbe.tsx", {
      platform: "macos",
      width: 600,
      height: 400,
    });
    const texts = app.texts();
    expect(texts).toContain("rust_available=true");
    expect(texts).toContain("caps_artist=true");
    expect(texts).toContain("clamped_subgroup=none");
    expect(texts).toContain("eval_matched=a3,a1");
    expect(texts).toContain("eval_buckets=rel:today,rel:yesterday");
    expect(texts).toContain("merge_added=12");
    expect(texts).toContain("merge_dups=1");
    expect(texts).toContain("merge_cursor=24:cursor:offset=24:true");
    expect(texts).toContain("append_tail=11,13");
    expect(texts).toContain("search_buckets=today,yesterday,last_7_days,this_month,earlier,unknown");
  });

  test("evaluateTimelineQuery and mergeTimelinePage contract (cursor advance & reset)", () => {
    const items: TimelineQueryItem[] = [
      mkQueryItem("a1", "2026-12-30T09:00:00Z", "101", "Alice", 500, { tags: ["sky"] }),
      mkQueryItem("a2", "2026-12-29T09:00:00Z", "102", "Bob", 1800, { isAi: true, tags: ["sky"] }),
      mkQueryItem("a3", "2026-12-29T07:00:00Z", "101", "Alice", 950, { tags: ["sky", "cloud"] }),
      mkQueryItem("a4", "2026-12-20T07:00:00Z", "103", "Carol", 600, { isNovel: true, tags: ["sky"] }),
      mkQueryItem("a1", "2026-12-30T09:00:00Z", "101", "Alice", 500, { tags: ["sky"] }),
    ];

    const res = evaluateTimelineQuery({
      items,
      filter: { mediaLens: "illust", hideAi: true, minPopularity: 400, queryText: "SKY" },
      sort: "popularityDesc",
      nowMs: NOW_MS,
      tzOffsetSeconds: 0,
    });
    expect(res.totalInput).toBe(5);
    expect(res.duplicateCount).toBe(1);
    expect(res.matchedIds).toEqual(["a3", "a1"]);

    const merged = mergeTimelinePage({
      existingItems: [mkQueryItem("10", "2026-12-30T10:00:00Z", "1", "Alice", 100)],
      newItems: [
        mkQueryItem("10", "2026-12-30T10:00:00Z", "1", "Alice", 100),
        mkQueryItem("12", "2026-12-28T10:00:00Z", "3", "Carol", 300),
      ],
      cursor: createInitialTimelineCursor("pixiv", 1),
      advance: {
        rawCount: 2,
        nextOffset: 24,
        nextCursor: "cursor:offset=24",
        hasMore: true,
        pageSize: 24,
      },
      nowMs: NOW_MS,
      tzOffsetSeconds: 0,
    });
    expect(merged.addedIds).toEqual(["12"]);
    expect(merged.duplicateCount).toBe(1);
    expect(merged.cursor.offset).toBe(24);

    const booruEnd = advanceTimelineCursor(createInitialTimelineCursor("booru", 2), {
      incomingCount: 5,
      rawCount: 5,
      pageSize: 24,
    });
    expect(booruEnd.page).toBe(2);
    expect(booruEnd.hasMore).toBe(false);

    const reset = resetTimelineCursor(booruEnd, "local_ranking");
    expect(reset.generation).toBe(3);
    expect(reset.sourceKind).toBe("local_ranking");
    expect(reset.offset).toBe(0);
    expect(reset.page).toBeNull();
  });

  test("Following page helpers delegate filtering, sorting, artist grouping, and time bucketing", () => {
    const works: LivePtiloArtwork[] = [
      mkLiveArtwork("w1", "2026-12-30T10:00:00Z", 10, "Alice", 120),
      mkLiveArtwork("w2", "2026-12-29T10:00:00Z", 20, "Bob", 900, { isAi: true }),
      mkLiveArtwork("w3", "2026-12-29T08:00:00Z", 10, "Alice", 450),
      mkLiveArtwork("w4", "2026-12-10T08:00:00Z", 30, "Carol", 80),
    ];

    const query = {
      items: works,
      selectedArtistId: null,
      bookmarkedSet: new Set(["w4"]),
      hideBookmarked: true,
      hideAi: true,
      sortOrder: "popular" as const,
    };
    const filtered = filterAndSortFollowingItems(query);
    const feed = queryFollowingFeed(query, "2026-12-30");
    expect(feed.items).toEqual(filtered);
    expect(feed.result).toBeDefined();
    expect(extractFollowingActiveArtists(works, undefined, feed.result)).toEqual(extractFollowingActiveArtists(works));
    expect(groupFollowingByArtist(feed.items, feed.result)).toEqual(groupFollowingByArtist(filtered));
    expect(groupArtworksByTimeBucket(feed.items, "2026-12-30", feed.result))
      .toEqual(groupArtworksByTimeBucket(filtered, "2026-12-30"));
    expect(filtered.map((w) => w.id)).toEqual(["w3", "w1"]);

    const artists = extractFollowingActiveArtists(works);
    expect(artists[0]?.id).toBe("10");
    expect(artists[0]?.count).toBe(2);

    const groups = groupFollowingByArtist(filtered);
    expect(groups.length).toBe(1);
    expect(groups[0]?.works.map((w) => w.id)).toEqual(["w3", "w1"]);

    const buckets = groupArtworksByTimeBucket(works, "2026-12-30");
    expect(buckets.map((b) => b.key)).toEqual(["today", "yesterday", "earlier"]);
  });
});
