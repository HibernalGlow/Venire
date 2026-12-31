import { expect, test } from "nsh/test";
import { allowsTabName } from "./src/siteArchetype";

test("allowsTabName(\"pixiv\") permits all valid pixiv, tool, and spine routes without wulfperl", () => {
  const validRoutes = [
    "recommend",
    "discover",
    "ranking",
    "following",
    "search",
    "keep",
    "watchlater",
    "library",
    "settings",
  ] as const;

  for (const route of validRoutes) {
    expect(allowsTabName("pixiv", route)).toBe(true);
    expect(allowsTabName("pixiv", route, { allowDiscoverForLegacy: false })).toBe(true);
    expect(allowsTabName("pixiv", route, { allowDiscoverForLegacy: true })).toBe(true);
  }
  expect(allowsTabName("pixiv", "wulfperl")).toBe(false);
  expect(allowsTabName("comic", "wulfperl")).toBe(true);
});

test("allowsTabName(\"pixiv\") rejects invalid, empty, standalone-only, and traversal routes", () => {
  const invalidRoutes = [
    "unknown_route",
    "__invalid__/404",
    "",
    "   ",
    "chats",
    "feed",
    "wulfperl",
    "recommend/../admin",
  ] as const;

  for (const route of invalidRoutes) {
    expect(allowsTabName("pixiv", route)).toBe(false);
    expect(allowsTabName("pixiv", route, { allowDiscoverForLegacy: false })).toBe(false);
    expect(allowsTabName("pixiv", route, { allowDiscoverForLegacy: true })).toBe(false);
  }
});

test("allowsTabName(\"pixiv\") normalizes mixed case and surrounding whitespace consistently", () => {
  const mixedValidRoutes = [
    "Recommend",
    "dIsCoVeR",
    "  RaNkInG  ",
    "FoLlOwInG",
    "SeArCh",
    "\tKeEp\n",
    "WatchLater",
    "LiBrArY",
    "  SeTtInGs ",
  ] as const;

  for (const route of mixedValidRoutes) {
    expect(allowsTabName("pixiv", route)).toBe(true);
  }

  const mixedInvalidRoutes = [
    "Unknown_Route",
    "__INVALID__/404",
    "ChAtS",
    "  CHATS  ",
    "FeEd",
    "\tFEED\n",
    "WulfPerl",
    "Recommend/../Admin",
    "  Recommend/../ADMIN  ",
  ] as const;

  for (const route of mixedInvalidRoutes) {
    expect(allowsTabName("pixiv", route)).toBe(false);
    expect(allowsTabName("pixiv", route, { allowDiscoverForLegacy: true })).toBe(false);
  }
});
