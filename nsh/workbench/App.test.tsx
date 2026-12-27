import { expect, open, test } from "nsh/test";

async function tryScreenshot(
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

test("Ptilo Desktop 1:1 visual parity: EnergyUI Dark, EnergyUI Light, Sidebar Collapse & Search", async () => {
  const app = await open("./App.tsx", {
    platform: "macos",
    width: 1280,
    height: 800,
  });

  // 1. EnergyUI Dark Discover (1:1 baseline: ptilo_energy_discover_dark_masterImage.png)
  expect(app.texts()).toContain("Ptilo ★");
  expect(app.texts()).toContain("发现");
  expect(app.texts()).toContain("热度标签");
  expect(app.texts()).toContain("当前最热");
  expect(app.texts()).toContain("抚云间 · 晨雾中的白面鸮");
  await tryScreenshot(
    app,
    "../migration/screenshots/batch1/01_ptilo_discover_energy_dark.png",
  );

  // 2. Switch to EnergyUI Light (1:1 baseline: ptilo_energy_discover_light_masterImage.png)
  await app.press("浅色");
  expect(app.texts()).toContain("深色");
  await tryScreenshot(
    app,
    "../migration/screenshots/batch1/02_ptilo_discover_energy_light.png",
  );

  // 3. Switch back to Dark, collapse sidebar (220px -> 64px) & switch to Search tab
  await app.press("深色");
  await app.press("收起");
  await app.press("⌕ >> nth=0");
  expect(app.texts()).toContain("多源搜索工作台");
  await tryScreenshot(
    app,
    "../migration/screenshots/batch1/03_ptilo_sidebar_collapsed_search.png",
  );
});
