import { expect, test } from "nsh/test";
import { M3 } from "nsh-m3";
import {
  NSH_M3_MOTION_TOKENS,
  VENIRE_CRITICAL_SPRINGS,
  VENIRE_ROLE_TO_M3_MOTION_TOKEN,
  buildVenireLayoutSpring,
  dampingRatioOf,
  evaluateVenireSpringCurve,
  isCriticallyDamped,
  resolveBridgedM3LayoutSpring,
  resolveM3MotionToken,
  resolveVenireMotionSpec,
  type VenireMotionRole,
} from "../packages/venire-ui/src/components/expressive/expressive_motion";
import {
  resolveDetailSidebarMotionRole,
  resolveDetailSidebarMotionSpec,
  computeDetailSidebarPanelTransform,
} from "../packages/venire-ui/src/components/detail/PtiloDetailSidebarModes";
import { resolveCarouselTransitionSpec } from "../packages/venire-ui/src/components/carousel/VenireGlobalCarousel";
import {
  resolveSidebarBubbleMotionSpec,
  resolveSidebarBubbleProgress,
} from "../packages/venire-ui/src/components/bubbles/VenireSidebarWorkspaceBubbles";
import { resolveSideDrawerMotionSpec } from "../packages/venire-ui/src/components/expressive/VenireNonModalSideDrawer";
import { resolveDialogShellMotionSpec } from "../packages/venire-ui/src/components/settings/ptilo_expressive_dialog_shell";

test("NSH-68: nsh-m3 0.3.3 MotionToken inventory & 12-role bridge completeness", () => {
  expect(NSH_M3_MOTION_TOKENS).toEqual([
    "fastSpatial",
    "defaultSpatial",
    "slowSpatial",
    "fastEffects",
    "defaultEffects",
    "slowEffects",
  ]);

  const roles: VenireMotionRole[] = [
    "surfaceBento",
    "surfaceCard",
    "navTab",
    "navWorkspace",
    "overlaySheet",
    "overlayDialog",
    "overlayPopover",
    "contentState",
    "listItem",
    "mediaStage",
    "mediaChrome",
    "microEffect",
  ];

  for (const role of roles) {
    const token = resolveM3MotionToken(role);
    expect(NSH_M3_MOTION_TOKENS).toContain(token);
    expect(VENIRE_ROLE_TO_M3_MOTION_TOKEN[role]).toBe(token);
    // Reduced motion / off must always return null layout spring
    expect(resolveBridgedM3LayoutSpring(role, "off", false)).toBeNull();
    expect(resolveBridgedM3LayoutSpring(role, "rich", true)).toBeNull();
  }

  // Non-overshooting effects tokens reuse M3.layoutSpring directly in rich/standard
  const microSpring = resolveBridgedM3LayoutSpring("microEffect", "rich", false);
  expect(microSpring).not.toBeNull();
  let m3FastEffects: { duration?: number } | null = null;
  try {
    m3FastEffects = M3.layoutSpring("fastEffects");
  } catch {
    // Under --target headless tests, native M3.layoutSpring is unavailable; bridge fallback runs.
    m3FastEffects = null;
  }
  if (m3FastEffects) {
    expect(microSpring?.duration).toBe(m3FastEffects.duration);
  } else {
    expect(microSpring?.duration).toBeGreaterThan(0);
  }

  // Spatial roles stay critically damped (zero overshoot)
  for (const spring of Object.values(VENIRE_CRITICAL_SPRINGS)) {
    expect(isCriticallyDamped(spring)).toBe(true);
    expect(dampingRatioOf(spring)).toBeGreaterThanOrEqual(0.999);
    expect(evaluateVenireSpringCurve(spring, 0)).toBe(0);
    expect(evaluateVenireSpringCurve(spring, 1)).toBe(1);
  }
});

test("NSH-68: all 4 target interactions honor unified Motion tokens & reducedMotion", () => {
  // 1. Detail sidebar 4-mode switching
  expect(resolveDetailSidebarMotionRole("dockedLeft")).toBe("navWorkspace");
  expect(resolveDetailSidebarMotionRole("dockedRight")).toBe("navWorkspace");
  expect(resolveDetailSidebarMotionRole("floatingCenter")).toBe("overlayDialog");
  expect(resolveDetailSidebarMotionRole("fullFloating")).toBe("overlaySheet");

  for (const mode of ["dockedLeft", "dockedRight", "floatingCenter", "fullFloating"] as const) {
    const rich = resolveDetailSidebarMotionSpec(mode, "rich", false, false);
    expect(rich.isInstant).toBe(false);
    expect(rich.durationMs).toBeGreaterThan(0);

    const reducedSys = resolveDetailSidebarMotionSpec(mode, "rich", true, false);
    expect(reducedSys.isInstant).toBe(true);
    expect(reducedSys.durationMs).toBe(0);
    expect(reducedSys.enableSpatialTransform).toBe(false);
    expect(computeDetailSidebarPanelTransform(mode, reducedSys)).toBeUndefined();
  }

  // 2. Global carousel
  const carouselRich = resolveCarouselTransitionSpec("rich", false);
  expect(carouselRich.role).toBe("mediaStage");
  expect(carouselRich.m3Token).toBe("slowSpatial");
  expect(carouselRich.isInstant).toBe(false);
  expect(carouselRich.enableSharedFlight).toBe(true);

  const carouselReduced = resolveCarouselTransitionSpec("rich", true);
  expect(carouselReduced.isInstant).toBe(true);
  expect(carouselReduced.durationMs).toBe(0);
  expect(carouselReduced.enableSharedFlight).toBe(false);

  // 3. Workspace bubbles expand & select
  const barRich = resolveSidebarBubbleMotionSpec("bar", "rich", false, false);
  expect(barRich.isInstant).toBe(false);
  expect(resolveSidebarBubbleProgress(0.42, 1, barRich)).toBeCloseTo(0.42, 5);

  const barReduced = resolveSidebarBubbleMotionSpec("bar", "rich", true, false);
  expect(barReduced.isInstant).toBe(true);
  expect(resolveSidebarBubbleProgress(0.42, 1, barReduced)).toBe(1);
  expect(resolveSidebarBubbleProgress(0.42, 0, barReduced)).toBe(0);

  const itemReduced = resolveSidebarBubbleMotionSpec("item", "standard", true, false);
  expect(itemReduced.isInstant).toBe(true);
  expect(resolveSidebarBubbleProgress(0.65, 0, itemReduced)).toBe(0);

  // 4. Non-modal side drawer & expressive dialog shell
  const drawerRich = resolveSideDrawerMotionSpec("rich", false);
  expect(drawerRich.role).toBe("overlaySheet");
  expect(drawerRich.m3Token).toBe("defaultSpatial");
  expect(drawerRich.isInstant).toBe(false);

  const drawerReduced = resolveSideDrawerMotionSpec("rich", true);
  expect(drawerReduced.isInstant).toBe(true);
  expect(drawerReduced.durationMs).toBe(0);

  const dialogRich = resolveDialogShellMotionSpec("rich", false);
  expect(dialogRich.role).toBe("overlayDialog");
  expect(dialogRich.m3Token).toBe("fastSpatial");
  expect(dialogRich.isInstant).toBe(false);

  const dialogReduced = resolveDialogShellMotionSpec("rich", true);
  expect(dialogReduced.isInstant).toBe(true);
  expect(dialogReduced.durationMs).toBe(0);
  expect(buildVenireLayoutSpring("overlayDialog", "rich", true)).toBeNull();
  expect(resolveVenireMotionSpec("overlayDialog", "off").isInstant).toBe(true);
});
