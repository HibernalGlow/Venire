/**
 * Pure TypeScript helpers for `WulfperlSkwirTabView`.
 *
 * Integrates `wulfperlThumbCacheController` and `wulfperlLabels` to provide:
 * - Visible-range thumbnail prefetch window calculation & cache planning
 * - Localized card title, badge, and status formatting (zero English status leaks)
 * - Safe preview/media URL normalization
 * - Localized accessibility (`accessibilityLabel`) builders
 *
 * Zero `node:*` imports and zero UI-framework runtime dependencies.
 */

import type {
  SkwirDisplayTag,
  SkwirTagFacet,
  SkwirTagIndexResult,
  WulfperlFileEntry,
  WulfperlRootLocation,
} from "./wulfperlBackend";
import {
  WULFPERL_LABELS,
  formatBrowserItemCount,
  formatClearTagFilter,
  formatNativeUnavailable,
  formatOpenDirAsComicA11y,
  formatTagAdded,
  formatTagRemoved,
  formatTagSourceSummary,
  getEntryBadgeLabel,
  getModeLabel,
  getThemeToggleLabel,
  getViewSwitchLabel,
  type WulfperlEntryBadgeKind,
  type WulfperlTagSourceKind,
} from "./wulfperlLabels";
import {
  createWulfperlThumbCacheController,
  type WulfperlThumbCacheAdapter,
  type WulfperlThumbCacheController,
  type WulfperlThumbCacheControllerState,
  type WulfperlThumbCacheFinishInput,
  type WulfperlThumbCacheFrameInput,
  type WulfperlThumbCachePlanOutcome,
} from "./wulfperlThumbCacheController";

export {
  WULFPERL_LABELS,
  createWulfperlThumbCacheController,
  formatBrowserItemCount,
  formatClearTagFilter,
  formatTagAdded,
  formatTagRemoved,
  formatTagSourceSummary,
  getEntryBadgeLabel,
  getModeLabel,
  getThemeToggleLabel,
  getViewSwitchLabel,
  type WulfperlEntryBadgeKind,
  type WulfperlTagSourceKind,
  type WulfperlThumbCacheAdapter,
  type WulfperlThumbCacheController,
  type WulfperlThumbCacheControllerState,
  type WulfperlThumbCacheFinishInput,
  type WulfperlThumbCacheFrameInput,
  type WulfperlThumbCachePlanOutcome,
};

export type WulfperlThumbViewMode = "grid" | "list";
export type WulfperlEntryGlyphName = "folder" | "book" | "apps";

export interface WulfperlThumbWindowInput {
  readonly totalItems: number;
  readonly startIndex: number;
  readonly visibleCount: number;
  readonly aheadCount?: number;
  readonly behindCount?: number;
  readonly maxItems?: number;
}

export interface WulfperlThumbWindow {
  readonly visible: readonly number[];
  readonly ahead: readonly number[];
  readonly startIndex: number;
  readonly endIndex: number;
  readonly clampedTotal: number;
}

export interface WulfperlGridThumbPlanInput extends WulfperlThumbWindowInput {
  readonly sourceKey: string;
  readonly side: number;
}

export interface WulfperlGridThumbPlanResult {
  readonly window: WulfperlThumbWindow;
  readonly outcome: WulfperlThumbCachePlanOutcome;
}

export interface WulfperlEntryBadgeMeta {
  readonly kind: WulfperlEntryBadgeKind;
  readonly label: string;
  readonly color: string;
  readonly glyph: WulfperlEntryGlyphName;
}

export interface WulfperlSafeUrlOptions {
  /** Allow `http://` URLs in addition to `https://` and `file://`. Default: `true`. */
  readonly allowHttp?: boolean;
  /** Convert absolute POSIX paths (`/Users/...`) into `file:///...`. Default: `true`. */
  readonly convertPosixPathToFileUrl?: boolean;
}

export type WulfperlToolbarActionKind =
  | "goParent"
  | "readCurrentDir"
  | "openDemoCbz"
  | "searchInput"
  | "switchFallback";

export interface SkwirNativePlatformHint {
  readonly name?: string;
  readonly os?: string;
  readonly idiom?: string;
}

/**
 * Determine whether the original Skwir macOS `NSView` (`dev.venire/skwir`) can
 * be mounted on the active NSH backend.
 *
 * `ext/venire-skwir-native` only registers `dev.venire/skwir` through
 * `#[native_components(macos)]` (AppKit). Even on macOS hosts where the dylib
 * exists on disk, `gpui`, `web`, and `terminal` backends do not register that
 * native component and must fall back to the cross-platform browser panel.
 *
 * Note: `nsh-platform-gpui 0.11.1` leaves `Environment::platform = None`, so
 * `platform.name` still reports `"macos"` on macOS GPUI hosts. Always pair this
 * check with `SkwirNative.available()` (short-circuited on the right of `&&`),
 * which gates `dlopen` behind actual `nsh-platform-macos` component registration.
 */
export function canMountSkwirNativeView(
  platformInfo: SkwirNativePlatformHint,
  dylibAvailable: boolean,
): boolean {
  if (!dylibAvailable) return false;
  const os = (platformInfo.os ?? "").toLowerCase();
  const name = (platformInfo.name ?? "").toLowerCase();
  const idiom = (platformInfo.idiom ?? "").toLowerCase();
  if (os !== "macos") return false;
  if (name.includes("gpui")) return false;
  if (name.length > 0 && name !== "macos") return false;
  if (idiom === "terminal") return false;
  return true;
}

const DEFAULT_AHEAD_COUNT = 12;
const DEFAULT_BEHIND_COUNT = 4;
const DEFAULT_CARD_TITLE_MAX_LENGTH = 64;
const UNNAMED_ENTRY_LABEL = "未命名条目";
const UNKNOWN_REASON_ZH = "未知原因";

const SAFE_DATA_IMAGE_RE =
  /^data:image\/(png|jpeg|jpg|webp|avif|gif);base64,[A-Za-z0-9+/=]+$/i;
const CONTROL_CHAR_RE = /[\u0000-\u001F\u007F]/;
const SCHEME_PREFIX_RE = /^([A-Za-z][A-Za-z0-9+.-]*):/;

function toNonNegInt(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.floor(value);
}

/** Pure byte-size formatter matching `wulfperlBackend.formatBytes`. */
export function formatWulfperlBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "—";
  if (bytes < 1024) return `${Math.floor(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

// ---------------------------------------------------------------------------
// 1. Visible-range thumbnail prefetch window & cache planning
// ---------------------------------------------------------------------------

/** Resolve recommended square thumbnail cache side (px) for current layout. */
export function resolveWulfperlThumbSide(
  compact: boolean,
  viewMode: WulfperlThumbViewMode,
): number {
  if (viewMode === "list") return 96;
  return compact ? 184 : 256;
}

/**
 * Compute deduplicated visible and prefetch (`ahead`) item indices within the
 * active directory/archive list bounds.
 */
export function computeWulfperlThumbPrefetchWindow(
  input: WulfperlThumbWindowInput,
): WulfperlThumbWindow {
  const rawTotal = toNonNegInt(input.totalItems);
  const clampedTotal =
    typeof input.maxItems === "number"
      ? Math.min(rawTotal, toNonNegInt(input.maxItems))
      : rawTotal;

  if (clampedTotal === 0) {
    return {
      visible: [],
      ahead: [],
      startIndex: 0,
      endIndex: 0,
      clampedTotal: 0,
    };
  }

  const visibleCount = toNonNegInt(input.visibleCount);
  const startIndex = Math.min(toNonNegInt(input.startIndex), clampedTotal);
  const endIndex = Math.min(startIndex + visibleCount, clampedTotal);

  const visible: number[] = [];
  for (let i = startIndex; i < endIndex; i += 1) {
    visible.push(i);
  }

  const aheadCount =
    input.aheadCount === undefined
      ? DEFAULT_AHEAD_COUNT
      : toNonNegInt(input.aheadCount);
  const behindCount =
    input.behindCount === undefined
      ? DEFAULT_BEHIND_COUNT
      : toNonNegInt(input.behindCount);

  const ahead: number[] = [];
  const forwardEnd = Math.min(endIndex + aheadCount, clampedTotal);
  for (let i = endIndex; i < forwardEnd; i += 1) {
    ahead.push(i);
  }

  const backwardStart = Math.max(0, startIndex - behindCount);
  for (let i = startIndex - 1; i >= backwardStart; i -= 1) {
    ahead.push(i);
  }

  return {
    visible,
    ahead,
    startIndex,
    endIndex,
    clampedTotal,
  };
}

/**
 * Plan a thumbnail cache frame for the current visible range via
 * `WulfperlThumbCacheController`.
 */
export function planWulfperlVisibleThumbnails(
  controller: WulfperlThumbCacheController,
  input: WulfperlGridThumbPlanInput,
): WulfperlGridThumbPlanResult {
  const window = computeWulfperlThumbPrefetchWindow(input);
  const outcome = controller.planFrame({
    sourceKey: input.sourceKey,
    side: toNonNegInt(input.side),
    visible: window.visible,
    ahead: window.ahead,
  });
  return { window, outcome };
}

// ---------------------------------------------------------------------------
// 2. Localized card title, badge, status & entry filtering
// ---------------------------------------------------------------------------

/** Classify a `WulfperlFileEntry` into its badge kind. */
export function resolveWulfperlEntryBadgeKind(
  item: Pick<WulfperlFileEntry, "isDir" | "isArchive" | "isImage" | "isVideo" | "isAudio">,
): WulfperlEntryBadgeKind {
  if (item.isDir) return "folder";
  if (item.isArchive) return "archive";
  if (item.isImage) return "image";
  if (item.isVideo) return "video";
  return "audio";
}

/** Resolve localized badge label, accent color, and glyph for an entry. */
export function getWulfperlEntryBadgeMeta(
  item: Pick<WulfperlFileEntry, "isDir" | "isArchive" | "isImage" | "isVideo" | "isAudio">,
  accentColor: string,
): WulfperlEntryBadgeMeta {
  const kind = resolveWulfperlEntryBadgeKind(item);
  const label = getEntryBadgeLabel(kind);
  switch (kind) {
    case "folder":
      return { kind, label, color: "#3186FF", glyph: "folder" };
    case "archive":
      return { kind, label, color: "#FF9F1C", glyph: "book" };
    case "image":
      return { kind, label, color: accentColor, glyph: "apps" };
    case "video":
      return { kind, label, color: "#A259FF", glyph: "apps" };
    case "audio":
      return { kind, label, color: "#FF5E7E", glyph: "apps" };
  }
}

/** Normalize and optionally ellipsize an entry card title. */
export function formatWulfperlCardTitle(
  name: string | null | undefined,
  maxLength = DEFAULT_CARD_TITLE_MAX_LENGTH,
): string {
  const cleaned = (name ?? "").replace(/[\u0000-\u001F\u007F]+/g, " ").trim();
  if (cleaned.length === 0) return UNNAMED_ENTRY_LABEL;
  const limit = toNonNegInt(maxLength);
  if (limit === 0 || cleaned.length <= limit) return cleaned;
  if (limit === 1) return "…";
  return `${cleaned.slice(0, limit - 1).trimEnd()}…`;
}

/** Format localized subtitle status for a grid card entry. */
export function formatWulfperlEntryStatus(
  item: Pick<WulfperlFileEntry, "isDir" | "hasChildren" | "size">,
  sizeFormatter: (bytes: number) => string = formatWulfperlBytes,
): string {
  if (item.isDir) {
    return item.hasChildren
      ? WULFPERL_LABELS.entry.hasChildren
      : WULFPERL_LABELS.entry.emptyDir;
  }
  return sizeFormatter(item.size);
}

/** Format localized trailing status for a list row entry. */
export function formatWulfperlListTrailingStatus(
  item: Pick<WulfperlFileEntry, "isDir" | "isArchive" | "isImage" | "isVideo" | "isAudio" | "size">,
  sizeFormatter: (bytes: number) => string = formatWulfperlBytes,
): string {
  if (item.isDir) {
    return getEntryBadgeLabel(resolveWulfperlEntryBadgeKind(item));
  }
  return sizeFormatter(item.size);
}

/** Format localized sidebar tag index status line. */
export function formatWulfperlSidebarTagStatus(
  tagIndex: Pick<SkwirTagIndexResult, "source" | "uniqueTags"> | null,
  skwirEnabled: boolean,
): string {
  if (tagIndex) {
    const sourceKind: WulfperlTagSourceKind =
      tagIndex.source === "tsi" ? "tsi" : "scan";
    return formatTagSourceSummary(sourceKind, toNonNegInt(tagIndex.uniqueTags));
  }
  return skwirEnabled
    ? WULFPERL_LABELS.sidebar.tagStatus.ready
    : WULFPERL_LABELS.sidebar.tagStatus.nameOnly;
}

/** Format localized directory loading / item-count status text. */
export function formatWulfperlDirectoryStatus(
  loading: boolean,
  itemCount: number,
): string {
  return loading
    ? WULFPERL_LABELS.browser.scanning
    : formatBrowserItemCount(toNonNegInt(itemCount));
}

/**
 * Format localized native Skwir unavailable banner text, replacing blank or
 * raw English `"unknown"` reasons with `"未知原因"`.
 */
export function formatWulfperlNativeFailureBanner(
  reason?: string | null,
): string {
  const trimmed = (reason ?? "").trim();
  const localizedReason =
    trimmed.length === 0 || trimmed.toLowerCase() === "unknown"
      ? UNKNOWN_REASON_ZH
      : trimmed;
  return formatNativeUnavailable(localizedReason);
}

/** Format a compact `#tag` chip label from a `SkwirDisplayTag`. */
export function formatWulfperlTagChipText(
  tag: Pick<SkwirDisplayTag, "short" | "text">,
): string {
  const label = (tag.short || tag.text).trim();
  return label.length > 0 ? `#${label}` : "";
}

/** Filter directory entries by selected tag and case-insensitive search query. */
export function filterWulfperlEntries(
  entries: readonly WulfperlFileEntry[],
  searchQuery: string,
  selectedTag: string | null,
): readonly WulfperlFileEntry[] {
  const q = searchQuery.trim().toLowerCase();
  if (!selectedTag && q.length === 0) return entries;

  return entries.filter((item) => {
    if (selectedTag) {
      const hit = item.tags.some(
        (t) =>
          t.raw === selectedTag ||
          t.text === selectedTag ||
          t.short === selectedTag,
      );
      if (!hit) return false;
    }
    if (q.length > 0) {
      const inName = item.name.toLowerCase().includes(q);
      const inTag = item.tags.some(
        (t) =>
          t.text.toLowerCase().includes(q) ||
          t.short.toLowerCase().includes(q) ||
          t.raw.toLowerCase().includes(q),
      );
      if (!inName && !inTag) return false;
    }
    return true;
  });
}

// ---------------------------------------------------------------------------
// 3. Safe URL normalization
// ---------------------------------------------------------------------------

function encodePosixPathSegments(posixPath: string): string {
  const collapsed = posixPath.replace(/\/{2,}/g, "/");
  const segments = collapsed.split("/");
  const normalized: string[] = [];
  for (const segment of segments) {
    if (segment === "" || segment === ".") continue;
    if (segment === "..") {
      normalized.pop();
      continue;
    }
    // Preserve already percent-encoded sequences while encoding spaces/#/?/%
    const safeSegment = segment.replace(/%(?![0-9A-Fa-f]{2})|[\s#?]/g, (ch) =>
      encodeURIComponent(ch),
    );
    normalized.push(safeSegment);
  }
  return `/${normalized.join("/")}`;
}

/**
 * Normalize and validate a preview/media URL for safe rendering in `<Image>`.
 *
 * Allows:
 * - `file://` URLs and absolute POSIX paths (normalized to `file:///...`)
 * - `https://` URLs (and `http://` unless `allowHttp: false`)
 * - Base64 raster image `data:image/...` URIs (png/jpeg/webp/avif/gif)
 *
 * Rejects control characters, `javascript:`, `vbscript:`, SVG/HTML `data:`
 * payloads, and unknown or malformed schemes by returning `null`.
 */
export function normalizeWulfperlSafeUrl(
  raw: string | null | undefined,
  options?: WulfperlSafeUrlOptions,
): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (trimmed.length === 0 || CONTROL_CHAR_RE.test(trimmed)) return null;

  const allowHttp = options?.allowHttp ?? true;
  const convertPosixPath = options?.convertPosixPathToFileUrl ?? true;

  // Absolute POSIX filesystem path -> `file:///...`
  if (trimmed.startsWith("/")) {
    if (!convertPosixPath) return null;
    if (trimmed.startsWith("//")) return null;
    return `file://${encodePosixPathSegments(trimmed)}`;
  }

  const schemeMatch = SCHEME_PREFIX_RE.exec(trimmed);
  if (!schemeMatch) return null;
  const scheme = schemeMatch[1].toLowerCase();

  if (scheme === "file") {
    const rest = trimmed.slice(5);
    if (!rest.startsWith("//")) return null;
    const afterAuthority = rest.slice(2);
    // Support `file:///abs/path` and `file://localhost/abs/path`
    let rawPath: string;
    if (afterAuthority.startsWith("/")) {
      rawPath = afterAuthority;
    } else if (afterAuthority.toLowerCase().startsWith("localhost/")) {
      rawPath = afterAuthority.slice("localhost".length);
    } else {
      return null;
    }
    const queryOrHashIdx = rawPath.search(/[?#]/);
    const pathOnly =
      queryOrHashIdx >= 0 ? rawPath.slice(0, queryOrHashIdx) : rawPath;
    if (pathOnly.length === 0) return null;
    return `file://${encodePosixPathSegments(pathOnly)}`;
  }

  if (scheme === "https" || (scheme === "http" && allowHttp)) {
    const rest = trimmed.slice(scheme.length + 1);
    if (!rest.startsWith("//")) return null;
    const authorityAndPath = rest.slice(2);
    const slashIdx = authorityAndPath.search(/[/?#]/);
    const authority =
      slashIdx >= 0 ? authorityAndPath.slice(0, slashIdx) : authorityAndPath;
    if (authority.length === 0 || authority.includes("@")) return null;
    const pathPart = slashIdx >= 0 ? authorityAndPath.slice(slashIdx) : "";
    const encodedPath = pathPart.replace(/\s/g, "%20");
    return `${scheme}://${authority}${encodedPath}`;
  }

  if (scheme === "data") {
    return SAFE_DATA_IMAGE_RE.test(trimmed) ? trimmed : null;
  }

  return null;
}

/** Predicate checking whether a preview URI passes safe URL normalization. */
export function isSafeWulfperlPreviewUri(
  uri: string | null | undefined,
  options?: WulfperlSafeUrlOptions,
): boolean {
  return normalizeWulfperlSafeUrl(uri, options) !== null;
}

// ---------------------------------------------------------------------------
// 4. Localized accessibility (`accessibilityLabel`) builders
// ---------------------------------------------------------------------------

/** Build accessibility label for Native Skwir / Wulfperl Reader mode buttons. */
export function buildWulfperlModeSwitchA11yLabel(
  mode: "nativeSkwir" | "wulfperlReader",
): string {
  return `切换为${getModeLabel(mode)}视图`;
}

/** Build accessibility label for a sidebar root volume / archive button. */
export function buildWulfperlRootItemA11yLabel(
  root: Pick<WulfperlRootLocation, "kind" | "label">,
): string {
  const action = root.kind === "archive" ? "打开归档" : "打开目录";
  return `${action} ${formatWulfperlCardTitle(root.label, 0)}`;
}

/** Build accessibility label for a Skwir sidebar tag facet pill. */
export function buildWulfperlTagFacetA11yLabel(
  facet: Pick<SkwirTagFacet, "short" | "text" | "count">,
  selected = false,
): string {
  const label = (facet.short || facet.text).trim() || UNNAMED_ENTRY_LABEL;
  const countText = formatBrowserItemCount(toNonNegInt(facet.count));
  return selected
    ? `标签筛选 #${label}，${countText}，已选中`
    : `标签筛选 #${label}，${countText}`;
}

/** Build accessibility label for the clear-tag-filter button. */
export function buildWulfperlClearTagFilterA11yLabel(tag: string): string {
  const trimmed = tag.trim();
  return trimmed.length > 0 ? `清除标签筛选 #${trimmed}` : "清除标签筛选";
}

/** Build accessibility label for grid/list view toggle button. */
export function buildWulfperlViewSwitchA11yLabel(isGrid: boolean): string {
  return `切换为${getViewSwitchLabel(isGrid)}`;
}

/** Build accessibility label for light/dark theme toggle button. */
export function buildWulfperlThemeToggleA11yLabel(isDark: boolean): string {
  return `切换为${getThemeToggleLabel(isDark)}主题`;
}

/** Build accessibility label for a grid card or list row entry. */
export function buildWulfperlEntryCardA11yLabel(
  item: Pick<
    WulfperlFileEntry,
    "name" | "isDir" | "isArchive" | "isImage" | "isVideo" | "isAudio" | "hasChildren" | "size"
  >,
  sizeFormatter: (bytes: number) => string = formatWulfperlBytes,
): string {
  const badge = getEntryBadgeLabel(resolveWulfperlEntryBadgeKind(item));
  const title = formatWulfperlCardTitle(item.name, 0);
  const status = formatWulfperlEntryStatus(item, sizeFormatter);
  return `${badge} ${title}，${status}`;
}

/** Build accessibility label for the direct "read folder as comic" button. */
export function buildWulfperlOpenDirAsComicA11yLabel(name: string): string {
  return formatOpenDirAsComicA11y(formatWulfperlCardTitle(name, 0));
}

/** Build accessibility label for browser toolbar actions. */
export function buildWulfperlToolbarActionA11yLabel(
  action: WulfperlToolbarActionKind,
): string {
  switch (action) {
    case "goParent":
      return "返回上级目录";
    case "readCurrentDir":
      return WULFPERL_LABELS.browser.readCurrentDir;
    case "openDemoCbz":
      return "打开示例 CBZ 归档";
    case "searchInput":
      return "过滤文件名或 Skwir 标签";
    case "switchFallback":
      return WULFPERL_LABELS.native.switchFallback;
  }
}
