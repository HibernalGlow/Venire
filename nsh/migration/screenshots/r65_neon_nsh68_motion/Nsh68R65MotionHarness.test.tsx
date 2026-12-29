import { describe, expect, open, test } from "nsh/test";
import {
  NSH_M3_MOTION_TOKENS,
  VENIRE_CRITICAL_SPRINGS,
  buildVenireTransitionStyle,
  dampingRatioOf,
  isCriticallyDamped,
  resolveBridgedM3LayoutSpring,
  resolveM3MotionToken,
  resolveVenireMotionSpec,
} from "../../../packages/venire-ui/src/components/expressive/expressive_motion";
import {
  evalBookmarkHeartScale,
  resolvePtiloCardEnterStyle,
  resolvePtiloCardMotionSpec,
  resolvePtiloCardTransform,
} from "../../../packages/venire-ui/src/components/cards/PtiloCardMotion";
import {
  PTILO_LOCAL_RANKING_MOTION,
  evalRankingProgress,
  resolveLocalRankingMotionSpec,
} from "../../../packages/venire-ui/src/components/local_ranking/PtiloLocalRankingMotion";
import {
  resolveCarouselDotTransitionStyle,
  resolveCarouselProgress,
  resolveCarouselSlideStyle,
  resolveCarouselTransitionSpec,
} from "../../../packages/venire-ui/src/components/carousel/VenireGlobalCarousel";
import {
  resolveDetailSidebarM3Token,
  resolveDetailSidebarMotionSpec,
  resolveDetailSidebarPanelStyle,
  type PtiloDetailSidebarMode,
} from "../../../packages/venire-ui/src/components/detail/PtiloDetailSidebarModes";
import {
  resolveMobileDockIndicatorStyle,
  resolveMobileDockM3Token,
  resolveMobileDockMotionSpec,
} from "../../../packages/venire-ui/src/components/mobile/VenireEnergyFloatingDock";
import {
  resolveInlineBubbleM3Token,
  resolveInlineBubbleMotionSpec,
  resolveInlineBubbleProgress,
  resolveInlineBubbleTransitionStyle,
} from "../../../packages/venire-ui/src/components/bubbles/VenireBubbleInlineEntry";
import {
  resolveSidebarBubbleMotionSpec,
  resolveSidebarBubbleProgress,
} from "../../../packages/venire-ui/src/components/bubbles/VenireSidebarWorkspaceBubbles";
import {
  resolveDialogShellMotionSpec,
  resolveDialogShellPanelStyle,
} from "../../../packages/venire-ui/src/components/settings/ptilo_expressive_dialog_shell";
import {
  resolveSideDrawerMotionSpec,
} from "../../../packages/venire-ui/src/components/expressive/VenireNonModalSideDrawer";
import {
  resolveWorkspaceSwitcherMotionSpec,
  resolveWorkspaceSwitcherPopoverClasses,
} from "../../../packages/venire-ui/src/components/bubbles/VenireWorkspaceSwitcherPopover";
import {
  resolveTopBarNavM3Token,
  resolveTopBarNavMotionSpec,
} from "../../../packages/venire-ui/src/components/chrome/VenireSegmentedBar";
import {
  resolveSidebarM3MotionToken,
  resolveSidebarMotionSpec,
  resolveSidebarTransitionStyle,
} from "../../../packages/venire-ui/src/components/sidebar/VenireSidebar";

describe("NSH-68 R65 Standalone Motion Closure + Parity Harness", () => {
  test("1. nsh-m3@0.3.3 MotionToken inventory & critically-damped zero-overshoot springs", () => {
    expect(NSH_M3_MOTION_TOKENS.length).toBe(6);
    for (const spring of Object.values(VENIRE_CRITICAL_SPRINGS)) {
      expect(isCriticallyDamped(spring)).toBe(true);
      expect(dampingRatioOf(spring)).toBeGreaterThanOrEqual(0.999);
    }
    expect(resolveM3MotionToken("microEffect")).toBe("fastEffects");
    expect(resolveBridgedM3LayoutSpring("microEffect", "rich")).not.toBeNull();
    expect(resolveBridgedM3LayoutSpring("microEffect", "rich", true)).toBeNull();
    expect(buildVenireTransitionStyle(resolveVenireMotionSpec("surfaceCard", "rich"), "opacity, transform").transitionDuration).toBe("240ms");
    expect(buildVenireTransitionStyle(resolveVenireMotionSpec("surfaceCard", "rich", true), "opacity, transform")).toEqual({});
  });

  test("2. Cards & Local Ranking converge on unified bridge with reducedMotion snap", () => {
    expect(PTILO_LOCAL_RANKING_MOTION.progressSweep.m3Token).toBe("defaultSpatial");
    expect(PTILO_LOCAL_RANKING_MOTION.fastSpatial.m3Token).toBe("fastSpatial");
    const richRank = resolveLocalRankingMotionSpec("progressSweep", "rich");
    expect(evalRankingProgress(0, richRank)).toBeCloseTo(0.2, 4);
    expect(evalRankingProgress(240, richRank)).toBeCloseTo(0.85, 4);
    const offRank = resolveLocalRankingMotionSpec("progressSweep", "rich", false, true);
    expect(evalRankingProgress(10, offRank)).toBeCloseTo(0.85, 4);

    const offCard = resolvePtiloCardMotionSpec("enter", "rich", false, true);
    expect(resolvePtiloCardEnterStyle(0.4, 3, offCard)).toEqual({ opacity: 1, translateY: 0, scale: 1, delayMs: 0 });
    expect(resolvePtiloCardTransform(0.7, true, offCard)).toBeUndefined();
    expect(evalBookmarkHeartScale(50, offCard)).toBe(1);
  });

  test("3. Carousel, Detail Sidebar 4 modes, TopBar & Sidebar reducedMotion degradation", () => {
    const richCar = resolveCarouselTransitionSpec("rich", false, false);
    expect(richCar.m3Token).toBe("slowSpatial");
    expect(resolveCarouselProgress(0, richCar)).toBe(0);
    expect(resolveCarouselProgress(1, richCar)).toBe(1);
    expect(resolveCarouselSlideStyle(1, 0.5, richCar).transform).toContain("translateX(");
    expect(resolveCarouselDotTransitionStyle(richCar).transitionDuration).toBe("300ms");

    const offCar = resolveCarouselTransitionSpec("rich", false, true);
    expect(offCar.isInstant).toBe(true);
    expect(resolveCarouselSlideStyle(1, 0.5, offCar)).toEqual({ opacity: 1 });
    expect(resolveCarouselDotTransitionStyle(offCar)).toEqual({});

    const modes: readonly PtiloDetailSidebarMode[] = ["dockedLeft", "dockedRight", "floatingCenter", "fullFloating"];
    for (const m of modes) {
      expect(NSH_M3_MOTION_TOKENS.includes(resolveDetailSidebarM3Token(m))).toBe(true);
      const off = resolveDetailSidebarMotionSpec(m, "rich", false, true);
      const st = resolveDetailSidebarPanelStyle(m, 0.4, true, off);
      expect(st.opacity).toBe(1);
      expect(st.transform).toBeUndefined();
      expect(st.transitionDuration).toBeUndefined();
    }

    expect(resolveTopBarNavM3Token("tab")).toBe("defaultSpatial");
    expect(resolveTopBarNavMotionSpec("tab", "rich", false, true).isInstant).toBe(true);
    expect(resolveSidebarM3MotionToken("rail")).toBe("slowSpatial");
    expect(resolveSidebarTransitionStyle(resolveSidebarMotionSpec("rail", "rich", false, true))).toEqual({});
  });

  test("4. Bottom Bubbles, Mobile Dock, Dialog Shell, Side Drawer & Popover reducedMotion", () => {
    expect(resolveMobileDockM3Token("tab")).toBe("defaultSpatial");
    expect(resolveMobileDockM3Token("workspaceOrb")).toBe("slowSpatial");
    expect(resolveMobileDockIndicatorStyle(resolveMobileDockMotionSpec("tab", "rich", false, true))).toEqual({});

    expect(resolveInlineBubbleM3Token()).toBe("fastEffects");
    const offInline = resolveInlineBubbleMotionSpec("rich", false, true);
    expect(resolveInlineBubbleProgress(0.4, true, offInline)).toBe(1);
    expect(resolveInlineBubbleTransitionStyle(offInline)).toEqual({});
    expect(resolveSidebarBubbleProgress(0.4, 1, resolveSidebarBubbleMotionSpec("bar", "rich", false, true))).toBe(1);

    const richDlg = resolveDialogShellMotionSpec("rich", false, false);
    expect(richDlg.m3Token).toBe("fastSpatial");
    expect(resolveDialogShellPanelStyle(0.5, true, richDlg).transform).toContain("scale(");
    const offDlg = resolveDialogShellMotionSpec("rich", false, true);
    expect(resolveDialogShellPanelStyle(0.5, true, offDlg)).toEqual({ opacity: 1 });

    expect(resolveSideDrawerMotionSpec("rich", false, true).isInstant).toBe(true);
    expect(resolveWorkspaceSwitcherPopoverClasses(resolveWorkspaceSwitcherMotionSpec("rich", false, true)).popupClass).toBe("");
  });

  test("5. Capture desktop, desktop reducedMotion, and mobile parity screenshots", async () => {
    const desktop = await open("./Nsh68MotionDesktopStage.tsx", {
      platform: "macos",
      width: 960,
      height: 605,
    });
    await desktop.screenshot("nsh/desktop_motion_stage.png");

    const desktopReduced = await open("./Nsh68MotionDesktopReducedStage.tsx", {
      platform: "macos",
      width: 960,
      height: 605,
    });
    await desktopReduced.screenshot("nsh/desktop_reduced_motion.png");

    const mobile = await open("./Nsh68MotionMobileStage.tsx", {
      platform: "macos",
      width: 293,
      height: 605,
    });
    await mobile.screenshot("nsh/mobile_motion_stage.png");
  });
});
