import { expect, open, test } from "nsh/test";

const category = "id:search_history_category_toggle";
const timeline = "id:search_history_timeline_toggle";
const options = { platform: "macos", width: 360, height: 80 } as const;

test("history category toggles, yields to timeline and resumes", async () => {
  const app = await open("./App.tsx", options);
  expect(app.texts()).toContain("按分类");
  expect(app.accessibility(category)?.pressed).toBe("false");
  await app.press(category);
  expect(app.texts()).toContain("分类中");
  expect(app.accessibility(category)?.pressed).toBe("true");
  await app.press(timeline);
  expect(app.texts()).toContain("按分类");
  expect(app.accessibility(category)?.pressed).toBe("false");
  expect(app.accessibility(timeline)?.pressed).toBe("true");
  await app.press(category);
  expect(app.accessibility(timeline)?.pressed).toBe("false");
  expect(app.texts()).toContain("分类中");
  await app.press(category);
  expect(app.texts()).toContain("按分类");
});

test("dock dispatches exactly once per tap, updating label and badge", async () => {
  const app = await open("./App.tsx", options);
  expect(app.texts("id:count")).toEqual(["0"]);
  await app.press("置顶当前词");
  expect(app.texts("id:count")).toEqual(["1"]);
  expect(app.accessibility("id:pin")?.name).toBe("已置顶");
  await app.press("id:pin");
  expect(app.texts("id:count")).toEqual(["2"]);
  expect(app.texts()).toContain("置顶当前词");
});

test("headless checks source type, insets and reactive scheme", async () => {
  const app = await open("./App.tsx", options);
  const initial = app.spanStyle("text:按分类");
  expect(initial).toMatchObject({ fontSize: 11, fontWeight: 600, lineHeight: 16 });
  expect(app.spanStyle("text:0")).toMatchObject({ fontSize: 9.5, fontWeight: 800 });
  expect(app.layout(category)?.height).toBe(24);
  expect(app.layout("id:pin")?.height).toBe(24);
  await app.press(category);
  const active = app.spanStyle("text:分类中").color;
  expect(active).not.toBe(initial.color);
  await app.keyboard.press("t");
  expect(app.spanStyle("text:分类中").color).not.toBe(active);
});

test("only nonempty Flutter tooltips show on hover", async () => {
  const app = await open("./App.tsx", options);
  expect(app.shows("按词典分类")).toBe(false);
  await app.hover(category);
  await app.waitFor("按词典分类");
  await app.hover(timeline);
  await app.wait(600);
  expect(app.shows("按词典分类")).toBe(false);
});

test("Me badge keeps the Flutter label metrics and updates via its existing API", async () => {
  const app = await open("./App.tsx", options);
  await app.press("id:pin");
  await app.keyboard.press("b");
  expect(app.shows("收藏 1")).toBe(true);
  const style = app.spanStyle("text:收藏 1");
  expect(style).toMatchObject({ fontSize: 11, fontWeight: 600, lineHeight: 16 });
  await app.keyboard.press("t");
  expect(app.spanStyle("text:收藏 1").color).not.toBe(style.color);
});
