import { expect, test } from "nsh/test";
import {
  NovelFacadeError,
  assertNonEmptyResultsJson,
  assertStyleKeyHex,
  createNovelFacadeAdapter,
  decodeNovelReply,
  normalizeNovelError,
  runNovelPoCSession,
  wrapCamelCaseNovelFacade,
  type CamelCaseNovelFacadeLike,
  type NovelFacadeLike,
} from "./src/novelFacadeAdapter";

function captureError(fn: () => unknown): unknown {
  try {
    fn();
  } catch (err: unknown) {
    return err;
  }
  throw new Error("Expected synchronous call to throw");
}

async function captureAsyncError(fn: () => Promise<unknown>): Promise<unknown> {
  try {
    await fn();
  } catch (err: unknown) {
    return err;
  }
  throw new Error("Expected async call to reject");
}

interface MockCallLog {
  open_document: Array<{ source: string; localTxt: boolean }>;
  close_document: number[];
  compute_style_key: Array<{ prefsJson: string; fontStackFingerprint: string }>;
  request_measurements: Array<{ handle: number; width: number; styleKeyHex: string }>;
  commit_measurements_and_paginate: Array<{
    handle: number;
    width: number;
    height: number;
    styleKeyHex: string;
    resultsJson: string;
    currentAnchorJson: string;
  }>;
  set_document_progress: Array<{ handle: number; novelId: string; anchorUtf16: number }>;
}

function createMockFacade(overrides: Partial<NovelFacadeLike> = {}): {
  facade: NovelFacadeLike;
  calls: MockCallLog;
} {
  const calls: MockCallLog = {
    open_document: [],
    close_document: [],
    compute_style_key: [],
    request_measurements: [],
    commit_measurements_and_paginate: [],
    set_document_progress: [],
  };

  const defaults: NovelFacadeLike = {
    open_document: (source, localTxt) => {
      calls.open_document.push({ source, localTxt });
      return JSON.stringify({
        ok: true,
        handle: 42,
        doc_hash: "abc123",
        total_utf16: 1200,
        block_count: 2,
        page_break_count: 0,
        page_starts: [0],
        chapters: [{ title: "Chapter 1", offset_utf16: 0 }],
        image_markers: [],
        blocks: [
          {
            block_index: 0,
            kind: "paragraph",
            start_utf16: 0,
            end_utf16: 600,
            display_utf16: 600,
            text: "Hello novel",
            spans: [],
            target: "",
          },
        ],
      });
    },
    close_document: (handle) => {
      calls.close_document.push(handle);
      return JSON.stringify({ ok: true, handle, closed: true });
    },
    compute_style_key: (prefsJson, fontStackFingerprint) => {
      calls.compute_style_key.push({ prefsJson, fontStackFingerprint });
      return JSON.stringify({
        ok: true,
        style_key: "00000000DEADbeef",
        normalized_prefs: { fontSize: 18 },
      });
    },
    request_measurements: (handle, width, styleKeyHex) => {
      calls.request_measurements.push({ handle, width, styleKeyHex });
      return JSON.stringify({
        ok: true,
        handle,
        doc_hash: "abc123",
        style_key: styleKeyHex,
        width,
        total_measurable_blocks: 1,
        cached_blocks: 0,
        requests: [
          {
            block_index: 0,
            kind: "paragraph",
            display_from: 0,
            width,
            style_key: styleKeyHex,
            display_utf16: 600,
            text: "Hello novel",
          },
        ],
      });
    },
    commit_measurements_and_paginate: (
      handle,
      width,
      height,
      styleKeyHex,
      resultsJson,
      currentAnchorJson,
    ) => {
      calls.commit_measurements_and_paginate.push({
        handle,
        width,
        height,
        styleKeyHex,
        resultsJson,
        currentAnchorJson,
      });
      return JSON.stringify({
        ok: true,
        handle,
        doc_hash: "abc123",
        style_key: styleKeyHex,
        cache_requests_delta: 1,
        cache_requests_total: 1,
        page_count: 2,
        pages: [
          {
            page_index: 0,
            start_utf16: 0,
            end_utf16: 600,
            lines: [{ block_index: 0, start_utf16: 0, end_utf16: 600, height: 24 }],
          },
        ],
        resolved_offset_utf16: 120,
        resolved_page_index: 0,
      });
    },
    set_document_progress: (handle, novelId, anchorUtf16) => {
      calls.set_document_progress.push({ handle, novelId, anchorUtf16 });
      return JSON.stringify({
        ok: true,
        revision: 3,
        anchor: { offset: anchorUtf16 },
        cloud_page: 1,
        total_utf16: 1200,
        crux_event: {
          domain: "novel",
          payload: {
            type: "progress",
            novel_id: novelId,
            chapter_index: 0,
            char_offset: anchorUtf16,
            total_chars: 1200,
            progress: 0.1,
          },
        },
      });
    },
  };

  const facade: NovelFacadeLike = {
    open_document: (source, localTxt) => {
      if (overrides.open_document) {
        calls.open_document.push({ source, localTxt });
        return overrides.open_document(source, localTxt);
      }
      return defaults.open_document(source, localTxt);
    },
    close_document: (handle) => {
      if (overrides.close_document) {
        calls.close_document.push(handle);
        return overrides.close_document(handle);
      }
      return defaults.close_document(handle);
    },
    compute_style_key: (prefsJson, fontStackFingerprint) => {
      if (overrides.compute_style_key) {
        calls.compute_style_key.push({ prefsJson, fontStackFingerprint });
        return overrides.compute_style_key(prefsJson, fontStackFingerprint);
      }
      return defaults.compute_style_key(prefsJson, fontStackFingerprint);
    },
    request_measurements: (handle, width, styleKeyHex) => {
      if (overrides.request_measurements) {
        calls.request_measurements.push({ handle, width, styleKeyHex });
        return overrides.request_measurements(handle, width, styleKeyHex);
      }
      return defaults.request_measurements(handle, width, styleKeyHex);
    },
    commit_measurements_and_paginate: (
      handle,
      width,
      height,
      styleKeyHex,
      resultsJson,
      currentAnchorJson,
    ) => {
      if (overrides.commit_measurements_and_paginate) {
        calls.commit_measurements_and_paginate.push({
          handle,
          width,
          height,
          styleKeyHex,
          resultsJson,
          currentAnchorJson,
        });
        return overrides.commit_measurements_and_paginate(
          handle,
          width,
          height,
          styleKeyHex,
          resultsJson,
          currentAnchorJson,
        );
      }
      return defaults.commit_measurements_and_paginate(
        handle,
        width,
        height,
        styleKeyHex,
        resultsJson,
        currentAnchorJson,
      );
    },
    set_document_progress: (handle, novelId, anchorUtf16) => {
      if (overrides.set_document_progress) {
        calls.set_document_progress.push({ handle, novelId, anchorUtf16 });
        return overrides.set_document_progress(handle, novelId, anchorUtf16);
      }
      return defaults.set_document_progress(handle, novelId, anchorUtf16);
    },
  };

  return { facade, calls };
}

test("decodeNovelReply rejects empty and invalid JSON with method name and <=160 char snippet", () => {
  const emptyErr = captureError(() => decodeNovelReply("open_document", ""));
  expect(emptyErr instanceof Error).toBe(true);
  expect((emptyErr as Error).message).toBe(
    "Invalid JSON from venire-novel-nshm (open_document): ",
  );

  const blankErr = captureError(() => decodeNovelReply("close_document", "   \n\t "));
  expect(blankErr instanceof Error).toBe(true);
  expect((blankErr as Error).message).toContain("close_document");

  const longInvalid = `{broken:${"a".repeat(220)}TAIL_MARKER`;
  const invalidErr = captureError(() =>
    decodeNovelReply("compute_style_key", longInvalid),
  );
  expect(invalidErr instanceof Error).toBe(true);
  const message = (invalidErr as Error).message;
  const prefix = "Invalid JSON from venire-novel-nshm (compute_style_key): ";
  expect(message).toContain("compute_style_key");
  expect(message).toBe(`${prefix}${longInvalid.slice(0, 160)}`);
  expect(message.slice(prefix.length).length).toBeLessThanOrEqual(160);
  expect(message).not.toContain("TAIL_MARKER");
});

test("decodeNovelReply unwraps ok:true data including falsy values and keeps flat payloads", () => {
  expect(decodeNovelReply<number>("m", JSON.stringify({ ok: true, data: 0 }))).toBe(0);
  expect(decodeNovelReply<boolean>("m", JSON.stringify({ ok: true, data: false }))).toBe(
    false,
  );
  expect(decodeNovelReply<string>("m", JSON.stringify({ ok: true, data: "" }))).toBe("");
  expect(decodeNovelReply<null>("m", JSON.stringify({ ok: true, data: null }))).toBeNull();
  expect(
    decodeNovelReply<{ handle: number }>(
      "open_document",
      JSON.stringify({ ok: true, data: { handle: 9 } }),
    ),
  ).toEqual({ handle: 9 });

  const flat = decodeNovelReply<{ ok: true; handle: number; closed: boolean }>(
    "close_document",
    JSON.stringify({ ok: true, handle: 9, closed: true }),
  );
  expect(flat).toEqual({ ok: true, handle: 9, closed: true });
});

test("normalizeNovelError normalizes strings/objects and decodeNovelReply honors error.message > message > fallback", () => {
  expect(normalizeNovelError("rust failure")).toEqual({
    code: "NOVEL_ERROR",
    message: "rust failure",
  });
  expect(normalizeNovelError({ code: "E_PARSE", message: "bad syntax" })).toEqual({
    code: "E_PARSE",
    message: "bad syntax",
  });
  expect(normalizeNovelError({ code: "", message: 123 })).toEqual({
    code: "NOVEL_ERROR",
    message: "",
  });
  expect(normalizeNovelError(null)).toBeUndefined();
  expect(normalizeNovelError(["not", "record"])).toBeUndefined();

  // Priority 1: string error beats top-level message
  const strErr = captureError(() =>
    decodeNovelReply(
      "open_document",
      JSON.stringify({ ok: false, error: "file missing", message: "top message" }),
    ),
  );
  expect(strErr instanceof NovelFacadeError).toBe(true);
  expect((strErr as NovelFacadeError).code).toBe("NOVEL_ERROR");
  expect((strErr as NovelFacadeError).method).toBe("open_document");
  expect((strErr as NovelFacadeError).message).toBe("file missing");

  // Priority 1 (object): error.message beats top-level message
  const objErr = captureError(() =>
    decodeNovelReply(
      "request_measurements",
      JSON.stringify({
        ok: false,
        error: { code: "E_STYLE", message: "nested error message" },
        message: "top message",
      }),
    ),
  );
  expect(objErr instanceof NovelFacadeError).toBe(true);
  expect((objErr as NovelFacadeError).code).toBe("E_STYLE");
  expect((objErr as NovelFacadeError).method).toBe("request_measurements");
  expect((objErr as NovelFacadeError).message).toBe("nested error message");

  // Priority 2: top-level message when error.message is empty
  const topErr = captureError(() =>
    decodeNovelReply(
      "set_document_progress",
      JSON.stringify({
        ok: false,
        error: { code: "E_SYNC", message: "" },
        message: "top-level fallback message",
      }),
    ),
  );
  expect(topErr instanceof NovelFacadeError).toBe(true);
  expect((topErr as NovelFacadeError).code).toBe("E_SYNC");
  expect((topErr as NovelFacadeError).message).toBe("top-level fallback message");

  // Priority 3: default method fallback when both error.message and message are absent/empty
  const fallbackErr = captureError(() =>
    decodeNovelReply(
      "commit_measurements_and_paginate",
      JSON.stringify({ ok: false, error: { code: "E_EMPTY" }, message: "" }),
    ),
  );
  expect(fallbackErr instanceof NovelFacadeError).toBe(true);
  expect((fallbackErr as NovelFacadeError).code).toBe("E_EMPTY");
  expect((fallbackErr as NovelFacadeError).method).toBe(
    "commit_measurements_and_paginate",
  );
  expect((fallbackErr as NovelFacadeError).message).toBe(
    "venire-novel-nshm error on commit_measurements_and_paginate",
  );
});

test("assertStyleKeyHex accepts 16-char hex (lowercased) and rejects 0x, short/long, and whitespace", () => {
  expect(assertStyleKeyHex("0000000000000000")).toBe("0000000000000000");
  expect(assertStyleKeyHex("0123456789ABCDEF")).toBe("0123456789abcdef");
  expect(assertStyleKeyHex("aBcDeF0123456789", "compute_style_key")).toBe(
    "abcdef0123456789",
  );

  const invalidCases = [
    "0x0123456789abcdef",
    "0x0123456789abcd",
    "",
    "deadbeef",
    "0123456789abcde",
    "0123456789abcdef0",
    " 0123456789abcdef",
    "0123456789abcdef ",
    "01234567 89abcdef",
    "                ",
    "0123456789abcdeg",
  ];

  for (const candidate of invalidCases) {
    const err = captureError(() => assertStyleKeyHex(candidate, "request_measurements"));
    expect(err instanceof Error).toBe(true);
    expect((err as Error).message).toContain("request_measurements");
    expect((err as Error).message).toContain("16-character zero-padded hex");
  }
});

test("assertNonEmptyResultsJson accepts non-empty array/object and rejects empty, [], {}, and primitives", () => {
  expect(assertNonEmptyResultsJson('  [{"block_index":0,"height":24}]  ')).toBe(
    '[{"block_index":0,"height":24}]',
  );
  expect(assertNonEmptyResultsJson(' {"0":{"height":24}} ')).toBe(
    '{"0":{"height":24}}',
  );

  const rejectedCases = [
    "",
    "   \n\t ",
    "[]",
    " [ ] ",
    "{}",
    " { } ",
    "{malformed",
    "null",
    "42",
    '"hello"',
    "true",
  ];

  for (const candidate of rejectedCases) {
    const err = captureError(() =>
      assertNonEmptyResultsJson(candidate, "commit_measurements_and_paginate"),
    );
    expect(err instanceof Error).toBe(true);
    expect((err as Error).message).toContain("commit_measurements_and_paginate");
  }
});

test("runNovelPoCSession enforces localTxt=true for local TXT and completes full Route B loop", async () => {
  const { facade, calls } = createMockFacade();

  const result = await runNovelPoCSession(facade, {
    source: "/tmp/sample.txt",
    novelId: "novel-100",
    viewport: { width: 390, height: 844 },
    fontStackFingerprint: "PingFangSC-18",
    measureBlocks: (req) => {
      expect(req.handle).toBe(42);
      expect(req.style_key).toBe("00000000deadbeef");
      return JSON.stringify([{ block_index: 0, height: 24 }]);
    },
  });

  expect(calls.open_document).toEqual([{ source: "/tmp/sample.txt", localTxt: true }]);
  expect(calls.compute_style_key).toEqual([
    { prefsJson: "{}", fontStackFingerprint: "PingFangSC-18" },
  ]);
  expect(calls.request_measurements).toEqual([
    { handle: 42, width: 390, styleKeyHex: "00000000deadbeef" },
  ]);
  expect(calls.commit_measurements_and_paginate).toEqual([
    {
      handle: 42,
      width: 390,
      height: 844,
      styleKeyHex: "00000000deadbeef",
      resultsJson: '[{"block_index":0,"height":24}]',
      currentAnchorJson: "",
    },
  ]);
  expect(calls.set_document_progress).toEqual([
    { handle: 42, novelId: "novel-100", anchorUtf16: 120 },
  ]);
  expect(calls.close_document).toEqual([42]);
  expect(result.styleKey).toBe("00000000deadbeef");
  expect(result.closed).toEqual({ ok: true, handle: 42, closed: true });
});

test("runNovelPoCSession passes localTxt=false only for pixiv_markup", async () => {
  const { facade, calls } = createMockFacade();

  await runNovelPoCSession(facade, {
    source: "[chapter:One]\nBody",
    sourceKind: "pixiv_markup",
    novelId: "pixiv-1",
    viewport: { width: 400, height: 800 },
    fontStackFingerprint: "System-16",
    anchorUtf16: 55,
    measureBlocks: () => JSON.stringify({ "0": { height: 20 } }),
  });

  expect(calls.open_document).toEqual([
    { source: "[chapter:One]\nBody", localTxt: false },
  ]);
  expect(calls.set_document_progress).toEqual([
    { handle: 42, novelId: "pixiv-1", anchorUtf16: 55 },
  ]);
  expect(calls.close_document).toEqual([42]);
});

test("runNovelPoCSession always calls close_document on mid-session failure and never masks primary error", async () => {
  // Case 1: primary failure in request_measurements, close_document succeeds
  const mock1 = createMockFacade({
    request_measurements: () =>
      JSON.stringify({ ok: false, error: "measure request failed" }),
  });

  const err1 = await captureAsyncError(() =>
    runNovelPoCSession(mock1.facade, {
      source: "/tmp/book.txt",
      sourceKind: "local_txt",
      novelId: "novel-err-1",
      viewport: { width: 390, height: 844 },
      fontStackFingerprint: "System-18",
      measureBlocks: () => '[{"block_index":0,"height":20}]',
    }),
  );

  expect(err1 instanceof NovelFacadeError).toBe(true);
  expect((err1 as NovelFacadeError).method).toBe("request_measurements");
  expect((err1 as NovelFacadeError).message).toBe("measure request failed");
  expect(mock1.calls.open_document).toEqual([{ source: "/tmp/book.txt", localTxt: true }]);
  expect(mock1.calls.close_document).toEqual([42]);

  // Case 2: primary failure in measureBlocks (empty results), AND close_document also throws
  const mock2 = createMockFacade({
    close_document: () => {
      throw new Error("secondary close failure must be swallowed");
    },
  });

  const err2 = await captureAsyncError(() =>
    runNovelPoCSession(mock2.facade, {
      source: "/tmp/book2.txt",
      novelId: "novel-err-2",
      viewport: { width: 390, height: 844 },
      fontStackFingerprint: "System-18",
      measureBlocks: () => "[]",
    }),
  );

  expect(err2 instanceof Error).toBe(true);
  expect((err2 as Error).message).toContain("Empty measure results_json array");
  expect((err2 as Error).message).not.toContain("secondary close failure");
  expect(mock2.calls.close_document).toEqual([42]);

  // Case 3: open_document fails before obtaining handle -> close_document not called
  const mock3 = createMockFacade({
    open_document: () => JSON.stringify({ ok: false, error: "open failed" }),
  });

  const err3 = await captureAsyncError(() =>
    runNovelPoCSession(mock3.facade, {
      source: "/tmp/missing.txt",
      novelId: "novel-err-3",
      viewport: { width: 390, height: 844 },
      fontStackFingerprint: "System-18",
      measureBlocks: () => '[{"block_index":0,"height":20}]',
    }),
  );

  expect(err3 instanceof NovelFacadeError).toBe(true);
  expect((err3 as NovelFacadeError).method).toBe("open_document");
  expect(mock3.calls.close_document).toEqual([]);
});

test("createNovelFacadeAdapter and wrapCamelCaseNovelFacade enforce contracts across camelCase bridge", async () => {
  const { facade, calls } = createMockFacade();
  const camel: CamelCaseNovelFacadeLike = {
    openDocument: (source, localTxt) => facade.open_document(source, localTxt),
    closeDocument: (handle) => facade.close_document(handle),
    computeStyleKey: (prefsJson, fontStackFingerprint) =>
      facade.compute_style_key(prefsJson, fontStackFingerprint),
    requestMeasurements: (handle, width, styleKeyHex) =>
      facade.request_measurements(handle, width, styleKeyHex),
    commitMeasurementsAndPaginate: (
      handle,
      width,
      height,
      styleKeyHex,
      resultsJson,
      currentAnchorJson,
    ) =>
      facade.commit_measurements_and_paginate(
        handle,
        width,
        height,
        styleKeyHex,
        resultsJson,
        currentAnchorJson,
      ),
    setDocumentProgress: (handle, novelId, anchorUtf16) =>
      facade.set_document_progress(handle, novelId, anchorUtf16),
  };

  const adapter = createNovelFacadeAdapter(wrapCamelCaseNovelFacade(camel));
  const opened = await adapter.openDocument("/tmp/camel.txt");
  expect(opened.handle).toBe(42);
  expect(calls.open_document).toEqual([{ source: "/tmp/camel.txt", localTxt: true }]);

  const style = await adapter.computeStyleKey("{}", "System-18");
  expect(style.style_key).toBe("00000000deadbeef");

  const badKeyErr = await captureAsyncError(() =>
    adapter.requestMeasurements(42, 390, "0x00000000deadbeef"),
  );
  expect(badKeyErr instanceof Error).toBe(true);
  expect((badKeyErr as Error).message).toContain("request_measurements");
});
