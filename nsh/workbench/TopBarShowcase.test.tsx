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

test("PtiloTopBar 1:1 parity (Energy + Expressive Dark/Light + selection switch + motion filmstrip)", async () => {
  const app = await open("./TopBarShowcase.tsx", {
    platform: "macos",
    width: 960,
    height: 220,
  });

  expect(app.texts()).toContain("发现");
  expect(app.texts()).toContain("推荐");
  expect(app.texts()).toContain("榜单");
  expect(app.texts()).toContain("动态");
  expect(app.texts()).toContain("信息流");

  // 1. Energy Dark baseline (discover selected)
  await tryScreenshot(
    app,
    "../migration/screenshots/nsh_latest/ptilo_topbar_energy_dark.png",
  );

  // 2. Energy Dark with selection switched to 榜单 (ranking)
  await app.press("榜单");
  await app.waitFor("榜单");
  await app.keyboard.press("r");
  await tryScreenshot(
    app,
    "../migration/screenshots/nsh_latest/ptilo_topbar_energy_dark_selected_ranking.png",
  );

  // 3. Energy Light baseline (reset to discover, toggle dark -> light via 信息流 button)
  await app.keyboard.press("d");
  await app.press("信息流");
  await tryScreenshot(
    app,
    "../migration/screenshots/nsh_latest/ptilo_topbar_energy_light.png",
  );

  // 4. Expressive (Calm M3E) Light & Dark baselines
  await app.keyboard.press("e");
  await tryScreenshot(
    app,
    "../migration/screenshots/nsh_latest/ptilo_topbar_expressive_light.png",
  );
  await app.keyboard.press("t");
  await tryScreenshot(
    app,
    "../migration/screenshots/nsh_latest/ptilo_topbar_expressive_dark.png",
  );
  expect(app.texts()).toContain("发现");

  // 5. Switch back to Energy Dark and capture deterministic motion keyframes (t=0..300ms)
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
      `../migration/screenshots/nsh_latest/motion_topbar/${filename}`,
    );
  }
});
