/**
 * Runtime linkage unit tests for NSH-76 (站点切换联动):
 * verifies that `freyaSharedStore` and `freyaSharedStoreHelpers` consume
 * `siteArchetype` / `siteSwitchCoordinator` when gating tabs, computing
 * contextual labels, resolving startup/fallback routes, and exposing
 * `activeSiteContext`.
 *
 * Pure `nsh/test` — zero DOM, zero `node:*`.
 */

import { expect, test } from "nsh/test";
import { createFreyaSharedStore } from "./src/freyaSharedStore";
import { workspaceAllowsTab } from "./src/freyaSharedStoreHelpers";
import { normalizeWorkspaceRecord } from "./src/ptiloBackend";

const pixivWs = normalizeWorkspaceRecord({
  id: "ptilo",
  name: "Pixiv",
  icon: "PX",
  providers: [{ providerId: "pixiv", instanceId: "pixiv", enabled: true }],
  features: ["GALLERY", "DETAIL", "SEARCH", "COLLECTION", "DOWNLOAD", "PIXIV_FOLLOWING", "PIXIV_RANKING"],
  navigation: { visibleTabNames: [], homeTabName: "RECOMMEND" },
});

const danbooruWs = normalizeWorkspaceRecord({
  id: "booru.danbooru",
  name: "Danbooru",
  icon: "DB",
  providers: [{ providerId: "danbooru", instanceId: "danbooru", enabled: true }],
  features: ["GALLERY", "DETAIL", "SEARCH", "COLLECTION", "DOWNLOAD"],
  navigation: { visibleTabNames: [], homeTabName: "SEARCH" },
});

const pawchiveWs = normalizeWorkspaceRecord({
  id: "pawchive",
  name: "Pawchive",
  icon: "PC",
  providers: [{ providerId: "pawchive", instanceId: "pawchive", enabled: true }],
  features: ["GALLERY", "DETAIL", "SEARCH", "COLLECTION", "DOWNLOAD"],
  navigation: { visibleTabNames: [], homeTabName: "SEARCH" },
});

const telegramWs = normalizeWorkspaceRecord({
  id: "telegram",
  name: "Telegram",
  icon: "TG",
  providers: [],
  features: [],
  navigation: { visibleTabNames: [], homeTabName: "CHATS" },
});

const xWs = normalizeWorkspaceRecord({
  id: "x",
  name: "X",
  icon: "X",
  providers: [],
  features: [],
  navigation: { visibleTabNames: [], homeTabName: "FEED" },
});

test("workspaceAllowsTab enforces archetype gating across Pixiv, Booru, CreatorArchive, Telegram, and X", () => {
  expect(workspaceAllowsTab(pixivWs, "recommend")).toBe(true);
  expect(workspaceAllowsTab(pixivWs, "ranking")).toBe(true);
  expect(workspaceAllowsTab(pixivWs, "following")).toBe(true);
  expect(workspaceAllowsTab(pixivWs, "search")).toBe(true);
  expect(workspaceAllowsTab(pixivWs, "library")).toBe(true);

  expect(workspaceAllowsTab(danbooruWs, "search")).toBe(true);
  expect(workspaceAllowsTab(danbooruWs, "library")).toBe(true);
  expect(workspaceAllowsTab(danbooruWs, "recommend")).toBe(false);
  expect(workspaceAllowsTab(danbooruWs, "ranking")).toBe(false);
  expect(workspaceAllowsTab(danbooruWs, "following")).toBe(false);

  expect(workspaceAllowsTab(pawchiveWs, "search")).toBe(true);
  expect(workspaceAllowsTab(pawchiveWs, "following")).toBe(true);
  expect(workspaceAllowsTab(pawchiveWs, "recommend")).toBe(false);
  expect(workspaceAllowsTab(pawchiveWs, "ranking")).toBe(false);

  expect(workspaceAllowsTab(telegramWs, "chats")).toBe(true);
  expect(workspaceAllowsTab(telegramWs, "recommend")).toBe(false);
  expect(workspaceAllowsTab(telegramWs, "library")).toBe(false);

  expect(workspaceAllowsTab(xWs, "feed")).toBe(true);
  expect(workspaceAllowsTab(xWs, "recommend")).toBe(false);
  expect(workspaceAllowsTab(xWs, "library")).toBe(false);
});

test("freyaSharedStore updates sidebar structure, labels, and activeSiteContext per workspace", () => {
  const store = createFreyaSharedStore();

  const pixivCtx = store.activeSiteContext(pixivWs);
  expect(pixivCtx.archetype).toBe("pixiv");
  expect(pixivCtx.isPixiv).toBe(true);
  const pixivNav = store.resolveDesktopDestinations(pixivWs, false);
  expect(pixivNav.some((d) => d.id === "recommend")).toBe(true);
  expect(pixivNav.some((d) => d.id === "discover")).toBe(true);
  expect(pixivNav.find((d) => d.id === "following")?.label).toBe("动态");

  const booruCtx = store.activeSiteContext(danbooruWs);
  expect(booruCtx.archetype).toBe("booru");
  expect(booruCtx.isBooru).toBe(true);
  const booruNav = store.resolveDesktopDestinations(danbooruWs, false);
  expect(booruNav.some((d) => d.id === "search")).toBe(true);
  expect(booruNav.some((d) => d.id === "recommend")).toBe(false);
  expect(booruNav.some((d) => d.id === "ranking")).toBe(false);
  expect(booruNav.some((d) => d.id === "following")).toBe(false);

  const archiveCtx = store.activeSiteContext(pawchiveWs);
  expect(archiveCtx.archetype).toBe("creatorArchive");
  expect(archiveCtx.isCreatorArchive).toBe(true);
  const archiveNav = store.resolveDesktopDestinations(pawchiveWs, false);
  expect(archiveNav.some((d) => d.id === "search")).toBe(true);
  expect(archiveNav.some((d) => d.id === "recommend")).toBe(false);
  expect(archiveNav.find((d) => d.id === "following")?.label).toBe("关注创作者");
});

test("freyaSharedStore resolveStartupTab falls back to target archetype default home", () => {
  const store = createFreyaSharedStore();

  const booruNoHome = normalizeWorkspaceRecord({
    id: "danbooru",
    name: "Danbooru",
    providers: [{ providerId: "danbooru", instanceId: "danbooru", enabled: true }],
    features: ["GALLERY", "SEARCH"],
    navigation: { visibleTabNames: [], homeTabName: "" },
  });

  expect(store.resolveStartupTab(booruNoHome, { activeTab: "ranking" })).toBe("search");
  expect(store.resolveStartupTab(pawchiveWs, { activeTab: "recommend" })).toBe("search");
  expect(store.resolveStartupTab(pixivWs, { activeTab: "bogus" })).toBe("recommend");
});

test("freyaSharedStore groups sidebar by archetype and resolves siteDockLayouts by canonicalKey", () => {
  const store = createFreyaSharedStore();
  store.applySnapshot({
    navigation: {
      siteDockLayouts: {
        danbooru: {
          dockTabOrder: ["search", "library", "settings"],
          dockHiddenTabs: ["me"],
        },
      },
    },
  });

  // Pixiv retains classic groups
  const pixivNav = store.resolveDesktopDestinations(pixivWs, false);
  expect(pixivNav.find((d) => d.id === "recommend")?.group).toBe("探索");
  expect(pixivNav.find((d) => d.id === "library")?.group).toBe("个人资产");

  // Pawchive (creatorArchive) groups into 站点浏览 / 全局资产
  const archiveNav = store.resolveDesktopDestinations(pawchiveWs, false);
  expect(archiveNav.find((d) => d.id === "following")?.group).toBe("站点浏览");
  expect(archiveNav.find((d) => d.id === "search")?.group).toBe("站点浏览");
  expect(archiveNav.find((d) => d.id === "library")?.group).toBe("全局资产");
  expect(archiveNav.find((d) => d.id === "settings")?.group).toBe("全局资产");

  // booru.danbooru reads siteDockLayouts["danbooru"] via canonicalKey
  const booruNav = store.resolveDesktopDestinations(danbooruWs, false);
  expect(booruNav.slice(0, 3).map((d) => d.id)).toEqual(["search", "library", "settings"]);
  expect(booruNav.some((d) => d.id === "me")).toBe(false);
});
