// Standalone X workspace navigation contract mirroring quillContract.ts and rossiContract.ts.
// Keeps outer VenireSidebar IDs (`x:*`) isolated from Pixiv/Rossi/Telegram tab IDs.

import {
  buildXSidebarDestinations as buildRawXSidebarDestinations,
  type PtiloXSectionId,
} from "../../packages/venire-ui/src/components/x/ptilo_x_page";
import { defaultNavLayersForId } from "./defaultNavLayers";
import type { VenireSidebarDestinationSpec } from "../../packages/venire-ui/src/components/sidebar/VenireSidebar";

export const X_WORKSPACE_ID = "x";
export const X_NAV_PREFIX = "x:";
export const X_DEFAULT_TAB = "x:home";

export function isXWorkspaceId(workspaceId: string | null | undefined): boolean {
  const normalized = (workspaceId ?? "").trim().toLowerCase();
  return normalized === "x" || normalized === "twitter";
}

export function isXNavId(navId: string | null | undefined): boolean {
  return (navId ?? "").trim().startsWith(X_NAV_PREFIX);
}

export function resolveXSection(navId: string | null | undefined): PtiloXSectionId {
  const raw = (navId ?? "").trim();
  const key = raw.startsWith(X_NAV_PREFIX) ? raw.slice(X_NAV_PREFIX.length) : raw;
  switch (key) {
    case "following":
    case "search":
    case "notifications":
    case "lists":
    case "dm":
    case "account":
    case "settings":
      return key;
    default:
      return "home";
  }
}

export function buildXSidebarDestinations(options?: {
  readonly notificationsUnread?: number;
  readonly dmUnread?: number;
}): readonly VenireSidebarDestinationSpec[] {
  return buildRawXSidebarDestinations({
    notificationsUnread: options?.notificationsUnread,
    dmUnread: options?.dmUnread,
    includeSettings: true,
  }).map((dest) => {
    const id = `${X_NAV_PREFIX}${dest.id}`;
    return {
      ...dest,
      id,
      layers: dest.layers ?? defaultNavLayersForId(id),
    };
  });
}

export function buildXMobileDockTabs(): readonly import("../../packages/venire-ui/src/components/mobile/VenireEnergyFloatingDock").VenireMobileDockDestination[] {
  return buildXSidebarDestinations().slice(0, 4).map(tab => ({
    ...tab, family: tab.family === "teal" ? "green" : tab.family === "amber" ? "yellow"
      : tab.family === "cyan" ? "blue" : tab.family,
  }));
}
