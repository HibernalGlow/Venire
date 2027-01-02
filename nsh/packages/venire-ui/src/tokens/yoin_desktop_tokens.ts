/**
 * Zero-import desktop feel, scrollbar, layout gutter, motion, and typography
 * tokens ported directly from `ref/Yoin`:
 * - `DesktopFeel.kt`
 * - `ShellLayout.kt`
 * - `LibraryShell.kt`
 * - `YoinShapesMotion.kt`
 * - `YoinType.kt`
 */

export const YOIN_SHELL_LAYOUT = {
  gap: 8,
  railCollapsed: 76,
  libraryMinOpen: 264,
  libraryDefault: 320,
  libraryMaxShare: 0.45,
  snapToRail: 170,
  gutterPillWidth: 2,
  gutterPillVerticalPadding: 24,
} as const;

export const YOIN_DESKTOP_FEEL = {
  hoverAlpha: 0.08,
  pressAlpha: 0.12,
  disableRipple: true,
  scrollbarThickness: 8,
  scrollbarMinimalHeight: 32,
  scrollbarHoverDurationMs: 0,
  scrollbarUnhoverAlpha: 0.25,
  scrollbarHoverAlpha: 0.5,
} as const;

export const YOIN_DESKTOP_MOTION = {
  desktopSpatialStiffness: 10_000,
  desktopDefaultEffectsStiffness: 6_000,
  desktopSlowEffectsStiffness: 2_500,
  desktopSurfaceExitStiffness: 8_000,
  desktopMorphStiffness: 3_800,
  desktopAmbientStiffness: 380,
  desktopSwapStiffness: 500,
  fastEffectsSnap: true,
} as const;

export const YOIN_TYPOGRAPHY = {
  fontFamily: "Google Sans Flex",
  displayOpticalSize: 72,
  displayOpticalSizeMinPt: 24,
  defaultTracking: 0,
  labelMediumTracking: 0.1,
  labelSmallTracking: 0.1,
  tabularFiguresFeature: "tnum",
} as const;

/** Clamps a dragged sidebar width using `ShellLayout.kt` bounds and rail snap threshold. */
export function clampYoinSidebarWidth(rawWidth: number, viewportWidth: number): {
  readonly width: number;
  readonly collapsed: boolean;
} {
  if (rawWidth < YOIN_SHELL_LAYOUT.snapToRail) {
    return { width: YOIN_SHELL_LAYOUT.railCollapsed, collapsed: true };
  }
  const maxOpen = Math.max(
    YOIN_SHELL_LAYOUT.libraryMinOpen,
    Math.round(viewportWidth * YOIN_SHELL_LAYOUT.libraryMaxShare),
  );
  return {
    width: Math.max(YOIN_SHELL_LAYOUT.libraryMinOpen, Math.min(maxOpen, Math.round(rawWidth))),
    collapsed: false,
  };
}

/** Style fragment enabling tabular lining figures (`YoinType.kt` `withTabularFigures`). */
export function withTabularFiguresStyle(): { readonly fontVariant: readonly ["tabular-nums"] } {
  return { fontVariant: ["tabular-nums"] };
}
