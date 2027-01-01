import { expect, open, test } from "nsh/test";
import {
  buildVenireM3ThemeOptions,
  resolveVenireThemeSeed,
  VENIRE_PALETTE_PRESETS,
} from "../packages/venire-ui/src/components/expressive/expressive_theme";
import { formatLaneBRetryA11yLabel } from "../packages/venire-ui/src/components/detail/DetailLaneBPrimitives";
import { getDetailScheme, resolveDetailBentoStyle } from "../packages/venire-ui/src/components/detail/detail_tokens";
import {
  clampPtiloDetailPageIndex,
  clampPtiloDetailSideDrawerWidth,
  clampPtiloDetailZoom,
  decodePtiloDetailCustomizerConfig,
  formatPtiloDetailMediaA11yLabel,
  isPtiloDetailLongImage,
  PTILO_DETAIL_KEYBOARD_SHORTCUTS,
  resolvePtiloDetailMotionConfig,
  stepPtiloDetailPageIndex,
  stepPtiloDetailRotation,
  encodePtiloDetailCustomizerConfig,
  normalizePtiloDetailCustomizerConfig,
  PTILO_DETAIL_CUSTOMIZER_DEFAULTS,
  PTILO_DETAIL_FREYA_KEYS,
  PTILO_DETAIL_SIDE_DRAWER_BOUNDS,
  PTILO_DETAIL_TOOLBAR_ACTION_IDS,
  resolvePtiloDetailToolbarOverflow,
  resolvePtiloDetailZone,
  type PtiloDetailCustomizerConfig,
} from "../packages/venire-ui/src/components/detail/detail_customizer_contract";

test("detail_customizer_contract defaults, clamping, and persistence round-trip", () => {
  expect(PTILO_DETAIL_FREYA_KEYS.toolbarCustomization).toBe(
    "detail.toolbarCustomization",
  );
  expect(PTILO_DETAIL_CUSTOMIZER_DEFAULTS.schemaVersion).toBe(1);
  expect(PTILO_DETAIL_CUSTOMIZER_DEFAULTS.layout.desktopMode).toBe("center");
  expect(PTILO_DETAIL_CUSTOMIZER_DEFAULTS.layout.mobileMode).toBe("singleColumn");
  expect(PTILO_DETAIL_CUSTOMIZER_DEFAULTS.sideDrawer.variant).toBe(
    "desktopInspector",
  );
  expect(PTILO_DETAIL_CUSTOMIZER_DEFAULTS.sideDrawer.width).toBe(340);

  // Invalid/null JSON falls back safely to defaults
  expect(decodePtiloDetailCustomizerConfig(null)).toEqual(
    PTILO_DETAIL_CUSTOMIZER_DEFAULTS,
  );
  expect(decodePtiloDetailCustomizerConfig("corrupt")).toEqual(
    PTILO_DETAIL_CUSTOMIZER_DEFAULTS,
  );

  // Out-of-bounds numbers are clamped deterministically
  const custom: PtiloDetailCustomizerConfig = normalizePtiloDetailCustomizerConfig({
    schemaVersion: 1,
    layout: {
      desktopMode: "dockedRight",
      mobileMode: "immersive",
      wideBreakpointPx: 9999,
      mobileCollapseSecondarySections: false,
    },
    globalZone: {
      toolbarActions: [
        { id: "bubble", visible: false },
        { id: "layout", visible: true },
      ],
      moduleOrder: ["tags", "identity", "comments"],
      tabsMode: "module",
      tabsStyle: "compact",
      tabsMaxWidth: 999,
      hiddenModules: ["stats"],
    },
    contextOverrides: {
      ranking: {
        toolbarActions: [{ id: "pin", visible: false }],
        moduleOrder: ["identity", "stats"],
        tabsMode: "belowImage",
        tabsStyle: "coverOnly",
        tabsMaxWidth: 50,
        hiddenModules: ["related"],
      },
    },
    controlDial: {
      placement: "dial_bottom_right",
      tapAction: "download",
      radialActions: ["bookmark", "download", "translate", "comments"],
      radius: 250,
      buttonSize: 10,
      longPressDelayMs: 999,
      hapticsEnabled: false,
      barDisplayMode: "iconOnly",
    },
    sideDrawer: {
      variant: "landscapeSplit",
      width: 900,
      maxContainerWidth: 1000,
      dismissOnContentTap: true,
      defaultPanel: "comments",
    },
  });

  expect(custom.layout.wideBreakpointPx).toBe(1600);
  expect(custom.globalZone.tabsMaxWidth).toBe(280);
  expect(custom.globalZone.moduleOrder[0]).toBe("tags");
  expect(custom.globalZone.moduleOrder.includes("tabs")).toBe(true);
  expect(custom.controlDial.radius).toBe(128);
  expect(custom.controlDial.buttonSize).toBe(42);
  expect(custom.controlDial.longPressDelayMs).toBe(400);
  // maxAllowed = clamp(1000 * 0.52, 220, 440) = 440
  expect(custom.sideDrawer.width).toBe(440);

  // Per-context override resolution
  const rankingZone = resolvePtiloDetailZone(custom, "ranking");
  expect(rankingZone.tabsMode).toBe("belowImage");
  expect(rankingZone.tabsMaxWidth).toBe(120);
  expect(rankingZone.hiddenModules).toEqual(["related"]);

  // Encode -> Decode round-trip preserves normalized state
  const encoded = encodePtiloDetailCustomizerConfig(custom);
  const decoded = decodePtiloDetailCustomizerConfig(encoded);
  expect(decoded).toEqual(custom);
});

test("DetailCustomizerPreviewShowcase switches between Desktop Inspector and Mobile ControlDial", async () => {
  const app = await open("./DetailCustomizerPreviewShowcase.tsx", {
    platform: "macos",
    width: 1280,
    height: 800,
  });

  // Desktop Inspector initial state
  const desktopTexts = app.texts();
  expect(desktopTexts).toContain("详情页自定义沙盒（Neon 预演）");
  expect(desktopTexts).toContain("详情页自定义");
  expect(desktopTexts).toContain("桌面侧栏");
  expect(desktopTexts).toContain("移动转盘");
  expect(desktopTexts).toContain("实时自定义");
  expect(desktopTexts).toContain("完整评论");
  expect(desktopTexts).toContain("工具栏显隐");
  expect(desktopTexts).toContain("模块排序与显隐");
  expect(desktopTexts).toContain("Inspector 340px");

  // Switch desktop layout mode -> dockedRight
  await app.press("右停靠");
  expect(app.texts()).toContain("桌面布局 → 右停靠");

  // Switch Inspector panel -> comments
  await app.press("完整评论");
  expect(app.texts()).toContain("完整评论侧栏占位（待 Wave 2 接入 imageDetail.ts）");

  // Close & reopen non-modal side drawer
  await app.press("收起侧栏");
  expect(app.texts()).toContain("打开侧栏");
  await app.press("打开侧栏");
  expect(app.texts()).toContain("收起侧栏");

  // Switch to Mobile ControlDial mode
  await app.press("移动转盘");
  const mobileTexts = app.texts();
  expect(mobileTexts).toContain("移动布局模式（当前：单列流）");
  expect(mobileTexts).toContain("Dial R92");
  expect(mobileTexts).toContain("单列流");
  expect(mobileTexts).toContain("紧凑面板");
  expect(mobileTexts).toContain("沉浸");

  // Switch mobile layout -> immersive, then reset defaults
  await app.press("沉浸");
  expect(app.texts()).toContain("移动布局 → 沉浸");
  await app.press("重置默认");
  expect(app.texts()).toContain("已恢复默认自定义契约配置");
});

test("detail dynamic palette switching decouples schemes from hardcoded green", () => {
  expect(
    resolveVenireThemeSeed({ preset: "system", systemAccent: "#1a73e8" }),
  ).toBe("#1A73E8");
  expect(
    resolveVenireThemeSeed({ preset: "energy", systemAccent: "#ff0000" }),
  ).toBe(VENIRE_PALETTE_PRESETS.energy.seed.toUpperCase());

  const amoledEnergy = buildVenireM3ThemeOptions({
    preset: "energy",
    amoledBlack: true,
  });
  expect(amoledEnergy.colors?.surface).toEqual({
    light: "#FFFFFF",
    dark: "#000000",
  });

  const energyDark = getDetailScheme(true, "energy");
  const calmDark = getDetailScheme(true, "calm_m3e");
  const sageLight = getDetailScheme(false, "calm_m3e", "ptilo_sage");
  expect(energyDark.primary).not.toBe(calmDark.primary);
  expect(sageLight.isDark).toBe(false);
  expect(energyDark.error).toBeTruthy();
});

test("sideDrawer width clamping, wideBreakpointPx bounds & empty/error fallback guards (NSH-4 R23)", () => {
  // Narrow container (480px): maxAllowed = clamp(480 * 0.52, 220, 440) = 249.6 -> rounded 250
  const narrow = normalizePtiloDetailCustomizerConfig({
    ...PTILO_DETAIL_CUSTOMIZER_DEFAULTS,
    layout: {
      ...PTILO_DETAIL_CUSTOMIZER_DEFAULTS.layout,
      wideBreakpointPx: 300,
    },
    sideDrawer: {
      variant: "desktopInspector",
      width: 400,
      maxContainerWidth: 200,
      dismissOnContentTap: false,
      defaultPanel: "customize",
    },
    controlDial: {
      ...PTILO_DETAIL_CUSTOMIZER_DEFAULTS.controlDial,
      radialActions: [],
      radius: Number.NaN,
      buttonSize: 999,
    },
  });

  expect(narrow.layout.wideBreakpointPx).toBe(640);
  expect(narrow.sideDrawer.maxContainerWidth).toBe(480);
  expect(narrow.sideDrawer.width).toBe(250);
  // Empty radialActions falls back to safe default actions
  expect(narrow.controlDial.radialActions).toEqual(
    PTILO_DETAIL_CUSTOMIZER_DEFAULTS.controlDial.radialActions,
  );
  // NaN radius clamps to lower bound (72), oversized buttonSize clamps to upper bound (64)
  expect(narrow.controlDial.radius).toBe(72);
  expect(narrow.controlDial.buttonSize).toBe(64);

  // Underflow drawer width clamps to minWidth (220)
  const underflow = normalizePtiloDetailCustomizerConfig({
    ...PTILO_DETAIL_CUSTOMIZER_DEFAULTS,
    sideDrawer: {
      variant: "landscapeSplit",
      width: 80,
      maxContainerWidth: 1280,
      dismissOnContentTap: true,
      defaultPanel: "comments",
    },
  });
  expect(underflow.sideDrawer.width).toBe(220);

  // Missing context override cleanly falls back to globalZone
  expect(resolvePtiloDetailZone(underflow, "discover")).toEqual(
    underflow.globalZone,
  );
});

test("R28 sideDrawer clamp helper & toolbar reflow boundaries across Dark/Light/Energy", () => {
  expect(clampPtiloDetailSideDrawerWidth(900, 1000)).toBe(440);
  expect(clampPtiloDetailSideDrawerWidth(500, 480)).toBe(250);
  expect(clampPtiloDetailSideDrawerWidth(120, 1280)).toBe(220);

  const actions = PTILO_DETAIL_CUSTOMIZER_DEFAULTS.globalZone.toolbarActions;
  const desktopReflow = resolvePtiloDetailToolbarOverflow(actions, 1280, true);
  expect(desktopReflow.primary.map(a => a.id)).toEqual(["pin", "bubble", "layout"]);
  expect(desktopReflow.overflow.some((a) => a.id === "customize")).toBe(true);
  expect(desktopReflow.overflow.some((a) => a.id === "close")).toBe(true);

  const mobileReflow = resolvePtiloDetailToolbarOverflow(actions, 390, false);
  expect(mobileReflow.primary.length).toBeLessThanOrEqual(3);
  expect(mobileReflow.overflow.some((a) => a.id === "customize")).toBe(true);
  expect(mobileReflow.overflow.some((a) => a.id === "close")).toBe(true);
  expect(mobileReflow.overflow.length).toBeGreaterThan(0);

  // Dark / Light / Energy dynamic scheme verification
  const dark = getDetailScheme(true, "calm_m3e");
  const light = getDetailScheme(false, "calm_m3e");
  const energyDark = getDetailScheme(true, "energy");
  const energyLight = getDetailScheme(false, "energy");
  expect(dark.isDark).toBe(true);
  expect(light.isDark).toBe(false);
  expect(energyDark.primary).not.toBe(dark.primary);
  expect(energyLight.surface).not.toBe(energyDark.surface);
});

test("R32 customizer toolbar reorder permutations, drawer 280..520 inputs, ControlDial & reset", () => {
  // 1) All canonical toolbar IDs preserved when reversed, duplicated, or partially supplied
  const reversed = [...PTILO_DETAIL_TOOLBAR_ACTION_IDS].reverse().map((id) => ({
    id,
    visible: id !== "danmaku",
    overflowOnly: id === "bubble" || id === "pin",
  }));
  const normalizedReversed = normalizePtiloDetailCustomizerConfig({
    ...PTILO_DETAIL_CUSTOMIZER_DEFAULTS,
    globalZone: {
      ...PTILO_DETAIL_CUSTOMIZER_DEFAULTS.globalZone,
      toolbarActions: [...reversed, { id: "customize", visible: false }],
    },
  });
  expect(normalizedReversed.globalZone.toolbarActions.map((r) => r.id)).toEqual(
    [...PTILO_DETAIL_TOOLBAR_ACTION_IDS].reverse(),
  );
  // First duplicate wins ("customize" stays visible: true)
  expect(
    normalizedReversed.globalZone.toolbarActions.find((r) => r.id === "customize")?.visible,
  ).toBe(true);

  // Partial list auto-appends missing canonical IDs
  const partial = normalizePtiloDetailCustomizerConfig({
    ...PTILO_DETAIL_CUSTOMIZER_DEFAULTS,
    globalZone: {
      ...PTILO_DETAIL_CUSTOMIZER_DEFAULTS.globalZone,
      toolbarActions: [{ id: "close", visible: true }],
    },
  });
  expect(partial.globalZone.toolbarActions[0].id).toBe("close");
  expect(partial.globalZone.toolbarActions.length).toBe(
    PTILO_DETAIL_TOOLBAR_ACTION_IDS.length,
  );

  // Reflow across desktop/tablet/mobile widths preserves close & customize
  const mobileOverflow = resolvePtiloDetailToolbarOverflow(
    normalizedReversed.globalZone.toolbarActions,
    390,
    false,
  );
  expect(mobileOverflow.primary.some((a) => a.id === "customize")).toBe(true);
  expect(mobileOverflow.primary.some((a) => a.id === "close")).toBe(true);
  expect(mobileOverflow.overflow.some((a) => a.id === "bubble")).toBe(true);

  // 2) Side drawer width clamping for 280..520 inputs against contract bounds (220..440)
  expect(PTILO_DETAIL_SIDE_DRAWER_BOUNDS.minWidth).toBe(220);
  expect(PTILO_DETAIL_SIDE_DRAWER_BOUNDS.maxWidth).toBe(440);
  expect(clampPtiloDetailSideDrawerWidth(280, 1280)).toBe(280);
  expect(clampPtiloDetailSideDrawerWidth(520, 1280)).toBe(440);
  expect(clampPtiloDetailSideDrawerWidth(520, 900)).toBe(440);
  expect(clampPtiloDetailSideDrawerWidth(280, 480)).toBe(250);

  // 3) Mobile VenireControlDial bounds (max 8 radial actions, radius/size/delay clamps)
  const dialConfig = normalizePtiloDetailCustomizerConfig({
    ...PTILO_DETAIL_CUSTOMIZER_DEFAULTS,
    controlDial: {
      placement: "dial_bottom_left",
      tapAction: "bookmark",
      radialActions: [
        "bookmark", "follow", "download", "keep",
        "watchLater", "translate", "reader", "comments", "customize", "share",
      ],
      radius: 100,
      buttonSize: 56,
      longPressDelayMs: 40,
      hapticsEnabled: true,
      barDisplayMode: "expanded",
    },
  });
  expect(dialConfig.controlDial.radialActions.length).toBe(8);
  expect(dialConfig.controlDial.longPressDelayMs).toBe(60);

  // 4) One-click reset restores exact defaults (schema v1, center, singleColumn, 340px)
  const reset = decodePtiloDetailCustomizerConfig(
    encodePtiloDetailCustomizerConfig(PTILO_DETAIL_CUSTOMIZER_DEFAULTS),
  );
  expect(reset).toEqual(PTILO_DETAIL_CUSTOMIZER_DEFAULTS);

  // 5) Dark / Light / Energy scheme separation
  const dark = getDetailScheme(true, "calm_m3e");
  const light = getDetailScheme(false, "calm_m3e");
  const energyDark = getDetailScheme(true, "energy");
  const energyLight = getDetailScheme(false, "energy");
  expect(dark.surface).not.toBe(light.surface);
  expect(energyDark.primary).not.toBe(dark.primary);
  expect(energyLight.isDark).toBe(false);
});

test("R33 DetailLaneBPrimitives bento surface style & status token boundaries", () => {
  const dark = getDetailScheme(true, "calm_m3e");
  const light = getDetailScheme(false, "calm_m3e");
  const energyDark = getDetailScheme(true, "energy");
  const energyLight = getDetailScheme(false, "energy");

  for (const scheme of [dark, light, energyDark, energyLight]) {
    const standard = resolveDetailBentoStyle("standard", scheme, 20);
    expect(standard.bg).toBeTruthy();
    expect(standard.borderColor).toBeTruthy();
    // Neutral & error tokens backing LaneBStatusNotice must always resolve cleanly
    expect(scheme.onSurface).toBeTruthy();
    expect(scheme.onSurfaceVariant).toBeTruthy();
    expect(scheme.error).toBeTruthy();
    expect(scheme.errorContainer).toBeTruthy();
    expect(scheme.onErrorContainer).toBeTruthy();
    expect(scheme.outlineVariant).toBeTruthy();
  }

  expect(resolveDetailBentoStyle("standard", dark, 20).bg).not.toBe(
    resolveDetailBentoStyle("standard", light, 20).bg,
  );
  expect(resolveDetailBentoStyle("standard", energyDark, 20).bg).not.toBe(
    resolveDetailBentoStyle("standard", energyLight, 20).bg,
  );
});

test("R34 keyboard shortcuts, multi-page bounds, zoom/rotation & media a11y labels", () => {
  // Canonical keyboard shortcuts present with non-empty keys & labels
  const ids = PTILO_DETAIL_KEYBOARD_SHORTCUTS.map((s) => s.id);
  expect(ids).toContain("prevPage");
  expect(ids).toContain("nextPage");
  expect(ids).toContain("zoomIn");
  expect(ids).toContain("zoomOut");
  expect(ids).toContain("rotate");
  expect(ids).toContain("close");
  for (const hint of PTILO_DETAIL_KEYBOARD_SHORTCUTS) {
    expect(hint.keys.length).toBeGreaterThan(0);
    expect(hint.label.length).toBeGreaterThan(0);
  }

  // Multi-page bounds protection
  expect(clampPtiloDetailPageIndex(-3, 5)).toBe(0);
  expect(clampPtiloDetailPageIndex(99, 5)).toBe(4);
  expect(clampPtiloDetailPageIndex(Number.NaN, 5)).toBe(0);
  expect(clampPtiloDetailPageIndex(2, 0)).toBe(0);
  expect(stepPtiloDetailPageIndex(0, -1, 4)).toBe(0);
  expect(stepPtiloDetailPageIndex(3, 1, 4)).toBe(3);
  expect(stepPtiloDetailPageIndex(1, 2, 4)).toBe(3);

  // Zoom & rotation clamps
  expect(clampPtiloDetailZoom(0.1)).toBe(0.5);
  expect(clampPtiloDetailZoom(9.9)).toBe(4.0);
  expect(clampPtiloDetailZoom(Number.NaN)).toBe(1.0);
  expect(stepPtiloDetailRotation(270, 90)).toBe(0);
  expect(stepPtiloDetailRotation(0, -90)).toBe(270);

  // Accessible media label reflects page, total, zoom % & rotation
  expect(
    formatPtiloDetailMediaA11yLabel({
      title: "温室之光",
      pageIndex: 1,
      pageCount: 4,
      zoom: 1.5,
      rotationDeg: 90,
    }),
  ).toBe("温室之光，第 2 页，共 4 页，缩放 150%，旋转 90°");
  expect(
    formatPtiloDetailMediaA11yLabel({
      title: "单图",
      pageIndex: -5,
      pageCount: 1,
    }),
  ).toBe("单图，第 1 页，共 1 页，缩放 100%");
});

test("R36 reducedMotion drawer/toolbar/scroll contract & long-image aspect guards", () => {
  const reduced = resolvePtiloDetailMotionConfig(true);
  expect(reduced.reducedMotion).toBe(true);
  expect(reduced.drawerDurationMs).toBe(0);
  expect(reduced.toolbarDurationMs).toBe(0);
  expect(reduced.pageScrollAnimated).toBe(false);

  const normal = resolvePtiloDetailMotionConfig(false);
  expect(normal.reducedMotion).toBe(false);
  expect(normal.drawerDurationMs).toBeGreaterThan(0);
  expect(normal.toolbarDurationMs).toBeGreaterThan(0);
  expect(normal.pageScrollAnimated).toBe(true);

  expect(isPtiloDetailLongImage(1000, 2200)).toBe(true);
  expect(isPtiloDetailLongImage(1000, 1400)).toBe(false);
  expect(isPtiloDetailLongImage(0, 2000)).toBe(false);
  expect(isPtiloDetailLongImage(Number.NaN, 2000)).toBe(false);
});

test("R39 retry button a11y labels & multi-page failure text guards", () => {
  expect(formatLaneBRetryA11yLabel("重试第 2 页", "第 2 / 5 页加载失败")).toBe(
    "重试第 2 页：第 2 / 5 页加载失败",
  );
  expect(formatLaneBRetryA11yLabel("   ", "")).toBe("重试");
  expect(formatLaneBRetryA11yLabel("重试评论", "网络超时")).toBe("重试评论：网络超时");
  expect(
    formatPtiloDetailMediaA11yLabel({
      title: "超长标题作品在窄屏下的省略保护测试",
      pageIndex: 1,
      pageCount: 5,
    }),
  ).toBe("超长标题作品在窄屏下的省略保护测试，第 2 页，共 5 页，缩放 100%");
});

test("R42 zoom bounds clamping (0.5..4.0), double-tap reset & narrow drawer auto-collapse", async () => {
  const {
    clampPtiloDetailZoom,
    PTILO_DETAIL_NARROW_COLLAPSE_BREAKPOINT,
    resolvePtiloDetailDoubleTapZoom,
    shouldAutoCollapsePtiloDetailDrawer,
  } = await import("../packages/venire-ui/src/components/detail/detail_customizer_contract");

  expect(clampPtiloDetailZoom(0.1)).toBe(0.5);
  expect(clampPtiloDetailZoom(0.5)).toBe(0.5);
  expect(clampPtiloDetailZoom(2.345)).toBe(2.35);
  expect(clampPtiloDetailZoom(8.0)).toBe(4.0);
  expect(clampPtiloDetailZoom(Number.NaN)).toBe(1.0);
  expect(clampPtiloDetailZoom(Number.POSITIVE_INFINITY)).toBe(1.0);

  // Double-tap toggles 1.0 -> 2.0, then any zoomed state resets to 1.0
  expect(resolvePtiloDetailDoubleTapZoom(1.0)).toBe(2.0);
  expect(resolvePtiloDetailDoubleTapZoom(0.75)).toBe(2.0);
  expect(resolvePtiloDetailDoubleTapZoom(2.0)).toBe(1.0);
  expect(resolvePtiloDetailDoubleTapZoom(3.5)).toBe(1.0);
  expect(resolvePtiloDetailDoubleTapZoom(1.0, 9.0)).toBe(4.0);

  // Narrow-screen drawer auto-collapse around breakpoint
  expect(PTILO_DETAIL_NARROW_COLLAPSE_BREAKPOINT).toBe(720);
  expect(shouldAutoCollapsePtiloDetailDrawer(390, true)).toBe(true);
  expect(shouldAutoCollapsePtiloDetailDrawer(719, true)).toBe(true);
  expect(shouldAutoCollapsePtiloDetailDrawer(720, true)).toBe(false);
  expect(shouldAutoCollapsePtiloDetailDrawer(1280, true)).toBe(false);
  expect(shouldAutoCollapsePtiloDetailDrawer(1280, false)).toBe(true);
  expect(shouldAutoCollapsePtiloDetailDrawer(Number.NaN, true)).toBe(true);
});
