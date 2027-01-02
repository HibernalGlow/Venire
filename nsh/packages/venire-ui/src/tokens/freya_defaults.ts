/**
 * Real user defaults captured from local `~/.freya/` (strictly non-sensitive UI,
 * theme, navigation, card, reader, download, search, and quick-review settings).
 *
 * Security rule (NSH-13): NEVER copy credentials, tokens, cookies, session files
 * (`sync-credentials.properties`, `x-session.v1.json`, `secrets.json`), or
 * personal account IDs into this module.
 *
 * Sources:
 * - Rossi: `~/.freya/projects/rossi/config/prefs.json` & `~/.freya/system/startup.json`
 * - Ptilo: `~/.freya/projects/ptilo/database/ptilo_rust.db` (`ptilo_settings_kv`)
 * - Ptilo Comic Reader: `~/.freya/projects/ptilo/config/comic-reader-v3/preferences.json`
 * - Ptilo Novel Reader: `~/.freya/projects/ptilo/config/novel-reader-v1/preferences.json`
 *
 * Mapping reference: `nsh/migration/docs/freya_defaults_mapping.md`
 */

import type { VenireThemeMode } from "./venire_theme";

export interface FreyaAppearanceDefaults {
  readonly themeMode: "dark" | "light" | "system";
  readonly themePackId: string;
  readonly activeThemePresetId: string;
  readonly uiThemeStyle: VenireThemeMode;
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
 * Combined defaults snapshot consumed by Ptilo NSH pages, grounded in
 * `~/.freya/projects/ptilo/database/ptilo_rust.db` (`ptilo_settings_kv`) and
 * reader preferences under `~/.freya/projects/ptilo/config/`.
 * Rossi defaults remain in `FREYA_APPEARANCE_DEFAULTS` / `FREYA_LAYOUT_DEFAULTS`.
 */
export const FREYA_PTILO_DEFAULTS = {
  appearance: {
    /** Mapped from `appearance.themePackId = "material_3_expressive"` in `ptilo_rust.db`. */
    themeMode: "calm_m3e" as const,
    brightness: "dark" as const,
    activeThemePresetId: "system",
    activePresetId: FREYA_APPEARANCE_DEFAULTS.activePresetId,
    paletteStyle: FREYA_APPEARANCE_DEFAULTS.paletteStyle,
    fixedHeroShape: "CLOVER_4_LEAF",
    shapeMorphEnabled: true,
    refreshStyle: "expressiveMorph",
    blackTheme: false,
    useDynamicColor: false,
    themeContrastLevel: "standard",
    sidebarMaterial: false,
    sidebarMaterialOpacity: 15,
    thumbnailBaseSizeDp: 40,
    thumbnailItemShape: "morph",
    transparentTitleBar: true,
    transparentTitleBarFused: true,
    fontProfileFamily: FREYA_APPEARANCE_DEFAULTS.fontProfileFamily,
  },
  layout: FREYA_LAYOUT_DEFAULTS,
  navigation: {
    sideRailStyle: "FLOATING_ISLAND",
    sidebarExpanded: false,
    sidebarAutoCompactNav: false,
    layeredIcons: false,
    floatingStageStyle: "sidebar",
    searchInBubble: true,
    pulseHubEnabled: false,
    pulseHubAutoCarousel: false,
    mobileBubblePlacement: "IN_TOP_BAR",
    topNotificationPosition: "TOP_BAR_OVERLAY",
    topBarEditorMode: "chips",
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
    compactTopBar: false,
    showSearchBox: false,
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
    autoAdaptNarrowWidth: true,
    narrowWidthFallbackStyle: "floatingCenter",
    hideTopCloseButton: true,
    mediaSpotlightDefault: false,
    overlayActionsPlacement: "MORE_MENU",
    overlayButtonOpacity: 0.92,
    overlayCompactButtons: true,
    showBubbleButton: true,
    showStyleButton: true,
    /** From `detail.toolbarCustomization.contexts.following.moduleOrder`. */
    moduleOrder: ["identity", "tags", "comments", "artistMore", "related", "stats"] as readonly DetailModuleId[],
    visibleToolbarActions: ["pin", "bubble", "layout"] as readonly string[],
    overflowToolbarActions: ["danmaku", "close", "customize"] as readonly string[],
  },
  cards: {
    feedLayoutMode: "masonry" as const,
    cardAspectMode: "MASONRY",
    cardCornerRadiusDp: 8,
    cardGridSpacingDp: 12,
    cardMinWidthDp: 210,
    cardInfoStyle: "overlay" as const,
    cardCompactBookmarkCount: true,
    cardShowTags: true,
    cardTagDisplayMode: "FAVORITES_ONLY",
    cardShowAiBadge: true,
    cardDragFollow: false,
    masonryHorizontalMode: false,
    masonryHoverMagnifier: false,
    masonryMultiImageCarousel: true,
    masonrySwipeStepScroll: false,
    mergeSingleImagePosts: true,
    recommendationHistoryFeedLayout: "MASONRY",
    recommendedArtistPreviewCount: 6,
    socialFeedMinWidthDp: 460,
    socialHorizontalMode: false,
    socialMultiColumnThresholdDp: 600,
    socialPostColumnMode: "DOUBLE",
    socialSwipeStepScroll: false,
  },
  search: {
    aiMode: "ALL",
    r18Mode: "ALL",
    aspect: "all",
    resolution: "all",
    minBookmarks: 300,
    hideBookmarked: false,
    applyMutes: false,
    searchSortType: "POPULAR_DESC",
    sort: "date_desc",
    workType: "illust_ugoira",
  },
  download: {
    concurrent: 3,
    autoExportIllustCaption: false,
    createIllustSubfolder: true,
    pathTemplate: "{source}/{artist}/{id}_{title}_p{page}.{ext}",
    saveWhileReading: {
      coomer: true,
      kemono: false,
      telegram: true,
      x: true,
    },
  },
  quickReview: {
    presentation: "masonry" as const,
    controlConfig: {
      placement: "dial_bottom_right",
      buttonSize: 52.0,
      radius: 92.0,
      longPressDelayMs: 140,
      hapticsEnabled: true,
      tap: "complete_batch",
      up: "end_batch",
      horizontal: "previous_batch",
      diagonal: "open_bubbles",
      extra: "next_batch",
    },
  },
  comicReader: {
    readingMode: "Paged",
    pageDirection: "LTR",
    fitMode: "FitScreen",
    flipAnim: "Slide",
    backgroundDark: true,
    useSystemBrightness: true,
    customBrightness: 0.5,
    warmFilterStrength: 0.0,
    keepScreenOn: true,
    immersive: true,
    autoRotateImage: false,
    tapZoneReversed: false,
    landscapeTapFlip: true,
    volumeKeyFlip: true,
    preloadAhead: 2,
    showPageNumber: true,
    loadOriginal: true,
    doubleTapZoomLevel: 2.5,
  },
  novelReader: {
    mode: "scroll" as const,
    font: "serif",
    fontSize: 18.0,
    lineHeight: 1.6,
    paragraphSpacing: 0.6,
    horizontalMargin: 24.0,
    verticalMargin: 20.0,
    maxWidth: 800.0,
    letterSpacing: 0.0,
    indent: 2,
    weight: 400,
    rightToLeft: false,
    theme: "night",
    keepScreenOn: true,
    brightness: -1.0,
    autoScrollSpeed: 24.0,
    eyeBreakMinutes: 20,
    fullscreen: true,
  },
  localRanking: {
    carouselCount: 3,
    layout: "masonry" as const,
  },
  workspaces: {
    activeWorkspaceId: "ptilo",
    activeWorkspaceName: "Ptilo",
    activeWorkspaceIcon: "PT",
  },
} as const;
