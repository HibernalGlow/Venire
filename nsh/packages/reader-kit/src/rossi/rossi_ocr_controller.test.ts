import { describe, expect, test } from "bun:test";
import type { ReaderTranslatedBlock } from "./rossi_native_session";
import { createRossiOcrController } from "./rossi_ocr_controller";

const SAMPLE_BLOCKS: readonly ReaderTranslatedBlock[] = [
  {
    id: 0,
    x: 0.1,
    y: 0.12,
    width: 0.24,
    height: 0.14,
    sourceText: "待て！",
    translatedText: "等等！",
    vertical: true,
  },
  {
    id: 1,
    x: 0.55,
    y: 0.48,
    width: 0.3,
    height: 0.1,
    sourceText: "行くぞ",
    translatedText: "走吧",
    vertical: false,
  },
];

describe("rossi_ocr_controller (NSH-98)", () => {
  test("reuses cache on same-page reopen without redundant fetch", async () => {
    const ctrl = createRossiOcrController({ targetLang: "zh-CN" });
    ctrl.openBook("bika:1", "ch1", 0);
    ctrl.setPageEnabled(true);

    let fetchCount = 0;
    const first = await ctrl.requestPageOcr(0, async () => {
      fetchCount += 1;
      return { ok: true, blocks: SAMPLE_BLOCKS };
    });
    expect(first.status).toBe("fetched");
    expect(first.cacheHit).toBe(false);
    expect(fetchCount).toBe(1);

    // Turn away and back to page 0: must hit cache.
    ctrl.turnPage(1);
    ctrl.turnPage(0);
    const second = await ctrl.requestPageOcr(0, async () => {
      fetchCount += 1;
      return { ok: true, blocks: [] };
    });
    expect(second.status).toBe("cache_hit");
    expect(second.cacheHit).toBe(true);
    expect(second.blocks).toEqual(SAMPLE_BLOCKS);
    expect(fetchCount).toBe(1);

    // Reopen same book & chapter: still hits cache.
    ctrl.closeBook();
    ctrl.openBook("bika:1", "ch1", 0);
    const third = await ctrl.requestPageOcr(0, async () => {
      fetchCount += 1;
      return { ok: true, blocks: [] };
    });
    expect(third.status).toBe("cache_hit");
    expect(fetchCount).toBe(1);
  });

  test("switching books bumps epoch and discards stale async OCR results", async () => {
    const ctrl = createRossiOcrController();
    const ep1 = ctrl.openBook("bika:1", "ch1", 0);
    ctrl.setPageEnabled(true);

    let aborted = false;
    let resolveStale!: (v: { ok: boolean; blocks: readonly ReaderTranslatedBlock[] }) => void;
    const pending = ctrl.requestPageOcr(0, async (signal) => {
      signal.addEventListener("abort", () => {
        aborted = true;
      });
      return new Promise((resolve) => {
        resolveStale = resolve;
      });
    });

    const ep2 = ctrl.openBook("bika:2", "ch1", 0);
    expect(ep2).toBeGreaterThan(ep1);
    expect(aborted).toBe(true);

    resolveStale({ ok: true, blocks: SAMPLE_BLOCKS });
    const outcome = await pending;
    expect(outcome.status).toBe("stale_ignored");
    expect(ctrl.snapshot(0).blocks).toEqual([]);
    expect(ctrl.cacheSize).toBe(0);
  });

  test("offline or model-unavailable falls back to original page without throwing", async () => {
    const ctrl = createRossiOcrController();
    ctrl.openBook("local:demo", "ch1", 0);
    ctrl.setPageEnabled(true);

    const offline = await ctrl.requestPageOcr(
      0,
      async () => ({ ok: true, blocks: SAMPLE_BLOCKS }),
      { online: false },
    );
    expect(offline.status).toBe("fallback_original");
    expect(offline.fallbackReason).toBe("offline");
    expect(ctrl.snapshot(0).pageStatus).toBe("fallback_original");
    expect(ctrl.toTranslateState(0).phase).toBe("failed");

    const missingModel = await ctrl.requestPageOcr(
      1,
      async () => ({ ok: true, blocks: SAMPLE_BLOCKS }),
      { modelAvailable: false },
    );
    expect(missingModel.status).toBe("fallback_original");
    expect(missingModel.fallbackReason).toBe("model_unavailable");
    expect(ctrl.snapshot(1).fallbackReason).toBe("model_unavailable");
  });

  test("originalPreview blocks showing phase and restores when disabled", () => {
    const ctrl = createRossiOcrController();
    ctrl.openBook("bika:9", "ch2", 0);
    ctrl.seedCache(0, SAMPLE_BLOCKS);
    ctrl.setPageEnabled(true);
    expect(ctrl.toTranslateState(0).phase).toBe("showing");

    ctrl.setOriginalPreview(true);
    expect(ctrl.toTranslateState(0).phase).toBe("blocked_by_original_preview");

    ctrl.setOriginalPreview(false);
    expect(ctrl.toTranslateState(0).phase).toBe("showing");
  });

  test("supports OCR bubble selection sync and resets selection on page turn", () => {
    const ctrl = createRossiOcrController();
    ctrl.openBook("bika:9", "ch2", 0);
    ctrl.seedCache(0, SAMPLE_BLOCKS);
    ctrl.setBilingualOpen(true);
    ctrl.selectBlock(1);
    expect(ctrl.snapshot(0).selectedBlockId).toBe(1);
    expect(ctrl.snapshot(0).bilingualOpen).toBe(true);

    ctrl.turnPage(1);
    expect(ctrl.snapshot(1).selectedBlockId).toBeNull();
  });
});
