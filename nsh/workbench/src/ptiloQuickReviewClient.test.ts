import { expect, test } from "nsh/test";
import {mapIllustSummary} from "./ptiloBackendCodec";
import type { LivePtiloArtwork, RpcDispatcher } from "./ptiloBackend";
import {
  advanceQuickReviewRpc,
  endQuickReviewBatchRpc,
  loadQuickReviewStateRpc,
  markQuickReviewBatchReadRpc,
  markQuickReviewSeenPageRpc,
  markQuickReviewWorkStatusRpc,
  nextSavedQuickReviewBatchRpc,
  previousQuickReviewBatchRpc,
  quickReviewKeyForArtwork,
  resetQuickReviewRpc,
  resolveQuickReviewBatchWorks,
  saveQuickReviewPreferencesRpc,
  saveQuickReviewViewportRpc,
  startQuickReviewRpc,
  undoQuickReviewRpc,
} from "./ptiloQuickReviewClient";

function makeArtwork(id: string, illustId: number, sourceLabel = "Pixiv"): LivePtiloArtwork {
  const previewUrl = `https://example.invalid/${id}.jpg`;
  return {...mapIllustSummary({
    id:illustId, authorId:100, title:`Title ${id}`, authorName:"Artist", width:1000,
    height:1200, pageCount:2, totalBookmarks:42, tags:[], previewUrl,
  },previewUrl), id,sourceLabel};

}

test("quickReview RPC helpers dispatch canonical method names and payloads", async () => {
  const calls: Array<{ method: string; params: unknown }> = [];
  const rpc: RpcDispatcher = async <T,>(method: string, params?: unknown) => {
    calls.push({ method, params });
    return { accountId: 7 } as T;
  };

  await loadQuickReviewStateRpc(7, rpc);
  await startQuickReviewRpc(7, true, rpc);
  await advanceQuickReviewRpc(7, "qr-batch-1", rpc);
  await previousQuickReviewBatchRpc(7, rpc);
  await nextSavedQuickReviewBatchRpc(7, rpc);
  await markQuickReviewBatchReadRpc(7, rpc);
  await endQuickReviewBatchRpc(7, rpc);
  await undoQuickReviewRpc(7, rpc);
  await saveQuickReviewPreferencesRpc(7, { batchSize: 40 }, rpc);
  await resetQuickReviewRpc(7, "currentBatch", rpc);
  await markQuickReviewWorkStatusRpc(7, "12345", "skipped", rpc);
  await markQuickReviewSeenPageRpc(7, "12345", 1, 3, "pixiv", "illust", rpc);
  await saveQuickReviewViewportRpc(7, "qr-batch-2", { currentIndex: 4, scrollIndex: 4 }, rpc);

  expect(calls.map((c) => c.method)).toEqual([
    "quick_review.load",
    "quick_review.start",
    "quick_review.advance",
    "quick_review.previous_batch",
    "quick_review.next_saved_batch",
    "quick_review.mark_batch_read",
    "quick_review.end_batch",
    "quick_review.undo",
    "quick_review.save_preferences",
    "quick_review.reset",
    "quick_review.mark",
    "quick_review.mark_seen",
    "quick_review.save_viewport",
  ]);
  expect(calls[1]?.params).toEqual({ accountId: 7, refresh: true });
  expect(calls[2]?.params).toEqual({ accountId: 7, undoFromBatchId: "qr-batch-1" });
  expect(calls[7]?.params).toEqual({ accountId: 7, includeState: true });
  expect(calls[11]?.params).toEqual({
    accountId: 7,
    workId: "12345",
    pageIndex: 1,
    pageCount: 3,
    sourceId: "pixiv",
    workType: "illust",
  });
});

test("quickReviewKeyForArtwork and resolveQuickReviewBatchWorks preserve batch order", async () => {
  const pixivArt = makeArtwork("pixiv-9001", 9001, "Pixiv");
  const booruArt = makeArtwork("danbooru:illust:55", 0, "Danbooru");
  expect(quickReviewKeyForArtwork(pixivArt)).toBe("9001");
  expect(quickReviewKeyForArtwork(booruArt)).toBe("danbooru:illust:55");

  const cache = new Map<string, LivePtiloArtwork>();
  const resolved = await resolveQuickReviewBatchWorks({
    workIds: ["9002", "9001", "danbooru:illust:55"],
    rawWorks: [
      {
        id: 9002,
        title: "Raw From Rust",
        authorName: "Author 9002",
        width: 800,
        height: 1000,
        pageCount: 1,
        bookmarkCount: 10,
        previewUrl: "https://example.invalid/9002.jpg",
      },
    ],
    knownPool: [pixivArt, booruArt],
    cache,
    fetchMissingDetails: false,
  });

  expect(resolved.map((a) => a.title)).toEqual([
    "Raw From Rust",
    "Title pixiv-9001",
    "Title danbooru:illust:55",
  ]);
  expect(cache.size).toBe(3);
});
