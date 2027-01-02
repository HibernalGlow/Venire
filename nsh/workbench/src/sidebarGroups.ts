import { StateFacade } from "venire-state-nshm";
import type { SidebarGroupsRequest } from "./stateContracts/inputs";
import type { SidebarGroupsView } from "./stateContracts/outputs";
import type { VenireSidebarDestinationSpec } from "../../packages/venire-ui/src/components/sidebar/VenireSidebar";
import type { PtiloSiteArchetype } from "./siteArchetype";
import { classifySidebarRoute } from "./siteSwitchCoordinator";
import { canonicalSiteKeyForWorkspace } from "./directSiteCatalog";
import type { WorkspaceDefRecord } from "./ptiloBackend";

type Entry = Pick<VenireSidebarDestinationSpec, "id" | "group">;

export function sidebarGroupsKey(ws: WorkspaceDefRecord) {
  const site = encodeURIComponent(canonicalSiteKeyForWorkspace(ws)).replaceAll(".", "%2E");
  return "navigation.sidebarGroups." + site;
}

export function defaultSidebarGroup(archetype: PtiloSiteArchetype, entry: Entry) {
  if (archetype === "pixiv") return entry.group;
  const section = classifySidebarRoute(archetype, entry.id);
  if (section === "browse" || (archetype === "creatorArchive" && entry.id === "discover")) return "站点浏览";
  if (section === "spine") return "全局资产";
  return section === "standalone" ? "" : entry.group;
}

export function sidebarDefaults(entries: readonly Entry[]) {
  return Object.fromEntries(entries.map(entry => [entry.id, entry.group]));
}

export function resolveSidebarGroups(request: SidebarGroupsRequest): SidebarGroupsView {
  if (!("sidebarGroups" in StateFacade) || typeof StateFacade.sidebarGroups !== "function") {
    throw Error("unavailable");
  }
  const result = JSON.parse(StateFacade.sidebarGroups(JSON.stringify(request)));
  if (result.error || !Array.isArray(result.groups)) throw Error(result.error || "unavailable");
  return result;
}

// Cache one projection per mounted store. Selection and shape changes do not call Rust again.
export function createSidebarProjection() {
  let lastSaved = "";
  let lastDefaults = "";
  let view: SidebarGroupsView | undefined;
  return (rows: readonly VenireSidebarDestinationSpec[], saved: string, catalog: readonly Entry[] = rows) => {
    if (!saved) return rows;
    const defaults = sidebarDefaults(catalog);
    const signature = JSON.stringify(defaults);
    if (lastSaved !== saved || lastDefaults !== signature) {
      lastSaved = saved;
      lastDefaults = signature;
      try {
        view = resolveSidebarGroups({ defaults, saved });
      } catch {
        view = undefined;
      }
    }
    if (!view) return rows;
    const { members, groups } = view;
    const names = new Map(groups.map(group => [group.id, group.name]));
    return rows.map(row => {
      const groupId = members[row.id];
      if (groupId === undefined) return row;
      return { ...row, groupId, group: names.get(groupId) ?? "" };
    });
  };
}
