import { expect, open, test } from "nsh/test";
import {
  resolveSiteDockLayout,
  X_DEFAULT_HOME_TIMELINE_TABS,
  X_SITE_PRESET,
} from "../packages/venire-ui/src/components/sites/site_archetype_config";
import {
  extractXMediaEntries,
  formatXCount,
  formatXMediaDuration,
  xErrorForCode,
} from "../packages/venire-ui/src/components/x/x_formatters";
import { getXUiScheme } from "../packages/venire-ui/src/components/x/x_tokens";

test("NSH-29 X site preset, dock layout contract, formatters & 3-theme tokens", () => {
  expect(X_SITE_PRESET.canonicalKey).toBe("x");
  expect(X_SITE_PRESET.archetype).toBe("social");
  expect(X_SITE_PRESET.topBarPageId).toBe("x");
  expect(X_SITE_PRESET.defaultHomeTabName).toBe("FEED");
  expect(X_SITE_PRESET.accentColor).toBe("");

  expect(X_DEFAULT_HOME_TIMELINE_TABS.map((t) => t.id)).toEqual([
    "forYou",
    "following",
    "popular",
    "bookmarks",
    "likes",
    "deviceFollow",
  ]);

  const dock = resolveSiteDockLayout("x", "social");
  expect(dock.desktopTabs.map((t) => t.id)).toEqual([
    "home",
    "following",
    "search",
    "notifications",
    "lists",
    "dm",
    "overview",
    "settings",
  ]);
  expect(dock.mobileTabs.map((t) => t.id)).toEqual([
    "home",
    "following",
    "search",
    "notifications",
    "overview",
  ]);
  expect(dock.desktopTabs.map((t) => t.id)).not.toContain("discover");
  expect(dock.desktopTabs.map((t) => t.id)).not.toContain("me");

  expect(formatXCount(5400)).toBe("5.4K");
  expect(formatXCount(1_200_000)).toBe("1.2M");
  expect(formatXCount(0)).toBe("");
  expect(formatXMediaDuration(45200)).toBe("0:45");
  expect(extractXMediaEntries({ id: "p1", mediaUrls: ["local://a", "local://b"] }).length).toBe(2);
  expect(xErrorForCode("X_RATE_LIMITED", "zh")).toContain("频率限制");

  const dark = getXUiScheme(true, false);
  const light = getXUiScheme(false, false);
  const energyDark = getXUiScheme(true, true);
  expect(dark.isDark).toBe(true);
  expect(light.isDark).toBe(false);
  expect(energyDark.isEnergy).toBe(true);
  expect(dark.surface).not.toBe(light.surface);
  expect(energyDark.surface).not.toBe(dark.surface);
});

test("NSH-29 XSiteShowcase renders Desktop & Mobile across Dark/Light/Energy themes", async () => {
  const desktop = await open("./XSiteShowcase.tsx", {
    platform: "macos",
    width: 960,
    height: 604,
  });

  const texts = desktop.texts();
  expect(texts).toContain("X");
  expect(texts).toContain("社交");
  expect(texts).toContain("推荐");
  expect(texts).toContain("正在关注");
  expect(texts).toContain("特别关注");
  expect(texts).toContain("Venire Design Lab");
  expect(texts).toContain("社区注释");
  expect(texts).toContain("+1");
  expect(texts).toContain("0:45");
  expect(texts).toContain("GIF");
  expect(texts).toContain("通知示例");
  expect(texts).toContain("私信示例");

  // Switch to Light theme
  await desktop.press("id:x-toggle-theme");
  expect(desktop.texts()).toContain("亮");

  // Switch to Energy Dark theme
  await desktop.press("id:x-toggle-theme");
  await desktop.press("id:x-toggle-energy");
  expect(desktop.texts()).toContain("Energy");

  // Toggle search mode & post product chips
  await desktop.press("id:x-search-mode-users");
  await desktop.press("id:x-search-mode-posts");
  await desktop.press("id:x-search-product-Media");

  // Empty state & reset
  await desktop.press("id:x-toggle-state-empty");
  expect(desktop.texts()).toContain("暂无推文");
  await desktop.press("id:x-btn-empty-reset");
  expect(desktop.texts()).toContain("Venire Design Lab");

  // Error state & retry
  await desktop.press("id:x-toggle-state-error");
  expect(desktop.texts()).toContain("时间线加载失败");
  await desktop.press("id:x-btn-error-retry");
  expect(desktop.texts()).toContain("Venire Design Lab");

  // Mobile Dark / Light / Energy
  const mobile = await open("./XSiteShowcase.tsx", {
    platform: "macos",
    width: 390,
    height: 806,
  });
  await mobile.press("id:x-toggle-compact");
  expect(mobile.texts()).toContain("首页");
  expect(mobile.texts()).toContain("通知");

  await mobile.press("id:x-toggle-theme");
  expect(mobile.texts()).toContain("亮");

  await mobile.press("id:x-toggle-theme");
  await mobile.press("id:x-toggle-energy");
  expect(mobile.texts()).toContain("Energy");

  // R30: Desktop dock, 6-tab timeline, search product visibility & 3-theme round-trip
  await desktop.press("id:x-dock-dm");
  await desktop.press("id:x-dock-notifications");
  await desktop.press("id:x-dock-home");
  await desktop.press("id:x-timeline-tab-following");
  await desktop.press("id:x-timeline-tab-bookmarks");
  await desktop.press("id:x-timeline-tab-forYou");

  await desktop.press("id:x-search-mode-users");
  const userSearchTexts = desktop.texts();
  expect(userSearchTexts).not.toContain("热门");
  await desktop.press("id:x-search-mode-posts");
  expect(desktop.texts()).toContain("热门");
  await desktop.press("id:x-search-product-Latest");
  await desktop.press("id:x-search-product-Media");

  // Toggle Energy off and verify Light/Dark round-trip
  await desktop.press("id:x-toggle-energy");
  expect(desktop.texts()).toContain("常规");
  await desktop.press("id:x-toggle-theme");
  expect(desktop.texts()).toContain("亮");

  // Mobile NavigationBar 5-tab subset check
  await mobile.press("id:x-mobile-dock-notifications");
  await mobile.press("id:x-mobile-dock-overview");
  await mobile.press("id:x-mobile-dock-home");
  expect(mobile.texts()).toContain("首页");
  expect(mobile.texts()).toContain("正在关注");
});

test("NSH-29 R30 X formatter & token edge cases", () => {
  expect(formatXMediaDuration(0)).toBe("0:00");
  expect(xErrorForCode("UNKNOWN_CODE", "en").length).toBeGreaterThan(0);
  expect(xErrorForCode("UNKNOWN_CODE", "zh").length).toBeGreaterThan(0);
  const energyLight = getXUiScheme(false, true);
  expect(energyLight.isDark).toBe(false);
  expect(energyLight.isEnergy).toBe(true);
});

test("NSH-29 R32 pagination overflow, empty/missing media fallback, truncation & 3-theme tokens", () => {
  // Pagination / multi-media overflow beyond 4 tiles
  const sixMedia = extractXMediaEntries({
    id: "p6",
    mediaUrls: ["local://1", "local://2", "local://3", "local://4", "local://5", "local://6"],
  });
  expect(sixMedia.length).toBe(6);
  expect(sixMedia.length - 4).toBe(2);

  // Empty list & blank URL filtering contract (matches x_formatters.ts extractXMediaEntries)
  expect(extractXMediaEntries({ id: "p-empty" })).toEqual([]);
  expect(extractXMediaEntries({ id: "p-blank", mediaUrls: ["", "   "] })).toEqual([]);

  // Compact count formatting boundaries
  expect(formatXCount(999)).toBe("999");
  expect(formatXCount(1000)).toBe("1.0K");
  expect(formatXCount(10_500_000)).toBe("10.5M");

  // Dark / Light / Energy theme token separation
  const dark = getXUiScheme(true, false);
  const light = getXUiScheme(false, false);
  const energyDark = getXUiScheme(true, true);
  const energyLight = getXUiScheme(false, true);
  expect(dark.surface).not.toBe(light.surface);
  expect(energyDark.surface).not.toBe(dark.surface);
  expect(energyLight.surface).not.toBe(light.surface);
});
