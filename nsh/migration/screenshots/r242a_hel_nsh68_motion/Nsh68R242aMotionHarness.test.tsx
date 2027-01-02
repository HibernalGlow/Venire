import { describe, expect, open, test } from "nsh/test";
import { M3 } from "nsh-m3";
import {
  NSH_M3_MOTION_TOKENS,
  VENIRE_CRITICAL_SPRINGS,
  VENIRE_MOTION_CURVES,
  VENIRE_MOTION_DURATIONS,
  VENIRE_ROLE_TO_M3_MOTION_TOKEN,
  buildVenireLayoutSpring,
  buildVenireTransitionStyle,
  dampingRatioOf,
  evaluateVenireSpringCurve,
  formatVenireNshSpring,
  isCriticallyDamped,
  resolveBridgedM3LayoutSpring,
  resolveM3MotionToken,
  resolveVenireMotionSpec,
  type VenireMotionRole as ExpressiveMotionRole,
  type VenireMotionTier,
} from "../../../packages/venire-ui/src/components/expressive/expressive_motion";
import {
  ALL_VENIRE_MOTION_ROLES,
  buildVisibilityAwareMotionStyle,
  exportMotionConfigSnapshot,
  getMotionGpuBudget,
  isMotionGpuBudgetSafe,
  sanitizeCompositorProperties,
} from "../../../packages/venire-ui/src/components/expressive/motion_core_adapter";
import {
  VenireMotionRole,
  VenireMotionTheme,
} from "../../../packages/venire-ui/src/components/expressive/motion_parity";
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
  resolveWorkspaceSwitcherMotionSpec,
  resolveWorkspaceSwitcherPopoverClasses,
} from "../../../packages/venire-ui/src/components/bubbles/VenireWorkspaceSwitcherPopover";

const ALL_ROLES: readonly ExpressiveMotionRole[] = [...ALL_VENIRE_MOTION_ROLES];

describe("NSH-68 R242A Global Motion & Core Adapter Verification", () => {
  test("1. nsh-m3@0.3.3 MotionToken inventory, curves & 12-role bridge", () => {
    expect(NSH_M3_MOTION_TOKENS).toEqual([
      "fastSpatial",
      "defaultSpatial",
      "slowSpatial",
      "fastEffects",
      "defaultEffects",
      "slowEffects",
    ]);
    expect(VENIRE_MOTION_CURVES.standardDecelerate).toBe("cubic-bezier(0.2, 0, 0, 1)");
    expect(VENIRE_MOTION_CURVES.effectsEaseOut).toBe("ease-out");
    expect(VENIRE_MOTION_DURATIONS.snappyPress).toBe(140);
    expect(Object.keys(VenireMotionRole)).toEqual([...ALL_ROLES]);
    expect(Object.keys(VENIRE_ROLE_TO_M3_MOTION_TOKEN)).toEqual([...ALL_ROLES]);
    for (const role of ["microEffect", "contentState"] as const) {
      const bridged = resolveBridgedM3LayoutSpring(role, "rich", false);
      expect(bridged).not.toBeNull();
      expect(bridged?.duration).toBe(M3.layoutSpring(resolveM3MotionToken(role)).duration);
      expect(resolveBridgedM3LayoutSpring(role, "rich", true)).toBeNull();
    }
  });

  test("2. Critically-damped zero-overshoot springs & monotonic curves", () => {
    for (const spring of Object.values(VENIRE_CRITICAL_SPRINGS)) {
      expect(isCriticallyDamped(spring)).toBe(true);
      expect(dampingRatioOf(spring)).toBeGreaterThanOrEqual(0.999);
      let prev = 0;
      for (const t of [0, 0.13, 0.27, 0.4, 0.67, 1.0]) {
        const v = evaluateVenireSpringCurve(spring, t);
        expect(v).toBeGreaterThanOrEqual(prev - 1e-9);
        expect(v).toBeLessThanOrEqual(1);
        prev = v;
      }
      expect(formatVenireNshSpring(spring)).toBe(`spring(${spring.stiffness}, ${spring.damping}, ${spring.mass})`);
    }
  });

  test("3. MotionCoreSnapshot GPU redlines & invisible-animation pausing", () => {
    for (const tier of ["off", "reduced", "standard", "rich"] as const) {
      const budget = getMotionGpuBudget(tier);
      expect(isMotionGpuBudgetSafe(budget)).toBe(true);
      const snap = exportMotionConfigSnapshot(tier, false);
      expect(snap.roles.length).toBe(12);
      expect(snap.effectiveTier).toBe(tier);
      // Hidden elements must pause transitions
      expect(buildVisibilityAwareMotionStyle("navTab", tier, false)).toEqual({});
    }
    expect(sanitizeCompositorProperties("width, height, opacity, transform")).toBe("opacity, transform");
    expect(exportMotionConfigSnapshot("rich", true).effectiveTier).toBe("off");
  });

  test("4. VenireMotionTheme 4-tier durations & reducedMotion degradation", () => {
    const rich = VenireMotionTheme.of("rich");
    expect(rich.spatialDurationMs).toBe(VENIRE_MOTION_DURATIONS.themeSpatial);
    expect(rich.effectsDurationMs).toBe(VENIRE_MOTION_DURATIONS.themeEffects);
    expect(rich.effectiveSpatial(true)).toBe(0);
    expect(rich.effectiveEffects(true)).toBe(0);
    const reduced = VenireMotionTheme.of("reduced");
    expect(reduced.enableSpatial).toBe(false);
    expect(reduced.effectiveSpatialCurve()).toBe(VENIRE_MOTION_CURVES.effectsEaseOut);
  });

  test("5. Carousel, Detail Sidebar 4 modes & WorkspaceSwitcher reducedMotion", () => {
    const offCar = resolveCarouselTransitionSpec("rich", false, true);
    expect(resolveCarouselProgress(0.5, offCar)).toBe(1);
    expect(resolveCarouselSlideStyle(1, 0.5, offCar)).toEqual({ opacity: 1 });
    expect(resolveCarouselDotTransitionStyle(offCar)).toEqual({});
    const modes: readonly PtiloDetailSidebarMode[] = ["dockedLeft", "dockedRight", "floatingCenter", "fullFloating"];
    for (const m of modes) {
      expect(NSH_M3_MOTION_TOKENS.includes(resolveDetailSidebarM3Token(m))).toBe(true);
      const st = resolveDetailSidebarPanelStyle(m, 0.4, true, resolveDetailSidebarMotionSpec(m, "rich", false, true));
      expect(st.opacity).toBe(1);
      expect(st.transform).toBeUndefined();
    }
    expect(resolveWorkspaceSwitcherPopoverClasses(resolveWorkspaceSwitcherMotionSpec("rich", false, true)).popupClass).toBe("");
    const tiers: readonly VenireMotionTier[] = ["off", "reduced", "standard", "rich"];
    for (const tier of tiers) {
      const expr = resolveVenireMotionSpec("surfaceCard", tier, false);
      if (tier === "off") {
        expect(buildVenireLayoutSpring("surfaceCard", tier, false)).toBeNull();
        expect(buildVenireTransitionStyle(expr, "opacity, transform")).toEqual({});
      }
    }
  });

  test("6. Capture desktop reducedMotion parity stage (960x605)", async () => {
    const desktopReduced = await open("./DesktopReducedStage.tsx", {
      platform: "macos",
      width: 960,
      height: 605,
    });
    expect(desktopReduced.texts()).toContain("reducedMotion=true · 瞬时落位零变换");
    await desktopReduced.screenshot("nsh/desktop_reduced_motion.png");
  });
});
