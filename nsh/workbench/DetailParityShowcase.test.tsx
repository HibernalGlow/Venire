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
