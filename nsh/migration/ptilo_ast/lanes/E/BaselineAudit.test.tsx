import { expect, open, test } from "nsh/test";

const viewport = { platform: "macos", width: 960, height: 1400 } as const;

test("baseline: MeTinyBadge compat entry renders generated styling (lineHeight 16, fontSize 11)", async () => {
  const app = await open("./BaselineAuditApp.tsx", viewport);
  expect(app.texts("id:tiny_badge_host")).toEqual(["完成 3"]);
  const st = app.spanStyle("text:完成 3");
  expect(st).toMatchObject({ fontSize: 11, lineHeight: 16, fontWeight: 600 });
});

test("baseline gap check: MeLibraryWidget clicking 稍后 tab switches active tab & MeDownloadsWidget shows failed badge", async () => {
  const app = await open("./BaselineAuditApp.tsx", viewport);
  // Before our fix:
  // 1. MeDownloadsWidget ignores failedCount > 0 badge (only renders activeCount > 0 badge).
  expect(app.shows("失败 1")).toBe(true);
  // 2. MeLibraryWidget has no empty state or interactive tab switching.
  await app.press("text:稍后 2");
  expect(app.shows("打开收藏库（稍后再看）")).toBe(true);
});
