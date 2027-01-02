import { expect, open, test } from "nsh/test";

test("NSH-40 R242C Desktop 1280x800: Dark & Light polish screenshots", async () => {
  const app = await open("./Nsh40R242cPolishParity.tsx", {
    platform: "macos",
    width: 1280,
    height: 800,
  });

  const texts = app.texts();
  console.log("R242C_DESKTOP_TEXTS_COUNT:", texts.length);
  const errors = texts.filter((t) => t.startsWith("ERR["));
  console.log("R242C_DESKTOP_ERRORS:", JSON.stringify(errors));
  expect(errors.length).toBe(0);
  expect(texts.some((t) => t.includes("NSH-40 R242C 细节打磨核验"))).toBe(true);
  await app.screenshot("nsh/desktop_dark_1280x800.png");

  await app.press("id:nsh40-r242c-toggle-theme");
  await app.screenshot("nsh/desktop_light_1280x800.png");
});

test("NSH-40 R242C Mobile 390x844: Dark & Light polish screenshots", async () => {
  const app = await open("./Nsh40R242cPolishParity.tsx", {
    platform: "macos",
    width: 390,
    height: 844,
  });

  const texts = app.texts();
  const errors = texts.filter((t) => t.startsWith("ERR["));
  expect(errors.length).toBe(0);
  expect(texts.some((t) => t.includes("NSH-40 R242C 细节打磨核验"))).toBe(true);
  await app.screenshot("nsh/mobile_dark_390x844.png");

  await app.press("id:nsh40-r242c-toggle-theme");
  await app.screenshot("nsh/mobile_light_390x844.png");
});
