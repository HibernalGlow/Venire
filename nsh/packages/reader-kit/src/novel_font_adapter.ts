/**
 * Thin adapter contract for NSH-46:
 *   Rust requests missing measurements -> NSH host performs real font measurement
 *   -> Rust generates Page / Line / Anchor and emits Crux progress projection.
 *
 * Strictly NO pagination, wrapping, widow/orphan, or image-page algorithms here;
 * all layout decisions and UTF-16 anchor resolution stay inside `core/venire_novel_core`
 * via the auto-generated `venire-novel-nshm` Native Module (`NovelFacade`).
 */

export interface NovelLayoutPreferences {
  readonly font?: string;
  readonly fontSize?: number;
  readonly lineHeight?: number;
  readonly paragraphSpacing?: number;
  readonly letterSpacing?: number;
  readonly weight?: number;
  readonly indent?: number;
  readonly rightToLeft?: boolean;
  readonly maxWidth?: number;
  readonly [extra: string]: unknown;
}

export interface NovelViewport {
  readonly width: number;
  readonly height: number;
}

export interface NovelMeasureRequest {
  readonly block_index: number;
  readonly kind: string;
  readonly display_from: number;
  readonly width: number;
  readonly style_key: string;
  readonly display_utf16: number;
  readonly text: string;
}

export interface NovelMeasureRequestsResponse {
  readonly ok: boolean;
  readonly handle: number;
  readonly doc_hash: string;
  readonly style_key: string;
  readonly width: number;
  readonly total_measurable_blocks: number;
  readonly cached_blocks: number;
  readonly requests: readonly NovelMeasureRequest[];
  readonly error?: string;
}

export interface NovelHostMeasureResult {
  readonly block_index: number;
  readonly line_breaks: readonly number[];
  readonly line_heights: readonly number[];
  readonly height: number;
}

export interface NovelLine {
  readonly block_index: number;
  readonly start_utf16: number;
  readonly end_utf16: number;
  readonly height: number;
}

export interface NovelPage {
  readonly page_index: number;
  readonly start_utf16: number;
  readonly end_utf16: number;
  readonly lines: readonly NovelLine[];
}

export interface NovelAnchor {
  readonly offset: number;
  readonly context: readonly number[];
  readonly context_offset: number;
}

export interface NovelStyleKeyResponse {
  readonly ok: boolean;
  readonly style_key: string;
  readonly normalized_prefs?: NovelLayoutPreferences;
  readonly error?: string;
}

export interface NovelPaginateResponse {
  readonly ok: boolean;
  readonly handle: number;
  readonly doc_hash: string;
  readonly style_key: string;
  readonly cache_requests_delta: number;
  readonly cache_requests_total: number;
  readonly page_count: number;
  readonly pages: readonly NovelPage[];
  readonly resolved_offset_utf16?: number;
  readonly resolved_page_index?: number;
  readonly error?: string;
}

export interface NovelProgressCruxEvent {
  readonly domain: "novel_progress";
  readonly payload: {
    readonly type: "update_progress";
    readonly novel_id: string;
    readonly chapter_index: number;
    readonly char_offset: number;
    readonly total_chars: number;
    readonly progress: number;
  };
}

export interface NovelDocumentProgressResponse {
  readonly ok: boolean;
  readonly revision: number;
  readonly anchor: NovelAnchor;
  readonly cloud_page: number | null;
  readonly total_utf16: number;
  readonly crux_event: NovelProgressCruxEvent;
  readonly error?: string;
}

/**
 * Structural port matching the auto-generated `NovelFacadeModule`
 * from `nsh/workbench/.nsh/types/venire-novel-nshm.d.ts`.
 * Keeps `reader-kit` free of hard relative imports into `workbench/.nsh/`.
 */
export interface NovelFacadePort {
  computeStyleKey(prefsJson: string, fontStackFingerprint: string): string;
  requestMeasurements(handle: number, width: number, styleKeyHex: string): Promise<string>;
  commitMeasurementsAndPaginate(
    handle: number,
    width: number,
    height: number,
    styleKeyHex: string,
    resultsJson: string,
    currentAnchorJson: string,
  ): Promise<string>;
  setDocumentProgress(handle: number, novelId: string, anchorUtf16: number): string;
}

export interface NovelFontMeasureContext {
  readonly width: number;
  readonly styleKey: string;
  readonly fontStackFingerprint: string;
}

/**
 * Host font measurement callback implemented by NSH's real text layout / font engine
 * (or a deterministic fake in headless unit tests).
 */
export type NovelFontMeasurer = (
  requests: readonly NovelMeasureRequest[],
  context: NovelFontMeasureContext,
) => readonly NovelHostMeasureResult[] | Promise<readonly NovelHostMeasureResult[]>;

export interface NovelPaginationCycleInput {
  readonly handle: number;
  readonly viewport: NovelViewport;
  readonly preferences: NovelLayoutPreferences;
  readonly fontStackFingerprint: string;
  readonly currentAnchor?: NovelAnchor | null;
}

export interface NovelPaginationCycleResult {
  readonly styleKey: string;
  readonly requestedBlocks: number;
  readonly cachedBlocks: number;
  readonly usedHostMeasurer: boolean;
  readonly pagination: NovelPaginateResponse;
}

function parseJsonObject<T extends { ok: boolean; error?: string }>(
  raw: string,
  stage: string,
): T {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    throw new Error(`novel_font_adapter(${stage}): invalid JSON response: ${String(err)}`);
  }
  if (!parsed || typeof parsed !== "object") {
    throw new Error(`novel_font_adapter(${stage}): response must be a JSON object`);
  }
  const typed = parsed as T;
  if (!typed.ok) {
    throw new Error(`novel_font_adapter(${stage}): ${typed.error ?? "unknown_rust_error"}`);
  }
  return typed;
}

function validateViewport(viewport: NovelViewport): void {
  if (!Number.isFinite(viewport.width) || viewport.width <= 0) {
    throw new Error(`novel_font_adapter: viewport.width must be finite and > 0`);
  }
  if (!Number.isFinite(viewport.height) || viewport.height <= 0) {
    throw new Error(`novel_font_adapter: viewport.height must be finite and > 0`);
  }
}

/**
 * Filters host measurement output to the requested block indices without altering
 * Rust's validation/clamping semantics.
 */
export function filterHostMeasureResults(
  requests: readonly NovelMeasureRequest[],
  results: readonly NovelHostMeasureResult[],
): NovelHostMeasureResult[] {
  const allowed = new Set<number>(requests.map((r) => r.block_index));
  const byIndex = new Map<number, NovelHostMeasureResult>();
  for (const item of results) {
    if (!allowed.has(item.block_index)) continue;
    byIndex.set(item.block_index, {
      block_index: item.block_index,
      line_breaks: [...item.line_breaks],
      line_heights: [...item.line_heights],
      height: item.height,
    });
  }
  return requests
    .map((req) => byIndex.get(req.block_index))
    .filter((entry): entry is NovelHostMeasureResult => entry !== undefined);
}

/**
 * Executes the NSH-46 thin adaptation cycle:
 *   1. Rust computes deterministic `style_key` (layout fields only).
 *   2. Rust returns only cache-missing blocks needing measurement.
 *   3. Host font measurer is invoked ONLY when `requests.length > 0`.
 *   4. Rust validates results, updates `LayoutCache`, generates `Page[]`/`Line[]`,
 *      and resolves `currentAnchor` with zero UTF-16 drift.
 */
export async function runNovelFontPaginationCycle(
  facade: NovelFacadePort,
  measurer: NovelFontMeasurer,
  input: NovelPaginationCycleInput,
): Promise<NovelPaginationCycleResult> {
  validateViewport(input.viewport);

  const styleRes = parseJsonObject<NovelStyleKeyResponse>(
    facade.computeStyleKey(JSON.stringify(input.preferences), input.fontStackFingerprint),
    "computeStyleKey",
  );

  const reqRes = parseJsonObject<NovelMeasureRequestsResponse>(
    await facade.requestMeasurements(input.handle, input.viewport.width, styleRes.style_key),
    "requestMeasurements",
  );

  let usedHostMeasurer = false;
  let resultsJson = "";

  if (reqRes.requests.length > 0) {
    usedHostMeasurer = true;
    const rawResults = await measurer(reqRes.requests, {
      width: input.viewport.width,
      styleKey: styleRes.style_key,
      fontStackFingerprint: input.fontStackFingerprint,
    });
    const normalized = filterHostMeasureResults(reqRes.requests, rawResults);
    resultsJson = JSON.stringify(normalized);
  }

  const anchorJson = input.currentAnchor ? JSON.stringify(input.currentAnchor) : "";
  const pagination = parseJsonObject<NovelPaginateResponse>(
    await facade.commitMeasurementsAndPaginate(
      input.handle,
      input.viewport.width,
      input.viewport.height,
      styleRes.style_key,
      resultsJson,
      anchorJson,
    ),
    "commitMeasurementsAndPaginate",
  );

  return {
    styleKey: styleRes.style_key,
    requestedBlocks: reqRes.requests.length,
    cachedBlocks: reqRes.cached_blocks,
    usedHostMeasurer,
    pagination,
  };
}

/**
 * Persists a reading offset through Rust and returns the canonical UTF-16 `Anchor`
 * plus the Crux `NovelProgressEvent::UpdateProgress` payload.
 */
export function syncNovelAnchorProgress(
  facade: NovelFacadePort,
  handle: number,
  novelId: string,
  offsetUtf16: number,
): NovelDocumentProgressResponse {
  return parseJsonObject<NovelDocumentProgressResponse>(
    facade.setDocumentProgress(handle, novelId, Math.max(0, Math.floor(offsetUtf16))),
    "setDocumentProgress",
  );
}
