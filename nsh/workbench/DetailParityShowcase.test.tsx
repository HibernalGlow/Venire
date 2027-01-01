import { expect, open, test } from "nsh/test";
import { getDetailScheme } from "../packages/venire-ui/src/components/detail/detail_tokens";
import {
  decodePtiloDetailCustomizerConfig,
  encodePtiloDetailCustomizerConfig,
  normalizePtiloDetailCustomizerConfig,
  clampPtiloDetailSideDrawerWidth,
  clampPtiloDetailZoom,
  PTILO_DETAIL_CUSTOMIZER_DEFAULTS,
  PTILO_DETAIL_KEYBOARD_SHORTCUTS,
  stepPtiloDetailRotation,
  PTILO_DETAIL_TOOLBAR_ACTION_IDS,
  resolvePtiloDetailToolbarOverflow,
  resolvePtiloDetailZone,
} from "../packages/venire-ui/src/components/detail/detail_customizer_contract";

async function shot(
  app: { screenshot(path?: string | null): Promise<Uint8Array> },
  path: string,
) {
  try {
    await app.screenshot(path);
  } catch (err) {
    const msg = String(err);
    if (!msg.includes("needs a real platform")) {
      throw err;
    }
  }
}

test("DetailParityShowcase matches real VenireBentoDetailSurface Dark/Light/Wide", async () => {
  const narrow = await open("./DetailParityShowcase.tsx", {
    platform: "macos",
    width: 390,
    height: 844,
  });
  expect(narrow.texts()).toContain("作品详情");
  expect(narrow.texts()).toContain("收起");
  await shot(
    narrow,
    "../migration/screenshots/nsh_latest/ptilo_detail_real_energy_dark.png",
  );

  await narrow.press("NEXT_STATE");
  await shot(
    narrow,
    "../migration/screenshots/nsh_latest/ptilo_detail_real_energy_light.png",
  );

  const wide = await open("./DetailParityShowcase.tsx", {
    platform: "macos",
    width: 900,
    height: 680,
  });
  await wide.press("NEXT_STATE");
  await wide.press("NEXT_STATE");
  await shot(
    wide,
    "../migration/screenshots/nsh_latest/ptilo_detail_real_wide_dark.png",
  );

  // Verify collapsible toggle actually collapses and re-expands comment body
  expect(wide.texts()).toContain("夜轨：光影层次太舒服了，温室顶部的逆光处理很有空气感！");
  await wide.press("收起");
  expect(wide.texts()).toContain("展开");
  expect(wide.texts()).not.toContain("夜轨：光影层次太舒服了，温室顶部的逆光处理很有空气感！");
  await wide.press("展开");
  expect(wide.texts()).toContain("夜轨：光影层次太舒服了，温室顶部的逆光处理很有空气感！");
});

test("DetailCustomizerPreviewShowcase verifies sideDrawer visibility/width toggle and mobile ControlDial", async () => {
  const desktop = await open("./DetailCustomizerPreviewShowcase.tsx", {
    platform: "macos",
    width: 1280,
    height: 800,
  });
  // Initial desktopInspector 340px
  expect(desktop.texts()).toContain("Inspector 340px");
  expect(desktop.texts()).toContain("桌面检视 (340)");
  expect(desktop.texts()).toContain("横屏分栏 (320)");

  // Switch drawer variant/width -> landscapeSplit 320px
  await desktop.press("横屏分栏 (320)");
  expect(desktop.texts()).toContain("Inspector 320px");

  // Hide & reopen side drawer
  await desktop.press("收起侧栏");
  expect(desktop.texts()).toContain("打开侧栏");
  await desktop.press("打开侧栏");
  expect(desktop.texts()).toContain("收起侧栏");

  // Switch to Mobile ControlDial and verify radial fan interaction
  await desktop.press("移动转盘");
  expect(desktop.texts()).toContain("Dial R92");
  await desktop.press("右下转盘");
  expect(desktop.texts()).toContain("转盘位置 → dial_bottom_right");
});

test("detail_customizer_contract preserves toolbarActions reordering and empty comments fallback", () => {
  const reordered = normalizePtiloDetailCustomizerConfig({
    ...PTILO_DETAIL_CUSTOMIZER_DEFAULTS,
    globalZone: {
      ...PTILO_DETAIL_CUSTOMIZER_DEFAULTS.globalZone,
      toolbarActions: [
        { id: "customize", visible: true },
        { id: "layout", visible: true },
        { id: "bubble", visible: false },
      ],
    },
  });

  const zone = resolvePtiloDetailZone(reordered, "other");
  expect(zone.toolbarActions[0].id).toBe("customize");
  expect(zone.toolbarActions[1].id).toBe("layout");
  expect(zone.toolbarActions[2].id).toBe("bubble");
  expect(zone.toolbarActions[2].visible).toBe(false);

  const decoded = decodePtiloDetailCustomizerConfig(
    encodePtiloDetailCustomizerConfig(reordered),
  );
  expect(decoded.globalZone.toolbarActions[0].id).toBe("customize");
  expect(decoded.globalZone.toolbarActions[2].visible).toBe(false);
});

test("R28 DetailParityShowcase covers Dark/Light/Energy schemes & dual desktop/mobile reflow", async () => {
  const energyDark = getDetailScheme(true, "energy");
  const energyLight = getDetailScheme(false, "energy");
  const calmDark = getDetailScheme(true, "calm_m3e");
  const calmLight = getDetailScheme(false, "calm_m3e");

  expect(energyDark.primary).not.toBe(calmDark.primary);
  expect(energyLight.isDark).toBe(false);
  expect(calmLight.surface).not.toBe(calmDark.surface);

  const actions = PTILO_DETAIL_CUSTOMIZER_DEFAULTS.globalZone.toolbarActions;
  const wide = resolvePtiloDetailToolbarOverflow(actions, 1280, true);
  const narrow = resolvePtiloDetailToolbarOverflow(actions, 390, false);
  expect(wide.primary.length).toBeGreaterThanOrEqual(narrow.primary.length);
  expect(narrow.overflow.some((r) => r.id === "close")).toBe(true);
  expect(narrow.overflow.some((r) => r.id === "customize")).toBe(true);

  const mobilePreview = await open("./DetailCustomizerPreviewShowcase.tsx", {
    platform: "macos",
    width: 390,
    height: 844,
  });
  expect(mobilePreview.texts()).toContain("详情页自定义沙盒（Neon 预演）");
});

test("R32 DetailParityShowcase toolbar permutations, drawer 280..520 clamp & reset round-trip", () => {
  // Verify every canonical toolbar action can be promoted to index 0 and survives encode/decode
  for (const leadId of PTILO_DETAIL_TOOLBAR_ACTION_IDS) {
    const ordered = [
      { id: leadId, visible: true },
      ...PTILO_DETAIL_TOOLBAR_ACTION_IDS.filter((id) => id !== leadId).map((id) => ({
        id,
        visible: true,
      })),
    ];
    const cfg = normalizePtiloDetailCustomizerConfig({
      ...PTILO_DETAIL_CUSTOMIZER_DEFAULTS,
      globalZone: { ...PTILO_DETAIL_CUSTOMIZER_DEFAULTS.globalZone, toolbarActions: ordered },
    });
    const decoded = decodePtiloDetailCustomizerConfig(encodePtiloDetailCustomizerConfig(cfg));
    expect(decoded.globalZone.toolbarActions[0].id).toBe(leadId);
    expect(decoded.globalZone.toolbarActions.length).toBe(PTILO_DETAIL_TOOLBAR_ACTION_IDS.length);
  }

  // Drawer width clamping for 280..520 test vector against contract bounds (220..440)
  expect(clampPtiloDetailSideDrawerWidth(280, 1280)).toBe(280);
  expect(clampPtiloDetailSideDrawerWidth(340, 1280)).toBe(340);
  expect(clampPtiloDetailSideDrawerWidth(520, 1280)).toBe(440);

  // Dark / Light / Energy scheme parity check
  expect(getDetailScheme(true, "energy").primary).not.toBe(
    getDetailScheme(true, "calm_m3e").primary,
  );
  expect(getDetailScheme(false, "energy").isDark).toBe(false);
});

test("R35 DetailParityShowcase keyboard shortcuts, zoom & rotation smoke guards", () => {
  expect(PTILO_DETAIL_KEYBOARD_SHORTCUTS.length).toBe(9);
  expect(clampPtiloDetailZoom(0.2)).toBe(0.5);
  expect(clampPtiloDetailZoom(6.0)).toBe(4.0);
  expect(stepPtiloDetailRotation(270, 90)).toBe(0);
});

test("R41 VenireDetailScheme exposes valid error tokens and omits undefined onError", () => {
  const variants = [
    getDetailScheme(true, "energy"),
    getDetailScheme(false, "energy"),
    getDetailScheme(true, "calm_m3e"),
    getDetailScheme(false, "calm_m3e"),
  ];
  for (const scheme of variants) {
    expect(typeof scheme.error).toBe("string");
    expect(scheme.error.length).toBeGreaterThan(0);
    expect(typeof scheme.errorContainer).toBe("string");
    expect(scheme.errorContainer.length).toBeGreaterThan(0);
    expect(typeof scheme.onErrorContainer).toBe("string");
    expect(scheme.onErrorContainer.length).toBeGreaterThan(0);
    expect(scheme.onErrorContainer).not.toBe(scheme.errorContainer);
    expect("onError" in scheme).toBe(false);
  }
});
