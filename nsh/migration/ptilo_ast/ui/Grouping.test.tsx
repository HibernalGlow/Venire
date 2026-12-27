import { expect, open, test } from "nsh/test";

const options = { platform: "macos", width: 420, height: 320 } as const;

test("PtiloSearchCategoryGroupedWrap renders localized category headers and counts", async () => {
  const app = await open("./GroupingApp.tsx", options);
  const texts = app.texts();
  expect(texts).toContain("角色");
  expect(texts).toContain("动画");
  expect(texts).toContain("未分类");
  expect(texts).toContain("白面鸮");
  expect(texts).toContain("魔卡少女樱");
  expect(texts).toContain("雨夜电车");

  const headerStyle = app.spanStyle("text:角色");
  expect(headerStyle).toMatchObject({ fontSize: 11, fontWeight: 700, lineHeight: 16 });
  const lightColor = headerStyle.color;
  await app.keyboard.press("t");
  expect(app.spanStyle("text:角色").color).not.toBe(lightColor);
});

test("PtiloSearchTimelineView renders buckets, counts, and formatted timestamps", async () => {
  const app = await open("./GroupingApp.tsx", options);
  await app.press("id:mode-timeline");
  await app.waitFor("今天");

  const texts = app.texts();
  expect(texts).toContain("今天");
  expect(texts).toContain("昨天");
  expect(texts).toContain("更早");
  expect(texts).toContain("19:35");
  expect(texts).toContain("昨天 14:20");
  expect(texts).toContain("2025/12/10");

  const todayStyle = app.spanStyle("text:今天");
  expect(todayStyle).toMatchObject({ fontSize: 11, fontWeight: 700, lineHeight: 16 });
  const yesterdayStyle = app.spanStyle("text:昨天");
  expect(yesterdayStyle.color).not.toBe(todayStyle.color);
});
