/**
 * Direct site catalog for the Venire Workspace Switcher in NSH.
 *
 * 1:1 port of Flutter's `vendor/ptilo/flutter/lib/shell/ptilo_direct_site_catalog.dart`
 * and `kPtiloBuiltInSiteKeys` (`ptilo_site_glyphs.dart`).
 *
 * Merges persisted workspaces from `freyaSharedStore` with all built-in site
 * definitions (30 core sites + `tbib`) so no built-in site is ever missing from
 * the switcher, every entry carries its exact unified `Glyph`, and clicking an
 * unmaterialized `site:<key>` entry auto-materializes a single-site workspace.
 */

import {
  ptiloSiteGlyphForKey,
  type VenireSwitcherWorkspaceItem,
} from "../../packages/venire-ui/src";
import type { WorkspaceDefRecord } from "./ptiloBackendCodec";
import { normalizeWorkspaceRecord } from "./freyaSharedStoreHelpers";
import type { PtiloSiteArchetype } from "./siteArchetypeMeta";

export const DIRECT_SITE_PREFIX = "site:";

export interface BuiltInDirectSiteTemplate {
  readonly canonicalKey: string;
  readonly id: string;
  readonly name: string;
  readonly icon: string;
  readonly subtitle: string;
  readonly badgeText: string;
  readonly providerId: string;
  readonly instanceId: string;
  readonly accentColorArgb: number;
  readonly accentColorHex: string;
  readonly archetype: PtiloSiteArchetype;
  readonly pinned?: boolean;
}

/**
 * Complete built-in site catalog covering all 30 `kPtiloBuiltInSiteKeys` + `tbib`.
 */
export const BUILT_IN_DIRECT_SITE_TEMPLATES: readonly BuiltInDirectSiteTemplate[] = [
  {
    canonicalKey: "pixiv",
    id: "ptilo",
    name: "Pixiv",
    icon: "PX",
    subtitle: "插画 · 漫画 · 轻小说 · 榜单",
    badgeText: "Pixiv",
    providerId: "pixiv",
    instanceId: "pixiv",
    accentColorArgb: 0xff3186ff,
    accentColorHex: "#3186FF",
    archetype: "pixiv",
    pinned: true,
  },
  {
    canonicalKey: "telegram",
    id: "telegram",
    name: "Telegram",
    icon: "TG",
    subtitle: "消息与频道媒体流",
    badgeText: "消息",
    providerId: "telegram",
    instanceId: "telegram",
    accentColorArgb: 0xff229ed9,
    accentColorHex: "#229ED9",
    archetype: "messaging",
  },
  {
    canonicalKey: "x",
    id: "x",
    name: "X",
    icon: "X",
    subtitle: "社交时间线与关注媒体",
    badgeText: "社交",
    providerId: "x",
    instanceId: "x",
    accentColorArgb: 0xffd4a72c,
    accentColorHex: "#D4A72C",
    archetype: "social",
  },
  {
    canonicalKey: "danbooru",
    id: "danbooru",
    name: "Danbooru",
    icon: "DB",
    subtitle: "高精度标签 · 图集池",
    badgeText: "单站",
    providerId: "danbooru_v2",
    instanceId: "booru.danbooru",
    accentColorArgb: 0xff2b6cb0,
    accentColorHex: "#2B6CB0",
    archetype: "booru",
  },
  {
    canonicalKey: "gelbooru",
    id: "gelbooru",
    name: "Gelbooru",
    icon: "GB",
    subtitle: "全量标签帖子流",
    badgeText: "单站",
    providerId: "gelbooru_dapi",
    instanceId: "booru.gelbooru",
    accentColorArgb: 0xff0e7490,
    accentColorHex: "#0E7490",
    archetype: "booru",
  },
  {
    canonicalKey: "pawchive",
    id: "pawchive",
    name: "Pawchive",
    icon: "PW",
    subtitle: "创作者归档 · Fanbox / Patreon",
    badgeText: "单站",
    providerId: "pawchive",
    instanceId: "pawchive",
    accentColorArgb: 0xffc05621,
    accentColorHex: "#C05621",
    archetype: "creatorArchive",
  },
  {
    canonicalKey: "kemono",
    id: "kemono",
    name: "Kemono",
    icon: "KM",
    subtitle: "创作者归档 · Patreon / Pixiv Fanbox",
    badgeText: "单站",
    providerId: "kemono",
    instanceId: "kemono",
    accentColorArgb: 0xffc05621,
    accentColorHex: "#C05621",
    archetype: "creatorArchive",
  },
  {
    canonicalKey: "coomer",
    id: "coomer",
    name: "Coomer",
    icon: "CO",
    subtitle: "创作者归档适配器",
    badgeText: "单站",
    providerId: "coomer",
    instanceId: "coomer",
    accentColorArgb: 0xff3b6e9c,
    accentColorHex: "#3B6E9C",
    archetype: "creatorArchive",
  },
  {
    canonicalKey: "yandere",
    id: "yandere",
    name: "Yande.re",
    icon: "YD",
    subtitle: "高清原图 · 扫图归档",
    badgeText: "单站",
    providerId: "moebooru",
    instanceId: "booru.yandere",
    accentColorArgb: 0xffb83254,
    accentColorHex: "#B83254",
    archetype: "booru",
  },
  {
    canonicalKey: "konachan",
    id: "konachan",
    name: "Konachan",
    icon: "KC",
    subtitle: "高清壁纸 · Moebooru",
    badgeText: "单站",
    providerId: "moebooru",
    instanceId: "booru.konachan",
    accentColorArgb: 0xff8b4f9e,
    accentColorHex: "#8B4F9E",
    archetype: "booru",
  },
  {
    canonicalKey: "aibooru",
    id: "aibooru",
    name: "AIBooru",
    icon: "AI",
    subtitle: "AI 绘画图站 · Danbooru2",
    badgeText: "单站",
    providerId: "danbooru_v2",
    instanceId: "aibooru",
    accentColorArgb: 0xff6d28d9,
    accentColorHex: "#6D28D9",
    archetype: "booru",
  },
  {
    canonicalKey: "safebooru",
    id: "safebooru",
    name: "Safebooru",
    icon: "SA",
    subtitle: "全年龄精选二次元图站",
    badgeText: "单站",
    providerId: "gelbooru_dapi",
    instanceId: "booru.safebooru",
    accentColorArgb: 0xff2e7d32,
    accentColorHex: "#2E7D32",
    archetype: "booru",
  },
  {
    canonicalKey: "rule34",
    id: "rule34",
    name: "Rule34",
    icon: "RU",
    subtitle: "Gelbooru 兼容图站适配器",
    badgeText: "单站",
    providerId: "gelbooru_dapi",
    instanceId: "booru.rule34",
    accentColorArgb: 0xff5a8f3d,
    accentColorHex: "#5A8F3D",
    archetype: "booru",
  },
  {
    canonicalKey: "realbooru",
    id: "realbooru",
    name: "Realbooru",
    icon: "RE",
    subtitle: "Realbooru 图站适配器 (Gelbooru)",
    badgeText: "单站",
    providerId: "gelbooru_dapi",
    instanceId: "booru.realbooru",
    accentColorArgb: 0xff2f6f8f,
    accentColorHex: "#2F6F8F",
    archetype: "booru",
  },
  {
    canonicalKey: "anime_pictures",
    id: "anime_pictures",
    name: "Anime-Pictures",
    icon: "AN",
    subtitle: "Anime-Pictures API v3",
    badgeText: "单站",
    providerId: "anime_pictures",
    instanceId: "booru.anime_pictures",
    accentColorArgb: 0xff4b8b5b,
    accentColorHex: "#4B8B5B",
    archetype: "booru",
  },
  {
    canonicalKey: "wallhaven",
    id: "wallhaven",
    name: "Wallhaven",
    icon: "WH",
    subtitle: "高分辨率桌面壁纸",
    badgeText: "单站",
    providerId: "wallhaven",
    instanceId: "booru.wallhaven",
    accentColorArgb: 0xff2b6cb0,
    accentColorHex: "#2B6CB0",
    archetype: "booru",
  },
  {
    canonicalKey: "e621",
    id: "e621",
    name: "e621 / e926",
    icon: "E6",
    subtitle: "e621 JSON API · 评分与收藏排序",
    badgeText: "单站",
    providerId: "e621",
    instanceId: "booru.e621",
    accentColorArgb: 0xff00549e,
    accentColorHex: "#00549E",
    archetype: "booru",
  },
  {
    canonicalKey: "tbib",
    id: "tbib",
    name: "TBIB",
    icon: "TB",
    subtitle: "The Big ImageBoard · Gelbooru DAPI",
    badgeText: "单站",
    providerId: "gelbooru_dapi",
    instanceId: "booru.tbib",
    accentColorArgb: 0xff475569,
    accentColorHex: "#475569",
    archetype: "booru",
  },
  {
    canonicalKey: "zerochan",
    id: "zerochan",
    name: "Zerochan",
    icon: "ZC",
    subtitle: "高清动漫壁纸与插画目录",
    badgeText: "单站",
    providerId: "zerochan",
    instanceId: "booru.zerochan",
    accentColorArgb: 0xff64748b,
    accentColorHex: "#64748B",
    archetype: "booru",
  },
  {
    canonicalKey: "sankaku",
    id: "sankaku",
    name: "Sankaku",
    icon: "SK",
    subtitle: "Sankaku Complex 图站适配器",
    badgeText: "单站",
    providerId: "sankaku",
    instanceId: "booru.sankaku",
    accentColorArgb: 0xffea580c,
    accentColorHex: "#EA580C",
    archetype: "booru",
  },
  {
    canonicalKey: "philomena",
    id: "philomena",
    name: "Derpibooru",
    icon: "DP",
    subtitle: "Philomena API · Derpibooru / Furbooru",
    badgeText: "单站",
    providerId: "philomena",
    instanceId: "booru.philomena",
    accentColorArgb: 0xff0284c7,
    accentColorHex: "#0284C7",
    archetype: "booru",
  },
  {
    canonicalKey: "szurubooru",
    id: "szurubooru",
    name: "Szurubooru",
    icon: "SZ",
    subtitle: "自托管图库适配器 · REST API",
    badgeText: "单站",
    providerId: "szurubooru",
    instanceId: "booru.szurubooru",
    accentColorArgb: 0xff2563eb,
    accentColorHex: "#2563EB",
    archetype: "booru",
  },
  {
    canonicalKey: "hydrus",
    id: "hydrus",
    name: "Hydrus",
    icon: "HY",
    subtitle: "Hydrus Network 本地标签图库",
    badgeText: "单站",
    providerId: "hydrus",
    instanceId: "booru.hydrus",
    accentColorArgb: 0xff4f46e5,
    accentColorHex: "#4F46E5",
    archetype: "booru",
  },
  {
    canonicalKey: "shimmie2",
    id: "shimmie2",
    name: "Shimmie2",
    icon: "S2",
    subtitle: "Shimmie2 自托管图站适配器",
    badgeText: "单站",
    providerId: "shimmie2",
    instanceId: "booru.shimmie2",
    accentColorArgb: 0xff0f766e,
    accentColorHex: "#0F766E",
    archetype: "booru",
  },
  {
    canonicalKey: "eshuushuu",
    id: "eshuushuu",
    name: "E-Shuushuu",
    icon: "ES",
    subtitle: "E-Shuushuu 经典二次元图站",
    badgeText: "单站",
    providerId: "eshuushuu",
    instanceId: "booru.eshuushuu",
    accentColorArgb: 0xffdb2777,
    accentColorHex: "#DB2777",
    archetype: "booru",
  },
  {
    canonicalKey: "nozomi",
    id: "nozomi",
    name: "Nozomi",
    icon: "NZ",
    subtitle: "Nozomi.la 静态索引图站",
    badgeText: "单站",
    providerId: "nozomi",
    instanceId: "booru.nozomi",
    accentColorArgb: 0xff9333ea,
    accentColorHex: "#9333EA",
    archetype: "booru",
  },
  {
    canonicalKey: "hybooru",
    id: "hybooru",
    name: "Hybooru",
    icon: "HB",
    subtitle: "Hybooru 自托管 Hydrus 前端",
    badgeText: "单站",
    providerId: "hybooru",
    instanceId: "booru.hybooru",
    accentColorArgb: 0xff0891b2,
    accentColorHex: "#0891B2",
    archetype: "booru",
  },
  {
    canonicalKey: "rule34us",
    id: "rule34us",
    name: "Rule34.us",
    icon: "R3",
    subtitle: "Rule34.us 标签帖子流适配器",
    badgeText: "单站",
    providerId: "rule34us",
    instanceId: "booru.rule34us",
    accentColorArgb: 0xff65a30d,
    accentColorHex: "#65A30D",
    archetype: "booru",
  },
  {
    canonicalKey: "paheal",
    id: "paheal",
    name: "Paheal",
    icon: "PH",
    subtitle: "Rule34.paheal 图站适配器",
    badgeText: "单站",
    providerId: "paheal",
    instanceId: "booru.paheal",
    accentColorArgb: 0xff16a34a,
    accentColorHex: "#16A34A",
    archetype: "booru",
  },
  {
    canonicalKey: "arena",
    id: "arena",
    name: "Are.na",
    icon: "AR",
    subtitle: "Are.na 灵感频道与视觉收藏",
    badgeText: "单站",
    providerId: "arena",
    instanceId: "prisma.arena",
    accentColorArgb: 0xff52525b,
    accentColorHex: "#52525B",
    archetype: "creatorArchive",
  },
  {
    canonicalKey: "fapello",
    id: "fapello",
    name: "Fapello",
    icon: "FP",
    subtitle: "创作者归档媒体流适配器",
    badgeText: "单站",
    providerId: "fapello",
    instanceId: "prisma.fapello",
    accentColorArgb: 0xffbe123c,
    accentColorHex: "#BE123C",
    archetype: "creatorArchive",
  },
];

export function canonicalSiteKeyForWorkspace(ws: WorkspaceDefRecord): string {
  const id = ws.id.trim().toLowerCase();
  if (id === "ptilo" || id === "pixiv") return "pixiv";
  if (id === "rossi" || id.startsWith("rossi:") || id === "module:rossi") return "rossi";
  if (ws.providers.length > 1) return `multi:${ws.id}`;
  const raw = (
    ws.defaultSearchInstanceId ||
    ws.providers[0]?.instanceId ||
    ws.providers[0]?.providerId ||
    ws.id
  )
    .trim()
    .toLowerCase();
  if (raw === "ptilo" || raw === "pixiv") return "pixiv";
  if (raw === "yande.re" || raw === "booru.yandere") return "yandere";
  if (raw === "konachan.net" || raw === "booru.konachan") return "konachan";
  if (raw === "konachan.com" || raw === "booru.konachan_com") return "konachan";
  if (raw === "e-shuushuu" || raw === "e_shuushuu" || raw === "booru.eshuushuu") return "eshuushuu";
  if (raw === "are.na" || raw === "are_na" || raw === "booru.arena" || raw === "prisma.arena") return "arena";
  if (raw === "pawarchive" || raw === "prisma.pawchive") return "pawchive";
  if (raw === "derpibooru" || raw === "furbooru" || raw === "booru.philomena" || raw === "booru.derpibooru") return "philomena";
  if (raw === "e926" || raw === "booru.e621") return "e621";
  if (raw === "anime-pictures" || raw === "booru.anime_pictures") return "anime_pictures";
  if (raw === "rule34_us" || raw === "booru.rule34us" || raw === "booru.rule34_us") return "rule34us";
  if (raw === "rule34_paheal" || raw === "booru.paheal" || raw === "booru.rule34_paheal") return "paheal";
  if (raw === "shimmie" || raw === "booru.shimmie2") return "shimmie2";
  if (raw === "tg") return "telegram";
  if (raw === "twitter") return "x";
  if (raw.startsWith("booru.")) return raw.slice(6);
  if (raw.startsWith("prisma.")) return raw.slice(7);
  return raw;
}

/**
 * Merges persisted workspaces with all built-in site templates, preserving
 * existing ordering/metadata and appending missing sites with `site:<key>` IDs.
 * Every returned item carries its exact `siteKey` and original `Glyph`.
 */
export function buildDirectSiteSwitcherItems(
  orderedWorkspaces: readonly WorkspaceDefRecord[],
): readonly VenireSwitcherWorkspaceItem[] {
  const seenKeys = new Set<string>();
  const singleItems: VenireSwitcherWorkspaceItem[] = [];
  const multiItems: VenireSwitcherWorkspaceItem[] = [];

  for (const w of orderedWorkspaces) {
    const key = canonicalSiteKeyForWorkspace(w);
    const isMulti = key.startsWith("multi:");
    if (!isMulti) seenKeys.add(key);

    const item: VenireSwitcherWorkspaceItem = {
      id: w.id,
      name: w.name,
      iconText: w.icon,
      subtitle: w.subtitle,
      badgeText: w.badgeText,
      accentColor: w.accentColorHex,
      pinned: w.pinned,
      siteKey: key,
      glyph: ptiloSiteGlyphForKey(key),
    };

    if (isMulti) multiItems.push(item);
    else singleItems.push(item);
  }

  // Append every missing built-in site template so the switcher matches the full 30+ catalog.
  for (const tpl of BUILT_IN_DIRECT_SITE_TEMPLATES) {
    if (seenKeys.has(tpl.canonicalKey)) continue;
    seenKeys.add(tpl.canonicalKey);
    singleItems.push({
      id: `${DIRECT_SITE_PREFIX}${tpl.canonicalKey}`,
      name: tpl.name,
      iconText: tpl.icon,
      subtitle: tpl.subtitle,
      badgeText: tpl.badgeText,
      accentColor: tpl.accentColorHex,
      pinned: tpl.pinned ?? false,
      siteKey: tpl.canonicalKey,
      glyph: ptiloSiteGlyphForKey(tpl.canonicalKey),
    });
  }

  return [...singleItems, ...multiItems];
}

/**
 * Materializes a virtual `site:<key>` target ID into a real `WorkspaceDefRecord`.
 */
export function materializeDirectSiteWorkspace(targetId: string): WorkspaceDefRecord | null {
  if (!targetId.startsWith(DIRECT_SITE_PREFIX)) return null;
  const key = targetId.slice(DIRECT_SITE_PREFIX.length).trim().toLowerCase();
  const tpl = BUILT_IN_DIRECT_SITE_TEMPLATES.find((t) => t.canonicalKey === key);
  if (!tpl) return null;
  return normalizeWorkspaceRecord({
    id: tpl.id,
    name: tpl.name,
    icon: tpl.icon,
    subtitle: tpl.subtitle,
    providers: [{ providerId: tpl.providerId, instanceId: tpl.instanceId, enabled: true }],
    features: ["GALLERY", "DETAIL", "SEARCH", "COLLECTION", "DOWNLOAD", "HISTORY"],
    navigation: {
      visibleTabNames: [],
      homeTabName:
        tpl.archetype === "messaging"
          ? "CHATS"
          : tpl.archetype === "social"
            ? "FEED"
            : tpl.archetype === "pixiv"
              ? "RECOMMEND"
              : "SEARCH",
    },
    preferences: {
      defaultGalleryScope: "SINGLE",
      defaultSearchInstanceId: tpl.instanceId,
      accentColorArgb: tpl.accentColorArgb,
    },
    builtIn: true,
    pinned: tpl.pinned ?? false,
  });
}
