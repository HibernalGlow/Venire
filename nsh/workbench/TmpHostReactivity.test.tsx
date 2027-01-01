import { expect, open, test } from "nsh/test";

test("tmp: host opens after signal flips false -> true", async () => {
  const app = await open("./TmpHostReactivityShowcase.tsx", { platform: "macos", width: 640, height: 820 });
  expect(app.texts()).toContain("open=false");
  expect(app.texts()).not.toContain("导航定制");
  await app.press("id:tmp-open-toggle");
  console.log("TEXTS_AFTER_OPEN", JSON.stringify(app.texts().slice(0, 20)));
  expect(app.texts()).toContain("导航定制");
});
