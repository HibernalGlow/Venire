import { expect, test } from "nsh/test";
import {
  DESKTOP_SIDEBAR_COMPACT_HEADER_WIDTH,
  DesktopDetailSidebarHost,
  resolveDesktopSidebarActiveWidth,
  resolveDesktopSidebarHeaderDensity,
  resolveDesktopSidebarPresentationState,
} from "./src/DesktopDetailSidebarHost";
import {
  DesktopDetailDockedHeader,
} from "./src/DesktopDetailSidebarHostParts";

test("resolveDesktopSidebarPresentationState fully hides collapsed sidebars", () => {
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
  ).toBe("hidden");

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

test("DesktopDetailSidebarHost suppresses mobile control dial overlay and wires resize/header parts", () => {
  const src = DesktopDetailSidebarHost.toString();
  expect(src).toContain("showMobileControlDial: false");
  expect(src).toContain("PtiloSidebarResizeHandle");
  expect(src).toContain("DesktopDetailDockedHeader");
  expect(src).not.toContain("DesktopDetailCollapsedEdgePill");
});

test("DesktopDetailDockedHeader prevents clipping", () => {
  const headerSrc = DesktopDetailDockedHeader.toString();
  expect(headerSrc).toContain("desktop_detail_docked_header");
  expect(headerSrc).toContain("desktop_detail_module_order_toggle");
  expect(headerSrc).toContain("desktop_detail_sidebar_close");
  expect(headerSrc).toContain("flex-wrap");
  expect(headerSrc).toContain("flexShrink: 0");
  expect(headerSrc).toContain("iconOnlyModeSwitcher");
});

import {
  PTILO_DETAIL_CUSTOMIZER_DEFAULTS,
  resolveAdaptiveDetailTabStyle,
  resolvePtiloDetailZone,
} from "../packages/venire-ui/src/components/detail/detail_customizer_contract";

test("per-context defaults enable tabs module only for artist and search and use Flutter standard tab style", () => {
  expect(PTILO_DETAIL_CUSTOMIZER_DEFAULTS.globalZone.tabsStyle).toBe("standard");
  expect(PTILO_DETAIL_CUSTOMIZER_DEFAULTS.globalZone.tabsShowCloseButton).toBe(false);
  expect(resolvePtiloDetailZone(PTILO_DETAIL_CUSTOMIZER_DEFAULTS, "following").tabsMode).toBe("inline");
  expect(resolvePtiloDetailZone(PTILO_DETAIL_CUSTOMIZER_DEFAULTS, "following").moduleOrder).not.toContain("tabs");
  expect(resolvePtiloDetailZone(PTILO_DETAIL_CUSTOMIZER_DEFAULTS, "quickReview").tabsMode).toBe("inline");
  expect(resolvePtiloDetailZone(PTILO_DETAIL_CUSTOMIZER_DEFAULTS, "recommend").tabsMode).toBe("inline");
  expect(resolvePtiloDetailZone(PTILO_DETAIL_CUSTOMIZER_DEFAULTS, "artist").tabsMode).toBe("module");
  expect(resolvePtiloDetailZone(PTILO_DETAIL_CUSTOMIZER_DEFAULTS, "artist").moduleOrder[0]).toBe("tabs");
  expect(resolvePtiloDetailZone(PTILO_DETAIL_CUSTOMIZER_DEFAULTS, "search").tabsMode).toBe("module");
  expect(resolvePtiloDetailZone(PTILO_DETAIL_CUSTOMIZER_DEFAULTS, "search").moduleOrder[0]).toBe("tabs");

  expect(resolveAdaptiveDetailTabStyle("auto", 420)).toBe("selectedOnly");
  expect(resolveAdaptiveDetailTabStyle("auto", 300)).toBe("coverOnly");
  expect(resolveAdaptiveDetailTabStyle("standard", 280)).toBe("standard");
});
