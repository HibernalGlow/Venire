import { open, test } from "nsh/test";

test("capture Lane B dual-theme desktop and mobile screenshots", async () => {
  // 1. Novel External Open — desktop (menu open with saved program)
  const extDesktop = await open("./ShowcaseApp.tsx", {
    platform: "macos",
    width: 840,
    height: 680,
    uiScale: 2,
  });
  await extDesktop.press("id:ptilo_novel_external_open_btn");
  await extDesktop.waitFor("用指定程序打开 (TextEdit)");
  await extDesktop.screenshot("./screenshots/b_novel_external_open_desktop_light.png");
  await extDesktop.keyboard.press("t");
  await extDesktop.wait(120);
  await extDesktop.screenshot("./screenshots/b_novel_external_open_desktop_dark.png");

  // 2. Novel External Open — mobile (chooser menu open)
  const extMobile = await open("./ShowcaseApp.tsx", {
    platform: "macos",
    width: 780,
    height: 600,
    uiScale: 2,
  });
  await extMobile.keyboard.press("2");
  await extMobile.wait(80);
  await extMobile.press("id:ptilo_novel_external_open_btn");
  await extMobile.waitFor("选择其他程序打开小说…");
  await extMobile.screenshot("./screenshots/b_novel_external_open_mobile_light.png");
  await extMobile.keyboard.press("t");
  await extMobile.wait(120);
  await extMobile.screenshot("./screenshots/b_novel_external_open_mobile_dark.png");

  // 3. Artist Novel Series shelf + Expressive Novel Tile
  const novelShelf = await open("./ShowcaseApp.tsx", {
    platform: "macos",
    width: 1280,
    height: 600,
    uiScale: 2,
  });
  await novelShelf.keyboard.press("3");
  await novelShelf.waitFor("跨系列合并下载");
  await novelShelf.screenshot("./screenshots/b_artist_novel_series_light.png");
  await novelShelf.keyboard.press("t");
  await novelShelf.wait(120);
  await novelShelf.screenshot("./screenshots/b_artist_novel_series_dark.png");

  // 4. Artist Manga Series shelf
  const mangaShelf = await open("./ShowcaseApp.tsx", {
    platform: "macos",
    width: 1280,
    height: 400,
    uiScale: 2,
  });
  await mangaShelf.keyboard.press("4");
  await mangaShelf.waitFor("漫画系列");
  await mangaShelf.screenshot("./screenshots/b_artist_manga_series_light.png");
  await mangaShelf.keyboard.press("t");
  await mangaShelf.wait(120);
  await mangaShelf.screenshot("./screenshots/b_artist_manga_series_dark.png");

  // 5. Manga Series Workspace Host — desktop & mobile dark
  const wsDesktop = await open("./ShowcaseApp.tsx", {
    platform: "macos",
    width: 1120,
    height: 1120,
    uiScale: 2,
  });
  await wsDesktop.keyboard.press("5");
  await wsDesktop.waitFor("系列目录 (2)");
  await wsDesktop.screenshot("./screenshots/b_manga_series_workspace_light.png");
  await wsDesktop.keyboard.press("t");
  await wsDesktop.wait(120);
  await wsDesktop.screenshot("./screenshots/b_manga_series_workspace_dark.png");

  const wsMobile = await open("./ShowcaseApp.tsx", {
    platform: "macos",
    width: 780,
    height: 1240,
    uiScale: 2,
  });
  await wsMobile.keyboard.press("5");
  await wsMobile.keyboard.press("t");
  await wsMobile.waitFor("系列目录 (2)");
  await wsMobile.wait(120);
  await wsMobile.screenshot("./screenshots/b_manga_series_workspace_mobile_dark.png");

  // 6. Artist Workspace Profile
  const profile = await open("./ShowcaseApp.tsx", {
    platform: "macos",
    width: 1280,
    height: 1120,
    uiScale: 2,
  });
  await profile.keyboard.press("6");
  await profile.waitFor("基本信息");
  await profile.screenshot("./screenshots/b_artist_workspace_profile_light.png");
  await profile.keyboard.press("t");
  await profile.wait(120);
  await profile.screenshot("./screenshots/b_artist_workspace_profile_dark.png");
});
