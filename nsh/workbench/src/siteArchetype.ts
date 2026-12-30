/**
 * Single source of truth for Ptilo site archetypes, canonical site keys,
 * Rust external engine resolution, tab gating/labeling, and active site context.
 *
 * 1:1 port of Flutter's:
 * - `vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart`
 * - `vendor/ptilo/flutter/lib/workspace/ptilo_external_engine_resolver.dart`
 * - `vendor/ptilo/flutter/lib/shell/ptilo_active_site_scope.dart`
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

export function isPtiloSiteArchetype(raw: unknown): raw is PtiloSiteArchetype {
  return typeof raw === "string" && raw in PTILO_SITE_ARCHETYPES;
}

export function getSiteArchetypeMeta(archetype: PtiloSiteArchetype): PtiloSiteArchetypeMeta {
  return PTILO_SITE_ARCHETYPES[archetype];
}

export function isStandaloneArchetype(archetype: PtiloSiteArchetype): boolean {
  return PTILO_SITE_ARCHETYPES[archetype].isStandaloneSite;
}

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

export function isGlobalSpineTabName(tabName: string): boolean {
  return globalSpineTabNames.has(tabName.trim().toUpperCase());
}

/**
 * Declarative per-archetype tab gating.
 * - Non-standalone sites always allow global spine tabs.
 * - Standalone sites (`messaging`, `social`) ONLY allow their own home tab (`CHATS` / `FEED`).
 * - Standalone-only tabs (`CHATS`, `FEED`) are never allowed on non-standalone sites.
 */
export function allowsTabName(
  archetype: PtiloSiteArchetype,
  tabName: string,
  options?: { readonly allowDiscoverForLegacy?: boolean },
): boolean {
  const upper = tabName.trim().toUpperCase();
  if (!upper) return false;
  if (upper === "CHATS") return archetype === "messaging";
  if (upper === "FEED") return archetype === "social";

  const meta = PTILO_SITE_ARCHETYPES[archetype];
  if (!meta.isStandaloneSite && globalSpineTabNames.has(upper)) {
    return true;
  }

  const allowDiscover = options?.allowDiscoverForLegacy === true;
  switch (archetype) {
    case "messaging":
      return upper === meta.defaultHomeTabName;
    case "social":
      return upper === meta.defaultHomeTabName;
    case "pixiv":
      return (
        upper === "RECOMMEND" ||
        upper === "DISCOVER" ||
        upper === "RANKING" ||
        upper === "FOLLOWING" ||
        upper === "SEARCH" ||
        upper === "KEEP" ||
        upper === "WATCHLATER" ||
        upper === "WULFPERL"
      );
    case "creatorArchive":
      return upper === "FOLLOWING" || upper === "SEARCH" || (allowDiscover && upper === "DISCOVER");
    case "booru":
      return upper === "SEARCH" || (allowDiscover && upper === "DISCOVER");
    case "comic":
      return upper === "RECOMMEND" || upper === "SEARCH" || (allowDiscover && upper === "DISCOVER");
  }
}

const DEFAULT_TAB_LABELS: Readonly<Record<string, string>> = {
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

/** Contextual navigation tab label per archetype (Pixiv stays 100% original). */
export function tabLabel(
  archetype: PtiloSiteArchetype,
  tabId: string,
  defaultLabel?: string,
): string {
  const lower = tabId.trim().toLowerCase();
  if (archetype === "creatorArchive" && lower === "following") {
    return "关注创作者";
  }
  if (
    (archetype === "creatorArchive" || archetype === "booru" || archetype === "comic") &&
    lower === "search"
  ) {
    return "搜索";
  }
  if (archetype === "messaging" && lower === "chats") {
    return defaultLabel ?? "会话";
  }
  if (archetype === "social" && lower === "feed") {
    return defaultLabel ?? "动态";
  }
  return defaultLabel ?? DEFAULT_TAB_LABELS[lower] ?? tabId;
}

/** Whether a tab belongs to the upper "site browse" sidebar section for this archetype. */
export function isSiteBrowseTab(archetype: PtiloSiteArchetype, tabId: string): boolean {
  const upper = tabId.trim().toUpperCase();
  switch (archetype) {
    case "messaging":
    case "social":
      return false;
    case "pixiv":
      return (
        upper === "RECOMMEND" ||
        upper === "DISCOVER" ||
        upper === "RANKING" ||
        upper === "FOLLOWING" ||
        upper === "SEARCH"
      );
    case "creatorArchive":
      return upper === "FOLLOWING" || upper === "SEARCH";
    case "booru":
      return upper === "SEARCH" || upper === "DISCOVER";
    case "comic":
      return upper === "RECOMMEND" || upper === "SEARCH";
  }
}

/**
 * Maps an external site source/instance ID to `ptilo-engine::external_sites::ExternalSiteEngine`.
 * Returns `null` for non-Booru/CreatorArchive sources (e.g., Pixiv, Telegram, X, Breeze comics).
 */
export function ptiloResolveRustEngineForSource(sourceId: string): string | null {
  const s = sourceId.trim().toLowerCase();
  switch (s) {
    case "danbooru":
    case "booru.danbooru":
    case "aibooru":
    case "booru.aibooru":
      return "danbooru";
    case "yandere":
    case "booru.yandere":
    case "konachan":
    case "booru.konachan":
    case "konachan_com":
    case "booru.konachan_com":
    case "moebooru":
      return "moebooru";
    case "gelbooru":
    case "booru.gelbooru":
    case "safebooru":
    case "booru.safebooru":
    case "rule34":
    case "booru.rule34":
    case "realbooru":
    case "booru.realbooru":
    case "tbib":
    case "booru.tbib":
      return "gelbooru";
    case "e621":
    case "e926":
    case "booru.e621":
      return "e621";
    case "wallhaven":
    case "booru.wallhaven":
      return "wallhaven";
    case "anime_pictures":
    case "anime-pictures":
    case "booru.anime_pictures":
      return "anime_pictures";
    case "pawchive":
    case "pawarchive":
    case "prisma.pawchive":
      return "pawchive";
    case "kemono":
    case "prisma.kemono":
    case "coomer":
    case "prisma.coomer":
    case "creator_archive":
      return "creator_archive";
    case "zerochan":
    case "booru.zerochan":
      return "zerochan";
    case "sankaku":
    case "booru.sankaku":
      return "sankaku";
    case "philomena":
    case "booru.philomena":
    case "derpibooru":
    case "booru.derpibooru":
    case "furbooru":
      return "philomena";
    case "szurubooru":
    case "booru.szurubooru":
      return "szurubooru";
    case "hydrus":
    case "booru.hydrus":
      return "hydrus";
    case "shimmie2":
    case "shimmie":
    case "booru.shimmie2":
      return "shimmie2";
    case "eshuushuu":
    case "e-shuushuu":
    case "e_shuushuu":
    case "booru.eshuushuu":
      return "eshuushuu";
    case "nozomi":
    case "booru.nozomi":
      return "nozomi";
    case "hybooru":
    case "booru.hybooru":
      return "hybooru";
    case "rule34us":
    case "rule34_us":
    case "booru.rule34us":
    case "booru.rule34_us":
      return "rule34us";
    case "paheal":
    case "rule34_paheal":
    case "booru.paheal":
    case "booru.rule34_paheal":
      return "paheal";
    case "arena":
    case "are.na":
    case "are_na":
    case "booru.arena":
    case "prisma.arena":
      return "arena";
    case "fapello":
    case "booru.fapello":
    case "prisma.fapello":
      return "fapello";
    default:
      return null;
  }
}

/** Canonical site key shared by workspace directory and site-level settings. */
export function ptiloCanonicalSiteKey(raw: string | null | undefined): string {
  let sourceId = (raw ?? "").trim().toLowerCase();
  if (!sourceId || sourceId === "ptilo" || sourceId === "pixiv") {
    return "pixiv";
  }
  if (sourceId.startsWith("booru.")) {
    sourceId = sourceId.slice("booru.".length);
  }
  if (sourceId.startsWith("prisma.")) {
    sourceId = sourceId.slice("prisma.".length);
  }
  if (sourceId === "danbooru_v2") return "danbooru";
  if (sourceId === "gelbooru_dapi" || sourceId === "gelbooru_v02") return "gelbooru";
  if (sourceId === "pawarchive") return "pawchive";
  return sourceId;
}

/** Infers the `PtiloSiteArchetype` for a single source/instance ID. */
export function resolvePtiloSiteArchetypeForInstance(instanceId: string): PtiloSiteArchetype {
  const normalized = instanceId.trim().toLowerCase();
  if (normalized === "telegram") return "messaging";
  if (normalized === "x") return "social";
  if (normalized.startsWith("breeze.")) return "comic";
  if (!normalized || normalized === "pixiv" || normalized === "ptilo") {
    return "pixiv";
  }
  if (
    normalized === "pawchive" ||
    normalized === "pawarchive" ||
    normalized === "prisma.pawchive" ||
    normalized === "kemono" ||
    normalized === "prisma.kemono" ||
    normalized === "coomer" ||
    normalized === "prisma.coomer" ||
    normalized === "fapello" ||
    normalized === "booru.fapello" ||
    normalized === "prisma.fapello" ||
    normalized === "creator_archive"
  ) {
    return "creatorArchive";
  }
  return "booru";
}

/**
 * Resolves the dominant `PtiloSiteArchetype` from a workspace's enabled instance IDs
 * (falling back to `workspaceId` when standalone sites have empty provider lists).
 */
export function resolvePtiloSiteArchetypeFromInstances(
  enabledInstanceIds: readonly string[],
  workspaceId?: string,
): PtiloSiteArchetype {
  const list = enabledInstanceIds.map((id) => id.trim()).filter(Boolean);
  if (list.length === 0) {
    const wsId = (workspaceId ?? "").trim().toLowerCase();
    if (wsId === "telegram") return "messaging";
    if (wsId === "x") return "social";
    if (wsId.startsWith("breeze.")) return "comic";
    return "pixiv";
  }
  if (list.some((id) => id.toLowerCase() === "pixiv")) {
    return "pixiv";
  }
  return resolvePtiloSiteArchetypeForInstance(list[0]);
}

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

function buildActiveSiteContext(params: {
  workspaceId: string;
  sourceId: string;
  engine: string;
  displayName: string;
  subtitle: string;
  baseUrl: string;
  archetype: PtiloSiteArchetype;
  accentColorHex: string;
  isMultiSource: boolean;
}): PtiloActiveSiteContext {
  const {
    workspaceId,
    sourceId,
    engine,
    displayName,
    subtitle,
    baseUrl,
    archetype,
    accentColorHex,
    isMultiSource,
  } = params;
  const meta = PTILO_SITE_ARCHETYPES[archetype];
  const isStandaloneSite = meta.isStandaloneSite;
  const isPixiv = archetype === "pixiv" && !isMultiSource;
  const isCreatorArchive = archetype === "creatorArchive";
  const isBooru = archetype === "booru";
  const isComic = archetype === "comic";
  const isExternal = !isMultiSource && (isCreatorArchive || isBooru);
  const canonicalKey = ptiloCanonicalSiteKey(sourceId);
  const shortSourceKey = canonicalKey;

  const matchesSourceId = (rawSourceId: string | null | undefined): boolean => {
    if (isMultiSource) return true;
    const incoming = ptiloCanonicalSiteKey(rawSourceId);
    if (isPixiv) {
      return incoming === "pixiv" || incoming.length === 0;
    }
    const selfEngine = engine.trim().toLowerCase();
    if (incoming === shortSourceKey) return true;
    if (selfEngine.length > 0 && incoming === selfEngine) return true;
    const incomingEngine = ptiloResolveRustEngineForSource((rawSourceId ?? "").trim())?.toLowerCase();
    if (
      incomingEngine &&
      selfEngine.length > 0 &&
      incomingEngine === selfEngine &&
      (incoming === shortSourceKey || incoming === selfEngine)
    ) {
      return true;
    }
    return false;
  };

  const matchesArtistId = (artistId: string): boolean => {
    const trimmed = artistId.trim();
    if (!trimmed) return false;
    if (isMultiSource) return true;
    if (isPixiv) {
      return !trimmed.toLowerCase().startsWith("booru:");
    }
    if (!trimmed.toLowerCase().startsWith("booru:")) return false;
    const stripped = trimmed.slice("booru:".length);
    const firstSegment = stripped.split(":")[0]?.trim() ?? "";
    return matchesSourceId(firstSegment);
  };

  const matchesKeepKey = (keepKey: string): boolean => {
    if (isMultiSource) return true;
    const idx = keepKey.indexOf(":");
    if (idx <= 0) return isPixiv;
    return matchesSourceId(keepKey.slice(0, idx));
  };

  return {
    workspaceId,
    sourceId,
    canonicalKey,
    shortSourceKey,
    engine,
    displayName,
    subtitle,
    baseUrl,
    archetype,
    accentColorHex,
    defaultHomeTabName: meta.defaultHomeTabName,
    isMultiSource,
    isStandaloneSite,
    isPixiv,
    isExternal,
    isCreatorArchive,
    isBooru,
    isComic,
    matchesSourceId,
    matchesArtistId,
    matchesKeepKey,
  };
}

/**
 * Resolves the unified `PtiloActiveSiteContext` from the currently active workspace.
 */
export function resolveActiveSiteContext(
  workspace: ActiveSiteWorkspaceInput | null | undefined,
): PtiloActiveSiteContext {
  if (!workspace) {
    return buildActiveSiteContext({
      workspaceId: "ptilo",
      sourceId: "pixiv",
      engine: "pixiv",
      displayName: "Pixiv",
      subtitle: "Pixiv 独立空间",
      baseUrl: "https://www.pixiv.net",
      archetype: "pixiv",
      accentColorHex: "#3186FF",
      isMultiSource: false,
    });
  }

  const enabledInstances = (workspace.providers ?? [])
    .filter((p) => p.enabled !== false)
    .map((p) => String(p.instanceId ?? p.providerId ?? "").trim())
    .filter(Boolean);

  const archetype: PtiloSiteArchetype =
    workspace.archetype && isPtiloSiteArchetype(workspace.archetype)
      ? workspace.archetype
      : resolvePtiloSiteArchetypeFromInstances(enabledInstances, workspace.id);
  const meta = PTILO_SITE_ARCHETYPES[archetype];
  const accentColorHex = workspace.accentColorHex || "#3186FF";

  if (workspace.isStandaloneSite || meta.isStandaloneSite) {
    return buildActiveSiteContext({
      workspaceId: workspace.id,
      sourceId: workspace.id,
      engine: workspace.id,
      displayName: workspace.name || meta.label,
      subtitle: workspace.subtitle ?? "",
      baseUrl: "",
      archetype,
      accentColorHex,
      isMultiSource: false,
    });
  }

  const isMultiSource = enabledInstances.length > 1;
  const rawSourceId =
    workspace.defaultSearchInstanceId?.trim() ||
    enabledInstances[0] ||
    (workspace.id === "ptilo" ? "pixiv" : workspace.id);

  if (archetype === "pixiv" && !isMultiSource) {
    return buildActiveSiteContext({
      workspaceId: workspace.id,
      sourceId: "pixiv",
      engine: "pixiv",
      displayName: workspace.name.trim() || "Pixiv",
      subtitle: workspace.subtitle?.trim() || meta.subtitle,
      baseUrl: "https://www.pixiv.net",
      archetype: "pixiv",
      accentColorHex,
      isMultiSource: false,
    });
  }

  const engine = ptiloResolveRustEngineForSource(rawSourceId) ?? ptiloCanonicalSiteKey(rawSourceId);
  return buildActiveSiteContext({
    workspaceId: workspace.id,
    sourceId: rawSourceId,
    engine,
    displayName: workspace.name.trim() || rawSourceId,
    subtitle: workspace.subtitle?.trim() || meta.subtitle,
    baseUrl: "",
    archetype,
    accentColorHex,
    isMultiSource,
  });
}
