import { expect, test } from "nsh/test";
import { NovelFacade } from "venire-novel-nshm";

interface MeasureReq {
  block_index: number;
  kind: string;
  display_from: number;
  width: number;
  style_key: string;
  display_utf16: number;
  text: string;
}

/** Deterministic host font measurer (simulates real host TextLayout line breaking). */
function simulateHostMeasure(requests: MeasureReq[], fontSize: number, lineHeightRatio = 1.5) {
  return requests.map((req) => {
    const len = req.display_utf16;
    const cpl = Math.max(1, Math.floor(req.width / fontSize));
    const lineH = fontSize * lineHeightRatio;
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
    if (breaks.length === 0) {
      breaks.push(0);
    }
    return {
      block_index: req.block_index,
      line_breaks: breaks,
      line_heights: breaks.map(() => lineH),
      height: lineH * breaks.length,
    };
  });
}

test("NSH-60 PoC: venire-novel-nshm auto-typed async parse, paginate & monotonic progress", async () => {
  const sample = "[chapter:序章]\n你好世界\n[newpage]\n[chapter:第二章]\n尾声\n";
  const parsed = JSON.parse(await NovelFacade.parse(sample));
  expect(parsed.ok).toBe(true);
  expect(parsed.total_utf16).toBe(sample.length);
  expect(parsed.page_break_count).toBe(1);
  expect(parsed.chapters.length).toBe(2);
  expect(parsed.chapters[0].title).toBe("序章");
  expect(parsed.chapters[1].title).toBe("第二章");

  const pages = JSON.parse(await NovelFacade.paginate(parsed.total_utf16, 12));
  expect(pages.length).toBeGreaterThan(1);
  expect(pages[0].start_utf16).toBe(0);
  expect(pages[pages.length - 1].end_utf16).toBe(parsed.total_utf16);

  const p1 = JSON.parse(NovelFacade.setProgress(15));
  expect(p1.anchor_utf16).toBe(15);
  expect(p1.revision).toBeGreaterThan(0);

  const p2 = JSON.parse(NovelFacade.getProgress());
  expect(p2.anchor_utf16).toBe(15);
  expect(p2.revision).toBe(p1.revision);
});

test("NSH-46 protocol: host font-measurement pagination, incremental cache, style_key & image/newpage rules", async () => {
  const para = "春江潮水连海平，海上明月共潮生。滟滟随波千万里，何处春江无月明！";
  const source =
    "[chapter:第一章]\n" +
    `0${para}\n\n1${para}\n\n2${para}\n` +
    "[newpage]\n" +
    "[pixivimage:12345]\n" +
    "[chapter:第二章]\n" +
    `3${para}\n`;

  const opened = JSON.parse(await NovelFacade.openDocument(source, false));
  expect(opened.ok).toBe(true);
  expect(opened.total_utf16).toBe(source.length);
  expect(opened.page_break_count).toBe(1);
  expect(opened.image_markers.length).toBe(1);
  expect(opened.image_markers[0].target).toBe("pixivimage:12345");

  const handle: number = opened.handle;

  // Non-layout preference changes (theme / brightness / ttsRate) must NOT change style_key.
  const skDay = JSON.parse(
    NovelFacade.computeStyleKey(
      JSON.stringify({ fontSize: 20, lineHeight: 1.5, theme: "day", brightness: 0.9, ttsRate: 1.0 }),
      "PingFangSC@2x",
    ),
  );
  const skNight = JSON.parse(
    NovelFacade.computeStyleKey(
      JSON.stringify({ fontSize: 20, lineHeight: 1.5, theme: "night", brightness: 0.2, ttsRate: 1.8 }),
      "PingFangSC@2x",
    ),
  );
  const skLarge = JSON.parse(
    NovelFacade.computeStyleKey(
      JSON.stringify({ fontSize: 28, lineHeight: 1.5, theme: "night" }),
      "PingFangSC@2x",
    ),
  );
  expect(skDay.ok).toBe(true);
  expect(skDay.style_key).toBe(skNight.style_key);
  expect(skLarge.style_key).not.toBe(skDay.style_key);

  // Stage 1: Request missing measurements.
  const req1 = JSON.parse(await NovelFacade.requestMeasurements(handle, 320, skDay.style_key));
  expect(req1.ok).toBe(true);
  expect(req1.cached_blocks).toBe(0);
  expect(req1.requests.length).toBe(req1.total_measurable_blocks);

  // Bad JSON must be rejected strictly WITHOUT polluting LayoutCache.
  const badCommit = JSON.parse(
    await NovelFacade.commitMeasurementsAndPaginate(handle, 320, 480, skDay.style_key, "{not-valid-json", ""),
  );
  expect(badCommit.ok).toBe(false);
  const reqAfterBad = JSON.parse(await NovelFacade.requestMeasurements(handle, 320, skDay.style_key));
  expect(reqAfterBad.cached_blocks).toBe(0);
  expect(reqAfterBad.requests.length).toBe(req1.total_measurable_blocks);

  // Stage 2 & 3: Host measures real font & commits to Rust paginator.
  const hostMeasures20 = simulateHostMeasure(req1.requests, 20);
  const pageRes1 = JSON.parse(
    await NovelFacade.commitMeasurementsAndPaginate(
      handle,
      320,
      480,
      skDay.style_key,
      JSON.stringify(hostMeasures20),
      "",
    ),
  );
  expect(pageRes1.ok).toBe(true);
  expect(pageRes1.cache_requests_delta).toBe(req1.total_measurable_blocks);
  expect(pageRes1.pages.length).toBeGreaterThan(2);

  // Contiguous [0, total_utf16) coverage check.
  expect(pageRes1.pages[0].start_utf16).toBe(0);
  expect(pageRes1.pages[pageRes1.pages.length - 1].end_utf16).toBe(source.length);
  for (let i = 1; i < pageRes1.pages.length; i++) {
    expect(pageRes1.pages[i - 1].end_utf16).toBe(pageRes1.pages[i].start_utf16);
    expect(pageRes1.pages[i].start_utf16).toBeLessThan(pageRes1.pages[i].end_utf16);
  }

  // Image block must occupy an entire page exclusively.
  const imgBlock = opened.blocks.find((b: { kind: string }) => b.kind === "image");
  expect(imgBlock).toBeDefined();
  const imgPage = pageRes1.pages.find((p: { lines: Array<{ block_index: number }> }) =>
    p.lines.some((l) => l.block_index === imgBlock.block_index),
  );
  expect(imgPage).toBeDefined();
  expect(imgPage.lines.length).toBe(1);

  // Incremental cache verification: second request for same (width, style_key) has 0 missing blocks.
  const req2 = JSON.parse(await NovelFacade.requestMeasurements(handle, 320, skNight.style_key));
  expect(req2.requests.length).toBe(0);
  expect(req2.cached_blocks).toBe(req1.total_measurable_blocks);

  const pageResCached = JSON.parse(
    await NovelFacade.commitMeasurementsAndPaginate(handle, 320, 480, skNight.style_key, "", ""),
  );
  expect(pageResCached.ok).toBe(true);
  expect(pageResCached.cache_requests_delta).toBe(0);
  expect(pageResCached.page_count).toBe(pageRes1.page_count);

  // Changing fontSize invalidates style_key and preserves reading anchor with 0 UTF-16 drift.
  const targetOffset = source.indexOf("2" + para);
  const anchorRes = JSON.parse(NovelFacade.anchorAt(handle, targetOffset));
  expect(anchorRes.ok).toBe(true);

  const reqLarge = JSON.parse(await NovelFacade.requestMeasurements(handle, 320, skLarge.style_key));
  expect(reqLarge.requests.length).toBe(req1.total_measurable_blocks);
  const hostMeasures28 = simulateHostMeasure(reqLarge.requests, 28);
  const pageResLarge = JSON.parse(
    await NovelFacade.commitMeasurementsAndPaginate(
      handle,
      320,
      480,
      skLarge.style_key,
      JSON.stringify(hostMeasures28),
      JSON.stringify(anchorRes.anchor),
    ),
  );
  expect(pageResLarge.ok).toBe(true);
  expect(pageResLarge.resolved_offset_utf16).toBe(targetOffset);
  const landedPage = pageResLarge.pages[pageResLarge.resolved_page_index];
  expect(landedPage.start_utf16).toBeLessThanOrEqual(targetOffset);
  expect(targetOffset).toBeLessThan(landedPage.end_utf16);

  // Document progress emits Crux NovelProgressEvent projection.
  const docProg = JSON.parse(NovelFacade.setDocumentProgress(handle, "pixiv:998877", targetOffset));
  expect(docProg.ok).toBe(true);
  expect(docProg.anchor.offset).toBe(targetOffset);
  expect(docProg.crux_event.domain).toBe("novel_progress");
  expect(docProg.crux_event.payload.type).toBe("update_progress");
  expect(docProg.crux_event.payload.novel_id).toBe("pixiv:998877");
  expect(docProg.crux_event.payload.char_offset).toBe(targetOffset);
  expect(docProg.crux_event.payload.total_chars).toBe(source.length);

  const closed = JSON.parse(NovelFacade.closeDocument(handle));
  expect(closed.ok).toBe(true);
  expect(closed.closed).toBe(true);
});

test("Boundary: UTF-16 surrogate pairs, prefix-shifted anchor recovery & TTS safety", async () => {
  const source = "序言😀🌸\r\n主体𠀀内容测试[newpage]\r\n结尾✨";
  const opened = JSON.parse(await NovelFacade.openDocument(source, false));
  expect(opened.ok).toBe(true);
  expect(opened.total_utf16).toBe(source.length);

  // Offset right at supplementary-plane character "𠀀" (length 2 in UTF-16).
  const targetOff = source.indexOf("𠀀");
  expect(targetOff).toBeGreaterThan(0);
  const anchorWrap = JSON.parse(NovelFacade.anchorAt(opened.handle, targetOff));
  expect(anchorWrap.ok).toBe(true);
  expect(anchorWrap.anchor.offset).toBe(targetOff);

  // Re-open with an inserted prefix containing emoji + CRLF; anchor must recover exact shifted UTF-16 offset.
  const prefix = "新增前言🚀：\r\n";
  const shiftedDoc = JSON.parse(await NovelFacade.openDocument(prefix + source, false));
  const resolved = JSON.parse(
    NovelFacade.anchorResolve(shiftedDoc.handle, JSON.stringify(anchorWrap.anchor)),
  );
  expect(resolved.ok).toBe(true);
  expect(resolved.offset_utf16).toBe(targetOff + prefix.length);

  // TTS segmentation with minimal limit=2 must never split surrogate pairs into U+FFFD.
  const speech = JSON.parse(await NovelFacade.speechFrom(opened.handle, 0, 2));
  expect(speech.ok).toBe(true);
  expect(speech.utterances.length).toBeGreaterThan(0);
  for (const u of speech.utterances as Array<{ text: string; start: number; end: number }>) {
    expect(u.text.includes("\uFFFD")).toBe(false);
    expect(u.start).toBeLessThanOrEqual(u.end);
  }

  NovelFacade.closeDocument(opened.handle);
  NovelFacade.closeDocument(shiftedDoc.handle);
});

test("Boundary: Pixiv special markup, invalid tags, ruby search & local TXT mode", async () => {
  const source =
    "[chapter:第一章]\r\n" +
    "题[[rb:漢字>かんじ]]与[[jumpuri:链接>https://example.com]]尾\r\n" +
    "保留非法:[jump:0] [[rb: >x]] [pixivimage:0-1]\r\n" +
    "[newpage][jump:2]\r\n" +
    "[pixivimage:12345-2]\r\n" +
    "[uploadedimage:67890]\r\n" +
    "第二页正文";

  const opened = JSON.parse(await NovelFacade.openDocument(source, false));
  expect(opened.ok).toBe(true);
  expect(opened.total_utf16).toBe(source.length);
  expect(opened.page_break_count).toBe(1);
  expect(opened.image_markers.length).toBe(2);
  expect(opened.image_markers[0].target).toBe("pixivimage:12345-2");
  expect(opened.image_markers[1].target).toBe("uploadedimage:67890");

  // Merged inline text block preserves both rb & jumpuri spans.
  const merged = opened.blocks.find((b: { text: string }) => b.text === "题漢字与链接尾");
  expect(merged).toBeDefined();
  expect(merged.spans.length).toBe(2);
  expect(merged.spans[0].kind).toBe("rb");
  expect(merged.spans[0].value).toBe("かんじ");
  expect(merged.spans[1].kind).toBe("jumpuri");
  expect(merged.spans[1].value).toBe("https://example.com");

  // Invalid tags stay verbatim as plain text.
  const invalidLine = opened.blocks.find((b: { text: string }) =>
    b.text.includes("[jump:0]") && b.text.includes("[[rb: >x]]") && b.text.includes("[pixivimage:0-1]"),
  );
  expect(invalidLine).toBeDefined();

  // Valid [jump:2] parsed as jump block; jumpToPage(2) lands right after [newpage].
  const jumpBlock = opened.blocks.find((b: { kind: string; target: string }) => b.kind === "jump");
  expect(jumpBlock).toBeDefined();
  expect(jumpBlock.target).toBe("2");
  const jumpPage2 = JSON.parse(NovelFacade.jumpToPage(opened.handle, 2));
  expect(jumpPage2.ok).toBe(true);
  expect(jumpPage2.offset_utf16).toBe(source.indexOf("[newpage]") + "[newpage]".length);

  // Search across ruby markup maps hit back to exact raw UTF-16 source offset.
  const searchRes = JSON.parse(await NovelFacade.search(opened.handle, "漢字与", false, false));
  expect(searchRes.ok).toBe(true);
  expect(searchRes.hits.length).toBe(1);
  expect(searchRes.hits[0].start).toBe(source.indexOf("漢字"));

  // Local TXT mode recognizes Chinese/English chapter headings and keeps [newpage] literal.
  const localSrc = "第一章 序幕\r\n正文[newpage]\r\nChapter 2 Finale\r\n终章内容";
  const localDoc = JSON.parse(await NovelFacade.openDocument(localSrc, true));
  expect(localDoc.ok).toBe(true);
  expect(localDoc.page_break_count).toBe(0);
  expect(localDoc.chapters.map((c: { title: string }) => c.title)).toEqual([
    "第一章 序幕",
    "Chapter 2 Finale",
  ]);

  NovelFacade.closeDocument(opened.handle);
  NovelFacade.closeDocument(localDoc.handle);
});

test("Boundary: empty document, consecutive blank lines, CRLF & hostile host measurements", async () => {
  // 1) Empty document
  const emptyDoc = JSON.parse(await NovelFacade.openDocument("", false));
  expect(emptyDoc.ok).toBe(true);
  expect(emptyDoc.total_utf16).toBe(0);
  const emptySk = JSON.parse(NovelFacade.computeStyleKey("{}", "default")).style_key;
  const emptyPages = JSON.parse(
    await NovelFacade.commitMeasurementsAndPaginate(emptyDoc.handle, 300, 500, emptySk, "[]", ""),
  );
  expect(emptyPages.ok).toBe(true);
  expect(emptyPages.pages.length).toBe(1);
  expect(emptyPages.pages[0].start_utf16).toBe(0);
  expect(emptyPages.pages[0].end_utf16).toBe(0);
  NovelFacade.closeDocument(emptyDoc.handle);

  // 2) BOM + leading/consecutive/trailing CRLF blank lines
  const crlfSource = "\uFEFF\r\n\r\n第一段\r\n\r\n\r\n第二段\r\n";
  const crlfDoc = JSON.parse(await NovelFacade.openDocument(crlfSource, false));
  expect(crlfDoc.ok).toBe(true);
  expect(crlfDoc.total_utf16).toBe(crlfSource.length);
  const blanks = crlfDoc.blocks.filter((b: { kind: string }) => b.kind === "blank");
  expect(blanks.length).toBeGreaterThanOrEqual(3);

  const sk = JSON.parse(NovelFacade.computeStyleKey('{"fontSize":18}', "default")).style_key;
  const reqs = JSON.parse(await NovelFacade.requestMeasurements(crlfDoc.handle, 240, sk));
  expect(reqs.ok).toBe(true);

  // Hostile host measurements (unsorted/duplicate/out-of-bounds breaks + negative heights)
  // must still be clamped by venire_novel_core into contiguous [0, total_utf16) pages.
  const hostile = reqs.requests.map((r: MeasureReq) => ({
    block_index: r.block_index,
    line_breaks: [5, 2, 99999, 1],
    line_heights: [-10, 0, -5],
    height: -1,
  }));
  const pages = JSON.parse(
    await NovelFacade.commitMeasurementsAndPaginate(
      crlfDoc.handle,
      240,
      400,
      sk,
      JSON.stringify(hostile),
      "",
    ),
  );
  expect(pages.ok).toBe(true);
  expect(pages.pages[0].start_utf16).toBe(0);
  expect(pages.pages[pages.pages.length - 1].end_utf16).toBe(crlfSource.length);
  for (let i = 1; i < pages.pages.length; i++) {
    expect(pages.pages[i - 1].end_utf16).toBe(pages.pages[i].start_utf16);
  }
  NovelFacade.closeDocument(crlfDoc.handle);
});
