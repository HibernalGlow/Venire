import { expect, test } from "nsh/test";
import {
  QuickReviewPreferences,
  QuickReviewReadState,
  QuickReviewResetScope,
} from "./flutter_parity/venire_quick_review/models_and_geometry";
import { createQuickReviewCruxBridge } from "./quickReviewCruxBridge";

test("quickReviewCruxBridge fallback covers batch, markSeen, complete, undo, and reset", () => {
  const bridge = createQuickReviewCruxBridge({
    accountId: 42,
    useStackMode: false,
    autoAdvance: false,
  });
  expect(bridge.snapshot().accountId).toBe(42);

  bridge.startBatch(["101", "102", "103"]);
  expect(bridge.snapshot().hasActiveBatch).toBe(true);
  expect(bridge.snapshot().totalCount).toBe(3);

  bridge.markSeen({ workId: "101", pageIndex: 0, pageCount: 2 });
  expect(bridge.readBadge("101", 2, false)).toBe("已看 1/2P");
  expect(bridge.snapshot().reviewedCount).toBe(1);

  bridge.markSeen({ workId: "101", pageIndex: 1, pageCount: 2 });
  expect(bridge.readBadge("101", 2, false)).toBe("已读");

  bridge.markStatus("102", QuickReviewReadState.skipped);
  expect(bridge.readBadge("102", 1, false)).toBe("已跳过");

  bridge.completeBatch(["104"], false);
  expect(bridge.snapshot().reviewedCount).toBe(3);
  expect(bridge.readBadge("103", 1, false)).toBe("已读");

  bridge.undo();
  expect(bridge.readBadge("103", 1, false)).toBeNull();

  bridge.resetRead(QuickReviewResetScope.currentBatch, 123456);
  expect(bridge.readBadge("102", 1, false)).toBe("已跳过");
  expect(bridge.readBadge("101", 2, true)).toBeNull();

  bridge.savePreferences(new QuickReviewPreferences({ batchSize: 20, filterRead: false }));
  expect(bridge.snapshot().preferences.batchSize).toBe(20);
  bridge.close();
});

test("quickReviewCruxBridge routes discrete ops through nshm invoker with session lifecycle", () => {
  const calls: Array<Record<string, unknown>> = [];
  const invoker = (raw: string): string => {
    const req = JSON.parse(raw) as Record<string, unknown>;
    calls.push(req);
    if (req.op === "read_badge") {
      return JSON.stringify({ ok: true, revision: 2, label: "已读" });
    }
    if (req.op === "close") {
      return JSON.stringify({ ok: true, closed: true, sessionId: req.sessionId });
    }
    return JSON.stringify({
      ok: true,
      sessionId: 77,
      accountId: 7,
      revision: calls.length,
      hasActiveBatch: req.op === "start_batch",
      currentBatch:
        req.op === "start_batch"
          ? { id: "qr-batch-1", workIds: req.candidates, currentIndex: 0, scrollIndex: 0, scrollOffset: 0 }
          : null,
      reviewedCount: 0,
      totalCount: Array.isArray(req.candidates) ? req.candidates.length : 0,
      batchIndex: req.op === "start_batch" ? 1 : 0,
      batchHistoryCount: req.op === "start_batch" ? 1 : 0,
      canGoPreviousBatch: false,
      canGoNextSavedBatch: false,
      canUndo: false,
      useStackMode: false,
      autoAdvance: false,
      preferences: {
        layout: "grid",
        source: "following",
        batchSize: 100,
        filterRead: true,
        includePartialImages: true,
        media: "illustrations",
        openDetailOnImageTap: true,
      },
      state: {},
    });
  };

  const bridge = createQuickReviewCruxBridge({ accountId: 7, invoker });
  expect(bridge.backingMode).toBe("nshm");
  expect(bridge.sessionId).toBe(77);

  bridge.startBatch(["9001", "9002"]);
  expect(bridge.snapshot().totalCount).toBe(2);
  expect(bridge.readBadge("9001", 1, false)).toBe("已读");
  bridge.close();

  expect(calls.map((c) => c.op)).toEqual([
    "create_session",
    "start_batch",
    "read_badge",
    "close",
  ]);
  expect(calls[1]?.sessionId).toBe(77);
  expect(calls[3]?.sessionId).toBe(77);
});
