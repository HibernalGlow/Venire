import { expect, open, test } from "nsh/test";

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

test("VenireSidebar full state matrix + motion keyframes (220x800 & 64x800)", async () => {
  // 1. Expanded matrix (states 0..3) + Motion keyframes (states 4..8) at 220x800
  const expandedApp = await open("./SidebarShowcase.tsx", {
    platform: "macos",
    width: 220,
    height: 800,
  });

  expect(expandedApp.texts()).toContain("Ptilo ★");
  expect(expandedApp.texts()).toContain("发现");

  const expandedPaths = [
    "../migration/screenshots/nsh_latest/venire_sidebar_energy_dark.png",
    "../migration/screenshots/nsh_latest/venire_sidebar_energy_light.png",
    "../migration/screenshots/nsh_latest/venire_sidebar_shapes_dark.png",
    "../migration/screenshots/nsh_latest/venire_sidebar_shapes_light.png",
    "../migration/screenshots/nsh_latest/motion/sidebar_t000.png",
    "../migration/screenshots/nsh_latest/motion/sidebar_t060.png",
    "../migration/screenshots/nsh_latest/motion/sidebar_t120.png",
    "../migration/screenshots/nsh_latest/motion/sidebar_t200.png",
    "../migration/screenshots/nsh_latest/motion/sidebar_t300.png",
  ];

  for (let i = 0; i < expandedPaths.length; i++) {
    await shot(expandedApp, expandedPaths[i]);
    await expandedApp.press("NEXT_STATE");
  }

  // 2. Collapsed matrix (states 9..12) at 64x800
  const collapsedApp = await open("./SidebarShowcase.tsx", {
    platform: "macos",
    width: 64,
    height: 800,
  });

  // Advance to state 9
  for (let i = 0; i < 9; i++) {
    await collapsedApp.press("NEXT_STATE");
  }

  const collapsedPaths = [
    "../migration/screenshots/nsh_latest/venire_sidebar_collapsed_bare_dark.png",
    "../migration/screenshots/nsh_latest/venire_sidebar_collapsed_bare_light.png",
    "../migration/screenshots/nsh_latest/venire_sidebar_collapsed_shapes_dark.png",
    "../migration/screenshots/nsh_latest/venire_sidebar_collapsed_shapes_light.png",
  ];

  for (let i = 0; i < collapsedPaths.length; i++) {
    await shot(collapsedApp, collapsedPaths[i]);
    if (i < collapsedPaths.length - 1) {
      await collapsedApp.press("NEXT_STATE");
    }
  }
});
