import { expect, open, test } from "nsh/test";
import {
  aggregateKemonoAttachments,
  buildKemonoCreatorUrl,
  buildKemonoPostUrl,
  filterKemonoCreators,
  filterKemonoPosts,
  KEMONO_PAGE_SIZE,
  KEMONO_SAMPLE_CREATORS,
  KEMONO_SITE_PRESET,
  paginateKemonoItems,
  parseKemonoQuery,
  resolveKemonoGridMetrics,
  type KemonoPostItem,
} from "./kemono_contract";

const UNIT_POSTS: readonly KemonoPostItem[] = [
  {
    id: "patreon:12345:101",
    service: "patreon",
    userId: "12345",
    title: "Sketchbook Vol 1",
    artistName: "Aoi Atelier",
    publishedAt: "2026-12-27",
    bookmarkCount: 100,
    commentCount: 5,
    cover: "",
    aspectRatio: 1.5,
    serviceBadge: "Patreon",
    attachments: [
      { name: "a.png", kind: "image" },
      { name: "b.psd", kind: "file" },
    ],
    tags: [{ name: "psd" }],
  },
  {
    id: "fanbox:67890:202",
    service: "fanbox",
    userId: "67890",
    title: "Character Sheet",
    artistName: "Mio Works",
    publishedAt: "2026-12-26",
    bookmarkCount: 200,
    commentCount: 12,
    cover: "",
    aspectRatio: 1.33,
    serviceBadge: "Fanbox",
    attachments: [
      { name: "c.mp4", kind: "video" },
      { name: "d.png", kind: "image", previewOnly: true },
    ],
    tags: [{ name: "sketch" }],
  },
];

test("NSH-16 Kemono contract unit tests — preset, URLs, query, attachments, pagination, grid", () => {
  expect(KEMONO_SITE_PRESET.canonicalKey).toBe("kemono");
  expect(KEMONO_SITE_PRESET.archetype).toBe("creator_archive");
  expect(KEMONO_SITE_PRESET.homeFeeds).toEqual(["latest", "day", "week", "month"]);
  expect(KEMONO_PAGE_SIZE).toBe(50);

  expect(buildKemonoCreatorUrl("patreon", "12345")).toBe("/patreon/user/12345");
  expect(buildKemonoPostUrl("fanbox:67890:9002")).toBe("/fanbox/user/67890/post/9002");
  expect(buildKemonoPostUrl("invalid")).toBe("");

  const parsed = parseKemonoQuery("service:patreon tag:psd winter");
  expect(parsed.serviceFilter).toBe("patreon");
  expect(parsed.tags).toEqual(["psd"]);
  expect(parsed.keywords).toEqual(["winter"]);

  const attSummary = aggregateKemonoAttachments([
    { name: "1.png", kind: "image" },
    { name: "2.png", kind: "image" },
    { name: "3.zip", kind: "file", previewOnly: true },
  ]);
  expect(attSummary.total).toBe(3);
  expect(attSummary.image).toBe(2);
  expect(attSummary.file).toBe(1);
  expect(attSummary.hasPreviewOnly).toBe(true);
  expect(attSummary.badgeLabel).toContain("3 附件");

  expect(filterKemonoCreators(KEMONO_SAMPLE_CREATORS, "fanbox", "").length).toBe(1);
  expect(
    filterKemonoPosts(UNIT_POSTS, {
      service: "all",
      rawQuery: "tag:psd",
      selectedCreatorId: null,
    }).length,
  ).toBe(1);

  const followed = new Set(["patreon:12345"]);
  expect(
    filterKemonoPosts(UNIT_POSTS, {
      service: "all",
      rawQuery: "",
      selectedCreatorId: null,
      onlyFollowed: true,
      followedCreatorIds: followed,
    }).length,
  ).toBe(1);

  const page = paginateKemonoItems(UNIT_POSTS, 1, 1);
  expect(page.totalPages).toBe(2);
  expect(page.hasNext).toBe(true);
  expect(page.hasPrev).toBe(false);

  const desktopGrid = resolveKemonoGridMetrics(false);
  const mobileGrid = resolveKemonoGridMetrics(true);
  expect(desktopGrid.columns).toBe(4);
  expect(mobileGrid.columns).toBe(2);
});

test("NSH-16 Kemono nsh-m3 parity — Desktop (Dark / Light / Energy / Creators / Empty / Error)", async () => {
  const desktop = await open("./KemonoM3SiteHome.tsx", {
    platform: "macos",
    width: 960,
    height: 604,
  });

  // 1. Initial dark latest state with creators & attachment badges
  const texts = desktop.texts();
  expect(texts).toContain("Kemono");
  expect(texts).toContain("归档");
  expect(texts).toContain("Dark");
  expect(texts).toContain("最新");
  expect(texts).toContain("日榜");
  expect(texts).toContain("周榜");
  expect(texts).toContain("月榜");
  expect(texts).not.toContain("随机");
  expect(texts).toContain("创作者归档列表");
  expect(texts).toContain("Winter Sketchbook & PSD Pack");
  expect(texts).toContain("3 附件 · 图2/档1");
  await desktop.screenshot("nsh/kemono_m3_desktop_dark_latest.png");

  // 2. Day ranking tab + date chip
  await desktop.press("id:site-tab-day");
  expect(desktop.texts()).toContain("日期");
  await desktop.press("id:site-date-btn");
  expect(desktop.texts()).toContain("2026-12-27");
  await desktop.screenshot("nsh/kemono_m3_desktop_dark_day_date.png");

  // 3. Service filter chip & detail route banner
  await desktop.press("id:kemono-service-chip-patreon");
  await desktop.press("id:kemono-detail-btn-patreon:12345:9001");
  expect(desktop.texts()).toContain("详情路由：/patreon/user/12345/post/9001");
  await desktop.press("id:kemono-detail-close-btn");
  await desktop.press("id:kemono-service-chip-all");

  // 4. Empty state & reset
  await desktop.press("id:toggle-empty");
  expect(desktop.texts()).toContain("没有匹配的归档内容");
  await desktop.screenshot("nsh/kemono_m3_desktop_dark_empty.png");
  await desktop.press("id:kemono-empty-reset-btn");
  expect(desktop.texts()).toContain("Winter Sketchbook & PSD Pack");

  // 5. Error state & retry recovery
  await desktop.press("id:toggle-error");
  expect(desktop.texts()).toContain("归档接口暂不可用");
  await desktop.screenshot("nsh/kemono_m3_desktop_dark_error.png");
  await desktop.press("id:kemono-error-retry-btn");
  expect(desktop.texts()).toContain("Winter Sketchbook & PSD Pack");

  // 6. Toggle layout mode & switch Dark -> Light -> Energy
  await desktop.press("id:site-layout-btn");
  await desktop.press("id:site-tab-latest");
  await desktop.press("id:toggle-theme");
  expect(desktop.texts()).toContain("Light");
  await desktop.screenshot("nsh/kemono_m3_desktop_light_latest.png");

  await desktop.press("id:toggle-energy");
  expect(desktop.texts()).toContain("Energy");
  await desktop.screenshot("nsh/kemono_m3_desktop_energy_latest.png");
});

test("NSH-16 Kemono nsh-m3 parity — Mobile (Dark / Light / Energy / Day / Followed)", async () => {
  const mobile = await open("./KemonoM3SiteHome.tsx", {
    platform: "macos",
    width: 293,
    height: 604,
  });

  // 1. Compact mobile dark latest
  await mobile.press("id:toggle-compact");
  const texts = mobile.texts();
  expect(texts).toContain("Kemono");
  expect(texts).toContain("归档");
  expect(texts).toContain("Dark");
  expect(texts).toContain("最新");
  expect(texts).toContain("日榜");
  expect(texts).toContain("创作者归档列表");
  await mobile.screenshot("nsh/kemono_m3_mobile_dark_latest.png");

  // 2. Ranking tab + followed filter in compact mode
  await mobile.press("id:site-tab-day");
  await mobile.press("id:kemono-followed-chip");
  await mobile.screenshot("nsh/kemono_m3_mobile_dark_day.png");
  await mobile.press("id:kemono-followed-chip");

  // 2.5 Empty & error retry recovery on mobile
  await mobile.press("id:toggle-empty");
  expect(mobile.texts()).toContain("没有匹配的归档内容");
  await mobile.press("id:kemono-empty-reset-btn");
  expect(mobile.texts()).not.toContain("没有匹配的归档内容");

  await mobile.press("id:toggle-error");
  expect(mobile.texts()).toContain("归档接口暂不可用");
  await mobile.press("id:kemono-error-retry-btn");
  expect(mobile.texts()).not.toContain("归档接口暂不可用");

  // 3. Light theme on mobile
  await mobile.press("id:site-tab-latest");
  await mobile.press("id:toggle-theme");
  expect(mobile.texts()).toContain("Light");
  await mobile.screenshot("nsh/kemono_m3_mobile_light_latest.png");

  // 4. Energy theme on mobile
  await mobile.press("id:toggle-energy");
  expect(mobile.texts()).toContain("Energy");
  await mobile.screenshot("nsh/kemono_m3_mobile_energy_latest.png");
});
