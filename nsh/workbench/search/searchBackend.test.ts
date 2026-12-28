import { expect, test } from "nsh/test";
import {
  evalRankingProgress,
  PTILO_LOCAL_RANKING_MOTION,
} from "../../packages/venire-ui/src/components/local_ranking";
import {
  executeArtistsSearch,
  executeNovelsSearch,
  isBackendAvailable,
  SOURCE_OPTIONS,
  sourceToProviderId,
  type SearchFilterState,
  type SearchSource,
} from "./searchBackend";

const DEFAULT_FILTERS: SearchFilterState = {
  sortLabel: "按热度",
  usersTier: "不限",
  minBookmarks: "",
  aiMode: "all",
  r18Mode: "all",
};

test("SOURCE_OPTIONS and sourceToProviderId match exact 5-source contract", () => {
  expect(SOURCE_OPTIONS).toEqual([
    "Pixiv",
    "Danbooru",
    "Gelbooru",
    "Yande.re",
    "Konachan",
  ]);
  const expected: Record<SearchSource, string> = {
    Pixiv: "pixiv",
    Danbooru: "danbooru",
    Gelbooru: "gelbooru",
    "Yande.re": "yandere",
    Konachan: "konachan",
  };
  for (const src of SOURCE_OPTIONS) {
    expect(sourceToProviderId(src)).toBe(expected[src]);
  }
});

test("isBackendAvailable returns explicit structured result without throwing", () => {
  const res = isBackendAvailable();
  expect(typeof res.ok).toBe("boolean");
  if (!res.ok) {
    expect(typeof res.error).toBe("string");
    expect((res.error ?? "").length).toBeGreaterThan(0);
  }
});

test("executeArtistsSearch and executeNovelsSearch reject unsupported Booru sources & empty query without mock fallback", async () => {
  const booruSources: SearchSource[] = ["Danbooru", "Gelbooru", "Yande.re", "Konachan"];
  for (const source of booruSources) {
    const artistRes = await executeArtistsSearch({ query: "miku", source });
    expect(artistRes.items).toEqual([]);
    expect(artistRes.hasMore).toBe(false);
    expect(artistRes.nextOffset).toBeNull();
    expect(artistRes.unsupported).toBe(true);
    expect((artistRes.reason ?? "").length).toBeGreaterThan(0);

    const novelRes = await executeNovelsSearch({
      query: "fantasy",
      source,
      filters: DEFAULT_FILTERS,
    });
    expect(novelRes.items).toEqual([]);
    expect(novelRes.hasMore).toBe(false);
    expect(novelRes.nextOffset).toBeNull();
    expect(novelRes.unsupported).toBe(true);
    expect((novelRes.reason ?? "").length).toBeGreaterThan(0);
  }

  const emptyArtist = await executeArtistsSearch({ query: "   ", source: "Pixiv" });
  expect(emptyArtist.items).toEqual([]);
  expect(emptyArtist.hasMore).toBe(false);

  const emptyNovel = await executeNovelsSearch({
    query: "   ",
    source: "Pixiv",
    filters: DEFAULT_FILTERS,
  });
  expect(emptyNovel.items).toEqual([]);
  expect(emptyNovel.hasMore).toBe(false);
});

test("evalRankingProgress is clamped and monotonically non-decreasing across sweep duration", () => {
  const duration = PTILO_LOCAL_RANKING_MOTION.progressSweep.durationMs;
  expect(duration).toBe(240);
  expect(evalRankingProgress(-100)).toBeCloseTo(0.2, 6);
  expect(evalRankingProgress(0)).toBeCloseTo(0.2, 6);
  expect(evalRankingProgress(duration)).toBeCloseTo(0.85, 6);
  expect(evalRankingProgress(duration + 500)).toBeCloseTo(0.85, 6);

  let prev = evalRankingProgress(0);
  for (let t = 20; t <= duration; t += 20) {
    const cur = evalRankingProgress(t);
    expect(cur).toBeGreaterThanOrEqual(prev);
    prev = cur;
  }
});
