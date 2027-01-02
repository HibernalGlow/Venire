import { expect, open, test } from "nsh/test";
import {
  buildVenireM3ThemeOptions,
  resolveVenireM3ThemeSafe,
  resolveVenireThemeColors,
} from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  applyDetailAmoledOverride,
  detailSchemeFromExpressiveColors,
  getDetailThumbnailFallbackTints,
} from "../../../packages/venire-ui/src/components/detail/detail_tokens";
import {
  DanmakuOverlay,
} from "../../../packages/venire-ui/src/components/detail/bento_detail_media_parity";
import {
  clampCarouselIndex,
  getPreloadNeighborIndices,
  resolveCarouselIndicatorText,
  stepCarouselIndex,
} from "../../../packages/venire-ui/src/components/carousel/VenireGlobalCarousel";
import {
  clampPtiloDetailZoom,
  formatPtiloDetailMediaA11yLabel,
  resolvePtiloDetailDoubleTapZoom,
  stepPtiloDetailRotation,
} from "../../../packages/venire-ui/src/components/detail/detail_customizer_contract";
import {
  appendCommentReplies,
  buildLocalCommentEntry,
  PtiloDetailCommentsPane,
  resolveKeyboardNavKey,
  resolveSwipeDeltaOutcome,
  toggleCommentExpanded,
  toggleCommentLike,
} from "../../../packages/venire-ui/src/components/detail/PtiloDetailCommentsAndSwipe";
import {
  groupDetailTags,
  PtiloDetailTagGroups,
  resolveTagDisplayLabel,
  toggleGroupCollapsed,
} from "../../../packages/venire-ui/src/components/detail/PtiloDetailTagGroups";
import { resolveSidebarModePolicy } from "../../../packages/venire-ui/src/components/detail/detail_sidebar_modes_contract";
import {
  DEFAULT_DETAIL_SIDEBAR_MODULES,
  deserializeDetailSidebarOrderConfig,
  moveDetailSidebarModule,
  serializeDetailSidebarOrderConfig,
} from "../../../packages/venire-ui/src/components/detail/PtiloDetailSidebarTabsAndOrder";
import { PtiloImageDetailPage } from "../../../packages/venire-ui/src/components/detail/PtiloImageDetailPage";
import { VenireDetailIdentityActionCard } from "../../../packages/venire-ui/src/components/detail/VenireDetailIdentityActionCard";

function snapshotScheme(
  preset: "ptiloSage" | "energy" | "system",
  appearance: "light" | "dark",
  amoledBlack = false,
  customSeedColor: string | null = null,
) {
  const opts = buildVenireM3ThemeOptions({ preset, amoledBlack, customSeedColor });
  const theme = resolveVenireM3ThemeSafe(opts);
  const colors = resolveVenireThemeColors(theme, appearance);
  return detailSchemeFromExpressiveColors(colors, appearance === "dark", amoledBlack);
}

test("NSH-67 dynamic color matrix: ptiloSage, energy, AMOLED, custom seed & mediaScrim", () => {
  const sageDark = snapshotScheme("ptiloSage", "dark", false);
  const sageLight = snapshotScheme("ptiloSage", "light", false);
  const energyDark = snapshotScheme("energy", "dark", false);
  const energyLight = snapshotScheme("energy", "light", false);
  const amoledDark = snapshotScheme("ptiloSage", "dark", true);
  const customDark = snapshotScheme("system", "dark", false, "#3E5BA9");

  expect(sageDark.surface).not.toBe(sageLight.surface);
  expect(sageDark.onSurface).not.toBe(sageLight.onSurface);
  expect(energyDark.primary).toMatch(/^#[0-9a-fA-F]{6}$/);
  expect(energyDark.surface).not.toBe(energyLight.surface);
  expect(amoledDark.surface).toBe("#000000");
  expect(amoledDark.surfaceContainerLow).toBe("#0A0C0E");
  expect(amoledDark.mediaScrim).toBe("rgba(0, 0, 0, 0.7800)");
  expect(customDark.primary).toMatch(/^#[0-9a-fA-F]{6}$/);

  expect(sageDark.mediaScrim).toMatch(/^rgba\(/);
  expect(sageDark.onMediaScrim).toBe(sageDark.onSurface);
  expect(sageLight.onMediaScrim).toBe(sageLight.surfaceContainerLowest);

  const tintsDark = getDetailThumbnailFallbackTints(sageDark);
  const tintsLight = getDetailThumbnailFallbackTints(sageLight);
  expect(tintsDark.length).toBe(4);
  expect(tintsDark).not.toEqual(tintsLight);

  const unchanged = applyDetailAmoledOverride(sageDark, true, false);
  expect(unchanged).toEqual(sageDark);

  for (const fn of [
    DanmakuOverlay,
    PtiloImageDetailPage,
    VenireDetailIdentityActionCard,
    PtiloDetailTagGroups,
    PtiloDetailCommentsPane,
  ]) {
    expect(typeof fn).toBe("function");
    expect(fn.toString()).not.toMatch(/#[0-9a-fA-F]{6}/);
  }
});

test("NSH-67 interactive wiring: carousel, zoom, tags, comments, swipe & 4-mode sidebar", () => {
  expect(clampCarouselIndex(-1, 4)).toBe(0);
  expect(clampCarouselIndex(9, 4)).toBe(3);
  expect(stepCarouselIndex(0, 1, 4, false)).toBe(1);
  expect(getPreloadNeighborIndices(1, 4, 1, false)).toEqual([2, 0]);
  expect(resolveCarouselIndicatorText(1, 4)).toBe("2 / 4");

  expect(clampPtiloDetailZoom(0.1)).toBe(0.5);
  expect(clampPtiloDetailZoom(8)).toBe(4);
  expect(resolvePtiloDetailDoubleTapZoom(1)).toBe(2);
  expect(stepPtiloDetailRotation(270, 90)).toBe(0);
  expect(
    formatPtiloDetailMediaA11yLabel({
      title: "晨雾松林",
      pageIndex: 0,
      pageCount: 4,
      zoom: 1,
      rotationDeg: 0,
    }),
  ).toContain("第 1 页");

  const groups = groupDetailTags(
    [
      { name: "風景", translatedName: "风景", category: "style" },
      { name: "hoshino", translatedName: "星野", category: "character" },
    ],
    ["hoshino"],
    [],
  );
  expect(groups.length).toBe(2);
  expect(resolveTagDisplayLabel(groups[0].items[0], "translated")).toBe("星野");
  const collapsed = toggleGroupCollapsed(new Set(), "character");
  expect(collapsed.has("character")).toBe(true);

  const c0 = buildLocalCommentEntry("  动态色闭环验证  ", 7);
  const c1 = toggleCommentLike([c0], c0.id);
  expect(c1[0].liked).toBe(true);
  const c2 = appendCommentReplies(c1, c0.id, [
    { id: "r1", userId: 2, userName: "U2", content: "收到", likeCount: 0, liked: false },
  ]);
  expect(c2[0].replies?.length).toBe(1);
  expect(toggleCommentExpanded([], c0.id)).toEqual([c0.id]);

  expect(resolveSwipeDeltaOutcome({ deltaX: -96, currentIndex: 0, itemCount: 3 }).action).toBe("next");
  expect(resolveKeyboardNavKey("ArrowRight", 0, 2).nextIndex).toBe(1);

  const docked = resolveSidebarModePolicy({
    mode: "dockedRight",
    expanded: true,
    availableWidth: 960,
    sidebarWidth: 340,
  });
  expect(docked.isDocked).toBe(true);
  expect(docked.effectiveMode).toBe("dockedRight");

  const moved = moveDetailSidebarModule(DEFAULT_DETAIL_SIDEBAR_MODULES, 4, 2);
  const roundTrip = deserializeDetailSidebarOrderConfig(serializeDetailSidebarOrderConfig(moved));
  expect(roundTrip.map((m) => m.id)).toEqual(moved.map((m) => m.id));
});

test("NSH-67 real screenshots: desktop (1920x1208) & mobile (584x1208) theme/mode matrix", async () => {
  const desktop = await open("./Nsh67DetailRealParity.tsx", {
    platform: "macos",
    width: 960,
    height: 604,
  });

  // 1. Desktop dockedRight ptiloSage Dark
  expect(desktop.texts().some((t) => t.includes("晨雾松林与青苔庭院"))).toBe(true);
  await desktop.screenshot("nsh/r244j_desktop_dockedRight_dark.png");

  // 2. Desktop floatingCenter ptiloSage Dark
  await desktop.press("id:r225-next-state");
  await desktop.screenshot("nsh/r244j_desktop_center_dark.png");

  // 3. Desktop dockedRight ptiloSage Light
  await desktop.press("id:r225-next-state");
  await desktop.screenshot("nsh/r244j_desktop_dockedRight_light.png");

  // 4. Desktop dockedRight Energy Dark
  await desktop.press("id:r225-next-state");
  await desktop.screenshot("nsh/r244j_desktop_energy_dark.png");

  // 5. Desktop dockedRight Custom Seed (#3E5BA9) Dark
  await desktop.press("id:r225-next-state");
  await desktop.screenshot("nsh/r244j_desktop_custom_seed_dark.png");

  // 6. Mobile Dark (292x604 logical = 584x1208 @2x Retina matching 585x1209 Flutter mobile)
  const mobile = await open("./Nsh67DetailRealParity.tsx", {
    platform: "macos",
    width: 292,
    height: 604,
  });
  for (let i = 0; i < 5; i++) {
    await mobile.press("id:r225-next-state");
  }
  await mobile.screenshot("nsh/r244j_mobile_dark.png");

  // 7. Mobile Light
  await mobile.press("id:r225-next-state");
  await mobile.screenshot("nsh/r244j_mobile_light.png");
});
