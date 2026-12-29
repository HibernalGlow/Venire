import { expect, test } from "nsh/test";
import {
  classifySidebarRoute,
  coordinateSiteSwitch,
  filterSidebarRoutesForSite,
  groupSidebarRoutesForSite,
  isRouteAllowedForSite,
  normalizeRouteId,
  resolveDefaultRouteForArchetype,
  resolveDefaultRouteForSite,
  resolveFallbackRoute,
  resolveSidebarRouteLabel,
  resolveSiteIdentity,
} from "./src/siteSwitchCoordinator";

test("normalizeRouteId trims whitespace and lowercases", () => {
  expect(normalizeRouteId("  RECOMMEND  ")).toBe("recommend");
  expect(normalizeRouteId("QuickReview")).toBe("quickreview");
  expect(normalizeRouteId("   ")).toBe("");
  expect(normalizeRouteId("")).toBe("");
  expect(normalizeRouteId(null)).toBe("");
  expect(normalizeRouteId(undefined)).toBe("");
});

test("resolveSiteIdentity canonicalizes keys and resolves archetypes", () => {
  expect(resolveSiteIdentity({})).toEqual({
    siteKey: "pixiv",
    archetype: "pixiv",
    isStandalone: false,
  });
  expect(resolveSiteIdentity({ siteKey: "  PTILO " })).toEqual({
    siteKey: "pixiv",
    archetype: "pixiv",
    isStandalone: false,
  });
  expect(resolveSiteIdentity({ siteKey: "booru.danbooru_v2" })).toEqual({
    siteKey: "danbooru",
    archetype: "booru",
    isStandalone: false,
  });
  expect(resolveSiteIdentity({ siteKey: "booru.gelbooru_dapi" })).toEqual({
    siteKey: "gelbooru",
    archetype: "booru",
    isStandalone: false,
  });
  expect(resolveSiteIdentity({ siteKey: "prisma.pawarchive" })).toEqual({
    siteKey: "pawchive",
    archetype: "creatorArchive",
    isStandalone: false,
  });
  expect(resolveSiteIdentity({ siteKey: "breeze.local" })).toEqual({
    siteKey: "breeze.local",
    archetype: "comic",
    isStandalone: false,
  });
  expect(resolveSiteIdentity({ siteKey: "telegram" })).toEqual({
    siteKey: "telegram",
    archetype: "messaging",
    isStandalone: true,
  });
  expect(resolveSiteIdentity({ siteKey: "X" })).toEqual({
    siteKey: "x",
    archetype: "social",
    isStandalone: true,
  });
});

test("resolveSiteIdentity prefers explicit valid archetype over inference", () => {
  expect(
    resolveSiteIdentity({ siteKey: "booru.danbooru", archetype: "creatorArchive" }),
  ).toEqual({
    siteKey: "danbooru",
    archetype: "creatorArchive",
    isStandalone: false,
  });
  expect(
    resolveSiteIdentity({ siteKey: "pixiv", archetype: "social" }),
  ).toEqual({
    siteKey: "pixiv",
    archetype: "social",
    isStandalone: true,
  });
});

test("resolveDefaultRouteForArchetype and resolveDefaultRouteForSite cover all archetypes", () => {
  expect(resolveDefaultRouteForArchetype("pixiv")).toBe("recommend");
  expect(resolveDefaultRouteForArchetype("creatorArchive")).toBe("search");
  expect(resolveDefaultRouteForArchetype("booru")).toBe("search");
  expect(resolveDefaultRouteForArchetype("comic")).toBe("recommend");
  expect(resolveDefaultRouteForArchetype("messaging")).toBe("chats");
  expect(resolveDefaultRouteForArchetype("social")).toBe("feed");

  expect(resolveDefaultRouteForSite({ siteKey: "ptilo" })).toBe("recommend");
  expect(resolveDefaultRouteForSite({ siteKey: "booru.danbooru" })).toBe("search");
  expect(resolveDefaultRouteForSite({ siteKey: "prisma.kemono" })).toBe("search");
  expect(resolveDefaultRouteForSite({ siteKey: "breeze.sample" })).toBe("recommend");
  expect(resolveDefaultRouteForSite({ siteKey: "telegram" })).toBe("chats");
  expect(resolveDefaultRouteForSite({ siteKey: "x" })).toBe("feed");
});

test("isRouteAllowedForSite and resolveFallbackRoute handle gating, legacy discover, and fallbacks", () => {
  // Booru blocks discover by default, allows with legacy flag, always allows spine
  expect(isRouteAllowedForSite({ siteKey: "danbooru" }, "DISCOVER")).toBe(false);
  expect(
    isRouteAllowedForSite({ siteKey: "danbooru" }, "DISCOVER", { allowDiscoverForLegacy: true }),
  ).toBe(true);
  expect(isRouteAllowedForSite({ siteKey: "danbooru" }, "library")).toBe(true);
  expect(isRouteAllowedForSite({ siteKey: "danbooru" }, "chats")).toBe(false);

  expect(resolveFallbackRoute({ siteKey: "danbooru" }, "  RANKING ")).toBe("search");
  expect(resolveFallbackRoute({ siteKey: "danbooru" }, "  LIBRARY ")).toBe("library");
  expect(resolveFallbackRoute({ siteKey: "danbooru" }, "  DISCOVER ")).toBe("search");
  expect(
    resolveFallbackRoute({ siteKey: "danbooru" }, "  DISCOVER ", { allowDiscoverForLegacy: true }),
  ).toBe("discover");
  expect(resolveFallbackRoute({ siteKey: "danbooru" }, null)).toBe("search");
  expect(resolveFallbackRoute({ siteKey: "danbooru" }, undefined)).toBe("search");

  // Standalone sites strictly lock to their single home tab
  expect(isRouteAllowedForSite({ siteKey: "telegram" }, "CHATS")).toBe(true);
  expect(isRouteAllowedForSite({ siteKey: "telegram" }, "FEED")).toBe(false);
  expect(isRouteAllowedForSite({ siteKey: "telegram" }, "settings")).toBe(false);
  expect(resolveFallbackRoute({ siteKey: "telegram" }, "library")).toBe("chats");
  expect(resolveFallbackRoute({ siteKey: "x" }, "CHATS")).toBe("feed");
  expect(resolveFallbackRoute({ siteKey: "x" }, "  Feed ")).toBe("feed");

  // Creator archive allows following + search + spine
  expect(isRouteAllowedForSite({ siteKey: "kemono" }, "following")).toBe(true);
  expect(isRouteAllowedForSite({ siteKey: "kemono" }, "recommend")).toBe(false);
  expect(resolveFallbackRoute({ siteKey: "kemono" }, "recommend")).toBe("search");
  expect(resolveFallbackRoute({ siteKey: "kemono" }, "FOLLOWING")).toBe("following");
});

test("filterSidebarRoutesForSite and groupSidebarRoutesForSite enforce sections and includeSpine", () => {
  const routes = [
    { id: "recommend", label: "推荐" },
    { id: "following", label: "动态" },
    { id: "search", label: "搜索" },
    { id: "discover", label: "发现" },
    { id: "library", label: "收藏" },
    { id: "settings", label: "设置" },
    { id: "chats", label: "会话" },
    { id: "feed", label: "X 动态" },
  ];

  // Booru default: search + spine (no recommend/following/discover/chats/feed)
  expect(filterSidebarRoutesForSite({ siteKey: "danbooru" }, routes).map((r) => r.id)).toEqual([
    "search",
    "library",
    "settings",
  ]);
  expect(
    filterSidebarRoutesForSite({ siteKey: "danbooru" }, routes, { includeSpine: false }).map(
      (r) => r.id,
    ),
  ).toEqual(["search"]);
  expect(
    filterSidebarRoutesForSite({ siteKey: "danbooru" }, routes, {
      includeSpine: false,
      allowDiscoverForLegacy: true,
    }).map((r) => r.id),
  ).toEqual(["search", "discover"]);

  // Grouping for non-standalone (browse -> spine, empty sections omitted)
  const creatorGroups = groupSidebarRoutesForSite({ siteKey: "pawchive" }, routes);
  expect(creatorGroups.map((g) => g.kind)).toEqual(["browse", "spine"]);
  expect(creatorGroups[0].items.map((r) => r.id)).toEqual(["following", "search"]);
  expect(creatorGroups[1].items.map((r) => r.id)).toEqual(["library", "settings"]);

  // Grouping for standalone (only standalone section)
  const tgGroups = groupSidebarRoutesForSite({ siteKey: "telegram" }, routes);
  expect(tgGroups.map((g) => g.kind)).toEqual(["standalone"]);
  expect(tgGroups[0].items.map((r) => r.id)).toEqual(["chats"]);

  // Direct classification helper
  expect(classifySidebarRoute("pixiv", "recommend")).toBe("browse");
  expect(classifySidebarRoute("pixiv", "library")).toBe("spine");
  expect(classifySidebarRoute("pixiv", "   ")).toBe("other");
  expect(classifySidebarRoute("social", "feed")).toBe("standalone");
  expect(classifySidebarRoute("social", "library")).toBe("other");
});

test("resolveSidebarRouteLabel and coordinateSiteSwitch reflect archetype context", () => {
  expect(resolveSidebarRouteLabel({ siteKey: "kemono" }, "following")).toBe("关注创作者");
  expect(resolveSidebarRouteLabel({ siteKey: "danbooru" }, "search", "Custom")).toBe("搜索");
  expect(resolveSidebarRouteLabel({ siteKey: "pixiv" }, "following", "动态")).toBe("动态");
  expect(resolveSidebarRouteLabel({ siteKey: "telegram" }, "chats")).toBe("会话");
  expect(resolveSidebarRouteLabel({ siteKey: "x" }, "feed", "TimeLine")).toBe("TimeLine");

  expect(coordinateSiteSwitch({ siteKey: "booru.danbooru" }, "  LIBRARY ")).toEqual({
    siteKey: "danbooru",
    archetype: "booru",
    defaultRoute: "search",
    activeRoute: "library",
    didFallback: false,
    isStandalone: false,
  });
  expect(coordinateSiteSwitch({ siteKey: "booru.danbooru" }, "  RECOMMEND ")).toEqual({
    siteKey: "danbooru",
    archetype: "booru",
    defaultRoute: "search",
    activeRoute: "search",
    didFallback: true,
    isStandalone: false,
  });
  expect(
    coordinateSiteSwitch({ siteKey: "booru.danbooru" }, "  DISCOVER ", {
      allowDiscoverForLegacy: true,
    }),
  ).toEqual({
    siteKey: "danbooru",
    archetype: "booru",
    defaultRoute: "search",
    activeRoute: "discover",
    didFallback: false,
    isStandalone: false,
  });
  expect(coordinateSiteSwitch({ siteKey: "telegram" }, "library")).toEqual({
    siteKey: "telegram",
    archetype: "messaging",
    defaultRoute: "chats",
    activeRoute: "chats",
    didFallback: true,
    isStandalone: true,
  });
});
