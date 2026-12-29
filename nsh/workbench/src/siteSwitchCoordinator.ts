/**
 * Pure, side-effect-free coordinator for switching between Ptilo sites/archetypes.
 *
 * Resolves canonical site keys, default home routes, allowed/grouped sidebar routes,
 * contextual tab labels, and fallback routes when the current route is unsupported
 * by the target site.
 *
 * Zero DOM, zero `node:*`, zero reactive signals, zero mutations.
 */

import {
  type PtiloSiteArchetype,
  allowsTabName,
  getSiteArchetypeMeta,
  isGlobalSpineTabName,
  isPtiloSiteArchetype,
  isSiteBrowseTab,
  isStandaloneArchetype,
  ptiloCanonicalSiteKey,
  resolvePtiloSiteArchetypeForInstance,
  tabLabel,
} from "./siteArchetype";

export interface SiteSwitchTarget {
  readonly siteKey?: string | null;
  readonly archetype?: PtiloSiteArchetype | null;
}

export interface ResolvedSiteIdentity {
  readonly siteKey: string;
  readonly archetype: PtiloSiteArchetype;
  readonly isStandalone: boolean;
}

export interface SidebarRouteItem {
  readonly id: string;
  readonly label?: string;
}

export type SidebarSectionKind = "browse" | "spine" | "standalone" | "other";

export interface SidebarSectionGroup<T extends SidebarRouteItem> {
  readonly kind: SidebarSectionKind;
  readonly items: readonly T[];
}

export interface SiteSwitchFilterOptions {
  /** Legacy compatibility flag forwarded to `allowsTabName`. */
  readonly allowDiscoverForLegacy?: boolean;
  /** Whether to retain global spine routes for non-standalone sites (default `true`). */
  readonly includeSpine?: boolean;
}

export interface SiteSwitchResolution {
  readonly siteKey: string;
  readonly archetype: PtiloSiteArchetype;
  readonly defaultRoute: string;
  readonly activeRoute: string;
  readonly didFallback: boolean;
  readonly isStandalone: boolean;
}

/** Normalizes a route ID to trimmed lowercase for consistent comparisons. */
export function normalizeRouteId(raw: string | null | undefined): string {
  return (raw ?? "").trim().toLowerCase();
}

/**
 * Resolves the canonical `siteKey` and `PtiloSiteArchetype` from a switch target.
 * Explicit valid `archetype` takes precedence over inference from `siteKey`.
 */
export function resolveSiteIdentity(target: SiteSwitchTarget): ResolvedSiteIdentity {
  const siteKey = ptiloCanonicalSiteKey(target.siteKey);
  const archetype = isPtiloSiteArchetype(target.archetype)
    ? target.archetype
    : resolvePtiloSiteArchetypeForInstance(siteKey);
  return {
    siteKey,
    archetype,
    isStandalone: isStandaloneArchetype(archetype),
  };
}

/** Returns the lowercase default home route for an archetype. */
export function resolveDefaultRouteForArchetype(archetype: PtiloSiteArchetype): string {
  return getSiteArchetypeMeta(archetype).defaultHomeTabName.toLowerCase();
}

/** Returns the lowercase default home route for a site key / archetype target. */
export function resolveDefaultRouteForSite(target: SiteSwitchTarget): string {
  const { archetype } = resolveSiteIdentity(target);
  return resolveDefaultRouteForArchetype(archetype);
}

/** Checks whether `routeId` is permitted for the given site target. */
export function isRouteAllowedForSite(
  target: SiteSwitchTarget,
  routeId: string,
  options?: Pick<SiteSwitchFilterOptions, "allowDiscoverForLegacy">,
): boolean {
  const { archetype } = resolveSiteIdentity(target);
  return allowsTabName(archetype, routeId, {
    allowDiscoverForLegacy: options?.allowDiscoverForLegacy,
  });
}

/**
 * Resolves the active route after switching to `target`:
 * keeps `currentRoute` (normalized) if allowed by the target archetype,
 * otherwise falls back to the target's default home route.
 */
export function resolveFallbackRoute(
  target: SiteSwitchTarget,
  currentRoute: string | null | undefined,
  options?: Pick<SiteSwitchFilterOptions, "allowDiscoverForLegacy">,
): string {
  const { archetype } = resolveSiteIdentity(target);
  const normalized = normalizeRouteId(currentRoute);
  if (
    normalized &&
    allowsTabName(archetype, normalized, {
      allowDiscoverForLegacy: options?.allowDiscoverForLegacy,
    })
  ) {
    return normalized;
  }
  return resolveDefaultRouteForArchetype(archetype);
}

/** Classifies a route ID into its sidebar section kind for an archetype. */
export function classifySidebarRoute(
  archetype: PtiloSiteArchetype,
  routeId: string,
): SidebarSectionKind {
  const normalized = normalizeRouteId(routeId);
  if (!normalized) return "other";
  if (isStandaloneArchetype(archetype)) {
    return normalized === resolveDefaultRouteForArchetype(archetype) ? "standalone" : "other";
  }
  if (isSiteBrowseTab(archetype, normalized)) return "browse";
  if (isGlobalSpineTabName(normalized)) return "spine";
  return "other";
}

/** Filters sidebar route items to only those allowed for the target site. */
export function filterSidebarRoutesForSite<T extends SidebarRouteItem>(
  target: SiteSwitchTarget,
  items: readonly T[],
  options?: SiteSwitchFilterOptions,
): readonly T[] {
  const { archetype, isStandalone } = resolveSiteIdentity(target);
  const includeSpine = options?.includeSpine !== false;
  const allowDiscoverForLegacy = options?.allowDiscoverForLegacy;

  return items.filter((item) => {
    if (!allowsTabName(archetype, item.id, { allowDiscoverForLegacy })) {
      return false;
    }
    if (!isStandalone && !includeSpine && isGlobalSpineTabName(item.id)) {
      return false;
    }
    return true;
  });
}

/**
 * Filters and groups sidebar route items into ordered non-empty sections
 * (`standalone` for standalone sites; `browse`, `spine`, `other` otherwise).
 */
export function groupSidebarRoutesForSite<T extends SidebarRouteItem>(
  target: SiteSwitchTarget,
  items: readonly T[],
  options?: SiteSwitchFilterOptions,
): readonly SidebarSectionGroup<T>[] {
  const { archetype, isStandalone } = resolveSiteIdentity(target);
  const allowed = filterSidebarRoutesForSite(target, items, options);

  const buckets = new Map<SidebarSectionKind, T[]>();
  for (const item of allowed) {
    const kind = classifySidebarRoute(archetype, item.id);
    const list = buckets.get(kind);
    if (list) {
      list.push(item);
    } else {
      buckets.set(kind, [item]);
    }
  }

  const order: readonly SidebarSectionKind[] = isStandalone
    ? ["standalone", "other"]
    : ["browse", "spine", "other"];

  const groups: SidebarSectionGroup<T>[] = [];
  for (const kind of order) {
    const groupItems = buckets.get(kind);
    if (groupItems && groupItems.length > 0) {
      groups.push({ kind, items: groupItems });
    }
  }
  return groups;
}

/** Resolves the contextual sidebar label for a route on the target site. */
export function resolveSidebarRouteLabel(
  target: SiteSwitchTarget,
  routeId: string,
  defaultLabel?: string,
): string {
  const { archetype } = resolveSiteIdentity(target);
  return tabLabel(archetype, routeId, defaultLabel);
}

/**
 * One-shot coordination result when switching to `target` from `currentRoute`.
 */
export function coordinateSiteSwitch(
  target: SiteSwitchTarget,
  currentRoute: string | null | undefined,
  options?: Pick<SiteSwitchFilterOptions, "allowDiscoverForLegacy">,
): SiteSwitchResolution {
  const identity = resolveSiteIdentity(target);
  const defaultRoute = resolveDefaultRouteForArchetype(identity.archetype);
  const normalizedCurrent = normalizeRouteId(currentRoute);
  const activeRoute = resolveFallbackRoute(target, normalizedCurrent, options);
  const didFallback = activeRoute !== normalizedCurrent;

  return {
    siteKey: identity.siteKey,
    archetype: identity.archetype,
    defaultRoute,
    activeRoute,
    didFallback,
    isStandalone: identity.isStandalone,
  };
}
