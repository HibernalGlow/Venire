/**
 * Pure 1:1 port of `vendor/ptilo/flutter/lib/features/search/ptilo_search_smart_router.dart`.
 *
 * Authoritative async route resolution in Rust host is wired via
 * `search.parse_smart_route` (`nsh/workbench/src/ptilo/search.gen.ts`).
 * This module provides synchronous draft suggestion chips, placeholder selection,
 * and tag-chip capability guards matching Dart `PtiloSearchType` and
 * `resolvePtiloSmartSuggestions`.
 */

import type { PtiloSearchTypeId, SearchGlyphName } from "./search_tokens";

export type PtiloSearchModeIndex = 0 | 1 | 2;

export type PtiloSearchSmartRouteKind =
  | "artwork"
  | "artist"
  | "novel"
  | "novelSeries"
  | "pixivision"
  | "tag"
  | "externalUrl";

export interface PtiloSearchSmartRoute {
  readonly kind: PtiloSearchSmartRouteKind;
  readonly id: string;
}

export type PtiloSmartSuggestionKind = "artwork" | "artist" | "novel" | "keyword";

export interface PtiloSearchSmartSuggestion {
  readonly kind: PtiloSmartSuggestionKind;
  readonly value: string;
  readonly label: string;
  readonly glyph: SearchGlyphName;
}

const PIXIVISION_URL_RE = /pixivision\.net\/(?:[a-z]{2}\/)?a\/(\d+)/i;
const NOVEL_SERIES_URL_RE = /pixiv\.net\/(?:[a-z]{2}\/)?novel\/series\/(\d+)/i;
const TAG_URL_RE = /pixiv\.net\/(?:[a-z]{2}\/)?tags\/([^/?#]+)/i;
const ARTWORK_URL_RE = /pixiv\.net\/(?:[a-z]{2}\/)?artworks\/(\d+)/i;
const LEGACY_ILLUST_URL_RE = /illust_id=(\d+)/i;
const ARTIST_URL_RE = /pixiv\.net\/(?:[a-z]{2}\/)?users\/(\d+)/i;
const NOVEL_URL_RE = /pixiv\.net\/novel\/show\.php\?[^#]*id=(\d+)/i;
const PREFIXED_ARTWORK_RE = /^(?:illust|artwork|id)[:：\s#]+(\d+)$/i;
const PREFIXED_ARTIST_RE = /^(?:uid|user|artist)[:：\s#]+(\d+)$/i;
const PREFIXED_NOVEL_RE = /^(?:novel|n)[:：\s#]+(\d+)$/i;
const PREFIXED_SERIES_RE = /^(?:series|novel_series)[:：\s#]+(\d+)$/i;
const PREFIXED_VISION_RE = /^(?:pixivision|vision)[:：\s#]+(\d+)$/i;
const PURE_DIGITS_RE = /^#?(\d{4,12})$/;
const HTTP_URL_RE = /^https?:\/\/[^/\s]+/i;

export function searchTypeSupportsTagChips(type: PtiloSearchTypeId): boolean {
  return type === "smart" || type === "keyword";
}

export function searchTypePlaceholderForMode(
  type: PtiloSearchTypeId,
  mode: PtiloSearchModeIndex = 0,
): string {
  switch (type) {
    case "smart":
      if (mode === 2) return "搜索小说标题/标签，或粘贴作品ID与链接…";
      if (mode === 1) return "搜索画师昵称/账号，或输入画师UID与链接…";
      return "搜索标签、作品名或角色，或输入ID与网址…";
    case "keyword":
      if (mode === 2) return "搜索小说标题或标签…";
      if (mode === 1) return "搜索画师昵称或账号…";
      return "搜索标签、作品名或角色…";
    case "illustId":
      return "输入插画/漫画作品 ID (纯数字)…";
    case "artistId":
      return "输入画师 UID (纯数字)…";
    case "novelId":
      return "输入小说作品 ID (纯数字)…";
    case "urlJump":
      return "输入或粘贴 Pixiv 网页链接…";
  }
}

export function parsePtiloSmartRoute(rawInput: string): PtiloSearchSmartRoute | null {
  const q = rawInput.trim();
  if (!q) return null;

  const visionUrl = PIXIVISION_URL_RE.exec(q);
  if (visionUrl) return { kind: "pixivision", id: visionUrl[1] };

  const seriesUrl = NOVEL_SERIES_URL_RE.exec(q);
  if (seriesUrl) return { kind: "novelSeries", id: seriesUrl[1] };

  const tagUrl = TAG_URL_RE.exec(q);
  if (tagUrl) {
    let decoded = tagUrl[1];
    try {
      decoded = decodeURIComponent(tagUrl[1]);
    } catch {
      decoded = tagUrl[1];
    }
    return { kind: "tag", id: decoded };
  }

  const novelUrl = NOVEL_URL_RE.exec(q);
  if (novelUrl) return { kind: "novel", id: novelUrl[1] };

  const artUrl = ARTWORK_URL_RE.exec(q) ?? LEGACY_ILLUST_URL_RE.exec(q);
  if (artUrl) return { kind: "artwork", id: artUrl[1] };

  const userUrl = ARTIST_URL_RE.exec(q);
  if (userUrl) return { kind: "artist", id: userUrl[1] };

  if (HTTP_URL_RE.test(q)) {
    return { kind: "externalUrl", id: q };
  }

  const preSeries = PREFIXED_SERIES_RE.exec(q);
  if (preSeries) return { kind: "novelSeries", id: preSeries[1] };

  const preVision = PREFIXED_VISION_RE.exec(q);
  if (preVision) return { kind: "pixivision", id: preVision[1] };

  const preNovel = PREFIXED_NOVEL_RE.exec(q);
  if (preNovel) return { kind: "novel", id: preNovel[1] };

  const preArtist = PREFIXED_ARTIST_RE.exec(q);
  if (preArtist) return { kind: "artist", id: preArtist[1] };

  if (q.startsWith("#") && q.length > 1 && !PURE_DIGITS_RE.test(q)) {
    return { kind: "tag", id: q.slice(1).trim() };
  }

  const preArt = PREFIXED_ARTWORK_RE.exec(q) ?? PURE_DIGITS_RE.exec(q);
  if (preArt) return { kind: "artwork", id: preArt[1] };

  return null;
}

export function resolvePtiloSmartSuggestions(
  rawInput: string,
): readonly PtiloSearchSmartSuggestion[] {
  const trimmed = rawInput.trim();
  if (!trimmed) return [];

  const digits = PURE_DIGITS_RE.exec(trimmed)?.[1];
  if (digits) {
    return [
      { kind: "artwork", value: digits, label: `插画 #${digits}`, glyph: "palette" },
      { kind: "artist", value: digits, label: `画师 #${digits}`, glyph: "person" },
      { kind: "novel", value: digits, label: `小说 #${digits}`, glyph: "book" },
      { kind: "keyword", value: trimmed, label: `关键词 "${trimmed}"`, glyph: "tag" },
    ];
  }

  const route = parsePtiloSmartRoute(trimmed);
  if (!route) return [];

  switch (route.kind) {
    case "artwork":
      return [{ kind: "artwork", value: route.id, label: `打开插画 #${route.id}`, glyph: "palette" }];
    case "artist":
      return [{ kind: "artist", value: route.id, label: `打开画师 #${route.id}`, glyph: "person" }];
    case "novel":
      return [{ kind: "novel", value: route.id, label: `打开小说 #${route.id}`, glyph: "book" }];
    case "novelSeries":
      return [{ kind: "keyword", value: `series:${route.id}`, label: `打开小说系列 #${route.id}`, glyph: "book" }];
    case "pixivision":
      return [{ kind: "keyword", value: `pixivision:${route.id}`, label: `打开 Pixivision 特辑 #${route.id}`, glyph: "sparkle" }];
    case "tag":
      return [{ kind: "keyword", value: route.id, label: `搜索标签 #${route.id}`, glyph: "tag" }];
    case "externalUrl":
      return [{ kind: "keyword", value: route.id, label: `外部链接 ${route.id}`, glyph: "link" }];
  }
}

export function chipsFromSearchQuery(query: string): readonly string[] {
  const seen = new Set<string>();
  const chips: string[] = [];
  for (const token of query.trim().split(/\s+/)) {
    if (token && !seen.has(token)) {
      seen.add(token);
      chips.push(token);
    }
  }
  return chips;
}

export function commitDraftIntoChips(
  chips: readonly string[],
  draft: string,
): readonly string[] {
  const next = [...chips];
  for (const token of draft.trim().split(/\s+/)) {
    if (token && !next.includes(token)) {
      next.push(token);
    }
  }
  return next;
}
