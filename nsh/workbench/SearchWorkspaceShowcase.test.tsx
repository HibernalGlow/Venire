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

test("PtiloSearchWorkspace 1:1 parity (Energy + Expressive Dark/Light + multi-source + halo motion)", async () => {
  const app = await open("./SearchWorkspaceShowcase.tsx", {
    platform: "macos",
    width: 960,
    height: 200,
  });

  expect(app.texts()).toContain("智能");
  expect(app.texts()).toContain("搜索");
  expect(app.texts()).toContain("存为预设");
  expect(app.texts()).toContain("图源");
  expect(app.texts()).toContain("Pixiv");
  expect(app.texts()).toContain("全部");

  // 1. Energy Dark baseline (Pixiv + 全部)
  await tryScreenshot(
    app,
    "../migration/screenshots/nsh_latest/ptilo_search_energy_dark.png",
  );

  // 2. Energy Dark cross-source unified mode (跨源统一 + MD5 去重 + 插画)
  await app.keyboard.press("u");
  await app.waitFor("MD5 去重");
  await tryScreenshot(
    app,
    "../migration/screenshots/nsh_latest/ptilo_search_energy_dark_unified.png",
  );

  // 3. Energy Light baseline (reset to Pixiv, toggle dark -> light)
  await app.keyboard.press("p");
  await app.keyboard.press("t");
  await tryScreenshot(
    app,
    "../migration/screenshots/nsh_latest/ptilo_search_energy_light.png",
  );

  // 4. Expressive (Calm M3E) Light & Dark baselines
  await app.keyboard.press("e");
  await tryScreenshot(
    app,
    "../migration/screenshots/nsh_latest/ptilo_search_expressive_light.png",
  );
  await app.keyboard.press("t");
  await tryScreenshot(
    app,
    "../migration/screenshots/nsh_latest/ptilo_search_expressive_dark.png",
  );
  expect(app.texts()).toContain("Pixiv");

  // 5. Switch back to Energy Dark and capture deterministic halo fade-in keyframes (t=0..300ms)
  await app.keyboard.press("e");
  const frames = [
    ["1", "t000.png"],
    ["2", "t040.png"],
    ["3", "t080.png"],
    ["4", "t120.png"],
    ["5", "t200.png"],
    ["6", "t300.png"],
  ] as const;

  for (const [key, filename] of frames) {
    await app.keyboard.press(key);
    await tryScreenshot(
      app,
      `../migration/screenshots/nsh_latest/motion_search/${filename}`,
    );
  }
});
