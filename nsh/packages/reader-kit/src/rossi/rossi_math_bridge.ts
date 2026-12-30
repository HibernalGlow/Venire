/**
 * Pure TypeScript 1:1 Wire contract bridge between NSH Rossi Reader TS and
 * Rust `venire-reader::math_core` + `venire_state_core::domain::reader_transform`.
 *
 * Hard constraints:
 * - Zero DOM, zero `node:*`, zero hand-written `.d.ts`.
 * - Strictly mirrors Rust `serde` attributes:
 *   - Struct fields: `#[serde(rename_all = "camelCase")]` with
 *     `#[serde(skip_serializing_if = "Option::is_none")]` (omit absent optionals, never `null`).
 *   - `PrefetchDirection`: `#[serde(rename_all = "snake_case")]`.
 *   - `VirtualizedViewportResult`: preserves `endIndex: -1` empty-pages sentinel.
 *   - `ReaderTransformEvent`: adjacently tagged
 *     `#[serde(tag = "type", content = "payload", rename_all = "snake_case")]`.
 */

import {
  ROSSI_ZOOM_DEFAULT,
  ROSSI_ZOOM_MAX,
  ROSSI_ZOOM_MIN,
  clampRossiZoom,
  normalizeRossiRotationDeg,
  type RossiPrefetchTask,
  type RossiPrefetchWindowOptions,
  type RossiReaderIsolatedState,
  type RossiReaderPageMeta,
  type RossiVirtualizedViewportOptions,
  type RossiVirtualizedViewportResult,
  type RossiZoomPanTransform,
} from "./rossi_reader_contract";

// ── Wire Types (1:1 with Rust `serde` JSON) ────────────────────────────────

export interface PageDimensionsWire {
  readonly width?: number;
  readonly height?: number;
}

export interface VirtualizedViewportOptionsWire {
  readonly overscanPx?: number;
  readonly pageGapPx?: number;
  readonly estimatedPageHeight?: number;
  readonly viewportWidth?: number;
}

export interface VirtualizedViewportResultWire {
  readonly startIndex: number;
  /** Empty sentinel `-1` when `pages` is empty, matching Rust `end_index: isize`. */
  readonly endIndex: number;
  readonly visibleIndices: readonly number[];
  readonly totalHeight: number;
  readonly offsetTopPx: number;
  readonly offsetBottomPx: number;
  readonly heights: readonly number[];
}

export const EMPTY_VIRTUALIZED_VIEWPORT_RESULT_WIRE: VirtualizedViewportResultWire = {
  startIndex: 0,
  endIndex: -1,
  visibleIndices: [],
  totalHeight: 0,
  offsetTopPx: 0,
  offsetBottomPx: 0,
  heights: [],
};

export type PrefetchDirectionWire = "current" | "forward" | "backward";

export interface PrefetchTaskWire {
  readonly pageIndex: number;
  readonly direction: PrefetchDirectionWire;
  readonly distance: number;
  readonly priority: number;
  readonly epoch: number;
}

export interface PrefetchWindowOptionsWire {
  readonly forwardWindow?: number;
  readonly backwardWindow?: number;
  readonly epoch?: number;
  readonly includeCurrent?: boolean;
}

export interface ZoomPanTransformWire {
  readonly zoom: number;
  readonly panX: number;
  readonly panY: number;
  readonly rotationDeg: number;
}

export interface ZoomPanPatchWire {
  readonly zoom?: number;
  readonly panX?: number;
  readonly panY?: number;
  readonly rotationDeg?: number;
}

export interface ReaderIsolatedStateWire {
  readonly pageIndex: number;
  readonly totalPages: number;
  readonly epoch: number;
  readonly transform: ZoomPanTransformWire;
  readonly chromeRevision: number;
  readonly transformRevision: number;
}

export interface UpdateZoomPanEventWire {
  readonly type: "update_zoom_pan";
  readonly payload: ZoomPanPatchWire;
}

export type ReaderTransformEventWire = UpdateZoomPanEventWire;

// ── Internal Primitive Helpers ─────────────────────────────────────────────

type UnknownRecord = Record<string, unknown>;

function isPlainRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isSafeInt(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value);
}

function isNonNegSafeInt(value: unknown): value is number {
  return isSafeInt(value) && value >= 0;
}

function isNonNegFinite(value: unknown): value is number {
  return isFiniteNumber(value) && value >= 0;
}

function isOptionalFiniteNumber(value: unknown): boolean {
  return value === undefined || isFiniteNumber(value);
}

function isOptionalNonNegSafeInt(value: unknown): boolean {
  return value === undefined || isNonNegSafeInt(value);
}

function isOptionalSafeInt(value: unknown): boolean {
  return value === undefined || isSafeInt(value);
}

function cleanZero(value: number): number {
  return value === 0 ? 0 : value;
}

function toNonNegSafeInt(value: unknown, fallback: number = 0): number {
  if (!isFiniteNumber(value)) return fallback;
  const floored = Math.floor(value);
  if (floored <= 0) return 0;
  return floored > Number.MAX_SAFE_INTEGER ? Number.MAX_SAFE_INTEGER : floored;
}

function toSafeInt(value: unknown, fallback: number = 0): number {
  if (!isFiniteNumber(value)) return fallback;
  const truncated = Math.trunc(value);
  if (truncated > Number.MAX_SAFE_INTEGER) return Number.MAX_SAFE_INTEGER;
  if (truncated < Number.MIN_SAFE_INTEGER) return Number.MIN_SAFE_INTEGER;
  return cleanZero(truncated);
}

// ── Type Guards ────────────────────────────────────────────────────────────

export function isPageDimensionsWire(value: unknown): value is PageDimensionsWire {
  if (!isPlainRecord(value)) return false;
  return isOptionalFiniteNumber(value["width"]) && isOptionalFiniteNumber(value["height"]);
}

export function isVirtualizedViewportOptionsWire(
  value: unknown,
): value is VirtualizedViewportOptionsWire {
  if (!isPlainRecord(value)) return false;
  return (
    isOptionalFiniteNumber(value["overscanPx"]) &&
    isOptionalFiniteNumber(value["pageGapPx"]) &&
    isOptionalFiniteNumber(value["estimatedPageHeight"]) &&
    isOptionalFiniteNumber(value["viewportWidth"])
  );
}

export function isVirtualizedViewportResultWire(
  value: unknown,
): value is VirtualizedViewportResultWire {
  if (!isPlainRecord(value)) return false;
  const startIndex = value["startIndex"];
  const endIndex = value["endIndex"];
  const visibleIndices = value["visibleIndices"];
  const totalHeight = value["totalHeight"];
  const offsetTopPx = value["offsetTopPx"];
  const offsetBottomPx = value["offsetBottomPx"];
  const heights = value["heights"];

  if (
    !isNonNegSafeInt(startIndex) ||
    !isSafeInt(endIndex) ||
    !Array.isArray(visibleIndices) ||
    !isNonNegFinite(totalHeight) ||
    !isNonNegFinite(offsetTopPx) ||
    !isNonNegFinite(offsetBottomPx) ||
    !Array.isArray(heights)
  ) {
    return false;
  }

  if (!visibleIndices.every(isNonNegSafeInt) || !heights.every(isNonNegFinite)) {
    return false;
  }

  if (endIndex === -1) {
    return (
      startIndex === 0 &&
      visibleIndices.length === 0 &&
      heights.length === 0 &&
      totalHeight === 0 &&
      offsetTopPx === 0 &&
      offsetBottomPx === 0
    );
  }

  return endIndex >= startIndex && endIndex < heights.length;
}

export function isPrefetchDirectionWire(value: unknown): value is PrefetchDirectionWire {
  return value === "current" || value === "forward" || value === "backward";
}

export function isPrefetchTaskWire(value: unknown): value is PrefetchTaskWire {
  if (!isPlainRecord(value)) return false;
  return (
    isNonNegSafeInt(value["pageIndex"]) &&
    isPrefetchDirectionWire(value["direction"]) &&
    isNonNegSafeInt(value["distance"]) &&
    isNonNegSafeInt(value["priority"]) &&
    isSafeInt(value["epoch"])
  );
}

export function isPrefetchWindowOptionsWire(value: unknown): value is PrefetchWindowOptionsWire {
  if (!isPlainRecord(value)) return false;
  const includeCurrent = value["includeCurrent"];
  return (
    isOptionalNonNegSafeInt(value["forwardWindow"]) &&
    isOptionalNonNegSafeInt(value["backwardWindow"]) &&
    isOptionalSafeInt(value["epoch"]) &&
    (includeCurrent === undefined || typeof includeCurrent === "boolean")
  );
}

export function isZoomPanTransformWire(value: unknown): value is ZoomPanTransformWire {
  if (!isPlainRecord(value)) return false;
  return (
    isFiniteNumber(value["zoom"]) &&
    isFiniteNumber(value["panX"]) &&
    isFiniteNumber(value["panY"]) &&
    isSafeInt(value["rotationDeg"])
  );
}

export function isZoomPanPatchWire(value: unknown): value is ZoomPanPatchWire {
  if (!isPlainRecord(value)) return false;
  return (
    isOptionalFiniteNumber(value["zoom"]) &&
    isOptionalFiniteNumber(value["panX"]) &&
    isOptionalFiniteNumber(value["panY"]) &&
    isOptionalFiniteNumber(value["rotationDeg"])
  );
}

export function isReaderIsolatedStateWire(value: unknown): value is ReaderIsolatedStateWire {
  if (!isPlainRecord(value)) return false;
  return (
    isNonNegSafeInt(value["pageIndex"]) &&
    isNonNegSafeInt(value["totalPages"]) &&
    isSafeInt(value["epoch"]) &&
    isZoomPanTransformWire(value["transform"]) &&
    isNonNegSafeInt(value["chromeRevision"]) &&
    isNonNegSafeInt(value["transformRevision"])
  );
}

export function isReaderTransformEventWire(value: unknown): value is ReaderTransformEventWire {
  if (!isPlainRecord(value)) return false;
  if (value["type"] !== "update_zoom_pan") return false;
  return isZoomPanPatchWire(value["payload"]);
}

// ── Normalizers (Rust `serde` 1:1 Wire Alignment) ──────────────────────────

/**
 * Strips absent / non-finite optional fields so JSON matches
 * `#[serde(default, rename_all = "camelCase")]` + `skip_serializing_if = "Option::is_none"`.
 */
export function normalizePageDimensionsWire(
  input?: PageDimensionsWire | Pick<RossiReaderPageMeta, "width" | "height"> | null,
): PageDimensionsWire {
  const out: { width?: number; height?: number } = {};
  if (!input) return out;
  if (isFiniteNumber(input.width)) out.width = cleanZero(input.width);
  if (isFiniteNumber(input.height)) out.height = cleanZero(input.height);
  return out;
}

export function normalizeVirtualizedViewportOptionsWire(
  input?: VirtualizedViewportOptionsWire | RossiVirtualizedViewportOptions | null,
): VirtualizedViewportOptionsWire {
  const out: {
    overscanPx?: number;
    pageGapPx?: number;
    estimatedPageHeight?: number;
    viewportWidth?: number;
  } = {};
  if (!input) return out;
  if (isFiniteNumber(input.overscanPx)) out.overscanPx = cleanZero(input.overscanPx);
  if (isFiniteNumber(input.pageGapPx)) out.pageGapPx = cleanZero(input.pageGapPx);
  if (isFiniteNumber(input.estimatedPageHeight)) {
    out.estimatedPageHeight = cleanZero(input.estimatedPageHeight);
  }
  if (isFiniteNumber(input.viewportWidth)) out.viewportWidth = cleanZero(input.viewportWidth);
  return out;
}

/**
 * Normalizes a wire or contract viewport slice, strictly preserving the
 * `endIndex: -1` empty sentinel whenever `heights` is empty or `endIndex < 0`.
 */
export function normalizeVirtualizedViewportResultWire(
  input: unknown,
): VirtualizedViewportResultWire {
  if (!isPlainRecord(input)) return EMPTY_VIRTUALIZED_VIEWPORT_RESULT_WIRE;

  const rawHeights = Array.isArray(input["heights"]) ? input["heights"] : [];
  const rawEnd = input["endIndex"];
  if (rawHeights.length === 0 || (isFiniteNumber(rawEnd) && Math.trunc(rawEnd) < 0)) {
    return EMPTY_VIRTUALIZED_VIEWPORT_RESULT_WIRE;
  }

  const heights: number[] = rawHeights.map((h) =>
    isNonNegFinite(h) ? cleanZero(h) : 0,
  );
  const maxIdx = heights.length - 1;
  const startIndex = Math.min(toNonNegSafeInt(input["startIndex"], 0), maxIdx);
  const endIndex = Math.max(
    startIndex,
    Math.min(toNonNegSafeInt(rawEnd, startIndex), maxIdx),
  );

  const rawVisible = Array.isArray(input["visibleIndices"]) ? input["visibleIndices"] : [];
  const visibleIndices: number[] =
    rawVisible.length > 0
      ? rawVisible
          .filter(isFiniteNumber)
          .map((idx) => Math.min(toNonNegSafeInt(idx, 0), maxIdx))
      : Array.from({ length: endIndex - startIndex + 1 }, (_, i) => startIndex + i);

  const totalHeight = isNonNegFinite(input["totalHeight"])
    ? cleanZero(input["totalHeight"])
    : 0;
  const offsetTopPx = isNonNegFinite(input["offsetTopPx"])
    ? cleanZero(input["offsetTopPx"])
    : 0;
  const offsetBottomPx = isNonNegFinite(input["offsetBottomPx"])
    ? cleanZero(input["offsetBottomPx"])
    : 0;

  return {
    startIndex,
    endIndex,
    visibleIndices,
    totalHeight,
    offsetTopPx,
    offsetBottomPx,
    heights,
  };
}

export function normalizePrefetchTaskWire(input: unknown): PrefetchTaskWire | null {
  if (!isPlainRecord(input)) return null;
  const direction = input["direction"];
  if (!isPrefetchDirectionWire(direction)) return null;
  if (!isFiniteNumber(input["pageIndex"])) return null;

  return {
    pageIndex: toNonNegSafeInt(input["pageIndex"], 0),
    direction,
    distance: toNonNegSafeInt(input["distance"], 0),
    priority: toNonNegSafeInt(input["priority"], 0),
    epoch: toSafeInt(input["epoch"], 0),
  };
}

export function normalizePrefetchWindowOptionsWire(
  input?: PrefetchWindowOptionsWire | RossiPrefetchWindowOptions | null,
): PrefetchWindowOptionsWire {
  const out: {
    forwardWindow?: number;
    backwardWindow?: number;
    epoch?: number;
    includeCurrent?: boolean;
  } = {};
  if (!input) return out;
  if (isFiniteNumber(input.forwardWindow)) {
    out.forwardWindow = toNonNegSafeInt(input.forwardWindow, 0);
  }
  if (isFiniteNumber(input.backwardWindow)) {
    out.backwardWindow = toNonNegSafeInt(input.backwardWindow, 0);
  }
  if (isFiniteNumber(input.epoch)) {
    out.epoch = toSafeInt(input.epoch, 0);
  }
  if (typeof input.includeCurrent === "boolean") {
    out.includeCurrent = input.includeCurrent;
  }
  return out;
}

export function normalizeZoomPanTransformWire(
  input?: Partial<ZoomPanTransformWire> | Partial<RossiZoomPanTransform> | null,
): ZoomPanTransformWire {
  if (!input) {
    return {
      zoom: ROSSI_ZOOM_DEFAULT,
      panX: 0,
      panY: 0,
      rotationDeg: 0,
    };
  }
  return {
    zoom: isFiniteNumber(input.zoom)
      ? clampRossiZoom(input.zoom, ROSSI_ZOOM_MIN, ROSSI_ZOOM_MAX)
      : ROSSI_ZOOM_DEFAULT,
    panX: isFiniteNumber(input.panX) ? cleanZero(input.panX) : 0,
    panY: isFiniteNumber(input.panY) ? cleanZero(input.panY) : 0,
    rotationDeg: isFiniteNumber(input.rotationDeg)
      ? normalizeRossiRotationDeg(input.rotationDeg)
      : 0,
  };
}

/**
 * Strips absent / non-finite fields so serialized JSON omits `None` keys
 * (`#[serde(skip_serializing_if = "Option::is_none")]`) instead of emitting `null`.
 */
export function normalizeZoomPanPatchWire(
  input?: ZoomPanPatchWire | Partial<RossiZoomPanTransform> | null,
): ZoomPanPatchWire {
  const out: {
    zoom?: number;
    panX?: number;
    panY?: number;
    rotationDeg?: number;
  } = {};
  if (!input) return out;
  if (isFiniteNumber(input.zoom)) out.zoom = cleanZero(input.zoom);
  if (isFiniteNumber(input.panX)) out.panX = cleanZero(input.panX);
  if (isFiniteNumber(input.panY)) out.panY = cleanZero(input.panY);
  if (isFiniteNumber(input.rotationDeg)) out.rotationDeg = cleanZero(input.rotationDeg);
  return out;
}

export function normalizeReaderIsolatedStateWire(input: unknown): ReaderIsolatedStateWire | null {
  if (!isPlainRecord(input)) return null;
  const rawTransform = input["transform"];
  if (!isPlainRecord(rawTransform)) return null;

  return {
    pageIndex: toNonNegSafeInt(input["pageIndex"], 0),
    totalPages: toNonNegSafeInt(input["totalPages"], 0),
    epoch: toSafeInt(input["epoch"], 0),
    transform: normalizeZoomPanTransformWire(rawTransform as Partial<ZoomPanTransformWire>),
    chromeRevision: toNonNegSafeInt(input["chromeRevision"], 0),
    transformRevision: toNonNegSafeInt(input["transformRevision"], 0),
  };
}

export function createUpdateZoomPanEventWire(
  patch?: ZoomPanPatchWire | Partial<RossiZoomPanTransform> | null,
): ReaderTransformEventWire {
  return {
    type: "update_zoom_pan",
    payload: normalizeZoomPanPatchWire(patch),
  };
}

export function normalizeReaderTransformEventWire(
  input: unknown,
): ReaderTransformEventWire | null {
  if (!isPlainRecord(input)) return null;
  if (input["type"] !== "update_zoom_pan") return null;
  const payload = input["payload"];
  if (!isPlainRecord(payload)) return null;
  return {
    type: "update_zoom_pan",
    payload: normalizeZoomPanPatchWire(payload as ZoomPanPatchWire),
  };
}

// ── JSON Wire Serialization / Deserialization ──────────────────────────────

function safeParseJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

export function serializeReaderTransformEventWire(event: ReaderTransformEventWire): string {
  return JSON.stringify(createUpdateZoomPanEventWire(event.payload));
}

export function deserializeReaderTransformEventWire(raw: string): ReaderTransformEventWire | null {
  return normalizeReaderTransformEventWire(safeParseJson(raw));
}

export function serializeReaderIsolatedStateWire(
  state: ReaderIsolatedStateWire | RossiReaderIsolatedState,
): string {
  const normalized: ReaderIsolatedStateWire = {
    pageIndex: toNonNegSafeInt(state.pageIndex, 0),
    totalPages: toNonNegSafeInt(state.totalPages, 0),
    epoch: toSafeInt(state.epoch, 0),
    transform: normalizeZoomPanTransformWire(state.transform),
    chromeRevision: toNonNegSafeInt(state.chromeRevision, 0),
    transformRevision: toNonNegSafeInt(state.transformRevision, 0),
  };
  return JSON.stringify(normalized);
}

export function deserializeReaderIsolatedStateWire(raw: string): ReaderIsolatedStateWire | null {
  return normalizeReaderIsolatedStateWire(safeParseJson(raw));
}

export function serializeVirtualizedViewportResultWire(
  result: VirtualizedViewportResultWire | RossiVirtualizedViewportResult,
): string {
  return JSON.stringify(normalizeVirtualizedViewportResultWire(result));
}

export function deserializeVirtualizedViewportResultWire(
  raw: string,
): VirtualizedViewportResultWire {
  return normalizeVirtualizedViewportResultWire(safeParseJson(raw));
}

export function serializePrefetchTasksWire(
  tasks: readonly (PrefetchTaskWire | RossiPrefetchTask)[],
): string {
  const normalized: PrefetchTaskWire[] = [];
  for (const task of tasks) {
    const item = normalizePrefetchTaskWire(task);
    if (item !== null) normalized.push(item);
  }
  return JSON.stringify(normalized);
}

export function deserializePrefetchTasksWire(raw: string): readonly PrefetchTaskWire[] {
  const parsed = safeParseJson(raw);
  if (!Array.isArray(parsed)) return [];
  const out: PrefetchTaskWire[] = [];
  for (const item of parsed) {
    const normalized = normalizePrefetchTaskWire(item);
    if (normalized !== null) out.push(normalized);
  }
  return out;
}
