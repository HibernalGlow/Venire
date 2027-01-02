import { expect, open, test } from "nsh/test";

test("captures real nsh-m3 Yoin desktop dark and light showcases", async () => {
  const app = await open("./App.tsx", {
    platform: "macos",
    width: 1280,
    height: 800,
  });

  expect(app.texts().some((t) => t.includes("Yoin 余韵设计语言"))).toBe(true);
  await app.screenshot("./yoin_desktop_dark.png");

  await app.press("切换浅色");
  expect(app.texts().some((t) => t.includes("Yoin 余韵 · Light"))).toBe(true);
  await app.screenshot("./yoin_desktop_light.png");
});
