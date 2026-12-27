/**
 * Real user defaults captured from local `~/.Freya/projects/rossi/config/prefs.json`
 * and `~/.Freya/system/startup.json` (non-sensitive UI, theme, and layout keys only).
 *
 * Update this snapshot whenever the user changes their local `~/.Freya` appearance
 * or workspace ordering settings.
 */

export interface FreyaAppearanceDefaults {
  readonly themeMode: "dark" | "light" | "system";
  readonly themePackId: string;
  readonly activeThemePresetId: string;
  readonly uiThemeStyle: "energy" | "calm_m3e";
  readonly activePresetId: string;
  readonly paletteStyle: string;
  readonly fixedHeroShape: string;
  readonly blackTheme: boolean;
  readonly useDynamicColor: boolean;
  readonly contrastLevel: number;
  readonly fontProfileFamily: string;
  readonly fontProfileMode: string;
}

export interface FreyaLayoutDefaults {
  readonly entry: "rossi" | "ptilo";
  readonly sidebarCollapsed: boolean;
  readonly navLayeredIcons: boolean;
  readonly followingQuickBarMode: string;
  readonly quickReviewFeedLayout: string;
  readonly quickReviewAutoAdvance: boolean;
  readonly downloadListViewMode: string;
  readonly laneHeaderMergeRows: boolean;
  readonly laneHeaderTabDisplayMode: string;
  readonly laneHeaderActionDisplayMode: string;
  readonly laneHeaderShowInlineSearch: boolean;
  readonly novelReadingMode: string;
  readonly novelFontSize: number;
  readonly novelTitleFontSize: number;
  readonly novelLineHeight: number;
  readonly novelParagraphSpacing: number;
  readonly novelChapterSpacing: number;
}

export type DetailModuleId =
  | "tabs"
  | "identity"
  | "tags"
  | "comments"
  | "artistMore"
  | "related"
  | "stats";

export const FREYA_APPEARANCE_DEFAULTS: FreyaAppearanceDefaults = {
  themeMode: "dark",
  themePackId: "venire_energy",
  activeThemePresetId: "system",
  uiThemeStyle: "energy",
  activePresetId: "sunset_fruit",
  paletteStyle: "fruitSalad",
  fixedHeroShape: "cookie12Sided",
  blackTheme: false,
  useDynamicColor: false,
  contrastLevel: 0.0,
  fontProfileFamily: "LXGW WenKai",
  fontProfileMode: "family",
};

export const FREYA_LAYOUT_DEFAULTS: FreyaLayoutDefaults = {
  entry: "rossi",
  sidebarCollapsed: false,
  navLayeredIcons: false,
  followingQuickBarMode: "quickToggles",
  quickReviewFeedLayout: "grid",
  quickReviewAutoAdvance: false,
  downloadListViewMode: "comfortable",
  laneHeaderMergeRows: true,
  laneHeaderTabDisplayMode: "expanded",
  laneHeaderActionDisplayMode: "selectedLabel",
  laneHeaderShowInlineSearch: false,
  novelReadingMode: "paginated",
  novelFontSize: 18.0,
  novelTitleFontSize: 22.0,
  novelLineHeight: 1.65,
  novelParagraphSpacing: 0.6,
  novelChapterSpacing: 1.0,
};

/**
 * Combined defaults snapshot consumed by Ptilo NSH pages,
 * grounded in `~/.Freya/projects/ptilo/database/ptilo_rust.db` (`ptilo_settings_kv`).
 * Rossi defaults remain in `FREYA_APPEARANCE_DEFAULTS` / `FREYA_LAYOUT_DEFAULTS`.
 */
export const FREYA_PTILO_DEFAULTS = {
  appearance: {
    /** Mapped from `appearance.themePackId = "material_3_expressive"` in `ptilo_rust.db`. */
    themeMode: "calm_m3e" as const,
    brightness: "dark" as const,
    activePresetId: FREYA_APPEARANCE_DEFAULTS.activePresetId,
    paletteStyle: FREYA_APPEARANCE_DEFAULTS.paletteStyle,
    fixedHeroShape: "CLOVER_4_LEAF",
    fontProfileFamily: FREYA_APPEARANCE_DEFAULTS.fontProfileFamily,
  },
  layout: FREYA_LAYOUT_DEFAULTS,
  navigation: {
    sideRailStyle: "FLOATING_ISLAND",
    sidebarExpanded: false,
    dockTabOrder: ["recommend", "discover", "following", "search", "me", "settings"] as readonly string[],
    dockHiddenTabs: [
      "ranking",
      "library",
      "keep",
      "watchLater",
      "quickReview",
      "stats",
      "downloads",
    ] as readonly string[],
    mobileDockTabOrder: ["recommend", "discover", "following", "me"] as readonly string[],
    mobileDockHiddenTabs: [
      "ranking",
      "search",
      "library",
      "keep",
      "watchLater",
      "quickReview",
      "stats",
      "downloads",
      "settings",
    ] as readonly string[],
  },
  topBar: {
    mergeHeaderRows: true,
    showSearchBox: true,
    tabDisplayMode: "compact" as const,
    visibleTopBarActions: ["bubble", "customize", "settings"] as readonly string[],
    visiblePageActions: ["layout", "quickReview", "r18"] as readonly string[],
    overflowPageActions: ["history"] as readonly string[],
  },
  detail: {
    presentationStyle: "floating_center" as const,
    sidebarPinned: true,
    sidebarSide: "right" as const,
    sidebarWidthDp: 444,
    /** From `detail.toolbarCustomization.contexts.following.moduleOrder`. */
    moduleOrder: ["identity", "tags", "comments", "artistMore", "related", "stats"] as readonly DetailModuleId[],
    visibleToolbarActions: ["pin", "bubble", "layout"] as readonly string[],
    overflowToolbarActions: ["danmaku", "close", "customize"] as readonly string[],
  },
  cards: {
    cardAspectMode: "MASONRY",
    cardCornerRadiusDp: 8,
    cardInfoStyle: "overlay" as const,
    cardTagDisplayMode: "FAVORITES_ONLY",
    cardShowAiBadge: true,
  },
  workspaces: {
    activeWorkspaceId: "ptilo",
    activeWorkspaceName: "Ptilo",
    activeWorkspaceIcon: "PT",
  },
} as const;
