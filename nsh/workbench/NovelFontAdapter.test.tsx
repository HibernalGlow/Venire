import { expect, test } from "nsh/test";
import { NovelFacade } from "venire-novel-nshm";
import {
  filterHostMeasureResults,
  type NovelFontMeasurer,
  type NovelMeasureRequest,
  runNovelFontPaginationCycle,
  syncNovelAnchorProgress,
} from "../packages/reader-kit/src/novel_font_adapter";

function makeDeterministicHostMeasurer(
  fontSize: number,
  lineHeightRatio = 1.5,
  onCall?: (reqs: readonly NovelMeasureRequest[]) => void,
): NovelFontMeasurer {
  return (requests) => {
    onCall?.(requests);
    const lineH = fontSize * lineHeightRatio;
    return requests.map((req) => {
      const len = req.display_utf16;
      const cpl = Math.max(1, Math.floor(req.width / fontSize));
      if (len === 0) {
        return {
          block_index: req.block_index,
          line_breaks: [0],
          line_heights: [lineH * 0.5],
          height: lineH * 0.5,
        };
      }
      const breaks: number[] = [];
      for (let d = req.display_from; d < len; d += cpl) {
        breaks.push(d);
      }
      if (breaks.length === 0) breaks.push(0);
      return {
        block_index: req.block_index,
        line_breaks: breaks,
        line_heights: breaks.map(() => lineH),
        height: lineH * breaks.length,
      };
    });
  };
}

test("NSH-46 adapter: Rust request -> NSH host font measure -> Rust Page/Line/Anchor roundtrip & cache hit", async () => {
  const para = "春江潮水连海平，海上明月共潮生。滟滟随波千万里，何处春江无月明！";
  const source =
    "[chapter:第一章]\n" +
    `0${para}\n\n1${para}\n\n2${para}\n` +
    "[newpage]\n" +
    "[pixivimage:54321]\n" +
    "[chapter:第二章]\n" +
    `3${para}\n`;

  const opened = JSON.parse(await NovelFacade.openDocument(source, false));
  expect(opened.ok).toBe(true);
  const handle: number = opened.handle;

  try {
    let measureCalls = 0;
    const measurer20 = makeDeterministicHostMeasurer(20, 1.5, () => {
      measureCalls += 1;
    });

    // Cycle 1: Cold cache triggers host measurer and produces contiguous Page/Line coverage.
    const c1 = await runNovelFontPaginationCycle(NovelFacade, measurer20, {
      handle,
      viewport: { width: 320, height: 480 },
      preferences: { fontSize: 20, lineHeight: 1.5, theme: "day", brightness: 0.9 },
      fontStackFingerprint: "PingFangSC@2x",
    });

    expect(c1.usedHostMeasurer).toBe(true);
    expect(measureCalls).toBe(1);
    expect(c1.requestedBlocks).toBeGreaterThan(0);
    expect(c1.cachedBlocks).toBe(0);
    expect(c1.pagination.pages.length).toBeGreaterThan(2);
    expect(c1.pagination.pages[0].start_utf16).toBe(0);
    expect(c1.pagination.pages[c1.pagination.pages.length - 1].end_utf16).toBe(source.length);
    for (let i = 1; i < c1.pagination.pages.length; i++) {
      expect(c1.pagination.pages[i - 1].end_utf16).toBe(c1.pagination.pages[i].start_utf16);
      expect(c1.pagination.pages[i].lines.length).toBeGreaterThan(0);
    }

    // Cycle 2: Changing non-layout prefs (theme/brightness) hits Rust cache and skips host measurer.
    const c2 = await runNovelFontPaginationCycle(NovelFacade, measurer20, {
      handle,
      viewport: { width: 320, height: 480 },
      preferences: { fontSize: 20, lineHeight: 1.5, theme: "night", brightness: 0.2 },
      fontStackFingerprint: "PingFangSC@2x",
    });

    expect(c2.styleKey).toBe(c1.styleKey);
    expect(c2.usedHostMeasurer).toBe(false);
    expect(measureCalls).toBe(1);
    expect(c2.requestedBlocks).toBe(0);
    expect(c2.cachedBlocks).toBe(c1.requestedBlocks);
    expect(c2.pagination.cache_requests_delta).toBe(0);
    expect(c2.pagination.page_count).toBe(c1.pagination.page_count);

    // Cycle 3: Font resize invalidates style_key and preserves UTF-16 anchor with zero drift.
    const targetOffset = source.indexOf(`2${para}`);
    const anchorWrap = JSON.parse(NovelFacade.anchorAt(handle, targetOffset));
    expect(anchorWrap.ok).toBe(true);

    const measurer28 = makeDeterministicHostMeasurer(28);
    const c3 = await runNovelFontPaginationCycle(NovelFacade, measurer28, {
      handle,
      viewport: { width: 320, height: 480 },
      preferences: { fontSize: 28, lineHeight: 1.5, theme: "night" },
      fontStackFingerprint: "PingFangSC@2x",
      currentAnchor: anchorWrap.anchor,
    });

    expect(c3.styleKey).not.toBe(c1.styleKey);
    expect(c3.usedHostMeasurer).toBe(true);
    expect(c3.pagination.resolved_offset_utf16).toBe(targetOffset);
    const landed = c3.pagination.pages[c3.pagination.resolved_page_index!];
    expect(landed.start_utf16).toBeLessThanOrEqual(targetOffset);
    expect(targetOffset).toBeLessThan(landed.end_utf16);

    // Crux progress sync returns canonical anchor + NovelProgressEvent projection.
    const prog = syncNovelAnchorProgress(NovelFacade, handle, "pixiv:54321", targetOffset);
    expect(prog.anchor.offset).toBe(targetOffset);
    expect(prog.crux_event.domain).toBe("novel_progress");
    expect(prog.crux_event.payload.type).toBe("update_progress");
    expect(prog.crux_event.payload.novel_id).toBe("pixiv:54321");
    expect(prog.crux_event.payload.char_offset).toBe(targetOffset);
    expect(prog.crux_event.payload.total_chars).toBe(source.length);
  } finally {
    NovelFacade.closeDocument(handle);
  }
});

test("NSH-46 adapter: filterHostMeasureResults drops unknown blocks and validates viewport", async () => {
  const reqs: NovelMeasureRequest[] = [
    {
      block_index: 1,
      kind: "text",
      display_from: 0,
      width: 300,
      style_key: "0000000000000001",
      display_utf16: 10,
      text: "0123456789",
    },
    {
      block_index: 3,
      kind: "text",
      display_from: 0,
      width: 300,
      style_key: "0000000000000001",
      display_utf16: 4,
      text: "测试正文",
    },
  ];

  const filtered = filterHostMeasureResults(reqs, [
    { block_index: 99, line_breaks: [0], line_heights: [20], height: 20 },
    { block_index: 3, line_breaks: [0], line_heights: [24], height: 24 },
    { block_index: 1, line_breaks: [0, 5], line_heights: [24, 24], height: 48 },
  ]);

  expect(filtered.map((item) => item.block_index)).toEqual([1, 3]);
  expect(filtered[0].line_breaks).toEqual([0, 5]);

  let rejected = false;
  try {
    await runNovelFontPaginationCycle(NovelFacade, makeDeterministicHostMeasurer(18), {
      handle: 1,
      viewport: { width: 0, height: 480 },
      preferences: { fontSize: 18 },
      fontStackFingerprint: "default",
    });
  } catch {
    rejected = true;
  }
  expect(rejected).toBe(true);
});
