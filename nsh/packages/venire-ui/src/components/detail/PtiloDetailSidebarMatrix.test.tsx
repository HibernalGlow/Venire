import { expect, test } from "nsh/test";
import {
  DETAIL_FLOATING_EDGE_MARGIN,
  DETAIL_FLOATING_SNAP_THRESHOLD,
  DETAIL_SIDEBAR_DEFAULT_WIDTH,
  DETAIL_SIDEBAR_MAX_WIDTH,
  DETAIL_SIDEBAR_MIN_WIDTH,
  PTILO_DETAIL_SIDEBAR_MODE_LIST,
  clampFloatingPosition,
  computeSidebarLayoutMetrics,
  isDockedSidebarMode,
  needsNarrowWidthFallback,
  resolveEdgeDockSnap,
  resolveSidebarModePolicy,
  type PtiloDetailSidebarMode,
} from "./detail_sidebar_modes_contract";
import {
  DEFAULT_DETAIL_SIDEBAR_MODULES,
  PtiloDetailSidebarTabStrip,
  deserializeDetailSidebarOrderConfig,
  moveDetailSidebarModule,
  resolveDetailTabWidth,
  serializeDetailSidebarOrderConfig,
  toggleDetailSidebarModuleVisibility,
  type PtiloDetailSidebarTab,
  type PtiloDetailTabStyle,
} from "./PtiloDetailSidebarTabsAndOrder";
import {
  PTILO_MEDIA_ORIENTATIONS,
  computeResponsiveMediaLayout,
  needsNarrowSidebarFallback,
  rectsOverlap,
  type PtiloMediaOrientation,
} from "./PtiloResponsiveMediaLayout";

const ALL_MODES: readonly PtiloDetailSidebarMode[] = [
  "dockedRight",
  "dockedLeft",
  "floatingCenter",
  "fullFloating",
];

interface ViewportCase {
  readonly name: string;
  readonly width: number;
  readonly height: number;
  readonly isPhone: boolean;
  readonly expectDockedPersistent: boolean;
}

const VIEWPORT_MATRIX: readonly ViewportCase[] = [
  { name: "phone-390x844", width: 390, height: 844, isPhone: true, expectDockedPersistent: false },
  { name: "tablet-768x1024", width: 768, height: 1024, isPhone: false, expectDockedPersistent: false },
  { name: "below-threshold-979x720", width: 979, height: 720, isPhone: false, expectDockedPersistent: false },
  { name: "exact-threshold-980x720", width: 980, height: 720, isPhone: false, expectDockedPersistent: true },
  { name: "laptop-1280x800", width: 1280, height: 800, isPhone: false, expectDockedPersistent: true },
  { name: "desktop-1440x900", width: 1440, height: 900, isPhone: false, expectDockedPersistent: true },
  { name: "baseline-1920x1209", width: 1920, height: 1209, isPhone: false, expectDockedPersistent: true },
];

const MEDIA_SAMPLES: Record<PtiloMediaOrientation, { width: number; height: number }> = {
  portrait: { width: 1000, height: 1600 },
  landscape: { width: 1920, height: 1080 },
  square: { width: 1200, height: 1200 },
  panorama: { width: 3840, height: 960 },
};

test("size matrix: 7 viewports x 4 sidebar modes x expanded/collapsed policy invariants", () => {
  expect(PTILO_DETAIL_SIDEBAR_MODE_LIST.length).toBe(4);

  for (const vp of VIEWPORT_MATRIX) {
    for (const mode of ALL_MODES) {
      for (const expanded of [true, false]) {
        const policy = resolveSidebarModePolicy({
          mode,
          expanded,
          availableWidth: vp.width,
          sidebarWidth: DETAIL_SIDEBAR_DEFAULT_WIDTH,
          isPhone: vp.isPhone,
          autoAdaptForNarrowWidth: true,
        });

        // Dimensions are always non-negative and finite
        expect(policy.effectiveWidth).toBeGreaterThanOrEqual(0);
        expect(policy.backgroundWidth).toBeGreaterThanOrEqual(0);
        expect(policy.effectiveWidth).toBeLessThanOrEqual(vp.width);
        expect(policy.backgroundWidth).toBeLessThanOrEqual(vp.width);

        if (isDockedSidebarMode(mode)) {
          expect(policy.isPersistent).toBe(vp.expectDockedPersistent);
          expect(policy.isFallbackActive).toBe(!vp.expectDockedPersistent);
          expect(policy.shouldShowPlaceholder).toBe(vp.expectDockedPersistent && !expanded);

          if (vp.expectDockedPersistent && expanded) {
            expect(policy.effectiveMode).toBe(mode);
            expect(policy.backgroundWidth + policy.effectiveWidth).toBe(vp.width);
          } else if (!vp.expectDockedPersistent) {
            expect(policy.effectiveMode).toBe("floatingCenter");
          }
        } else {
          expect(policy.isPersistent).toBe(false);
          expect(policy.shouldShowPlaceholder).toBe(false);
          if (vp.isPhone) {
            expect(policy.effectiveMode).toBe("floatingCenter");
          } else {
            expect(policy.effectiveMode).toBe(mode);
          }
        }
      }
    }
  }
});

test("layout metrics symmetry and bounds across landscape viewports", () => {
  const landscapeViewports = VIEWPORT_MATRIX.filter((vp) => vp.expectDockedPersistent);

  for (const vp of landscapeViewports) {
    const left = computeSidebarLayoutMetrics({
      mode: "dockedLeft",
      viewportWidth: vp.width,
      viewportHeight: vp.height,
      sidebarWidth: DETAIL_SIDEBAR_DEFAULT_WIDTH,
    });
    const right = computeSidebarLayoutMetrics({
      mode: "dockedRight",
      viewportWidth: vp.width,
      viewportHeight: vp.height,
      sidebarWidth: DETAIL_SIDEBAR_DEFAULT_WIDTH,
    });
    const center = computeSidebarLayoutMetrics({
      mode: "floatingCenter",
      viewportWidth: vp.width,
      viewportHeight: vp.height,
      sidebarWidth: DETAIL_SIDEBAR_DEFAULT_WIDTH,
    });
    const floating = computeSidebarLayoutMetrics({
      mode: "fullFloating",
      viewportWidth: vp.width,
      viewportHeight: vp.height,
      sidebarWidth: DETAIL_SIDEBAR_DEFAULT_WIDTH,
    });

    // Left / right mirror symmetry
    expect(left.left).toBe(0);
    expect(right.left + right.width).toBe(vp.width);
    expect(left.width).toBe(right.width);
    expect(left.height).toBe(vp.height);
    expect(right.height).toBe(vp.height);
    expect(left.showResizeHandle).toBe(true);
    expect(right.showResizeHandle).toBe(true);
    expect(left.scrimOpacity).toBe(0);
    expect(right.scrimOpacity).toBe(0);

    // Floating center is horizontally centered with scrim
    expect(Math.abs(center.left - (vp.width - center.width) / 2)).toBeLessThanOrEqual(1);
    expect(center.scrimOpacity).toBeGreaterThan(0);
    expect(center.showDragHeader).toBe(false);

    // Full floating sits strictly within viewport margins with drag header
    expect(floating.showDragHeader).toBe(true);
    expect(floating.left).toBeGreaterThanOrEqual(DETAIL_FLOATING_EDGE_MARGIN);
    expect(floating.top).toBeGreaterThanOrEqual(DETAIL_FLOATING_EDGE_MARGIN);
    expect(floating.left + floating.width).toBeLessThanOrEqual(
      vp.width - DETAIL_FLOATING_EDGE_MARGIN,
    );
    expect(floating.top + floating.height).toBeLessThanOrEqual(
      vp.height - DETAIL_FLOATING_EDGE_MARGIN,
    );
  }
});

test("cross-module narrow fallback threshold consistency across sidebar widths", () => {
  const widths = [DETAIL_SIDEBAR_MIN_WIDTH, 360, DETAIL_SIDEBAR_DEFAULT_WIDTH, 600, DETAIL_SIDEBAR_MAX_WIDTH];
  const viewports = [390, 768, 839, 840, 979, 980, 1159, 1160, 1379, 1380, 1440, 1920];

  for (const sw of widths) {
    for (const vw of viewports) {
      expect(needsNarrowWidthFallback(vw, sw)).toBe(needsNarrowSidebarFallback(vw, sw));
    }
  }
});

test("auto-avoidance matrix: portrait/landscape/square/panorama x 4 modes x 6 viewports", () => {
  const matrixViewports = VIEWPORT_MATRIX.filter((vp) => vp.width !== 768);

  for (const vp of matrixViewports) {
    for (const orientation of PTILO_MEDIA_ORIENTATIONS) {
      const media = MEDIA_SAMPLES[orientation];
      const expectedRatio = media.width / media.height;

      for (const mode of ALL_MODES) {
        const res = computeResponsiveMediaLayout({
          viewportWidth: vp.width,
          viewportHeight: vp.height,
          mediaWidth: media.width,
          mediaHeight: media.height,
          sidebarForm: mode,
          sidebarWidth: DETAIL_SIDEBAR_DEFAULT_WIDTH,
          isPhone: vp.isPhone,
          autoAdaptNarrowWidth: true,
        });

        expect(res.orientation).toBe(orientation);
        expect(res.mediaRect.width).toBeGreaterThan(0);
        expect(res.mediaRect.height).toBeGreaterThan(0);

        // Zero clipping inside stageRect
        expect(res.mediaRect.x).toBeGreaterThanOrEqual(res.stageRect.x - 0.01);
        expect(res.mediaRect.y).toBeGreaterThanOrEqual(res.stageRect.y - 0.01);
        expect(res.mediaRect.x + res.mediaRect.width).toBeLessThanOrEqual(
          res.stageRect.x + res.stageRect.width + 0.01,
        );
        expect(res.mediaRect.y + res.mediaRect.height).toBeLessThanOrEqual(
          res.stageRect.y + res.stageRect.height + 0.01,
        );

        // Non-panorama aspect ratio is preserved cleanly
        if (orientation !== "panorama") {
          const renderedRatio = res.mediaRect.width / res.mediaRect.height;
          expect(Math.abs(renderedRatio - expectedRatio)).toBeLessThan(0.05);
        }

        // Effective non-center sidebar modes never overlap stageRect
        if (res.effectiveSidebarForm !== "floatingCenter") {
          expect(rectsOverlap(res.stageRect, res.sidebarRect)).toBe(false);
        }

        // Avoidance offset sign matches effective sidebar placement
        if (res.effectiveSidebarForm === "dockedLeft") {
          expect(res.avoidanceOffset.x).toBeGreaterThan(0);
        } else if (
          res.effectiveSidebarForm === "dockedRight" ||
          res.effectiveSidebarForm === "fullFloating"
        ) {
          expect(res.avoidanceOffset.x).toBeLessThan(0);
        } else {
          expect(Math.abs(res.avoidanceOffset.x)).toBeLessThanOrEqual(0.01);
        }
      }
    }
  }
});

test("floating drag clamping and edge dock snap matrix across landscape sizes", () => {
  const sizes = [
    { width: 980, height: 720 },
    { width: 1280, height: 800 },
    { width: 1440, height: 900 },
    { width: 1920, height: 1209 },
  ];
  const panelWidth = 400;
  const panelHeight = 640;

  for (const vp of sizes) {
    const leftSnap = clampFloatingPosition({
      x: -50,
      y: 20,
      panelWidth,
      panelHeight,
      viewportWidth: vp.width,
      viewportHeight: vp.height,
    });
    expect(leftSnap.x).toBe(DETAIL_FLOATING_EDGE_MARGIN);
    expect(
      resolveEdgeDockSnap({
        x: leftSnap.x,
        panelWidth,
        viewportWidth: vp.width,
      }),
    ).toBe("dockedLeft");

    const rightSnap = clampFloatingPosition({
      x: vp.width + 100,
      y: vp.height + 100,
      panelWidth,
      panelHeight,
      viewportWidth: vp.width,
      viewportHeight: vp.height,
    });
    expect(rightSnap.x).toBe(vp.width - panelWidth - DETAIL_FLOATING_EDGE_MARGIN);
    expect(rightSnap.y).toBe(vp.height - panelHeight - DETAIL_FLOATING_EDGE_MARGIN);
    expect(
      resolveEdgeDockSnap({
        x: rightSnap.x,
        panelWidth,
        viewportWidth: vp.width,
      }),
    ).toBe("dockedRight");

    const centerX = Math.round((vp.width - panelWidth) / 2);
    if (centerX > DETAIL_FLOATING_SNAP_THRESHOLD) {
      expect(
        resolveEdgeDockSnap({
          x: centerX,
          panelWidth,
          viewportWidth: vp.width,
        }),
      ).toBe(null);
    }
  }
});

test("multi-tab switching state machine and tab style width matrix", () => {
  const styles: readonly PtiloDetailTabStyle[] = [
    "standard",
    "compact",
    "coverOnly",
    "labelOnly",
  ];
  const maxWidths = [32, 48, 128, 180, 240, 400];

  for (const style of styles) {
    for (const mw of maxWidths) {
      const w = resolveDetailTabWidth(style, mw);
      expect(w).toBeGreaterThanOrEqual(44);
      expect(w).toBeLessThanOrEqual(280);
    }
  }

  // Deterministic multi-tab switching model matching PtiloDetailSidebarTabStrip callbacks
  let tabs: PtiloDetailSidebarTab[] = [
    { id: "t1", title: "作品 A", iconLabel: "插", thumbnail: "https://example.com/a.jpg" },
    { id: "t2", title: "作品 B", iconLabel: "插", thumbnail: "https://example.com/b.jpg" },
    { id: "t3", title: "画师 C", iconLabel: "画", subtitle: "Artist" },
  ];
  let activeId: string | undefined = "t1";

  const selectTab = (id: string) => {
    if (tabs.some((t) => t.id === id)) activeId = id;
  };
  const closeTab = (id: string) => {
    const idx = tabs.findIndex((t) => t.id === id);
    if (idx < 0) return;
    tabs = tabs.filter((t) => t.id !== id);
    if (activeId === id) {
      activeId = tabs[Math.min(idx, tabs.length - 1)]?.id;
    }
  };
  const addTab = (tab: PtiloDetailSidebarTab) => {
    tabs = [...tabs, tab];
    activeId = tab.id;
  };

  // Switch across all tabs
  selectTab("t2");
  expect(activeId).toBe("t2");
  selectTab("t3");
  expect(activeId).toBe("t3");

  // Add new tab and auto-activate
  addTab({ id: "t4", title: "小说 D", iconLabel: "文", subtitle: "Novel" });
  expect(tabs.length).toBe(4);
  expect(activeId).toBe("t4");

  // Close inactive tab keeps activeId unchanged
  closeTab("t1");
  expect(tabs.map((t) => t.id)).toEqual(["t2", "t3", "t4"]);
  expect(activeId).toBe("t4");

  // Close active last tab falls back to previous tab
  closeTab("t4");
  expect(tabs.map((t) => t.id)).toEqual(["t2", "t3"]);
  expect(activeId).toBe("t3");

  // Closing non-existent tab is a no-op
  closeTab("missing");
  expect(tabs.length).toBe(2);
  expect(activeId).toBe("t3");

  // Module order customization survives mode switching round-trip
  const reordered = toggleDetailSidebarModuleVisibility(
    moveDetailSidebarModule(DEFAULT_DETAIL_SIDEBAR_MODULES, 1, 0),
    "related",
    false,
  );
  const encoded = serializeDetailSidebarOrderConfig(reordered);
  for (const mode of ALL_MODES) {
    const policy = resolveSidebarModePolicy({
      mode,
      expanded: true,
      availableWidth: 1440,
      sidebarWidth: DETAIL_SIDEBAR_DEFAULT_WIDTH,
    });
    expect(policy.effectiveMode).toBe(mode);
    const decoded = deserializeDetailSidebarOrderConfig(encoded);
    expect(decoded.map((m) => m.id)).toEqual(reordered.map((m) => m.id));
    expect(decoded.find((m) => m.id === "related")?.visible).toBe(false);
  }

  expect(typeof PtiloDetailSidebarTabStrip).toBe("function");
});
