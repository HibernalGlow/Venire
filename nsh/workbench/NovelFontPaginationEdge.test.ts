import { expect, test } from "nsh/test";
import {
  filterHostMeasureResults,
  type NovelAnchor,
  type NovelDocumentProgressResponse,
  type NovelFacadePort,
  type NovelFontMeasureContext,
  type NovelFontMeasurer,
  type NovelHostMeasureResult,
  type NovelMeasureRequest,
  type NovelMeasureRequestsResponse,
  type NovelPaginateResponse,
  type NovelStyleKeyResponse,
  runNovelFontPaginationCycle,
  syncNovelAnchorProgress,
} from "../packages/reader-kit/src/novel_font_adapter";

interface CommitCallRecord {
  handle: number;
  width: number;
  height: number;
  styleKeyHex: string;
  resultsJson: string;
  currentAnchorJson: string;
}

interface MockFacadeState {
  styleKeyCalls: Array<{ prefsJson: string; fontStackFingerprint: string }>;
  requestCalls: Array<{ handle: number; width: number; styleKeyHex: string }>;
  commitCalls: CommitCallRecord[];
  progressCalls: Array<{ handle: number; novelId: string; anchorUtf16: number }>;
}

interface MockFacadeOptions {
  styleKeyRaw?: string;
  styleKeyResponse?: Partial<NovelStyleKeyResponse>;
  requestRaw?: string;
  requestResponse?: Partial<NovelMeasureRequestsResponse>;
  commitRaw?: string;
  commitResponse?: Partial<NovelPaginateResponse>;
  progressRaw?: string;
  progressResponse?: Partial<NovelDocumentProgressResponse>;
}

function createMockFacade(options: MockFacadeOptions = {}): {
  facade: NovelFacadePort;
  state: MockFacadeState;
} {
  const state: MockFacadeState = {
    styleKeyCalls: [],
    requestCalls: [],
    commitCalls: [],
    progressCalls: [],
  };

  const facade: NovelFacadePort = {
    computeStyleKey(prefsJson, fontStackFingerprint) {
      state.styleKeyCalls.push({ prefsJson, fontStackFingerprint });
      if (options.styleKeyRaw !== undefined) return options.styleKeyRaw;
      const body: NovelStyleKeyResponse = {
        ok: true,
        style_key: "000000000000abcd",
        ...options.styleKeyResponse,
      };
      return JSON.stringify(body);
    },
    async requestMeasurements(handle, width, styleKeyHex) {
      state.requestCalls.push({ handle, width, styleKeyHex });
      if (options.requestRaw !== undefined) return options.requestRaw;
      const body: NovelMeasureRequestsResponse = {
        ok: true,
        handle,
        doc_hash: "doc-hash-edge",
        style_key: styleKeyHex,
        width,
        total_measurable_blocks: 0,
        cached_blocks: 0,
        requests: [],
        ...options.requestResponse,
      };
      return JSON.stringify(body);
    },
    async commitMeasurementsAndPaginate(
      handle,
      width,
      height,
      styleKeyHex,
      resultsJson,
      currentAnchorJson,
    ) {
      state.commitCalls.push({
        handle,
        width,
        height,
        styleKeyHex,
        resultsJson,
        currentAnchorJson,
      });
      if (options.commitRaw !== undefined) return options.commitRaw;
      const body: NovelPaginateResponse = {
        ok: true,
        handle,
        doc_hash: "doc-hash-edge",
        style_key: styleKeyHex,
        cache_requests_delta: 0,
        cache_requests_total: 0,
        page_count: 0,
        pages: [],
        ...options.commitResponse,
      };
      return JSON.stringify(body);
    },
    setDocumentProgress(handle, novelId, anchorUtf16) {
      state.progressCalls.push({ handle, novelId, anchorUtf16 });
      if (options.progressRaw !== undefined) return options.progressRaw;
      const body: NovelDocumentProgressResponse = {
        ok: true,
        revision: 1,
        anchor: { offset: anchorUtf16, context: [], context_offset: 0 },
        cloud_page: 0,
        total_utf16: 1000,
        crux_event: {
          domain: "novel_progress",
          payload: {
            type: "update_progress",
            novel_id: novelId,
            chapter_index: 0,
            char_offset: anchorUtf16,
            total_chars: 1000,
            progress: anchorUtf16 / 1000,
          },
        },
        ...options.progressResponse,
      };
      return JSON.stringify(body);
    },
  };

  return { facade, state };
}

function makeRequest(overrides: Partial<NovelMeasureRequest> = {}): NovelMeasureRequest {
  return {
    block_index: 0,
    kind: "text",
    display_from: 0,
    width: 320,
    style_key: "000000000000abcd",
    display_utf16: 4,
    text: "测试文本",
    ...overrides,
  };
}

async function expectRejectMessage(fn: () => Promise<unknown>, fragment: string): Promise<void> {
  let caught: unknown = null;
  try {
    await fn();
  } catch (err) {
    caught = err;
  }
  expect(caught instanceof Error).toBe(true);
  expect((caught as Error).message.includes(fragment)).toBe(true);
}

function expectThrowMessage(fn: () => unknown, fragment: string): void {
  let caught: unknown = null;
  try {
    fn();
  } catch (err) {
    caught = err;
  }
  expect(caught instanceof Error).toBe(true);
  expect((caught as Error).message.includes(fragment)).toBe(true);
}

test("empty document skips host measurer and commits empty results/anchor payloads", async () => {
  const { facade, state } = createMockFacade({
    requestResponse: {
      total_measurable_blocks: 0,
      cached_blocks: 0,
      requests: [],
    },
    commitResponse: {
      page_count: 0,
      pages: [],
    },
  });

  let measurerCalls = 0;
  const measurer: NovelFontMeasurer = () => {
    measurerCalls += 1;
    return [];
  };

  const result = await runNovelFontPaginationCycle(facade, measurer, {
    handle: 7,
    viewport: { width: 320, height: 640 },
    preferences: {},
    fontStackFingerprint: "PingFangSC@2x",
  });

  expect(result.usedHostMeasurer).toBe(false);
  expect(measurerCalls).toBe(0);
  expect(result.requestedBlocks).toBe(0);
  expect(result.cachedBlocks).toBe(0);
  expect(result.pagination.page_count).toBe(0);
  expect(result.pagination.pages).toEqual([]);
  expect(state.commitCalls.length).toBe(1);
  expect(state.commitCalls[0].resultsJson).toBe("");
  expect(state.commitCalls[0].currentAnchorJson).toBe("");
});

test("full cache hit skips host measurer even when document has cached blocks", async () => {
  const { facade } = createMockFacade({
    requestResponse: {
      total_measurable_blocks: 42,
      cached_blocks: 42,
      requests: [],
    },
    commitResponse: {
      cache_requests_delta: 0,
      cache_requests_total: 42,
      page_count: 12,
    },
  });

  let measurerCalls = 0;
  const result = await runNovelFontPaginationCycle(
    facade,
    () => {
      measurerCalls += 1;
      return [];
    },
    {
      handle: 9,
      viewport: { width: 400, height: 800 },
      preferences: { fontSize: 18, lineHeight: 1.6 },
      fontStackFingerprint: "PingFangSC@2x",
      currentAnchor: null,
    },
  );

  expect(result.usedHostMeasurer).toBe(false);
  expect(measurerCalls).toBe(0);
  expect(result.cachedBlocks).toBe(42);
  expect(result.pagination.page_count).toBe(12);
});

test("super-long paragraph with CJK and emoji surrogate pairs passes through intact", async () => {
  // Each "汉a😀" occupies 4 UTF-16 code units (1 + 1 + 2 surrogate pair).
  const unit = "汉a😀";
  const repeats = 3000;
  const longText = unit.repeat(repeats);
  const displayUtf16 = longText.length; // 12000 UTF-16 code units
  const lineStep = 24;
  const expectedLineBreaks: number[] = [];
  for (let d = 0; d < displayUtf16; d += lineStep) {
    expectedLineBreaks.push(d);
  }
  const lineHeight = 27;
  const expectedLineHeights = expectedLineBreaks.map(() => lineHeight);
  const totalHeight = expectedLineBreaks.length * lineHeight;

  const longReq = makeRequest({
    block_index: 5,
    display_from: 0,
    width: 360,
    display_utf16: displayUtf16,
    text: longText,
  });

  const { facade, state } = createMockFacade({
    requestResponse: {
      total_measurable_blocks: 1,
      cached_blocks: 0,
      requests: [longReq],
    },
    commitResponse: {
      cache_requests_delta: 1,
      cache_requests_total: 1,
      page_count: 18,
      pages: [
        {
          page_index: 0,
          start_utf16: 0,
          end_utf16: 720,
          lines: [{ block_index: 5, start_utf16: 0, end_utf16: 24, height: lineHeight }],
        },
      ],
    },
  });

  let capturedContext: NovelFontMeasureContext | null = null;
  let capturedReqLen = -1;
  const measurer: NovelFontMeasurer = async (requests, context) => {
    capturedContext = context;
    capturedReqLen = requests[0].text.length;
    return [
      {
        block_index: requests[0].block_index,
        line_breaks: expectedLineBreaks,
        line_heights: expectedLineHeights,
        height: totalHeight,
      },
    ];
  };

  const result = await runNovelFontPaginationCycle(facade, measurer, {
    handle: 11,
    viewport: { width: 360, height: 640 },
    preferences: { fontSize: 18, lineHeight: 1.5, letterSpacing: 0.2 },
    fontStackFingerprint: "PingFangSC+AppleColorEmoji@2x",
  });

  expect(result.usedHostMeasurer).toBe(true);
  expect(capturedReqLen).toBe(displayUtf16);
  expect(capturedContext).toEqual({
    width: 360,
    styleKey: "000000000000abcd",
    fontStackFingerprint: "PingFangSC+AppleColorEmoji@2x",
  });

  const committed = JSON.parse(state.commitCalls[0].resultsJson) as NovelHostMeasureResult[];
  expect(committed.length).toBe(1);
  expect(committed[0].block_index).toBe(5);
  expect(committed[0].line_breaks.length).toBe(expectedLineBreaks.length);
  expect(committed[0].line_heights.length).toBe(expectedLineHeights.length);
  expect(committed[0].line_breaks[0]).toBe(0);
  expect(committed[0].line_breaks[committed[0].line_breaks.length - 1]).toBe(
    expectedLineBreaks[expectedLineBreaks.length - 1],
  );
  expect(committed[0].height).toBe(totalHeight);
});

test("filterHostMeasureResults handles empty inputs, ordering, duplicates, unknowns, and array cloning", () => {
  expect(filterHostMeasureResults([], [])).toEqual([]);
  expect(filterHostMeasureResults([makeRequest({ block_index: 2 })], [])).toEqual([]);

  const reqs = [
    makeRequest({ block_index: 10 }),
    makeRequest({ block_index: 20 }),
    makeRequest({ block_index: 30 }),
  ];

  const sourceBreaks = [0, 8];
  const sourceHeights = [24, 24];

  const filtered = filterHostMeasureResults(reqs, [
    { block_index: 999, line_breaks: [0], line_heights: [10], height: 10 },
    { block_index: 30, line_breaks: [0], line_heights: [20], height: 20 },
    { block_index: 10, line_breaks: [0], line_heights: [12], height: 12 },
    // Duplicate entry for block 10: latest entry wins and arrays must be cloned.
    { block_index: 10, line_breaks: sourceBreaks, line_heights: sourceHeights, height: 48 },
  ]);

  // Block 20 is intentionally omitted rather than synthesized with 0 height.
  expect(filtered.map((item) => item.block_index)).toEqual([10, 30]);
  expect(filtered[0].height).toBe(48);
  expect(filtered[0].line_breaks).toEqual([0, 8]);
  expect(filtered[0].line_heights).toEqual([24, 24]);

  // Mutating original arrays must not mutate normalized results.
  sourceBreaks.push(16);
  sourceHeights.push(24);
  expect(filtered[0].line_breaks).toEqual([0, 8]);
  expect(filtered[0].line_heights).toEqual([24, 24]);
});

test("host measurement fallback: partial/empty results forward verbatim and measurer rejection aborts commit", async () => {
  const reqs = [makeRequest({ block_index: 1 }), makeRequest({ block_index: 2 })];
  const { facade, state } = createMockFacade({
    requestResponse: {
      total_measurable_blocks: 2,
      cached_blocks: 0,
      requests: reqs,
    },
  });

  // Fallback case: host measurer omits block 2 -> adapter must NOT fabricate 0-height placeholder.
  const partialRes = await runNovelFontPaginationCycle(
    facade,
    async () => [{ block_index: 1, line_breaks: [0], line_heights: [24], height: 24 }],
    {
      handle: 3,
      viewport: { width: 320, height: 480 },
      preferences: { fontSize: 16 },
      fontStackFingerprint: "",
    },
  );
  expect(partialRes.usedHostMeasurer).toBe(true);
  expect(state.commitCalls.length).toBe(1);
  expect(JSON.parse(state.commitCalls[0].resultsJson)).toEqual([
    { block_index: 1, line_breaks: [0], line_heights: [24], height: 24 },
  ]);

  // Empty fallback case: host measurer returns [] -> resultsJson is "[]".
  const emptyFallback = await runNovelFontPaginationCycle(facade, () => [], {
    handle: 3,
    viewport: { width: 320, height: 480 },
    preferences: { fontSize: 16 },
    fontStackFingerprint: "",
  });
  expect(emptyFallback.usedHostMeasurer).toBe(true);
  expect(state.commitCalls.length).toBe(2);
  expect(state.commitCalls[1].resultsJson).toBe("[]");

  // Rejection case: measurer throws -> error propagates and commit is NOT invoked.
  const callsBeforeThrow = state.commitCalls.length;
  await expectRejectMessage(
    () =>
      runNovelFontPaginationCycle(
        facade,
        async () => {
          throw new Error("font_engine_unavailable");
        },
        {
          handle: 3,
          viewport: { width: 320, height: 480 },
          preferences: { fontSize: 16 },
          fontStackFingerprint: "fallback",
        },
      ),
    "font_engine_unavailable",
  );
  expect(state.commitCalls.length).toBe(callsBeforeThrow);
});

test("viewport validation rejects zero, negative, NaN, and Infinity dimensions", async () => {
  const { facade, state } = createMockFacade();
  const noopMeasurer: NovelFontMeasurer = () => [];
  const badViewports = [
    { width: 0, height: 480 },
    { width: -100, height: 480 },
    { width: Number.NaN, height: 480 },
    { width: Number.POSITIVE_INFINITY, height: 480 },
    { width: 320, height: 0 },
    { width: 320, height: -1 },
    { width: 320, height: Number.NaN },
    { width: 320, height: Number.NEGATIVE_INFINITY },
  ];

  for (const viewport of badViewports) {
    await expectRejectMessage(
      () =>
        runNovelFontPaginationCycle(facade, noopMeasurer, {
          handle: 1,
          viewport,
          preferences: {},
          fontStackFingerprint: "default",
        }),
      "novel_font_adapter: viewport.",
    );
  }
  expect(state.styleKeyCalls.length).toBe(0);
});

test("invalid JSON, non-object JSON, and ok=false responses report stage-scoped errors", async () => {
  await expectRejectMessage(
    () =>
      runNovelFontPaginationCycle(
        createMockFacade({ styleKeyRaw: "{bad-json" }).facade,
        () => [],
        { handle: 1, viewport: { width: 320, height: 480 }, preferences: {}, fontStackFingerprint: "x" },
      ),
    "novel_font_adapter(computeStyleKey): invalid JSON response",
  );

  await expectRejectMessage(
    () =>
      runNovelFontPaginationCycle(
        createMockFacade({ styleKeyRaw: "null" }).facade,
        () => [],
        { handle: 1, viewport: { width: 320, height: 480 }, preferences: {}, fontStackFingerprint: "x" },
      ),
    "novel_font_adapter(computeStyleKey): response must be a JSON object",
  );

  await expectRejectMessage(
    () =>
      runNovelFontPaginationCycle(
        createMockFacade({ requestResponse: { ok: false, error: "handle_closed" } }).facade,
        () => [],
        { handle: 1, viewport: { width: 320, height: 480 }, preferences: {}, fontStackFingerprint: "x" },
      ),
    "novel_font_adapter(requestMeasurements): handle_closed",
  );

  await expectRejectMessage(
    () =>
      runNovelFontPaginationCycle(
        createMockFacade({ commitResponse: { ok: false } }).facade,
        () => [],
        { handle: 1, viewport: { width: 320, height: 480 }, preferences: {}, fontStackFingerprint: "x" },
      ),
    "novel_font_adapter(commitMeasurementsAndPaginate): unknown_rust_error",
  );

  expectThrowMessage(
    () =>
      syncNovelAnchorProgress(
        createMockFacade({ progressRaw: '"not-an-object"' }).facade,
        1,
        "pixiv:1",
        10,
      ),
    "novel_font_adapter(setDocumentProgress): response must be a JSON object",
  );

  expectThrowMessage(
    () =>
      syncNovelAnchorProgress(
        createMockFacade({ progressResponse: { ok: false, error: "doc_not_found" } }).facade,
        1,
        "pixiv:1",
        10,
      ),
    "novel_font_adapter(setDocumentProgress): doc_not_found",
  );
});

test("anchor recovery boundaries preserve start/context anchors and clamp progress offsets", async () => {
  const startAnchor: NovelAnchor = { offset: 0, context: [], context_offset: 0 };
  const midAnchor: NovelAnchor = {
    offset: 1234,
    context: [0x6c49, 0x0061, 0xd83d, 0xde00], // "汉a😀" UTF-16 code units
    context_offset: 2,
  };

  const { facade, state } = createMockFacade({
    requestResponse: { total_measurable_blocks: 0, cached_blocks: 0, requests: [] },
    commitResponse: {
      page_count: 5,
      resolved_offset_utf16: 1234,
      resolved_page_index: 3,
    },
  });

  await runNovelFontPaginationCycle(facade, () => [], {
    handle: 5,
    viewport: { width: 320, height: 480 },
    preferences: { fontSize: 18 },
    fontStackFingerprint: "PingFangSC@2x",
    currentAnchor: startAnchor,
  });
  expect(JSON.parse(state.commitCalls[0].currentAnchorJson)).toEqual(startAnchor);

  const midCycle = await runNovelFontPaginationCycle(facade, () => [], {
    handle: 5,
    viewport: { width: 320, height: 480 },
    preferences: { fontSize: 18 },
    fontStackFingerprint: "PingFangSC@2x",
    currentAnchor: midAnchor,
  });
  expect(JSON.parse(state.commitCalls[1].currentAnchorJson)).toEqual(midAnchor);
  expect(midCycle.pagination.resolved_offset_utf16).toBe(1234);
  expect(midCycle.pagination.resolved_page_index).toBe(3);

  // syncNovelAnchorProgress clamps negative offsets to 0 and floors fractional offsets.
  const clampedNeg = syncNovelAnchorProgress(facade, 5, "pixiv:999", -42);
  expect(state.progressCalls[0].anchorUtf16).toBe(0);
  expect(clampedNeg.anchor.offset).toBe(0);
  expect(clampedNeg.crux_event.domain).toBe("novel_progress");
  expect(clampedNeg.crux_event.payload.novel_id).toBe("pixiv:999");

  const flooredPos = syncNovelAnchorProgress(facade, 5, "pixiv:999", 512.95);
  expect(state.progressCalls[1].anchorUtf16).toBe(512);
  expect(flooredPos.anchor.offset).toBe(512);
  expect(flooredPos.crux_event.payload.char_offset).toBe(512);
});
