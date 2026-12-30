/**
 * Pure types and metadata constant tables for Ptilo site archetypes.
 * Split from `siteArchetype.ts` to keep both modules concise and maintainable.
 *
 * Pure TypeScript: zero DOM, zero `node:*`, zero reactive signal dependencies.
 */

export type PtiloSiteArchetype =
  | "pixiv"
  | "creatorArchive"
  | "booru"
  | "comic"
  | "messaging"
  | "social";

export interface PtiloSiteArchetypeMeta {
  readonly archetype: PtiloSiteArchetype;
  readonly id: string;
  readonly categoryId: string;
  readonly label: string;
  readonly shortBadge: string;
  readonly subtitle: string;
  readonly defaultHomeTabName: string;
  readonly isStandaloneSite: boolean;
}

export const PTILO_SITE_ARCHETYPES: Readonly<Record<PtiloSiteArchetype, PtiloSiteArchetypeMeta>> = {
  pixiv: {
    archetype: "pixiv",
    id: "pixiv",
    categoryId: "pixiv",
    label: "Pixiv 原型",
    shortBadge: "Pixiv",
    subtitle: "社交算法流",
    defaultHomeTabName: "RECOMMEND",
    isStandaloneSite: false,
  },
  creatorArchive: {
    archetype: "creatorArchive",
    id: "creator_archive",
    categoryId: "creator_archive",
    label: "创作者归档",
    shortBadge: "归档",
    subtitle: "创作者目录 · 关注 · 投稿",
    defaultHomeTabName: "SEARCH",
    isStandaloneSite: false,
  },
  booru: {
    archetype: "booru",
    id: "booru",
    categoryId: "booru",
    label: "Booru 原型",
    shortBadge: "Booru",
    subtitle: "标签帖子流",
    defaultHomeTabName: "SEARCH",
    isStandaloneSite: false,
  },
  comic: {
    archetype: "comic",
    id: "comic",
    categoryId: "comic",
    label: "漫画插件",
    shortBadge: "Breeze",
    subtitle: "Rossi · Breeze 漫画插件",
    defaultHomeTabName: "RECOMMEND",
    isStandaloneSite: false,
  },
  messaging: {
    archetype: "messaging",
    id: "messaging",
    categoryId: "social",
    label: "Telegram",
    shortBadge: "社交",
    subtitle: "",
    defaultHomeTabName: "CHATS",
    isStandaloneSite: true,
  },
  social: {
    archetype: "social",
    id: "social",
    categoryId: "social",
    label: "X",
    shortBadge: "社交",
    subtitle: "",
    defaultHomeTabName: "FEED",
    isStandaloneSite: true,
  },
};

export const PTILO_SITE_ARCHETYPE_LIST: readonly PtiloSiteArchetype[] = [
  "pixiv",
  "creatorArchive",
  "booru",
  "comic",
  "messaging",
  "social",
];

/** Global asset & tool spine tabs (shared across non-standalone sites). */
export const globalSpineTabNames: ReadonlySet<string> = new Set([
  "LIBRARY",
  "QUICKREVIEW",
  "STATS",
  "ME",
  "DOWNLOADS",
  "SETTINGS",
  "BROWSER",
]);

export const DEFAULT_TAB_LABELS: Readonly<Record<string, string>> = {
  recommend: "推荐",
  discover: "发现",
  ranking: "榜单",
  following: "动态",
  search: "搜索",
  library: "收藏",
  keep: "留存",
  watchlater: "收件",
  quickreview: "回顾",
  stats: "数据",
  me: "我的",
  downloads: "下载",
  settings: "设置",
  browser: "浏览器",
  wulfperl: "Wulfperl",
  chats: "会话",
  feed: "动态",
};

/**
 * Lookup table mapping external site source/instance IDs to
 * `ptilo-engine::external_sites::ExternalSiteEngine`.
 */
export const RUST_ENGINE_BY_SOURCE: Readonly<Record<string, string>> = {
  danbooru: "danbooru",
  "booru.danbooru": "danbooru",
  aibooru: "danbooru",
  "booru.aibooru": "danbooru",
  yandere: "moebooru",
  "booru.yandere": "moebooru",
  konachan: "moebooru",
  "booru.konachan": "moebooru",
  konachan_com: "moebooru",
  "booru.konachan_com": "moebooru",
  moebooru: "moebooru",
  gelbooru: "gelbooru",
  "booru.gelbooru": "gelbooru",
  safebooru: "gelbooru",
  "booru.safebooru": "gelbooru",
  rule34: "gelbooru",
  "booru.rule34": "gelbooru",
  realbooru: "gelbooru",
  "booru.realbooru": "gelbooru",
  tbib: "gelbooru",
  "booru.tbib": "gelbooru",
  e621: "e621",
  e926: "e621",
  "booru.e621": "e621",
  wallhaven: "wallhaven",
  "booru.wallhaven": "wallhaven",
  anime_pictures: "anime_pictures",
  "anime-pictures": "anime_pictures",
  "booru.anime_pictures": "anime_pictures",
  pawchive: "pawchive",
  pawarchive: "pawchive",
  "prisma.pawchive": "pawchive",
  kemono: "creator_archive",
  "prisma.kemono": "creator_archive",
  coomer: "creator_archive",
  "prisma.coomer": "creator_archive",
  creator_archive: "creator_archive",
  zerochan: "zerochan",
  "booru.zerochan": "zerochan",
  sankaku: "sankaku",
  "booru.sankaku": "sankaku",
  philomena: "philomena",
  "booru.philomena": "philomena",
  derpibooru: "philomena",
  "booru.derpibooru": "philomena",
  furbooru: "philomena",
  szurubooru: "szurubooru",
  "booru.szurubooru": "szurubooru",
  hydrus: "hydrus",
  "booru.hydrus": "hydrus",
  shimmie2: "shimmie2",
  shimmie: "shimmie2",
  "booru.shimmie2": "shimmie2",
  eshuushuu: "eshuushuu",
  "e-shuushuu": "eshuushuu",
  e_shuushuu: "eshuushuu",
  "booru.eshuushuu": "eshuushuu",
  nozomi: "nozomi",
  "booru.nozomi": "nozomi",
  hybooru: "hybooru",
  "booru.hybooru": "hybooru",
  rule34us: "rule34us",
  rule34_us: "rule34us",
  "booru.rule34us": "rule34us",
  "booru.rule34_us": "rule34us",
  paheal: "paheal",
  rule34_paheal: "paheal",
  "booru.paheal": "paheal",
  "booru.rule34_paheal": "paheal",
  arena: "arena",
  "are.na": "arena",
  are_na: "arena",
  "booru.arena": "arena",
  "prisma.arena": "arena",
  fapello: "fapello",
  "booru.fapello": "fapello",
  "prisma.fapello": "fapello",
};

/** Instance IDs classified under the `creatorArchive` archetype. */
export const CREATOR_ARCHIVE_INSTANCE_IDS: ReadonlySet<string> = new Set([
  "pawchive",
  "pawarchive",
  "prisma.pawchive",
  "kemono",
  "prisma.kemono",
  "coomer",
  "prisma.coomer",
  "fapello",
  "booru.fapello",
  "prisma.fapello",
  "creator_archive",
]);

export interface ActiveSiteWorkspaceInput {
  readonly id: string;
  readonly name: string;
  readonly subtitle?: string;
  readonly providers?: ReadonlyArray<{
    readonly providerId?: string;
    readonly instanceId?: string;
    readonly enabled?: boolean;
  }>;
  readonly defaultSearchInstanceId?: string;
  readonly accentColorHex?: string;
  readonly archetype?: PtiloSiteArchetype;
  readonly isStandaloneSite?: boolean;
}

export interface PtiloActiveSiteContext {
  readonly workspaceId: string;
  readonly sourceId: string;
  readonly canonicalKey: string;
  readonly shortSourceKey: string;
  readonly engine: string;
  readonly displayName: string;
  readonly subtitle: string;
  readonly baseUrl: string;
  readonly archetype: PtiloSiteArchetype;
  readonly accentColorHex: string;
  readonly defaultHomeTabName: string;
  readonly isMultiSource: boolean;
  readonly isStandaloneSite: boolean;
  readonly isPixiv: boolean;
  readonly isExternal: boolean;
  readonly isCreatorArchive: boolean;
  readonly isBooru: boolean;
  readonly isComic: boolean;
  readonly matchesSourceId: (rawSourceId: string | null | undefined) => boolean;
  readonly matchesArtistId: (artistId: string) => boolean;
  readonly matchesKeepKey: (keepKey: string) => boolean;
}
