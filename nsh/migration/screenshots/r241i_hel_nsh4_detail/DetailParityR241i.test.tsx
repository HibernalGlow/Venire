import { expect, open, test } from "nsh/test";

test("NSH-4 R241i DetailParityShowcase 3-state capture", async () => {
  const narrow = await open("./App.tsx", {
    platform: "macos",
    width: 390,
    height: 844,
  });
  expect(narrow.texts()).toContain("作品详情");
  await narrow.screenshot("nsh/ptilo_detail_real_energy_dark.png");

  await narrow.press("NEXT_STATE");
  await narrow.screenshot("nsh/ptilo_detail_real_energy_light.png");

  const wide = await open("./App.tsx", {
    platform: "macos",
    width: 900,
    height: 680,
  });
  await wide.press("NEXT_STATE");
  await wide.press("NEXT_STATE");
  await wide.screenshot("nsh/ptilo_detail_real_wide_dark.png");
});
