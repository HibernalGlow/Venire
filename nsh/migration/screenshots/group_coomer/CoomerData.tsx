import { Canvas } from "nsh";
import {
  APPS,
  BOOKMARK,
  ATTACH_FILE,
  DASHBOARD,
  FAVORITE,
  IMAGE,
  INBOX,
  PERSON,
  SEARCH,
  SETTINGS,
  VIDEO_LIBRARY,
} from "nsh-m3/icons/rounded";
import coverMain from "./assets/cover_main.png";
import coverA from "./assets/cover_a.png";
import coverB from "./assets/cover_b.png";
import coverC from "./assets/cover_c.png";

/**
 * Extracted data models, fixtures, and brand glyph for `CoomerRealParity` (NSH-17 / R37).
 */

export type HomeTabId = "latest" | "day" | "week" | "month";
export type ServiceId = "all" | "onlyfans" | "fansly" | "candfans";
export type MediaFilterId = "all" | "gallery" | "video" | "attachment";
export type SurfaceMode = "home" | "following";

export interface ArchivePost {
  readonly id: string;
  readonly service: Exclude<ServiceId, "all">;
  readonly creatorName: string;
  readonly title: string;
  readonly publishedAt: string;
  readonly favCount: number;
  readonly attachmentCount: number;
  readonly mediaKind: Exclude<MediaFilterId, "all">;
  readonly cover: unknown;
  readonly tags: readonly string[];
}

export interface FollowedCreator {
  readonly handle: string;
  readonly service: Exclude<ServiceId, "all">;
  readonly name: string;
  readonly postCount: number;
  readonly previews: readonly unknown[];
}

export const PAGE_SIZE = 4;

export const COOMER_HOME_TABS: readonly { id: HomeTabId; label: string; isRanking: boolean }[] = [
  { id: "latest", label: "最新", isRanking: false },
  { id: "day", label: "日榜", isRanking: true },
  { id: "week", label: "周榜", isRanking: true },
  { id: "month", label: "月榜", isRanking: true },
];

export const COOMER_SERVICE_TABS: readonly { id: ServiceId; label: string }[] = [
  { id: "all", label: "全部" },
  { id: "onlyfans", label: "OnlyFans" },
  { id: "fansly", label: "Fansly" },
  { id: "candfans", label: "CandFans" },
];

export const COOMER_MEDIA_TABS: readonly { id: MediaFilterId; label: string; icon: string }[] = [
  { id: "all", label: "全部媒体", icon: APPS },
  { id: "gallery", label: "图集", icon: IMAGE },
  { id: "video", label: "视频", icon: VIDEO_LIBRARY },
  { id: "attachment", label: "附件", icon: ATTACH_FILE },
];

export const DESKTOP_RAIL_ITEMS = [
  { id: "recommend", label: "首页", surface: "home" as SurfaceMode, icon: DASHBOARD },
  { id: "following", label: "关注创作者", surface: "following" as SurfaceMode, icon: FAVORITE },
  { id: "search", label: "搜索", surface: "home" as SurfaceMode, icon: SEARCH },
  { id: "me", label: "我的", surface: "home" as SurfaceMode, icon: PERSON },
  { id: "settings", label: "设置", surface: "home" as SurfaceMode, icon: SETTINGS },
];

export const MOBILE_DOCK_ITEMS = [
  { id: "recommend", label: "首页", surface: "home" as SurfaceMode, icon: DASHBOARD },
  { id: "search", label: "搜索", surface: "home" as SurfaceMode, icon: SEARCH },
  { id: "following", label: "关注创作者", surface: "following" as SurfaceMode, icon: FAVORITE },
  { id: "library", label: "收藏", surface: "home" as SurfaceMode, icon: BOOKMARK },
  { id: "me", label: "我的", surface: "home" as SurfaceMode, icon: PERSON },
];

export const SAMPLE_POSTS: readonly ArchivePost[] = [
  {
    id: "onlyfans:studio_aria:901",
    service: "onlyfans",
    creatorName: "studio_aria",
    title: "Winter Editorial Set · High-Res Archive",
    publishedAt: "2026-12-26",
    favCount: 2840,
    attachmentCount: 18,
    mediaKind: "gallery",
    cover: coverMain,
    tags: ["editorial", "highres"],
  },
  {
    id: "fansly:mira_works:412",
    service: "fansly",
    creatorName: "mira_works",
    title: "Behind the Scenes Lighting Reel",
    publishedAt: "2026-12-25",
    favCount: 1920,
    attachmentCount: 4,
    mediaKind: "video",
    cover: coverA,
    tags: ["video", "lighting"],
  },
  {
    id: "candfans:sora_lab:778",
    service: "candfans",
    creatorName: "sora_lab",
    title: "December Supporter Pack (RAW + PSD)",
    publishedAt: "2026-12-24",
    favCount: 1540,
    attachmentCount: 12,
    mediaKind: "attachment",
    cover: coverB,
    tags: ["raw", "archive"],
  },
  {
    id: "onlyfans:kuro_archive:305",
    service: "onlyfans",
    creatorName: "kuro_archive",
    title: "Nocturne Monochrome Series",
    publishedAt: "2026-12-23",
    favCount: 3110,
    attachmentCount: 24,
    mediaKind: "gallery",
    cover: coverC,
    tags: ["monochrome", "set"],
  },
  {
    id: "onlyfans:studio_aria:902",
    service: "onlyfans",
    creatorName: "studio_aria",
    title: "Studio Color Grading Breakdown",
    publishedAt: "2026-12-22",
    favCount: 2150,
    attachmentCount: 6,
    mediaKind: "video",
    cover: coverA,
    tags: ["color", "reel"],
  },
  {
    id: "candfans:sora_lab:779",
    service: "candfans",
    creatorName: "sora_lab",
    title: "Winter Brush & LUT Bundle",
    publishedAt: "2026-12-21",
    favCount: 1290,
    attachmentCount: 9,
    mediaKind: "attachment",
    cover: coverMain,
    tags: ["lut", "bundle"],
  },
];

export const SAMPLE_CREATORS: readonly FollowedCreator[] = [
  {
    handle: "booru:coomer:onlyfans:studio_aria",
    service: "onlyfans",
    name: "studio_aria",
    postCount: 128,
    previews: [coverMain, coverC, coverA],
  },
  {
    handle: "booru:coomer:fansly:mira_works",
    service: "fansly",
    name: "mira_works",
    postCount: 64,
    previews: [coverA, coverB],
  },
  {
    handle: "booru:coomer:candfans:sora_lab",
    service: "candfans",
    name: "sora_lab",
    postCount: 42,
    previews: [coverB, coverMain],
  },
];

export const SERVICE_LABEL: Readonly<Record<Exclude<ServiceId, "all">, string>> = {
  onlyfans: "OnlyFans",
  fansly: "Fansly",
  candfans: "CandFans",
};

export const MEDIA_LABEL: Readonly<Record<ArchivePost["mediaKind"], string>> = {
  gallery: "图集",
  video: "视频",
  attachment: "附件",
};

/**
 * 1:1 port of `_gSiteCoomer` (`ptilo_site_glyphs.dart:347-352`):
 * C-shaped crescent arc + dual creator star dots in a 24x24 viewBox.
 */
export function CoomerGlyph(props: { size: number; stroke: string; detail: string }) {
  return (
    <Canvas
      style={{ width: props.size, height: props.size }}
      draw={(ctx, dim) => {
        const u = Math.min(dim.width, dim.height) / 24;
        ctx.clearRect(0, 0, dim.width, dim.height);
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.strokeStyle = props.stroke;
        ctx.lineWidth = Math.max(1.5, 2.0 * u);
        ctx.beginPath();
        ctx.arc(12.2 * u, 12.0 * u, 7.6 * u, Math.PI * 0.3, Math.PI * 1.7, false);
        ctx.stroke();
        ctx.fillStyle = props.detail;
        ctx.beginPath();
        ctx.arc(16.4 * u, 12.0 * u, 1.7 * u, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(19.4 * u, 8.0 * u, 1.1 * u, 0, Math.PI * 2);
        ctx.fill();
      }}
    />
  );
}
