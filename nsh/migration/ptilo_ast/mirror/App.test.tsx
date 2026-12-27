import { expect, open, test } from "nsh/test";

test("artist removal follows identity after list changes and hides clear at one", async () => {
  const app = await open("./App.tsx");
  await app.press("id:artist-b");
  expect(app.texts()).toContain("限定画师 · 2");
  expect(app.shows("云海")).toBe(false);
  expect(app.shows("清空画师")).toBe(true);
  await app.press("id:artist-c");
  expect(app.shows("清空画师")).toBe(false);
  expect(app.shows("林间")).toBe(true);
  await app.press("id:artist-a");
  expect(app.texts()).toContain("限定画师 · 0");
  await app.keyboard.press("r");
  await app.press("id:clear-artists");
  expect(app.texts()).toContain("限定画师 · 0");
  expect(app.shows("清空画师")).toBe(false);
});

test("Dart rank arms update and the existing card adapts to the same fallback scheme", async () => {
  const app = await open("./App.tsx");
  const colors = new Set([app.spanStyle("text:#1").color]);
  for (let i = 2; i <= 4; i++) {
    await app.keyboard.press("n");
    colors.add(app.spanStyle("text:#" + i).color);
  }
  expect(colors.size).toBe(4);
  const before = app.spanStyle("text:#9").color;
  expect(app.spanStyle("text:#4").color).toBe(before);
  await app.keyboard.press("t");
  expect(app.spanStyle("text:#9").color).not.toBe(before);
  expect(app.spanStyle("text:#4").color).toBe(app.spanStyle("text:#9").color);
});
