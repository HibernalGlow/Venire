import { expect, open, test } from "nsh/test";

test("Artist Detail desktop dark all (1280x800)", async () => {
  const app = await open("./ArtistDetailDesktopDarkAll.tsx", {
    platform: "macos",
    width: 1280,
    height: 800,
  });
  const texts = app.texts();
  expect(texts).toContain("River Artist");
  expect(texts).toContain("已关注");
  expect(texts).toContain("漫画系列");
  await app.screenshot("nsh/artist_desktop_dark_all.png");
});

test("Artist Detail desktop dark info (1280x800)", async () => {
  const app = await open("./ArtistDetailDesktopDarkInfo.tsx", {
    platform: "macos",
    width: 1280,
    height: 800,
  });
  const texts = app.texts();
  expect(texts).toContain("基本信息");
  expect(texts).toContain("屏蔽此画师");
  await app.screenshot("nsh/artist_desktop_dark_info.png");
});

test("Artist Detail desktop light all (1280x800)", async () => {
  const app = await open("./ArtistDetailDesktopLightAll.tsx", {
    platform: "macos",
    width: 1280,
    height: 800,
  });
  const texts = app.texts();
  expect(texts).toContain("River Artist");
  await app.screenshot("nsh/artist_desktop_light_all.png");
});

test("Artist Detail mobile dark all (390x844)", async () => {
  const app = await open("./ArtistDetailMobileDarkAll.tsx", {
    platform: "macos",
    width: 390,
    height: 844,
  });
  const texts = app.texts();
  expect(texts).toContain("River Artist");
  await app.screenshot("nsh/artist_mobile_dark_all.png");
});
