import { expect, open, test } from "nsh/test";

test("NSH-23 Wallhaven nsh-m3 parity — Desktop states (dark / 4K / color / empty / error / light)", async () => {
  const desktop = await open("./WallhavenM3SiteHome.tsx", {
    platform: "macos",
    width: 960,
    height: 604,
  });

  // 1. Initial dark latest (SFW only) + resolution/aspect-ratio corner badges
  const texts = desktop.texts();
  expect(texts).toContain("Wallhaven");
  expect(texts).toContain("Booru");
  expect(texts).toContain("SFW");
  expect(texts).toContain("3840×2160 · Alpine Twilight");
  expect(texts).toContain("4K · 16:9");
  expect(texts).toContain("2K · 16:9");
  expect(texts).toContain("21:9 · 21:9");
  expect(texts).not.toContain("5120×2880 · Coastal Mist 5K");
  await desktop.screenshot("nsh/wallhaven_m3_desktop_dark_latest.png");

  // 2. Toggle bookmark on first wallpaper
  await desktop.press("id:site-bookmark-btn-wh:6oxk1q");
  expect(desktop.texts()).toContain("已收藏");

  // 3. Apply 4K resolution filter chip + switch to ranking tab
  await desktop.press("id:site-res-btn");
  expect(desktop.texts()).toContain("≥ 4K");
  await desktop.press("id:site-tab-day");
  expect(desktop.texts()).toContain("#1");
  await desktop.screenshot("nsh/wallhaven_m3_desktop_dark_4k_day.png");

  // 4. Color palette filter boundary -> Empty state -> Reset recovery
  await desktop.press("id:site-color-chip-crimson");
  expect(desktop.texts()).toContain("暂无匹配壁纸");
  await desktop.screenshot("nsh/wallhaven_m3_desktop_dark_empty.png");

  await desktop.press("id:site-reset-filters-btn");
  expect(desktop.texts()).toContain("2560×1440 · Minimal Architecture");

  // 5. Color palette positive filter (cobalt -> only 4K alpine wallpaper)
  await desktop.press("id:site-color-chip-cobalt");
  expect(desktop.texts()).toContain("3840×2160 · Alpine Twilight");
  expect(desktop.texts()).not.toContain("2560×1440 · Minimal Architecture");
  await desktop.press("id:site-color-chip-cobalt");

  // 6. Error state -> Retry recovery
  await desktop.press("id:toggle-error");
  expect(desktop.texts()).toContain("壁纸加载失败");
  await desktop.screenshot("nsh/wallhaven_m3_desktop_dark_error.png");
  await desktop.press("id:site-retry-btn");
  expect(desktop.texts()).toContain("3840×2160 · Alpine Twilight");

  // 7. Toggle purity to include Sketchy & cycle sort/layout
  await desktop.press("id:site-purity-btn");
  expect(desktop.texts()).toContain("5120×2880 · Coastal Mist 5K");
  await desktop.press("id:site-sort-btn");
  await desktop.press("id:site-layout-btn");

  // 8. Switch to light theme surface
  await desktop.press("id:toggle-theme");
  await desktop.screenshot("nsh/wallhaven_m3_desktop_light_all.png");
});

test("NSH-23 Wallhaven nsh-m3 parity — Mobile states (dark / day / empty / light)", async () => {
  const mobile = await open("./WallhavenM3SiteHome.tsx", {
    platform: "macos",
    width: 293,
    height: 604,
  });

  // 1. Compact mobile dark latest
  await mobile.press("id:toggle-compact");
  const texts = mobile.texts();
  expect(texts).toContain("Wallhaven");
  expect(texts).toContain("Booru");
  expect(texts).toContain("深海蓝");
  await mobile.screenshot("nsh/wallhaven_m3_mobile_dark_latest.png");

  // 2. Ranking tab in compact mobile mode
  await mobile.press("id:site-tab-day");
  expect(mobile.texts()).toContain("#1");
  await mobile.screenshot("nsh/wallhaven_m3_mobile_dark_day.png");

  // 3. Mobile color palette filter empty boundary -> reset
  await mobile.press("id:site-color-chip-crimson");
  expect(mobile.texts()).toContain("暂无匹配壁纸");
  await mobile.press("id:site-reset-filters-btn");
  expect(mobile.texts()).toContain("3840×2160 · Alpine Twilight");

  // 3.5 Mobile error state & retry recovery
  await mobile.press("id:toggle-error");
  expect(mobile.texts()).toContain("壁纸加载失败");
  await mobile.press("id:site-retry-btn");
  expect(mobile.texts()).not.toContain("壁纸加载失败");
  expect(mobile.texts()).toContain("3840×2160 · Alpine Twilight");

  // 4. Compact mobile light surface
  await mobile.press("id:site-tab-latest");
  await mobile.press("id:toggle-theme");
  await mobile.screenshot("nsh/wallhaven_m3_mobile_light_latest.png");
});
