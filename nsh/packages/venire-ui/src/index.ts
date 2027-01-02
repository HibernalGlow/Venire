export * from "./tokens/venire_theme";
export * from "./tokens/theme_packs";
export * from "./tokens/freya_defaults";
export {
  VenireEnergyBadge,
  VenireEnergyRainbowHairline,
  VenireIconActionButton,
  VenirePillButton,
  VenirePopover,
  VenireSectionHeader,
  VenireSidebarItem,
  VenireSurfaceCard,
  type VenireEnergyAccent,
} from "./primitives";
export * from "./ptilo_cards";
export * from "./components/icons/glyph";
export * from "./components/icons/glyph_painter";
export * from "./components/icons/VenireGlyph";
export * from "./components/icons/drawVenireGlyph";
export * from "./components/icons/siteGlyphs";
export * from "./components/icons/M3EShapes";
export * from "./components/energy";
export * from "./components/chrome";
export * from "./components/search_workspace";
export * from "./components/detail";
export * from "./components/carousel";
export * from "./components/mobile";
export * from "./components/widget_board";
export {
  PTILO_CARD_NSH_SPRINGS,
  PTILO_CARD_SPRINGS,
  PTILO_FEED_CARDS_MOTION_INVENTORY,
  evalBookmarkHeartScale,
  evalCardPressProgress,
  evalHoverLiftProgress,
  evalVenireSpring,
  resolvePtiloCardEnterStyle,
  resolvePtiloCardMotionRole,
  resolvePtiloCardMotionSpec,
  resolvePtiloCardProgress,
  resolvePtiloCardTransform,
  type MotionInventoryEntry,
  type PtiloCardEnterStyle,
  type PtiloCardMotionSpec,
  type PtiloCardMotionTarget,
  type PtiloCardTransformItem,
  type VenireSpringSpec as PtiloCardSpringSpec,
} from "./components/cards/PtiloCardMotion";
export * from "./components/cards/PtiloArtworkScrim";
export * from "./components/cards/PtiloArtworkBadgeRow";
export * from "./components/cards/PtiloBookmarkHeartButton";
export * from "./components/sidebar/VenireNavigationMark";
export * from "./components/sidebar/VenireWorkspaceEmblem";
export * from "./components/sidebar/VenireSidebarWorkspaceHeader";
export * from "./components/sidebar/VenireSidebarGroupHeader";
export * from "./components/sidebar/VenireSidebarNavItem";
export * from "./components/sidebar/VenireSidebarWorkspaceQuickStrip";
export * from "./components/sidebar/VenireSidebarFooterRow";
export * from "./components/sidebar/VenireSidebar";
export * from "./components/settings/PtiloMiniBadgePill";
export * from "./components/settings/VenireSyncStatusCard";
export * from "./components/shaft_rank_cards/PtiloShaftRankBadgeReactive";
export { PtiloShaftRankBadge as LegacyRankBadge } from "./components/shaft_rank_cards/PtiloShaftRankBadge";
export type { Scope as PtiloScope, Frame as PtiloFrame } from "./ptiloBindings";
export { MeTinyBadge } from "./components/me/PtiloMeWidgetShell";

// Workspace bubbles & switcher (omits low-level parseHexRgb/rgbToHex duplicated in expressive/VenireSurfaceTint).
export {
  VENIRE_ENERGY_BUBBLE_SCHEME_DARK,
  VENIRE_ENERGY_BUBBLE_SCHEME_LIGHT,
  VENIRE_SURFACE_SELECTED_BORDER_ALPHA,
  alphaBlendHex,
  computeLuminance,
  createBubbleSchemeFromExpressiveColors,
  getBubbleScheme,
  getEnergyBubbleScheme,
  hexWithAlpha,
  isBubbleSquare,
  lerpHex,
  resolveBubbleCornerBadge,
  resolveBubbleInitials,
  resolveBubbleSubtitle,
  resolveNovelProgressRing,
  resolveVenireInteractiveSurfaceState,
  resolveWorkspaceTonalColors,
  venireEaseOutCubic,
  venireFastSpatialCurve,
  type BubbleBarVisualState,
  type BubbleCornerBadgeSpec,
  type BubbleCornerBadgeTone,
  type BubbleExpressiveColorRoles,
  type BubbleThemeMode,
  type NovelProgressRingGeometry,
  type SpecialPanelKind,
  type VenireEnergyBubbleScheme,
  type VenireInteractiveSurfaceStateInput,
  type VenireSurfaceInteractionState,
  type VenireSurfaceStateLayerSpec,
  type VenireSwitcherWorkspaceItem,
  type WorkspaceBubbleItem,
  type WorkspaceBubbleKind,
  type WorkspaceTonalColors,
} from "./components/bubbles/types";
export {
  VenireWorkspaceBubbleAvatar,
  type VenireWorkspaceBubbleAvatarProps,
} from "./components/bubbles/VenireWorkspaceBubbleAvatar";
export {
  VenireBubbleInlineEntry,
  type VenireBubbleInlineEntryProps,
} from "./components/bubbles/VenireBubbleInlineEntry";
export {
  VenireSidebarWorkspaceBubbles,
  type VenireSidebarWorkspaceBubblesProps,
} from "./components/bubbles/VenireSidebarWorkspaceBubbles";
export {
  VenireWorkspaceSwitcherPopover,
  type VenireWorkspaceSwitcherPopoverProps,
} from "./components/bubbles/VenireWorkspaceSwitcherPopover";
export {
  VenireMobileWorkspaceSheet,
  type VenireMobileWorkspaceSheetProps,
} from "./components/bubbles/VenireMobileWorkspaceSheet";
export {
  VenireWorkspaceSwitcherStage,
  type VenireWorkspaceSwitcherMode,
  type VenireWorkspaceSwitcherStageProps,
} from "./components/bubbles/VenireWorkspaceSwitcherStage";

// Shared Venire theme-pack foundation (M3E & EnergyUI as equal peers + GPU Shader surface).
export {
  ENERGY_THEME_PACK,
  ENERGY_THEME_PACK_ID,
  EXPRESSIVE_THEME_PACK,
  EXPRESSIVE_THEME_PACK_ID,
  YOIN_THEME_PACK,
  YOIN_THEME_PACK_ID,
  EnergyThemePack,
  ExpressiveThemePack,
  YoinThemePack,
  VENIRE_DESIGN_TOKENS,
  VENIRE_ENERGY_THEME,
  VenireAboutReceipt,
  VenireAlbumAboutCard,
  VenireAmbientAurora,
  VenireBackdropArtwork,
  VenireDashedRule,
  VenireDashedSticky,
  VenireDotPaper,
  VenireExplicitBadge,
  VenireFocusBackdrop,
  VenireHalftoneEdgeDissolve,
  VenireKbdCap,
  VenireNotesClipping,
  VenirePlayerBottomBar,
  VenireRatingBar,
  VenireReleaseLabel,
  VenireScoreCookie,
  VenireScoreSeal,
  VenireServiceAvatar,
  VenireShaderSurface,
  VenireStickyNote,
  VenireThemeContext,
  VenireThemeGallery,
  VenireThemeProvider,
  VenireThemeRegistry,
  VenireTipBubble,
  VenireTrackTicket,
  VenireWaveProgressBar,
  YOIN_AURORA_TOKENS,
  YOIN_AURORA_WGSL,
  applyAmoledOverrides,
  buildDesktopFeelComponents,
  buildEnergyColorOverrides,
  buildStaticFallbackCssVars,
  canRenderVenireShader,
  contrastRatio,
  formatScoreLabel,
  mergeDarkColorOverride,
  normalizeHex,
  pickAccessibleOnColor,
  pickOverrideHex,
  resolveVenirePackId,
  useVenireTheme,
  type VenireAmbientAuroraProps,
  type VenireBackdropArtworkProps,
  type VenireBackdropKind,
  type VenireDesignTokens,
  type VenireEnergyThemeData,
  type VenireMemoryMark,
  type VenireMusicService,
  type VenirePlayerBottomBarProps,
  type VenireRatingBarProps,
  type VenireScoreCookieProps,
  type VenireScoreSealProps,
  type VenireServiceAvatarProps,
  type VenireShaderSurfaceProps,
  type VenireThemeBuildInput,
  type VenireThemeCapabilities,
  type VenireThemeGalleryPage,
  type VenireThemeGalleryProps,
  type VenireThemePack,
  type VenireThemePackId,
  type VenireThemeProviderProps,
  type VenireThemeState,
  type VenireTrackTicketProps,
  type VenireWaveProgressBarProps,
} from "./components/theme";

// Material 3 Expressive (M3E) foundations, controls, overlays & motion.
export * from "./components/expressive/expressive_theme";
export * from "./components/expressive/expressive_shapes";
export * from "./components/expressive/VenireShapedWidgets";
export * from "./components/expressive/VenireExpressiveAvatar";
export * from "./components/expressive/VenireSettingsToggleList";
export * from "./components/expressive/VenireFloatingDock";
export * from "./components/expressive/VenireSuperellipse";
export * from "./components/expressive/VenireSuperellipseButtons";
export * from "./components/expressive/VenireSurfaceTint";
export * from "./components/expressive/VenireCoverTintedBentoCard";
export * from "./components/expressive/VenireTriCheckbox";
export * from "./components/expressive/VenireSwipeToggleCapsule";
export * from "./components/expressive/VenireMetaphorSegmentedSlider";
export * from "./components/expressive/VenireTactileDockCluster";
export * from "./components/expressive/VenireControlDial";
export * from "./components/expressive/VenireNonModalSideDrawer";
export * from "./components/expressive/venire_expandable_sheet_contract";
export * from "./components/expressive/VenireExpandableSheet";
export * from "./components/settings/VenireSettingsDisclosure";
export * from "./components/expressive/VenireActionGlowLayer";
export * from "./components/expressive/VenireAutoMotion";
export {
  NSH_M3_MOTION_TOKENS,
  VENIRE_CRITICAL_SPRINGS,
  VENIRE_M3_MOTION_SPRINGS,
  VENIRE_MOTION_CURVES,
  VENIRE_MOTION_DURATIONS,
  VENIRE_MOTION_TIER_ORDER,
  VENIRE_ROLE_TO_M3_MOTION_TOKEN,
  VenireMotionContext,
  VenireMotionScope,
  buildVenireLayoutSpring,
  buildVenireM3MotionConfig,
  buildVenireTransitionStyle,
  configureVenireLayoutSpring,
  dampingRatioOf,
  evaluateVenireSpringCurve as evaluateVenireExpressiveSpringCurve,
  formatVenireNshSpring,
  getVenireMotionCapabilities,
  isCriticallyDamped,
  parseVenireMotionTier,
  resolveBridgedM3LayoutSpring,
  resolveM3MotionToken,
  resolveVenireMotionDuration,
  resolveVenireMotionSpec,
  resolveVenireMotionTierFromSettings,
  useVenireMotion,
  useVenireMotionRole,
  type VenireMotionCapabilities,
  type VenireMotionRole,
  type VenireMotionScopeProps,
  type VenireMotionScopeValue,
  type VenireMotionSpec,
  type VenireMotionTier,
  type VenireSpringSpec,
  type VenireTransitionStyle,
} from "./components/expressive/expressive_motion";
export {
  VENIRE_ENERGY_ACCENT_FAMILIES,
  VENIRE_ENERGY_ACCENT_PALETTES,
  VENIRE_ENERGY_HALO_COLORS,
  VENIRE_ENERGY_OVERLAP_PAIRS,
  VENIRE_ENERGY_SPECTRUM_COLORS,
  VenireEnergyHaloDecorator as VenireExpressiveEnergyHaloDecorator,
  VenireEnergyHeaderHorizon as VenireExpressiveEnergyHeaderHorizon,
  VenireEnergyOverlapBadge as VenireExpressiveEnergyOverlapBadge,
  VenireEnergyOverlapLab,
  energyAccentFamilyForIndex,
  energyRestingTint,
  type VenireEnergyAccentFamily as VenireExpressiveEnergyAccentFamily,
  type VenireEnergyAccentPalette,
  type VenireEnergyHaloDecoratorProps as VenireExpressiveEnergyHaloDecoratorProps,
  type VenireEnergyHeaderHorizonProps as VenireExpressiveEnergyHeaderHorizonProps,
  type VenireEnergyOverlapBadgeProps as VenireExpressiveEnergyOverlapBadgeProps,
  type VenireEnergyOverlapLabProps,
  type VenireEnergyOverlapPairSpec,
} from "./components/expressive/VenireEnergyDecorators";
