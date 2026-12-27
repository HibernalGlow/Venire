import { expect, open, test } from "nsh/test";
import { resolveSiteDockLayout } from "../../../../packages/venire-ui/src/components/sites/site_archetype_config";

test("Safebooru round2 exact-size capture", async () => {
  const desktop = await open("../App.tsx", { platform: "macos", width: 960, height: 604.4 });
  await desktop.screenshot("nsh/desktop.png");
  expect(desktop.texts()).toContain("Safebooru");
  expect(desktop.texts()).toContain("最新");

  const mobile = await open("../Mobile.tsx", { platform: "macos", width: 292.5, height: 604.4 });
  await mobile.screenshot("nsh/mobile.png");
  expect(mobile.texts()).toContain("Safebooru");
});

test("Safebooru mobile dock fallback", async () => {
  const dock = resolveSiteDockLayout("safebooru", "booru");
  expect(dock.mobileTabs.map((t) => t.id).join(",")).toBe("recommend,search,library,downloads,me");
  expect(dock.mobileTabs.map((t) => t.label).join(",")).toBe("首页,搜索,收藏,下载,我的");
  expect(resolveSiteDockLayout("danbooru", "booru").mobileTabs.map((t) => t.id).join(",")).toBe("recommend,me");
  expect(resolveSiteDockLayout("pixiv", "pixiv").mobileTabs.map((t) => t.id).join(",")).toBe("recommend,discover,following,me");
});
