import { expect, test } from "nsh/test";
import {
  classifySidebarRoute,
  coordinateSiteSwitch,
  filterSidebarRoutesForSite,
  groupSidebarRoutesForSite,
  isRouteAllowedForSite,
  resolveFallbackRoute,
  resolveSidebarRouteLabel,
} from "./src/siteSwitchCoordinator";
import type { PtiloSiteArchetype } from "./src/siteArchetype";

const ALL_SIDEBAR_ROUTES = [
  { id: "recommend", label: "推荐" },
  { id: "discover", label: "发现" },
  { id: "ranking", label: "榜单" },
  { id: "following", label: "动态" },
  { id: "search", label: "搜索" },
  { id: "library", label: "收藏" },
  { id: "downloads", label: "下载" },
  { id: "settings", label: "设置" },
  { id: "chats", label: "会话" },
  { id: "feed", label: "动态" },
] as const;

interface TransitionStep {
  readonly siteKey: string;
  readonly expectedSiteKey: string;
  readonly expectedArchetype: PtiloSiteArchetype;
  readonly expectedDefaultRoute: string;
  readonly expectedActiveRoute: string;
  readonly expectedDidFallback: boolean;
  readonly expectedStandalone: boolean;
}

test("continuous transition chain: pixiv -> booru -> creatorArchive -> messaging -> social -> comic -> pixiv", () => {
  const steps: readonly TransitionStep[] = [
    {
      siteKey: "booru.danbooru_v2",
      expectedSiteKey: "danbooru",
      expectedArchetype: "booru",
      expectedDefaultRoute: "search",
      expectedActiveRoute: "search",
      expectedDidFallback: true,
      expectedStandalone: false,
    },
    {
      siteKey: "prisma.kemono",
      expectedSiteKey: "kemono",
      expectedArchetype: "creatorArchive",
      expectedDefaultRoute: "search",
      expectedActiveRoute: "search",
      expectedDidFallback: false,
      expectedStandalone: false,
    },
    {
      siteKey: "telegram",
      expectedSiteKey: "telegram",
      expectedArchetype: "messaging",
      expectedDefaultRoute: "chats",
      expectedActiveRoute: "chats",
      expectedDidFallback: true,
      expectedStandalone: true,
    },
    {
      siteKey: "X",
      expectedSiteKey: "x",
      expectedArchetype: "social",
      expectedDefaultRoute: "feed",
      expectedActiveRoute: "feed",
      expectedDidFallback: true,
      expectedStandalone: true,
    },
    {
      siteKey: "breeze.local",
      expectedSiteKey: "breeze.local",
      expectedArchetype: "comic",
      expectedDefaultRoute: "recommend",
      expectedActiveRoute: "recommend",
      expectedDidFallback: true,
      expectedStandalone: false,
    },
    {
      siteKey: "ptilo",
      expectedSiteKey: "pixiv",
      expectedArchetype: "pixiv",
      expectedDefaultRoute: "recommend",
      expectedActiveRoute: "recommend",
      expectedDidFallback: false,
      expectedStandalone: false,
    },
  ];

  // Start on pixiv default home route ("recommend")
  let currentRoute = "recommend";

  for (const step of steps) {
    const result = coordinateSiteSwitch({ siteKey: step.siteKey }, currentRoute);
    expect(result).toEqual({
      siteKey: step.expectedSiteKey,
      archetype: step.expectedArchetype,
      defaultRoute: step.expectedDefaultRoute,
      activeRoute: step.expectedActiveRoute,
      didFallback: step.expectedDidFallback,
      isStandalone: step.expectedStandalone,
    });
    currentRoute = result.activeRoute;
  }

  expect(currentRoute).toBe("recommend");
});

test("invalid, empty, and cross-site disallowed routes fall back to target default home", () => {
  const invalidInputs: readonly (string | null | undefined)[] = [
    "",
    "   ",
    null,
    undefined,
    "unknown_route",
    "__invalid__/404",
  ];

  const targets: readonly { siteKey: string; expectedHome: string; expectedArchetype: PtiloSiteArchetype }[] = [
    { siteKey: "pixiv", expectedHome: "recommend", expectedArchetype: "pixiv" },
    { siteKey: "booru.danbooru", expectedHome: "search", expectedArchetype: "booru" },
    { siteKey: "prisma.pawarchive", expectedHome: "search", expectedArchetype: "creatorArchive" },
    { siteKey: "breeze.sample", expectedHome: "recommend", expectedArchetype: "comic" },
    { siteKey: "telegram", expectedHome: "chats", expectedArchetype: "messaging" },
    { siteKey: "x", expectedHome: "feed", expectedArchetype: "social" },
  ];

  for (const target of targets) {
    for (const badRoute of invalidInputs) {
      expect(resolveFallbackRoute({ siteKey: target.siteKey }, badRoute)).toBe(target.expectedHome);
      const res = coordinateSiteSwitch({ siteKey: target.siteKey }, badRoute);
      expect(res.archetype).toBe(target.expectedArchetype);
      expect(res.activeRoute).toBe(target.expectedHome);
      expect(res.didFallback).toBe(true);
    }
  }

  // Standalone-only routes cannot leak into non-standalone archetypes
  for (const nonStandalone of ["pixiv", "booru.danbooru", "prisma.kemono", "breeze.local"]) {
    expect(isRouteAllowedForSite({ siteKey: nonStandalone }, "chats")).toBe(false);
    expect(isRouteAllowedForSite({ siteKey: nonStandalone }, "feed")).toBe(false);
  }
  expect(coordinateSiteSwitch({ siteKey: "pixiv" }, "CHATS").activeRoute).toBe("recommend");
  expect(coordinateSiteSwitch({ siteKey: "pixiv" }, "FEED").activeRoute).toBe("recommend");
  expect(coordinateSiteSwitch({ siteKey: "breeze.local" }, "following").activeRoute).toBe("recommend");
  expect(coordinateSiteSwitch({ siteKey: "breeze.local" }, "ranking").activeRoute).toBe("recommend");
  expect(coordinateSiteSwitch({ siteKey: "prisma.kemono" }, "recommend").activeRoute).toBe("search");
  expect(coordinateSiteSwitch({ siteKey: "booru.gelbooru_dapi" }, "following").activeRoute).toBe("search");
});

test("spine routes persist across non-standalone transitions and reset when entering standalone", () => {
  expect(coordinateSiteSwitch({ siteKey: "booru.danbooru" }, "library")).toEqual({
    siteKey: "danbooru",
    archetype: "booru",
    defaultRoute: "search",
    activeRoute: "library",
    didFallback: false,
    isStandalone: false,
  });
  expect(coordinateSiteSwitch({ siteKey: "prisma.kemono" }, "library")).toEqual({
    siteKey: "kemono",
    archetype: "creatorArchive",
    defaultRoute: "search",
    activeRoute: "library",
    didFallback: false,
    isStandalone: false,
  });
  expect(coordinateSiteSwitch({ siteKey: "breeze.local" }, "  DOWNLOADS ")).toEqual({
    siteKey: "breeze.local",
    archetype: "comic",
    defaultRoute: "recommend",
    activeRoute: "downloads",
    didFallback: false,
    isStandalone: false,
  });
  expect(coordinateSiteSwitch({ siteKey: "pixiv" }, "settings")).toEqual({
    siteKey: "pixiv",
    archetype: "pixiv",
    defaultRoute: "recommend",
    activeRoute: "settings",
    didFallback: false,
    isStandalone: false,
  });

  // Entering messaging or social always strips spine routes and locks to home tab
  expect(coordinateSiteSwitch({ siteKey: "telegram" }, "library")).toEqual({
    siteKey: "telegram",
    archetype: "messaging",
    defaultRoute: "chats",
    activeRoute: "chats",
    didFallback: true,
    isStandalone: true,
  });
  expect(coordinateSiteSwitch({ siteKey: "x" }, "settings")).toEqual({
    siteKey: "x",
    archetype: "social",
    defaultRoute: "feed",
    activeRoute: "feed",
    didFallback: true,
    isStandalone: true,
  });
});

test("standalone archetypes strictly lock sidebar groups and ignore includeSpine/discover legacy", () => {
  const tgGroups = groupSidebarRoutesForSite({ siteKey: "telegram" }, ALL_SIDEBAR_ROUTES, {
    includeSpine: true,
    allowDiscoverForLegacy: true,
  });
  expect(tgGroups.map((g) => g.kind)).toEqual(["standalone"]);
  expect(tgGroups[0].items.map((r) => r.id)).toEqual(["chats"]);

  const xGroups = groupSidebarRoutesForSite({ siteKey: "x" }, ALL_SIDEBAR_ROUTES, {
    includeSpine: true,
    allowDiscoverForLegacy: true,
  });
  expect(xGroups.map((g) => g.kind)).toEqual(["standalone"]);
  expect(xGroups[0].items.map((r) => r.id)).toEqual(["feed"]);

  expect(isRouteAllowedForSite({ siteKey: "telegram" }, "discover", { allowDiscoverForLegacy: true })).toBe(
    false,
  );
  expect(isRouteAllowedForSite({ siteKey: "x" }, "discover", { allowDiscoverForLegacy: true })).toBe(false);
  expect(
    coordinateSiteSwitch({ siteKey: "telegram" }, "discover", { allowDiscoverForLegacy: true }),
  ).toEqual({
    siteKey: "telegram",
    archetype: "messaging",
    defaultRoute: "chats",
    activeRoute: "chats",
    didFallback: true,
    isStandalone: true,
  });
  expect(
    coordinateSiteSwitch({ siteKey: "x" }, "discover", { allowDiscoverForLegacy: true }),
  ).toEqual({
    siteKey: "x",
    archetype: "social",
    defaultRoute: "feed",
    activeRoute: "feed",
    didFallback: true,
    isStandalone: true,
  });

  expect(classifySidebarRoute("messaging", "chats")).toBe("standalone");
  expect(classifySidebarRoute("messaging", "feed")).toBe("other");
  expect(classifySidebarRoute("social", "feed")).toBe("standalone");
  expect(classifySidebarRoute("social", "chats")).toBe("other");
});

test("allowDiscoverForLegacy toggles discover across booru, creatorArchive, and comic", () => {
  const gatedSites: readonly { siteKey: string; defaultHome: string }[] = [
    { siteKey: "booru.danbooru", defaultHome: "search" },
    { siteKey: "prisma.kemono", defaultHome: "search" },
    { siteKey: "breeze.local", defaultHome: "recommend" },
  ];

  for (const site of gatedSites) {
    // Default (legacy off): discover is blocked and falls back to default home
    expect(isRouteAllowedForSite({ siteKey: site.siteKey }, "discover")).toBe(false);
    const blockedResult = coordinateSiteSwitch({ siteKey: site.siteKey }, "discover");
    expect(blockedResult.defaultRoute).toBe(site.defaultHome);
    expect(blockedResult.activeRoute).toBe(site.defaultHome);
    expect(blockedResult.didFallback).toBe(true);
    expect(
      filterSidebarRoutesForSite({ siteKey: site.siteKey }, ALL_SIDEBAR_ROUTES, {
        includeSpine: false,
      }).some((r) => r.id === "discover"),
    ).toBe(false);

    // Legacy on: discover is permitted and stays active without fallback
    expect(
      isRouteAllowedForSite({ siteKey: site.siteKey }, "discover", {
        allowDiscoverForLegacy: true,
      }),
    ).toBe(true);
    const legacyResult = coordinateSiteSwitch(
      { siteKey: site.siteKey },
      "  DISCOVER ",
      {
        allowDiscoverForLegacy: true,
      },
    );
    expect(legacyResult.defaultRoute).toBe(site.defaultHome);
    expect(legacyResult.activeRoute).toBe("discover");
    expect(legacyResult.didFallback).toBe(false);
    expect(
      filterSidebarRoutesForSite({ siteKey: site.siteKey }, ALL_SIDEBAR_ROUTES, {
        includeSpine: false,
        allowDiscoverForLegacy: true,
      }).some((r) => r.id === "discover"),
    ).toBe(true);
  }

  // Pixiv always allows discover regardless of legacy flag
  expect(isRouteAllowedForSite({ siteKey: "pixiv" }, "discover")).toBe(true);
  expect(coordinateSiteSwitch({ siteKey: "pixiv" }, "discover").didFallback).toBe(false);

  // Contextual label updates across creatorArchive vs pixiv
  expect(resolveSidebarRouteLabel({ siteKey: "prisma.kemono" }, "following")).toBe("关注创作者");
  expect(resolveSidebarRouteLabel({ siteKey: "pixiv" }, "following", "动态")).toBe("动态");
});
