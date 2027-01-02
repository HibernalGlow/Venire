import { expect, test } from "bun:test";
import {
  filterPluginStoreItems,
  followReadProgress,
  formatFollowCheckTime,
  formatRelativeTime,
  normalizeFollowSnapshot,
  projectFollowBoard,
} from "./rossiUpdatesAdapter";

test("followReadProgress clamps missing, zero, and out-of-range orders", () => {
  expect(followReadProgress(0, 10)).toBe(0);
  expect(followReadProgress(5, 0)).toBe(0);
  expect(followReadProgress(5, 10)).toBe(0.5);
  expect(followReadProgress(15, 10)).toBe(1);
});

test("projectFollowBoard summarizes, filters, sorts, and excludes deleted rows", () => {
  const rows = [
    { uniqueKey: "wnacg:a", source: "wnacg", comicId: "a", title: "Alpha", creator: { name: "Author A" }, detectedChapterCount: 5, readChapterOrder: 5, hasUpdate: false, lastCheckFailed: false, updateTime: 100, lastReadAt: 500 },
    { uniqueKey: "wnacg:b", source: "wnacg", comicId: "b", title: "Beta", creator: "Author B", detectedChapterCount: 7, readChapterOrder: 3, hasUpdate: true, lastCheckFailed: false, updateTime: 300, lastReadAt: 200 },
    { uniqueKey: "wnacg:c", source: "wnacg", comicId: "c", title: "Gamma", creator: '{"name":"Author C"}', detectedChapterCount: 10, readChapterOrder: 10, hasUpdate: true, lastCheckFailed: true, updateTime: 200, lastReadAt: 400 },
    { uniqueKey: "wnacg:d", source: "wnacg", comicId: "d", title: "Deleted", hasUpdate: true, deleted: true, updateTime: 999, lastReadAt: 999 },
  ].map(normalizeFollowSnapshot);

  const allRead = projectFollowBoard(rows, "all", "last_read", "");
  expect(allRead.summary).toEqual({
    totalCount: 3,
    unreadCount: 2,
    failedCount: 1,
    latestCheckMs: 300,
  });
  expect(allRead.visible.map((e) => e.item.uniqueKey)).toEqual(["wnacg:a", "wnacg:c", "wnacg:b"]);
  expect(allRead.visible.find((e) => e.item.uniqueKey === "wnacg:c")?.creatorLabel).toBe("Author C");

  const unreadUpdate = projectFollowBoard(rows, "unread", "last_update", "");
  expect(unreadUpdate.visible.map((e) => e.item.uniqueKey)).toEqual(["wnacg:b", "wnacg:c"]);
  expect(unreadUpdate.visible[0].unreadChapterDiff).toBe(4);
  expect(unreadUpdate.visible[1].unreadChapterDiff).toBe(1);

  const searched = projectFollowBoard(rows, "all", "last_read", "bet");
  expect(searched.visible.map((e) => e.item.uniqueKey)).toEqual(["wnacg:b"]);
});

test("formatFollowCheckTime and formatRelativeTime match display rules", () => {
  const now = new Date(2027, 0, 1, 14, 30, 0).getTime();
  const sameDay = new Date(2027, 0, 1, 9, 5, 0).getTime();
  const sameYear = new Date(2027, 0, 2, 9, 5, 0).getTime();
  const prevYear = new Date(2026, 11, 20, 8, 7, 0).getTime();

  expect(formatFollowCheckTime(0, now)).toBe("尚未检查");
  expect(formatFollowCheckTime(sameDay, now)).toBe("09:05");
  expect(formatFollowCheckTime(sameYear, now)).toBe("1-2 09:05");
  expect(formatFollowCheckTime(prevYear, now)).toBe("2026-12-20 08:07");

  expect(formatRelativeTime(now - 20_000, "更新于 ", now)).toBe("更新于 刚刚");
  expect(formatRelativeTime(now - 5 * 60_000, "更新于 ", now)).toBe("更新于 5 分钟前");
  expect(formatRelativeTime(now - 3 * 3600_000, "阅读于 ", now)).toBe("阅读于 3 小时前");
  expect(formatRelativeTime(now - 2 * 86400_000, "更新于 ", now)).toBe("更新于 2 天前");
});

test("filterPluginStoreItems hides restricted sources and filters by query", () => {
  const items = [
    { uuid: "wnacg", name: "WNACG", version: "0.1.8", repo: "owner/wnacg", restricted: false },
    { uuid: "r18", name: "Restricted Source", version: "0.2.0", repo: "owner/r18", restricted: true },
  ];

  const hidden = filterPluginStoreItems(items, "", false);
  expect(hidden.visible.map((i) => i.uuid)).toEqual(["wnacg"]);
  expect(hidden.hiddenRestrictedCount).toBe(1);

  const shown = filterPluginStoreItems(items, "r18", true);
  expect(shown.visible.map((i) => i.uuid)).toEqual(["r18"]);
  expect(shown.hiddenRestrictedCount).toBe(0);
});
