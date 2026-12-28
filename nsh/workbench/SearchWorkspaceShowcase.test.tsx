import { expect, open, test } from "nsh/test";
import {
  ptiloGroupSearchItemsByCategory,
  ptiloGroupSearchItemsByTimeline,
  ptiloHasCategorizedSearchGroups,
  ptiloSortTagCategories,
} from "../packages/venire-ui/src/components/search_workspace/PtiloSearchHistoryAdapters";

async function tryScreenshot(
  app: { screenshot(path?: string | null): Promise<Uint8Array> },
  path: string,
) {
  try {
    await app.screenshot(path);
  } catch (err) {
    const msg = String(err);
    if (!msg.includes("needs a real platform")) {
      throw err;
    }
  }
}

test("PtiloSearchWorkspace 1:1 parity (Energy + Expressive Dark/Light + multi-source + empty/error/reconnect + halo motion)", async () => {
  const app = await open("./SearchWorkspaceShowcase.tsx", {
    platform: "macos",
    width: 960,
    height: 200,
  });

  expect(app.texts()).toContain("智能");
  expect(app.texts()).toContain("搜索");
  expect(app.texts()).toContain("存为预设");
  expect(app.texts()).toContain("图源");
  expect(app.texts()).toContain("Pixiv");
  expect(app.texts()).toContain("全部");

  // 1. Expressive (Calm M3E) Dark baseline (matches real ~/.freya default!)
  await tryScreenshot(
    app,
    "../migration/screenshots/nsh_latest/ptilo_search_expressive_dark.png",
  );

  // 2. Expressive Light baseline
  await app.keyboard.press("t");
  await tryScreenshot(
    app,
    "../migration/screenshots/nsh_latest/ptilo_search_expressive_light.png",
  );

  // 3. Switch to Energy Light & Energy Dark baselines
  await app.keyboard.press("e");
  await tryScreenshot(
    app,
    "../migration/screenshots/nsh_latest/ptilo_search_energy_light.png",
  );
  await app.keyboard.press("t");
  await tryScreenshot(
    app,
    "../migration/screenshots/nsh_latest/ptilo_search_energy_dark.png",
  );

  // 4. Energy Dark cross-source unified mode (跨源统一 + MD5 去重 + 插画)
  await app.keyboard.press("u");
  await app.waitFor("MD5 去重");
  await tryScreenshot(
    app,
    "../migration/screenshots/nsh_latest/ptilo_search_energy_dark_unified.png",
  );
  expect(app.texts()).toContain("跨源统一");
  expect(app.texts()).toContain("MD5 去重");

  // 5. Empty state -> restore defaults
  await app.keyboard.press("0");
  await app.waitFor("已清空关键词与筛选条件");
  expect(app.texts()).toContain("已清空关键词与筛选条件");
  expect(app.texts()).toContain("恢复默认");
  await app.press("search-workspace-restore-btn");
  expect(app.texts()).not.toContain("已清空关键词与筛选条件");

  // 6. Disconnected error state -> reconnect recovery
  await app.keyboard.press("x");
  await app.waitFor("搜索服务连接已断开，请重试");
  expect(app.texts()).toContain("搜索服务连接已断开，请重试");
  expect(app.texts()).toContain("重连");
  await app.press("search-workspace-reconnect-btn");
  expect(app.texts()).not.toContain("搜索服务连接已断开，请重试");
  expect(app.texts()).toContain("Pixiv");

  // 7. Reset to Pixiv and capture deterministic halo fade-in keyframes (t=0..300ms)
  await app.keyboard.press("p");
  const frames = [
    ["1", "t000.png"],
    ["2", "t040.png"],
    ["3", "t080.png"],
    ["4", "t120.png"],
    ["5", "t200.png"],
    ["6", "t300.png"],
  ] as const;

  for (const [key, filename] of frames) {
    await app.keyboard.press(key);
    await tryScreenshot(
      app,
      `../migration/screenshots/nsh_latest/motion_search/${filename}`,
    );
  }
});

test("ptiloSortTagCategories dedupes, normalizes case, and preserves display order", () => {
  expect(ptiloSortTagCategories([])).toEqual([]);
  expect(
    ptiloSortTagCategories(["  General ", "CUSTOM_Z", "character", "CHARACTER", "", "artist"]),
  ).toEqual(["character", "artist", "general", "custom_z"]);
});

test("ptiloGroupSearchItemsByCategory handles empty, uncategorized, and mixed groups", () => {
  expect(ptiloGroupSearchItemsByCategory([], () => [])).toEqual([]);

  const uncategorized = [{ id: "a", cats: [] as string[] }];
  const g1 = ptiloGroupSearchItemsByCategory(uncategorized, (x) => x.cats);
  expect(g1.length).toBe(1);
  expect(g1[0].token).toBeNull();
  expect(ptiloHasCategorizedSearchGroups(g1)).toBe(false);

  const mixed = [
    { id: "1", cats: ["general"] },
    { id: "2", cats: ["character", "artist"] },
    { id: "3", cats: [] as string[] },
    { id: "4", cats: ["unknown_bucket"] },
  ];
  const g2 = ptiloGroupSearchItemsByCategory(mixed, (x) => x.cats);
  expect(ptiloHasCategorizedSearchGroups(g2)).toBe(true);
  expect(g2.map((g) => g.token)).toEqual(["character", "general", "unknown_bucket", null]);
});

test("ptiloGroupSearchItemsByTimeline handles empty list, unknown timestamps, and date buckets", () => {
  const now = new Date(2026, 11, 28, 12, 0, 0); // 2026-12-28 12:00 local
  const dayMs = 24 * 60 * 60 * 1000;
  expect(ptiloGroupSearchItemsByTimeline([], () => 0, now)).toEqual([]);

  const items = [
    { id: "zero", ts: 0 },
    { id: "neg", ts: -100 },
    { id: "today", ts: now.getTime() - 60_000 },
    { id: "yesterday", ts: now.getTime() - dayMs },
    { id: "week", ts: now.getTime() - 4 * dayMs },
    { id: "month", ts: new Date(2026, 11, 2, 10, 0, 0).getTime() },
    { id: "earlier", ts: new Date(2026, 9, 15, 10, 0, 0).getTime() },
  ];
  const buckets = ptiloGroupSearchItemsByTimeline(items, (x) => x.ts, now);
  expect(buckets.map((b) => b.key)).toEqual([
    "today",
    "yesterday",
    "last_7_days",
    "this_month",
    "earlier",
    "unknown",
  ]);
  expect(buckets[buckets.length - 1].items.map((x) => x.id)).toEqual(["zero", "neg"]);
});
