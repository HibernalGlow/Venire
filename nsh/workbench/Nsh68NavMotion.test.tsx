/**
 * NSH-68 R64 unit tests:
 * - Topbar / segmented tabs (`VenireSegmentedBar` + `PtiloTopBar`) motion tokens & `reducedMotion`
 * - Sidebar rail / nav item / workspace (`VenireSidebar`) motion tokens & `reducedMotion`
 * - Detail sidebar 4-mode transitions (`PtiloDetailSidebarModes`) spring/curve & `reducedMotion`
 */

import { describe, expect, test } from "nsh/test";
import {
  VenireSegmentedBar,
  resolveSegmentedIndicatorIndex,
  resolveTopBarNavM3Token,
  resolveTopBarNavMotionRole,
  resolveTopBarNavMotionSpec,
  sampleSegmentedMotionProgress,
} from "../packages/venire-ui/src/components/chrome/VenireSegmentedBar";
import { PtiloTopBar } from "../packages/venire-ui/src/components/chrome/PtiloTopBar";
import {
  VenireSidebar,
  computeElasticIndicatorFrame,
  computeSidebarRailWidth,
  computeSidebarSelectedIndicatorTop,
  resolveSidebarM3MotionToken,
  resolveSidebarMotionRole,
  resolveSidebarMotionSpec,
  resolveSidebarRailProgress,
  resolveSidebarTransitionStyle,
} from "../packages/venire-ui/src/components/sidebar/VenireSidebar";
import { computeNavigationHighlightGeometry } from "../packages/venire-ui/src/components/expressive/VenireNavigationHighlightLayer";
import { buildRossiMobileDockTabs, buildRossiSidebarDestinations } from "./src/rossiContract";
import { buildXMobileDockTabs, buildXSidebarDestinations } from "./src/xContract";
import { buildQuillSidebarDestinations } from "./src/quillContract";
import {
  PtiloDetailSidebarModes,
  computeDetailSidebarPanelTransform,
  resolveDetailSidebarM3Token,
  resolveDetailSidebarMotionRole,
  resolveDetailSidebarMotionSpec,
  resolveDetailSidebarPanelStyle,
  resolveDetailSidebarProgress,
  resolveDetailSidebarTransitionStyle,
  type PtiloDetailSidebarMode,
} from "../packages/venire-ui/src/components/detail/PtiloDetailSidebarModes";
import {
  buildVenireLayoutSpring,
  dampingRatioOf,
  isCriticallyDamped,
  resolveBridgedM3LayoutSpring,
} from "../packages/venire-ui/src/components/expressive/expressive_motion";

describe("NSH-68 R64 · TopBar / VenireSegmentedBar motion tokens", () => {
  test("maps targets to canonical Venire roles and nsh-m3@0.3.3 MotionToken", () => {
    expect(resolveTopBarNavMotionRole("tab")).toBe("navTab");
    expect(resolveTopBarNavMotionRole("layout")).toBe("navTab");
    expect(resolveTopBarNavMotionRole("workspace")).toBe("navWorkspace");
    expect(resolveTopBarNavMotionRole("overflow")).toBe("overlayPopover");

    expect(resolveTopBarNavM3Token("tab")).toBe("defaultSpatial");
    expect(resolveTopBarNavM3Token("workspace")).toBe("slowSpatial");
    expect(resolveTopBarNavM3Token("overflow")).toBe("fastSpatial");
  });

  test("uses critically-damped zero-overshoot springs in standard/rich tiers", () => {
    for (const target of ["tab", "workspace", "overflow", "layout"] as const) {
      const spec = resolveTopBarNavMotionSpec(target, "rich");
      expect(spec.isInstant).toBe(false);
      expect(spec.enableSpatialTransform).toBe(true);
      expect(spec.durationMs).toBeGreaterThan(0);
      expect(isCriticallyDamped(spec.spring)).toBe(true);
      expect(dampingRatioOf(spec.spring)).toBeGreaterThanOrEqual(0.999);
    }
  });

  test("snaps indicator index and disables duration under reducedMotion / off", () => {
    const explicitReduced = resolveTopBarNavMotionSpec("tab", "rich", false, true);
    const sysReduced = resolveTopBarNavMotionSpec("tab", "rich", true, false);
    const tierOff = resolveTopBarNavMotionSpec("tab", "off");

    for (const spec of [explicitReduced, sysReduced, tierOff]) {
      expect(spec.isInstant).toBe(true);
      expect(spec.durationMs).toBe(0);
      expect(spec.enableSpatialTransform).toBe(false);
      expect(resolveSegmentedIndicatorIndex(0.35, 2, spec)).toBe(2);
      expect(sampleSegmentedMotionProgress(0, 240, 380, 39, spec)).toBe(0);
      expect(sampleSegmentedMotionProgress(40, 240, 380, 39, spec)).toBe(1);
    }

    const richSpec = resolveTopBarNavMotionSpec("tab", "rich");
    expect(resolveSegmentedIndicatorIndex(0.35, 2, richSpec)).toBe(0.35);
    const tMid = sampleSegmentedMotionProgress(120, 240, 380, 39, richSpec);
    expect(tMid).toBeGreaterThan(0);
    expect(tMid).toBeLessThanOrEqual(1);
  });

  test("exports components cleanly", () => {
    expect(typeof VenireSegmentedBar).toBe("function");
    expect(typeof PtiloTopBar).toBe("function");
  });
});

describe("NSH-68 R64 · VenireSidebar motion tokens & reducedMotion", () => {
  test("maps rail/workspace/navItem to nsh-m3@0.3.3 MotionToken", () => {
    expect(resolveSidebarMotionRole("rail")).toBe("navWorkspace");
    expect(resolveSidebarMotionRole("workspace")).toBe("navWorkspace");
    expect(resolveSidebarMotionRole("navItem")).toBe("navTab");

    expect(resolveSidebarM3MotionToken("rail")).toBe("slowSpatial");
    expect(resolveSidebarM3MotionToken("workspace")).toBe("slowSpatial");
    expect(resolveSidebarM3MotionToken("navItem")).toBe("defaultSpatial");
  });

  test("rail progress & width snap under reducedMotion / off and transition in rich", () => {
    const rich = resolveSidebarMotionSpec("rail", "rich");
    expect(rich.isInstant).toBe(false);
    expect(isCriticallyDamped(rich.spring)).toBe(true);
    expect(resolveSidebarRailProgress(0.5, true, rich)).toBe(0.5);
    expect(computeSidebarRailWidth(0.5, true, rich)).toBe(142);
    expect(resolveSidebarTransitionStyle(rich).transitionProperty).toBe("opacity");

    const reducedTier = resolveSidebarMotionSpec("rail", "reduced");
    expect(reducedTier.isInstant).toBe(false);
    expect(reducedTier.enableSpatialTransform).toBe(false);
    expect(reducedTier.durationMs).toBeLessThanOrEqual(150);
    expect(resolveSidebarTransitionStyle(reducedTier).transitionProperty).toBe("opacity");
    expect(resolveSidebarRailProgress(0.4, true, reducedTier)).toBe(1);
    expect(resolveSidebarRailProgress(0.6, false, reducedTier)).toBe(0);

    for (const off of [
      resolveSidebarMotionSpec("rail", "off"),
      resolveSidebarMotionSpec("rail", "rich", true, false),
      resolveSidebarMotionSpec("rail", "rich", false, true),
    ]) {
      expect(off.isInstant).toBe(true);
      expect(off.durationMs).toBe(0);
      expect(computeSidebarRailWidth(0.25, true, off)).toBe(220);
      expect(computeSidebarRailWidth(0.75, false, off)).toBe(64);
      expect(resolveSidebarTransitionStyle(off).transitionDuration).toBeUndefined();
      expect(buildVenireLayoutSpring("navWorkspace", "rich", true)).toBeNull();
      expect(resolveBridgedM3LayoutSpring("navWorkspace", "rich", true)).toBeNull();
    }

    expect(typeof VenireSidebar).toBe("function");
  });
});

describe("NSH-68 R64 · PtiloDetailSidebarModes 4-mode spring/curve transitions", () => {
  const ALL_MODES: readonly PtiloDetailSidebarMode[] = [
    "dockedLeft",
    "dockedRight",
    "floatingCenter",
    "fullFloating",
  ];

  test("maps all 4 modes to semantic roles and nsh-m3@0.3.3 MotionToken", () => {
    expect(resolveDetailSidebarMotionRole("dockedLeft")).toBe("navWorkspace");
    expect(resolveDetailSidebarMotionRole("dockedRight")).toBe("navWorkspace");
    expect(resolveDetailSidebarMotionRole("floatingCenter")).toBe("overlayDialog");
    expect(resolveDetailSidebarMotionRole("fullFloating")).toBe("overlaySheet");

    expect(resolveDetailSidebarM3Token("dockedLeft")).toBe("slowSpatial");
    expect(resolveDetailSidebarM3Token("dockedRight")).toBe("slowSpatial");
    expect(resolveDetailSidebarM3Token("floatingCenter")).toBe("fastSpatial");
    expect(resolveDetailSidebarM3Token("fullFloating")).toBe("defaultSpatial");
  });

  test("produces critically-damped zero-overshoot progression across 4 modes", () => {
    for (const mode of ALL_MODES) {
      const spec = resolveDetailSidebarMotionSpec(mode, "rich");
      expect(spec.isInstant).toBe(false);
      expect(isCriticallyDamped(spec.spring)).toBe(true);
      expect(dampingRatioOf(spec.spring)).toBeGreaterThanOrEqual(0.999);

      const p0 = resolveDetailSidebarProgress(0, true, spec);
      const pMid = resolveDetailSidebarProgress(0.5, true, spec);
      const p1 = resolveDetailSidebarProgress(1, true, spec);
      expect(p0).toBe(0);
      expect(pMid).toBeGreaterThan(0);
      expect(pMid).toBeLessThanOrEqual(1);
      expect(p1).toBe(1);

      const styleMid = resolveDetailSidebarPanelStyle(mode, 0.5, true, spec);
      expect(styleMid.opacity).toBeCloseTo(pMid, 4);
      expect(styleMid.transform).toBeDefined();
      expect(styleMid.transitionProperty).toBe("opacity, transform");
    }
  });

  test("degrades strictly under reducedMotion, systemReducedMotion, and off tier", () => {
    for (const mode of ALL_MODES) {
      const explicitOff = resolveDetailSidebarMotionSpec(mode, "rich", false, true);
      const sysOff = resolveDetailSidebarMotionSpec(mode, "rich", true, false);
      const tierOff = resolveDetailSidebarMotionSpec(mode, "off");

      for (const spec of [explicitOff, sysOff, tierOff]) {
        expect(spec.isInstant).toBe(true);
        expect(spec.durationMs).toBe(0);
        expect(spec.enableSpatialTransform).toBe(false);
        expect(computeDetailSidebarPanelTransform(mode, spec)).toBeUndefined();
        expect(resolveDetailSidebarTransitionStyle(spec).transitionDuration).toBeUndefined();

        const openStyle = resolveDetailSidebarPanelStyle(mode, 0.3, true, spec);
        expect(openStyle.opacity).toBe(1);
        expect(openStyle.transform).toBeUndefined();

        const closedStyle = resolveDetailSidebarPanelStyle(mode, 0.7, false, spec);
        expect(closedStyle.opacity).toBe(0);
        expect(closedStyle.transform).toBeUndefined();
      }

      const reduced = resolveDetailSidebarMotionSpec(mode, "reduced");
      expect(reduced.enableSpatialTransform).toBe(false);
      expect(reduced.durationMs).toBeLessThanOrEqual(150);
      expect(resolveDetailSidebarTransitionStyle(reduced).transitionProperty).toBe("opacity");
      expect(resolveDetailSidebarPanelStyle(mode, 0.5, true, reduced).transform).toBeUndefined();
    }

    expect(typeof PtiloDetailSidebarModes).toBe("function");
  });
});

describe("Sidebar & mobile dock shapes + elastic indicator parity", () => {
  test("VenireNavigationHighlight geometry matches Flutter Energy/Calm and onSolid math", () => {
    const gEnergy = computeNavigationHighlightGeometry({
      width: 120,
      height: 52,
      energy: true,
      onSolid: true,
      tint: "#FF88AA",
      overlap: 1,
      strength: 1,
      pulse: 0,
    });
    expect(gEnergy.front).not.toBeNull();
    expect((gEnergy.front as { color: string }).color).toBe("#FFFFFF");
    expect(gEnergy.back.color).toBe("#FF88AA");
    expect(gEnergy.back.opacity).toBeCloseTo(0.16, 4);

    const gCalm = computeNavigationHighlightGeometry({
      width: 196,
      height: 40,
      energy: false,
      onSolid: false,
      tint: "#446633",
      overlap: 0,
      strength: 1,
      pulse: 0,
    });
    expect("color" in gCalm.front).toBe(false);
    expect(gCalm.back.opacity).toBeCloseTo(0.21, 4);
  });

  test("VenireSidebar elastic indicator stretches mid-flight and settles at exact stride", () => {
    const mid = computeElasticIndicatorFrame(42, 130, 0.45);
    expect(mid.height).toBeGreaterThan(16);
    const end = computeElasticIndicatorFrame(42, 130, 1);
    expect(end.top).toBe(130);
    expect(end.height).toBe(16);
    const top = computeSidebarSelectedIndicatorTop(
      [
        {
          title: "探索",
          items: [
            { id: "a", label: "A", glyph: "sparkle", group: "探索", family: "blue" },
            { id: "b", label: "B", glyph: "apps", group: "探索", family: "blue" },
          ],
        },
      ],
      "b",
    );
    expect(top?.top).toBe(28 + 44 + 14);
  });

  test("Rossi, X, and Telegram destinations all provide deterministic layers", () => {
    for (const item of [
      ...buildRossiSidebarDestinations(true),
      ...buildRossiMobileDockTabs(false),
      ...buildXSidebarDestinations(),
      ...buildXMobileDockTabs(),
      ...buildQuillSidebarDestinations(),
    ]) {
      expect(item.layers?.back).toBeTruthy();
      expect(item.layers?.front).toBeTruthy();
      expect(item.layers?.back).not.toBe(item.layers?.front);
    }
  });
});
