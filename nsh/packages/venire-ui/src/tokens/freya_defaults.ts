/**
 * Real local customization defaults snapshotted from `~/.Freya`
 * (`/Users/glow/.Freya/projects/ptilo/database/ptilo_rust.db` -> `ptilo_settings_kv`,
 * and `/Users/glow/.Freya/projects/rossi/config/prefs.json`).
 *
 * Strictly contains non-sensitive UI ordering/layout/theme preferences only
 * (zero tokens, cookies, credentials, or session state).
 */

import type { VenireThemeMode } from "./venire_theme";

export type DetailModuleId =
  | "tabs"
  | "identity"
  | "tags"
  | "comments"
  | "artistMore"
  | "related"
  | "stats";

export interface FreyaPtiloDefaults {
  readonly appearance: {
    readonly themeMode: VenireThemeMode;
    readonly appTheme: "dark" | "light" | "auto";
    readonly blackTheme: boolean;
    readonly shapeMorphEnabled: boolean;
    readonly shapeFixedHeroPreset: string;
  };
  readonly navigation: {
    readonly sideRailStyle: string;
    readonly sidebarExpanded: boolean;
    readonly dockTabOrder: readonly string[];
    readonly dockHiddenTabs: readonly string[];
    readonly mobileDockTabOrder: readonly string[];
    readonly mobileDockHiddenTabs: readonly string[];
  };
  readonly topBar: {
    readonly mergeHeaderRows: boolean;
    readonly showSearchBox: boolean;
    readonly tabDisplayMode: "compact" | "expanded" | "selectedOnly";
    readonly visibleTopBarActions: readonly string[];
    readonly visiblePageActions: readonly string[];
    readonly overflowPageActions: readonly string[];
  };
  readonly detail: {
    readonly presentationStyle: "floating_center" | "side_panel" | "dome_sheet";
    readonly sidebarPinned: boolean;
    readonly sidebarSide: "left" | "right";
    readonly sidebarWidthDp: number;
    readonly toolbarDefaultSidebarWidthDp: number;
    readonly moduleOrder: readonly DetailModuleId[];
    readonly visibleToolbarActions: readonly string[];
    readonly overflowToolbarActions: readonly string[];
    readonly contexts: Readonly<
      Record<
        "artist" | "following" | "quickReview" | "search",
        {
          readonly presentationStyle: "floating_center" | "side_panel" | "dome_sheet";
          readonly sidebarWidthDp: number;
          readonly tabsMode: "inline" | "module";
          readonly moduleOrder: readonly DetailModuleId[];
        }
      >
    >;
    readonly translation: {
      readonly automatic: boolean;
      readonly concurrency: number;
      readonly engine: string;
      readonly fallbacks: readonly string[];
      readonly model: string;
      readonly segmentChars: number;
    };
  };
  readonly workspaces: {
    readonly activeWorkspaceId: string;
    readonly activeWorkspaceName: string;
    readonly activeWorkspaceIcon: string;
    readonly pinnedIds: readonly string[];
  };
  readonly cards: {
    readonly cardAspectMode: string;
    readonly cardCornerRadiusDp: number;
    readonly cardInfoStyle: "overlay" | "below" | "compact";
    readonly cardTagDisplayMode: string;
    readonly cardShowAiBadge: boolean;
  };
}

export const FREYA_PTILO_DEFAULTS: FreyaPtiloDefaults = {
  appearance: {
    // `appearance.themePackId = "material_3_expressive"`
    themeMode: "calm_m3e",
    // `appearance.appTheme = "dark"`
    appTheme: "dark",
    blackTheme: false,
    shapeMorphEnabled: true,
    shapeFixedHeroPreset: "CLOVER_4_LEAF",
  },
  navigation: {
    sideRailStyle: "FLOATING_ISLAND",
    sidebarExpanded: false,
    dockTabOrder: ["recommend", "discover", "following", "search", "me", "settings"],
    dockHiddenTabs: [
      "ranking",
      "library",
      "keep",
      "watchLater",
      "quickReview",
      "stats",
      "downloads",
    ],
    mobileDockTabOrder: ["recommend", "discover", "following", "me"],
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
    ],
  },
  topBar: {
    mergeHeaderRows: true,
    showSearchBox: true,
    tabDisplayMode: "compact",
    visibleTopBarActions: ["bubble", "customize", "settings"],
    visiblePageActions: ["layout", "quickReview", "r18"],
    overflowPageActions: ["history"],
  },
  detail: {
    presentationStyle: "floating_center",
    sidebarPinned: true,
    sidebarSide: "right",
    sidebarWidthDp: 417,
    // `detail.toolbarCustomization.default.sidebarWidth = 417`
    toolbarDefaultSidebarWidthDp: 417,
    // `detail.toolbarCustomization.default.moduleOrder`
    moduleOrder: ["identity", "tags", "comments", "artistMore", "related", "stats"],
    visibleToolbarActions: ["pin", "bubble", "layout"],
    overflowToolbarActions: ["danmaku", "close", "customize"],
    contexts: {
      artist: {
        presentationStyle: "side_panel",
        sidebarWidthDp: 399,
        tabsMode: "module",
        moduleOrder: ["tabs", "identity", "tags", "comments", "artistMore", "related", "stats"],
      },
      following: {
        presentationStyle: "side_panel",
        sidebarWidthDp: 396,
        tabsMode: "inline",
        moduleOrder: ["identity", "tags", "comments", "artistMore", "related", "stats"],
      },
      quickReview: {
        presentationStyle: "side_panel",
        sidebarWidthDp: 470,
        tabsMode: "inline",
        moduleOrder: ["identity", "tags", "comments", "artistMore", "related", "stats"],
      },
      search: {
        presentationStyle: "side_panel",
        sidebarWidthDp: 408,
        tabsMode: "module",
        moduleOrder: ["tabs", "identity", "tags", "comments", "artistMore", "related", "stats"],
      },
    },
    // `ptiloExtensions.detailTranslation`
    translation: {
      automatic: true,
      concurrency: 3,
      engine: "index_translate",
      fallbacks: ["google"],
      model: "Index-Translate-9B",
      segmentChars: 320,
    },
  },
  workspaces: {
    // `__workspaces__.activeWorkspaceId`
    activeWorkspaceId: "ptilo",
    activeWorkspaceName: "Pixiv",
    activeWorkspaceIcon: "PX",
    pinnedIds: ["ptilo"],
  },
  cards: {
    cardAspectMode: "MASONRY",
    cardCornerRadiusDp: 18,
    cardInfoStyle: "overlay",
    cardTagDisplayMode: "FAVORITES_ONLY",
    cardShowAiBadge: true,
  },
};

export const FREYA_PTILO_DESKTOP_DOCK_PROFILE = {
  style: "SIDE_RAIL",
  sidebarStyle: "CLASSIC_RAIL",
  sidebarExpanded: false,
  labelMode: "SELECTED_ONLY",
  vibrant: true,
  tabOrder: [
    "RECOMMEND",
    "DISCOVER",
    "SEARCH",
    "QUICK_REVIEW",
    "DOWNLOADS",
    "LIBRARY",
    "STATS",
    "SETTINGS",
    "FOLLOWING",
    "ME",
    "RANKING",
  ],
  hiddenTabs: [
    "NOVELS",
    "LIBRARY",
    "DOWNLOADS",
    "RANKING",
    "SETTINGS",
    "QUICK_REVIEW",
    "STATS",
  ],
} as const;

export const FREYA_ROSSI_DEFAULTS = {
  // `flutter.md3e.uiThemeStyle = "energy"`, `flutter.venire.appearance.themePackId = "venire_energy"`
  themeMode: "energy" as VenireThemeMode,
  appTheme: "dark" as const,
  activePresetId: "sunset_fruit",
  fixedHeroShape: "cookie12Sided",
  settingsSidebarCollapsed: false,
} as const;
