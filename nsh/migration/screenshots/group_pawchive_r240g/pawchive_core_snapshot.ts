/**
 * Typed mirror of pure Rust Crux domain slice:
 * `core/venire_state_core/src/domain/pawchive_site.rs`
 *
 * Keeps NSH TSX strictly as a rendering shell over Rust Core contracts
 * (preset config, service options, handle prefix, and creator-column breakpoints).
 */
export type PawchiveServiceId = "all" | "fanbox" | "patreon" | "fantia" | "gumroad";
export type PawchiveFeedTab = "latest" | "day" | "week" | "month";
export type PawchiveViewMode = "feed" | "creators";
export type PawchiveLayoutMode = "masonry" | "stream";
export type PawchiveDataState = "ready" | "empty" | "error";

export const PAWCHIVE_HANDLE_PREFIX = "booru:pawchive:" as const;
export const PAWCHIVE_ACCENT_COLOR_ARGB = 0xffc05621 as const;

export const PAWCHIVE_CORE_PRESET = {
  canonicalKey: "pawchive",
  instanceId: "pawchive",
  providerId: "pawchive",
  name: "Pawchive",
  iconText: "PW",
  subtitle: "创作者归档 · Fanbox / Patreon",
  archetype: "creator_archive",
  archetypeBadge: "归档",
  topBarPageId: "archiveFollowing",
  defaultHomeTabName: "SEARCH",
  booruTitleMode: "HIDDEN",
  allowedBrowseTabs: ["FOLLOWING", "SEARCH"],
  hiddenBrowseTabs: ["RECOMMEND", "RANKING"],
} as const;

export const PAWCHIVE_SERVICE_OPTIONS: readonly {
  readonly id: PawchiveServiceId;
  readonly label: string;
}[] = [
  { id: "all", label: "全部平台" },
  { id: "fanbox", label: "Fanbox" },
  { id: "patreon", label: "Patreon" },
  { id: "fantia", label: "Fantia" },
  { id: "gumroad", label: "Gumroad" },
];
