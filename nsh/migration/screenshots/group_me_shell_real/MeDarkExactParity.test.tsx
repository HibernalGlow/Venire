import { expect, open, test } from "nsh/test";

test("PtiloMePage dark parity - desktop (960x605 -> 1920x1210)", async () => {
  const app = await open("./MeDarkExactParity.tsx", {
    platform: "macos",
    width: 960,
    height: 605,
  });

  const texts = app.texts();
  expect(texts.some((t) => t.includes("我的"))).toBe(true);
  await app.screenshot("nsh/me_dark_desktop_960x605.png");
});

test("PtiloMePage dark parity - mobile (293x605 -> 586x1210)", async () => {
  const app = await open("./MeDarkExactParity.tsx", {
    platform: "macos",
    width: 293,
    height: 605,
  });

  const texts = app.texts();
  expect(texts.some((t) => t.includes("我的"))).toBe(true);
  await app.screenshot("nsh/me_dark_mobile_293x605.png");
});
