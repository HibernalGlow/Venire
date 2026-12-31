import { expect, open, test } from "nsh/test";

test("NSH-66 desktop 1920x1209 masonry defaults & custom styles", async () => {
  const app = await open("./Nsh66MasonryParityDesktop.tsx", {
    platform: "macos",
    width: 1920,
    height: 1209,
  });

  const texts = app.texts().join(" ");
  expect(texts).toContain("gap:12");
  expect(texts).toContain("r:8");
  expect(texts).toContain("minW:210");
  expect(texts).toContain("overlay");
  await app.screenshot("nsh/nsh66_desktop_dark_1920x1209.png");

  await app.press("id:toggle-theme");
  await app.screenshot("nsh/nsh66_desktop_light_1920x1209.png");

  await app.press("id:toggle-theme");
  await app.press("id:cycle-style");
  expect(app.texts().join(" ")).toContain("classic");
  await app.screenshot("nsh/nsh66_desktop_classic_dark_1920x1209.png");

  await app.press("id:cycle-style");
  expect(app.texts().join(" ")).toContain("pure");
  await app.screenshot("nsh/nsh66_desktop_pure_dark_1920x1209.png");
});

test("NSH-66 mobile 585x1209 masonry defaults (dark & light)", async () => {
  const app = await open("./Nsh66MasonryParityMobile.tsx", {
    platform: "macos",
    width: 585,
    height: 1209,
  });

  const texts = app.texts().join(" ");
  expect(texts).toContain("gap:12");
  expect(texts).toContain("r:8");
  expect(texts).toContain("minW:210");
  await app.screenshot("nsh/nsh66_mobile_dark_585x1209.png");

  await app.press("id:toggle-theme");
  await app.screenshot("nsh/nsh66_mobile_light_585x1209.png");
});
