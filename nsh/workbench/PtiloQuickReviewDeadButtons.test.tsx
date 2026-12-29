import { expect, test } from "nsh/test";
import { computeScopedBatchState } from "../packages/venire-ui/src/components/quick_review/PtiloQuickReviewPageAdapter";
import type { PtiloQuickReviewArtworkItem } from "../packages/venire-ui/src/components/quick_review/PtiloQuickReviewStageAdapter";
import { formatQuickReviewPersistError } from "./pages/PtiloQuickReviewShellPage";

function makeWorks(count: number): PtiloQuickReviewArtworkItem[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `w-${i + 1}`,
    numericId: i + 1,
    title: `Work ${i + 1}`,
    artistId: `a-${(i % 3) + 1}`,
    artistName: `Artist ${(i % 3) + 1}`,
    bookmarked: false,
    kept: false,
  }));
}

test("formatQuickReviewPersistError returns structured error details", () => {
  const fromErr = formatQuickReviewPersistError(
    "quickReview.controlConfig",
    "controlConfig",
    new Error("disk full"),
  );
  expect(fromErr.key).toBe("quickReview.controlConfig");
  expect(fromErr.operation).toBe("controlConfig");
  expect(fromErr.message).toBe("disk full");
  expect(fromErr.timestamp.length).toBeGreaterThan(0);

  const fromStr = formatQuickReviewPersistError(
    "quickReview.presentation",
    "presentation",
    "permission denied",
  );
  expect(fromStr.message).toBe("permission denied");

  const fromUnknown = formatQuickReviewPersistError(
    "quickReview.autoEnterReview",
    "autoEnterReview",
    {},
  );
  expect(fromUnknown.message).toBe("未知写入错误");
});

test("computeScopedBatchState handles pagination bounds and batch size changes", () => {
  const works = makeWorks(25);

  const page0 = computeScopedBatchState(works, 0, 10);
  expect(page0.totalBatches).toBe(3);
  expect(page0.clampedBatchIndex).toBe(0);
  expect(page0.items.length).toBe(10);
  expect(page0.items[0]?.id).toBe("w-1");
  expect(page0.canGoPreviousBatch).toBe(false);
  expect(page0.canGoNextBatch).toBe(true);

  const page1 = computeScopedBatchState(works, 1, 10);
  expect(page1.clampedBatchIndex).toBe(1);
  expect(page1.items[0]?.id).toBe("w-11");
  expect(page1.canGoPreviousBatch).toBe(true);
  expect(page1.canGoNextBatch).toBe(true);

  const page2 = computeScopedBatchState(works, 2, 10);
  expect(page2.clampedBatchIndex).toBe(2);
  expect(page2.items.length).toBe(5);
  expect(page2.items[4]?.id).toBe("w-25");
  expect(page2.canGoPreviousBatch).toBe(true);
  expect(page2.canGoNextBatch).toBe(false);

  // Out-of-bounds clamping
  expect(computeScopedBatchState(works, 99, 10).clampedBatchIndex).toBe(2);
  expect(computeScopedBatchState(works, -5, 10).clampedBatchIndex).toBe(0);

  // Resizing batch from 10 to 20
  const resized = computeScopedBatchState(works, 0, 20);
  expect(resized.totalBatches).toBe(2);
  expect(resized.items.length).toBe(20);
  expect(resized.items[19]?.id).toBe("w-20");

  // Single batch / empty works
  const empty = computeScopedBatchState([], 0, 20);
  expect(empty.totalBatches).toBe(1);
  expect(empty.items.length).toBe(0);
  expect(empty.canGoPreviousBatch).toBe(false);
  expect(empty.canGoNextBatch).toBe(false);
});
