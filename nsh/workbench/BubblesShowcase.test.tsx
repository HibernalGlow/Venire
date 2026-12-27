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

test("VenireSidebarWorkspaceBubbles + VenireWorkspaceSwitcherPopover parity & motion (360x760)", async () => {
  const app = await open("./BubblesShowcase.tsx", {
    platform: "macos",
    width: 360,
    height: 760,
  });

  // Verify atomic component labels render properly
  const texts = app.texts();
  expect(texts).toContain("工作区气泡 (4)");
  expect(texts).toContain("WLOP");
  expect(texts).toContain("Re:Zero 第八章");
  expect(texts).toContain("切换工作空间");
  expect(texts).toContain("Ptilo ★");
  expect(texts).toContain("管理 / 新建工作空间…");

  const paths = [
    "../migration/screenshots/nsh_latest/venire_bubbles_energy_dark.png",
    "../migration/screenshots/nsh_latest/venire_bubbles_energy_light.png",
    "../migration/screenshots/nsh_latest/motion_bubbles/bubbles_t000.png",
    "../migration/screenshots/nsh_latest/motion_bubbles/bubbles_t040.png",
    "../migration/screenshots/nsh_latest/motion_bubbles/bubbles_t080.png",
    "../migration/screenshots/nsh_latest/motion_bubbles/bubbles_t120.png",
    "../migration/screenshots/nsh_latest/motion_bubbles/bubbles_t200.png",
    "../migration/screenshots/nsh_latest/motion_bubbles/bubbles_t300.png",
  ];

  for (let i = 0; i < paths.length; i++) {
    await shot(app, paths[i]);
    if (i < paths.length - 1) {
      await app.press("NEXT_STATE");
    }
  }
});
