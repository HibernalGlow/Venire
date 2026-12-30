/**
 * NSH-60 Wave-2 PoC production TypeScript adapter for `venire-novel-nshm` (`NovelFacade` Route B).
 *
 * Pure TypeScript: zero `node:*` imports, zero hand-written `.d.ts`, dependency-injected
 * `NovelFacadeLike` interface for deterministic unit-test mocking and direct NSH binding.
 */

const INVALID_JSON_SNIPPET_LIMIT = 160;
const STYLE_KEY_HEX_PATTERN = /^[0-9a-fA-F]{16}$/;

export type MaybePromise<T> = T | Promise<T>;

export interface NormalizedNovelError {
  readonly code: string;
  readonly message: string;
}

export class NovelFacadeError extends Error {
  readonly code: string;
  readonly method: string;

  constructor(method: string, message: string, code = "NOVEL_ERROR") {
    super(message);
    this.name = "NovelFacadeError";
    this.code = code;
    this.method = method;
  }
}

export interface NovelChapterSummary {
  readonly title: string;
  readonly offset_utf16: number;
}

export interface NovelImageMarkerSummary {
  readonly index: number;
  readonly offset_utf16: number;
  readonly target: string;
  readonly fraction: number;
}

export interface NovelBlockSummary {
  readonly block_index: number;
  readonly kind: string;
  readonly start_utf16: number;
  readonly end_utf16: number;
  readonly display_utf16: number;
  readonly text: string;
  readonly spans: readonly unknown[];
  readonly target: string;
}

export interface OpenDocumentResult {
  readonly ok: true;
  readonly handle: number;
  readonly doc_hash: string;
  readonly total_utf16: number;
  readonly block_count: number;
  readonly page_break_count: number;
  readonly page_starts: readonly number[];
  readonly chapters: readonly NovelChapterSummary[];
  readonly image_markers: readonly NovelImageMarkerSummary[];
  readonly blocks: readonly NovelBlockSummary[];
}

export interface CloseDocumentResult {
  readonly ok: true;
  readonly handle: number;
  readonly closed: boolean;
}

export interface ComputeStyleKeyResult {
  readonly ok: true;
  readonly style_key: string;
  readonly normalized_prefs: Record<string, unknown>;
}

export interface MeasureRequestWithText {
  readonly block_index: number;
  readonly kind: string;
  readonly display_from: number;
  readonly width: number;
  readonly style_key: string;
  readonly display_utf16: number;
  readonly text: string;
}

export interface MeasureRequestsResult {
  readonly ok: true;
  readonly handle: number;
  readonly doc_hash: string;
  readonly style_key: string;
  readonly width: number;
  readonly total_measurable_blocks: number;
  readonly cached_blocks: number;
  readonly requests: readonly MeasureRequestWithText[];
}

export interface PaginatedLineSummary {
  readonly block_index: number;
  readonly start_utf16: number;
  readonly end_utf16: number;
  readonly height: number;
}

export interface PaginatedPageSummary {
  readonly page_index: number;
  readonly start_utf16: number;
  readonly end_utf16: number;
  readonly lines: readonly PaginatedLineSummary[];
}

export interface PaginateSessionResult {
  readonly ok: true;
  readonly handle: number;
  readonly doc_hash: string;
  readonly style_key: string;
  readonly cache_requests_delta: number;
  readonly cache_requests_total: number;
  readonly page_count: number;
  readonly pages: readonly PaginatedPageSummary[];
  readonly resolved_offset_utf16?: number;
  readonly resolved_page_index?: number;
}

export interface NovelAnchor {
  readonly offset: number;
  readonly before?: string;
  readonly after?: string;
  readonly [key: string]: unknown;
}

export interface NovelCruxProgressEvent {
  readonly domain: string;
  readonly payload: {
    readonly type: string;
    readonly novel_id: string;
    readonly chapter_index: number;
    readonly char_offset: number;
    readonly total_chars: number;
    readonly progress: number;
  };
}

export interface SetDocumentProgressResult {
  readonly ok: true;
  readonly revision: number;
  readonly anchor: NovelAnchor;
  readonly cloud_page: number;
  readonly total_utf16: number;
  readonly crux_event: NovelCruxProgressEvent;
}

/**
 * Dependency-injected Route B contract matching `venire-novel-nshm`'s `NovelFacade`.
 */
export interface NovelFacadeLike {
  open_document(source: string, localTxt: boolean): MaybePromise<string>;
  close_document(handle: number): MaybePromise<string>;
  compute_style_key(prefsJson: string, fontStackFingerprint: string): MaybePromise<string>;
  request_measurements(handle: number, width: number, styleKeyHex: string): MaybePromise<string>;
  commit_measurements_and_paginate(
    handle: number,
    width: number,
    height: number,
    styleKeyHex: string,
    resultsJson: string,
    currentAnchorJson: string,
  ): MaybePromise<string>;
  set_document_progress(
    handle: number,
    novelId: string,
    anchorUtf16: number,
  ): MaybePromise<string>;
}

/**
 * Optional camelCase bridge shape for NSH-generated native module facades.
 */
export interface CamelCaseNovelFacadeLike {
  openDocument(source: string, localTxt: boolean): MaybePromise<string>;
  closeDocument(handle: number): MaybePromise<string>;
  computeStyleKey(prefsJson: string, fontStackFingerprint: string): MaybePromise<string>;
  requestMeasurements(handle: number, width: number, styleKeyHex: string): MaybePromise<string>;
  commitMeasurementsAndPaginate(
    handle: number,
    width: number,
    height: number,
    styleKeyHex: string,
    resultsJson: string,
    currentAnchorJson: string,
  ): MaybePromise<string>;
  setDocumentProgress(
    handle: number,
    novelId: string,
    anchorUtf16: number,
  ): MaybePromise<string>;
}

export function wrapCamelCaseNovelFacade(facade: CamelCaseNovelFacadeLike): NovelFacadeLike {
  return {
    open_document: (source, localTxt) => facade.openDocument(source, localTxt),
    close_document: (handle) => facade.closeDocument(handle),
    compute_style_key: (prefsJson, fontStackFingerprint) =>
      facade.computeStyleKey(prefsJson, fontStackFingerprint),
    request_measurements: (handle, width, styleKeyHex) =>
      facade.requestMeasurements(handle, width, styleKeyHex),
    commit_measurements_and_paginate: (
      handle,
      width,
      height,
      styleKeyHex,
      resultsJson,
      currentAnchorJson,
    ) =>
      facade.commitMeasurementsAndPaginate(
        handle,
        width,
        height,
        styleKeyHex,
        resultsJson,
        currentAnchorJson,
      ),
    set_document_progress: (handle, novelId, anchorUtf16) =>
      facade.setDocumentProgress(handle, novelId, anchorUtf16),
  };
}

/**
 * Normalizes `NovelFacade` error payloads so string `error` values emitted by Rust's `error_json`
 * (`{ ok: false, error: "<string>" }`) become `{ code: "NOVEL_ERROR", message }`.
 */
export function normalizeNovelError(error: unknown): NormalizedNovelError | undefined {
  if (typeof error === "string") {
    return { code: "NOVEL_ERROR", message: error };
  }
  if (error && typeof error === "object" && !Array.isArray(error)) {
    const rec = error as Record<string, unknown>;
    const code =
      typeof rec.code === "string" && rec.code.length > 0 ? rec.code : "NOVEL_ERROR";
    const message = typeof rec.message === "string" ? rec.message : "";
    return { code, message };
  }
  return undefined;
}

/**
 * Decodes a JSON string reply from `venire-novel-nshm` with `ptiloBackend.decodeReply` semantics:
 * - Empty or invalid JSON throws an Error containing `method` and the first 160 chars of `raw`.
 * - String `error` fields on `ok === false` are normalized to `{ code: "NOVEL_ERROR", message }`.
 * - Error message precedence: `error.message` > top-level `message` > `venire-novel-nshm error on <method>`.
 * - Unwraps `data` when `ok === true && "data" in rec`; otherwise returns the parsed payload.
 */
export function decodeNovelReply<T>(method: string, raw: string): T {
  const safeRaw = typeof raw === "string" ? raw : String(raw ?? "");
  const snippet = safeRaw.slice(0, INVALID_JSON_SNIPPET_LIMIT);
  if (safeRaw.trim().length === 0) {
    throw new Error(`Invalid JSON from venire-novel-nshm (${method}): ${snippet}`);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(safeRaw);
  } catch {
    throw new Error(`Invalid JSON from venire-novel-nshm (${method}): ${snippet}`);
  }

  if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
    const rec = parsed as Record<string, unknown>;
    if (rec.ok === false) {
      const normalized = normalizeNovelError(rec.error);
      const code = normalized?.code ?? "NOVEL_ERROR";
      const msg =
        (normalized && normalized.message.length > 0 && normalized.message) ||
        (typeof rec.message === "string" && rec.message.length > 0 && rec.message) ||
        `venire-novel-nshm error on ${method}`;
      throw new NovelFacadeError(method, msg, code);
    }
    if (rec.ok === true && "data" in rec) {
      return rec.data as T;
    }
  }

  return parsed as T;
}

/**
 * Enforces a canonical 16-character zero-padded hexadecimal `style_key` (no `0x` prefix,
 * no decimal fallback) to prevent `parse_style_key` radix ambiguity.
 */
export function assertStyleKeyHex(styleKey: string, context = "style_key"): string {
  if (typeof styleKey !== "string" || !STYLE_KEY_HEX_PATTERN.test(styleKey)) {
    const preview =
      typeof styleKey === "string"
        ? styleKey.slice(0, INVALID_JSON_SNIPPET_LIMIT)
        : String(styleKey);
    throw new Error(
      `Invalid style_key for ${context}: expected 16-character zero-padded hex, got "${preview}"`,
    );
  }
  return styleKey.toLowerCase();
}

/**
 * Enforces that host measurement `results_json` is a non-empty JSON array or object with at
 * least one measurement entry, preventing silent empty-map bypass in `parse_host_results_strict`.
 */
export function assertNonEmptyResultsJson(
  resultsJson: string,
  context = "commit_measurements_and_paginate",
): string {
  if (typeof resultsJson !== "string" || resultsJson.trim().length === 0) {
    throw new Error(`Empty measure results_json for ${context}`);
  }

  const trimmed = resultsJson.trim();
  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    throw new Error(
      `Invalid measure results_json for ${context}: ${trimmed.slice(0, INVALID_JSON_SNIPPET_LIMIT)}`,
    );
  }

  if (Array.isArray(parsed)) {
    if (parsed.length === 0) {
      throw new Error(`Empty measure results_json array for ${context}`);
    }
    return trimmed;
  }

  if (parsed && typeof parsed === "object") {
    if (Object.keys(parsed as Record<string, unknown>).length === 0) {
      throw new Error(`Empty measure results_json object for ${context}`);
    }
    return trimmed;
  }

  throw new Error(
    `Invalid measure results_json for ${context}: expected non-empty JSON array or object`,
  );
}

export interface NovelPoCSessionViewport {
  readonly width: number;
  readonly height: number;
}

export interface RunNovelPoCSessionOptions {
  readonly source: string;
  /** Defaults to `"local_txt"`, which strictly calls `open_document(source, true)`. */
  readonly sourceKind?: "local_txt" | "pixiv_markup";
  readonly novelId: string;
  readonly viewport: NovelPoCSessionViewport;
  readonly prefsJson?: string;
  readonly fontStackFingerprint: string;
  readonly measureBlocks: (requests: MeasureRequestsResult) => MaybePromise<string>;
  readonly currentAnchorJson?: string;
  readonly anchorUtf16?: number;
}

export interface RunNovelPoCSessionResult {
  readonly opened: OpenDocumentResult;
  readonly styleKey: string;
  readonly measureRequests: MeasureRequestsResult;
  readonly paginated: PaginateSessionResult;
  readonly progress: SetDocumentProgressResult;
  readonly closed: CloseDocumentResult;
}

/**
 * Executes the full `NSH-60` Wave-2 Route B closed loop:
 * `open_document(source, localTxt)` -> `compute_style_key` -> `request_measurements` ->
 * host measurement -> `commit_measurements_and_paginate` -> `set_document_progress` ->
 * `close_document(handle)` (guaranteed in `finally`).
 *
 * Local TXT sources strictly enforce `open_document(source, true)` and never route through `parse`.
 */
export async function runNovelPoCSession(
  facade: NovelFacadeLike,
  options: RunNovelPoCSessionOptions,
): Promise<RunNovelPoCSessionResult> {
  const localTxt = options.sourceKind !== "pixiv_markup";
  const prefsJson = options.prefsJson ?? "{}";
  const currentAnchorJson = options.currentAnchorJson ?? "";

  let handle: number | undefined;
  let opened!: OpenDocumentResult;
  let styleKey!: string;
  let measureRequests!: MeasureRequestsResult;
  let paginated!: PaginateSessionResult;
  let progress!: SetDocumentProgressResult;
  let closed!: CloseDocumentResult;
  let hasPrimaryError = false;

  try {
    opened = decodeNovelReply<OpenDocumentResult>(
      "open_document",
      await facade.open_document(options.source, localTxt),
    );
    if (typeof opened.handle !== "number" || !Number.isInteger(opened.handle) || opened.handle <= 0) {
      throw new NovelFacadeError(
        "open_document",
        `Invalid document handle from open_document: ${String(opened.handle)}`,
      );
    }
    handle = opened.handle;

    const styleKeyReply = decodeNovelReply<ComputeStyleKeyResult>(
      "compute_style_key",
      await facade.compute_style_key(prefsJson, options.fontStackFingerprint),
    );
    styleKey = assertStyleKeyHex(styleKeyReply.style_key, "compute_style_key");

    measureRequests = decodeNovelReply<MeasureRequestsResult>(
      "request_measurements",
      await facade.request_measurements(handle, options.viewport.width, styleKey),
    );

    const rawResultsJson = await options.measureBlocks(measureRequests);
    const resultsJson = assertNonEmptyResultsJson(
      rawResultsJson,
      "commit_measurements_and_paginate",
    );

    paginated = decodeNovelReply<PaginateSessionResult>(
      "commit_measurements_and_paginate",
      await facade.commit_measurements_and_paginate(
        handle,
        options.viewport.width,
        options.viewport.height,
        styleKey,
        resultsJson,
        currentAnchorJson,
      ),
    );

    const anchorUtf16 =
      options.anchorUtf16 ??
      paginated.resolved_offset_utf16 ??
      paginated.pages[0]?.start_utf16 ??
      0;

    progress = decodeNovelReply<SetDocumentProgressResult>(
      "set_document_progress",
      await facade.set_document_progress(handle, options.novelId, anchorUtf16),
    );
  } catch (err) {
    hasPrimaryError = true;
    throw err;
  } finally {
    if (handle !== undefined) {
      if (hasPrimaryError) {
        try {
          await facade.close_document(handle);
        } catch {
          // Preserve the primary session failure after attempting handle release.
        }
      } else {
        closed = decodeNovelReply<CloseDocumentResult>(
          "close_document",
          await facade.close_document(handle),
        );
      }
    }
  }

  return {
    opened,
    styleKey,
    measureRequests,
    paginated,
    progress,
    closed,
  };
}

export interface NovelFacadeAdapter {
  openDocument(source: string, localTxt?: boolean): Promise<OpenDocumentResult>;
  closeDocument(handle: number): Promise<CloseDocumentResult>;
  computeStyleKey(prefsJson: string, fontStackFingerprint: string): Promise<ComputeStyleKeyResult>;
  requestMeasurements(
    handle: number,
    width: number,
    styleKeyHex: string,
  ): Promise<MeasureRequestsResult>;
  commitMeasurementsAndPaginate(
    handle: number,
    width: number,
    height: number,
    styleKeyHex: string,
    resultsJson: string,
    currentAnchorJson?: string,
  ): Promise<PaginateSessionResult>;
  setDocumentProgress(
    handle: number,
    novelId: string,
    anchorUtf16: number,
  ): Promise<SetDocumentProgressResult>;
  runPoCSession(options: RunNovelPoCSessionOptions): Promise<RunNovelPoCSessionResult>;
}

/**
 * Creates a typed, contract-enforcing adapter around any `NovelFacadeLike` implementation.
 */
export function createNovelFacadeAdapter(facade: NovelFacadeLike): NovelFacadeAdapter {
  return {
    async openDocument(source: string, localTxt = true): Promise<OpenDocumentResult> {
      return decodeNovelReply<OpenDocumentResult>(
        "open_document",
        await facade.open_document(source, localTxt),
      );
    },
    async closeDocument(handle: number): Promise<CloseDocumentResult> {
      return decodeNovelReply<CloseDocumentResult>(
        "close_document",
        await facade.close_document(handle),
      );
    },
    async computeStyleKey(
      prefsJson: string,
      fontStackFingerprint: string,
    ): Promise<ComputeStyleKeyResult> {
      const reply = decodeNovelReply<ComputeStyleKeyResult>(
        "compute_style_key",
        await facade.compute_style_key(prefsJson, fontStackFingerprint),
      );
      return {
        ...reply,
        style_key: assertStyleKeyHex(reply.style_key, "compute_style_key"),
      };
    },
    async requestMeasurements(
      handle: number,
      width: number,
      styleKeyHex: string,
    ): Promise<MeasureRequestsResult> {
      const validatedKey = assertStyleKeyHex(styleKeyHex, "request_measurements");
      return decodeNovelReply<MeasureRequestsResult>(
        "request_measurements",
        await facade.request_measurements(handle, width, validatedKey),
      );
    },
    async commitMeasurementsAndPaginate(
      handle: number,
      width: number,
      height: number,
      styleKeyHex: string,
      resultsJson: string,
      currentAnchorJson = "",
    ): Promise<PaginateSessionResult> {
      const validatedKey = assertStyleKeyHex(styleKeyHex, "commit_measurements_and_paginate");
      const validatedResults = assertNonEmptyResultsJson(
        resultsJson,
        "commit_measurements_and_paginate",
      );
      return decodeNovelReply<PaginateSessionResult>(
        "commit_measurements_and_paginate",
        await facade.commit_measurements_and_paginate(
          handle,
          width,
          height,
          validatedKey,
          validatedResults,
          currentAnchorJson,
        ),
      );
    },
    async setDocumentProgress(
      handle: number,
      novelId: string,
      anchorUtf16: number,
    ): Promise<SetDocumentProgressResult> {
      return decodeNovelReply<SetDocumentProgressResult>(
        "set_document_progress",
        await facade.set_document_progress(handle, novelId, anchorUtf16),
      );
    },
    runPoCSession(options: RunNovelPoCSessionOptions): Promise<RunNovelPoCSessionResult> {
      return runNovelPoCSession(facade, options);
    },
  };
}
