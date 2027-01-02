/**
 * Unified contract for the single built-in `Rossi` aggregator comic workspace.
 *
 * Follows the exact architectural pattern of `quillContract.ts`:
 * - Single workspace ID (`ROSSI_WORKSPACE_ID = "rossi"`) — individual `breeze.*`
 *   plugins are NEVER pinned as separate workspaces (User Decision #2).
 * - Discovery opens independent pages from the plugin home (NSH-115).
 * - Plugins management is cleanly separated (`rossi:plugins`).
 * - Updates (`rossi:updates`) remains an independent sidebar entry.
 *
 * Pure TypeScript: zero DOM, zero `node:*`, zero reactive signals.
 */

import { defaultNavLayersForId } from "./defaultNavLayers";
import type { VenireMobileDockDestination } from "../../packages/venire-ui/src/components/mobile";
import type { VenireSidebarDestinationSpec } from "../../packages/venire-ui/src/components/sidebar/VenireSidebar";

export const ROSSI_WORKSPACE_ID = "rossi";
export const ROSSI_NAV_PREFIX = "rossi:";
export const ROSSI_DEFAULT_TAB = "rossi:discover";

export type RossiNavTabId =
  | "rossi:discover"
  | "rossi:search"
  | "rossi:updates"
  | "rossi:bookshelf"
  | "rossi:plugins";

export function isRossiWorkspaceId(workspaceId: string | null | undefined): boolean {
  return (workspaceId ?? "").trim().toLowerCase() === ROSSI_WORKSPACE_ID;
}

export function isRossiNavId(navId: string | null | undefined): boolean {
  return (navId ?? "").trim().startsWith(ROSSI_NAV_PREFIX);
}

/**
 * Returns true for legacy per-plugin `breeze.*` workspace IDs that are hidden
 * in favor of the single `rossi` aggregator hub (User Decision #2).
 */
export function isHiddenLegacyBreezeWorkspace(workspaceId: string | null | undefined): boolean {
  return (workspaceId ?? "").trim().toLowerCase().startsWith("breeze.");
}

/**
 * Desktop `VenireSidebar` destinations when `rossi` is active (3 groups, 7-8 items).
 */
export function buildRossiSidebarDestinations(
  includeWulfperl = true,
): readonly VenireSidebarDestinationSpec[] {
  const list: VenireSidebarDestinationSpec[] = [
    { id: "rossi:discover", label: "发现", glyph: "apps", group: "漫画浏览", family: "red" },
    { id: "rossi:search", label: "搜索", glyph: "search", group: "漫画浏览", family: "yellow" },
    { id: "rossi:updates", label: "追更", glyph: "clock", group: "漫画浏览", family: "cyan" },
    { id: "rossi:bookshelf", label: "书架", glyph: "bookmark", group: "书架资产", family: "violet" },
  ];
  if (includeWulfperl) {
    list.push({ id: "wulfperl", label: "Skwir", glyph: "folder", group: "书架资产", family: "green" });
  }
  list.push(
    { id: "rossi:plugins", label: "插件", glyph: "layers", group: "插件与工具", family: "blue" },
    { id: "downloads", label: "下载", glyph: "download", group: "插件与工具", family: "green" },
    { id: "settings", label: "设置", glyph: "settings", group: "插件与工具", family: "blue" },
  );
  return list.map((item) => ({ ...item, layers: item.layers ?? defaultNavLayersForId(item.id) }));
}

/**
 * Mobile `VenireEnergyFloatingDock` tabs (5 slots) when `rossi` is active.
 * When `includeWulfperl` is enabled (desktop narrow/portrait mode), replaces the
 * `rossi:plugins` slot with `wulfperl` (`Skwir`) while keeping Plugins reachable
 * from Discover & Bookshelf headers within the 5-slot dock budget.
 */
export function buildRossiMobileDockTabs(
  includeWulfperl = false,
): readonly VenireMobileDockDestination[] {
  const tabs: readonly VenireMobileDockDestination[] = includeWulfperl
    ? [
        { id: "rossi:discover", label: "发现", glyph: "apps", family: "red" },
        { id: "rossi:bookshelf", label: "书架", glyph: "bookmark", family: "violet" },
        { id: "wulfperl", label: "Skwir", glyph: "folder", family: "green" },
        { id: "rossi:search", label: "搜索", glyph: "search", family: "yellow" },
        { id: "rossi:updates", label: "追更", glyph: "clock", family: "blue" },
      ]
    : [
        { id: "rossi:discover", label: "发现", glyph: "apps", family: "red" },
        { id: "rossi:bookshelf", label: "书架", glyph: "bookmark", family: "violet" },
        { id: "rossi:search", label: "搜索", glyph: "search", family: "yellow" },
        { id: "rossi:updates", label: "追更", glyph: "clock", family: "blue" },
        { id: "rossi:plugins", label: "插件", glyph: "layers", family: "green" },
      ];
  return tabs.map((item) => ({ ...item, layers: item.layers ?? defaultNavLayersForId(item.id) }));
}

export function normalizeRossiNavId(
  raw: string | null | undefined,
  allowWulfperl = true,
): string {
  const id = (raw ?? "").trim();
  if (id === "wulfperl") {
    return allowWulfperl ? "wulfperl" : ROSSI_DEFAULT_TAB;
  }
  if (
    id === "rossi:discover" ||
    id === "rossi:search" ||
    id === "rossi:updates" ||
    id === "rossi:bookshelf" ||
    id === "rossi:plugins" ||
    id === "downloads" ||
    id === "settings"
  ) {
    return id;
  }
  return ROSSI_DEFAULT_TAB;
}
