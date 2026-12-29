/**
 * NSH-68 R65 Neon Global Motion Closure Suite:
 * Verifies unified `nsh-m3@0.3.3` Expressive Motion token convergence and strict
 * `reducedMotion` / 4-tier degradation across all 5 global interaction domains:
 * 1. Cards & Local Ranking (`PtiloCardMotion`, `PtiloLocalRankingMotion`)
 * 2. Global Carousel (`VenireGlobalCarousel`)
 * 3. Detail Sidebar 4 Modes (`PtiloDetailSidebarModes`)
 * 4. Bottom Bubbles & Mobile Floating Dock (`VenireEnergyFloatingDock`, `VenireBubbleInlineEntry`, `VenireSidebarWorkspaceBubbles`)
 * 5. Dialogs / Side Drawers / Popovers (`ptilo_expressive_dialog_shell`, `VenireNonModalSideDrawer`, `VenireWorkspaceSwitcherPopover`)
 */

import { describe, expect, test } from "nsh/test";
import {
  NSH_M3_MOTION_TOKENS,
  VENIRE_CRITICAL_SPRINGS,
  buildVenireTransitionStyle,
  dampingRatioOf,
  isCriticallyDamped,
  resolveBridgedM3LayoutSpring,
  resolveVenireMotionSpec,
} from "../packages/venire-ui/src/components/expressive/expressive_motion";
import {
  evalBookmarkHeartScale,
  resolvePtiloCardEnterStyle,
  resolvePtiloCardMotionSpec,
  resolvePtiloCardTransform,
} from "../packages/venire-ui/src/components/cards/PtiloCardMotion";
import {
  PTILO_LOCAL_RANKING_MOTION,
  evalRankingProgress,
  resolveLocalRankingMotionSpec,
} from "../packages/venire-ui/src/components/local_ranking/PtiloLocalRankingMotion";
import {
  VenireGlobalCarousel,
  resolveCarouselDotTransitionStyle,
  resolveCarouselProgress,
  resolveCarouselSlideStyle,
  resolveCarouselTransitionSpec,
} from "../packages/venire-ui/src/components/carousel/VenireGlobalCarousel";
import {
  resolveDetailSidebarM3Token,
  resolveDetailSidebarMotionSpec,
  resolveDetailSidebarPanelStyle,
  type PtiloDetailSidebarMode,
} from "../packages/venire-ui/src/components/detail/PtiloDetailSidebarModes";
import {
  VenireEnergyFloatingDock,
  resolveMobileDockIndicatorStyle,
  resolveMobileDockM3Token,
  resolveMobileDockMotionSpec,
} from "../packages/venire-ui/src/components/mobile/VenireEnergyFloatingDock";
import {
  VenireBubbleInlineEntry,
  resolveInlineBubbleM3Token,
  resolveInlineBubbleMotionSpec,
  resolveInlineBubbleProgress,
  resolveInlineBubbleTransitionStyle,
} from "../packages/venire-ui/src/components/bubbles/VenireBubbleInlineEntry";
import {
  resolveSidebarBubbleMotionSpec,
  resolveSidebarBubbleProgress,
} from "../packages/venire-ui/src/components/bubbles/VenireSidebarWorkspaceBubbles";
import {
  Tree_PtiloExpressiveDialogShell_build,
  resolveDialogShellMotionSpec,
  resolveDialogShellPanelStyle,
} from "../packages/venire-ui/src/components/settings/ptilo_expressive_dialog_shell";
import {
  resolveSideDrawerMotionSpec,
} from "../packages/venire-ui/src/components/expressive/VenireNonModalSideDrawer";
import {
  resolveWorkspaceSwitcherMotionSpec,
} from "../packages/venire-ui/src/components/bubbles/VenireWorkspaceSwitcherPopover";

describe("NSH-68 R65 · Global M3 Expressive Motion Closure", () => {
  test("all canonical springs remain critically damped with zero overshoot", () => {
    expect(NSH_M3_MOTION_TOKENS.length).toBe(6);
    for (const spring of Object.values(VENIRE_CRITICAL_SPRINGS)) {
      expect(isCriticallyDamped(spring)).toBe(true);
      expect(dampingRatioOf(spring)).toBeGreaterThanOrEqual(0.999);
    }
    const richStyle = buildVenireTransitionStyle(
      resolveVenireMotionSpec("surfaceCard", "rich"),
      "opacity, transform",
    );
    expect(richStyle.transitionProperty).toBe("opacity, transform");
    expect(richStyle.transitionDuration).toBe("240ms");

    const reducedStyle = buildVenireTransitionStyle(
      resolveVenireMotionSpec("surfaceCard", "reduced"),
      "opacity, transform",
    );
    expect(reducedStyle.transitionProperty).toBe("opacity");

    const offStyle = buildVenireTransitionStyle(
      resolveVenireMotionSpec("surfaceCard", "rich", true),
      "opacity, transform",
    );
    expect(offStyle.transitionDuration).toBeUndefined();
  });

  test("1. Cards & Local Ranking converge on unified bridge with reducedMotion snap", () => {
    expect(PTILO_LOCAL_RANKING_MOTION.progressSweep.m3Token).toBe("defaultSpatial");
    expect(PTILO_LOCAL_RANKING_MOTION.fastSpatial.m3Token).toBe("fastSpatial");

    const richRank = resolveLocalRankingMotionSpec("progressSweep", "rich");
    expect(isCriticallyDamped(richRank.spring)).toBe(true);
    expect(evalRankingProgress(0, richRank)).toBeCloseTo(0.2, 4);
    expect(evalRankingProgress(240, richRank)).toBeCloseTo(0.85, 4);

    const offRank = resolveLocalRankingMotionSpec("progressSweep", "rich", false, true);
    expect(offRank.isInstant).toBe(true);
    expect(evalRankingProgress(10, offRank)).toBeCloseTo(0.85, 4);

    const offCard = resolvePtiloCardMotionSpec("enter", "rich", false, true);
    expect(resolvePtiloCardEnterStyle(0.3, 4, offCard)).toEqual({
      opacity: 1,
      translateY: 0,
      scale: 1,
      delayMs: 0,
    });
    expect(resolvePtiloCardTransform(0.8, true, offCard)).toBeUndefined();
    expect(evalBookmarkHeartScale(60, offCard)).toBe(1);
  });

  test("2. Global Carousel converges on mediaStage/slowSpatial with slide & dot degradation", () => {
    const rich = resolveCarouselTransitionSpec("rich", false, false);
    expect(rich.m3Token).toBe("slowSpatial");
    expect(isCriticallyDamped(rich.spring)).toBe(true);
    expect(rich.layoutSpring).not.toBeNull();
    expect(resolveCarouselProgress(0, rich)).toBe(0);
    expect(resolveCarouselProgress(1, rich)).toBe(1);
    const richSlide = resolveCarouselSlideStyle(1, 0.5, rich);
    expect(richSlide.transform).toContain("translateX(");
    expect(richSlide.transitionProperty).toBe("opacity, transform");
    expect(resolveCarouselDotTransitionStyle(rich).transitionDuration).toBe("300ms");

    const reduced = resolveCarouselTransitionSpec("reduced", false, false);
    expect(reduced.enableSpatialTransform).toBe(false);
    expect(resolveCarouselSlideStyle(1, 0.5, reduced).transform).toBeUndefined();
    expect(resolveCarouselDotTransitionStyle(reduced).transitionProperty).toBe("opacity");

    for (const off of [
      resolveCarouselTransitionSpec("off", false, false),
      resolveCarouselTransitionSpec("rich", true, false),
      resolveCarouselTransitionSpec("rich", false, true),
    ]) {
      expect(off.isInstant).toBe(true);
      expect(off.durationMs).toBe(0);
      expect(off.layoutSpring).toBeNull();
      expect(resolveCarouselSlideStyle(1, 0.4, off)).toEqual({ opacity: 1 });
      expect(resolveCarouselDotTransitionStyle(off)).toEqual({});
    }
    expect(typeof VenireGlobalCarousel).toBe("function");
  });

  test("3. Detail Sidebar 4 modes preserve critically-damped curves and instant reducedMotion", () => {
    const modes: readonly PtiloDetailSidebarMode[] = [
      "dockedLeft",
      "dockedRight",
      "floatingCenter",
      "fullFloating",
    ];
    for (const mode of modes) {
      const token = resolveDetailSidebarM3Token(mode);
      expect(NSH_M3_MOTION_TOKENS.includes(token)).toBe(true);
      const rich = resolveDetailSidebarMotionSpec(mode, "rich");
      expect(isCriticallyDamped(rich.spring)).toBe(true);
      expect(resolveDetailSidebarPanelStyle(mode, 0.5, true, rich).transform).toBeDefined();

      const off = resolveDetailSidebarMotionSpec(mode, "rich", false, true);
      const offStyle = resolveDetailSidebarPanelStyle(mode, 0.5, true, off);
      expect(offStyle.opacity).toBe(1);
      expect(offStyle.transform).toBeUndefined();
      expect(offStyle.transitionDuration).toBeUndefined();
    }
  });

  test("4. Bottom Bubbles & Mobile Floating Dock converge on navTab/navWorkspace/microEffect", () => {
    expect(resolveMobileDockM3Token("tab")).toBe("defaultSpatial");
    expect(resolveMobileDockM3Token("workspaceOrb")).toBe("slowSpatial");
    expect(resolveInlineBubbleM3Token()).toBe("fastEffects");

    const richDock = resolveMobileDockMotionSpec("tab", "rich");
    expect(isCriticallyDamped(richDock.spring)).toBe(true);
    expect(resolveMobileDockIndicatorStyle(richDock).transitionProperty).toBe(
      "flex, background-color, opacity",
    );

    const reducedDock = resolveMobileDockMotionSpec("tab", "reduced");
    expect(resolveMobileDockIndicatorStyle(reducedDock).transitionProperty).toBe("opacity");

    const offDock = resolveMobileDockMotionSpec("tab", "rich", false, true);
    expect(offDock.isInstant).toBe(true);
    expect(resolveMobileDockIndicatorStyle(offDock)).toEqual({});

    const richInline = resolveInlineBubbleMotionSpec("rich");
    expect(resolveInlineBubbleProgress(0.45, true, richInline)).toBeCloseTo(0.45, 5);
    expect(resolveBridgedM3LayoutSpring("microEffect", "rich")).not.toBeNull();

    const offInline = resolveInlineBubbleMotionSpec("rich", false, true);
    expect(offInline.isInstant).toBe(true);
    expect(resolveInlineBubbleProgress(0.45, true, offInline)).toBe(1);
    expect(resolveInlineBubbleProgress(0.45, false, offInline)).toBe(0);
    expect(resolveInlineBubbleTransitionStyle(offInline)).toEqual({});

    const offSidebarBubble = resolveSidebarBubbleMotionSpec("bar", "rich", false, true);
    expect(resolveSidebarBubbleProgress(0.4, 1, offSidebarBubble)).toBe(1);
    expect(typeof VenireEnergyFloatingDock).toBe("function");
    expect(typeof VenireBubbleInlineEntry).toBe("function");
  });

  test("5. Dialog Shell, Side Drawer & Popover share overlay tokens and instant reducedMotion", () => {
    const richDialog = resolveDialogShellMotionSpec("rich", false, false);
    expect(richDialog.m3Token).toBe("fastSpatial");
    expect(isCriticallyDamped(richDialog.spring)).toBe(true);
    expect(richDialog.layoutSpring).not.toBeNull();
    const midDialog = resolveDialogShellPanelStyle(0.5, true, richDialog);
    expect(midDialog.transform).toContain("scale(");
    expect(midDialog.transitionDuration).toBe("240ms");

    const offDialog = resolveDialogShellMotionSpec("rich", false, true);
    expect(offDialog.isInstant).toBe(true);
    expect(offDialog.layoutSpring).toBeNull();
    expect(resolveDialogShellPanelStyle(0.5, true, offDialog)).toEqual({ opacity: 1 });
    expect(resolveDialogShellPanelStyle(0.5, false, offDialog)).toEqual({ opacity: 0 });

    expect(resolveSideDrawerMotionSpec("rich", false, true).isInstant).toBe(true);
    expect(resolveWorkspaceSwitcherMotionSpec("rich", false, true).isInstant).toBe(true);
    expect(typeof Tree_PtiloExpressiveDialogShell_build).toBe("function");
  });
});
