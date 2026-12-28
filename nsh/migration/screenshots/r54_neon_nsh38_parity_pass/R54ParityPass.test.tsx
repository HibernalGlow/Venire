import { expect, open, test } from "nsh/test";


test("R54 Recommend: Desktop Dark/Light/Energy + Mobile Dark screenshots", async () => {
  const deskDark = await open("./entries/RecommendDesktopDark.tsx", {
    platform: "macos",
    width: 1920,
    height: 1209,
    colorScheme: "dark",
  });
  expect(deskDark.texts().join(" ")).toContain("推荐");
  await deskDark.screenshot("raw/recommend_desktop_dark.png");

  const mobDark = await open("./entries/RecommendMobileDark.tsx", {
    platform: "macos",
    width: 585,
    height: 1209,
    colorScheme: "dark",
    safeArea: { bottom: 34 },
  });
  expect(mobDark.texts().join(" ")).toContain("Pixiv");
  await mobDark.screenshot("raw/recommend_mobile_dark.png");

  const deskLight = await open("./entries/RecommendDesktopLight.tsx", {
    platform: "macos",
    width: 1920,
    height: 1209,
    colorScheme: "light",
  });
  expect(deskLight.texts().join(" ")).toContain("推荐");
  await deskLight.screenshot("raw/recommend_desktop_light.png");

  const deskEnergy = await open("./entries/RecommendDesktopEnergy.tsx", {
    platform: "macos",
    width: 1920,
    height: 1209,
    colorScheme: "dark",
  });
  expect(deskEnergy.texts().join(" ")).toContain("推荐");
  await deskEnergy.screenshot("raw/recommend_desktop_energy.png");
});


test("R54 Discover: Desktop Dark/Light/Energy + Mobile Dark screenshots", async () => {
  const deskDark = await open("./entries/DiscoverDesktopDark.tsx", {
    platform: "macos",
    width: 1920,
    height: 1209,
    colorScheme: "dark",
  });
  expect(deskDark.texts().join(" ")).toContain("发现");
  await deskDark.screenshot("raw/discover_desktop_dark.png");

  const mobDark = await open("./entries/DiscoverMobileDark.tsx", {
    platform: "macos",
    width: 585,
    height: 1209,
    colorScheme: "dark",
    safeArea: { bottom: 34 },
  });
  expect(mobDark.texts().join(" ")).toContain("发现");
  await mobDark.screenshot("raw/discover_mobile_dark.png");

  const deskLight = await open("./entries/DiscoverDesktopLight.tsx", {
    platform: "macos",
    width: 1920,
    height: 1209,
    colorScheme: "light",
  });
  expect(deskLight.texts().join(" ")).toContain("发现");
  await deskLight.screenshot("raw/discover_desktop_light.png");

  const deskEnergy = await open("./entries/DiscoverDesktopEnergy.tsx", {
    platform: "macos",
    width: 1920,
    height: 1209,
    colorScheme: "dark",
  });
  expect(deskEnergy.texts().join(" ")).toContain("发现");
  await deskEnergy.screenshot("raw/discover_desktop_energy.png");
});


test("R54 Following: Desktop Dark/Light/Energy + Mobile Dark screenshots", async () => {
  const deskDark = await open("./entries/FollowingDesktopDark.tsx", {
    platform: "macos",
    width: 1920,
    height: 1209,
    colorScheme: "dark",
  });
  expect(deskDark.texts().join(" ")).toContain("关注动态");
  await deskDark.screenshot("raw/following_desktop_dark.png");

  const mobDark = await open("./entries/FollowingMobileDark.tsx", {
    platform: "macos",
    width: 585,
    height: 1209,
    colorScheme: "dark",
    safeArea: { bottom: 34 },
  });
  expect(mobDark.texts().join(" ")).toContain("关注动态");
  await mobDark.screenshot("raw/following_mobile_dark.png");

  const deskLight = await open("./entries/FollowingDesktopLight.tsx", {
    platform: "macos",
    width: 1920,
    height: 1209,
    colorScheme: "light",
  });
  expect(deskLight.texts().join(" ")).toContain("关注动态");
  await deskLight.screenshot("raw/following_desktop_light.png");

  const deskEnergy = await open("./entries/FollowingDesktopEnergy.tsx", {
    platform: "macos",
    width: 1920,
    height: 1209,
    colorScheme: "dark",
  });
  expect(deskEnergy.texts().join(" ")).toContain("关注动态");
  await deskEnergy.screenshot("raw/following_desktop_energy.png");
});


test("R54 Library: Desktop Dark/Light/Energy + Mobile Dark screenshots", async () => {
  const deskDark = await open("./entries/LibraryDesktopDark.tsx", {
    platform: "macos",
    width: 1920,
    height: 1209,
    colorScheme: "dark",
  });
  expect(deskDark.texts().join(" ")).toContain("收藏");
  await deskDark.screenshot("raw/library_desktop_dark.png");

  const mobDark = await open("./entries/LibraryMobileDark.tsx", {
    platform: "macos",
    width: 585,
    height: 1209,
    colorScheme: "dark",
    safeArea: { bottom: 34 },
  });
  expect(mobDark.texts().join(" ")).toContain("收藏");
  await mobDark.screenshot("raw/library_mobile_dark.png");

  const deskLight = await open("./entries/LibraryDesktopLight.tsx", {
    platform: "macos",
    width: 1920,
    height: 1209,
    colorScheme: "light",
  });
  expect(deskLight.texts().join(" ")).toContain("收藏");
  await deskLight.screenshot("raw/library_desktop_light.png");

  const deskEnergy = await open("./entries/LibraryDesktopEnergy.tsx", {
    platform: "macos",
    width: 1920,
    height: 1209,
    colorScheme: "dark",
  });
  expect(deskEnergy.texts().join(" ")).toContain("收藏");
  await deskEnergy.screenshot("raw/library_desktop_energy.png");
});


test("R54 Me: Desktop Dark/Light/Energy + Mobile Dark screenshots", async () => {
  const deskDark = await open("./entries/MeDesktopDark.tsx", {
    platform: "macos",
    width: 1920,
    height: 1209,
    colorScheme: "dark",
  });
  expect(deskDark.texts().join(" ")).toContain("我的");
  await deskDark.screenshot("raw/me_desktop_dark.png");

  const mobDark = await open("./entries/MeMobileDark.tsx", {
    platform: "macos",
    width: 585,
    height: 1209,
    colorScheme: "dark",
    safeArea: { bottom: 34 },
  });
  expect(mobDark.texts().join(" ")).toContain("我的");
  await mobDark.screenshot("raw/me_mobile_dark.png");

  const deskLight = await open("./entries/MeDesktopLight.tsx", {
    platform: "macos",
    width: 1920,
    height: 1209,
    colorScheme: "light",
  });
  expect(deskLight.texts().join(" ")).toContain("我的");
  await deskLight.screenshot("raw/me_desktop_light.png");

  const deskEnergy = await open("./entries/MeDesktopEnergy.tsx", {
    platform: "macos",
    width: 1920,
    height: 1209,
    colorScheme: "dark",
  });
  expect(deskEnergy.texts().join(" ")).toContain("我的");
  await deskEnergy.screenshot("raw/me_desktop_energy.png");
});
