import { normalizeWorkspaceRecord, type WorkspaceDefRecord } from "./ptiloBackendCodec";
import { isHiddenLegacyBreezeWorkspace, ROSSI_DEFAULT_TAB } from "./rossiContract";

// Keep the wire definitions intact for workspace.upsert on older Ptilo registries.
export const SPECIAL_WORKSPACES = [
  {
    id: "rossi", name: "Rossi", icon: "RS", subtitle: "漫画总聚合站点",
    providers: [{ providerId: "rossi", instanceId: "rossi", enabled: true }],
    features: ["GALLERY", "DETAIL", "SEARCH", "COLLECTION", "DOWNLOAD", "HISTORY"],
    navigation: { visibleTabNames: [], homeTabName: ROSSI_DEFAULT_TAB },
    preferences: {
      defaultGalleryScope: "AGGREGATED", defaultSearchInstanceId: "rossi",
      accentColorArgb: 0xffb3261e,
    },
    builtIn: true, pinned: true,
  },
  {
    id: "telegram", name: "Telegram", icon: "TG", subtitle: "Quill",
    providers: [], features: ["SEARCH", "DOWNLOAD"],
    navigation: { visibleTabNames: [], homeTabName: "tg:chats" },
    preferences: { accentColorArgb: 0xff3186ff },
    builtIn: true, pinned: true,
  },
];

export function workspaceList(records: readonly WorkspaceDefRecord[], desktop: boolean): WorkspaceDefRecord[] {
  const result: WorkspaceDefRecord[] = [];
  const seen = new Set<string>();
  for (const item of [...records, ...SPECIAL_WORKSPACES.map(normalizeWorkspaceRecord)]) {
    const id = item.id.trim().toLowerCase();
    if (isHiddenLegacyBreezeWorkspace(id) || (!desktop && id === "telegram")) continue;
    if (seen.has(id)) continue;
    seen.add(id);
    result.push(item);
  }
  return result;
}

export function restoredWorkspaceId(id: string, list: readonly WorkspaceDefRecord[]): string {
  const key = isHiddenLegacyBreezeWorkspace(id) ? "rossi" : id.trim().toLowerCase();
  return list.find(item => item.id.toLowerCase() === key)?.id ?? list[0]?.id ?? "ptilo";
}
