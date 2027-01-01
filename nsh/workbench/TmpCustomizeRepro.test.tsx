import { expect, open, test } from "nsh/test";

test("tmp: sidebar customize opens nav customization dialog", async () => {
  const app = await open("./App.tsx", { platform: "macos", width: 1180, height: 760 });
  if (!app.texts().includes("收起")) {
    await app.press("展开");
  }
  expect(app.texts()).toContain("定制");
  await app.press("定制");
  const texts = app.texts();
  console.log("AFTER_PRESS_TEXTS", JSON.stringify(texts.slice(0, 40)));
  expect(texts).toContain("导航定制");
});
