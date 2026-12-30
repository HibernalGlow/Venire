import type { ImageAsset } from "nsh";
import type { ColorScheme } from "nsh-m3";
import type { SitePresetConfig } from "../../../packages/venire-ui/src/components/sites/site_archetype_config";
import {
  VENIRE_ENERGY_SURFACES,
  VENIRE_EXPRESSIVE_SURFACES,
} from "../../../packages/venire-ui/src/tokens/venire_theme";

/**
 * Single Dart-source seed color token mirroring:
 * - `vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart` (L328-338: `0xFFC05621`)
 */
export const KEMONO_SEED_TOKEN = "#C05621";

export const KEMONO_PAGE_SIZE = 50;

export const KEMONO_SITE_PRESET: SitePresetConfig = {
  canonicalKey: "kemono",
  instanceId: "kemono",
  providerId: "kemono",
  name: "Kemono",
  iconText: "KM",
  subtitle: "创作者归档 · Patreon / Pixiv Fanbox",
  archetype: "creator_archive",
  archetypeBadge: "归档",
  topBarPageId: "archiveFollowing",
  defaultHomeTabName: "SEARCH",
  accentColor: KEMONO_SEED_TOKEN,
  homeFeeds: ["latest", "day", "week", "month"],
  sorts: [],
  contentTypes: ["article", "gallery", "video", "attachment"],
  booruTitleMode: "HIDDEN",
  defaultMaxRating: "EXPLICIT",
};

export type KemonoThemeMode = "dark" | "light" | "energy";

export type KemonoServiceId = "all" | "patreon" | "fanbox" | "fantia" | "gumroad";

export type KemonoAttachmentKind = "image" | "video" | "audio" | "file";

export interface KemonoServiceOption {
  readonly id: KemonoServiceId;
  readonly label: string;
}

export const KEMONO_SERVICE_OPTIONS: readonly KemonoServiceOption[] = [
  { id: "all", label: "全部平台" },
  { id: "patreon", label: "Patreon" },
  { id: "fanbox", label: "Fanbox" },
  { id: "fantia", label: "Fantia" },
  { id: "gumroad", label: "Gumroad" },
] as const;

export interface KemonoAttachment {
  readonly name: string;
  readonly kind: KemonoAttachmentKind;
  readonly previewOnly?: boolean;
}

export interface KemonoCreator {
  readonly id: string;
  readonly service: Exclude<KemonoServiceId, "all">;
  readonly userId: string;
  readonly name: string;
  readonly handle: string;
  readonly postCount: number;
  readonly updatedAt: string;
  readonly followedByDefault?: boolean;
}

export interface KemonoTag {
  readonly name: string;
  readonly kind?: "favorite" | "blocked" | "normal";
}

export interface KemonoPostItem {
  readonly id: string; // service:user:id
  readonly service: Exclude<KemonoServiceId, "all">;
  readonly userId: string;
  readonly title: string;
  readonly artistName: string;
  readonly publishedAt: string;
  readonly bookmarkCount: number;
  readonly commentCount: number;
  readonly cover: string | ImageAsset;
  readonly aspectRatio: number;
  readonly serviceBadge: string;
  readonly attachments: readonly KemonoAttachment[];
  readonly tags: readonly KemonoTag[];
}

export interface KemonoQueryTokens {
  readonly raw: string;
  readonly serviceFilter: KemonoServiceId | null;
  readonly tags: readonly string[];
  readonly keywords: readonly string[];
}

export interface KemonoAttachmentSummary {
  readonly total: number;
  readonly image: number;
  readonly video: number;
  readonly audio: number;
  readonly file: number;
  readonly hasPreviewOnly: boolean;
  readonly badgeLabel: string;
}

export interface KemonoPaginationResult<T> {
  readonly items: readonly T[];
  readonly page: number;
  readonly totalPages: number;
  readonly totalItems: number;
  readonly hasPrev: boolean;
  readonly hasNext: boolean;
  readonly pageSize: number;
}

export interface KemonoGridMetrics {
  readonly columns: number;
  readonly cardWidth: number;
  readonly gap: number;
}

export interface KemonoSurfacePalette {
  readonly canvas: string;
  readonly surfaceContainer: string;
  readonly surfaceHigh: string;
  readonly outlineHairline: string;
  readonly onSurface: string;
  readonly onSurfaceVariant: string;
  readonly primary: string;
  readonly onPrimary: string;
  readonly tertiary: string;
  readonly error: string;
  readonly isEnergy: boolean;
  readonly isDark: boolean;
}

export const KEMONO_SAMPLE_CREATORS: readonly KemonoCreator[] = [
  {
    id: "patreon:12345",
    service: "patreon",
    userId: "12345",
    name: "Aoi Atelier",
    handle: "@aoi_atelier",
    postCount: 148,
    updatedAt: "2026-12-27",
    followedByDefault: true,
  },
  {
    id: "fanbox:67890",
    service: "fanbox",
    userId: "67890",
    name: "Mio Works",
    handle: "@mio_works",
    postCount: 92,
    updatedAt: "2026-12-26",
    followedByDefault: true,
  },
  {
    id: "fantia:24680",
    service: "fantia",
    userId: "24680",
    name: "Sora Studio",
    handle: "@sora_studio",
    postCount: 64,
    updatedAt: "2026-12-25",
    followedByDefault: false,
  },
  {
    id: "gumroad:13579",
    service: "gumroad",
    userId: "13579",
    name: "Kuro Lab",
    handle: "@kuro_lab",
    postCount: 37,
    updatedAt: "2026-12-24",
    followedByDefault: false,
  },
];

export function parseKemonoQuery(raw: string): KemonoQueryTokens {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { raw: "", serviceFilter: null, tags: [], keywords: [] };
  }
  let serviceFilter: KemonoServiceId | null = null;
  const tags: string[] = [];
  const keywords: string[] = [];
  for (const part of trimmed.split(/\s+/)) {
    const lower = part.toLowerCase();
    if (lower.startsWith("service:")) {
      const val = lower.slice("service:".length);
      if (
        val === "all" ||
        val === "patreon" ||
        val === "fanbox" ||
        val === "fantia" ||
        val === "gumroad"
      ) {
        serviceFilter = val;
      }
    } else if (lower.startsWith("tag:")) {
      const tagVal = lower.slice("tag:".length).trim();
      if (tagVal) tags.push(tagVal);
    } else if (lower.length > 0) {
      keywords.push(lower);
    }
  }
  return { raw: trimmed, serviceFilter, tags, keywords };
}

export function buildKemonoCreatorUrl(
  service: Exclude<KemonoServiceId, "all">,
  userId: string,
): string {
  return `/${service}/user/${userId}`;
}

export function buildKemonoPostUrl(postId: string): string {
  const parts = postId.split(":");
  if (parts.length !== 3) return "";
  const [service, user, id] = parts;
  if (!service || !user || !id) return "";
  return `/${service}/user/${user}/post/${id}`;
}

export function aggregateKemonoAttachments(
  attachments: readonly KemonoAttachment[],
): KemonoAttachmentSummary {
  let image = 0;
  let video = 0;
  let audio = 0;
  let file = 0;
  let hasPreviewOnly = false;
  for (const att of attachments) {
    if (att.previewOnly) hasPreviewOnly = true;
    if (att.kind === "image") image += 1;
    else if (att.kind === "video") video += 1;
    else if (att.kind === "audio") audio += 1;
    else file += 1;
  }
  const total = attachments.length;
  const segments: string[] = [];
  if (image > 0) segments.push(`图${image}`);
  if (video > 0) segments.push(`视${video}`);
  if (audio > 0) segments.push(`音${audio}`);
  if (file > 0) segments.push(`档${file}`);
  const detail = segments.length > 0 ? ` · ${segments.join("/")}` : "";
  const previewSuffix = hasPreviewOnly ? " (预览)" : "";
  return {
    total,
    image,
    video,
    audio,
    file,
    hasPreviewOnly,
    badgeLabel: `${total} 附件${detail}${previewSuffix}`,
  };
}

export function filterKemonoCreators(
  creators: readonly KemonoCreator[],
  service: KemonoServiceId,
  rawQuery: string,
): readonly KemonoCreator[] {
  const q = rawQuery.trim().toLowerCase();
  return creators.filter((creator) => {
    if (service !== "all" && creator.service !== service) return false;
    if (!q) return true;
    return (
      creator.name.toLowerCase().includes(q) ||
      creator.handle.toLowerCase().includes(q) ||
      creator.service.toLowerCase().includes(q)
    );
  });
}

export interface KemonoPostFilterOptions {
  readonly service: KemonoServiceId;
  readonly rawQuery: string;
  readonly selectedCreatorId: string | null;
  readonly onlyFollowed?: boolean;
  readonly followedCreatorIds?: ReadonlySet<string>;
}

export function filterKemonoPosts(
  posts: readonly KemonoPostItem[],
  options: KemonoPostFilterOptions,
): readonly KemonoPostItem[] {
  const parsed = parseKemonoQuery(options.rawQuery);
  const effectiveService: KemonoServiceId =
    parsed.serviceFilter ?? options.service;

  return posts.filter((post) => {
    const creatorKey = `${post.service}:${post.userId}`;
    if (effectiveService !== "all" && post.service !== effectiveService) {
      return false;
    }
    if (options.selectedCreatorId && creatorKey !== options.selectedCreatorId) {
      return false;
    }
    if (
      options.onlyFollowed &&
      options.followedCreatorIds &&
      !options.followedCreatorIds.has(creatorKey)
    ) {
      return false;
    }
    if (parsed.tags.length > 0) {
      const postTagNames = new Set(post.tags.map((t) => t.name.toLowerCase()));
      for (const requiredTag of parsed.tags) {
        if (!postTagNames.has(requiredTag)) return false;
      }
    }
    if (parsed.keywords.length > 0) {
      const haystack = `${post.title} ${post.artistName} ${post.service} ${post.tags
        .map((t) => t.name)
        .join(" ")}`.toLowerCase();
      for (const kw of parsed.keywords) {
        if (!haystack.includes(kw)) return false;
      }
    }
    return true;
  });
}

export function paginateKemonoItems<T>(
  items: readonly T[],
  page: number,
  pageSize: number = KEMONO_PAGE_SIZE,
): KemonoPaginationResult<T> {
  const safePageSize = pageSize > 0 ? Math.floor(pageSize) : KEMONO_PAGE_SIZE;
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safePageSize));
  const safePage = Math.min(Math.max(1, Math.floor(page)), totalPages);
  const start = (safePage - 1) * safePageSize;
  return {
    items: items.slice(start, start + safePageSize),
    page: safePage,
    totalPages,
    totalItems,
    hasPrev: safePage > 1,
    hasNext: safePage < totalPages,
    pageSize: safePageSize,
  };
}

export function resolveKemonoGridMetrics(
  isCompact: boolean,
  gap: number = 10,
): KemonoGridMetrics {
  if (isCompact) {
    return { columns: 2, cardWidth: 164, gap: Math.max(6, gap - 2) };
  }
  return { columns: 4, cardWidth: 204, gap };
}

export function resolveKemonoPalette(
  mode: KemonoThemeMode,
  scheme: ColorScheme,
): KemonoSurfacePalette {
  if (mode === "energy") {
    const energy = VENIRE_ENERGY_SURFACES.dark;
    return {
      canvas: energy.canvas,
      surfaceContainer: energy.surfaceContainer,
      surfaceHigh: energy.surfaceHigh,
      outlineHairline: energy.outlineHairline,
      onSurface: energy.neutralInk,
      onSurfaceVariant: scheme.onSurfaceVariant,
      primary: scheme.primary,
      onPrimary: scheme.onPrimary,
      tertiary: scheme.tertiary,
      error: scheme.error,
      isEnergy: true,
      isDark: true,
    };
  }
  const isDark = mode === "dark";
  const expressive = isDark
    ? VENIRE_EXPRESSIVE_SURFACES.dark
    : VENIRE_EXPRESSIVE_SURFACES.light;
  return {
    canvas: scheme.background || expressive.canvas,
    surfaceContainer: scheme.surfaceContainer || expressive.surfaceContainer,
    surfaceHigh: scheme.surfaceContainerHigh || expressive.surfaceHigh,
    outlineHairline: scheme.outlineVariant || expressive.outlineHairline,
    onSurface: scheme.onSurface || expressive.onSurface,
    onSurfaceVariant: scheme.onSurfaceVariant || expressive.onSurfaceVariant,
    primary: scheme.primary || expressive.primary,
    onPrimary: scheme.onPrimary || expressive.onPrimary,
    tertiary: scheme.tertiary || expressive.tertiary,
    error: scheme.error || expressive.error,
    isEnergy: false,
    isDark,
  };
}
