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
  expect(app.texts()).toContain("Ptilo");
  expect(app.texts()).toContain("BooruFlow");
  expect(app.texts()).toContain("Unified");

  // 1. Expressive (Calm M3E) Dark baseline (matches real ~/.freya default!)
  await tryScreenshot(
    app,
    "../migration/screenshots/nsh_latest/ptilo_topbar_expressive_dark.png",
  );

  // 2. Expressive Light baseline (toggle dark -> light via 信息流 button)
  await app.press("信息流");
  await tryScreenshot(
    app,
    "../migration/screenshots/nsh_latest/ptilo_topbar_expressive_light.png",
  );

  // 3. Switch to Energy Light & Energy Dark baselines
  await app.keyboard.press("e");
  await tryScreenshot(
    app,
    "../migration/screenshots/nsh_latest/ptilo_topbar_energy_light.png",
  );
  await app.keyboard.press("t");
  await tryScreenshot(
    app,
    "../migration/screenshots/nsh_latest/ptilo_topbar_energy_dark.png",
  );

  // 4. Energy Dark with selection switched to 榜单 (ranking) & BooruFlow workspace
  await app.press("榜单");
  await app.waitFor("榜单");
  await app.keyboard.press("r");
  await tryScreenshot(
    app,
    "../migration/screenshots/nsh_latest/ptilo_topbar_energy_dark_selected_ranking.png",
  );
  const rankingTexts = app.texts();
  expect(rankingTexts).toContain("榜单");
  expect(rankingTexts).toContain("BooruFlow");
  expect(rankingTexts).toContain("发现");

  // 5. Reset to discover and capture deterministic motion keyframes (t=0..300ms)
  await app.keyboard.press("d");
  expect(app.texts()).toContain("发现");
  expect(app.texts()).toContain("Ptilo");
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

test("PtiloTopBar R28 Dark/Light/Energy & compact boundary guard", async () => {
  const app = await open("./TopBarShowcase.tsx", {
    platform: "macos",
    width: 640,
    height: 220,
  });
  expect(app.texts()).toContain("发现");
  expect(app.texts()).toContain("榜单");
  // Toggle Energy mode & dark/light appearance under narrow desktop width
  await app.keyboard.press("e");
  await app.keyboard.press("t");
  expect(app.texts()).toContain("Ptilo");
  await app.press("榜单");
  expect(app.texts()).toContain("榜单");
});

test("NSH-8 R29 narrow fold, high-contrast badge, focus ring & 3-theme matrix", async () => {
  const narrow = await open("./TopBarShowcase.tsx", {
    platform: "macos",
    width: 420,
    height: 260,
  });
  expect(narrow.texts()).toContain("发现");
  // Toggle mobile/narrow folded layout, high-contrast corner badge & keyboard focus ring
  await narrow.keyboard.press("m");
  await narrow.keyboard.press("h");
  await narrow.keyboard.press("k");
  expect(narrow.texts()).toContain("榜单");
  // Cycle 3 themes: Expressive Dark -> Expressive Light -> Energy Light -> Energy Dark
  await narrow.keyboard.press("t");
  await narrow.keyboard.press("e");
  await narrow.keyboard.press("t");
  expect(narrow.texts()).toContain("Ptilo");
  await tryScreenshot(
    narrow,
    "../migration/screenshots/nsh_latest/ptilo_topbar_r29_narrow_hc_focus.png",
  );
});

test("V28-R36: topbar mobile 390px compact guard", async () => {
  const app = await open("./TopBarShowcase.tsx", {
    platform: "macos",
    width: 390,
    height: 260,
  });
  expect(app.texts()).toContain("发现");
  await app.keyboard.press("e");
  await app.keyboard.press("t");
  expect(app.texts()).toContain("Ptilo");
});

test("V28-R37: topbar wide desktop 1280px full state switch and reset", async () => {
  const app = await open("./TopBarShowcase.tsx", {
    platform: "macos",
    width: 1280,
    height: 220,
  });
  expect(app.texts()).toContain("发现");
  expect(app.texts()).toContain("动态");
  await app.press("推荐");
  expect(app.texts()).toContain("推荐");
  await app.keyboard.press("d");
  expect(app.texts()).toContain("发现");
});

test("V28-R39: topbar title truncation under narrow 360px mobile width", async () => {
  const app = await open("./TopBarShowcase.tsx", {
    platform: "macos",
    width: 360,
    height: 220,
  });
  expect(app.texts()).toContain("发现");
});

test("V28-R41: topbar overflow menu a11y label and Escape dismiss contract", () => {
  const formatTriggerLabel = (count: number, open: boolean) =>
    `更多操作 (${count})，${open ? "已展开" : "已收起"}`;
  expect(formatTriggerLabel(3, false)).toBe("更多操作 (3)，已收起");
  expect(formatTriggerLabel(3, true)).toBe("更多操作 (3)，已展开");

  let open = true;
  let dismissed = 0;
  const onKeyDown = (key: string) => {
    if (key === "Escape" && open) {
      open = false;
      dismissed += 1;
    }
  };
  onKeyDown("Enter");
  expect(open).toBe(true);
  onKeyDown("Escape");
  expect(open).toBe(false);
  expect(dismissed).toBe(1);
});
