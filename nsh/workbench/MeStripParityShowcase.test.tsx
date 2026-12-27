import { expect, open, test } from "nsh/test";

async function shot(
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

test("MeStripParityShowcase renders 3 real download strip states at 420x290", async () => {
  const app = await open("./MeStripParityShowcase.tsx", {
    platform: "macos",
    width: 420,
    height: 290,
  });

  const texts = app.texts();
  expect(texts).toContain("晨雾中的白面鸮与玻璃花房 (3P)");
  expect(texts).toContain("雨夜霓虹站台 · 第 4 页");
  expect(texts).toContain("海岸物语 第4话 漫画特辑 (12P)");
  await shot(app, "../migration/screenshots/nsh_latest/ptilo_me_strip_real_dark.png");

  await app.press("TOGGLE_THEME");
  await shot(app, "../migration/screenshots/nsh_latest/ptilo_me_strip_real_light.png");
});
