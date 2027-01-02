/**
 * Unified Ptilo NSH → Reader Entry Adapter (`NSH-86`).
 *
 * Keeps all point-image entry normalization, ordered page lists, initial page
 * index clamping, tag extraction, and online detail-fallback orchestration in
 * one standalone module without touching `App.tsx` or shared hotspot files.
 *
 * Rust-First boundary: TSX only constructs metadata `ReaderLaunch` descriptors;
 * HTTP fetching, Referer headers, disk caching, and decoding stay inside Rust
 * (`venire_state_core::reader_source` + `venire-reader`).
 */

import type { PtiloArtworkDetailData } from "../../../../packages/venire-ui/src/components/detail/detail_tokens";
import type { LivePtiloArtwork } from "../../ptiloBackend";
import {
  artworkReaderLaunch,
  breezeComicReaderLaunch,
  downloadReaderLaunch,
  type BreezeComicChapterRef,
  type ReaderLaunch,
} from "../readerLaunch";

export type PtiloReaderSurfaceId =
  | "detail"
  | "recommend"
  | "discover"
  | "following"
  | "search"
  | "library"
  | "me_downloads"
  | "downloads_center"
  | "quick_review"
  | "series_overlay"
  | "skwir_browser"
  | "breeze_comic";

export type PtiloReaderWiringStatus = "wired" | "adapter_ready";

export interface PtiloReaderEntryInventoryItem {
  readonly surface: PtiloReaderSurfaceId;
  readonly nshFile: string;
  readonly flutterRef: string;
  readonly sourceKind: ReaderLaunch["source"]["kind"];
  readonly status: PtiloReaderWiringStatus;
  readonly passesOrderedPages: boolean;
  readonly passesInitialIndex: boolean;
  readonly passesTags: boolean;
  readonly notes: string;
}

/**
 * Audited inventory of every Ptilo NSH point-image / reader entry surface.
 * Matches `vendor/ptilo/flutter/lib/features/reader/ptilo_reader_handoff.dart`.
 */
export const PTILO_READER_ENTRY_INVENTORY: readonly PtiloReaderEntryInventoryItem[] = [
  {
    surface: "detail",
    nshFile: "nsh/workbench/src/DesktopDetailSidebarHost.tsx",
    flutterRef: "features/detail/ptilo_image_detail_page.dart",
    sourceKind: "ptilo",
    status: "wired",
    passesOrderedPages: true,
    passesInitialIndex: true,
    passesTags: true,
    notes: "主图与多图槽位经 artworkReaderLaunch 进入 PtiloReaderHost，关闭通过 Crux 回写页码。",
  },
  {
    surface: "recommend",
    nshFile: "nsh/workbench/pages/PtiloRecommendPage.tsx",
    flutterRef: "features/recommend/ptilo_recommend_page.dart",
    sourceKind: "ptilo",
    status: "wired",
    passesOrderedPages: true,
    passesInitialIndex: true,
    passesTags: true,
    notes: "AppWorkspacePages.tsx:503 接入 onOpenReader={openImage}，支持次封面 index=1。",
  },
  {
    surface: "discover",
    nshFile: "nsh/workbench/pages/PtiloDiscoverPage.tsx",
    flutterRef: "features/discover/ptilo_discover_page.dart",
    sourceKind: "ptilo",
    status: "wired",
    passesOrderedPages: true,
    passesInitialIndex: true,
    passesTags: true,
    notes: "AppWorkspacePages.tsx:342 接入 onOpenReader={openImage}。",
  },
  {
    surface: "series_overlay",
    nshFile: "nsh/workbench/src/ReaderSeriesOverlay.tsx",
    flutterRef: "features/detail/ptilo_manga_series_workspace_host.dart",
    sourceKind: "ptilo",
    status: "wired",
    passesOrderedPages: true,
    passesInitialIndex: false,
    passesTags: true,
    notes: "消费 Rust illust.series 顺序，选章拉取完整原图后挂载 PtiloReaderHost。",
  },
  {
    surface: "me_downloads",
    nshFile: "nsh/workbench/pages/ptilo_me_page_sections_parts.tsx",
    flutterRef: "features/me/ptilo_me_downloads_widget.dart",
    sourceKind: "local",
    status: "wired",
    passesOrderedPages: false,
    passesInitialIndex: false,
    passesTags: false,
    notes: "已完成下载任务经 downloadReaderLaunch 传本地路径进入 PtiloReaderHost。",
  },
  {
    surface: "skwir_browser",
    nshFile: "nsh/workbench/src/WulfperlSkwirReaderPane.tsx",
    flutterRef: "features/reader/ptilo_manga_reader_view.dart",
    sourceKind: "local",
    status: "wired",
    passesOrderedPages: false,
    passesInitialIndex: true,
    passesTags: true,
    notes: "通过 skwirReaderBridge 传路径与 initialPageName，保留目录/标签/搜索返回上下文。",
  },
  {
    surface: "breeze_comic",
    nshFile: "nsh/workbench/src/DesktopDetailSidebarHost.tsx",
    flutterRef: "features/reader/ptilo_reader_handoff.dart",
    sourceKind: "breezeComic",
    status: "wired",
    passesOrderedPages: true,
    passesInitialIndex: true,
    passesTags: true,
    notes: "经 breezeComicReaderLaunch 传递章节队列与零拷贝图片引用。",
  },
  {
    surface: "following",
    nshFile: "nsh/workbench/pages/PtiloFollowingPage.tsx",
    flutterRef: "features/following/ptilo_following_page.dart",
    sourceKind: "ptilo",
    status: "wired",
    passesOrderedPages: true,
    passesInitialIndex: true,
    passesTags: true,
    notes: "AppWorkspacePages.tsx:346 已接入 onOpenReader={openImage}，透传至 feed cards。",
  },
  {
    surface: "search",
    nshFile: "nsh/workbench/PtiloSearchBoardView.tsx",
    flutterRef: "features/search/ptilo_search_page.dart",
    sourceKind: "ptilo",
    status: "wired",
    passesOrderedPages: true,
    passesInitialIndex: true,
    passesTags: true,
    notes: "AppWorkspacePages.tsx 已接入 onOpenReader={openImage}，透传至 SearchResultsPane 与 LocalRankingBoardPane 卡片。",
  },
  {
    surface: "library",
    nshFile: "nsh/workbench/pages/ptilo_library_page_views.tsx",
    flutterRef: "features/library/ptilo_library_bookmarks.dart",
    sourceKind: "ptilo",
    status: "wired",
    passesOrderedPages: true,
    passesInitialIndex: true,
    passesTags: true,
    notes: "AppWorkspacePages.tsx:382 已接入 onOpenReader 经 openImage 进入 PtiloReaderHost。",
  },
  {
    surface: "downloads_center",
    nshFile: "nsh/workbench/src/DownloadWorkspace.tsx",
    flutterRef: "features/downloads/ptilo_downloads_page.dart",
    sourceKind: "local",
    status: "wired",
    passesOrderedPages: false,
    passesInitialIndex: false,
    passesTags: false,
    notes: "DownloadWorkspace.tsx:210/263 已接入 breezeComicReaderLaunch 与 downloadReaderLaunch。",
  },
  {
    surface: "quick_review",
    nshFile: "nsh/workbench/pages/PtiloQuickReviewShellPage.tsx",
    flutterRef: "features/quick_review/ptilo_quick_review_page.dart",
    sourceKind: "ptilo",
    status: "wired",
    passesOrderedPages: true,
    passesInitialIndex: true,
    passesTags: true,
    notes: "AppWorkspacePages.tsx:484 已接入 onOpenReader={openImage}。",
  },
];

export type UnifiedReaderEntryInput =
  | {
      readonly kind: "online_artwork";
      readonly surface: PtiloReaderSurfaceId;
      readonly artwork: LivePtiloArtwork;
      readonly detailData?: PtiloArtworkDetailData;
      readonly requestedIndex?: number;
      readonly extraTags?: readonly string[];
    }
  | {
      readonly kind: "completed_download";
      readonly surface: PtiloReaderSurfaceId;
      readonly title: string;
      readonly status: string;
      readonly targetPath?: string;
    }
  | {
      readonly kind: "local_skwir";
      readonly surface: PtiloReaderSurfaceId;
      readonly title: string;
      readonly path: string;
      readonly initialPageName?: string;
      readonly tags?: readonly string[];
    }
  | {
      readonly kind: "breeze_comic";
      readonly surface: PtiloReaderSurfaceId;
      readonly title: string;
      readonly artist?: string;
      readonly tags?: readonly string[];
      readonly pluginId: string;
      readonly comicId: string;
      readonly chapterId: string;
      readonly chapterTitle: string;
      readonly chapterOrder: number;
      readonly chapters: readonly BreezeComicChapterRef[];
      readonly pages: readonly string[];
      readonly requestedIndex?: number;
    };

export type UnifiedReaderEntryFailureReason =
  | "missing_original"
  | "unsupported_download"
  | "empty_path"
  | "empty_pages"
  | "stale_request"
  | "detail_fetch_failed";

export type UnifiedReaderEntryResult =
  | { readonly ok: true; readonly surface: PtiloReaderSurfaceId; readonly launch: ReaderLaunch }
  | {
      readonly ok: false;
      readonly surface: PtiloReaderSurfaceId;
      readonly reason: UnifiedReaderEntryFailureReason;
      readonly fallbackToDetail: boolean;
    };

/** Clamp an optional requested page index to `[0, count - 1]`. */
export function clampRequestedPageIndex(
  requested: number | undefined,
  count: number | undefined,
): number | undefined {
  if (requested === undefined || !Number.isFinite(requested)) return undefined;
  const floored = Math.max(0, Math.floor(requested));
  if (count === undefined || !Number.isFinite(count) || count <= 0) return floored;
  return Math.min(floored, Math.floor(count) - 1);
}

/** Trim and deduplicate tags while preserving original order. */
export function normalizeEntryTags(
  primary?: readonly string[],
  extra?: readonly string[],
): readonly string[] | undefined {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const list of [primary, extra]) {
    if (!list) continue;
    for (const raw of list) {
      const tag = raw.trim();
      if (!tag || seen.has(tag)) continue;
      seen.add(tag);
      out.push(tag);
    }
  }
  return out.length > 0 ? out : undefined;
}

/**
 * Pure entry resolver mapping any Ptilo NSH surface click into a validated,
 * original-only `ReaderLaunch` descriptor or an explicit failure outcome.
 */
export function resolveUnifiedReaderLaunch(
  input: UnifiedReaderEntryInput,
): UnifiedReaderEntryResult {
  if (input.kind === "online_artwork") {
    const rawCount =
      input.detailData?.pageCount ??
      input.artwork.pageCount ??
      (input.artwork.sourceLabel.toLowerCase() === "pixiv"
        ? (input.detailData?.readerSlots ?? input.artwork.pageUrls).length
        : (input.artwork.originalFileUrls ?? []).length);
    const normalizedIdx = clampRequestedPageIndex(
      input.requestedIndex,
      rawCount > 0 ? rawCount : undefined,
    );
    const launch = artworkReaderLaunch(input.artwork, input.detailData, normalizedIdx);
    if (!launch) {
      return {
        ok: false,
        surface: input.surface,
        reason: "missing_original",
        fallbackToDetail: true,
      };
    }
    const artworkTagNames = input.artwork.tags?.map((t) => t.name);
    const tags = normalizeEntryTags(launch.tags ?? artworkTagNames, input.extraTags);
    return {
      ok: true,
      surface: input.surface,
      launch: { ...launch, tags },
    };
  }

  if (input.kind === "completed_download") {
    const launch = downloadReaderLaunch({
      title: input.title,
      status: input.status,
      targetPath: input.targetPath,
    });
    if (!launch) {
      return {
        ok: false,
        surface: input.surface,
        reason: "unsupported_download",
        fallbackToDetail: false,
      };
    }
    return { ok: true, surface: input.surface, launch };
  }

  if (input.kind === "local_skwir") {
    const trimmedPath = input.path.startsWith("file:///")
      ? input.path.slice(7).trim()
      : input.path.trim();
    if (!trimmedPath || !trimmedPath.startsWith("/")) {
      return {
        ok: false,
        surface: input.surface,
        reason: "empty_path",
        fallbackToDetail: false,
      };
    }
    const initialPageName = input.initialPageName?.trim() || undefined;
    const tags = normalizeEntryTags(input.tags);
    return {
      ok: true,
      surface: input.surface,
      launch: {
        title: input.title,
        tags,
        source: { kind: "local", path: trimmedPath, initialPageName },
      },
    };
  }

  const normalizedIdx = clampRequestedPageIndex(
    input.requestedIndex,
    input.pages.length > 0 ? input.pages.length : undefined,
  );
  const launch = breezeComicReaderLaunch({
    title: input.title,
    artist: input.artist,
    tags: normalizeEntryTags(input.tags),
    pluginId: input.pluginId,
    comicId: input.comicId,
    chapterId: input.chapterId,
    chapterTitle: input.chapterTitle,
    chapterOrder: input.chapterOrder,
    chapters: input.chapters,
    pages: input.pages,
    requested: normalizedIdx,
  });
  if (!launch) {
    return {
      ok: false,
      surface: input.surface,
      reason: "empty_pages",
      fallbackToDetail: false,
    };
  }
  return { ok: true, surface: input.surface, launch };
}

/**
 * Online image source launch chain with optional async detail fetch fallback.
 * Refuses to fall back to low-res thumbnails/samples and cancels stale requests.
 */
export async function resolveOnlineArtworkWithFallback(params: {
  readonly surface: PtiloReaderSurfaceId;
  readonly artwork: LivePtiloArtwork;
  readonly detailData?: PtiloArtworkDetailData;
  readonly requestedIndex?: number;
  readonly extraTags?: readonly string[];
  readonly fetchDetail?: (artwork: LivePtiloArtwork) => Promise<PtiloArtworkDetailData>;
  readonly isActive?: () => boolean;
}): Promise<UnifiedReaderEntryResult> {
  const active = params.isActive ?? (() => true);
  const immediate = resolveUnifiedReaderLaunch({
    kind: "online_artwork",
    surface: params.surface,
    artwork: params.artwork,
    detailData: params.detailData,
    requestedIndex: params.requestedIndex,
    extraTags: params.extraTags,
  });
  if (immediate.ok) return immediate;

  const isPixiv = params.artwork.sourceLabel.toLowerCase() === "pixiv";
  if (!params.fetchDetail || !isPixiv || params.artwork.illustId <= 0) {
    return immediate;
  }

  let fetched: PtiloArtworkDetailData;
  try {
    fetched = await params.fetchDetail(params.artwork);
  } catch {
    return {
      ok: false,
      surface: params.surface,
      reason: "detail_fetch_failed",
      fallbackToDetail: true,
    };
  }
  if (!active()) {
    return {
      ok: false,
      surface: params.surface,
      reason: "stale_request",
      fallbackToDetail: false,
    };
  }
  return resolveUnifiedReaderLaunch({
    kind: "online_artwork",
    surface: params.surface,
    artwork: params.artwork,
    detailData: fetched,
    requestedIndex: params.requestedIndex,
    extraTags: params.extraTags,
  });
}

/** Summary counts for reporting & contract tests. */
export function summarizeReaderEntryInventory(): {
  readonly total: number;
  readonly wired: number;
  readonly adapterReady: number;
} {
  let wired = 0;
  let adapterReady = 0;
  for (const item of PTILO_READER_ENTRY_INVENTORY) {
    if (item.status === "wired") wired++;
    else adapterReady++;
  }
  return { total: PTILO_READER_ENTRY_INVENTORY.length, wired, adapterReady };
}
