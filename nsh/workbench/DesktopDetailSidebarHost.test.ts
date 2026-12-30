import { expect, test } from "nsh/test";
import {
  DESKTOP_SIDEBAR_COMPACT_HEADER_WIDTH,
  DesktopDetailSidebarHost,
  resolveDesktopSidebarActiveWidth,
  resolveDesktopSidebarHeaderDensity,
  resolveDesktopSidebarPresentationState,
} from "./src/DesktopDetailSidebarHost";
import {
  DesktopDetailCollapsedEdgePill,
  DesktopDetailDockedHeader,
} from "./src/DesktopDetailSidebarHostParts";

test("resolveDesktopSidebarPresentationState collapses docked sidebar to edge pill", () => {
  expect(
    resolveDesktopSidebarPresentationState({
      hasArtwork: false,
      isFloating: false,
      expanded: true,
    }),
  ).toBe("hidden");

  expect(
    resolveDesktopSidebarPresentationState({
      hasArtwork: true,
      isFloating: false,
      expanded: true,
    }),
  ).toBe("expandedPanel");

  expect(
    resolveDesktopSidebarPresentationState({
      hasArtwork: true,
      isFloating: false,
      expanded: false,
    }),
  ).toBe("collapsedEdgePill");

  expect(
    resolveDesktopSidebarPresentationState({
      hasArtwork: true,
      isFloating: true,
      expanded: false,
    }),
  ).toBe("hidden");
});

test("resolveDesktopSidebarHeaderDensity switches to iconOnly below compact threshold (34% docked)", () => {
  // 34% of 1180px desktop viewport is ~401px -> must use iconOnly mode switcher
  expect(resolveDesktopSidebarHeaderDensity(401).iconOnlyModeSwitcher).toBe(true);
  expect(resolveDesktopSidebarHeaderDensity(320).iconOnlyModeSwitcher).toBe(true);
  expect(resolveDesktopSidebarHeaderDensity(Number.NaN).iconOnlyModeSwitcher).toBe(true);
  expect(
    resolveDesktopSidebarHeaderDensity(DESKTOP_SIDEBAR_COMPACT_HEADER_WIDTH - 1)
      .iconOnlyModeSwitcher,
  ).toBe(true);
  expect(
    resolveDesktopSidebarHeaderDensity(DESKTOP_SIDEBAR_COMPACT_HEADER_WIDTH)
      .iconOnlyModeSwitcher,
  ).toBe(false);
  expect(resolveDesktopSidebarHeaderDensity(560).iconOnlyModeSwitcher).toBe(false);
});

test("resolveDesktopSidebarActiveWidth honors user drag width without orientation snapback", () => {
  // Before user manually resizes, orientation-recommended width is used
  expect(
    resolveDesktopSidebarActiveWidth({
      userResized: false,
      requestedWidth: 420,
      recommendedWidth: 354,
      viewportWidth: 1180,
    }),
  ).toBe(354);

  // After user drags handle wider (e.g. 560px), requested width is preserved instead of snapping back
  expect(
    resolveDesktopSidebarActiveWidth({
      userResized: true,
      requestedWidth: 560,
      recommendedWidth: 354,
      viewportWidth: 1180,
    }),
  ).toBe(560);

  // Bounds clamp still enforced (280..min(820, vp - 160))
  expect(
    resolveDesktopSidebarActiveWidth({
      userResized: true,
      requestedWidth: 1200,
      recommendedWidth: 420,
      viewportWidth: 1180,
    }),
  ).toBe(820);
  expect(
    resolveDesktopSidebarActiveWidth({
      userResized: true,
      requestedWidth: 120,
      recommendedWidth: 420,
      viewportWidth: 1180,
    }),
  ).toBe(280);
});

test("DesktopDetailSidebarHost suppresses mobile control dial overlay and wires resize/header/pill parts", () => {
  const src = DesktopDetailSidebarHost.toString();
  expect(src).toContain("showMobileControlDial: false");
  expect(src).toContain("PtiloSidebarResizeHandle");
  expect(src).toContain("DesktopDetailDockedHeader");
  expect(src).toContain("DesktopDetailCollapsedEdgePill");
});

test("DesktopDetailDockedHeader and DesktopDetailCollapsedEdgePill enforce anti-clip and re-expand contracts", () => {
  const headerSrc = DesktopDetailDockedHeader.toString();
  expect(headerSrc).toContain("desktop_detail_docked_header");
  expect(headerSrc).toContain("desktop_detail_module_order_toggle");
  expect(headerSrc).toContain("desktop_detail_sidebar_close");
  expect(headerSrc).toContain("flex-wrap");
  expect(headerSrc).toContain("flexShrink: 0");
  expect(headerSrc).toContain("iconOnlyModeSwitcher");

  const pillSrc = DesktopDetailCollapsedEdgePill.toString();
  expect(pillSrc).toContain("desktop_detail_sidebar_collapsed_edge_pill");
  expect(pillSrc).toContain("desktop_detail_sidebar_expand_btn");
});
