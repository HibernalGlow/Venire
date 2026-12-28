import { expect, test } from "nsh/test";
import {
  evalRankingProgress,
  PTILO_LOCAL_RANKING_MOTION,
} from "../../packages/venire-ui/src/components/local_ranking";
import {
  createSearchRequestGuard,
  executeArtistsSearch,
  executeNovelsSearch,
  getSearchChannelGuard,
  recordHistoryTerm,
  runLatestSearchTask,
  type SearchFilterState,
} from "./searchBackend";

const BASE_FILTERS: SearchFilterState = {
  sortLabel: "按热度",
  usersTier: "不限",
  minBookmarks: "",
  aiMode: "all",
  r18Mode: "all",
};

test("createSearchRequestGuard and runLatestSearchTask drop stale out-of-order responses and stale rejections", async () => {
  const guard = createSearchRequestGuard();
  let committedQuery: string | null = null;
  let committedError: string | null = null;

  const run = async (query: string, delayMs: number, shouldFail = false) => {
    try {
      const outcome = await runLatestSearchTask(guard, async () => {
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        if (shouldFail) throw new Error(`failed:${query}`);
        return query;
      });
      if (!outcome.stale && outcome.value !== undefined) {
        committedError = null;
        committedQuery = outcome.value;
      }
    } catch (err) {
      committedError = err instanceof Error ? err.message : String(err);
    }
  };

  // Slow failing request #1 finishes AFTER fast succeeding request #2 -> stale rejection swallowed
  await Promise.all([
    run("slow_old_query", 25, true),
    run("fast_new_query", 5, false),
  ]);

  expect(guard.current()).toBe(2);
  expect(committedQuery).toBe("fast_new_query");
  expect(committedError).toBeNull();
});

test("createSearchRequestGuard.invalidate discards in-flight tasks without issuing usable result", async () => {
  const guard = createSearchRequestGuard();
  const promise = runLatestSearchTask(guard, async () => {
    await new Promise((resolve) => setTimeout(resolve, 15));
    return "should_be_dropped";
  });

  guard.invalidate();
  const outcome = await promise;
  expect(outcome.stale).toBe(true);
  expect(outcome.value).toBeUndefined();
});

test("runLatestSearchTask surfaces latest rejection and recovers cleanly on retry", async () => {
  const guard = createSearchRequestGuard();

  let caught: string | null = null;
  try {
    await runLatestSearchTask(guard, async () => {
      throw new Error("请求超时");
    });
  } catch (err) {
    caught = err instanceof Error ? err.message : String(err);
  }
  expect(caught).toBe("请求超时");

  const retry = await runLatestSearchTask(guard, async () => "recovered_work");
  expect(retry.stale).toBe(false);
  expect(retry.value).toBe("recovered_work");
});

test("getSearchChannelGuard isolates sequence counters per channel", () => {
  const works = getSearchChannelGuard("works");
  const history = getSearchChannelGuard("history");
  const beforeWorks = works.current();
  const beforeHistory = history.current();

  const s1 = works.next();
  expect(works.isLatest(s1)).toBe(true);
  expect(works.current()).toBe(beforeWorks + 1);
  expect(history.current()).toBe(beforeHistory);
});

test("recordHistoryTerm short-circuits whitespace without throwing", async () => {
  await recordHistoryTerm("Pixiv", "");
  await recordHistoryTerm("Pixiv", "   \t\n  ");
  expect(true).toBe(true);
});

test("empty and unsupported search calls return structured empty results with zero mock fallback", async () => {
  const [emptyArtist, emptyNovel, booruArtist, booruNovel] = await Promise.all([
    executeArtistsSearch({ query: "", source: "Pixiv" }),
    executeNovelsSearch({ query: "", source: "Pixiv", filters: BASE_FILTERS }),
    executeArtistsSearch({ query: "miku", source: "Yande.re" }),
    executeNovelsSearch({ query: "sci-fi", source: "Danbooru", filters: BASE_FILTERS }),
  ]);

  expect(emptyArtist).toEqual({ items: [], nextOffset: null, hasMore: false });
  expect(emptyNovel).toEqual({ items: [], nextOffset: null, hasMore: false });
  expect(booruArtist.unsupported).toBe(true);
  expect(booruArtist.items).toEqual([]);
  expect(booruNovel.unsupported).toBe(true);
  expect(booruNovel.items).toEqual([]);
});

test("evalRankingProgress handles negative, zero, midpoint, and overflow timestamps safely", () => {
  const d = PTILO_LOCAL_RANKING_MOTION.progressSweep.durationMs;
  expect(evalRankingProgress(-9999)).toBeCloseTo(0.2, 6);
  expect(evalRankingProgress(0)).toBeCloseTo(0.2, 6);
  const mid = evalRankingProgress(d / 2);
  expect(mid).toBeGreaterThan(0.2);
  expect(mid).toBeLessThan(0.85);
  expect(evalRankingProgress(d)).toBeCloseTo(0.85, 6);
  expect(evalRankingProgress(d * 10)).toBeCloseTo(0.85, 6);
});
