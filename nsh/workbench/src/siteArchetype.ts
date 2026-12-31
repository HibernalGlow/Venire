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

import {
  CREATOR_ARCHIVE_INSTANCE_IDS,
  DEFAULT_TAB_LABELS,
  globalSpineTabNames,
  PTILO_SITE_ARCHETYPE_LIST,
  PTILO_SITE_ARCHETYPES,
  RUST_ENGINE_BY_SOURCE,
  type ActiveSiteWorkspaceInput,
  type PtiloActiveSiteContext,
  type PtiloSiteArchetype,
  type PtiloSiteArchetypeMeta,
} from "./siteArchetypeMeta";

export {
  globalSpineTabNames,
  PTILO_SITE_ARCHETYPE_LIST,
  PTILO_SITE_ARCHETYPES,
  type ActiveSiteWorkspaceInput,
  type PtiloActiveSiteContext,
  type PtiloSiteArchetype,
  type PtiloSiteArchetypeMeta,
};

export function isPtiloSiteArchetype(raw: unknown): raw is PtiloSiteArchetype {
  return typeof raw === "string" && raw in PTILO_SITE_ARCHETYPES;
}

export function getSiteArchetypeMeta(archetype: PtiloSiteArchetype): PtiloSiteArchetypeMeta {
  return PTILO_SITE_ARCHETYPES[archetype];
}

export function isStandaloneArchetype(archetype: PtiloSiteArchetype): boolean {
  return PTILO_SITE_ARCHETYPES[archetype].isStandaloneSite;
}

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
        upper === "WATCHLATER"
      );
    case "creatorArchive":
      return upper === "FOLLOWING" || upper === "SEARCH" || (allowDiscover && upper === "DISCOVER");
    case "booru":
      return upper === "SEARCH" || (allowDiscover && upper === "DISCOVER");
    case "comic":
      return (
        upper === "RECOMMEND" ||
        upper === "SEARCH" ||
        upper === "WULFPERL" ||
        (allowDiscover && upper === "DISCOVER")
      );
  }
}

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
  return Object.prototype.hasOwnProperty.call(RUST_ENGINE_BY_SOURCE, s)
    ? RUST_ENGINE_BY_SOURCE[s]
    : null;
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
  if (normalized === "rossi" || normalized.startsWith("breeze.")) return "comic";
  if (!normalized || normalized === "pixiv" || normalized === "ptilo") {
    return "pixiv";
  }
  if (CREATOR_ARCHIVE_INSTANCE_IDS.has(normalized)) {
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
    if (wsId === "rossi" || wsId.startsWith("breeze.")) return "comic";
    return "pixiv";
  }
  if (list.some((id) => id.toLowerCase() === "pixiv")) {
    return "pixiv";
  }
  return resolvePtiloSiteArchetypeForInstance(list[0]);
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
