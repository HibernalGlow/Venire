import type { ImageAsset } from "nsh";
import coverMain from "./assets/cover_main.png";
import coverA from "./assets/cover_a.png";
import coverB from "./assets/cover_b.png";
import coverC from "./assets/cover_c.png";

export type UnifiedSourceFilter =
  | "all_prisma"
  | "pixiv"
  | "danbooru"
  | "gelbooru"
  | "kemono"
  | "empty_demo";

export type UnifiedFeedTab = "latest" | "score";

export interface UnifiedSourceChipSpec {
  readonly id: UnifiedSourceFilter;
  readonly label: string;
  readonly badge: string;
  readonly accessibilityLabel: string;
}

export interface UnifiedArtworkItem {
  readonly id: string;
  readonly sourceId: Exclude<UnifiedSourceFilter, "all_prisma" | "empty_demo">;
  readonly sourceBadge: string;
  readonly title: string;
  readonly artistName: string;
  readonly bookmarkCount: number;
  readonly score: number;
  readonly cover: ImageAsset;
  readonly md5: string;
  readonly tags: readonly string[];
}

export const UNIFIED_SITE_META = {
  canonicalKey: "multi:unified",
  instanceId: "all_prisma",
  providerId: "multi",
  name: "Unified",
  subtitle: "自定义多源聚合空间",
  badgeText: "多源",
} as const;

export const UNIFIED_SOURCE_CHIPS: readonly UnifiedSourceChipSpec[] = [
  {
    id: "all_prisma",
    label: "全部启用",
    badge: "ALL",
    accessibilityLabel: "切换到全部启用多源聚合视图",
  },
  {
    id: "pixiv",
    label: "Pixiv",
    badge: "PX",
    accessibilityLabel: "仅查看 Pixiv 来源作品",
  },
  {
    id: "danbooru",
    label: "Danbooru",
    badge: "DB",
    accessibilityLabel: "仅查看 Danbooru 来源作品",
  },
  {
    id: "gelbooru",
    label: "Gelbooru",
    badge: "GB",
    accessibilityLabel: "仅查看 Gelbooru 来源作品",
  },
  {
    id: "kemono",
    label: "Kemono",
    badge: "KM",
    accessibilityLabel: "仅查看 Kemono 来源作品",
  },
  {
    id: "empty_demo",
    label: "无结果测试源",
    badge: "0",
    accessibilityLabel: "切换到空态演示数据源",
  },
];

export const UNIFIED_NAV_DESTINATIONS = [
  { id: "recommend", label: "首页", accessibilityLabel: "导航到 Unified 首页" },
  { id: "search", label: "搜索", accessibilityLabel: "导航到跨源搜索" },
  { id: "library", label: "收藏", accessibilityLabel: "导航到收藏库" },
  { id: "downloads", label: "下载", accessibilityLabel: "导航到下载队列" },
  { id: "settings", label: "设置", accessibilityLabel: "导航到空间设置" },
] as const;

export const UNIFIED_SAMPLE_ITEMS: readonly UnifiedArtworkItem[] = [
  {
    id: "uni-pixiv-901",
    sourceId: "pixiv",
    sourceBadge: "PX",
    title: "horizon sketch · pixiv",
    artistName: "pixiv_artist_01",
    bookmarkCount: 2840,
    score: 98,
    cover: coverMain,
    md5: "md5-alpha-01",
    tags: ["all_prisma", "illustration"],
  },
  {
    id: "uni-danbooru-502",
    sourceId: "danbooru",
    sourceBadge: "DB",
    title: "rainy study · danbooru",
    artistName: "booru_artist_02",
    bookmarkCount: 912,
    score: 91,
    cover: coverA,
    md5: "md5-beta-02",
    tags: ["multi_source", "scenery"],
  },
  {
    id: "uni-gelbooru-304",
    sourceId: "gelbooru",
    sourceBadge: "GB",
    title: "night station · gelbooru",
    artistName: "gel_artist_03",
    bookmarkCount: 478,
    score: 86,
    cover: coverB,
    md5: "md5-gamma-03",
    tags: ["landscape"],
  },
  {
    id: "uni-kemono-118",
    sourceId: "kemono",
    sourceBadge: "KM",
    title: "archive draft · kemono",
    artistName: "archive_creator_04",
    bookmarkCount: 625,
    score: 88,
    cover: coverC,
    md5: "md5-delta-04",
    tags: ["creator_archive"],
  },
  {
    id: "uni-danbooru-503-dup",
    sourceId: "danbooru",
    sourceBadge: "DB",
    title: "horizon sketch (mirror)",
    artistName: "booru_mirror_05",
    bookmarkCount: 310,
    score: 80,
    cover: coverMain,
    md5: "md5-alpha-01",
    tags: ["duplicate_md5"],
  },
  {
    id: "uni-pixiv-905",
    sourceId: "pixiv",
    sourceBadge: "PX",
    title: "dawn clouds · pixiv",
    artistName: "pixiv_artist_06",
    bookmarkCount: 1520,
    score: 94,
    cover: coverA,
    md5: "md5-epsilon-05",
    tags: ["sky", "painting"],
  },
];

export const UNIFIED_PAGE_SIZE = 4;

export function filterAndSortUnifiedItems(
  items: readonly UnifiedArtworkItem[],
  source: UnifiedSourceFilter,
  tab: UnifiedFeedTab,
  md5Dedupe: boolean,
): readonly UnifiedArtworkItem[] {
  const bySource =
    source === "all_prisma"
      ? items
      : items.filter((item) => item.sourceId === source);

  const deduped: UnifiedArtworkItem[] = [];
  const seenMd5 = new Set<string>();
  for (const item of bySource) {
    if (md5Dedupe && seenMd5.has(item.md5)) continue;
    seenMd5.add(item.md5);
    deduped.push(item);
  }

  if (tab === "score") {
    return [...deduped].sort((a, b) => b.score - a.score);
  }
  return deduped;
}
