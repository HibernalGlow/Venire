import { expect, open, test } from "nsh/test";

test("NSH-99 RossiUpscalePopover renders SR + Colorize + Progress + Compare states", async () => {
  const dark = await open("./DesktopDark.tsx", {
    platform: "macos",
    width: 1920,
    height: 1209,
  });
  const texts = dark.texts().join(" ");
  expect(texts).toContain("漫画上色");
  expect(texts).toContain("68%");
  expect(texts).toContain("45%");
  expect(texts).toContain("色度强度 90%");
  expect(texts).toContain("亮度融合 10%");
  await dark.screenshot("nsh/nsh99_desktop_dark_1920x1209.png");

  const light = await open("./DesktopLight.tsx", {
    platform: "macos",
    width: 1920,
    height: 1209,
  });
  const lightTexts = light.texts().join(" ");
  expect(lightTexts).toContain("正在对比原图");
  expect(lightTexts).toContain("原图对比");
  await light.screenshot("nsh/nsh99_desktop_light_compare_1920x1209.png");

  const mobile = await open("./MobileDark.tsx", {
    platform: "macos",
    width: 585,
    height: 1209,
    safeArea: { bottom: 34 },
  });
  const mobileTexts = mobile.texts().join(" ");
  expect(mobileTexts).toContain("漫画上色");
  expect(mobileTexts).toContain("队列处理中");
  await mobile.screenshot("nsh/nsh99_mobile_dark_585x1209.png");
});
